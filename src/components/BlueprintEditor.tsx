import { useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Hash,
  Lock,
  Megaphone,
  MessageSquare,
  Plus,
  Shield,
  Trash2,
  Volume2,
} from 'lucide-react';
import type {
  ChannelType,
  DiscordCategory,
  DiscordChannel,
  DiscordRole,
  PermissionKey,
  ServerBlueprint,
} from '../types/discord';
import {
  PERMISSION_BITS,
  PERMISSION_LABELS_AR,
  ROLE_PACK_PRESETS,
  computePermissionBitfield,
  createId,
  mergeRolePreset,
  rolePermissionAudit,
  slugifyChannelName,
} from '../lib/blueprint';

interface BlueprintEditorProps {
  blueprint: ServerBlueprint;
  onChange: (next: ServerBlueprint) => void;
  onSave: () => void;
  saving?: boolean;
}

const ROLE_COLORS = [
  '#F59E0B',
  '#EF4444',
  '#3B82F6',
  '#06B6D4',
  '#10B981',
  '#8B5CF6',
  '#EC4899',
  '#6366F1',
  '#94A3B8',
];

const ALL_PERMISSION_KEYS = Object.keys(PERMISSION_BITS) as PermissionKey[];

export function BlueprintEditor({
  blueprint,
  onChange,
  onSave,
  saving,
}: BlueprintEditorProps) {
  const [subTab, setSubTab] = useState<'channels' | 'roles' | 'general'>('channels');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryEmoji, setNewCategoryEmoji] = useState('📁');
  const [newChannelDrafts, setNewChannelDrafts] = useState<
    Record<string, { name: string; type: ChannelType }>
  >({});
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleColor, setNewRoleColor] = useState('#5865F2');
  const [selectedRoleId, setSelectedRoleId] = useState<string>(blueprint.roles[0]?.id || '');

  const update = (patch: Partial<ServerBlueprint>) => {
    onChange({ ...blueprint, ...patch, updatedAt: new Date().toISOString() });
  };

  // --- Category actions ---
  const addCategory = () => {
    const clean = newCategoryName.trim();
    if (!clean) return;
    const cat: DiscordCategory = {
      id: createId('cat'),
      name: clean.toUpperCase(),
      emoji: newCategoryEmoji.trim() || undefined,
      channels: [],
    };
    update({ categories: [...blueprint.categories, cat] });
    setNewCategoryName('');
  };

  const removeCategory = (catId: string) => {
    update({ categories: blueprint.categories.filter((c) => c.id !== catId) });
  };

  const moveCategory = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= blueprint.categories.length) return;
    const copy = [...blueprint.categories];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    update({ categories: copy });
  };

  const updateCategory = (catId: string, patch: Partial<DiscordCategory>) => {
    update({
      categories: blueprint.categories.map((c) => (c.id === catId ? { ...c, ...patch } : c)),
    });
  };

  // --- Channel actions ---
  const addChannel = (catId: string) => {
    const draft = newChannelDrafts[catId] || { name: '', type: 'text' as ChannelType };
    const clean = slugifyChannelName(draft.name, draft.type);
    if (!draft.name.trim()) return;
    const newCh: DiscordChannel = {
      id: createId('ch'),
      name: clean,
      type: draft.type,
      emoji: draft.type === 'voice' ? '🔊' : draft.type === 'announcement' ? '📢' : '💬',
      readOnly: draft.type === 'announcement',
      userLimit: draft.type === 'voice' ? 5 : 0,
    };
    update({
      categories: blueprint.categories.map((c) =>
        c.id === catId ? { ...c, channels: [...c.channels, newCh] } : c,
      ),
    });
    setNewChannelDrafts((prev) => ({ ...prev, [catId]: { name: '', type: draft.type } }));
  };

  const updateChannel = (catId: string, chId: string, patch: Partial<DiscordChannel>) => {
    update({
      categories: blueprint.categories.map((c) =>
        c.id === catId
          ? {
              ...c,
              channels: c.channels.map((ch) => (ch.id === chId ? { ...ch, ...patch } : ch)),
            }
          : c,
      ),
    });
  };

  const removeChannel = (catId: string, chId: string) => {
    update({
      categories: blueprint.categories.map((c) =>
        c.id === catId ? { ...c, channels: c.channels.filter((ch) => ch.id !== chId) } : c,
      ),
    });
  };

  // --- Role actions ---
  const addRole = () => {
    const clean = newRoleName.trim();
    if (!clean) return;
    const newRole: DiscordRole = {
      id: createId('role'),
      name: clean,
      color: newRoleColor,
      hoist: true,
      mentionable: false,
      position: Math.max(5, (blueprint.roles[blueprint.roles.length - 1]?.position || 20) - 5),
      permissions: ['VIEW_CHANNEL', 'SEND_MESSAGES', 'READ_MESSAGE_HISTORY'],
    };
    update({ roles: [...blueprint.roles, newRole] });
    setSelectedRoleId(newRole.id);
    setNewRoleName('');
  };

  const removeRole = (roleId: string) => {
    const nextRoles = blueprint.roles.filter((r) => r.id !== roleId);
    update({ roles: nextRoles });
    if (selectedRoleId === roleId) {
      setSelectedRoleId(nextRoles[0]?.id || '');
    }
  };

  const updateRole = (roleId: string, patch: Partial<DiscordRole>) => {
    update({
      roles: blueprint.roles.map((r) => (r.id === roleId ? { ...r, ...patch } : r)),
    });
  };

  const toggleRolePermission = (role: DiscordRole, perm: PermissionKey) => {
    const exists = role.permissions.includes(perm);
    const nextPerms = exists
      ? role.permissions.filter((p) => p !== perm)
      : [...role.permissions, perm];
    updateRole(role.id, { permissions: nextPerms });
  };

  const activeRole = blueprint.roles.find((r) => r.id === selectedRoleId) || blueprint.roles[0];

  return (
    <div className="space-y-5">
      {/* Header + Segmented Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#121520] border border-white/10 max-w-full overflow-x-auto">
          <button
            type="button"
            onClick={() => setSubTab('channels')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'channels'
                ? 'bg-[#5865F2] text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            الأقسام والقنوات ({blueprint.categories.reduce((sum, c) => sum + c.channels.length, 0)})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('roles')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'roles'
                ? 'bg-[#5865F2] text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            الأدوار والصلاحيات ({blueprint.roles.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('general')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'general'
                ? 'bg-[#5865F2] text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            إعدادات السيرفر
          </button>
        </div>

        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="px-4 py-2 text-xs font-semibold text-white bg-[#181C2A] border border-white/10 rounded-lg hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
        >
          {saving ? 'جاري الحفظ...' : 'حفظ التعديلات'}
        </button>
      </div>

      {/* Channels & Categories Editor */}
      {subTab === 'channels' && (
        <div className="space-y-4">
          {/* Add Category Bar */}
          <div className="flex flex-col sm:flex-row gap-2.5 p-4 rounded-xl bg-[#121520] border border-white/10">
            <input
              type="text"
              value={newCategoryEmoji}
              onChange={(e) => setNewCategoryEmoji(e.target.value)}
              aria-label="أيقونة القسم"
              className="w-14 h-10 text-center rounded-lg bg-[#0B0D14] border border-white/10 text-base text-white focus:outline-none focus:ring-2 focus:ring-[#5865F2]"
            />
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addCategory();
              }}
              placeholder="اسم القسم الجديد (مثال: TICKETS أو EVENTS)"
              className="flex-1 h-10 px-3.5 rounded-lg bg-[#0B0D14] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#5865F2]"
            />
            <button
              type="button"
              onClick={addCategory}
              className="h-10 px-4 rounded-lg bg-[#5865F2] hover:bg-[#4752C4] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة قسم</span>
            </button>
          </div>

          {/* Categories List */}
          <div className="space-y-3">
            {blueprint.categories.map((cat, idx) => {
              const draft = newChannelDrafts[cat.id] || { name: '', type: 'text' as ChannelType };
              return (
                <div
                  key={cat.id}
                  className="rounded-xl bg-[#121520] border border-white/10 overflow-hidden"
                >
                  {/* Category Header */}
                  <div className="px-4 py-3 flex flex-wrap items-center gap-2.5 border-b border-white/5 bg-[#161A28]">
                    <input
                      type="text"
                      value={cat.emoji || ''}
                      onChange={(e) => updateCategory(cat.id, { emoji: e.target.value })}
                      aria-label={`أيقونة قسم ${cat.name}`}
                      placeholder="📁"
                      className="w-10 h-8 text-center rounded bg-[#0B0D14] border border-white/10 text-sm"
                    />
                    <input
                      type="text"
                      value={cat.name}
                      onChange={(e) => updateCategory(cat.id, { name: e.target.value })}
                      aria-label={`اسم القسم ${cat.name}`}
                      className="flex-1 min-w-[160px] h-8 px-2.5 rounded bg-[#0B0D14] border border-white/10 text-sm font-semibold text-white font-latin"
                    />

                    <button
                      type="button"
                      onClick={() => updateCategory(cat.id, { isPrivate: !cat.isPrivate })}
                      className={`h-8 px-2.5 rounded text-xs font-medium border transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                        cat.isPrivate
                          ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                          : 'bg-[#0B0D14] border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>{cat.isPrivate ? 'خاص' : 'عام'}</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveCategory(idx, -1)}
                        disabled={idx === 0}
                        aria-label={`تحريك قسم ${cat.name} لأعلى`}
                        className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-white/5 disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveCategory(idx, 1)}
                        disabled={idx === blueprint.categories.length - 1}
                        aria-label={`تحريك قسم ${cat.name} لأسفل`}
                        className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-white/5 disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeCategory(cat.id)}
                        aria-label={`حذف قسم ${cat.name}`}
                        className="p-1.5 rounded text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Channels Rows */}
                  <div className="divide-y divide-white/5">
                    {cat.channels.map((ch) => (
                      <div
                        key={ch.id}
                        className="px-4 py-2.5 flex flex-wrap items-center gap-2.5 hover:bg-white/[0.02]"
                      >
                        <span className="text-slate-400 shrink-0">
                          {ch.type === 'voice' ? (
                            <Volume2 className="w-4 h-4" />
                          ) : ch.type === 'announcement' ? (
                            <Megaphone className="w-4 h-4" />
                          ) : ch.type === 'forum' ? (
                            <MessageSquare className="w-4 h-4" />
                          ) : (
                            <Hash className="w-4 h-4" />
                          )}
                        </span>
                        <input
                          type="text"
                          value={ch.emoji || ''}
                          onChange={(e) =>
                            updateChannel(cat.id, ch.id, { emoji: e.target.value })
                          }
                          aria-label={`أيقونة قناة ${ch.name}`}
                          className="w-9 h-8 text-center rounded bg-[#0B0D14] border border-white/10 text-xs"
                        />
                        <input
                          type="text"
                          value={ch.name}
                          onChange={(e) =>
                            updateChannel(cat.id, ch.id, { name: e.target.value })
                          }
                          aria-label={`اسم قناة ${ch.name}`}
                          className="w-48 sm:w-56 h-8 px-2.5 rounded bg-[#0B0D14] border border-white/10 text-xs text-white font-latin"
                        />
                        <select
                          value={ch.type}
                          onChange={(e) =>
                            updateChannel(cat.id, ch.id, {
                              type: e.target.value as ChannelType,
                            })
                          }
                          aria-label={`نوع قناة ${ch.name}`}
                          className="h-8 px-2 rounded bg-[#0B0D14] border border-white/10 text-xs text-slate-300"
                        >
                          <option value="text">Text</option>
                          <option value="voice">Voice</option>
                          <option value="announcement">Announcement</option>
                          <option value="forum">Forum</option>
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            updateChannel(cat.id, ch.id, { readOnly: !ch.readOnly })
                          }
                          className={`h-8 px-2.5 rounded text-[11px] border transition-colors whitespace-nowrap shrink-0 ${
                            ch.readOnly
                              ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-300'
                              : 'bg-[#0B0D14] border-white/10 text-slate-400 hover:text-white'
                          }`}
                        >
                          {ch.readOnly ? 'قراءة فقط' : 'مفتوحة للكتابة'}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeChannel(cat.id, ch.id)}
                          aria-label={`حذف قناة ${ch.name}`}
                          className="mr-auto p-1.5 rounded text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Quick Add Channel inside Category */}
                  <div className="px-4 py-2.5 bg-[#0E111B] border-t border-white/5 flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={draft.name}
                      onChange={(e) =>
                        setNewChannelDrafts((prev) => ({
                          ...prev,
                          [cat.id]: { ...draft, name: e.target.value },
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') addChannel(cat.id);
                      }}
                      placeholder="إضافة قناة جديدة لهذا القسم..."
                      className="flex-1 min-w-[160px] h-8 px-3 rounded bg-[#121520] border border-white/10 text-xs text-white placeholder:text-slate-500"
                    />
                    <select
                      value={draft.type}
                      onChange={(e) =>
                        setNewChannelDrafts((prev) => ({
                          ...prev,
                          [cat.id]: { ...draft, type: e.target.value as ChannelType },
                        }))
                      }
                      aria-label={`نوع القناة الجديدة في ${cat.name}`}
                      className="h-8 px-2 rounded bg-[#121520] border border-white/10 text-xs text-slate-300"
                    >
                      <option value="text">Text</option>
                      <option value="voice">Voice</option>
                      <option value="announcement">Announcement</option>
                      <option value="forum">Forum</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => addChannel(cat.id)}
                      className="h-8 px-3 rounded bg-white/10 hover:bg-[#5865F2] text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      + إضافة قناة
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Roles & Permissions Editor */}
      {subTab === 'roles' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Roles List */}
          <div className="lg:col-span-4 rounded-xl bg-[#121520] border border-white/10 p-4 space-y-3">
            <div className="flex gap-2">
              <input
                type="color"
                value={newRoleColor}
                onChange={(e) => setNewRoleColor(e.target.value)}
                aria-label="لون الدور الجديد"
                className="w-9 h-9 rounded cursor-pointer bg-transparent border border-white/10 p-0.5 shrink-0"
              />
              <input
                type="text"
                value={newRoleName}
                onChange={(e) => setNewRoleName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') addRole();
                }}
                placeholder="اسم الدور الجديد..."
                className="flex-1 min-w-0 h-9 px-3 rounded-lg bg-[#0B0D14] border border-white/10 text-xs text-white"
              />
              <button
                type="button"
                onClick={addRole}
                className="h-9 px-3 rounded-lg bg-[#5865F2] hover:bg-[#4752C4] text-xs font-semibold text-white whitespace-nowrap shrink-0"
              >
                إضافة
              </button>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-white/5">
              <div className="text-[11px] text-slate-400">باقات أدوار جاهزة بنقرة واحدة</div>
              <div className="flex flex-wrap gap-1.5">
                {ROLE_PACK_PRESETS.map((pack) => (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => update({ roles: mergeRolePreset(blueprint.roles, pack.id) })}
                    className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-[#5865F2]/25 border border-white/10 text-[11px] text-slate-200 transition-colors"
                  >
                    + {pack.labelAr}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 max-h-[380px] overflow-y-auto">
              {blueprint.roles.map((r) => {
                const isSelected = activeRole?.id === r.id;
                const audit = rolePermissionAudit(r);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedRoleId(r.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-right transition-colors ${
                      isSelected
                        ? 'bg-[#5865F2]/20 border border-[#5865F2]/50 text-white'
                        : 'bg-[#0B0D14]/60 border border-white/5 text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: r.color }}
                    />
                    <span className="text-xs font-medium truncate flex-1">
                      {r.emoji ? `${r.emoji} ` : ''}
                      {r.name}
                    </span>
                    {audit.warnings.length > 0 && (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    )}
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      {r.permissions.length}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Role Detail & Permissions */}
          <div className="lg:col-span-8 rounded-xl bg-[#121520] border border-white/10 p-5 space-y-5">
            {activeRole ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
                  <div className="flex items-center gap-2.5">
                    <Shield className="w-4 h-4 text-[#5865F2]" />
                    <h3 className="text-sm font-semibold text-white">
                      تحرير الدور: {activeRole.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeRole(activeRole.id)}
                    className="px-3 py-1.5 rounded-lg text-xs text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-colors flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف الدور</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">اسم الدور</label>
                    <input
                      type="text"
                      value={activeRole.name}
                      onChange={(e) => updateRole(activeRole.id, { name: e.target.value })}
                      className="w-full h-9 px-3 rounded-lg bg-[#0B0D14] border border-white/10 text-xs text-white font-latin"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">الأيقونة</label>
                    <input
                      type="text"
                      value={activeRole.emoji || ''}
                      onChange={(e) => updateRole(activeRole.id, { emoji: e.target.value })}
                      className="w-full h-9 px-3 rounded-lg bg-[#0B0D14] border border-white/10 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">اللون</label>
                    <div className="flex items-center gap-1.5 pt-2">
                      {ROLE_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => updateRole(activeRole.id, { color: hex })}
                          aria-label={`اختيار اللون ${hex}`}
                          className={`w-5 h-5 rounded-full border shrink-0 transition-transform ${
                            activeRole.color.toUpperCase() === hex
                              ? 'scale-115 border-white'
                              : 'border-white/20'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-5 text-xs text-slate-300">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeRole.hoist}
                      onChange={(e) => updateRole(activeRole.id, { hoist: e.target.checked })}
                      className="accent-[#5865F2]"
                    />
                    <span>عرض منفصل في قائمة الأعضاء (Hoist)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeRole.mentionable}
                      onChange={(e) =>
                        updateRole(activeRole.id, { mentionable: e.target.checked })
                      }
                      className="accent-[#5865F2]"
                    />
                    <span>قابل للمنشن (@role)</span>
                  </label>
                </div>

                {rolePermissionAudit(activeRole).warnings.map((w, i) => (
                  <div
                    key={i}
                    className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-3 text-xs text-amber-200 flex items-center gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
                    <span>{w}</span>
                  </div>
                ))}

                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-semibold text-slate-200">مصفوفة الصلاحيات</h4>
                    <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                      Bitfield: {computePermissionBitfield(activeRole.permissions)}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {ALL_PERMISSION_KEYS.map((perm) => {
                      const checked = activeRole.permissions.includes(perm);
                      const isDanger = perm === 'ADMINISTRATOR' || perm === 'BAN_MEMBERS';
                      return (
                        <label
                          key={perm}
                          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                            checked
                              ? isDanger
                                ? 'bg-amber-500/10 border-amber-500/30 text-amber-100'
                                : 'bg-[#5865F2]/10 border-[#5865F2]/35 text-white'
                              : 'bg-[#0B0D14] border-white/5 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleRolePermission(activeRole, perm)}
                            className="accent-[#5865F2]"
                          />
                          <span className="truncate">{PERMISSION_LABELS_AR[perm]}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-400 py-8 text-center">
                أضف دوراً من القائمة الجانبية لتحرير صلاحياته.
              </p>
            )}
          </div>
        </div>
      )}

      {/* General Settings */}
      {subTab === 'general' && (
        <div className="rounded-xl bg-[#121520] border border-white/10 p-5 space-y-4 max-w-2xl">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label htmlFor="srv-emoji" className="block text-xs text-slate-400 mb-1">
                أيقونة السيرفر
              </label>
              <input
                id="srv-emoji"
                type="text"
                value={blueprint.iconEmoji}
                onChange={(e) => update({ iconEmoji: e.target.value })}
                className="w-full h-10 text-center rounded-lg bg-[#0B0D14] border border-white/10 text-lg text-white"
              />
            </div>
            <div className="sm:col-span-3">
              <label htmlFor="srv-name" className="block text-xs text-slate-400 mb-1">
                اسم السيرفر
              </label>
              <input
                id="srv-name"
                type="text"
                value={blueprint.name}
                onChange={(e) => update({ name: e.target.value })}
                className="w-full h-10 px-3 rounded-lg bg-[#0B0D14] border border-white/10 text-sm text-white font-latin"
              />
            </div>
          </div>

          <div>
            <label htmlFor="srv-desc" className="block text-xs text-slate-400 mb-1">
              وصف السيرفر
            </label>
            <textarea
              id="srv-desc"
              rows={2}
              value={blueprint.description}
              onChange={(e) => update({ description: e.target.value })}
              className="w-full p-3 rounded-lg bg-[#0B0D14] border border-white/10 text-sm text-white leading-relaxed"
            />
          </div>

          <div>
            <label htmlFor="srv-welcome" className="block text-xs text-slate-400 mb-1">
              رسالة الترحيب الافتراضية
            </label>
            <textarea
              id="srv-welcome"
              rows={3}
              value={blueprint.welcomeMessage || ''}
              onChange={(e) => update({ welcomeMessage: e.target.value })}
              className="w-full p-3 rounded-lg bg-[#0B0D14] border border-white/10 text-sm text-white leading-relaxed"
            />
          </div>

          <div>
            <label htmlFor="srv-rules" className="block text-xs text-slate-400 mb-1">
              قوانين السيرفر (سطر لكل قانون)
            </label>
            <textarea
              id="srv-rules"
              rows={4}
              value={(blueprint.rules || []).join('\n')}
              onChange={(e) =>
                update({
                  rules: e.target.value
                    .split('\n')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className="w-full p-3 rounded-lg bg-[#0B0D14] border border-white/10 text-sm text-white leading-relaxed"
            />
          </div>
        </div>
      )}
    </div>
  );
}
