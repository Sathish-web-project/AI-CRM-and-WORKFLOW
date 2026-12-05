import React, { useState, useEffect, useMemo } from 'react';
import DatePickerField from '../components/DatePickerField';
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal';
import {
  GitMerge,
  Plus,
  Search,
  Sparkles,
  TrendingUp,
  Calendar,
  X,
  CheckCircle2,
  Edit3,
  Trash2,
  SlidersHorizontal,
  LayoutGrid,
  List as ListIcon,
  MoreVertical,
  ChevronRight,
  ChevronDown,
  Briefcase,
  Target,
  Award,
  XCircle,
  Clock,
  AlertTriangle,
  Eye,
  Inbox,
  GripVertical,
} from 'lucide-react';
import api from '../utils/api';
import { useUser } from '../UserContext';
import { formatINR } from '../utils/rbac';
import {
  DealPriority,
  DealRecord,
  DEFAULT_OWNERS,
  getOwnerInitials,
  isDateOverdue,
  PipelineTab,
  PRIORITIES,
  priorityBadgeClass,
  STAGE_META,
  StageName,
  STAGES,
} from '../components/pipeline/pipelineTypes';
import DealDetailsDrawer from '../components/pipeline/DealDetailsDrawer';
import DealFormModal from '../components/pipeline/DealFormModal';

type SortOption = 'updated_desc' | 'value_desc' | 'value_asc';

export default function Pipeline() {
  const { profile } = useUser();
  const currentUserName = `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || 'Sathishkumar A';

  const [deals, setDeals] = useState<DealRecord[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<PipelineTab>('all');
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);

  // Advanced Filters
  const [ownerFilter, setOwnerFilter] = useState('All');
  const [clientFilter, setClientFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | DealPriority>('All');
  const [stageFilter, setStageFilter] = useState<'All' | StageName>('All');
  const [closeMonthFilter, setCloseMonthFilter] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('updated_desc');

  // Kanban UX
  const [dragDealId, setDragDealId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<StageName | null>(null);
  const [collapsedStages, setCollapsedStages] = useState<Record<string, boolean>>({});
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Modals & Drawers
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<DealRecord | null>(null);
  const [presetStage, setPresetStage] = useState<StageName>('New Inquiry');
  const [detailDeal, setDetailDeal] = useState<DealRecord | null>(null);

  // Won Automation + Lost Reason + Delete Confirm
  const [wonConfirmDeal, setWonConfirmDeal] = useState<DealRecord | null>(null);
  const [autoOpts, setAutoOpts] = useState({ createClient: true, createProject: true, createTask: true, createInvoice: true });
  const [lostPromptDeal, setLostPromptDeal] = useState<DealRecord | null>(null);
  const [lostPromptText, setLostPromptText] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<DealRecord | null>(null);

  // AI Forecast Panel
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [dR, lR, cR, sR] = await Promise.allSettled([
        api.get('/modules/deals'),
        api.get('/crm/leads'),
        api.get('/modules/clients'),
        api.get('/modules/services'),
      ]);
      if (dR.status === 'fulfilled') {
        const list = dR.value.data?.data || [];
        setDeals(list);
        if (detailDeal) {
          const updated = list.find((x: DealRecord) => x.id === detailDeal.id);
          if (updated) setDetailDeal(updated);
        }
      }
      if (lR.status === 'fulfilled') setLeads(lR.value.data?.data || []);
      if (cR.status === 'fulfilled') setClients(cR.value.data?.data || []);
      if (sR.status === 'fulfilled') setServices(sR.value.data?.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    const closeMenus = () => setOpenMenuId(null);
    document.addEventListener('click', closeMenus);
    return () => document.removeEventListener('click', closeMenus);
  }, []);

  const ownerOptions = useMemo(
    () => Array.from(new Set([currentUserName, ...DEFAULT_OWNERS, ...deals.map((d) => d.salesOwner).filter(Boolean)])),
    [deals, currentUserName]
  );

  const clientOptions = useMemo(
    () => Array.from(new Set(deals.map((d) => d.clientName || d.leadName).filter(Boolean))) as string[],
    [deals]
  );

  const filteredDeals = useMemo(() => {
    const meFirst = currentUserName.toLowerCase().split(' ')[0];
    const list = deals.filter((d) => {
      if (activeTab === 'my' && !(d.salesOwner || '').toLowerCase().includes(meFirst)) return false;
      if (activeTab === 'open' && (d.stage === 'Won' || d.stage === 'Lost')) return false;
      if (activeTab === 'won' && d.stage !== 'Won') return false;
      if (activeTab === 'lost' && d.stage !== 'Lost') return false;

      if (ownerFilter !== 'All' && d.salesOwner !== ownerFilter) return false;
      if (clientFilter !== 'All' && (d.clientName || d.leadName) !== clientFilter) return false;
      if (priorityFilter !== 'All' && (d.priority || 'Medium') !== priorityFilter) return false;
      if (stageFilter !== 'All' && d.stage !== stageFilter) return false;
      if (closeMonthFilter && !(d.expectedClosingDate || '').startsWith(closeMonthFilter)) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${d.dealCode} ${d.title} ${d.clientName || ''} ${d.leadName || ''} ${d.salesOwner} ${d.source || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'value_desc') return Number(b.value || 0) - Number(a.value || 0);
      if (sortBy === 'value_asc') return Number(a.value || 0) - Number(b.value || 0);
      return String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || ''));
    });

    return list;
  }, [deals, activeTab, ownerFilter, clientFilter, priorityFilter, stageFilter, closeMonthFilter, searchQuery, sortBy, currentUserName]);

  // Real KPI Calculations
  const metrics = useMemo(() => {
    const open = deals.filter((d) => d.stage !== 'Won' && d.stage !== 'Lost');
    const won = deals.filter((d) => d.stage === 'Won');
    const lost = deals.filter((d) => d.stage === 'Lost');
    const totalPipelineValue = deals.filter((d) => d.stage !== 'Lost').reduce((s, d) => s + Number(d.value || 0), 0);
    const expectedRevenue = deals
      .filter((d) => d.stage !== 'Lost')
      .reduce((s, d) => s + Number(d.value || 0) * ((d.stage === 'Won' ? 100 : Number(d.probability || 30)) / 100), 0);
    const conversionRate = deals.length > 0 ? Math.round((won.length / deals.length) * 100) : 0;

    return {
      total: deals.length,
      openCount: open.length,
      wonCount: won.length,
      lostCount: lost.length,
      totalPipelineValue,
      expectedRevenue,
      conversionRate,
      wonValue: won.reduce((s, d) => s + Number(d.value || 0), 0),
    };
  }, [deals]);

  // Real AI Forecast Calculations (zero invented stats)
  const aiInsights = useMemo(() => {
    const open = deals.filter((d) => d.stage !== 'Won' && d.stage !== 'Lost');
    const highValue = [...open].sort((a, b) => Number(b.value || 0) - Number(a.value || 0)).slice(0, 3);
    const overdueFollowUps = open.filter((d) => isDateOverdue(d.nextFollowUp));
    const missingCloseDate = open.filter((d) => !d.expectedClosingDate);
    return {
      openCount: open.length,
      weightedRevenue: open.reduce((s, d) => s + Number(d.value || 0) * ((Number(d.probability) || 30) / 100), 0),
      highValue,
      overdueFollowUps,
      missingCloseDate,
    };
  }, [deals]);

  const appliedChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; clear: () => void }> = [];
    if (ownerFilter !== 'All') chips.push({ key: 'owner', label: `Owner: ${ownerFilter}`, clear: () => setOwnerFilter('All') });
    if (clientFilter !== 'All') chips.push({ key: 'client', label: `Client: ${clientFilter}`, clear: () => setClientFilter('All') });
    if (priorityFilter !== 'All') chips.push({ key: 'priority', label: `Priority: ${priorityFilter}`, clear: () => setPriorityFilter('All') });
    if (stageFilter !== 'All') chips.push({ key: 'stage', label: `Stage: ${stageFilter}`, clear: () => setStageFilter('All') });
    if (closeMonthFilter) chips.push({ key: 'month', label: `Close: ${closeMonthFilter}`, clear: () => setCloseMonthFilter('') });
    return chips;
  }, [ownerFilter, clientFilter, priorityFilter, stageFilter, closeMonthFilter]);

  const clearAllFilters = () => {
    setSearchQuery('');
    setOwnerFilter('All');
    setClientFilter('All');
    setPriorityFilter('All');
    setStageFilter('All');
    setCloseMonthFilter('');
    setSortBy('updated_desc');
  };

  const openCreate = (stage: StageName = 'New Inquiry') => {
    setEditing(null);
    setPresetStage(stage);
    setIsFormOpen(true);
  };

  const openEdit = (d: DealRecord) => {
    setEditing(d);
    setPresetStage(d.stage);
    setIsFormOpen(true);
  };

  const handleSaveDeal = async (payload: Partial<DealRecord>, editingId?: string) => {
    let saved: DealRecord | null = null;
    if (editingId) {
      const res = await api.put(`/modules/deals/${editingId}`, payload);
      saved = res.data?.data;
      if (saved) {
        setDeals((prev) => prev.map((d) => (d.id === editingId ? saved! : d)));
      }
    } else {
      const res = await api.post('/modules/deals', payload);
      saved = res.data?.data;
      if (saved) {
        setDeals((prev) => [saved!, ...prev]);
      }
    }
    await loadAll();
    if (payload.stage === 'Won' && saved) {
      setWonConfirmDeal(saved);
    } else {
      showToast(`Deal "${payload.title}" saved in ${payload.stage}.`);
    }
  };

  const handleMoveStage = async (deal: DealRecord, nextStage: StageName) => {
    if (deal.stage === nextStage) return;
    if (nextStage === 'Lost') {
      setLostPromptDeal(deal);
      setLostPromptText('');
      return;
    }
    if (nextStage === 'Won') {
      setWonConfirmDeal(deal);
      return;
    }
    const prevStage = deal.stage;
    setDeals((prev) => prev.map((x) => (x.id === deal.id ? { ...x, stage: nextStage } : x)));
    try {
      await api.put(`/modules/deals/${deal.id}`, { stage: nextStage });
      showToast(`Moved "${deal.title}" to ${nextStage}.`);
      await loadAll();
    } catch {
      setDeals((prev) => prev.map((x) => (x.id === deal.id ? { ...x, stage: prevStage } : x)));
      showToast('Failed to update deal stage.', 'error');
    }
  };

  const handleExecuteWonAutomation = async () => {
    if (!wonConfirmDeal) return;
    await api.post(`/modules/deals/${wonConfirmDeal.id}/win-automation`, {
      ...autoOpts,
      deal: wonConfirmDeal,
    });
    setWonConfirmDeal(null);
    await loadAll();
    showToast('Deal marked Won! Automated Client, Project, Task & Draft Invoice workflows executed.');
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return;
    await api.delete(`/modules/deals/${deleteConfirm.id}`);
    if (detailDeal?.id === deleteConfirm.id) setDetailDeal(null);
    setDeleteConfirm(null);
    showToast('Deal deleted.');
    await loadAll();
  };

  const tabs: Array<{ id: PipelineTab; label: string; count?: number }> = [
    { id: 'all', label: 'All Deals', count: deals.length },
    { id: 'my', label: 'My Deals' },
    { id: 'open', label: 'Open Deals', count: metrics.openCount },
    { id: 'won', label: 'Won Deals', count: metrics.wonCount },
    { id: 'lost', label: 'Lost Deals', count: metrics.lostCount },
    { id: 'forecast', label: 'Forecast' },
  ];

  const kpiCards = [
    { label: 'Total Deals', value: metrics.total, icon: Briefcase, tone: 'text-[var(--color-primary)]', accent: 'var(--color-primary)' },
    { label: 'Open Deals', value: metrics.openCount, icon: Target, tone: 'text-[var(--color-secondary)]', accent: 'var(--color-secondary)' },
    { label: 'Pipeline Value', value: formatINR(metrics.totalPipelineValue), icon: TrendingUp, tone: 'text-[var(--color-primary)]', accent: 'var(--color-primary)' },
    { label: 'Expected Revenue', value: formatINR(metrics.expectedRevenue), icon: Sparkles, tone: 'text-[var(--color-highlight)]', accent: 'var(--color-highlight)' },
    { label: 'Won Deals', value: metrics.wonCount, icon: Award, tone: 'text-[var(--color-success)]', accent: 'var(--color-success)' },
    { label: 'Lost Deals', value: metrics.lostCount, icon: XCircle, tone: 'text-[var(--color-danger)]', accent: 'var(--color-danger)' },
  ];

  return (
    <div className="space-y-5 animate-slide-up pb-12">
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-[var(--bg-card)] border text-xs font-semibold shadow-2xl ${
            toast.type === 'error'
              ? 'border-rose-500/40 text-[var(--color-danger)]'
              : 'border-[var(--color-primary)]/40 text-[var(--color-primary)]'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* 1. HEADER AREA */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[var(--color-primary)] text-[var(--text-on-primary)] flex items-center justify-center shadow-lg shrink-0">
            <GitMerge className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight m-0">Sales Pipeline</h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] m-0">
              {metrics.total} deals • {formatINR(metrics.totalPipelineValue)} pipeline • {formatINR(metrics.expectedRevenue)} expected • {metrics.conversionRate}% win rate
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAiPanelOpen((v) => !v)}
            className="crm-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4 text-[var(--color-primary)]" /> AI Sales Forecast &amp; Advice
          </button>
          <button
            type="button"
            onClick={() => openCreate('New Inquiry')}
            className="crm-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add New Deal
          </button>
        </div>
      </div>

      {/* 2. COMPACT PIPELINE SUMMARY KPI CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {kpiCards.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="crm-card p-3.5 flex items-center gap-3">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--bg-elevated)' }}
              >
                <Icon className={`w-4 h-4 ${k.tone}`} />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-[var(--text-secondary)] truncate">{k.label}</div>
                <div className="text-base font-extrabold text-[var(--text-primary)] truncate">{k.value}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. AI SALES FORECAST & ADVICE PANEL */}
      {aiPanelOpen && (
        <div className="crm-card p-5 border-[var(--color-primary)]/35 bg-[var(--color-primary-soft)]/50 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--color-primary)]" />
              <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">
                AI Sales Forecast &amp; Pipeline Intelligence
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)]">
                Calculated from live deals
              </span>
            </div>
            <button type="button" onClick={() => setAiPanelOpen(false)} className="text-[var(--text-secondary)] bg-transparent border-none cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] space-y-1">
              <div className="text-[11px] text-[var(--text-secondary)]">Weighted Predicted Revenue</div>
              <div className="text-lg font-extrabold text-[var(--color-primary)]">{formatINR(aiInsights.weightedRevenue)}</div>
              <div className="text-[11px] text-[var(--text-tertiary)]">Across {aiInsights.openCount} open deal(s)</div>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] space-y-1">
              <div className="text-[11px] text-[var(--text-secondary)]">High-Value Opportunities</div>
              {aiInsights.highValue.length === 0 ? (
                <div className="text-[var(--text-tertiary)]">No open deals yet.</div>
              ) : (
                aiInsights.highValue.map((d) => (
                  <div key={d.id} className="flex justify-between gap-2">
                    <span className="truncate font-semibold text-[var(--text-primary)]">{d.title}</span>
                    <span className="text-[var(--color-primary)] font-bold shrink-0">{formatINR(d.value)}</span>
                  </div>
                ))
              )}
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] space-y-1">
              <div className="text-[11px] text-[var(--text-secondary)]">Deals Requiring Attention</div>
              <div className="font-semibold text-[var(--color-danger)]">
                {aiInsights.overdueFollowUps.length} overdue follow-up(s)
              </div>
              <div className="text-[var(--text-secondary)]">
                {aiInsights.missingCloseDate.length} missing expected close date
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. NAVIGATION TABS + VIEW SWITCHER */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] pb-3">
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-all inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] border-transparent shadow-sm'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{t.label}</span>
                {typeof t.count === 'number' && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                      active ? 'bg-white/20 text-white' : 'bg-[var(--bg-card)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {activeTab !== 'forecast' && (
          <div className="inline-flex rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Kanban
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <ListIcon className="w-3.5 h-3.5" /> List
            </button>
          </div>
        )}
      </div>

      {/* 5. SEARCH & ADVANCED FILTER TOOLBAR */}
      {activeTab !== 'forecast' && (
        <div className="space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[var(--text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search deal title, ID, client, lead, or owner..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setFilterOpen((v) => !v)}
                className={`crm-btn-secondary px-3 py-2 inline-flex items-center gap-1.5 ${
                  appliedChips.length > 0 ? 'border-[var(--color-primary)] text-[var(--color-primary)]' : ''
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Filters {appliedChips.length > 0 ? `(${appliedChips.length})` : ''}
              </button>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
              >
                <option value="updated_desc">Sort: Recently Updated</option>
                <option value="value_desc">Sort: Highest Value</option>
                <option value="value_asc">Sort: Lowest Value</option>
              </select>

              {(appliedChips.length > 0 || searchQuery) && (
                <button type="button" onClick={clearAllFilters} className="crm-btn-secondary px-3 py-2 text-xs text-[var(--color-danger)]">
                  Clear All
                </button>
              )}
            </div>
          </div>

          {filterOpen && (
            <div className="crm-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
              <select value={ownerFilter} onChange={(e) => setOwnerFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                <option value="All">Owner: All</option>
                {ownerOptions.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
              <select value={clientFilter} onChange={(e) => setClientFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                <option value="All">Client: All</option>
                {clientOptions.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value as any)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                <option value="All">Priority: All</option>
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
              <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value as any)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                <option value="All">Stage: All</option>
                {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <DatePickerField
                mode="month"
                value={closeMonthFilter}
                onChange={setCloseMonthFilter}
                placeholder="Enter closing month"
                className="w-full px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs"
              />
            </div>
          )}

          {appliedChips.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {appliedChips.map((ch) => (
                <button
                  key={ch.key}
                  type="button"
                  onClick={ch.clear}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/30 inline-flex items-center gap-1 cursor-pointer"
                >
                  {ch.label} <X className="w-3 h-3" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 6. MAIN CONTENT */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="crm-card p-5 h-64 animate-pulse bg-[var(--bg-elevated)]/60" />
          ))}
        </div>
      ) : activeTab === 'forecast' ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="crm-card p-5">
              <div className="text-xs text-[var(--text-secondary)]">Total Pipeline Value</div>
              <div className="text-2xl font-extrabold text-[var(--text-primary)] mt-1">{formatINR(metrics.totalPipelineValue)}</div>
            </div>
            <div className="crm-card p-5">
              <div className="text-xs text-[var(--text-secondary)]">Weighted Expected Revenue</div>
              <div className="text-2xl font-extrabold text-[var(--color-primary)] mt-1">{formatINR(metrics.expectedRevenue)}</div>
            </div>
            <div className="crm-card p-5">
              <div className="text-xs text-[var(--text-secondary)]">Win Rate</div>
              <div className="text-2xl font-extrabold text-[var(--color-success)] mt-1">{metrics.conversionRate}%</div>
            </div>
          </div>

          <div className="crm-card p-5 space-y-3">
            <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Salesperson Pipeline Performance</h3>
            {ownerOptions.map((owner) => {
              const mine = deals.filter((d) => (d.salesOwner || currentUserName) === owner);
              const wonVal = mine.filter((d) => d.stage === 'Won').reduce((s, d) => s + Number(d.value || 0), 0);
              return (
                <div key={owner} className="flex justify-between items-center p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-full bg-[var(--color-primary)] text-[var(--text-on-primary)] font-bold text-[10px] flex items-center justify-center">
                      {getOwnerInitials(owner)}
                    </span>
                    <span className="font-semibold text-[var(--text-primary)]">{owner} ({mine.length} deals)</span>
                  </div>
                  <span className="text-[var(--color-primary)] font-bold">Won: {formatINR(wonVal)}</span>
                </div>
              );
            })}
          </div>
        </div>
      ) : viewMode === 'list' ? (
        /* LIST VIEW */
        <div className="crm-card overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-color)] text-[var(--text-secondary)] bg-[var(--bg-elevated)]/60">
                <th className="py-3 px-4">Deal</th>
                <th className="py-3 px-3">Client</th>
                <th className="py-3 px-3">Value</th>
                <th className="py-3 px-3">Stage</th>
                <th className="py-3 px-3">Priority</th>
                <th className="py-3 px-3">Owner</th>
                <th className="py-3 px-3">Expected Close</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDeals.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-[var(--text-tertiary)]">
                    No deals match the current filters.
                  </td>
                </tr>
              ) : (
                filteredDeals.map((d) => (
                  <tr key={d.id} className="border-b border-[var(--border-color)]/60 hover:bg-[var(--bg-elevated)]/40">
                    <td className="py-3 px-4">
                      <div className="font-mono text-[10px] font-bold text-[var(--color-primary)]">{d.dealCode}</div>
                      <button
                        type="button"
                        onClick={() => setDetailDeal(d)}
                        className="font-bold text-[var(--text-primary)] hover:underline bg-transparent border-none p-0 cursor-pointer text-left"
                      >
                        {d.title}
                      </button>
                    </td>
                    <td className="py-3 px-3 text-[var(--text-secondary)]">{d.clientName || d.leadName || '—'}</td>
                    <td className="py-3 px-3 font-bold text-[var(--color-primary)]">{formatINR(d.value)}</td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${STAGE_META[d.stage]?.badgeClass || ''}`}>
                        {d.stage}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${priorityBadgeClass(d.priority)}`}>
                        {d.priority || 'Medium'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-[var(--text-secondary)]">{d.salesOwner}</td>
                    <td className="py-3 px-3 text-[var(--text-secondary)]">{d.expectedClosingDate || '—'}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => setDetailDeal(d)} className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"><Eye className="w-3.5 h-3.5" /></button>
                        <button type="button" onClick={() => openEdit(d)} className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"><Edit3 className="w-3.5 h-3.5" /></button>
                        <button type="button" onClick={() => setDeleteConfirm(d)} className="p-1.5 text-[var(--color-danger)]"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        /* 7-STAGE KANBAN BOARD */
        <div className="flex gap-3.5 overflow-x-auto pb-4 items-start">
          {STAGES.map((stage) => {
            const stageDeals = filteredDeals.filter((d) => (d.stage || 'New Inquiry') === stage);
            const stageSum = stageDeals.reduce((s, d) => s + Number(d.value || 0), 0);
            const meta = STAGE_META[stage];
            const collapsed = Boolean(collapsedStages[stage]);

            if (collapsed) {
              return (
                <div
                  key={stage}
                  className="w-12 shrink-0 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-elevated)] py-3 flex flex-col items-center gap-3 cursor-pointer"
                  onClick={() => setCollapsedStages((p) => ({ ...p, [stage]: false }))}
                  title={`Expand ${stage}`}
                >
                  <ChevronRight className="w-4 h-4 text-[var(--text-secondary)]" />
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[var(--bg-card)] text-[var(--color-primary)]">
                    {stageDeals.length}
                  </span>
                  <span
                    className="text-[11px] font-bold text-[var(--text-secondary)] tracking-wider"
                    style={{ writingMode: 'vertical-rl' }}
                  >
                    {stage}
                  </span>
                </div>
              );
            }

            return (
              <div
                key={stage}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverStage !== stage) setDragOverStage(stage);
                }}
                onDragEnter={(e) => {
                  e.preventDefault();
                  setDragOverStage(stage);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setDragOverStage(null);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverStage(null);
                  const droppedId = e.dataTransfer.getData('text/plain') || dragDealId;
                  const d = deals.find((x) => x.id === droppedId);
                  if (d) handleMoveStage(d, stage);
                  setDragDealId(null);
                }}
                className={`min-w-[272px] w-[272px] shrink-0 rounded-2xl border bg-[var(--bg-elevated)]/85 flex flex-col transition-all ${
                  dragOverStage === stage
                    ? 'border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/25 bg-[var(--color-primary-soft)]/25'
                    : 'border-[var(--border-color)]'
                }`}
              >
                {/* Stage Accent Bar */}
                <div className="h-1 w-full rounded-t-2xl" style={{ backgroundColor: meta.accent }} />

                {/* Stage Header */}
                <div className="px-3.5 py-3 border-b border-[var(--border-color)] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-[var(--text-primary)] truncate">{stage}</span>
                      <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)]">
                        {stageDeals.length}
                      </span>
                    </div>
                    <div className="text-[11px] font-semibold text-[var(--color-primary)] mt-0.5">{formatINR(stageSum)}</div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openCreate(stage)}
                      title={`Add deal to ${stage}`}
                      className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--bg-card)] bg-transparent border-none cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCollapsedStages((p) => ({ ...p, [stage]: true }))}
                      title="Collapse stage"
                      className="p-1 rounded-lg text-[var(--text-tertiary)] hover:text-[var(--text-primary)] bg-transparent border-none cursor-pointer"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Stage Cards or Compact Empty State */}
                <div className="p-2.5 space-y-2.5 min-h-[160px]">
                  {stageDeals.length === 0 ? (
                    <div className="p-4 rounded-xl border border-dashed border-[var(--border-color)] bg-[var(--bg-card)]/45 text-center space-y-1.5">
                      <Inbox className="w-5 h-5 mx-auto text-[var(--text-tertiary)] opacity-60" />
                      <div className="text-[11px] font-semibold text-[var(--text-secondary)]">No deals in this stage</div>
                      <p className="text-[10px] text-[var(--text-tertiary)] m-0">{meta.emptyHint}</p>
                      <button
                        type="button"
                        onClick={() => openCreate(stage)}
                        className="mt-1 px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/25 cursor-pointer"
                      >
                        + Add Deal
                      </button>
                    </div>
                  ) : (
                    stageDeals.map((deal) => {
                      const overdue = isDateOverdue(deal.nextFollowUp) && deal.stage !== 'Won' && deal.stage !== 'Lost';
                      return (
                        <div
                          key={deal.id}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/plain', deal.id);
                            e.dataTransfer.effectAllowed = 'move';
                            setDragDealId(deal.id);
                          }}
                          onDragEnd={() => {
                            setDragDealId(null);
                            setDragOverStage(null);
                          }}
                          onClick={() => setDetailDeal(deal)}
                          className={`relative rounded-xl border bg-[var(--bg-card)] p-3.5 space-y-2.5 hover:border-[var(--color-primary)]/45 hover:shadow-md transition-all cursor-grab active:cursor-grabbing ${
                            dragDealId === deal.id
                              ? 'opacity-50 border-[var(--color-primary)] scale-[0.98]'
                              : 'border-[var(--border-color)]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <GripVertical className="w-3.5 h-3.5 text-[var(--text-tertiary)] shrink-0" />
                              <span className="font-mono text-[10px] font-bold text-[var(--color-primary)]">{deal.dealCode}</span>
                              <span className={`px-1.5 py-0.2 rounded-full text-[9.5px] font-semibold border ${priorityBadgeClass(deal.priority)}`}>
                                {deal.priority || 'Medium'}
                              </span>
                            </div>

                            <div className="relative" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => setOpenMenuId(openMenuId === deal.id ? null : deal.id)}
                                className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-transparent border-none cursor-pointer"
                              >
                                <MoreVertical className="w-3.5 h-3.5" />
                              </button>
                              {openMenuId === deal.id && (
                                <div className="absolute right-0 top-7 z-30 w-44 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xl p-1 text-xs space-y-0.5">
                                  <button type="button" onClick={() => { setDetailDeal(deal); setOpenMenuId(null); }} className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--bg-elevated)]">View Details</button>
                                  <button type="button" onClick={() => { openEdit(deal); setOpenMenuId(null); }} className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--bg-elevated)]">Edit Deal</button>
                                  {deal.stage !== 'Won' && (
                                    <button type="button" onClick={() => { handleMoveStage(deal, 'Won'); setOpenMenuId(null); }} className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--color-success)]">Mark as Won</button>
                                  )}
                                  {deal.stage !== 'Lost' && (
                                    <button type="button" onClick={() => { handleMoveStage(deal, 'Lost'); setOpenMenuId(null); }} className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--color-danger)]">Mark as Lost</button>
                                  )}
                                  <button type="button" onClick={() => { setDeleteConfirm(deal); setOpenMenuId(null); }} className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-rose-500/10 text-[var(--color-danger)]">Delete Deal</button>
                                </div>
                              )}
                            </div>
                          </div>

                          <div>
                            <h4 className="text-xs font-bold text-[var(--text-primary)] m-0 leading-snug">{deal.title}</h4>
                            <div className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
                              {deal.clientName || deal.leadName || 'Client'}
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-xs">
                            <span className="font-extrabold text-[var(--color-primary)]">{formatINR(deal.value)}</span>
                            <span className="text-[10px] font-semibold text-[var(--text-tertiary)]">{deal.probability}% prob</span>
                          </div>

                          <div className="pt-2 border-t border-[var(--border-color)] flex items-center justify-between gap-2 text-[10.5px] text-[var(--text-secondary)]">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="w-5 h-5 rounded-full bg-[var(--color-primary)] text-[var(--text-on-primary)] font-bold text-[9px] flex items-center justify-center shrink-0">
                                {getOwnerInitials(deal.salesOwner)}
                              </span>
                              <span className="truncate">{deal.salesOwner}</span>
                            </div>
                            {deal.nextFollowUp && (
                              <span className={`inline-flex items-center gap-1 shrink-0 ${overdue ? 'text-[var(--color-danger)] font-bold' : ''}`}>
                                {overdue ? <AlertTriangle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                                {deal.nextFollowUp.slice(5)}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ADD / EDIT DEAL MODAL */}
      <DealFormModal
        open={isFormOpen}
        editing={editing}
        presetStage={presetStage}
        currentUserName={currentUserName}
        leads={leads}
        clients={clients}
        services={services}
        onClose={() => setIsFormOpen(false)}
        onSave={handleSaveDeal}
      />

      {/* DEAL DETAILS SIDE DRAWER */}
      <DealDetailsDrawer
        deal={detailDeal}
        onClose={() => setDetailDeal(null)}
        onEdit={openEdit}
        onMoveStage={handleMoveStage}
        onDelete={(d) => setDeleteConfirm(d)}
        onUpdated={loadAll}
      />

      {/* WON DEAL AUTOMATION CONFIRMATION MODAL */}
      {wonConfirmDeal && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setWonConfirmDeal(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--color-primary)]/35 p-6 space-y-4">
              <h3 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2 m-0">
                <CheckCircle2 className="w-5 h-5 text-[var(--color-primary)]" /> Deal Won Automation
              </h3>
              <p className="text-xs text-[var(--text-secondary)] m-0">
                Confirm automated actions to trigger for <strong>{wonConfirmDeal.title}</strong>:
              </p>
              <div className="space-y-2 text-xs text-[var(--text-primary)]">
                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={autoOpts.createClient} onChange={(e) => setAutoOpts({ ...autoOpts, createClient: e.target.checked })} /> Link / Create Client record</label>
                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={autoOpts.createProject} onChange={(e) => setAutoOpts({ ...autoOpts, createProject: e.target.checked })} /> Create active Delivery Project</label>
                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={autoOpts.createTask} onChange={(e) => setAutoOpts({ ...autoOpts, createTask: e.target.checked })} /> Assign Onboarding Kickoff Task</label>
                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={autoOpts.createInvoice} onChange={(e) => setAutoOpts({ ...autoOpts, createInvoice: e.target.checked })} /> Prepare Draft Invoice (Approval required)</label>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setWonConfirmDeal(null)} className="crm-btn-secondary px-4 py-2 text-xs">Cancel</button>
                <button type="button" onClick={handleExecuteWonAutomation} className="crm-btn-primary px-4 py-2 text-xs">Confirm &amp; Trigger Automation</button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* LOST REASON PROMPT MODAL */}
      {lostPromptDeal && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setLostPromptDeal(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-rose-500/40 p-6 space-y-4">
              <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Mark Deal Lost: {lostPromptDeal.title}</h3>
              <input
                required
                value={lostPromptText}
                onChange={(e) => setLostPromptText(e.target.value)}
                placeholder="Enter required Lost Reason..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setLostPromptDeal(null)} className="crm-btn-secondary px-4 py-2 text-xs">Cancel</button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!lostPromptText.trim()) return;
                    await api.put(`/modules/deals/${lostPromptDeal.id}`, {
                      stage: 'Lost',
                      probability: 0,
                      lostReason: lostPromptText.trim(),
                    });
                    setLostPromptDeal(null);
                    showToast('Deal marked as Lost.');
                    await loadAll();
                  }}
                  className="crm-btn-danger px-4 py-2 text-xs"
                >
                  Confirm Lost
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* DELETE CONFIRMATION */}
      {deleteConfirm && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setDeleteConfirm(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-4 text-xs">
              <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Delete Sales Deal?</h3>
              <p className="text-[var(--text-secondary)] m-0">
                Permanently remove <strong>{deleteConfirm.title}</strong> ({deleteConfirm.dealCode})?
              </p>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setDeleteConfirm(null)} className="crm-btn-secondary px-4 py-2">Cancel</button>
                <button type="button" onClick={handleConfirmDelete} className="crm-btn-danger px-4 py-2">Delete Deal</button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
