export type ServerTypeId =
  | 'gaming'
  | 'community'
  | 'store'
  | 'business'
  | 'fivem'
  | 'roblox'
  | 'developer'
  | 'streaming'
  | 'education';

export type ChannelType = 'text' | 'voice' | 'announcement' | 'forum';

export type NamingLanguage = 'en' | 'ar';

export type DesignStyle = 'clean' | 'decorated' | 'minimal';

export type PermissionKey =
  | 'ADMINISTRATOR'
  | 'MANAGE_GUILD'
  | 'MANAGE_ROLES'
  | 'MANAGE_CHANNELS'
  | 'KICK_MEMBERS'
  | 'BAN_MEMBERS'
  | 'MODERATE_MEMBERS'
  | 'MANAGE_MESSAGES'
  | 'VIEW_AUDIT_LOG'
  | 'VIEW_CHANNEL'
  | 'SEND_MESSAGES'
  | 'EMBED_LINKS'
  | 'ATTACH_FILES'
  | 'ADD_REACTIONS'
  | 'READ_MESSAGE_HISTORY'
  | 'CONNECT'
  | 'SPEAK'
  | 'STREAM'
  | 'MUTE_MEMBERS'
  | 'MOVE_MEMBERS'
  | 'CREATE_INSTANT_INVITE';

export interface DiscordRole {
  id: string;
  name: string;
  emoji?: string;
  color: string; // Hex e.g. #5865F2
  hoist: boolean;
  mentionable: boolean;
  position: number; // Higher = higher authority
  permissions: PermissionKey[];
  description?: string;
  group?: 'staff' | 'vip' | 'member' | 'level' | 'color' | 'game' | 'bot';
}

export interface ChannelPermissionOverride {
  roleName: string;
  allow: PermissionKey[];
  deny: PermissionKey[];
}

export interface DiscordChannel {
  id: string;
  name: string;
  emoji?: string;
  type: ChannelType;
  topic?: string;
  slowmodeSeconds?: number;
  userLimit?: number; // For voice channels
  isPrivate?: boolean;
  allowedRoles?: string[]; // Role names allowed to view if private
  readOnly?: boolean; // @everyone cannot send messages
  overrides?: ChannelPermissionOverride[];
  sampleMessages?: Array<{
    author: string;
    roleColor: string;
    isBot?: boolean;
    content: string;
    timestamp: string;
  }>;
}

export interface DiscordCategory {
  id: string;
  name: string;
  emoji?: string;
  isPrivate?: boolean;
  allowedRoles?: string[];
  channels: DiscordChannel[];
}

export interface ServerBlueprint {
  id: string;
  name: string;
  serverType: ServerTypeId;
  description: string;
  iconEmoji: string;
  accentColor: string;
  language: NamingLanguage;
  style: DesignStyle;
  welcomeMessage?: string;
  rules?: string[];
  roles: DiscordRole[];
  categories: DiscordCategory[];
  createdAt: string;
  updatedAt: string;
  source?: 'template' | 'ai' | 'screenshot' | 'manual';
}

export interface SavedDesignRecord {
  id: string;
  blueprint: ServerBlueprint;
  lastAppliedGuildId?: string;
  lastAppliedGuildName?: string;
  lastAppliedAt?: string;
  version: number;
}

export interface OperationLog {
  id: string;
  timestamp: string;
  action:
    | 'ai_generate'
    | 'ai_refine'
    | 'screenshot_analyze'
    | 'design_save'
    | 'design_delete'
    | 'design_edit'
    | 'discord_apply'
    | 'export_script'
    | 'export_json';
  status: 'success' | 'warning' | 'error' | 'info';
  title: string;
  details: string;
  designId?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  summary?: string;
  proposedBlueprint?: ServerBlueprint;
  applied?: boolean;
  error?: boolean;
}

export interface DiscordUser {
  id: string;
  username: string;
  globalName?: string;
  avatar?: string | null;
}

export interface DiscordGuild {
  id: string;
  name: string;
  icon: string | null;
  owner: boolean;
  permissions: string;
  canManage: boolean;
}

export interface ConfigStatus {
  discordOAuthConfigured: boolean;
  discordBotConfigured: boolean;
  geminiConfigured: boolean;
  redirectUri: string;
  botInviteUrl: string | null;
}

export interface BlueprintStats {
  categoryCount: number;
  textChannelCount: number;
  voiceChannelCount: number;
  announcementChannelCount: number;
  forumChannelCount: number;
  totalChannels: number;
  roleCount: number;
  privateCategoryCount: number;
}

export interface BlueprintDiff {
  addedCategories: string[];
  removedCategories: string[];
  addedChannels: number;
  removedChannels: number;
  addedRoles: string[];
  removedRoles: string[];
}
