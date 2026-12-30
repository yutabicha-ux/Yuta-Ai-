import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBlueprintStats,
  computePermissionBitfield,
  diffBlueprints,
  generateDiscordJsDeployScript,
  mergeRolePreset,
  normalizeBlueprint,
  rolePermissionAudit,
  sanitizeHexColor,
  slugifyChannelName,
} from './blueprint';
import { GAMING_TEMPLATE, STORE_TEMPLATE } from './templates';

test('mergeRolePreset adds non-duplicate roles and maintains descending authority order', () => {
  const once = mergeRolePreset(GAMING_TEMPLATE.roles, 'games');
  assert.ok(once.length > GAMING_TEMPLATE.roles.length);
  assert.ok(once.some((r) => r.name === 'Valorant'));
  const twice = mergeRolePreset(once, 'games');
  assert.equal(twice.length, once.length);
  for (let i = 1; i < once.length; i += 1) {
    assert.ok(once[i - 1].position >= once[i].position);
  }
});

test('computePermissionBitfield combines Discord permission flags accurately', () => {
  const adminBit = computePermissionBitfield(['ADMINISTRATOR']);
  assert.equal(adminBit, '8');

  const combined = computePermissionBitfield(['VIEW_CHANNEL', 'SEND_MESSAGES']);
  assert.equal(combined, String((1n << 10n) | (1n << 11n)));
});

test('sanitizeHexColor validates and normalizes hex values', () => {
  assert.equal(sanitizeHexColor('#5865f2'), '#5865F2');
  assert.equal(sanitizeHexColor('#abc'), '#AABBCC');
  assert.equal(sanitizeHexColor('invalid', '#123456'), '#123456');
});

test('slugifyChannelName formats English text, Arabic text, and voice channels', () => {
  assert.equal(slugifyChannelName('General Chat!!', 'text'), 'general-chat');
  assert.equal(slugifyChannelName('الدردشة العامة', 'text'), 'الدردشة-العامة');
  assert.equal(slugifyChannelName('Gaming Voice 1', 'voice'), 'Gaming Voice 1');
});

test('calculateBlueprintStats counts categories, channel types, and roles', () => {
  const stats = calculateBlueprintStats(GAMING_TEMPLATE);
  assert.equal(stats.categoryCount, 5);
  assert.equal(stats.voiceChannelCount, 2);
  assert.equal(stats.announcementChannelCount, 2);
  assert.equal(stats.forumChannelCount, 1);
  assert.equal(stats.privateCategoryCount, 1);
  assert.equal(stats.roleCount, 7);
  assert.equal(
    stats.totalChannels,
    stats.textChannelCount + stats.voiceChannelCount + stats.announcementChannelCount + stats.forumChannelCount,
  );
});

test('normalizeBlueprint sorts roles by authority descending and filters bad permissions', () => {
  const normalized = normalizeBlueprint({
    name: 'Test Server',
    serverType: 'gaming',
    roles: [
      { id: '1', name: 'Member', color: '#fff', hoist: false, mentionable: false, position: 10, permissions: ['SEND_MESSAGES', 'INVALID_PERM' as never] },
      { id: '2', name: 'Owner', color: '#f59e0b', hoist: true, mentionable: false, position: 100, permissions: ['ADMINISTRATOR'] },
    ],
    categories: [
      {
        id: 'c1',
        name: 'Info',
        channels: [{ id: 'ch1', name: 'rules', type: 'text', slowmodeSeconds: -5 }],
      },
    ],
  });

  assert.equal(normalized.roles[0].name, 'Owner');
  assert.equal(normalized.roles[1].color, '#FFFFFF');
  assert.deepEqual(normalized.roles[1].permissions, ['SEND_MESSAGES']);
  assert.equal(normalized.categories[0].channels[0].slowmodeSeconds, 0);
});

test('diffBlueprints detects added and removed categories and roles', () => {
  const diff = diffBlueprints(GAMING_TEMPLATE, STORE_TEMPLATE);
  assert.ok(diff.addedCategories.length > 0);
  assert.ok(diff.removedCategories.length > 0);
  assert.ok(diff.addedRoles.includes('Verified Seller'));
});

test('rolePermissionAudit flags overly permissive non-staff roles', () => {
  const audit = rolePermissionAudit({
    id: 'bad',
    name: 'Member',
    color: '#94A3B8',
    hoist: false,
    mentionable: false,
    position: 10,
    permissions: ['ADMINISTRATOR', 'BAN_MEMBERS'],
  });
  assert.equal(audit.isHighPrivilege, true);
  assert.ok(audit.warnings.length >= 2);
});

test('generateDiscordJsDeployScript outputs executable discord.js v14 blueprint code', () => {
  const script = generateDiscordJsDeployScript(GAMING_TEMPLATE);
  assert.match(script, /ChannelType\.GuildCategory/);
  assert.match(script, /Apex Arena Gaming/);
  assert.match(script, /DISCORD_BOT_TOKEN/);
});
