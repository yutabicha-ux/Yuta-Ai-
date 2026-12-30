import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  Copy,
  Eye,
  FolderTree,
  Hash,
  Image as ImageIcon,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import type { OperationLog, SavedDesignRecord, ServerBlueprint } from '../types/discord';
import { SERVER_TYPE_META, calculateBlueprintStats, rolePermissionAudit } from '../lib/blueprint';

interface WorkspaceDashboardProps {
  designs: SavedDesignRecord[];
  activeDesignId?: string;
  activeBlueprint: ServerBlueprint;
  logs: OperationLog[];
  onLoadDesign: (record: SavedDesignRecord) => void;
  onPreviewDesign: (record: SavedDesignRecord) => void;
  onReapplyDesign: (record: SavedDesignRecord) => void;
  onDeleteDesign: (id: string) => void;
  onDuplicateBlueprint: (bp: ServerBlueprint) => void;
  onStartNewAi: (presetPrompt?: string) => void;
  onOpenConnect: () => void;
  onOpenEditor: () => void;
  onOpenLogs: () => void;
}

export function WorkspaceDashboard({
  designs,
  activeDesignId,
  activeBlueprint,
  logs,
  onLoadDesign,
  onPreviewDesign,
  onReapplyDesign,
  onDeleteDesign,
  onDuplicateBlueprint,
  onStartNewAi,
  onOpenConnect,
  onOpenEditor,
  onOpenLogs,
}: WorkspaceDashboardProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredDesigns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return designs;
    return designs.filter((d) => {
      const bp = d.blueprint;
      return (
        bp.name.toLowerCase().includes(q) ||
        bp.description.toLowerCase().includes(q) ||
        bp.serverType.toLowerCase().includes(q) ||
        SERVER_TYPE_META[bp.serverType]?.labelAr.toLowerCase().includes(q)
      );
    });
  }, [designs, searchQuery]);

  // Real aggregated metrics across all saved designs
  const totals = useMemo(() => {
    return designs.reduce(
      (acc, d) => {
        const s = calculateBlueprintStats(d.blueprint);
        acc.categories += s.categoryCount;
        acc.channels += s.totalChannels;
        acc.roles += s.roleCount;
        acc.text += s.textChannelCount;
        acc.voice += s.voiceChannelCount;
        acc.announcement += s.announcementChannelCount;
        acc.forum += s.forumChannelCount;
        acc.warnings += d.blueprint.roles.reduce(
          (wSum, r) => wSum + rolePermissionAudit(r).warnings.length,
          0,
        );
        return acc;
      },
      {
        categories: 0,
        channels: 0,
        roles: 0,
        text: 0,
        voice: 0,
        announcement: 0,
        forum: 0,
        warnings: 0,
      },
    );
  }, [designs]);

  // Donut chart segments computed from real channel counts
  const donutSegments = useMemo(() => {
    const total = Math.max(1, totals.channels);
    const items = [
      { label: 'قنوات نصية', count: totals.text, color: '#5865F2' },
      { label: 'رومات صوتية', count: totals.voice, color: '#8B5CF6' },
      { label: 'إعلانات', count: totals.announcement, color: '#38BDF8' },
      { label: 'منتديات', count: totals.forum, color: '#10B981' },
    ];
    const radius = 50;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;
    return items.map((item) => {
      const fraction = totals.channels === 0 ? 0 : item.count / total;
      const strokeDasharray = `${fraction * circumference} ${circumference}`;
      const strokeDashoffset = -offset;
      offset += fraction * circumference;
      return {
        ...item,
        percent: totals.channels === 0 ? 0 : Math.round(fraction * 100),
        strokeDasharray,
        strokeDashoffset,
      };
    });
  }, [totals]);

  // Active blueprint category distribution bar chart
  const activeCatBars = useMemo(() => {
    const cats = activeBlueprint.categories.slice(0, 6);
    const maxCh = Math.max(1, ...cats.map((c) => c.channels.length));
    return cats.map((cat) => ({
      id: cat.id,
      name: cat.name,
      count: cat.channels.length,
      pct: Math.max(10, Math.round((cat.channels.length / maxCh) * 100)),
      isPrivate: Boolean(cat.isPrivate),
    }));
  }, [activeBlueprint]);

  return (
    <div className="space-y-6">
      {/* Top Row: Nexora Hero Banner (8 cols) + AI Quick Assistant Panel (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-8 nexora-hero rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row items-center justify-between gap-6 relative overflow-hidden">
          <div className="space-y-3 max-w-lg relative z-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-white leading-tight text-balance">
              صمّم سيرفر Discord التالي بالذكاء الاصطناعي
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              اربط حساب Discord، صف فكرة السيرفر أو ارفع صورة مرجعية، ثم عاين القنوات والأدوار وطبّقها مباشرة على سيرفرك.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onStartNewAi()}
                className="btn-brand-gradient px-5 py-2.5 rounded-lg text-xs font-semibold text-white flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Wand2 className="w-4 h-4" />
                <span>إنشاء سيرفر جديد</span>
              </button>
              <button
                type="button"
                onClick={onOpenConnect}
                className="px-4 py-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
              >
                ربط حساب Discord
              </button>
            </div>
          </div>

          <div className="w-40 sm:w-48 aspect-square rounded-xl overflow-hidden border border-indigo-400/20 shrink-0 relative">
            <img
              src="/src/assets/images/template_ai_dev_1798623081044.jpg"
              alt="معمارية الذكاء الاصطناعي"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Right Quick AI Assistant Panel */}
        <div className="xl:col-span-4 nexora-card rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#5865F2] to-[#7C3AED] flex items-center justify-center text-white shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">مساعد Discord AI</h3>
              <p className="text-xs text-slate-400">أوامر سريعة للتصميم والتعديل</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'نظام تذاكر احترافي', prompt: 'أضف قسم تذاكر ودعم فني احترافي مع دور Support Team' },
              { label: 'تحويل لمتجر إلكتروني', prompt: 'صمم لي سيرفر متجر ألعاب إلكترونية مع أقسام بيع وتقييمات وضمان' },
              { label: 'قسم إدارة محمي', prompt: 'أضف قسم إدارة خاص للمشرفين وسجلات الأمان' },
              { label: 'تحليل صورة سيرفر', prompt: '' },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => onStartNewAi(item.prompt)}
                className="text-right px-3 py-2.5 rounded-lg bg-[#0B0D14]/80 hover:bg-[#5865F2]/20 border border-white/10 hover:border-[#5865F2]/50 text-xs text-slate-200 transition-colors leading-snug"
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onStartNewAi()}
            className="w-full py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-indigo-200 transition-colors"
          >
            فتح محادثة AI الكاملة
          </button>
        </div>
      </div>

      {/* 4 KPI Stat Cards Row (computed from real saved designs) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'التصاميم المحفوظة', value: designs.length, icon: Layers, accent: 'text-indigo-400 bg-indigo-500/15' },
          { label: 'الأقسام المنظمة', value: totals.categories, icon: FolderTree, accent: 'text-violet-400 bg-violet-500/15' },
          { label: 'القنوات الجاهزة', value: totals.channels, icon: Hash, accent: 'text-sky-400 bg-sky-500/15' },
          { label: 'الأدوار والصلاحيات', value: totals.roles, icon: Shield, accent: 'text-emerald-400 bg-emerald-500/15' },
        ].map((metric) => {
          const Icon = metric.icon;
          return (
            <div
              key={metric.label}
              className="nexora-card rounded-xl p-4 flex items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <div className="text-xs text-slate-400 truncate">{metric.label}</div>
                <div className="text-2xl font-bold text-white tabular-nums">{metric.value}</div>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${metric.accent}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* 2-Column Analytics Row (Real SVG Donut + Category Distribution Bars) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Category Distribution Bar Chart */}
        <div className="lg:col-span-7 nexora-card rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-white">توزيع القنوات في السيرفر النشط</h3>
              <p className="text-xs text-slate-400 mt-0.5 font-latin">{activeBlueprint.name}</p>
            </div>
            <span className="text-xs text-slate-400 tabular-nums">
              {activeBlueprint.categories.length} أقسام
            </span>
          </div>

          {activeCatBars.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">لا توجد أقسام بعد.</p>
          ) : (
            <div className="space-y-3 pt-1">
              {activeCatBars.map((cat) => (
                <div key={cat.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-200 font-latin truncate">
                      {cat.name} {cat.isPrivate ? '🔒' : ''}
                    </span>
                    <span className="text-slate-400 tabular-nums">{cat.count} قناة</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#090B12] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${cat.pct}%`,
                        background: cat.isPrivate
                          ? 'linear-gradient(90deg, #F59E0B, #D97706)'
                          : 'linear-gradient(90deg, #5865F2, #8B5CF6)',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Channel Type Donut Chart */}
        <div className="lg:col-span-5 nexora-card rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-white">توزيع أنواع القنوات</h3>
            <p className="text-xs text-slate-400 mt-0.5">إجمالي جميع التصاميم المحفوظة</p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center justify-center gap-6">
            <div className="relative w-36 h-36 shrink-0">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  fill="none"
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="12"
                />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.label}
                    cx="60"
                    cy="60"
                    r="50"
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="12"
                    strokeDasharray={seg.strokeDasharray}
                    strokeDashoffset={seg.strokeDashoffset}
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold text-white tabular-nums">{totals.channels}</span>
                <span className="text-[11px] text-slate-400">قناة</span>
              </div>
            </div>

            <div className="space-y-2.5 flex-1 min-w-[140px]">
              {donutSegments.map((seg) => (
                <div key={seg.label} className="flex items-center justify-between text-xs gap-3">
                  <div className="flex items-center gap-2 text-slate-300">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span>{seg.label}</span>
                  </div>
                  <span className="text-slate-400 tabular-nums">{seg.percent}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 4 Quick Modules Row (matching Nexora Automation Modules) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            title: 'مولّد السيرفرات الذكي',
            desc: 'أنشئ هيكلاً كاملاً من وصف نصي بسيط.',
            cta: 'فتح المولّد',
            icon: Sparkles,
            action: () => onStartNewAi(),
          },
          {
            title: 'محلل صور السيرفرات',
            desc: 'ارفع لقطة شاشة واستنسخ التنظيم بذكاء.',
            cta: 'تحليل صورة',
            icon: ImageIcon,
            action: () => onStartNewAi(),
          },
          {
            title: 'مدقق الصلاحيات',
            desc: totals.warnings > 0 ? `${totals.warnings} تنبيه يحتاج مراجعة.` : 'جميع الأدوار متوازنة حالياً.',
            cta: 'مراجعة الأدوار',
            icon: ShieldCheck,
            action: onOpenEditor,
          },
          {
            title: 'مصدّر البوت و OAuth2',
            desc: 'اربط Discord أو حمّل سكربت discord.js.',
            cta: 'إدارة الربط',
            icon: Bot,
            action: onOpenConnect,
          },
        ].map((mod) => {
          const Icon = mod.icon;
          return (
            <div key={mod.title} className="nexora-card rounded-xl p-4 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="w-9 h-9 rounded-lg bg-[#5865F2]/15 text-indigo-300 flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
                <h4 className="text-sm font-semibold text-white">{mod.title}</h4>
                <p className="text-xs text-slate-400 leading-relaxed">{mod.desc}</p>
              </div>
              <button
                type="button"
                onClick={mod.action}
                className="w-full py-2 rounded-lg bg-white/5 hover:bg-[#5865F2] text-xs font-medium text-slate-200 hover:text-white border border-white/10 transition-colors"
              >
                {mod.cta}
              </button>
            </div>
          );
        })}
      </div>

      {/* Saved Designs with Live Search + Re-apply */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-white">السيرفرات والتصاميم المحفوظة</h3>
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن تصميم..."
                aria-label="ابحث في التصاميم المحفوظة"
                className="h-9 pr-9 pl-3 w-48 sm:w-56 rounded-lg bg-[#0F121D] border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#5865F2]"
              />
            </div>
            <button
              type="button"
              onClick={() => onStartNewAi()}
              className="h-9 px-3 rounded-lg bg-[#5865F2] hover:bg-[#4752C4] text-xs font-semibold text-white flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>تصميم جديد</span>
            </button>
          </div>
        </div>

        {filteredDesigns.length === 0 ? (
          <div className="nexora-card rounded-xl p-10 text-center space-y-3">
            <p className="text-sm text-slate-300">
              {searchQuery ? 'لا توجد نتائج مطابقة لبحثك.' : 'لا توجد تصاميم محفوظة بعد.'}
            </p>
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="px-4 py-2 rounded-lg bg-white/10 text-xs font-medium text-white"
              >
                مسح البحث
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onStartNewAi()}
                className="btn-brand-gradient px-4 py-2 rounded-lg text-xs font-semibold text-white"
              >
                أنشئ أول سيرفر
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredDesigns.map((record) => {
              const bp = record.blueprint;
              const stats = calculateBlueprintStats(bp);
              const isActive = record.id === activeDesignId;
              const meta = SERVER_TYPE_META[bp.serverType] || SERVER_TYPE_META.community;
              return (
                <div
                  key={record.id}
                  className={`nexora-card rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors ${
                    isActive ? 'ring-1 ring-[#5865F2]/70' : ''
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-10 h-10 rounded-lg flex items-center justify-center text-lg shrink-0"
                          style={{ backgroundColor: `${bp.accentColor}26` }}
                        >
                          {bp.iconEmoji || '🎮'}
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm font-semibold text-white truncate font-latin">
                            {bp.name}
                          </h4>
                          <div className="text-[11px] text-slate-400">
                            {meta.labelAr} · v{record.version}
                          </div>
                        </div>
                      </div>
                      {isActive && (
                        <span className="text-[11px] text-indigo-300 font-medium shrink-0">
                          نشط
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                      {bp.description || meta.descriptionAr}
                    </p>
                    <div className="text-[11px] text-slate-400 tabular-nums">
                      {stats.categoryCount} أقسام · {stats.totalChannels} قناة · {stats.roleCount} أدوار
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onPreviewDesign(record)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#5865F2]/20 hover:bg-[#5865F2] text-indigo-200 hover:text-white text-xs font-medium transition-colors flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>معاينة</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onLoadDesign(record)}
                        className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 text-xs transition-colors"
                      >
                        تعديل
                      </button>
                      <button
                        type="button"
                        onClick={() => onReapplyDesign(record)}
                        title="إعادة تطبيق التصميم على Discord"
                        aria-label={`إعادة تطبيق ${bp.name}`}
                        className="px-2 py-1.5 rounded-lg bg-white/5 hover:bg-violet-500/25 text-slate-300 hover:text-violet-200 text-xs transition-colors flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onDuplicateBlueprint(bp)}
                        aria-label={`نسخ تصميم ${bp.name}`}
                        title="نسخ التصميم"
                        className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-white/5"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteDesign(record.id)}
                        aria-label={`حذف تصميم ${bp.name}`}
                        title="حذف التصميم"
                        className="p-1.5 rounded text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Operation Logs */}
      <div className="nexora-card rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/5 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">آخر العمليات</h3>
          <button
            type="button"
            onClick={onOpenLogs}
            className="text-xs text-indigo-300 hover:text-indigo-200 flex items-center gap-1"
          >
            <span>عرض السجل الكامل</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="divide-y divide-white/5">
          {logs.slice(0, 4).map((log) => (
            <div key={log.id} className="px-5 py-3 flex items-center justify-between gap-4 text-xs">
              <div className="min-w-0">
                <div className="text-slate-200 font-medium truncate">{log.title}</div>
                <div className="text-slate-400 truncate mt-0.5">{log.details}</div>
              </div>
              <div className="text-[11px] text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
                {new Date(log.timestamp).toLocaleTimeString('ar-EG', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
