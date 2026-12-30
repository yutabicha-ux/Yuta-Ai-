import type { DiscordGuild, ServerBlueprint } from '../src/types/discord';
import {
  computePermissionBitfield,
  formatCategoryDisplayName,
  formatChannelDisplayName,
} from '../src/lib/blueprint';

const DISCORD_API = 'https://discord.com/api/v10';
const MANAGE_GUILD_FLAG = 0x20n;
const ADMINISTRATOR_FLAG = 0x8n;

export function getBotInviteUrl(): string | null {
  const clientId = process.env['DISCORD_CLIENT_ID'];
  if (!clientId) return null;
  // Permissions: Manage Roles, Manage Channels, Manage Guild, View Channels, Send Messages, Embed Links, Read History
  const params = new URLSearchParams({
    client_id: clientId,
    scope: 'bot applications.commands',
    permissions: '268823632',
  });
  return `https://discord.com/oauth2/authorize?${params.toString()}`;
}

export async function fetchUserGuilds(accessToken: string): Promise<DiscordGuild[]> {
  const resp = await fetch(`${DISCORD_API}/users/@me/guilds`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!resp.ok) {
    throw new Error(`Discord API returned ${resp.status} while fetching guilds.`);
  }

  const raw = (await resp.json()) as Array<{
    id: string;
    name: string;
    icon: string | null;
    owner: boolean;
    permissions: string;
  }>;

  return raw.map((g) => {
    let perms = 0n;
    try {
      perms = BigInt(g.permissions || '0');
    } catch {
      perms = 0n;
    }
    const canManage =
      g.owner || (perms & ADMINISTRATOR_FLAG) !== 0n || (perms & MANAGE_GUILD_FLAG) !== 0n;
    return {
      id: g.id,
      name: g.name,
      icon: g.icon,
      owner: g.owner,
      permissions: g.permissions,
      canManage,
    };
  });
}

async function discordBotRequest(
  path: string,
  token: string,
  options: RequestInit = {},
  attempt = 0,
): Promise<Response> {
  const resp = await fetch(`${DISCORD_API}${path}`, {
    ...options,
    headers: {
      Authorization: `Bot ${token}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (resp.status === 429 && attempt < 4) {
    const body = (await resp.json().catch(() => ({}))) as { retry_after?: number };
    const waitMs = Math.min(8000, Math.ceil((body.retry_after || 1) * 1000) + 150);
    await new Promise((r) => setTimeout(r, waitMs));
    return discordBotRequest(path, token, options, attempt + 1);
  }

  return resp;
}

const DISCORD_CHANNEL_TYPE: Record<string, number> = {
  text: 0,
  voice: 2,
  announcement: 5,
  forum: 15,
};

export interface ApplyStepResult {
  kind: 'role' | 'category' | 'channel';
  name: string;
  status: 'created' | 'skipped' | 'error';
  message?: string;
}

export async function applyBlueprintToGuild(
  guildId: string,
  blueprint: ServerBlueprint,
): Promise<{
  guildName: string;
  rolesCreated: number;
  categoriesCreated: number;
  channelsCreated: number;
  steps: ApplyStepResult[];
}> {
  const botToken = process.env['DISCORD_BOT_TOKEN'];
  if (!botToken) {
    throw new Error('BOT_TOKEN_MISSING');
  }

  const guildResp = await discordBotRequest(`/guilds/${encodeURIComponent(guildId)}`, botToken);
  if (!guildResp.ok) {
    if (guildResp.status === 404 || guildResp.status === 403) {
      throw new Error('البوت غير مضاف لهذا السيرفر أو لا يملك الصلاحيات الكافية.');
    }
    throw new Error(`فشل الاتصال بـ Discord API (${guildResp.status}).`);
  }
  const guildData = (await guildResp.json()) as { id: string; name: string };

  const existingRolesResp = await discordBotRequest(
    `/guilds/${encodeURIComponent(guildId)}/roles`,
    botToken,
  );
  const existingRoles = existingRolesResp.ok
    ? ((await existingRolesResp.json()) as Array<{ id: string; name: string }>)
    : [];

  const roleMap = new Map<string, string>();
  for (const r of existingRoles) {
    roleMap.set(r.name.toLowerCase(), r.id);
  }

  const steps: ApplyStepResult[] = [];
  let rolesCreated = 0;
  let categoriesCreated = 0;
  let channelsCreated = 0;

  // Create roles bottom-to-top
  for (const role of [...blueprint.roles].reverse()) {
    const displayName = role.emoji ? `${role.emoji}・${role.name}` : role.name;
    if (roleMap.has(displayName.toLowerCase()) || roleMap.has(role.name.toLowerCase())) {
      steps.push({ kind: 'role', name: displayName, status: 'skipped', message: 'موجود مسبقاً' });
      continue;
    }
    const colorInt = parseInt(role.color.replace('#', ''), 16) || 0;
    const createRoleResp = await discordBotRequest(
      `/guilds/${encodeURIComponent(guildId)}/roles`,
      botToken,
      {
        method: 'POST',
        body: JSON.stringify({
          name: displayName.slice(0, 100),
          permissions: computePermissionBitfield(role.permissions),
          color: colorInt,
          hoist: role.hoist,
          mentionable: role.mentionable,
        }),
      },
    );

    if (createRoleResp.ok) {
      const created = (await createRoleResp.json()) as { id: string; name: string };
      roleMap.set(displayName.toLowerCase(), created.id);
      roleMap.set(role.name.toLowerCase(), created.id);
      rolesCreated += 1;
      steps.push({ kind: 'role', name: displayName, status: 'created' });
    } else {
      const errText = await createRoleResp.text().catch(() => '');
      steps.push({
        kind: 'role',
        name: displayName,
        status: 'error',
        message: `HTTP ${createRoleResp.status}: ${errText.slice(0, 120)}`,
      });
    }
  }

  // @everyone role id equals guildId in Discord
  const everyoneId = guildId;

  // Create categories and channels
  for (const cat of blueprint.categories) {
    const catName = formatCategoryDisplayName(cat).slice(0, 100);
    const overwrites: Array<{ id: string; type: number; allow: string; deny: string }> = [];

    if (cat.isPrivate) {
      overwrites.push({
        id: everyoneId,
        type: 0,
        allow: '0',
        deny: computePermissionBitfield(['VIEW_CHANNEL']),
      });
      for (const allowedName of cat.allowedRoles || []) {
        const matchId = [...roleMap.entries()].find(([k]) =>
          k.includes(allowedName.toLowerCase()),
        )?.[1];
        if (matchId) {
          overwrites.push({
            id: matchId,
            type: 0,
            allow: computePermissionBitfield(['VIEW_CHANNEL', 'SEND_MESSAGES']),
            deny: '0',
          });
        }
      }
    }

    const catResp = await discordBotRequest(
      `/guilds/${encodeURIComponent(guildId)}/channels`,
      botToken,
      {
        method: 'POST',
        body: JSON.stringify({
          name: catName,
          type: 4, // GUILD_CATEGORY
          permission_overwrites: overwrites,
        }),
      },
    );

    if (!catResp.ok) {
      steps.push({
        kind: 'category',
        name: catName,
        status: 'error',
        message: `HTTP ${catResp.status}`,
      });
      continue;
    }

    const createdCat = (await catResp.json()) as { id: string };
    categoriesCreated += 1;
    steps.push({ kind: 'category', name: catName, status: 'created' });

    for (const ch of cat.channels) {
      const chName = formatChannelDisplayName(ch).slice(0, 100);
      const chOverwrites = [...overwrites];
      if (ch.readOnly && !cat.isPrivate) {
        chOverwrites.push({
          id: everyoneId,
          type: 0,
          allow: computePermissionBitfield(['VIEW_CHANNEL', 'READ_MESSAGE_HISTORY']),
          deny: computePermissionBitfield(['SEND_MESSAGES']),
        });
      }

      const chBody: Record<string, unknown> = {
        name: chName,
        type: DISCORD_CHANNEL_TYPE[ch.type] ?? 0,
        parent_id: createdCat.id,
        permission_overwrites: chOverwrites,
      };
      if (ch.type !== 'voice') {
        if (ch.topic) chBody['topic'] = ch.topic.slice(0, 1024);
        if (ch.slowmodeSeconds) chBody['rate_limit_per_user'] = ch.slowmodeSeconds;
      } else if (ch.userLimit) {
        chBody['user_limit'] = ch.userLimit;
      }

      const chResp = await discordBotRequest(
        `/guilds/${encodeURIComponent(guildId)}/channels`,
        botToken,
        {
          method: 'POST',
          body: JSON.stringify(chBody),
        },
      );

      if (chResp.ok) {
        channelsCreated += 1;
        steps.push({ kind: 'channel', name: chName, status: 'created' });
      } else {
        steps.push({
          kind: 'channel',
          name: chName,
          status: 'error',
          message: `HTTP ${chResp.status}`,
        });
      }
    }
  }

  return {
    guildName: guildData.name,
    rolesCreated,
    categoriesCreated,
    channelsCreated,
    steps,
  };
}
