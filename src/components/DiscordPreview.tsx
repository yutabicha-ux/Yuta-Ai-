import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronLeft,
  Hash,
  Lock,
  Megaphone,
  MessageSquare,
  Shield,
  Users,
  Volume2,
} from 'lucide-react';
import type { DiscordChannel, ServerBlueprint } from '../types/discord';
import {
  PERMISSION_LABELS_AR,
  calculateBlueprintStats,
  formatCategoryDisplayName,
  formatChannelDisplayName,
  rolePermissionAudit,
} from '../lib/blueprint';

interface DiscordPreviewProps {
  blueprint: ServerBlueprint;
  allBlueprints?: ServerBlueprint[];
  onSelectBlueprint?: (bp: ServerBlueprint) => void;
  onApplyClick: () => void;
  onEditClick?: () => void;
}

function ChannelIcon({ channel }: { channel: DiscordChannel }) {
  if (channel.isPrivate && channel.type !== 'voice') {
    return <Lock className="w-4 h-4 shrink-0 text-slate-400" />;
  }
  switch (channel.type) {
    case 'voice':
      return <Volume2 className="w-4 h-4 shrink-0 text-slate-400" />;
    case 'announcement':
      return <Megaphone className="w-4 h-4 shrink-0 text-slate-400" />;
    case 'forum':
      return <MessageSquare className="w-4 h-4 shrink-0 text-slate-400" />;
    default:
      return <Hash className="w-4 h-4 shrink-0 text-slate-400" />;
  }
}

function getCleanChannelLabel(channel: DiscordChannel): string {
  const redundantVoice = channel.type === 'voice' && (channel.emoji === '🔊' || channel.emoji === '🎙️');
  const redundantAnnounce = channel.type === 'announcement' && (channel.emoji === '📢' || channel.emoji === '📣');
  if (redundantVoice || redundantAnnounce) {
    return channel.name.trim();
  }
  return formatChannelDisplayName(channel);
}

export function DiscordPreview({
  blueprint,
  allBlueprints,
  onSelectBlueprint,
  onApplyClick,
  onEditClick,
}: DiscordPreviewProps) {
  const firstChannel = blueprint.categories[0]?.channels[0] ?? null;
  const [selectedChannelId, setSelectedChannelId] = useState<string>(firstChannel?.id || '');
  const [collapsedCats, setCollapsedCats] = useState<Record<string, boolean>>({});
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [showRolesPane, setShowRolesPane] = useState(true);
  const [viewMode, setViewMode] = useState<'simulator' | 'sheet'>('simulator');

  const stats = useMemo(() => calculateBlueprintStats(blueprint), [blueprint]);

  const activeChannel = useMemo(() => {
    for (const cat of blueprint.categories) {
      const found = cat.channels.find((ch) => ch.id === selectedChannelId);
      if (found) return { channel: found, category: cat };
    }
    const fallbackCat = blueprint.categories[0];
    const fallbackCh = fallbackCat?.channels[0];
    if (fallbackCat && fallbackCh) return { channel: fallbackCh, category: fallbackCat };
    return null;
  }, [blueprint, selectedChannelId]);

  const selectedRole = useMemo(
    () => blueprint.roles.find((r) => r.id === selectedRoleId) ?? null,
    [blueprint.roles, selectedRoleId],
  );

  const toggleCat = (id: string) => {
    setCollapsedCats((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-white">معاينة Discord الحية</h2>
          <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
            {stats.categoryCount} أقسام · {stats.totalChannels} قناة ({stats.voiceChannelCount} صوتية) · {stats.roleCount} أدوار
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#121520] border border-white/10">
            <button
              type="button"
              onClick={() => setViewMode('simulator')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'simulator'
                  ? 'bg-[#5865F2] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              محاكي القنوات
            </button>
            <button
              type="button"
              onClick={() => setViewMode('sheet')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'sheet'
                  ? 'bg-[#5865F2] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              القنوات والأدوار
            </button>
          </div>
          {viewMode === 'simulator' && (
            <button
              type="button"
              onClick={() => setShowRolesPane((v) => !v)}
              className="px-3 py-2 text-xs font-medium text-slate-200 bg-[#181C2A] border border-white/10 rounded-lg hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <Users className="w-3.5 h-3.5" />
              <span>{showRolesPane ? 'إخفاء الأدوار' : 'عرض الأدوار'}</span>
            </button>
          )}
          {onEditClick && (
            <button
              type="button"
              onClick={onEditClick}
              className="px-3 py-2 text-xs font-medium text-slate-200 bg-[#181C2A] border border-white/10 rounded-lg hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
            >
              تعديل الهيكل
            </button>
          )}
        </div>
      </div>

      {/* Mode A: Side-by-Side Channels & Roles Sheet (exact match to Screenshot 1) */}
      {viewMode === 'sheet' ? (
        <div
          dir="ltr"
          data-testid="discord-channels-roles-sheet"
          className="rounded-xl overflow-hidden border border-white/10 bg-[#313338] p-6 sm:p-8"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Channels Column */}
            <div className="lg:col-span-5 space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <h3 className="text-base font-bold text-white font-latin">Channels</h3>
                <span className="text-xs text-slate-400 tabular-nums">
                  {stats.totalChannels} total
                </span>
              </div>

              <div className="space-y-4">
                {blueprint.categories.map((cat) => (
                  <div key={cat.id} className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-slate-300 uppercase font-latin">
                      <ChevronDown className="w-3 h-3 text-slate-400" />
                      <span>
                        {cat.emoji && !(cat.isPrivate && cat.emoji === '🔒')
                          ? `${cat.emoji} | `
                          : ''}
                        {cat.name}
                      </span>
                      {cat.isPrivate && (
                        <Lock className="w-3 h-3 text-amber-400 ml-1" />
                      )}
                    </div>
                    <div className="space-y-1 pl-3">
                      {cat.channels.map((ch) => (
                        <div
                          key={ch.id}
                          className="flex items-center gap-2 py-0.5 text-[13px] text-slate-200 font-latin"
                        >
                          <ChannelIcon channel={ch} />
                          <span className="truncate">
                            {ch.emoji &&
                            !(
                              (ch.type === 'voice' && ch.emoji === '🔊') ||
                              (ch.type === 'announcement' && ch.emoji === '📢') ||
                              (ch.isPrivate && ch.emoji === '🔒')
                            )
                              ? `${ch.emoji} | `
                              : ''}
                            {ch.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Roles Column with Color-Outlined Oval Badges */}
            <div className="lg:col-span-7 space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <h3 className="text-base font-bold text-white font-latin">Roles</h3>
                <span className="text-xs text-slate-400 tabular-nums">
                  {blueprint.roles.length + 1} roles
                </span>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#232428] border border-slate-500/70 text-xs font-medium text-slate-200 font-latin">
                  <span className="w-3 h-3 rounded-full bg-slate-400 shrink-0" />
                  <span>@everyone</span>
                </span>
                {blueprint.roles.map((role) => {
                  const isSelected = selectedRoleId === role.id;
                  const audit = rolePermissionAudit(role);
                  return (
                    <button
                      key={role.id}
                      type="button"
                      onClick={() => setSelectedRoleId(isSelected ? null : role.id)}
                      className={`inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#232428] text-xs font-medium text-slate-100 font-latin transition-transform hover:scale-[1.03] ${
                        isSelected ? 'ring-2 ring-white/60' : ''
                      }`}
                      style={{ border: `1.5px solid ${role.color}` }}
                    >
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: role.color }}
                      />
                      <span>
                        {role.emoji ? `${role.emoji}・` : ''}
                        {role.name}
                      </span>
                      {audit.warnings.length > 0 && (
                        <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedRole && (
                <div
                  dir="rtl"
                  className="rounded-xl bg-[#232428] border border-white/10 p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-white">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: selectedRole.color }}
                      />
                      <span>
                        صلاحيات {selectedRole.emoji ? `${selectedRole.emoji} ` : ''}
                        {selectedRole.name}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedRoleId(null)}
                      className="text-xs text-slate-400 hover:text-white"
                    >
                      إغلاق
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-slate-300">
                    {selectedRole.permissions.map((perm) => (
                      <span key={perm} className="inline-flex items-center gap-1">
                        <span className="text-indigo-400">·</span>
                        {PERMISSION_LABELS_AR[perm] || perm}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <p dir="rtl" className="text-xs text-slate-400 leading-relaxed">
                اضغط على أي دور لعرض صلاحياته الدقيقة. يمكنك إضافة باقات أدوار الألعاب والمستويات والألوان بنقرة واحدة من محرر الهيكل.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {/* Mode B: Authentic Discord Simulator Frame (LTR internally for authentic Discord layout) */}
      <div
        dir="ltr"
        data-testid="discord-preview-simulator"
        className={`${viewMode === 'simulator' ? 'flex' : 'hidden'} flex-col lg:flex-row rounded-xl overflow-hidden border border-white/10 bg-[#313338] min-h-[580px] max-h-[720px]`}
      >
        {/* Left Server Rail */}
        <div className="hidden sm:flex lg:flex-col items-center gap-2.5 bg-[#1E1F22] p-2.5 lg:w-[68px] shrink-0 overflow-x-auto lg:overflow-y-auto border-b lg:border-b-0 lg:border-r border-black/30">
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center text-xl font-bold text-white shrink-0 ring-2 ring-[#5865F2]"
            style={{ backgroundColor: blueprint.accentColor || '#5865F2' }}
            title={blueprint.name}
          >
            {blueprint.iconEmoji || '🎮'}
          </div>
          {allBlueprints && allBlueprints.length > 1 && (
            <>
              <div className="w-px h-6 lg:w-7 lg:h-px bg-white/10 shrink-0" />
              {allBlueprints
                .filter((b) => b.id !== blueprint.id)
                .slice(0, 5)
                .map((bp) => (
                  <button
                    key={bp.id}
                    type="button"
                    onClick={() => onSelectBlueprint?.(bp)}
                    title={`معاينة ${bp.name}`}
                    aria-label={`معاينة ${bp.name}`}
                    className="w-11 h-11 rounded-full hover:rounded-2xl bg-[#313338] hover:bg-[#5865F2] transition-all flex items-center justify-center text-lg shrink-0"
                  >
                    {bp.iconEmoji || '🧩'}
                  </button>
                ))}
            </>
          )}
        </div>

        {/* Channel Sidebar */}
        <div className="w-full lg:w-[250px] bg-[#2B2D31] flex flex-col shrink-0 border-b lg:border-b-0 lg:border-r border-black/25 max-h-[260px] lg:max-h-none">
          <div className="h-12 px-4 flex items-center justify-between border-b border-black/25 shrink-0">
            <span className="font-semibold text-[15px] text-white truncate font-latin">
              {blueprint.name}
            </span>
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          </div>

          <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
            {blueprint.categories.length === 0 ? (
              <p className="text-xs text-slate-400 px-2 text-center py-6">
                لا توجد أقسام بعد. أضف قسماً من محرر الهيكل أو عبر مساعد AI.
              </p>
            ) : (
              blueprint.categories.map((cat) => {
                const isCollapsed = Boolean(collapsedCats[cat.id]);
                return (
                  <div key={cat.id}>
                    <button
                      type="button"
                      onClick={() => toggleCat(cat.id)}
                      aria-expanded={!isCollapsed}
                      className="w-full flex items-center gap-1 px-1 mb-1 text-[11px] font-semibold tracking-wider text-[#949BA4] hover:text-slate-200 uppercase transition-colors"
                    >
                      {isCollapsed ? (
                        <ChevronLeft className="w-3 h-3 shrink-0 rotate-180" />
                      ) : (
                        <ChevronDown className="w-3 h-3 shrink-0" />
                      )}
                      <span className="truncate font-latin">{formatCategoryDisplayName(cat)}</span>
                      {cat.isPrivate && (
                        <Lock className="w-3 h-3 ml-auto shrink-0 text-amber-400/80" />
                      )}
                    </button>

                    {!isCollapsed && (
                      <div className="space-y-0.5">
                        {cat.channels.map((ch) => {
                          const isActive = activeChannel?.channel.id === ch.id;
                          return (
                            <button
                              key={ch.id}
                              type="button"
                              onClick={() => setSelectedChannelId(ch.id)}
                              className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded-[5px] text-[14px] transition-colors text-left ${
                                isActive
                                  ? 'bg-[#404249] text-white font-medium'
                                  : 'text-[#949BA4] hover:bg-[#35373C] hover:text-slate-200'
                              }`}
                            >
                              <ChannelIcon channel={ch} />
                              <span className="truncate font-latin">
                                {getCleanChannelLabel(ch)}
                              </span>
                              {ch.readOnly && ch.type !== 'voice' && (
                                <span
                                  className="ml-auto text-[10px] text-slate-400 shrink-0"
                                  title="قراءة فقط"
                                >
                                  RO
                                </span>
                              )}
                              {ch.type === 'voice' && ch.userLimit ? (
                                <span className="ml-auto text-[10px] text-slate-400 tabular-nums shrink-0">
                                  0/{ch.userLimit}
                                </span>
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Bottom User Preview Bar */}
          <div className="h-12 px-3 bg-[#232428] flex items-center gap-2.5 border-t border-black/20 shrink-0">
            <div className="w-7 h-7 rounded-full bg-[#5865F2] flex items-center justify-center text-xs font-bold text-white shrink-0">
              AI
            </div>
            <div className="min-w-0 leading-tight">
              <div className="text-xs font-semibold text-white truncate">Preview Mode</div>
              <div className="text-[11px] text-slate-400 truncate">Ready to deploy</div>
            </div>
          </div>
        </div>

        {/* Main Chat / Channel Inspector Stage */}
        <div className="flex-1 flex flex-col min-w-0 bg-[#313338]">
          {activeChannel ? (
            <>
              <div className="h-12 px-4 flex items-center gap-2 border-b border-black/25 shrink-0 min-w-0">
                <ChannelIcon channel={activeChannel.channel} />
                <span className="font-semibold text-[15px] text-white truncate font-latin">
                  {getCleanChannelLabel(activeChannel.channel)}
                </span>
                {activeChannel.channel.topic && (
                  <>
                    <span className="text-white/15 shrink-0">|</span>
                    <span dir="auto" className="text-xs text-[#949BA4] truncate">
                      {activeChannel.channel.topic}
                    </span>
                  </>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-5" dir="rtl">
                {/* Channel Welcome Header */}
                <div className="pb-4 border-b border-white/10">
                  <div className="w-14 h-14 rounded-full bg-[#404249] flex items-center justify-center mb-3">
                    {activeChannel.channel.type === 'voice' ? (
                      <Volume2 className="w-7 h-7 text-white" />
                    ) : activeChannel.channel.type === 'announcement' ? (
                      <Megaphone className="w-7 h-7 text-white" />
                    ) : activeChannel.channel.type === 'forum' ? (
                      <MessageSquare className="w-7 h-7 text-white" />
                    ) : (
                      <Hash className="w-7 h-7 text-white" />
                    )}
                  </div>
                  <h3 className="text-xl font-bold text-white font-latin" dir="ltr">
                    Welcome to #{getCleanChannelLabel(activeChannel.channel)}
                  </h3>
                  <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
                    {activeChannel.channel.topic ||
                      `هذه بداية القناة داخل قسم ${activeChannel.category.name}.`}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-3 text-xs text-slate-400">
                    <span>النوع: {activeChannel.channel.type}</span>
                    <span aria-hidden="true">·</span>
                    <span>القسم: {activeChannel.category.name}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeChannel.channel.isPrivate ? 'خاصة (محمية بالأدوار)' : 'عامة'}</span>
                    {activeChannel.channel.readOnly && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          قراءة فقط لـ <span dir="ltr" className="font-mono">@everyone</span>
                        </span>
                      </>
                    )}
                    {activeChannel.channel.slowmodeSeconds ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          وضع التباطؤ: {activeChannel.channel.slowmodeSeconds} ثانية
                        </span>
                      </>
                    ) : null}
                  </div>
                </div>

                {/* Contextual content preview */}
                {activeChannel.channel.name.toLowerCase().includes('rule') && blueprint.rules && blueprint.rules.length > 0 && (
                  <div className="rounded-lg bg-[#2B2D31] p-4 border border-white/5 space-y-2">
                    <h4 className="text-sm font-semibold text-white">قوانين السيرفر المقترحة</h4>
                    <ol className="list-decimal list-inside space-y-1.5 text-sm text-slate-300 leading-relaxed">
                      {blueprint.rules.map((rule, i) => (
                        <li key={i}>{rule}</li>
                      ))}
                    </ol>
                  </div>
                )}

                {activeChannel.channel.name.toLowerCase().includes('welcome') && blueprint.welcomeMessage && (
                  <div className="rounded-lg bg-[#2B2D31] p-4 border border-white/5">
                    <div className="text-xs text-[#818CF8] font-semibold mb-1.5">رسالة الترحيب التلقائية</div>
                    <p className="text-sm text-slate-200 leading-relaxed">{blueprint.welcomeMessage}</p>
                  </div>
                )}

                {activeChannel.channel.name.toLowerCase().includes('role') && (
                  <div className="rounded-lg bg-[#2B2D31] p-4 border border-white/5 space-y-3">
                    <h4 className="text-sm font-semibold text-white">لوحة اختيار الأدوار (Self Roles)</h4>
                    <div className="flex flex-wrap gap-2">
                      {blueprint.roles.map((r) => (
                        <span
                          key={r.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#1E1F22] border text-xs font-medium text-slate-100"
                          style={{ borderColor: `${r.color}55` }}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: r.color }}
                          />
                          <span>
                            {r.emoji ? `${r.emoji} ` : ''}
                            {r.name}
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {activeChannel.channel.sampleMessages && activeChannel.channel.sampleMessages.length > 0 && (
                  <div className="space-y-4">
                    {activeChannel.channel.sampleMessages.map((msg, idx) => (
                      <div key={idx} className="flex items-start gap-3">
                        <div
                          className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                          style={{ backgroundColor: msg.roleColor || '#5865F2' }}
                        >
                          {msg.author.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-semibold" style={{ color: msg.roleColor }}>
                              {msg.author}
                            </span>
                            {msg.isBot && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#5865F2] text-white">
                                APP
                              </span>
                            )}
                            <span className="text-slate-400">{msg.timestamp}</span>
                          </div>
                          <p className="text-sm text-slate-200 mt-0.5 leading-relaxed">
                            {msg.content}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeChannel.channel.isPrivate && (
                  <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-3.5 text-xs text-amber-200 flex items-start gap-2.5">
                    <Shield className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                    <div>
                      <div className="font-semibold">قناة خاصة محمية بالصلاحيات</div>
                      <p className="mt-1 text-amber-200/80">
                        يُمنع @everyone من رؤيتها. الأدوار المسموح لها:{' '}
                        {(activeChannel.channel.allowedRoles || activeChannel.category.allowedRoles || ['Owner', 'Administrator']).join('، ')}
                      </p>
                    </div>
                  </div>
                )}

                {/* Selected role permission inspector */}
                {selectedRole && (
                  <div className="rounded-lg bg-[#2B2D31] border border-white/10 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: selectedRole.color }}
                        />
                        <span className="font-semibold text-sm text-white">
                          صلاحيات الدور: {selectedRole.emoji ? `${selectedRole.emoji} ` : ''}
                          {selectedRole.name}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedRoleId(null)}
                        className="text-xs text-slate-400 hover:text-white"
                      >
                        إغلاق
                      </button>
                    </div>
                    {selectedRole.description && (
                      <p className="text-xs text-slate-400">{selectedRole.description}</p>
                    )}
                    <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-slate-300">
                      {selectedRole.permissions.map((perm) => (
                        <span key={perm} className="inline-flex items-center gap-1">
                          <span className="text-[#818CF8]">·</span>
                          {PERMISSION_LABELS_AR[perm] || perm}
                        </span>
                      ))}
                    </div>
                    {rolePermissionAudit(selectedRole).warnings.map((w, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs text-amber-300 pt-1">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>{w}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Faux Message Composer */}
              <div className="px-4 pb-4 pt-2 shrink-0">
                <div className="h-10 rounded-lg bg-[#383A40] px-4 flex items-center text-xs text-slate-400 font-latin truncate">
                  {activeChannel.channel.readOnly
                    ? `You do not have permission to send messages in #${activeChannel.channel.name}`
                    : `Previewing #${activeChannel.channel.name}`}
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-400">
              اختر قناة من القائمة الجانبية لمعاينتها
            </div>
          )}
        </div>

        {/* Right Roles Hierarchy Sidebar (inspired by Screenshot 1) */}
        {showRolesPane && (
          <div className="w-full lg:w-[235px] bg-[#2B2D31] border-t lg:border-t-0 lg:border-l border-black/25 p-3 overflow-y-auto shrink-0 max-h-[240px] lg:max-h-none">
            <div className="text-[11px] font-semibold tracking-wider text-[#949BA4] uppercase mb-3 px-1 tabular-nums">
              Roles — {blueprint.roles.length}
            </div>
            <div className="space-y-1.5">
              {blueprint.roles.map((role) => {
                const isSelected = selectedRoleId === role.id;
                const audit = rolePermissionAudit(role);
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => setSelectedRoleId(isSelected ? null : role.id)}
                    className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left transition-colors border ${
                      isSelected
                        ? 'bg-[#404249] border-white/15'
                        : 'bg-[#232428]/70 border-white/5 hover:bg-[#35373C]'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: role.color }}
                    />
                    <span className="text-xs font-medium text-slate-100 truncate font-latin">
                      {role.emoji ? `${role.emoji} ` : ''}
                      {role.name}
                    </span>
                    <span className="ml-auto flex items-center gap-1 shrink-0">
                      {audit.warnings.length > 0 && (
                        <AlertTriangle className="w-3 h-3 text-amber-400" />
                      )}
                      <span className="text-[10px] text-slate-400 tabular-nums">
                        {role.permissions.length}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-400 mt-4 px-1 leading-relaxed text-right" dir="rtl">
              اضغط على أي دور لعرض صلاحياته الدقيقة وتنبيهات الأمان.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
