import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  Loader2,
  Server,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { ConfigStatus, DiscordGuild, ServerBlueprint } from '../types/discord';
import {
  calculateBlueprintStats,
  generateDiscordJsDeployScript,
  rolePermissionAudit,
} from '../lib/blueprint';

interface ApplyStep {
  kind: 'role' | 'category' | 'channel';
  name: string;
  status: 'created' | 'skipped' | 'error';
  message?: string;
}

interface ApplyConfirmModalProps {
  open: boolean;
  onClose: () => void;
  blueprint: ServerBlueprint;
  designId?: string;
  configStatus: ConfigStatus | null;
  connected: boolean;
  guilds: DiscordGuild[];
  onOpenConnect: () => void;
  onSuccess: () => void;
}

export function ApplyConfirmModal({
  open,
  onClose,
  blueprint,
  designId,
  configStatus,
  connected,
  guilds,
  onOpenConnect,
  onSuccess,
}: ApplyConfirmModalProps) {
  const manageableGuilds = guilds.filter((g) => g.canManage);
  const [selectedGuildId, setSelectedGuildId] = useState<string>('');
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultSteps, setResultSteps] = useState<ApplyStep[] | null>(null);
  const [resultSummary, setResultSummary] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setConfirmed(false);
      setError(null);
      setResultSteps(null);
      setResultSummary(null);
      if (manageableGuilds.length > 0 && !selectedGuildId) {
        setSelectedGuildId(manageableGuilds[0].id);
      }
    }
  }, [open, manageableGuilds.length, selectedGuildId]);

  if (!open) return null;

  const stats = calculateBlueprintStats(blueprint);
  const warnings = blueprint.roles.flatMap((r) => rolePermissionAudit(r).warnings);

  const handleDownloadScript = () => {
    const script = generateDiscordJsDeployScript(blueprint);
    const blob = new Blob([script], { type: 'text/javascript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `deploy-${blueprint.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'server'}.mjs`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleApply = async () => {
    if (!selectedGuildId || !confirmed) return;
    setSubmitting(true);
    setError(null);
    try {
      const resp = await fetch('/api/discord/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          guildId: selectedGuildId,
          blueprint,
          designId,
          confirmed: true,
        }),
      });
      const data = (await resp.json()) as {
        error?: string;
        result?: {
          guildName: string;
          categoriesCreated: number;
          channelsCreated: number;
          rolesCreated: number;
          steps: ApplyStep[];
        };
      };
      if (!resp.ok || !data.result) {
        setError(data.error || 'تعذر تنفيذ التصميم على Discord.');
        return;
      }
      setResultSteps(data.result.steps);
      setResultSummary(
        `تم التطبيق بنجاح على "${data.result.guildName}": ${data.result.categoriesCreated} أقسام، ${data.result.channelsCreated} قناة، ${data.result.rolesCreated} أدوار.`,
      );
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطأ في الاتصال بالخادم.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="apply-modal-title"
    >
      <div className="w-full max-w-xl rounded-xl bg-[#121520] border border-white/10 overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#5865F2]" />
            <h2 id="apply-modal-title" className="text-base font-semibold text-white">
              تأكيد تطبيق التصميم على Discord
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة التطبيق"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Summary */}
          <div className="rounded-lg bg-[#0B0D14] border border-white/5 p-4 space-y-2">
            <div className="text-sm font-semibold text-white">
              {blueprint.iconEmoji} {blueprint.name}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400 tabular-nums">
              <span>{stats.categoryCount} أقسام</span>
              <span aria-hidden="true">·</span>
              <span>{stats.totalChannels} قناة</span>
              <span aria-hidden="true">·</span>
              <span>{stats.roleCount} أدوار</span>
              <span aria-hidden="true">·</span>
              <span>{stats.privateCategoryCount} أقسام خاصة</span>
            </div>
          </div>

          {warnings.length > 0 && (
            <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-3.5 text-xs text-amber-200 space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                تنبيه مراجعة الصلاحيات
              </div>
              {warnings.map((w, i) => (
                <p key={i} className="text-amber-200/85">
                  {w}
                </p>
              ))}
            </div>
          )}

          {resultSummary ? (
            <div className="space-y-3">
              <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/25 p-3.5 text-sm text-emerald-200 flex items-start gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <span>{resultSummary}</span>
              </div>
              {resultSteps && (
                <div className="max-h-52 overflow-y-auto rounded-lg bg-[#0B0D14] border border-white/5 divide-y divide-white/5">
                  {resultSteps.map((s, i) => (
                    <div key={i} className="px-3 py-2 flex items-center justify-between text-xs">
                      <span className="text-slate-200 font-latin truncate">
                        [{s.kind}] {s.name}
                      </span>
                      <span
                        className={
                          s.status === 'created'
                            ? 'text-emerald-400'
                            : s.status === 'skipped'
                              ? 'text-slate-400'
                              : 'text-rose-400'
                        }
                      >
                        {s.status === 'created'
                          ? 'تم الإنشاء'
                          : s.status === 'skipped'
                            ? 'موجود مسبقاً'
                            : s.message || 'خطأ'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : !connected ? (
            <div className="rounded-lg bg-[#181C2A] border border-white/10 p-4 space-y-3">
              <div className="flex items-start gap-2.5 text-sm text-slate-200">
                <Server className="w-4 h-4 text-[#5865F2] shrink-0 mt-1" />
                <p className="leading-relaxed">
                  للتنفيذ المباشر داخل سيرفر Discord الخاص بك، اربط حساب Discord عبر OAuth2 وتأكد من إضافة البوت للسيرفر. يمكنك أيضاً تحميل سكربت <code className="font-mono text-xs text-indigo-300">discord.js</code> الجاهز فوراً.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenConnect();
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#5865F2] rounded-lg hover:bg-[#4752C4] transition-colors"
                >
                  الانتقال لإعداد الربط والبوت
                </button>
                <button
                  type="button"
                  onClick={handleDownloadScript}
                  className="px-4 py-2 text-xs font-medium text-slate-200 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 transition-colors flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تحميل سكربت discord.js</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {!configStatus?.discordBotConfigured && (
                <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-3.5 text-xs text-amber-200 space-y-1.5">
                  <div className="font-semibold">تنبيه: متغير DISCORD_BOT_TOKEN غير مضبوط بعد</div>
                  <p className="text-amber-200/80 leading-relaxed">
                    لإنشاء القنوات والأدوار تلقائياً عبر البوت، أضف <code className="font-mono">DISCORD_BOT_TOKEN</code> في Settings &gt; Secrets، أو حمّل سكربت <code className="font-mono">discord.js</code> الجاهز أدناه لتشغيله محلياً.
                  </p>
                </div>
              )}

              <div>
                <label htmlFor="target-guild-select" className="block text-xs font-medium text-slate-300 mb-1.5">
                  اختر السيرفر المستهدف (تملك صلاحية Manage Server)
                </label>
                {manageableGuilds.length === 0 ? (
                  <p className="text-xs text-slate-400">لم يتم العثور على سيرفرات تملك صلاحية إدارتها.</p>
                ) : (
                  <select
                    id="target-guild-select"
                    value={selectedGuildId}
                    onChange={(e) => setSelectedGuildId(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#0B0D14] border border-white/10 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#5865F2]"
                  >
                    {manageableGuilds.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name} {g.owner ? '(المالك)' : ''}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {configStatus?.botInviteUrl && (
                <a
                  href={configStatus.botInviteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-indigo-300 hover:text-indigo-200"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>تأكد من إضافة البوت إلى السيرفر بهذه الصلاحيات</span>
                </a>
              )}

              <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                  className="mt-0.5 rounded border-white/20 accent-[#5865F2]"
                />
                <span className="leading-relaxed">
                  أوافق على قيام البوت بإنشاء الأقسام والقنوات والأدوار الموضحة أعلاه داخل السيرفر المختار. (لن يتم حذف أي قنوات موجودة مسبقاً).
                </span>
              </label>

              {error && (
                <div role="alert" className="rounded-lg bg-rose-500/10 border border-rose-500/25 p-3 text-xs text-rose-200">
                  {error}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-white/10 flex items-center justify-between gap-3 bg-[#0E111B]">
          <button
            type="button"
            onClick={handleDownloadScript}
            className="px-3 py-2 text-xs font-medium text-slate-300 hover:text-white transition-colors flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>تحميل السكربت</span>
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-300 bg-white/5 rounded-lg hover:bg-white/10 transition-colors"
            >
              إغلاق
            </button>
            {connected && !resultSummary && (
              <button
                type="button"
                onClick={handleApply}
                disabled={!confirmed || !selectedGuildId || submitting}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#5865F2] rounded-lg hover:bg-[#4752C4] disabled:opacity-45 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>تأكيد والتنفيذ</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
