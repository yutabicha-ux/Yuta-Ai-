import { GoogleGenAI } from '@google/genai';
import type {
  DesignStyle,
  NamingLanguage,
  ServerBlueprint,
  ServerTypeId,
} from '../src/types/discord';
import { normalizeBlueprint } from '../src/lib/blueprint';

let cachedClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env['GEMINI_API_KEY'];
  if (!apiKey) {
    throw new Error('لم يتم ضبط مفتاح Gemini API في إعدادات Secrets.');
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedClient;
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env['GEMINI_API_KEY']);
}

const BLUEPRINT_SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string', description: 'Professional Discord server name' },
    iconEmoji: { type: 'string', description: 'Single emoji representing the server' },
    accentColor: { type: 'string', description: 'Hex color like #5865F2' },
    description: { type: 'string', description: 'Concise Arabic summary of this server architecture' },
    welcomeMessage: { type: 'string', description: 'Welcome message in Arabic for new members' },
    rules: {
      type: 'array',
      items: { type: 'string' },
      description: '4 to 6 concise Arabic server rules',
    },
    roles: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          emoji: { type: 'string' },
          color: { type: 'string', description: 'Hex color e.g. #F59E0B' },
          hoist: { type: 'boolean' },
          mentionable: { type: 'boolean' },
          position: { type: 'integer' },
          description: { type: 'string' },
          group: { type: 'string', enum: ['staff', 'vip', 'member', 'level', 'color', 'game', 'bot'] },
          permissions: {
            type: 'array',
            items: {
              type: 'string',
              enum: [
                'ADMINISTRATOR',
                'MANAGE_GUILD',
                'MANAGE_ROLES',
                'MANAGE_CHANNELS',
                'KICK_MEMBERS',
                'BAN_MEMBERS',
                'MODERATE_MEMBERS',
                'MANAGE_MESSAGES',
                'VIEW_AUDIT_LOG',
                'VIEW_CHANNEL',
                'SEND_MESSAGES',
                'EMBED_LINKS',
                'ATTACH_FILES',
                'ADD_REACTIONS',
                'READ_MESSAGE_HISTORY',
                'CONNECT',
                'SPEAK',
                'STREAM',
                'MUTE_MEMBERS',
                'MOVE_MEMBERS',
                'CREATE_INSTANT_INVITE',
              ],
            },
          },
        },
        required: ['name', 'color', 'hoist', 'position', 'permissions'],
      },
    },
    categories: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          emoji: { type: 'string' },
          isPrivate: { type: 'boolean' },
          allowedRoles: { type: 'array', items: { type: 'string' } },
          channels: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                emoji: { type: 'string' },
                type: { type: 'string', enum: ['text', 'voice', 'announcement', 'forum'] },
                topic: { type: 'string' },
                slowmodeSeconds: { type: 'integer' },
                userLimit: { type: 'integer' },
                isPrivate: { type: 'boolean' },
                readOnly: { type: 'boolean' },
                allowedRoles: { type: 'array', items: { type: 'string' } },
              },
              required: ['name', 'type'],
            },
          },
        },
        required: ['name', 'channels'],
      },
    },
  },
  required: ['name', 'description', 'roles', 'categories'],
};

const ARCHITECT_SYSTEM_INSTRUCTION = `You are an elite Discord Server Architect and Community Systems Designer.
Your job is to design highly organized, professional, realistic Discord servers — never random channels.
Follow these strict rules:
1. Always follow least-privilege security: ONLY Owner (and optionally top Administrator) gets ADMINISTRATOR. Moderators, Support, VIP, Member, Bots must NEVER get ADMINISTRATOR.
2. Always include well-structured categories appropriate to the server type (e.g., INFORMATION, COMMUNITY, domain-specific section, SUPPORT/TICKETS, private STAFF with isPrivate: true).
3. Put readOnly: true on announcement, rules, welcome, self-roles, tos, and log channels.
4. Put appropriate emojis when style is "decorated" or "clean", omit emojis if style is "minimal".
5. Write descriptions, topics, welcomeMessage, and rules in natural, clear Arabic.
6. Write category, channel, and role names in the requested naming language (English lowercase-hyphen for text channels if "en", clean Arabic hyphenated if "ar").
7. Include 6 to 10 meaningful roles sorted from highest authority (position: 100) to lowest (position: 10), using harmonious non-garish hex colors.
8. Include 4 to 6 cohesive categories with 3 to 5 channels each (mix of text, announcement, forum, and voice channels with realistic userLimit).`;

export interface GenerateBlueprintParams {
  serverType: ServerTypeId;
  prompt: string;
  language: NamingLanguage;
  style: DesignStyle;
  imageBase64?: string;
  imageMimeType?: string;
}

export async function generateServerBlueprint(
  params: GenerateBlueprintParams,
): Promise<ServerBlueprint> {
  const ai = getAiClient();
  const hasImage = Boolean(params.imageBase64 && params.imageMimeType);

  const instructionText = hasImage
    ? `حلل صورة سيرفر Discord المرفقة بدقة (ترتيب الأقسام، نمط التسمية، الإيموجي، الألوان، الأدوار، القنوات الصوتية والنصية) ثم أنشئ تصميماً احترافياً مستوحى منها ومحسّناً ليكون مناسبـاً لـ ${params.serverType}.
ملاحظات المستخدم الإضافية: ${params.prompt || 'صمم سيرفراً مشابهاً ومنظماً مع صلاحيات دقيقة.'}
لغة أسماء القنوات والأقسام: ${params.language === 'ar' ? 'العربية' : 'English'}
الأسلوب البصري: ${params.style}`
    : `أنشئ تصميماً متكاملاً واحترافياً لسيرفر Discord من نوع "${params.serverType}".
وصف المستخدم: ${params.prompt}
لغة أسماء القنوات والأقسام: ${params.language === 'ar' ? 'العربية' : 'English'}
الأسلوب البصري: ${params.style}`;

  const inputPayload = hasImage
    ? [
        {
          type: 'image' as const,
          mime_type: params.imageMimeType!,
          data: params.imageBase64!,
        },
        {
          type: 'text' as const,
          text: instructionText,
        },
      ]
    : instructionText;

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: inputPayload,
    system_instruction: ARCHITECT_SYSTEM_INSTRUCTION,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: BLUEPRINT_SCHEMA,
    },
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('لم يُرجع نموذج الذكاء الاصطناعي تصميماً. حاول مرة أخرى بوصف أوضح.');
  }

  let parsed: Partial<ServerBlueprint>;
  try {
    parsed = JSON.parse(text) as Partial<ServerBlueprint>;
  } catch {
    throw new Error('تعذرت قراءة استجابة الذكاء الاصطناعي كـ JSON صالح.');
  }

  return normalizeBlueprint(
    {
      ...parsed,
      serverType: params.serverType,
      language: params.language,
      style: params.style,
      source: hasImage ? 'screenshot' : 'ai',
    },
    params.serverType,
  );
}

const CHAT_REFINE_SCHEMA = {
  type: 'object',
  properties: {
    reply: {
      type: 'string',
      description: 'Friendly, concise Arabic reply explaining what was modified and why.',
    },
    summary: {
      type: 'string',
      description: 'Short Arabic one-line summary of the changes (e.g., إضافة قسم التذاكر ودور الدعم).',
    },
    updatedBlueprint: BLUEPRINT_SCHEMA,
  },
  required: ['reply', 'summary', 'updatedBlueprint'],
};

export interface ChatRefineParams {
  message: string;
  blueprint: ServerBlueprint;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export async function chatRefineBlueprint(params: ChatRefineParams): Promise<{
  reply: string;
  summary: string;
  updatedBlueprint: ServerBlueprint;
}> {
  const ai = getAiClient();

  const recentHistory = (params.history || [])
    .slice(-6)
    .map((h) => `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.content}`)
    .join('\n');

  const compactBlueprint = {
    name: params.blueprint.name,
    serverType: params.blueprint.serverType,
    language: params.blueprint.language,
    style: params.blueprint.style,
    iconEmoji: params.blueprint.iconEmoji,
    accentColor: params.blueprint.accentColor,
    description: params.blueprint.description,
    welcomeMessage: params.blueprint.welcomeMessage,
    rules: params.blueprint.rules,
    roles: params.blueprint.roles.map((r) => ({
      name: r.name,
      emoji: r.emoji,
      color: r.color,
      hoist: r.hoist,
      mentionable: r.mentionable,
      position: r.position,
      group: r.group,
      description: r.description,
      permissions: r.permissions,
    })),
    categories: params.blueprint.categories.map((cat) => ({
      name: cat.name,
      emoji: cat.emoji,
      isPrivate: cat.isPrivate,
      allowedRoles: cat.allowedRoles,
      channels: cat.channels.map((ch) => ({
        name: ch.name,
        emoji: ch.emoji,
        type: ch.type,
        topic: ch.topic,
        slowmodeSeconds: ch.slowmodeSeconds,
        userLimit: ch.userLimit,
        isPrivate: ch.isPrivate,
        readOnly: ch.readOnly,
        allowedRoles: ch.allowedRoles,
      })),
    })),
  };

  const prompt = `التصميم الحالي لسيرفر Discord (JSON):
${JSON.stringify(compactBlueprint)}

${recentHistory ? `المحادثة السابقة:\n${recentHistory}\n` : ''}
طلب التعديل من المستخدم:
"${params.message}"

نفّذ طلب المستخدم على التصميم الحالي بدقة، وحافظ على الأقسام والأدوار غير المطلوب حذفها، ثم أعد التصميم الكامل المحدث داخل updatedBlueprint مع رد عربي واضح ومختصر داخل reply وملخص سطر واحد داخل summary.`;

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: prompt,
    system_instruction: ARCHITECT_SYSTEM_INSTRUCTION,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: CHAT_REFINE_SCHEMA,
    },
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('لم يصل رد من مساعد الذكاء الاصطناعي.');
  }

  const parsed = JSON.parse(text) as {
    reply: string;
    summary: string;
    updatedBlueprint: Partial<ServerBlueprint>;
  };

  const detectedLanguage: NamingLanguage =
    /إنجليز|انجليز|english/i.test(params.message)
      ? 'en'
      : /عرب|arabic/i.test(params.message)
        ? 'ar'
        : params.blueprint.language;

  return {
    reply: parsed.reply || 'تم تجهيز التعديلات المطلوبة على التصميم.',
    summary: parsed.summary || 'تحديث تصميم السيرفر',
    updatedBlueprint: normalizeBlueprint(
      {
        ...parsed.updatedBlueprint,
        id: params.blueprint.id,
        serverType: params.blueprint.serverType,
        language: detectedLanguage,
        style: params.blueprint.style,
        createdAt: params.blueprint.createdAt,
        source: 'ai',
      },
      params.blueprint.serverType,
    ),
  };
}
