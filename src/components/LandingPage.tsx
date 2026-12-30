import { useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  Image as ImageIcon,
  Layers,
  Lock,
  MessageSquareCode,
  ShieldCheck,
  Wand2,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { TEMPLATE_GALLERY } from '../lib/templates';
import { calculateBlueprintStats } from '../lib/blueprint';
import type { ServerBlueprint } from '../types/discord';

interface LandingPageProps {
  onOpenWorkspace: (initialTab?: 'dashboard' | 'ai' | 'preview' | 'connect') => void;
  onSelectTemplate: (blueprint: ServerBlueprint) => void;
}

const FEATURES = [
  {
    icon: Wand2,
    title: 'تصميم معماري بالذكاء الاصطناعي',
    description:
      'اشرح نوع سيرفرك بالعربية أو الإنجليزية ليقوم النظام ببناء أقسام وقنوات نصية وصوتية ومنتديات وأدوار مرتبة وفق أفضل ممارسات Discord.',
  },
  {
    icon: ImageIcon,
    title: 'تحليل صورة أي سيرفر يعجبك',
    description:
      'ارفع لقطة شاشة لأي سيرفر Discord، وسيقرأ الذكاء الاصطناعي هيكل الأقسام والألوان وأسلوب التسمية ليصمم لك نسخة منظمة مطابقة لأسلوبك.',
  },
  {
    icon: MessageSquareCode,
    title: 'محادثة تعديل مباشرة مع معاينة الفروقات',
    description:
      'اطلب تعديلات مثل "أضف نظام تذاكر" أو "حوّل الأسماء للإنجليزية"، واستعرض ملخص التغييرات قبل الضغط على تطبيق.',
  },
  {
    icon: ShieldCheck,
    title: 'أدوار وصلاحيات بمبدأ الأقل امتيازاً',
    description:
      'حساب تلقائي لقيم الصلاحيات (Bitfield) مع تنبيهات أمان فورية إذا حصل دور غير إداري على صلاحيات حساسة مثل Administrator.',
  },
  {
    icon: Layers,
    title: 'معاينة Discord حية قبل التنفيذ',
    description:
      'اختبر شكل السيرفر داخل محاكي مطابق لـ Discord يشمل القنوات القابلة للطي والأقسام الخاصة وقائمة الأدوار الملونة قبل لمس سيرفرك الحقيقي.',
  },
  {
    icon: Lock,
    title: 'ربط OAuth2 وتصدير سكربت البوت',
    description:
      'تسجيل دخول آمن عبر Discord OAuth2 الرسمي دون طلب كلمة المرور، مع خيار التنفيذ المباشر عبر البوت أو تحميل سكربت discord.js v14.',
  },
];

const FAQS = [
  {
    q: 'هل يطلب الموقع كلمة مرور حساب Discord الخاص بي؟',
    a: 'أبداً. يستخدم الموقع بروتوكول Discord OAuth2 الرسمي لعرض السيرفرات التي تملك صلاحية إدارتها فقط دون أي وصول لكلمة مرورك.',
  },
  {
    q: 'ما الفرق بين الموقع وبوت التنفيذ؟',
    a: 'الموقع يساعدك على التخطيط والتعديل والمعاينة عبر الذكاء الاصطناعي. أما التنفيذ الفعلي داخل Discord فيتم عبر البوت الرسمي بعد إضافته للسيرفر وموافقتك الصريحة على التطبيق، أو عبر تحميل سكربت discord.js الجاهز.',
  },
  {
    q: 'هل يمكنني تحليل صورة لسيرفر Discord موجود وإنشاء تصميم مشابه؟',
    a: 'نعم. داخل قسم مساعد AI يمكنك رفع صورة لأي سيرفر (PNG أو JPG أو WebP) وسيقوم الذكاء الاصطناعي بتحليل الأقسام والأدوار وتكوين مخطط كامل قابل للتعديل والمعاينة.',
  },
  {
    q: 'هل سيتم حذف القنوات الموجودة مسبقاً في سيرفري؟',
    a: 'لا. عملية التنفيذ عبر البوت أو السكربت المصدّر تنشئ فقط الأدوار والأقسام والقنوات غير الموجودة، ولا تحذف أي قنوات أو رسائل حالية.',
  },
];

export function LandingPage({ onOpenWorkspace, onSelectTemplate }: LandingPageProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly');
  const [studioIdx, setStudioIdx] = useState(0);
  const studioTemplate = TEMPLATE_GALLERY[studioIdx] || TEMPLATE_GALLERY[0];

  return (
    <div className="min-h-screen bg-[#0B0D14] text-slate-100">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#0B0D14]/90 backdrop-blur-md border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single Wordmark */}
          <a
            href="#top"
            className="flex items-center gap-2.5 text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0 font-latin"
          >
            <BrandMark size={26} />
            <span>Discord AI Builder</span>
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400">
            <a
              href="#templates"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              القوالب
            </a>
            <a
              href="#features"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              المميزات
            </a>
            <a
              href="#pricing"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              الباقات
            </a>
            <a
              href="#faq"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              الأسئلة الشائعة
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={() => onOpenWorkspace('dashboard')}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#5865F2] rounded-lg hover:bg-[#4752C4] transition-colors whitespace-nowrap shrink-0"
          >
            افتح المنصة
          </button>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-white/5">
          <div className="absolute inset-0">
            <img
              src="/src/assets/images/hero_discord_architect_1798623080467.jpg"
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-65"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D14] via-[#0B0D14]/65 to-[#0B0D14]/50" />
            <div className="absolute inset-0 bg-gradient-to-l from-[#0B0D14]/90 via-[#0B0D14]/40 to-transparent" />
          </div>

          <div className="relative max-w-7xl mx-auto px-6 py-24 sm:py-32">
            <div className="max-w-2xl space-y-7">
              <p className="text-xs font-medium text-indigo-300 tracking-wide">
                منصة هندسة سيرفرات Discord بالذكاء الاصطناعي
              </p>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.15] text-balance">
                صمّم ونظّم سيرفر Discord احترافي في دقائق
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                صف فكرة مجتمعك أو ارفع صورة لسيرفر يعجبك — وسيتولى الذكاء الاصطناعي ترتيب الأقسام والقنوات والأدوار والصلاحيات مع معاينة حية وتنفيذ فوري عبر البوت.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onOpenWorkspace('ai')}
                  className="px-6 py-3 rounded-lg bg-[#5865F2] hover:bg-[#4752C4] text-sm font-semibold text-white transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <span>Create Your Server</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenWorkspace('connect')}
                  className="px-6 py-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Login with Discord
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 pt-2">
                <span>أكثر من 9 أنواع سيرفرات مدعومة</span>
                <span aria-hidden="true">·</span>
                <span>معاينة حية قبل التنفيذ</span>
                <span aria-hidden="true">·</span>
                <span>تصدير discord.js v14 جاهز</span>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="max-w-7xl mx-auto px-6 py-20 border-b border-white/5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {[
              {
                num: '01',
                title: 'اشرح فكرتك أو ارفع صورة',
                text: 'حدد نوع السيرفر (ألعاب، متجر، مجتمع، FiveM، مطورين) واكتب وصفك الحر أو أرفق لقطة شاشة لسيرفر مرجعي.',
              },
              {
                num: '02',
                title: 'عاين وعدّل بالمحادثة',
                text: 'تصفح المحاكي المطابق لـ Discord، حرر القنوات والأدوار يدوياً أو اطلب من مساعد AI إجراء تعديلات دقيقة قبل الحفظ.',
              },
              {
                num: '03',
                title: 'نفّذ على سيرفرك بأمان',
                text: 'بعد مراجعة الصلاحيات والموافقة الصريحة، يبني البوت الهيكل تلقائياً أو يمكنك تحميل سكربت discord.js وتشغيله.',
              },
            ].map((step) => (
              <div key={step.num} className="space-y-2.5">
                <div dir="ltr" className="text-xs font-mono text-indigo-400 tabular-nums text-right">
                  {step.num}.
                </div>
                <h2 className="text-lg font-semibold text-white">{step.title}</h2>
                <p className="text-sm text-slate-400 leading-relaxed">{step.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Templates Showcase (inspired by Screenshot 2) */}
        <section id="templates" className="max-w-7xl mx-auto px-6 py-20 border-b border-white/5">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                نماذج سيرفرات جاهزة للمعاينة والتخصيص
              </h2>
              <p className="text-sm text-slate-400 max-w-xl">
                اختر أي قالب لفتحه فوراً داخل محاكي Discord وتعديله بالذكاء الاصطناعي حسب احتياج مجتمعك.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenWorkspace('preview')}
              className="text-sm font-medium text-indigo-300 hover:text-indigo-200 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span>افتح المعاينة الكاملة</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>

          {/* Interactive 3-Column Discord Template Studio Frame (matching Screenshot 2) */}
          <div
            dir="ltr"
            className="mb-8 rounded-2xl overflow-hidden border border-indigo-400/20 bg-[#101322] shadow-2xl shadow-violet-950/30 grid grid-cols-1 lg:grid-cols-12"
          >
            {/* Left Template Tree Sidebar */}
            <div className="lg:col-span-3 bg-[#151829] border-b lg:border-b-0 lg:border-r border-white/10 p-4 space-y-4">
              <div className="text-[11px] font-bold tracking-wider text-indigo-300 uppercase font-latin">
                Templates
              </div>
              <div className="space-y-2">
                {TEMPLATE_GALLERY.map((item, idx) => {
                  const active = idx === studioIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setStudioIdx(idx)}
                      className={`w-full text-left px-3 py-2 rounded-lg transition-colors space-y-1 ${
                        active
                          ? 'bg-[#5865F2]/20 border border-[#5865F2]/50 text-white'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
                      }`}
                    >
                      <div className="text-xs font-semibold font-latin flex items-center gap-2">
                        <span>{item.blueprint.iconEmoji}</span>
                        <span>{item.tag.toUpperCase()}</span>
                      </div>
                      <div className="pl-5 space-y-0.5 text-[11px] text-slate-400 font-latin">
                        {item.blueprint.categories[0]?.channels.slice(0, 3).map((ch) => (
                          <div key={ch.id} className="truncate">
                            # {ch.name}
                          </div>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Center Studio Showcase */}
            <div className="lg:col-span-6 p-6 flex flex-col justify-between gap-5 bg-gradient-to-b from-[#171A30] to-[#101322]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] text-indigo-300 uppercase tracking-wider font-latin">
                    {studioTemplate.tag} Blueprint
                  </div>
                  <h3 className="text-xl font-bold text-white font-latin mt-0.5">
                    {studioTemplate.blueprint.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTemplate(studioTemplate.blueprint)}
                  className="btn-brand-gradient px-4 py-2 rounded-lg text-xs font-semibold text-white whitespace-nowrap shrink-0"
                >
                  تخصيص هذا القالب
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {TEMPLATE_GALLERY.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setStudioIdx(idx)}
                    className={`rounded-xl overflow-hidden border text-center transition-all ${
                      idx === studioIdx
                        ? 'border-[#7C3AED] ring-1 ring-[#7C3AED]/60'
                        : 'border-white/10 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <div className="aspect-[4/3] bg-[#14182A] overflow-hidden">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.blueprint.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-2xl bg-gradient-to-br from-[#23284A] to-[#111424]">
                          {item.blueprint.iconEmoji}
                        </div>
                      )}
                    </div>
                    <div className="py-1.5 text-[10px] font-semibold text-slate-200 font-latin uppercase bg-[#121526]">
                      {item.tag}
                    </div>
                  </button>
                ))}
              </div>

              <p dir="rtl" className="text-xs text-slate-300 leading-relaxed text-right">
                {studioTemplate.blueprint.description}
              </p>
            </div>

            {/* Right Members / Roles Panel */}
            <div className="lg:col-span-3 bg-[#151829] border-t lg:border-t-0 lg:border-l border-white/10 p-4 space-y-3">
              <div className="text-[11px] font-bold tracking-wider text-slate-400 uppercase font-latin">
                Roles — {studioTemplate.blueprint.roles.length}
              </div>
              <div className="space-y-2">
                {studioTemplate.blueprint.roles.map((role) => (
                  <div
                    key={role.id}
                    className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg bg-[#0F1220] border"
                    style={{ borderColor: `${role.color}40` }}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: role.color }}
                    />
                    <span className="text-xs font-medium text-slate-100 truncate font-latin">
                      {role.emoji ? `${role.emoji} ` : ''}
                      {role.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {TEMPLATE_GALLERY.map((item) => {
              const stats = calculateBlueprintStats(item.blueprint);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTemplate(item.blueprint)}
                  className="group text-right rounded-xl overflow-hidden bg-[#121520] border border-white/10 hover:border-[#5865F2]/60 transition-all flex flex-col"
                >
                  <div className="aspect-[4/3] w-full bg-[#161A28] overflow-hidden relative">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.blueprint.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-gradient-to-br from-[#191E32] to-[#0E111B]">
                        <div className="grid grid-cols-2 gap-2.5 w-32 opacity-80">
                          <div className="h-3 rounded bg-indigo-400/50 col-span-2" />
                          <div className="h-12 rounded-lg bg-[#5865F2]/30 border border-indigo-400/30" />
                          <div className="h-12 rounded-lg bg-violet-500/20 border border-violet-400/25" />
                          <div className="h-3 rounded bg-slate-500/30 col-span-2" />
                        </div>
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#121520] to-transparent" />
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="text-xs text-indigo-300 font-latin">{item.tag}</div>
                      <h3 className="text-base font-semibold text-white font-latin">
                        {item.blueprint.name}
                      </h3>
                      <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                        {item.blueprint.description}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-white/5 flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
                      <span>
                        {stats.categoryCount} أقسام · {stats.totalChannels} قناة · {stats.roleCount} أدوار
                      </span>
                      <span className="text-indigo-300 group-hover:-translate-x-0.5 transition-transform">
                        معاينة
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="max-w-7xl mx-auto px-6 py-20 border-b border-white/5">
          <div className="max-w-2xl mb-12 space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              كل ما تحتاجه لبناء سيرفر متكامل
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              من التخطيط الذكي وحتى تطبيق الصلاحيات بدقة داخل سيرفرك عبر واجهة موحدة واضحة.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-10">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="space-y-2.5">
                  <div className="w-9 h-9 rounded-lg bg-[#161A28] border border-white/10 flex items-center justify-center text-indigo-300">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="text-base font-semibold text-white">{feat.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{feat.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Pricing (Free vs Pro matching prompt) */}
        <section id="pricing" className="max-w-7xl mx-auto px-6 py-20 border-b border-white/5">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold text-white">باقات واضحة وقابلة للتوسع</h2>
              <p className="text-sm text-slate-400">
                ابدأ مجاناً بتصميم سيرفرك الأول أو توسّع لباقة Pro عند إدارة عدة مجتمعات.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#121520] border border-white/10">
              <button
                type="button"
                onClick={() => setBilling('monthly')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  billing === 'monthly' ? 'bg-[#5865F2] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                شهري
              </button>
              <button
                type="button"
                onClick={() => setBilling('yearly')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  billing === 'yearly' ? 'bg-[#5865F2] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                سنوي (توفير 20%)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
            {/* FREE */}
            <div className="rounded-xl bg-[#121520] border border-white/10 p-7 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-white font-latin">FREE</h3>
                  <p className="text-xs text-slate-400 mt-1">مناسبة لتجربة المنصة وتأسيس سيرفرك الأول</p>
                </div>
                <div className="text-3xl font-bold text-white tabular-nums">
                  $0 <span className="text-xs font-normal text-slate-400">/ شهرياً</span>
                </div>
                <ul className="space-y-2.5 text-sm text-slate-300 pt-2 border-t border-white/5">
                  <li>· تصميم سيرفر واحد محفوظ</li>
                  <li>· الوصول إلى القوالب الأساسية</li>
                  <li>· معاينة Discord التفاعلية وتعديل الهيكل</li>
                  <li>· تصدير JSON وسكربت discord.js v14</li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => onOpenWorkspace('ai')}
                className="w-full py-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-white transition-colors"
              >
                ابدأ مجاناً
              </button>
            </div>

            {/* PRO */}
            <div className="rounded-xl bg-[#14192B] border border-[#5865F2]/50 p-7 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-white font-latin">PRO</h3>
                  <p className="text-xs text-indigo-200/80 mt-1">لمديري المجتمعات والمتاجر وفرق العمل</p>
                </div>
                <div className="text-3xl font-bold text-white tabular-nums">
                  ${billing === 'monthly' ? '19' : '15'}{' '}
                  <span className="text-xs font-normal text-slate-400">/ شهرياً</span>
                </div>
                <ul className="space-y-2.5 text-sm text-slate-200 pt-2 border-t border-white/10">
                  <li>· تصاميم سيرفرات غير محدودة</li>
                  <li>· جميع القوالب الاحترافية والمخصصة</li>
                  <li>· تحليل صور السيرفرات بالذكاء الاصطناعي</li>
                  <li>· إعادة تصميم السيرفر ومساعد AI متقدم</li>
                  <li>· تطبيق مباشر وسجل عمليات كامل</li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => onOpenWorkspace('dashboard')}
                className="w-full py-2.5 rounded-lg bg-[#5865F2] hover:bg-[#4752C4] text-xs font-semibold text-white transition-colors"
              >
                جرّب لوحة التحكم الآن
              </button>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="max-w-3xl mx-auto px-6 py-20">
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-8 text-center">
            الأسئلة الشائعة
          </h2>
          <div className="divide-y divide-white/10 border-t border-b border-white/10">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full py-5 flex items-center justify-between gap-4 text-right text-sm sm:text-base font-medium text-white hover:text-indigo-200 transition-colors"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-indigo-300' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-5 text-sm text-slate-400 leading-relaxed">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-white/5 py-8 px-6">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2 font-latin">
            <BrandMark size={18} />
            <span className="text-slate-300 font-semibold">Discord AI Builder</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => onOpenWorkspace('ai')}
              className="hover:text-slate-300 transition-colors"
            >
              مصمم AI
            </button>
            <button
              type="button"
              onClick={() => onOpenWorkspace('preview')}
              className="hover:text-slate-300 transition-colors"
            >
              معاينة Discord
            </button>
            <button
              type="button"
              onClick={() => onOpenWorkspace('connect')}
              className="hover:text-slate-300 transition-colors"
            >
              إعداد البوت
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
