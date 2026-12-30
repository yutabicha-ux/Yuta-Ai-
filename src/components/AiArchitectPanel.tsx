import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import type {
  ChatMessage,
  DesignStyle,
  NamingLanguage,
  ServerBlueprint,
  ServerTypeId,
} from '../types/discord';
import { SERVER_TYPE_META, createId, diffBlueprints } from '../lib/blueprint';
import { BrandMark } from './BrandMark';

interface AiArchitectPanelProps {
  blueprint: ServerBlueprint;
  initialPrompt?: string;
  onConsumeInitialPrompt?: () => void;
  onBlueprintGenerated: (next: ServerBlueprint) => void;
  onApplyProposed: (next: ServerBlueprint, summary: string) => void;
  onOpenPreview: () => void;
}

const SERVER_TYPES = Object.keys(SERVER_TYPE_META) as ServerTypeId[];

const STARTER_CARDS = [
  {
    title: 'متجر ألعاب إلكترونية',
    prompt:
      'أريد سيرفر متجر ألعاب إلكترونية احترافي يحتوي على أقسام بيع وشراء ودعم فني ومسابقات وإعلانات مع نظام تذاكر.',
  },
  {
    title: 'سيرفر ألعاب وبطولات',
    prompt:
      'سيرفر ألعاب تنافسي لـ Valorant و CS2 مع رومات فرق وبطولات وأدوار مستويات وألعاب وقسم إدارة خاص.',
  },
  {
    title: 'مجتمع مطورين و AI',
    prompt:
      'مجتمع مطورين وذكاء اصطناعي مع قنوات مشاركة مشاريع ومراجعة كود ومنتدى مساعدة وغرف مذاكرة صوتية.',
  },
];

const QUICK_CHAT_COMMANDS = [
  'أضف نظام تذاكر احترافي',
  'اجعل السيرفر مناسباً لمتجر إلكتروني',
  'أضف قنوات خاصة بالمشرفين',
  'غير أسماء القنوات إلى الإنجليزية',
  'أضف نظام ترحيب ومستويات',
  'نظم السيرفر من جديد واجعله أكثر احترافية',
];

export function AiArchitectPanel({
  blueprint,
  initialPrompt,
  onConsumeInitialPrompt,
  onBlueprintGenerated,
  onApplyProposed,
  onOpenPreview,
}: AiArchitectPanelProps) {
  const [mode, setMode] = useState<'create' | 'refine'>('create');
  const [serverType, setServerType] = useState<ServerTypeId>(blueprint.serverType || 'gaming');
  const [language, setLanguage] = useState<NamingLanguage>(blueprint.language || 'en');
  const [style, setStyle] = useState<DesignStyle>(blueprint.style || 'decorated');
  const [composerText, setComposerText] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialPrompt) {
      setComposerText(initialPrompt);
      setMode('create');
      onConsumeInitialPrompt?.();
    }
  }, [initialPrompt, onConsumeInitialPrompt]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, loading]);

  const handleImagePick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('يرجى اختيار ملف صورة صالح (PNG, JPG, WebP).');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError('حجم الصورة يجب ألا يتجاوز 4 ميجابايت.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setImagePreview(dataUrl);
      setImageBase64(dataUrl.split(',')[1] || '');
      setImageMimeType(file.type);
      setMode('create');
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setImagePreview(null);
    setImageBase64(null);
    setImageMimeType(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const startNewChat = () => {
    setMessages([]);
    setComposerText('');
    clearImage();
    setError(null);
    setMode('create');
  };

  const handleSubmit = async (overrideText?: string) => {
    const text = (overrideText ?? composerText).trim();
    if ((!text && !imageBase64) || loading) return;

    setError(null);
    const timeLabel = new Date().toLocaleTimeString('ar-EG', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userMsg: ChatMessage = {
      id: createId('u'),
      role: 'user',
      content: text || 'تحليل الصورة المرفقة وبناء تصميم سيرفر Discord مشابه.',
      timestamp: timeLabel,
    };
    setMessages((prev) => [...prev, userMsg]);
    setComposerText('');
    setLoading(true);

    try {
      if (mode === 'create' || imageBase64) {
        const resp = await fetch('/api/ai/generate-blueprint', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            serverType,
            prompt: text,
            language,
            style,
            imageBase64: imageBase64 || undefined,
            imageMimeType: imageMimeType || undefined,
          }),
        });
        const data = (await resp.json()) as {
          error?: string;
          blueprint?: ServerBlueprint;
        };
        if (!resp.ok || !data.blueprint) {
          throw new Error(data.error || 'تعذر توليد التصميم حالياً.');
        }

        const generated = data.blueprint;
        clearImage();
        onBlueprintGenerated(generated);
        setMode('refine');
        setMessages((prev) => [
          ...prev,
          {
            id: createId('a'),
            role: 'assistant',
            content: `تم بناء تصميم "${generated.name}" بنجاح (${generated.categories.length} أقسام، ${generated.categories.reduce((s, c) => s + c.channels.length, 0)} قناة، ${generated.roles.length} أدوار). يمكنك معاينته الآن أو طلب أي تعديلات مباشرة هنا.`,
            summary: `توليد سيرفر ${SERVER_TYPE_META[generated.serverType].labelAr}`,
            proposedBlueprint: generated,
            applied: true,
            timestamp: new Date().toLocaleTimeString('ar-EG', {
              hour: '2-digit',
              minute: '2-digit',
            }),
          },
        ]);
      } else {
        const resp = await fetch('/api/ai/chat-refine', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: text,
            blueprint,
            history: messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
          }),
        });
        const data = (await resp.json()) as {
          error?: string;
          reply?: string;
          summary?: string;
          updatedBlueprint?: ServerBlueprint;
        };
        if (!resp.ok || !data.updatedBlueprint) {
          throw new Error(data.error || 'تعذر تنفيذ التعديل الآن.');
        }

        setMessages((prev) => [
          ...prev,
          {
            id: createId('a'),
            role: 'assistant',
            content: data.reply || 'تم تجهيز التعديلات المقترحة.',
            summary: data.summary,
            proposedBlueprint: data.updatedBlueprint,
            timestamp: new Date().toLocaleTimeString('ar-EG', {
              hour: '2-digit',
              minute: '2-digit',
            }),
          },
        ]);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'فشل الاتصال بالخادم.';
      setError(msg);
      setMessages((prev) => [
        ...prev,
        {
          id: createId('err'),
          role: 'assistant',
          content: msg,
          timestamp: new Date().toLocaleTimeString('ar-EG', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const applyProposal = (msg: ChatMessage) => {
    if (!msg.proposedBlueprint) return;
    onApplyProposed(msg.proposedBlueprint, msg.summary || 'تعديل عبر مساعد AI');
    setMessages((prev) =>
      prev.map((m) => (m.id === msg.id ? { ...m, applied: true } : m)),
    );
  };

  const hasMessages = messages.length > 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[640px]">
      {/* Echo-Style Mini Sidebar (History & Mode Controls) */}
      <aside className="lg:col-span-3 nexora-card rounded-2xl p-4 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <button
            type="button"
            onClick={startNewChat}
            className="w-full h-10 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>محادثة تصميم جديدة</span>
          </button>

          <div className="space-y-1">
            <div className="text-[11px] font-medium text-slate-400 px-1 mb-1.5">وضع العمل</div>
            <button
              type="button"
              onClick={() => setMode('create')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                mode === 'create'
                  ? 'bg-[#5865F2]/20 border border-[#5865F2]/40 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5 shrink-0" />
              <span>إنشاء سيرفر جديد</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('refine')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                mode === 'refine'
                  ? 'bg-[#5865F2]/20 border border-[#5865F2]/40 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
              <span>تعديل {blueprint.name}</span>
            </button>
          </div>

          {/* Server Type Picker */}
          <div className="space-y-1.5">
            <label htmlFor="echo-server-type" className="block text-[11px] font-medium text-slate-400 px-1">
              نوع السيرفر
            </label>
            <select
              id="echo-server-type"
              value={serverType}
              onChange={(e) => setServerType(e.target.value as ServerTypeId)}
              className="w-full h-9 px-2.5 rounded-lg bg-[#090B12] border border-white/10 text-xs text-white"
            >
              {SERVER_TYPES.map((id) => (
                <option key={id} value={id}>
                  {SERVER_TYPE_META[id].labelAr}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="echo-lang" className="block text-[11px] text-slate-400 mb-1 px-1">
                اللغة
              </label>
              <select
                id="echo-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value as NamingLanguage)}
                className="w-full h-8 px-2 rounded-lg bg-[#090B12] border border-white/10 text-[11px] text-white"
              >
                <option value="en">English</option>
                <option value="ar">العربية</option>
              </select>
            </div>
            <div>
              <label htmlFor="echo-style" className="block text-[11px] text-slate-400 mb-1 px-1">
                الأسلوب
              </label>
              <select
                id="echo-style"
                value={style}
                onChange={(e) => setStyle(e.target.value as DesignStyle)}
                className="w-full h-8 px-2 rounded-lg bg-[#090B12] border border-white/10 text-[11px] text-white"
              >
                <option value="decorated">إيموجي</option>
                <option value="clean">نظيف</option>
                <option value="minimal">بسيط</option>
              </select>
            </div>
          </div>

          {/* Quick Refinement Commands */}
          <div className="space-y-1.5 pt-2 border-t border-white/5">
            <div className="text-[11px] font-medium text-slate-400 px-1">أوامر تعديل سريعة</div>
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {QUICK_CHAT_COMMANDS.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => {
                    setMode('refine');
                    void handleSubmit(cmd);
                  }}
                  disabled={loading}
                  className="w-full text-right px-2.5 py-1.5 rounded-md text-[11px] text-slate-300 hover:text-white hover:bg-white/5 transition-colors truncate"
                >
                  {cmd}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenPreview}
          className="w-full py-2.5 rounded-lg bg-[#5865F2]/15 hover:bg-[#5865F2] border border-[#5865F2]/30 text-xs font-semibold text-indigo-200 hover:text-white transition-colors"
        >
          فتح معاينة Discord
        </button>
      </aside>

      {/* Main Echo AI Ambient Chat Canvas (Screenshot 3 aesthetic) */}
      <div className="lg:col-span-9 echo-ambient rounded-2xl border border-white/10 relative overflow-hidden flex flex-col min-h-[600px] max-h-[760px]">
        {/* Diagonal Soft Ambient Light Orb */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -right-24 w-96 h-96 rounded-full bg-[#8B5CF6]/20 blur-3xl ambient-drift"
        />

        {/* Chat Stage or Centered Welcome State */}
        <div className="relative flex-1 overflow-y-auto p-5 sm:p-8 flex flex-col">
          {!hasMessages ? (
            <div className="my-auto max-w-2xl mx-auto w-full text-center space-y-6">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-[#5865F2] to-[#9333EA] flex items-center justify-center shadow-lg shadow-violet-900/40">
                <BrandMark size={30} />
              </div>
              <div className="space-y-2">
                <p className="text-xs text-indigo-300 font-medium">مرحباً بك في Discord AI</p>
                <h2 className="text-2xl sm:text-4xl font-bold text-white text-balance">
                  كيف يمكنني تصميم سيرفرك اليوم؟
                </h2>
                <p className="text-sm text-slate-400 max-w-lg mx-auto leading-relaxed">
                  اشرح نوع السيرفر الذي تريده، أو ارفع صورة لسيرفر Discord يعجبك، وسأقوم بتحليل الأقسام والأدوار وبناء مخطط جاهز للمعاينة والتنفيذ.
                </p>
              </div>

              {/* 3 Starter Suggestion Cards matching Echo AI Screenshot 3 */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-right pt-2">
                {STARTER_CARDS.map((card) => (
                  <button
                    key={card.title}
                    type="button"
                    onClick={() => {
                      setMode('create');
                      setComposerText(card.prompt);
                    }}
                    className="p-4 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 hover:border-indigo-400/40 transition-all space-y-2 text-right"
                  >
                    <div className="w-7 h-7 rounded-lg bg-indigo-500/15 text-indigo-300 flex items-center justify-center">
                      <Sparkles className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-xs font-semibold text-white">{card.title}</div>
                    <p className="text-[11px] text-slate-400 leading-relaxed line-clamp-2">
                      {card.prompt}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4 max-w-3xl mx-auto w-full">
              {messages.map((msg) => {
                const diff =
                  msg.proposedBlueprint && !msg.applied
                    ? diffBlueprints(blueprint, msg.proposedBlueprint)
                    : null;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === 'user' ? 'items-start' : 'items-end'
                    }`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed space-y-2.5 ${
                        msg.role === 'user'
                          ? 'bg-[#5865F2] text-white'
                          : msg.error
                            ? 'bg-rose-500/10 border border-rose-500/25 text-rose-200'
                            : 'bg-[#141827]/90 border border-white/10 text-slate-100'
                      }`}
                    >
                      <p>{msg.content}</p>
                      {msg.proposedBlueprint && (
                        <div className="rounded-xl bg-[#090B12]/90 border border-white/10 p-3 space-y-2 text-xs">
                          {msg.summary && (
                            <div className="font-semibold text-indigo-300">{msg.summary}</div>
                          )}
                          {diff && (
                            <div className="flex flex-wrap gap-x-3 gap-y-1 text-slate-400 tabular-nums">
                              <span>أقسام مضافة: {diff.addedCategories.length}</span>
                              <span>·</span>
                              <span>قنوات مضافة: {diff.addedChannels}</span>
                              <span>·</span>
                              <span>أدوار مضافة: {diff.addedRoles.length}</span>
                            </div>
                          )}
                          <div className="flex flex-wrap items-center gap-2">
                            {msg.applied ? (
                              <span className="inline-flex items-center gap-1.5 text-emerald-300 font-medium">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>تم تطبيقه على التصميم النشط</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => applyProposal(msg)}
                                className="px-3.5 py-1.5 rounded-lg btn-brand-gradient text-white font-semibold"
                              >
                                تطبيق التعديلات
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={onOpenPreview}
                              className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200"
                            >
                              معاينة الآن
                            </button>
                          </div>
                        </div>
                      )}
                      <div className="text-[10px] opacity-60">{msg.timestamp}</div>
                    </div>
                  </div>
                );
              })}

              {loading && (
                <div className="flex justify-end">
                  <div className="rounded-2xl bg-[#141827]/90 border border-white/10 px-4 py-3 text-xs text-slate-300 flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                    <span>جاري تحليل طلبك وتصميم الهيكل...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Glowing Bottom Composer Dock (Echo AI style) */}
        <div className="relative p-4 sm:p-5 pt-2 shrink-0">
          <div className="max-w-3xl mx-auto rounded-2xl bg-[#0D101B]/95 border border-indigo-400/25 focus-within:border-[#7C3AED]/70 shadow-2xl shadow-black/40 p-3 space-y-2.5 transition-colors">
            {imagePreview && (
              <div className="flex items-center gap-3 p-2 rounded-xl bg-[#161A2B] border border-white/10">
                <img
                  src={imagePreview}
                  alt="صورة السيرفر المرفقة للتحليل"
                  className="w-14 h-10 object-cover rounded border border-white/10"
                />
                <div className="flex-1 min-w-0 text-xs">
                  <div className="text-white font-medium truncate">صورة مرجعية مرفقة</div>
                  <div className="text-slate-400 text-[11px]">سيتم تحليل ترتيب الأقسام والأدوار والألوان</div>
                </div>
                <button
                  type="button"
                  onClick={clearImage}
                  aria-label="إزالة الصورة المرفقة"
                  className="p-1 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <textarea
              rows={2}
              value={composerText}
              onChange={(e) => setComposerText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSubmit();
                }
              }}
              aria-label="اكتب وصف السيرفر أو التعديل المطلوب"
              placeholder={
                mode === 'create'
                  ? 'اشرح السيرفر الذي تريد إنشاءه أو ارفع صورة لسيرفر يعجبك...'
                  : `اطلب تعديلاً على "${blueprint.name}" (مثال: أضف نظام تذاكر)...`
              }
              className="w-full bg-transparent text-sm text-white placeholder:text-slate-500 resize-none focus:outline-none leading-relaxed px-1"
            />

            {error && (
              <div role="alert" className="text-xs text-rose-300 px-1">
                {error}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/5">
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImagePick}
                  className="hidden"
                  id="echo-screenshot-upload"
                />
                <label
                  htmlFor="echo-screenshot-upload"
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer transition-colors flex items-center gap-1.5"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>رفع صورة سيرفر</span>
                </label>
                <span className="text-[11px] text-slate-500 hidden sm:inline">
                  {mode === 'create' ? 'وضع: بناء جديد' : 'وضع: تعديل التصميم الحالي'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={loading || (!composerText.trim() && !imageBase64)}
                className="btn-brand-gradient px-4 py-2 rounded-lg text-xs font-semibold text-white disabled:opacity-45 disabled:cursor-not-allowed flex items-center gap-1.5 shrink-0"
              >
                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                <span>{mode === 'create' ? 'إنشاء التصميم' : 'إرسال التعديل'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
