import type {
  BlueprintDiff,
  BlueprintStats,
  ChannelType,
  DiscordCategory,
  DiscordChannel,
  DiscordRole,
  PermissionKey,
  ServerBlueprint,
  ServerTypeId,
} from '../types/discord';

export const PERMISSION_BITS: Record<PermissionKey, bigint> = {
  CREATE_INSTANT_INVITE: 1n << 0n,
  KICK_MEMBERS: 1n << 1n,
  BAN_MEMBERS: 1n << 2n,
  ADMINISTRATOR: 1n << 3n,
  MANAGE_CHANNELS: 1n << 4n,
  MANAGE_GUILD: 1n << 5n,
  ADD_REACTIONS: 1n << 6n,
  VIEW_AUDIT_LOG: 1n << 7n,
  VIEW_CHANNEL: 1n << 10n,
  SEND_MESSAGES: 1n << 11n,
  MANAGE_MESSAGES: 1n << 13n,
  EMBED_LINKS: 1n << 14n,
  ATTACH_FILES: 1n << 15n,
  READ_MESSAGE_HISTORY: 1n << 16n,
  CONNECT: 1n << 20n,
  SPEAK: 1n << 21n,
  MUTE_MEMBERS: 1n << 22n,
  MOVE_MEMBERS: 1n << 24n,
  MANAGE_ROLES: 1n << 28n,
  STREAM: 1n << 9n,
  MODERATE_MEMBERS: 1n << 40n,
};

export const PERMISSION_LABELS_AR: Record<PermissionKey, string> = {
  ADMINISTRATOR: 'صلاحية المدير الكامل',
  MANAGE_GUILD: 'إدارة السيرفر',
  MANAGE_ROLES: 'إدارة الأدوار',
  MANAGE_CHANNELS: 'إدارة القنوات',
  KICK_MEMBERS: 'طرد الأعضاء',
  BAN_MEMBERS: 'حظر الأعضاء',
  MODERATE_MEMBERS: 'كتم مؤقت (Timeout)',
  MANAGE_MESSAGES: 'إدارة وحذف الرسائل',
  VIEW_AUDIT_LOG: 'عرض سجل التدقيق',
  VIEW_CHANNEL: 'مشاهدة القناة',
  SEND_MESSAGES: 'إرسال الرسائل',
  EMBED_LINKS: 'إرسال الروابط المضمنة',
  ATTACH_FILES: 'رفع الملفات والصور',
  ADD_REACTIONS: 'إضافة التفاعلات',
  READ_MESSAGE_HISTORY: 'قراءة سجل الرسائل',
  CONNECT: 'الاتصال بالصوت',
  SPEAK: 'التحدث في الصوت',
  STREAM: 'مشاركة الشاشة',
  MUTE_MEMBERS: 'كتم الأعضاء صوتياً',
  MOVE_MEMBERS: 'نقل الأعضاء بين الرومات',
  CREATE_INSTANT_INVITE: 'إنشاء دعوة',
};

export const SERVER_TYPE_META: Record<
  ServerTypeId,
  { labelAr: string; labelEn: string; descriptionAr: string; accent: string }
> = {
  gaming: {
    labelAr: 'سيرفر ألعاب',
    labelEn: 'Gaming Server',
    descriptionAr: 'بطولات، فرق، رومات صوتية للألعاب، وأدوار الرتب.',
    accent: '#5865F2',
  },
  store: {
    labelAr: 'متجر إلكتروني',
    labelEn: 'Store Server',
    descriptionAr: 'أقسام بيع وشراء، تذاكر طلبات، تقييمات، ودعم فني.',
    accent: '#7C3AED',
  },
  community: {
    labelAr: 'مجتمع عام',
    labelEn: 'Community Server',
    descriptionAr: 'دردشة، فعاليات، مسابقات، اقتراحات، ونظام مستويات.',
    accent: '#3B82F6',
  },
  developer: {
    labelAr: 'سيرفر مطورين و AI',
    labelEn: 'Developer & AI',
    descriptionAr: 'مناقشات برمجية، مشاركة مشاريع، أدوات AI، ومساعدة تقنية.',
    accent: '#6366F1',
  },
  business: {
    labelAr: 'شركة وأعمال',
    labelEn: 'Business Server',
    descriptionAr: 'تنظيم الفرق، اجتماعات، مشاريع، إعلانات داخلية، وموارد.',
    accent: '#0EA5E9',
  },
  fivem: {
    labelAr: 'سيرفر FiveM RP',
    labelEn: 'FiveM Server',
    descriptionAr: 'تفعيل، قوانين الرول بلاي، شكاوى، شرطة وإسعاف، وعصابات.',
    accent: '#EC4899',
  },
  roblox: {
    labelAr: 'مجتمع Roblox',
    labelEn: 'Roblox Community',
    descriptionAr: 'تحديثات الماب، تداولات، فعاليات، وأدوار المطورين.',
    accent: '#EF4444',
  },
  streaming: {
    labelAr: 'سيرفر ستريمنج',
    labelEn: 'Streaming Server',
    descriptionAr: 'إشعارات البث المباشر، لقطات، دردشة المتابعين، والمشتركين.',
    accent: '#8B5CF6',
  },
  education: {
    labelAr: 'سيرفر تعليمي',
    labelEn: 'Education Server',
    descriptionAr: 'مقررات، جلسات مذاكرة صوتية، مصادر، ومساعدة الطلاب.',
    accent: '#10B981',
  },
};

export function createId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function computePermissionBitfield(permissions: PermissionKey[]): string {
  let bits = 0n;
  for (const perm of permissions) {
    const bit = PERMISSION_BITS[perm];
    if (bit !== undefined) {
      bits |= bit;
    }
  }
  return bits.toString();
}

export function sanitizeHexColor(input: string | undefined, fallback = '#5865F2'): string {
  if (!input) return fallback;
  const trimmed = input.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9A-Fa-f]{3}$/.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

export function formatChannelDisplayName(channel: Pick<DiscordChannel, 'name' | 'emoji' | 'type'>): string {
  const cleanName = channel.name.trim();
  if (channel.emoji && !cleanName.includes(channel.emoji)) {
    return `${channel.emoji}・${cleanName}`;
  }
  return cleanName;
}

export function formatCategoryDisplayName(category: Pick<DiscordCategory, 'name' | 'emoji'>): string {
  const cleanName = category.name.trim();
  if (category.emoji && !cleanName.includes(category.emoji)) {
    return `${category.emoji}・${cleanName}`;
  }
  return cleanName;
}

export function slugifyChannelName(name: string, type: ChannelType): string {
  if (type === 'voice') {
    return name.trim().replace(/\s+/g, ' ').slice(0, 90) || 'Voice Room';
  }
  const hasArabic = /[\u0600-\u06FF]/.test(name);
  if (hasArabic) {
    return name
      .trim()
      .replace(/[^\u0600-\u06FFa-zA-Z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 90) || 'قناة-جديدة';
  }
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 90) || 'new-channel';
}

export function calculateBlueprintStats(blueprint: ServerBlueprint): BlueprintStats {
  let textChannelCount = 0;
  let voiceChannelCount = 0;
  let announcementChannelCount = 0;
  let forumChannelCount = 0;
  let privateCategoryCount = 0;

  for (const cat of blueprint.categories) {
    if (cat.isPrivate) privateCategoryCount += 1;
    for (const ch of cat.channels) {
      if (ch.type === 'text') textChannelCount += 1;
      else if (ch.type === 'voice') voiceChannelCount += 1;
      else if (ch.type === 'announcement') announcementChannelCount += 1;
      else if (ch.type === 'forum') forumChannelCount += 1;
    }
  }

  return {
    categoryCount: blueprint.categories.length,
    textChannelCount,
    voiceChannelCount,
    announcementChannelCount,
    forumChannelCount,
    totalChannels:
      textChannelCount + voiceChannelCount + announcementChannelCount + forumChannelCount,
    roleCount: blueprint.roles.length,
    privateCategoryCount,
  };
}

export interface RolePackPreset {
  id: 'games' | 'levels' | 'colors' | 'staff';
  labelAr: string;
  roles: Array<{
    name: string;
    emoji: string;
    color: string;
    group: DiscordRole['group'];
    hoist?: boolean;
    position: number;
    permissions: PermissionKey[];
  }>;
}

export const ROLE_PACK_PRESETS: RolePackPreset[] = [
  {
    id: 'games',
    labelAr: 'أدوار الألعاب',
    roles: [
      { name: 'Valorant', emoji: '🎯', color: '#EF4444', group: 'game', position: 18, permissions: ['VIEW_CHANNEL', 'SEND_MESSAGES'] },
      { name: 'CS:GO / CS2', emoji: '💣', color: '#F59E0B', group: 'game', position: 17, permissions: ['VIEW_CHANNEL', 'SEND_MESSAGES'] },
      { name: 'GTA V / FiveM', emoji: '🚗', color: '#F97316', group: 'game', position: 16, permissions: ['VIEW_CHANNEL', 'SEND_MESSAGES'] },
      { name: 'Minecraft', emoji: '⛏️', color: '#22C55E', group: 'game', position: 15, permissions: ['VIEW_CHANNEL', 'SEND_MESSAGES'] },
      { name: 'Fortnite', emoji: '🎮', color: '#8B5CF6', group: 'game', position: 14, permissions: ['VIEW_CHANNEL', 'SEND_MESSAGES'] },
      { name: 'League of Legends', emoji: '⚡', color: '#38BDF8', group: 'game', position: 13, permissions: ['VIEW_CHANNEL', 'SEND_MESSAGES'] },
    ],
  },
  {
    id: 'levels',
    labelAr: 'أدوار المستويات',
    roles: [
      { name: 'Level 50', emoji: '🏆', color: '#F59E0B', group: 'level', hoist: true, position: 48, permissions: ['VIEW_CHANNEL', 'SEND_MESSAGES', 'STREAM', 'EMBED_LINKS', 'ATTACH_FILES'] },
      { name: 'Level 30', emoji: '🏆', color: '#10B981', group: 'level', position: 42, permissions: ['VIEW_CHANNEL', 'SEND_MESSAGES', 'ATTACH_FILES'] },
      { name: 'Level 15', emoji: '🏆', color: '#14B8A6', group: 'level', position: 38, permissions: ['VIEW_CHANNEL', 'SEND_MESSAGES', 'EMBED_LINKS'] },
      { name: 'Level 5', emoji: '🏆', color: '#3B82F6', group: 'level', position: 34, permissions: ['VIEW_CHANNEL', 'SEND_MESSAGES'] },
      { name: 'Level 1', emoji: '🏆', color: '#64748B', group: 'level', position: 31, permissions: ['VIEW_CHANNEL', 'SEND_MESSAGES'] },
    ],
  },
  {
    id: 'colors',
    labelAr: 'أدوار الألوان',
    roles: [
      { name: 'Red', emoji: '❤️', color: '#EF4444', group: 'color', position: 24, permissions: [] },
      { name: 'Purple', emoji: '💜', color: '#A855F7', group: 'color', position: 23, permissions: [] },
      { name: 'Blue', emoji: '💙', color: '#3B82F6', group: 'color', position: 22, permissions: [] },
      { name: 'Green', emoji: '💚', color: '#22C55E', group: 'color', position: 21, permissions: [] },
      { name: 'Yellow', emoji: '💛', color: '#EAB308', group: 'color', position: 20, permissions: [] },
    ],
  },
  {
    id: 'staff',
    labelAr: 'طاقم الإدارة',
    roles: [
      { name: 'Manager', emoji: '⚡', color: '#10B981', group: 'staff', hoist: true, position: 95, permissions: ['MANAGE_GUILD', 'MANAGE_CHANNELS', 'MANAGE_ROLES', 'MANAGE_MESSAGES', 'VIEW_AUDIT_LOG', 'KICK_MEMBERS', 'BAN_MEMBERS', 'VIEW_CHANNEL', 'SEND_MESSAGES'] },
      { name: 'Staff Team', emoji: '💠', color: '#06B6D4', group: 'staff', hoist: true, position: 70, permissions: ['MODERATE_MEMBERS', 'MANAGE_MESSAGES', 'MUTE_MEMBERS', 'MOVE_MEMBERS', 'VIEW_CHANNEL', 'SEND_MESSAGES'] },
      { name: 'MVP', emoji: '🏅', color: '#F59E0B', group: 'vip', hoist: true, position: 52, permissions: ['VIEW_CHANNEL', 'SEND_MESSAGES', 'STREAM', 'EMBED_LINKS', 'ATTACH_FILES'] },
    ],
  },
];

export function mergeRolePreset(existingRoles: DiscordRole[], presetId: RolePackPreset['id']): DiscordRole[] {
  const preset = ROLE_PACK_PRESETS.find((p) => p.id === presetId);
  if (!preset) return existingRoles;
  const existingNames = new Set(existingRoles.map((r) => r.name.trim().toLowerCase()));
  const additions: DiscordRole[] = preset.roles
    .filter((r) => !existingNames.has(r.name.trim().toLowerCase()))
    .map((r) => ({
      id: createId(`role-${presetId}`),
      name: r.name,
      emoji: r.emoji,
      color: r.color,
      hoist: Boolean(r.hoist),
      mentionable: false,
      position: r.position,
      group: r.group,
      permissions: [...r.permissions],
    }));
  return [...existingRoles, ...additions].sort((a, b) => b.position - a.position);
}

export function diffBlueprints(before: ServerBlueprint, after: ServerBlueprint): BlueprintDiff {
  const beforeCats = new Set(before.categories.map((c) => c.name.trim().toLowerCase()));
  const afterCats = new Set(after.categories.map((c) => c.name.trim().toLowerCase()));

  const addedCategories = after.categories
    .filter((c) => !beforeCats.has(c.name.trim().toLowerCase()))
    .map((c) => c.name);
  const removedCategories = before.categories
    .filter((c) => !afterCats.has(c.name.trim().toLowerCase()))
    .map((c) => c.name);

  const beforeChannelKeys = new Set(
    before.categories.flatMap((c) => c.channels.map((ch) => `${c.name.toLowerCase()}::${ch.name.toLowerCase()}`)),
  );
  const afterChannelKeys = new Set(
    after.categories.flatMap((c) => c.channels.map((ch) => `${c.name.toLowerCase()}::${ch.name.toLowerCase()}`)),
  );

  let addedChannels = 0;
  for (const k of afterChannelKeys) {
    if (!beforeChannelKeys.has(k)) addedChannels += 1;
  }
  let removedChannels = 0;
  for (const k of beforeChannelKeys) {
    if (!afterChannelKeys.has(k)) removedChannels += 1;
  }

  const beforeRoles = new Set(before.roles.map((r) => r.name.trim().toLowerCase()));
  const afterRoles = new Set(after.roles.map((r) => r.name.trim().toLowerCase()));

  const addedRoles = after.roles
    .filter((r) => !beforeRoles.has(r.name.trim().toLowerCase()))
    .map((r) => r.name);
  const removedRoles = before.roles
    .filter((r) => !afterRoles.has(r.name.trim().toLowerCase()))
    .map((r) => r.name);

  return {
    addedCategories,
    removedCategories,
    addedChannels,
    removedChannels,
    addedRoles,
    removedRoles,
  };
}

const VALID_PERMISSIONS = new Set<string>(Object.keys(PERMISSION_BITS));
const VALID_TYPES = new Set<ChannelType>(['text', 'voice', 'announcement', 'forum']);
const VALID_SERVER_TYPES = new Set<ServerTypeId>(Object.keys(SERVER_TYPE_META) as ServerTypeId[]);

export function normalizeBlueprint(raw: Partial<ServerBlueprint>, fallbackType: ServerTypeId = 'gaming'): ServerBlueprint {
  const now = new Date().toISOString();
  const serverType: ServerTypeId = raw.serverType && VALID_SERVER_TYPES.has(raw.serverType)
    ? raw.serverType
    : fallbackType;

  const roles: DiscordRole[] = Array.isArray(raw.roles)
    ? raw.roles.map((r, idx) => {
        const cleanPerms = Array.isArray(r.permissions)
          ? (r.permissions.filter((p) => VALID_PERMISSIONS.has(p)) as PermissionKey[])
          : (['VIEW_CHANNEL', 'SEND_MESSAGES', 'READ_MESSAGE_HISTORY'] as PermissionKey[]);
        return {
          id: r.id || createId(`role-${idx}`),
          name: (r.name || `Role ${idx + 1}`).trim().slice(0, 64),
          emoji: r.emoji ? String(r.emoji).slice(0, 4) : undefined,
          color: sanitizeHexColor(r.color, '#94A3B8'),
          hoist: Boolean(r.hoist ?? idx < 5),
          mentionable: Boolean(r.mentionable ?? false),
          position: typeof r.position === 'number' ? r.position : Math.max(1, 100 - idx * 5),
          permissions: cleanPerms,
          description: r.description ? String(r.description).slice(0, 180) : undefined,
          group: r.group,
        };
      })
    : [];

  const categories: DiscordCategory[] = Array.isArray(raw.categories)
    ? raw.categories.map((cat, cIdx) => {
        const channels: DiscordChannel[] = Array.isArray(cat.channels)
          ? cat.channels.map((ch, chIdx) => {
              const chType: ChannelType = ch.type && VALID_TYPES.has(ch.type) ? ch.type : 'text';
              return {
                id: ch.id || createId(`ch-${cIdx}-${chIdx}`),
                name: (ch.name || `channel-${chIdx + 1}`).trim().slice(0, 90),
                emoji: ch.emoji ? String(ch.emoji).slice(0, 4) : undefined,
                type: chType,
                topic: ch.topic ? String(ch.topic).slice(0, 260) : undefined,
                slowmodeSeconds:
                  typeof ch.slowmodeSeconds === 'number' && ch.slowmodeSeconds >= 0
                    ? Math.min(21600, Math.round(ch.slowmodeSeconds))
                    : 0,
                userLimit:
                  typeof ch.userLimit === 'number' && ch.userLimit >= 0
                    ? Math.min(99, Math.round(ch.userLimit))
                    : 0,
                isPrivate: Boolean(ch.isPrivate ?? cat.isPrivate),
                allowedRoles: Array.isArray(ch.allowedRoles)
                  ? ch.allowedRoles.map(String)
                  : Array.isArray(cat.allowedRoles)
                    ? cat.allowedRoles.map(String)
                    : undefined,
                readOnly: Boolean(ch.readOnly ?? chType === 'announcement'),
                sampleMessages: Array.isArray(ch.sampleMessages) ? ch.sampleMessages.slice(0, 4) : undefined,
              };
            })
          : [];
        return {
          id: cat.id || createId(`cat-${cIdx}`),
          name: (cat.name || `CATEGORY ${cIdx + 1}`).trim().slice(0, 80),
          emoji: cat.emoji ? String(cat.emoji).slice(0, 4) : undefined,
          isPrivate: Boolean(cat.isPrivate),
          allowedRoles: Array.isArray(cat.allowedRoles) ? cat.allowedRoles.map(String) : undefined,
          channels,
        };
      })
    : [];

  return {
    id: raw.id || createId('bp'),
    name: (raw.name || 'New Discord Server').trim().slice(0, 80),
    serverType,
    description: (raw.description || '').trim().slice(0, 400),
    iconEmoji: raw.iconEmoji ? String(raw.iconEmoji).slice(0, 4) : '🎮',
    accentColor: sanitizeHexColor(raw.accentColor, SERVER_TYPE_META[serverType].accent),
    language: raw.language === 'ar' ? 'ar' : 'en',
    style: raw.style === 'minimal' || raw.style === 'decorated' ? raw.style : 'clean',
    welcomeMessage: raw.welcomeMessage ? String(raw.welcomeMessage).slice(0, 800) : undefined,
    rules: Array.isArray(raw.rules) ? raw.rules.map(String).slice(0, 12) : undefined,
    roles: roles.sort((a, b) => b.position - a.position),
    categories,
    createdAt: raw.createdAt || now,
    updatedAt: now,
    source: raw.source || 'manual',
  };
}

export function rolePermissionAudit(role: DiscordRole): { isHighPrivilege: boolean; warnings: string[] } {
  const warnings: string[] = [];
  const hasAdmin = role.permissions.includes('ADMINISTRATOR');
  const isStaffName = /owner|admin|manager|مؤسس|مدير|إدارة/i.test(role.name);

  if (hasAdmin && !isStaffName) {
    warnings.push(`الدور "${role.name}" يمتلك صلاحية ADMINISTRATOR رغم أنه ليس دور إدارة عليا.`);
  }
  if (role.permissions.includes('BAN_MEMBERS') && /member|vip|bot|عضو|مميز/i.test(role.name)) {
    warnings.push(`الدور "${role.name}" يمتلك صلاحية الحظر BAN_MEMBERS.`);
  }
  return {
    isHighPrivilege: hasAdmin || role.permissions.includes('MANAGE_GUILD') || role.permissions.includes('MANAGE_ROLES'),
    warnings,
  };
}

export function generateDiscordJsDeployScript(blueprint: ServerBlueprint): string {
  const safeJson = JSON.stringify(
    {
      name: blueprint.name,
      roles: blueprint.roles.map((r) => ({
        name: r.emoji ? `${r.emoji}・${r.name}` : r.name,
        color: r.color,
        hoist: r.hoist,
        mentionable: r.mentionable,
        permissions: r.permissions,
      })),
      categories: blueprint.categories.map((cat) => ({
        name: formatCategoryDisplayName(cat),
        isPrivate: Boolean(cat.isPrivate),
        allowedRoles: cat.allowedRoles || [],
        channels: cat.channels.map((ch) => ({
          name: formatChannelDisplayName(ch),
          type: ch.type,
          topic: ch.topic || '',
          readOnly: Boolean(ch.readOnly),
          isPrivate: Boolean(ch.isPrivate),
          slowmodeSeconds: ch.slowmodeSeconds || 0,
          userLimit: ch.userLimit || 0,
          allowedRoles: ch.allowedRoles || [],
        })),
      })),
    },
    null,
    2,
  );

  return `// Discord AI Builder — Auto-Deploy Script (discord.js v14)
// Requirements: npm install discord.js dotenv
// Set DISCORD_BOT_TOKEN and TARGET_GUILD_ID in your .env file

import 'dotenv/config';
import {
  Client,
  GatewayIntentBits,
  ChannelType,
  PermissionFlagsBits,
} from 'discord.js';

const BLUEPRINT = ${safeJson};

const CHANNEL_TYPE_MAP = {
  text: ChannelType.GuildText,
  voice: ChannelType.GuildVoice,
  announcement: ChannelType.GuildAnnouncement,
  forum: ChannelType.GuildForum,
};

function resolvePermissions(keys = []) {
  return keys
    .map((k) => PermissionFlagsBits[k])
    .filter((v) => typeof v === 'bigint');
}

async function deploy() {
  const token = process.env.DISCORD_BOT_TOKEN;
  const guildId = process.env.TARGET_GUILD_ID;

  if (!token || !guildId) {
    throw new Error('Missing DISCORD_BOT_TOKEN or TARGET_GUILD_ID in .env');
  }

  const client = new Client({ intents: [GatewayIntentBits.Guilds] });
  await client.login(token);

  const guild = await client.guilds.fetch(guildId);
  console.log(\`Deploying "\${BLUEPRINT.name}" to \${guild.name}...\`);

  // 1. Create Roles (lowest to highest so order matches)
  const roleMap = new Map();
  for (const r of [...BLUEPRINT.roles].reverse()) {
    const existing = guild.roles.cache.find((x) => x.name === r.name);
    if (existing) {
      roleMap.set(r.name, existing);
      continue;
    }
    const created = await guild.roles.create({
      name: r.name,
      color: r.color,
      hoist: r.hoist,
      mentionable: r.mentionable,
      permissions: resolvePermissions(r.permissions),
    });
    roleMap.set(r.name, created);
    console.log(\`  + Role: \${r.name}\`);
  }

  // 2. Create Categories & Channels with Permission Overwrites
  for (const cat of BLUEPRINT.categories) {
    const overwrites = [];
    if (cat.isPrivate) {
      overwrites.push({
        id: guild.roles.everyone.id,
        deny: [PermissionFlagsBits.ViewChannel],
      });
      for (const roleName of cat.allowedRoles || []) {
        const match = [...roleMap.entries()].find(([k]) =>
          k.toLowerCase().includes(roleName.toLowerCase())
        );
        if (match) {
          overwrites.push({
            id: match[1].id,
            allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages],
          });
        }
      }
    }

    const category = await guild.channels.create({
      name: cat.name,
      type: ChannelType.GuildCategory,
      permissionOverwrites: overwrites,
    });
    console.log(\`+ Category: \${cat.name}\`);

    for (const ch of cat.channels) {
      const chOverwrites = [...overwrites];
      if (ch.readOnly && !ch.isPrivate) {
        chOverwrites.push({
          id: guild.roles.everyone.id,
          deny: [PermissionFlagsBits.SendMessages],
          allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory],
        });
      }

      await guild.channels.create({
        name: ch.name,
        type: CHANNEL_TYPE_MAP[ch.type] ?? ChannelType.GuildText,
        parent: category.id,
        topic: ch.type === 'voice' ? undefined : ch.topic,
        rateLimitPerUser: ch.slowmodeSeconds || 0,
        userLimit: ch.type === 'voice' ? ch.userLimit || 0 : undefined,
        permissionOverwrites: chOverwrites,
      });
      console.log(\`  + Channel: \${ch.name} (\${ch.type})\`);
    }
  }

  console.log('Deployment completed successfully!');
  client.destroy();
}

deploy().catch((err) => {
  console.error('Deployment failed:', err);
  process.exit(1);
});
`;
}
