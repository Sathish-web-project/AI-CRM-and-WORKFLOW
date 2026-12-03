import React, { useEffect, useMemo, useState } from 'react';
import {
  SlidersHorizontal,
  Search,
  X,
  RotateCcw,
  Save,
  Eye,
  EyeOff,
  GripVertical,
  ArrowUp,
  ArrowDown,
  LayoutGrid,
  Sparkles,
  Check,
  Maximize2,
  Plus,
  Minus,
} from 'lucide-react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import {
  WIDGET_CATALOG,
  WIDGET_CATEGORIES,
  LAYOUT_PRESETS,
  WidgetCategory,
  WidgetDefinition,
  WidgetInstanceConfig,
  WidgetSize,
  getDefaultWidgetLayout,
} from './dashboardAnalytics';

interface WidgetsDrawerModalProps {
  open: boolean;
  onClose: () => void;
  layout: WidgetInstanceConfig[];
  onSaveLayout: (next: WidgetInstanceConfig[]) => void;
  canViewFinancials: boolean;
  previewSummaryMap: Record<string, { headline: string; sub: string }>;
}

const SIZE_LABELS: Record<WidgetSize, string> = {
  sm: 'Compact',
  md: 'Standard',
  lg: 'Wide (2x)',
};

export default function WidgetsDrawerModal({
  open,
  onClose,
  layout,
  onSaveLayout,
  canViewFinancials,
  previewSummaryMap,
}: WidgetsDrawerModalProps) {
  const [draft, setDraft] = useState<WidgetInstanceConfig[]>(layout);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<'All' | WidgetCategory>('All');
  const [previewWidget, setPreviewWidget] = useState<WidgetDefinition | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(layout.map((i) => ({ ...i })));
      setPreviewWidget(null);
    }
  }, [open, layout]);

  const defMap = useMemo(() => new Map(WIDGET_CATALOG.map((w) => [w.id, w])), []);

  const orderedDraft = useMemo(() => {
    return [...draft].sort((a, b) => a.order - b.order);
  }, [draft]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orderedDraft.filter((item) => {
      const def = defMap.get(item.id);
      if (!def) return false;
      if (!canViewFinancials && def.financialOnly) return false;
      if (activeCategory !== 'All' && def.category !== activeCategory) return false;
      if (q && !`${def.title} ${def.description} ${def.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [orderedDraft, defMap, canViewFinancials, activeCategory, search]);

  const activeWidgets = useMemo(
    () => orderedDraft.filter((i) => i.visible && (canViewFinancials || !defMap.get(i.id)?.financialOnly)),
    [orderedDraft, canViewFinancials, defMap]
  );

  if (!open) return null;

  const toggleWidget = (id: string) => {
    setActivePresetId(null);
    setDraft((prev) =>
      prev.map((item) => (item.id === id ? { ...item, visible: !item.visible } : item))
    );
  };

  const setWidgetSize = (id: string, size: WidgetSize) => {
    setActivePresetId(null);
    setDraft((prev) => prev.map((item) => (item.id === id ? { ...item, size } : item)));
  };

  const moveWidget = (id: string, dir: -1 | 1) => {
    setActivePresetId(null);
    setDraft((prev) => {
      const sorted = [...prev].sort((a, b) => a.order - b.order);
      const visibleOnly = sorted.filter((i) => i.visible);
      const vIdx = visibleOnly.findIndex((i) => i.id === id);
      const targetIdx = vIdx + dir;
      if (vIdx < 0 || targetIdx < 0 || targetIdx >= visibleOnly.length) return prev;
      const swapTargetId = visibleOnly[targetIdx].id;
      const idxA = sorted.findIndex((i) => i.id === id);
      const idxB = sorted.findIndex((i) => i.id === swapTargetId);
      const next = [...sorted];
      const temp = next[idxA];
      next[idxA] = next[idxB];
      next[idxB] = temp;
      return next.map((item, idx) => ({ ...item, order: idx }));
    });
  };

  const handleDropOnWidget = (targetId: string) => {
    if (!draggedId || draggedId === targetId) return;
    setActivePresetId(null);
    setDraft((prev) => {
      const sorted = [...prev].sort((a, b) => a.order - b.order);
      const fromIdx = sorted.findIndex((i) => i.id === draggedId);
      const toIdx = sorted.findIndex((i) => i.id === targetId);
      if (fromIdx < 0 || toIdx < 0) return prev;
      const next = [...sorted];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next.map((item, idx) => ({ ...item, order: idx }));
    });
    setDraggedId(null);
  };

  const applyPreset = (presetId: string) => {
    const preset = LAYOUT_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(presetId);
    setDraft(preset.items.map((i) => ({ ...i })));
  };

  const restoreDefault = () => {
    setActivePresetId('executive');
    setDraft(getDefaultWidgetLayout());
  };

  const handleSave = () => {
    onSaveLayout(draft.map((item, idx) => ({ ...item, order: idx })));
    onClose();
  };

  return (
    <ModalPortal>
      <div
        {...backdropCloseProps(onClose)}
        className="fixed inset-0 z-[9999] flex justify-end bg-black/70 backdrop-blur-sm"
      >
        <div className="w-full max-w-5xl h-full bg-[var(--bg-card)] border-l border-[var(--border-color)] shadow-2xl flex flex-col animate-slide-up">
          {/* Header */}
          <div className="px-6 py-4 border-b border-[var(--border-color)] flex flex-wrap items-center justify-between gap-3 bg-[var(--bg-card)]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[var(--text-primary)] m-0">
                  Customize BMS Dashboard Widgets
                </h2>
                <p className="text-xs text-[var(--text-secondary)] m-0">
                  Add, remove, drag-to-reorder, resize, preview, or switch layout presets ({activeWidgets.length} active)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={restoreDefault}
                className="crm-btn-secondary flex items-center gap-1.5 px-3 py-2 text-xs"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Restore Default
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="crm-btn-primary flex items-center gap-1.5 px-4 py-2 text-xs"
              >
                <Save className="w-3.5 h-3.5" /> Save Layout
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close widget drawer"
                className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)] bg-transparent border-none cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Presets */}
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-tertiary)] mb-2.5 flex items-center gap-1.5">
                <LayoutGrid className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Dashboard Layout Presets
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {LAYOUT_PRESETS.map((preset) => {
                  const selected = activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset.id)}
                      className={`text-left p-3.5 rounded-xl border cursor-pointer transition-all ${
                        selected
                          ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] shadow-sm'
                          : 'bg-[var(--bg-elevated)] border-[var(--border-color)] hover:border-[var(--color-primary)]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--text-primary)]">{preset.name}</span>
                        {selected && <Check className="w-3.5 h-3.5 text-[var(--color-primary)]" />}
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-1 mb-0 leading-relaxed">
                        {preset.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Drag-and-Drop Order */}
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-main)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-xs font-bold text-[var(--text-primary)]">
                  Active Dashboard Order &amp; Sizing (Drag cards or use arrows to arrange)
                </span>
                <span className="text-[11px] text-[var(--text-tertiary)]">
                  Saved per user: changes persist across reloads
                </span>
              </div>
              {activeWidgets.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-[var(--border-color)] text-xs text-[var(--text-tertiary)] text-center">
                  No widgets enabled. Toggle widgets below or apply a preset.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeWidgets.map((item, idx) => {
                    const def = defMap.get(item.id)!;
                    return (
                      <div
                        key={item.id}
                        draggable
                        onDragStart={() => setDraggedId(item.id)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDropOnWidget(item.id)}
                        className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border bg-[var(--bg-card)] cursor-grab active:cursor-grabbing transition-all ${
                          draggedId === item.id
                            ? 'opacity-50 border-[var(--color-primary)]'
                            : 'border-[var(--border-color)] hover:border-[var(--color-primary)]/45'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <GripVertical className="w-4 h-4 text-[var(--text-tertiary)] shrink-0" />
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
                            #{idx + 1}
                          </span>
                          <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                            {def.title}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <select
                            aria-label={`Resize ${def.title}`}
                            value={item.size}
                            onChange={(e) => setWidgetSize(item.id, e.target.value as WidgetSize)}
                            className="px-2 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[11px] text-[var(--text-primary)]"
                          >
                            <option value="sm">Compact</option>
                            <option value="md">Standard</option>
                            <option value="lg">Wide</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => moveWidget(item.id, -1)}
                            disabled={idx === 0}
                            title="Move earlier"
                            className="p-1 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)] disabled:opacity-35 border-none cursor-pointer"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveWidget(item.id, 1)}
                            disabled={idx === activeWidgets.length - 1}
                            title="Move later"
                            className="p-1 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)] disabled:opacity-35 border-none cursor-pointer"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleWidget(item.id)}
                            title="Hide widget"
                            className="p-1 rounded-lg bg-rose-500/10 text-[var(--color-danger)] border-none cursor-pointer"
                          >
                            <EyeOff className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Search & Category Filters */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-[var(--text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search 18 BMS widgets by name or metric..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                  />
                </div>
                <span className="text-xs text-[var(--text-secondary)]">
                  Showing {filteredItems.length} widget(s)
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(['All', ...WIDGET_CATEGORIES] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                      activeCategory === cat
                        ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] border-[var(--color-primary)]'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Preview Pane when inspecting a widget */}
            {previewWidget && (
              <div className="rounded-2xl border border-[var(--color-primary)]/40 bg-[var(--color-primary-soft)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-slide-up">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[var(--color-primary)]" />
                    <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
                      Live Widget Preview • {previewWidget.category}
                    </span>
                  </div>
                  <div className="text-base font-bold text-[var(--text-primary)]">{previewWidget.title}</div>
                  <div className="text-xs text-[var(--text-secondary)]">{previewWidget.description}</div>
                  <div className="pt-1 flex items-center gap-3">
                    <span className="px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)]">
                      Live Metric: {previewSummaryMap[previewWidget.id]?.headline || 'Ready'}
                    </span>
                    <span className="text-xs text-[var(--text-secondary)]">
                      {previewSummaryMap[previewWidget.id]?.sub || ''}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleWidget(previewWidget.id)}
                    className="crm-btn-primary px-3.5 py-2 text-xs"
                  >
                    {draft.find((d) => d.id === previewWidget.id)?.visible ? 'Remove from Dashboard' : 'Add to Dashboard'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewWidget(null)}
                    className="crm-btn-secondary px-3 py-2 text-xs"
                  >
                    Close Preview
                  </button>
                </div>
              </div>
            )}

            {/* Catalog Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredItems.map((item) => {
                const def = defMap.get(item.id)!;
                const live = previewSummaryMap[def.id];
                return (
                  <div
                    key={def.id}
                    className={`rounded-2xl p-4 border flex flex-col justify-between gap-3 transition-all ${
                      item.visible
                        ? 'bg-[var(--bg-card)] border-[var(--color-primary)]/45 shadow-sm'
                        : 'bg-[var(--bg-elevated)] border-[var(--border-color)] opacity-90'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[var(--bg-main)] text-[var(--text-secondary)] border border-[var(--border-color)]">
                          {def.category}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            item.visible
                              ? 'bg-emerald-500/15 text-[var(--color-success)]'
                              : 'bg-[var(--bg-main)] text-[var(--text-tertiary)]'
                          }`}
                        >
                          {item.visible ? 'Visible' : 'Hidden'}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-[var(--text-primary)] mt-2 mb-1">{def.title}</h4>
                      <p className="text-xs text-[var(--text-secondary)] m-0 leading-relaxed">{def.description}</p>
                      {live && (
                        <div className="mt-2.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-main)] border border-[var(--border-color)] flex items-center justify-between text-[11px]">
                          <span className="text-[var(--text-secondary)] truncate">{live.sub}</span>
                          <span className="font-bold text-[var(--color-primary)] ml-2 shrink-0">{live.headline}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--border-color)]">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewWidget(def)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-main)] border border-[var(--border-color)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          <Eye className="w-3 h-3" /> Preview
                        </button>
                        {item.visible && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextSize: WidgetSize = item.size === 'sm' ? 'md' : item.size === 'md' ? 'lg' : 'sm';
                              setWidgetSize(item.id, nextSize);
                            }}
                            title="Cycle card size"
                            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[var(--bg-main)] border border-[var(--border-color)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            <Maximize2 className="w-3 h-3" /> {SIZE_LABELS[item.size]}
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleWidget(def.id)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                          item.visible
                            ? 'bg-rose-500/10 border-rose-500/30 text-[var(--color-danger)] hover:bg-rose-500/20'
                            : 'bg-[var(--color-primary)] border-transparent text-[var(--text-on-primary)]'
                        }`}
                      >
                        {item.visible ? (
                          <>
                            <Minus className="w-3 h-3" /> Remove
                          </>
                        ) : (
                          <>
                            <Plus className="w-3 h-3" /> Add
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
