import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Filter,
  Flame,
  FolderKanban,
  LayoutGrid,
  ListChecks,
  Mail,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { Page } from '../App';
import { useUser } from '../UserContext';
import api from '../utils/api';
import { RolePermissionMatrix, exportToExcelCSV, hasModulePermission } from '../utils/rbac';
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal';
import DatePickerField from '../components/DatePickerField';
import {
  BUDGET_OPTIONS,
  LEAD_PRIORITIES,
  LeadRecord,
  LeadSortOption,
  LeadStageKey,
  LeadStatusTab,
  LeadWorkspaceMode,
  PIPELINE_STAGES,
  PROJECT_TYPE_OPTIONS,
  UPLOAD_BASE_URL,
  formatShortDate,
  getFollowUpBucket,
  getInitials,
  mapLeadFromApi,
  priorityBadgeClasses,
  scoreMeta,
  stageKeyToApiStatus,
  statusBadgeClasses,
} from '../components/leads/leadTypes';
import { LeadFormModal } from '../components/leads/LeadFormModal';
import { LeadConversionModal, LeadProfileDrawer } from '../components/leads/LeadProfileDrawer';
import {
  LeadAnalyticsPanel,
  LeadFollowUpsPanel,
  LeadPipelineBoard,
} from '../components/leads/LeadViewsAndAnalytics';

interface LeadsProps {
  type?: 'leads' | 'notifications' | 'meetings' | 'tasks' | 'projects';
  onNavigate?: (page: Page) => void;
  rbacPermissions?: RolePermissionMatrix | null;
  userRole?: string;
}

interface ToastItem {
  id: number;
  message: string;
  tone: 'success' | 'error' | 'info';
}

const getScoreBucket = (score: number): 'hot' | 'warm' | 'cold' => {
  if (score >= 85) return 'hot';
  if (score >= 60) return 'warm';
  return 'cold';
};

const priorityWeight: Record<string, number> = { High: 3, Medium: 2, Low: 1 };

const resolveAssetUrl = (rawUrl: string): string => {
  if (!rawUrl) return '';
  if (/^(https?:|data:|blob:)/i.test(rawUrl)) return rawUrl;
  return `${UPLOAD_BASE_URL}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;
};

export const Leads: React.FC<LeadsProps> = ({
  type = 'leads',
  onNavigate,
  rbacPermissions,
  userRole,
}) => {
  const { profile } = useUser();
  const effectiveRole = userRole || profile.role || 'Staff';
  const currentUserName = [profile.firstName, profile.lastName].filter(Boolean).join(' ').trim() || 'Workspace User';

  const canCreate = !rbacPermissions || hasModulePermission(rbacPermissions, effectiveRole, 'leads', 'create');
  const canEdit = !rbacPermissions || hasModulePermission(rbacPermissions, effectiveRole, 'leads', 'edit');
  const canDelete = !rbacPermissions || hasModulePermission(rbacPermissions, effectiveRole, 'leads', 'delete');
  const canConvertToClient =
    !rbacPermissions || hasModulePermission(rbacPermissions, effectiveRole, 'clients', 'create');

  // Core data state
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [employeesList, setEmployeesList] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Workspace navigation & filters
  const [workspaceMode, setWorkspaceMode] = useState<LeadWorkspaceMode>('directory');
  const [statusTab, setStatusTab] = useState<LeadStatusTab>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [sortOption, setSortOption] = useState<LeadSortOption>('newest');

  const [priorityFilter, setPriorityFilter] = useState('All');
  const [scoreFilter, setScoreFilter] = useState('All');
  const [stageFilter, setStageFilter] = useState('All');
  const [projectTypeFilter, setProjectTypeFilter] = useState('All');
  const [budgetFilter, setBudgetFilter] = useState('All');
  const [leadDateFilter, setLeadDateFilter] = useState('');
  const [followUpDateFilter, setFollowUpDateFilter] = useState('');
  const [assignedFilter, setAssignedFilter] = useState('All');

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals & Drawers
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<LeadRecord | null>(null);
  const [presetStageStatus, setPresetStageStatus] = useState<string | undefined>(undefined);
  const [savingLead, setSavingLead] = useState(false);

  const [convertTargetLead, setConvertTargetLead] = useState<LeadRecord | null>(null);
  const [convertingLead, setConvertingLead] = useState(false);

  const [deleteTargetLead, setDeleteTargetLead] = useState<LeadRecord | null>(null);
  const [deletingLead, setDeletingLead] = useState(false);

  const [viewDocument, setViewDocument] = useState<{ url: string; name: string } | null>(null);

  // AI Document Analysis state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState('');
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // Notifications
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, tone: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const fetchLeads = useCallback(async (isSilent = false) => {
    try {
      if (!isSilent) setLoading(true);
      const res = await api.get('/crm/leads');
      if (res.data?.success && Array.isArray(res.data.data)) {
        const mapped = res.data.data.map(mapLeadFromApi);
        setLeads(mapped);
      }
    } catch (err) {
      console.error('Failed to fetch leads:', err);
      if (!isSilent) showToast('Failed to load leads from server', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showToast]);

  const fetchEmployees = useCallback(async () => {
    try {
      const res = await api.get('/admin/employees');
      const raw = res.data?.data || res.data || [];
      if (Array.isArray(raw)) {
        const names = raw
          .map((e: any) => e.name || [e.firstName, e.lastName].filter(Boolean).join(' '))
          .filter(Boolean);
        setEmployeesList(Array.from(new Set(names)));
      }
    } catch {
      // Non-blocking fallback when employee directory endpoint is restricted
    }
  }, []);

  useEffect(() => {
    if (type !== 'leads') {
      setLoading(false);
      return;
    }
    fetchLeads();
    fetchEmployees();

    const interval = setInterval(() => fetchLeads(true), 15000);
    const onFocus = () => fetchLeads(true);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') fetchLeads(true);
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [type, fetchLeads, fetchEmployees]);

  // Quick action trigger from global header "+ New" -> Lead
  useEffect(() => {
    if (type !== 'leads') return;
    if (localStorage.getItem('bms_quick_action') === 'leads') {
      localStorage.removeItem('bms_quick_action');
      if (canCreate) {
        setEditingLead(null);
        setPresetStageStatus('New');
        setFormModalOpen(true);
      }
    }
  }, [type, canCreate]);

  const selectedLead = useMemo(
    () => leads.find((l) => l.id === selectedLeadId) || null,
    [leads, selectedLeadId]
  );

  // Employee options combining directory + owners already on leads
  const employeeOptions = useMemo(() => {
    const set = new Set<string>(employeesList);
    if (currentUserName) set.add(currentUserName);
    leads.forEach((l) => {
      if (l.assigned) set.add(l.assigned);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [employeesList, leads, currentUserName]);

  // Dynamic Project Type & Budget options (preserving existing + backend custom values)
  const allProjectTypes = useMemo(() => {
    const set = new Set<string>(PROJECT_TYPE_OPTIONS);
    leads.forEach((l) => {
      if (l.projectType && l.projectType !== 'General Inquiry') set.add(l.projectType);
    });
    return Array.from(set);
  }, [leads]);

  const allBudgetOptions = useMemo(() => {
    const set = new Set<string>(BUDGET_OPTIONS);
    leads.forEach((l) => {
      if (l.value) set.add(l.value);
    });
    return Array.from(set);
  }, [leads]);

  // Real KPI & Tab counts
  const metrics = useMemo(() => {
    const total = leads.length;
    const newCount = leads.filter((l) => l.stageKey === 'New' && l.status !== 'Follow Up').length;
    const followUpsDue = leads.filter(
      (l) =>
        l.status === 'Follow Up' ||
        (Boolean(l.followUpDate) && getFollowUpBucket(l) !== 'completed')
    ).length;
    const highPriority = leads.filter((l) => l.priority === 'High' && l.stageKey !== 'Lost').length;
    const qualified = leads.filter((l) => l.stageKey === 'Qualified').length;
    const contacted = leads.filter((l) => l.stageKey === 'Contacted').length;
    const proposal = leads.filter((l) => l.stageKey === 'Proposal').length;
    const negotiation = leads.filter((l) => l.stageKey === 'Negotiation').length;
    const converted = leads.filter((l) => l.stageKey === 'Converted').length;
    const lost = leads.filter((l) => l.stageKey === 'Lost').length;
    const conversionRate = total > 0 ? Math.round((converted / total) * 100) : 0;

    return {
      total,
      newCount,
      followUpsDue,
      highPriority,
      qualified,
      contacted,
      proposal,
      negotiation,
      converted,
      lost,
      conversionRate,
    };
  }, [leads]);

  // Filtering & Sorting
  const filteredLeads = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();

    const list = leads.filter((lead) => {
      // Status tab filter (active in directory or anywhere if applied)
      if (statusTab === 'new' && !(lead.stageKey === 'New' && lead.status !== 'Follow Up')) return false;
      if (
        statusTab === 'followups' &&
        !(
          lead.status === 'Follow Up' ||
          (Boolean(lead.followUpDate) && getFollowUpBucket(lead) !== 'completed')
        )
      ) {
        return false;
      }
      if (statusTab === 'contacted' && lead.stageKey !== 'Contacted') return false;
      if (statusTab === 'qualified' && lead.stageKey !== 'Qualified') return false;
      if (statusTab === 'proposal' && lead.stageKey !== 'Proposal') return false;
      if (statusTab === 'negotiation' && lead.stageKey !== 'Negotiation') return false;
      if (statusTab === 'converted' && lead.stageKey !== 'Converted') return false;
      if (statusTab === 'lost' && lead.stageKey !== 'Lost') return false;

      if (priorityFilter !== 'All' && lead.priority !== priorityFilter) return false;
      if (scoreFilter !== 'All' && getScoreBucket(lead.score) !== scoreFilter) return false;
      if (stageFilter !== 'All' && lead.stageKey !== stageFilter) return false;
      if (projectTypeFilter !== 'All' && lead.projectType !== projectTypeFilter) return false;
      if (budgetFilter !== 'All' && lead.value !== budgetFilter) return false;
      if (leadDateFilter && !String(lead.createdAtIso || lead.date || '').includes(leadDateFilter)) {
        return false;
      }
      if (followUpDateFilter && lead.followUpDate !== followUpDateFilter) return false;
      if (assignedFilter !== 'All' && lead.assigned !== assignedFilter) return false;

      if (q) {
        const haystack = [
          lead.leadCode,
          lead.name,
          lead.company,
          lead.email,
          lead.phone,
          lead.projectType,
          lead.message,
          lead.notes,
          lead.value,
          lead.assigned,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortOption === 'newest') {
        return new Date(b.createdAtIso || b.date || 0).getTime() - new Date(a.createdAtIso || a.date || 0).getTime();
      }
      if (sortOption === 'oldest') {
        return new Date(a.createdAtIso || a.date || 0).getTime() - new Date(b.createdAtIso || b.date || 0).getTime();
      }
      if (sortOption === 'score_desc') {
        return (b.score || 0) - (a.score || 0);
      }
      if (sortOption === 'priority_desc') {
        return (priorityWeight[b.priority] || 0) - (priorityWeight[a.priority] || 0);
      }
      if (sortOption === 'followup_asc') {
        const aTime = a.followUpDate ? new Date(a.followUpDate).getTime() : Number.MAX_SAFE_INTEGER;
        const bTime = b.followUpDate ? new Date(b.followUpDate).getTime() : Number.MAX_SAFE_INTEGER;
        return aTime - bTime;
      }
      return 0;
    });

    return sorted;
  }, [
    leads,
    searchTerm,
    statusTab,
    priorityFilter,
    scoreFilter,
    stageFilter,
    projectTypeFilter,
    budgetFilter,
    leadDateFilter,
    followUpDateFilter,
    assignedFilter,
    sortOption,
  ]);

  // Reset pagination when filters change
  useEffect(() => {
    setPage(1);
  }, [
    searchTerm,
    statusTab,
    priorityFilter,
    scoreFilter,
    stageFilter,
    projectTypeFilter,
    budgetFilter,
    leadDateFilter,
    followUpDateFilter,
    assignedFilter,
    pageSize,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedLeads = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredLeads.slice(start, start + pageSize);
  }, [filteredLeads, safePage, pageSize]);

  const activeFilterChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; clear: () => void }> = [];
    if (statusTab !== 'all') {
      chips.push({ key: 'tab', label: `Tab: ${statusTab}`, clear: () => setStatusTab('all') });
    }
    if (priorityFilter !== 'All') {
      chips.push({ key: 'priority', label: `Priority: ${priorityFilter}`, clear: () => setPriorityFilter('All') });
    }
    if (scoreFilter !== 'All') {
      chips.push({ key: 'score', label: `Score: ${scoreFilter.toUpperCase()}`, clear: () => setScoreFilter('All') });
    }
    if (stageFilter !== 'All') {
      chips.push({ key: 'stage', label: `Stage: ${stageFilter}`, clear: () => setStageFilter('All') });
    }
    if (projectTypeFilter !== 'All') {
      chips.push({ key: 'projectType', label: `Project: ${projectTypeFilter}`, clear: () => setProjectTypeFilter('All') });
    }
    if (budgetFilter !== 'All') {
      chips.push({ key: 'budget', label: `Budget: ${budgetFilter}`, clear: () => setBudgetFilter('All') });
    }
    if (leadDateFilter) {
      chips.push({ key: 'leadDate', label: `Lead Date: ${leadDateFilter}`, clear: () => setLeadDateFilter('') });
    }
    if (followUpDateFilter) {
      chips.push({ key: 'fuDate', label: `Follow-Up: ${followUpDateFilter}`, clear: () => setFollowUpDateFilter('') });
    }
    if (assignedFilter !== 'All') {
      chips.push({ key: 'assigned', label: `Owner: ${assignedFilter}`, clear: () => setAssignedFilter('All') });
    }
    return chips;
  }, [
    statusTab,
    priorityFilter,
    scoreFilter,
    stageFilter,
    projectTypeFilter,
    budgetFilter,
    leadDateFilter,
    followUpDateFilter,
    assignedFilter,
  ]);

  const clearAllFilters = () => {
    setSearchTerm('');
    setStatusTab('all');
    setPriorityFilter('All');
    setScoreFilter('All');
    setStageFilter('All');
    setProjectTypeFilter('All');
    setBudgetFilter('All');
    setLeadDateFilter('');
    setFollowUpDateFilter('');
    setAssignedFilter('All');
  };

  // CRUD Handlers
  const handleSaveLead = async (
    payload: {
      name: string;
      company: string;
      email: string;
      phone: string;
      alternatePhone: string;
      projectType: string;
      industry: string;
      message: string;
      requirements: string;
      value: string;
      minBudget: string;
      maxBudget: string;
      currency: string;
      source: string;
      status: string;
      priority: 'High' | 'Medium' | 'Low';
      score?: string;
      assigned: string;
      followUpDate: string;
      followUpTime: string;
      followUpReminder: string;
      followUpNotes: string;
      notes: string;
      document: File | null;
    },
    editingId: string | null,
    addAnother: boolean
  ): Promise<boolean> => {
    setSavingLead(true);
    try {
      const parsedScore =
        payload.score !== undefined && payload.score !== '' && !Number.isNaN(Number(payload.score))
          ? Math.min(100, Math.max(0, Number(payload.score)))
          : undefined;

      const activityEntry = {
        id: `hist-${Date.now()}`,
        action: editingId ? 'Lead Updated' : 'Lead Created',
        details: editingId
          ? `Updated lead details (${payload.status} • ${payload.priority})`
          : `Lead created for ${payload.projectType || 'Project Inquiry'}`,
        actor: currentUserName,
        timestamp: new Date().toISOString(),
      };

      const existingLead = editingId ? leads.find((l) => l.id === editingId) : null;
      const mergedHistory = [activityEntry, ...(existingLead?.history || [])];

      const followUpEntries = [...(existingLead?.followUpHistory || [])];
      if (payload.followUpDate && payload.followUpDate !== existingLead?.followUpDate) {
        followUpEntries.unshift({
          id: `fu-${Date.now()}`,
          date: payload.followUpDate,
          time: payload.followUpTime || '11:00',
          notes: payload.followUpNotes || 'Scheduled follow-up call',
          status: 'Scheduled',
          actor: currentUserName,
        });
      }

      if (editingId) {
        const updateBody: Record<string, any> = {
          name: payload.name,
          company: payload.company,
          email: payload.email,
          phone: payload.phone,
          alternatePhone: payload.alternatePhone,
          projectType: payload.projectType,
          type: payload.projectType,
          industry: payload.industry,
          message: payload.message,
          requirements: payload.requirements,
          value: payload.value,
          budget: payload.value,
          minBudget: payload.minBudget,
          maxBudget: payload.maxBudget,
          currency: payload.currency,
          source: payload.source,
          status: payload.status,
          priority: payload.priority,
          score: parsedScore,
          assigned: payload.assigned,
          followUpDate: payload.followUpDate,
          followUpTime: payload.followUpTime,
          followUpReminder: payload.followUpReminder,
          followUpNotes: payload.followUpNotes,
          followUpStatus: payload.followUpDate ? 'Scheduled' : existingLead?.followUpStatus || 'None',
          notes: payload.notes,
          history: mergedHistory,
          followUpHistory: followUpEntries,
        };

        const res = await api.put(`/crm/leads/${editingId}`, updateBody);
        let latestData = res.data?.data;

        if (payload.document) {
          const uploadData = new FormData();
          uploadData.append('document', payload.document);
          const upRes = await api.post(`/crm/leads/${editingId}/upload`, uploadData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
          if (upRes.data?.data) latestData = upRes.data.data;
        }

        const mapped = mapLeadFromApi(latestData);
        setLeads((prev) => prev.map((l) => (l.id === editingId ? mapped : l)));
        showToast(`Lead "${mapped.name}" updated`);
        if (!addAnother) {
          setFormModalOpen(false);
          setEditingLead(null);
        }
        return true;
      } else {
        const formData = new FormData();
        formData.append('name', payload.name);
        if (payload.company) formData.append('company', payload.company);
        if (payload.email) formData.append('email', payload.email);
        if (payload.phone) formData.append('phone', payload.phone);
        if (payload.alternatePhone) formData.append('alternatePhone', payload.alternatePhone);
        formData.append('projectType', payload.projectType);
        formData.append('type', payload.projectType);
        if (payload.industry) formData.append('industry', payload.industry);
        if (payload.message) formData.append('message', payload.message);
        if (payload.requirements) formData.append('requirements', payload.requirements);
        if (payload.value) {
          formData.append('value', payload.value);
          formData.append('budget', payload.value);
        }
        if (payload.minBudget) formData.append('minBudget', payload.minBudget);
        if (payload.maxBudget) formData.append('maxBudget', payload.maxBudget);
        if (payload.currency) formData.append('currency', payload.currency);
        formData.append('source', payload.source);
        formData.append('status', payload.status);
        formData.append('priority', payload.priority);
        if (parsedScore !== undefined) formData.append('score', String(parsedScore));
        formData.append('assigned', payload.assigned);
        if (payload.followUpDate) formData.append('followUpDate', payload.followUpDate);
        if (payload.followUpTime) formData.append('followUpTime', payload.followUpTime);
        if (payload.followUpReminder) formData.append('followUpReminder', payload.followUpReminder);
        if (payload.followUpNotes) formData.append('followUpNotes', payload.followUpNotes);
        if (payload.notes) formData.append('notes', payload.notes);
        if (payload.document) formData.append('document', payload.document);

        const res = await api.post('/crm/leads', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        if (res.data?.success && res.data.data) {
          const mapped = mapLeadFromApi(res.data.data);
          // Persist rich metadata (followUpHistory / history) if created
          if (mergedHistory.length > 0 || followUpEntries.length > 0) {
            try {
              const patchRes = await api.put(`/crm/leads/${mapped.id}`, {
                history: mergedHistory,
                followUpHistory: followUpEntries,
                followUpStatus: payload.followUpDate ? 'Scheduled' : 'None',
              });
              if (patchRes.data?.data) {
                const fullMapped = mapLeadFromApi(patchRes.data.data);
                setLeads((prev) => [fullMapped, ...prev]);
              } else {
                setLeads((prev) => [mapped, ...prev]);
              }
            } catch {
              setLeads((prev) => [mapped, ...prev]);
            }
          } else {
            setLeads((prev) => [mapped, ...prev]);
          }
          showToast(`Lead "${mapped.name}" added`);
          if (!addAnother) {
            setFormModalOpen(false);
            setEditingLead(null);
          }
          return true;
        }
        return false;
      }
    } catch (err: any) {
      console.error('Save lead failed:', err);
      const errMsg = err?.response?.data?.message || err?.message || 'Failed to save lead';
      showToast(errMsg, 'error');
      return false;
    } finally {
      setSavingLead(false);
    }
  };

  const handleQuickUpdate = async (
    lead: LeadRecord,
    updates: Record<string, any>,
    toastMsg?: string
  ) => {
    try {
      const { _activityAction, _activityDetails, ...cleanUpdates } = updates;
      const newHistory = [
        ...(cleanUpdates.history || lead.history || []),
      ];
      if (_activityAction) {
        newHistory.unshift({
          id: `hist-${Date.now()}`,
          action: String(_activityAction),
          details: String(_activityDetails || ''),
          actor: currentUserName,
          timestamp: new Date().toISOString(),
        });
      }

      const body = { ...cleanUpdates, history: newHistory };
      const res = await api.put(`/crm/leads/${lead.id}`, body);
      if (res.data?.data) {
        const mapped = mapLeadFromApi(res.data.data);
        setLeads((prev) => prev.map((l) => (l.id === lead.id ? mapped : l)));
      }
      if (toastMsg) showToast(toastMsg);
    } catch (err: any) {
      console.error('Quick update failed:', err);
      showToast(err?.response?.data?.message || 'Failed to update lead', 'error');
    }
  };

  const handleUploadDocument = async (leadId: string, file: File) => {
    try {
      const formData = new FormData();
      formData.append('document', file);
      const res = await api.post(`/crm/leads/${leadId}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.success && res.data.data) {
        const mapped = mapLeadFromApi(res.data.data);
        setLeads((prev) => prev.map((l) => (l.id === leadId ? mapped : l)));
        showToast('Document uploaded successfully');
      }
    } catch (err: any) {
      console.error('Document upload failed:', err);
      showToast(err?.response?.data?.message || 'Failed to upload document', 'error');
    }
  };

  const handleRunAnalysis = async (leadId: string) => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    setAnalysisStep('Extracting document & brief insights...');
    try {
      const res = await api.post(`/crm/leads/${leadId}/analyze`);
      if (res.data?.success && res.data.data) {
        const mapped = mapLeadFromApi(res.data.data);
        setLeads((prev) => prev.map((l) => (l.id === leadId ? mapped : l)));
        showToast('AI brief analysis complete');
      } else {
        setAnalysisError('Analysis completed with no structured output.');
      }
    } catch (err: any) {
      console.error('AI analysis failed:', err);
      const msg = err?.response?.data?.message || 'AI analysis failed';
      setAnalysisError(msg);
      showToast(msg, 'error');
    } finally {
      setIsAnalyzing(false);
      setAnalysisStep('');
    }
  };

  const handleDeleteLead = async () => {
    if (!deleteTargetLead) return;
    setDeletingLead(true);
    try {
      await api.delete(`/crm/leads/${deleteTargetLead.id}`);
      setLeads((prev) => prev.filter((l) => l.id !== deleteTargetLead.id));
      if (selectedLeadId === deleteTargetLead.id) setSelectedLeadId(null);
      showToast(`Lead "${deleteTargetLead.name}" deleted`);
      setDeleteTargetLead(null);
    } catch (err: any) {
      console.error('Delete lead failed:', err);
      showToast(err?.response?.data?.message || 'Failed to delete lead', 'error');
    } finally {
      setDeletingLead(false);
    }
  };

  const handleCompleteFollowUp = async (lead: LeadRecord) => {
    const nextHistory = (lead.followUpHistory || []).map((fu, idx) =>
      idx === 0 ? { ...fu, status: 'Completed' as const } : fu
    );
    await handleQuickUpdate(
      lead,
      {
        followUpStatus: 'Completed',
        followUpHistory: nextHistory,
        _activityAction: 'Follow-Up Completed',
        _activityDetails: `Marked scheduled follow-up (${lead.followUpDate || 'Today'}) as completed`,
      },
      `Follow-up for "${lead.name}" marked completed`
    );
  };

  const handleMoveStage = async (lead: LeadRecord, nextStage: LeadStageKey) => {
    const nextApiStatus = stageKeyToApiStatus(nextStage);
    await handleQuickUpdate(
      lead,
      {
        status: nextApiStatus,
        stageKey: nextStage,
        _activityAction: 'Pipeline Stage Changed',
        _activityDetails: `Moved from ${lead.stageKey} to ${nextStage}`,
      },
      `${lead.name} moved to ${nextStage}`
    );
  };

  const handleConfirmConversion = async (
    lead: LeadRecord,
    clientDraft: {
      clientType: 'Company' | 'Individual';
      name: string;
      companyName: string;
      contactPerson: string;
      email: string;
      phone: string;
      notes: string;
    }
  ) => {
    if (!canConvertToClient) {
      showToast('You do not have permission to create client records.', 'error');
      return;
    }
    setConvertingLead(true);
    try {
      // Duplicate prevention check against existing clients
      let matchedClient: any = null;
      try {
        const existingRes = await api.get('/modules/clients');
        const clientList = existingRes.data?.data || existingRes.data || [];
        if (Array.isArray(clientList)) {
          const emailLower = (clientDraft.email || '').trim().toLowerCase();
          const nameLower = (clientDraft.name || '').trim().toLowerCase();
          matchedClient = clientList.find(
            (c: any) =>
              (emailLower && String(c.email || '').trim().toLowerCase() === emailLower) ||
              (nameLower && String(c.name || c.companyName || '').trim().toLowerCase() === nameLower)
          );
        }
      } catch {
        // Proceed with creation if read endpoint is unavailable
      }

      let clientId = matchedClient?.id || matchedClient?._id;
      if (!matchedClient) {
        const createdRes = await api.post('/modules/clients', {
          name: clientDraft.name.trim(),
          companyName: clientDraft.companyName.trim() || clientDraft.name.trim(),
          contactPerson: clientDraft.contactPerson.trim() || lead.name,
          clientType: clientDraft.clientType,
          email: clientDraft.email.trim(),
          phone: clientDraft.phone.trim(),
          status: 'Active',
          industry: lead.industry || lead.projectType || 'Technology',
          notes: clientDraft.notes.trim(),
          sourceLeadId: lead.id,
        });
        const created = createdRes.data?.data || createdRes.data;
        clientId = created?.id || created?._id || `cli-${Date.now()}`;
      }

      await handleQuickUpdate(
        lead,
        {
          status: 'WON',
          stageKey: 'Converted',
          convertedClientId: clientId,
          convertedAt: new Date().toISOString(),
          _activityAction: 'Converted to Client',
          _activityDetails: matchedClient
            ? `Linked to existing client "${matchedClient.name || clientDraft.name}"`
            : `Created new client "${clientDraft.name}"`,
        },
        matchedClient
          ? `Linked "${lead.name}" to existing client & marked Converted`
          : `"${lead.name}" converted to Client successfully!`
      );

      setConvertTargetLead(null);
    } catch (err: any) {
      console.error('Lead conversion failed:', err);
      showToast(err?.response?.data?.message || 'Failed to convert lead to client', 'error');
    } finally {
      setConvertingLead(false);
    }
  };

  const handleExportCSV = () => {
    const headers = [
      'Lead Code',
      'Name',
      'Company',
      'Email',
      'Phone',
      'Project Type',
      'Budget',
      'Stage',
      'Status',
      'Priority',
      'Score',
      'Source',
      'Assigned To',
      'Follow-Up Date',
      'Created Date',
    ];
    const rows = filteredLeads.map((l) => [
      l.leadCode,
      l.name,
      l.company,
      l.email,
      l.phone,
      l.projectType,
      l.value,
      l.stageKey,
      l.status,
      l.priority,
      l.score,
      l.source,
      l.assigned,
      l.followUpDate || '',
      l.date,
    ]);
    exportToExcelCSV(`SR_WEBWORKS_Leads_${new Date().toISOString().split('T')[0]}`, headers, rows);
    showToast(`Exported ${rows.length} lead(s) to CSV`);
  };

  const openAddModal = (presetStage?: string) => {
    if (!canCreate) {
      showToast('Permission denied: cannot create leads', 'error');
      return;
    }
    setEditingLead(null);
    setPresetStageStatus(presetStage || 'New');
    setFormModalOpen(true);
  };

  const openEditModal = (lead: LeadRecord) => {
    if (!canEdit) {
      showToast('Permission denied: cannot edit leads', 'error');
      return;
    }
    setEditingLead(lead);
    setPresetStageStatus(undefined);
    setFormModalOpen(true);
  };

  // Backwards-compatible non-leads views if mounted via legacy type prop
  if (type !== 'leads') {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
              {type === 'notifications' && <Bell className="w-5 h-5" />}
              {type === 'meetings' && <Calendar className="w-5 h-5" />}
              {type === 'tasks' && <ListChecks className="w-5 h-5" />}
              {type === 'projects' && <FolderKanban className="w-5 h-5" />}
            </div>
            <div>
              <h1 className="text-xl font-bold text-[var(--text-primary)] capitalize">{type}</h1>
              <p className="text-xs text-[var(--text-secondary)]">
                Navigate to the dedicated workspace module or return to Leads Management.
              </p>
            </div>
          </div>
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('leads')}
              className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold cursor-pointer"
            >
              Open Leads Workspace
            </button>
          )}
        </div>
      </div>
    );
  }

  const kpiCards: Array<{
    id: string;
    label: string;
    value: number;
    subtext: string;
    icon: React.ReactNode;
    active: boolean;
    onClick: () => void;
  }> = [
    {
      id: 'total',
      label: 'Total Leads',
      value: metrics.total,
      subtext: `${metrics.conversionRate}% conversion`,
      icon: <Users className="w-4 h-4 text-[var(--color-primary)]" />,
      active: statusTab === 'all' && priorityFilter === 'All' && stageFilter === 'All',
      onClick: () => {
        setWorkspaceMode('directory');
        clearAllFilters();
      },
    },
    {
      id: 'new',
      label: 'New Leads',
      value: metrics.newCount,
      subtext: 'Incoming queue',
      icon: <Sparkles className="w-4 h-4 text-[var(--color-primary)]" />,
      active: statusTab === 'new',
      onClick: () => {
        setWorkspaceMode('directory');
        setPriorityFilter('All');
        setStageFilter('All');
        setStatusTab('new');
      },
    },
    {
      id: 'followups',
      label: 'Follow-Ups Due',
      value: metrics.followUpsDue,
      subtext: 'Needs outreach',
      icon: <Clock className="w-4 h-4 text-amber-400" />,
      active: statusTab === 'followups' || workspaceMode === 'followups',
      onClick: () => {
        setWorkspaceMode('directory');
        setPriorityFilter('All');
        setStageFilter('All');
        setStatusTab('followups');
      },
    },
    {
      id: 'high',
      label: 'High Priority',
      value: metrics.highPriority,
      subtext: 'Urgent prospects',
      icon: <Flame className="w-4 h-4 text-rose-400" />,
      active: priorityFilter === 'High',
      onClick: () => {
        setWorkspaceMode('directory');
        setStatusTab('all');
        setStageFilter('All');
        setPriorityFilter((prev) => (prev === 'High' ? 'All' : 'High'));
      },
    },
    {
      id: 'qualified',
      label: 'Qualified Leads',
      value: metrics.qualified,
      subtext: 'Verified scope',
      icon: <Target className="w-4 h-4 text-sky-400" />,
      active: statusTab === 'qualified',
      onClick: () => {
        setWorkspaceMode('directory');
        setPriorityFilter('All');
        setStageFilter('All');
        setStatusTab('qualified');
      },
    },
    {
      id: 'converted',
      label: 'Converted Clients',
      value: metrics.converted,
      subtext: 'Won & onboarded',
      icon: <UserCheck className="w-4 h-4 text-emerald-400" />,
      active: statusTab === 'converted',
      onClick: () => {
        setWorkspaceMode('directory');
        setPriorityFilter('All');
        setStageFilter('All');
        setStatusTab('converted');
      },
    },
  ];

  const statusTabs: Array<{ id: LeadStatusTab; label: string; count: number }> = [
    { id: 'all', label: 'All Leads', count: metrics.total },
    { id: 'new', label: 'New', count: metrics.newCount },
    { id: 'followups', label: 'Follow-Ups', count: metrics.followUpsDue },
    { id: 'contacted', label: 'Contacted', count: metrics.contacted },
    { id: 'qualified', label: 'Qualified', count: metrics.qualified },
    { id: 'proposal', label: 'Proposal', count: metrics.proposal },
    { id: 'negotiation', label: 'Negotiation', count: metrics.negotiation },
    { id: 'converted', label: 'Converted', count: metrics.converted },
    { id: 'lost', label: 'Lost', count: metrics.lost },
  ];

  return (
    <div className="space-y-4">
      {/* Compact Enterprise Workspace Header */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 flex items-center justify-center shrink-0">
            <Target className="w-5 h-5 text-[var(--color-primary)]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold text-[var(--text-primary)] tracking-tight">
                Leads Management
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/25">
                {metrics.total} Total
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Capture inquiries, qualify prospects with AI document intelligence, manage follow-ups, and convert cleanly to clients.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={filteredLeads.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--hover-bg)] disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => {
              setRefreshing(true);
              fetchLeads(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[var(--color-primary)]' : ''}`} />
            Refresh
          </button>

          {canCreate && (
            <button
              type="button"
              onClick={() => openAddModal('New')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-bold shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add New Lead
            </button>
          )}
        </div>
      </div>

      {/* 6 Clickable Enterprise KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {kpiCards.map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={card.onClick}
            className={`text-left rounded-2xl p-3.5 border transition-all cursor-pointer ${
              card.active
                ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] shadow-sm'
                : 'bg-[var(--bg-card)] border-[var(--border-color)] hover:border-[var(--color-primary)]/50'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[var(--text-secondary)] truncate">
                {card.label}
              </span>
              <div className="w-7 h-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-center shrink-0">
                {card.icon}
              </div>
            </div>
            <div className="text-2xl font-bold text-[var(--text-primary)] mt-1.5 tabular-nums">
              {card.value}
            </div>
            <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5 truncate">
              {card.subtext}
            </div>
          </button>
        ))}
      </div>

      {/* Workspace Mode Bar + Status Segmented Tabs */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        {/* View Mode Switcher */}
        <div className="flex items-center gap-1 bg-[var(--bg-elevated)] border border-[var(--border-color)] rounded-xl p-1 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => setWorkspaceMode('directory')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              workspaceMode === 'directory'
                ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Directory
          </button>
          <button
            type="button"
            onClick={() => setWorkspaceMode('followups')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              workspaceMode === 'followups'
                ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Follow-Ups ({metrics.followUpsDue})
          </button>
          <button
            type="button"
            onClick={() => setWorkspaceMode('pipeline')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              workspaceMode === 'pipeline'
                ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Pipeline Board
          </button>
          <button
            type="button"
            onClick={() => setWorkspaceMode('analytics')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              workspaceMode === 'analytics'
                ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            Analytics
          </button>
        </div>

        {/* Segmented Pipeline Status Pills */}
        {workspaceMode === 'directory' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {statusTabs.map((tab) => {
              const active = statusTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary)]'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                      active
                        ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]'
                        : 'bg-[var(--bg-card)] text-[var(--text-tertiary)]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Search, Sort & Expandable Enterprise Filter Bar */}
      {workspaceMode !== 'analytics' && (
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3.5 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Enter name, company, email, phone, project type, or lead ID to search..."
                className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--color-primary)]"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
                  title="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowFilters((p) => !p)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  showFilters || activeFilterChips.length > 0
                    ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary)]'
                    : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-primary)] hover:bg-[var(--hover-bg)]'
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                Filters
                {activeFilterChips.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-[var(--color-primary)] text-[var(--text-on-primary)] text-[10px] font-bold">
                    {activeFilterChips.length}
                  </span>
                )}
              </button>

              <select
                value={sortOption}
                onChange={(e) => setSortOption(e.target.value as LeadSortOption)}
                aria-label="Sort leads"
                className="px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)] cursor-pointer"
              >
                <option value="newest">Sort: Newest First</option>
                <option value="oldest">Sort: Oldest First</option>
                <option value="score_desc">Sort: Highest Lead Score</option>
                <option value="priority_desc">Sort: Highest Priority</option>
                <option value="followup_asc">Sort: Earliest Follow-Up</option>
              </select>
            </div>
          </div>

          {/* Expandable Multi-Facet Filter Grid */}
          {showFilters && (
            <div className="pt-3 border-t border-[var(--border-color)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1">
                  Priority
                </label>
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                >
                  <option value="All">Select Priority (All)</option>
                  {LEAD_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1">
                  Score Category
                </label>
                <select
                  value={scoreFilter}
                  onChange={(e) => setScoreFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                >
                  <option value="All">Select Score Range (All)</option>
                  <option value="hot">Hot (85 – 100)</option>
                  <option value="warm">Warm (60 – 84)</option>
                  <option value="cold">Cold (&lt; 60)</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1">
                  Pipeline Stage
                </label>
                <select
                  value={stageFilter}
                  onChange={(e) => setStageFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                >
                  <option value="All">Select Stage (All)</option>
                  {PIPELINE_STAGES.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.key}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1">
                  Project Type
                </label>
                <select
                  value={projectTypeFilter}
                  onChange={(e) => setProjectTypeFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                >
                  <option value="All">Select Project Type (All)</option>
                  {allProjectTypes.map((pt) => (
                    <option key={pt} value={pt}>
                      {pt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1">
                  Budget Range
                </label>
                <select
                  value={budgetFilter}
                  onChange={(e) => setBudgetFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                >
                  <option value="All">Select Budget Range (All)</option>
                  {allBudgetOptions.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1">
                  Assigned Employee
                </label>
                <select
                  value={assignedFilter}
                  onChange={(e) => setAssignedFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                >
                  <option value="All">Select Employee (All)</option>
                  {employeeOptions.map((emp) => (
                    <option key={emp} value={emp}>
                      {emp}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1">
                  Lead Created Date
                </label>
                <DatePickerField
                  value={leadDateFilter}
                  onChange={setLeadDateFilter}
                  placeholder="Enter lead date"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1">
                  Follow-Up Date
                </label>
                <DatePickerField
                  value={followUpDateFilter}
                  onChange={setFollowUpDateFilter}
                  placeholder="Enter follow-up date"
                />
              </div>
            </div>
          )}

          {/* Active Filter Chips */}
          {activeFilterChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
              <span className="text-[var(--text-tertiary)] font-semibold">Active filters:</span>
              {activeFilterChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.clear}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/30 font-semibold cursor-pointer"
                >
                  {chip.label}
                  <X className="w-3 h-3" />
                </button>
              ))}
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-semibold underline ml-1 cursor-pointer"
              >
                Clear All
              </button>
            </div>
          )}
        </div>
      )}

      {/* Workspace Content Views */}
      {loading ? (
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-12 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-[var(--text-secondary)]">Loading leads workspace...</p>
        </div>
      ) : workspaceMode === 'followups' ? (
        <LeadFollowUpsPanel
          leads={filteredLeads}
          onSelectLead={(l) => setSelectedLeadId(l.id)}
          onCompleteFollowUp={handleCompleteFollowUp}
          onReschedule={(l) => openEditModal(l)}
        />
      ) : workspaceMode === 'pipeline' ? (
        <LeadPipelineBoard
          leads={filteredLeads}
          onSelectLead={(l) => setSelectedLeadId(l.id)}
          onAddLeadInStage={(stageApi) => openAddModal(stageApi)}
          onMoveStage={handleMoveStage}
        />
      ) : workspaceMode === 'analytics' ? (
        <LeadAnalyticsPanel leads={leads} />
      ) : (
        /* Directory View: Desktop Table + Responsive Cards */
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] overflow-hidden">
          {filteredLeads.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-center mx-auto text-[var(--text-tertiary)]">
                <Target className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)]">No matching leads found</h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  Try clearing active filters or add a new enterprise lead inquiry.
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 pt-1">
                {activeFilterChips.length > 0 && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                  >
                    Clear All Filters
                  </button>
                )}
                {canCreate && (
                  <button
                    type="button"
                    onClick={() => openAddModal('New')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add New Lead
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Desktop Enterprise Directory Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[var(--bg-elevated)] border-b border-[var(--border-color)] text-[10px] font-bold uppercase tracking-wider text-[var(--text-tertiary)]">
                      <th className="py-3.5 px-4">Lead / Company</th>
                      <th className="py-3.5 px-3">Contact Info</th>
                      <th className="py-3.5 px-3">Project & Budget</th>
                      <th className="py-3.5 px-3">Brief / Doc</th>
                      <th className="py-3.5 px-3">Score</th>
                      <th className="py-3.5 px-3">Priority</th>
                      <th className="py-3.5 px-3">Stage & Follow-Up</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-color)] text-xs">
                    {paginatedLeads.map((lead) => {
                      const sm = scoreMeta(lead.score);
                      const fuBucket = getFollowUpBucket(lead);
                      return (
                        <tr
                          key={lead.id}
                          onClick={() => setSelectedLeadId(lead.id)}
                          className="hover:bg-[var(--hover-bg)] transition-colors cursor-pointer group"
                        >
                          {/* Lead / Company */}
                          <td className="py-3.5 px-4 align-top">
                            <div className="flex items-start gap-2.5 min-w-[200px]">
                              <div className="w-9 h-9 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 flex items-center justify-center text-xs font-bold text-[var(--color-primary)] shrink-0">
                                {getInitials(lead.name)}
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-[var(--text-primary)] group-hover:text-[var(--color-primary)] truncate max-w-[190px]">
                                  {lead.name}
                                </div>
                                <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] mt-0.5 truncate max-w-[190px]">
                                  <span className="font-mono text-[10px] text-[var(--text-tertiary)]">
                                    {lead.leadCode}
                                  </span>
                                  {lead.company && (
                                    <>
                                      <span>•</span>
                                      <span className="truncate flex items-center gap-1">
                                        <Building2 className="w-3 h-3 shrink-0" />
                                        {lead.company}
                                      </span>
                                    </>
                                  )}
                                </div>
                                <div className="text-[10px] text-[var(--text-tertiary)] mt-0.5">
                                  Added {lead.date} • {lead.assigned || 'Unassigned'}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Contact Info */}
                          <td
                            className="py-3.5 px-3 align-top"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="space-y-1 min-w-[175px]">
                              {lead.email ? (
                                <a
                                  href={`mailto:${lead.email}`}
                                  className="flex items-center gap-1.5 text-[var(--text-primary)] hover:text-[var(--color-primary)] truncate max-w-[190px]"
                                  title={lead.email}
                                >
                                  <Mail className="w-3 h-3 text-[var(--color-primary)] shrink-0" />
                                  <span className="truncate">{lead.email}</span>
                                </a>
                              ) : (
                                <span className="text-[var(--text-tertiary)]">—</span>
                              )}
                              {lead.phone && (
                                <a
                                  href={`tel:${lead.phone}`}
                                  className="flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--color-primary)]"
                                >
                                  <Phone className="w-3 h-3 shrink-0" />
                                  <span>{lead.phone}</span>
                                </a>
                              )}
                            </div>
                          </td>

                          {/* Project & Budget */}
                          <td className="py-3.5 px-3 align-top">
                            <div className="space-y-1 min-w-[165px] max-w-[205px]">
                              <div className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5 truncate">
                                <Briefcase className="w-3 h-3 text-[var(--color-primary)] shrink-0" />
                                <span className="truncate">{lead.projectType || 'General Inquiry'}</span>
                              </div>
                              <div className="inline-flex items-center px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[11px] font-semibold text-[var(--text-secondary)]">
                                {lead.value || 'TBD'}
                              </div>
                            </div>
                          </td>

                          {/* Brief / Document */}
                          <td
                            className="py-3.5 px-3 align-top"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="space-y-1.5 max-w-[170px]">
                              {lead.documentAvailable && lead.documentUrl ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setViewDocument({
                                      url: resolveAssetUrl(lead.documentUrl || ''),
                                      name: lead.documentName || 'Lead Document',
                                    })
                                  }
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-[11px] font-semibold text-[var(--color-primary)] hover:opacity-90 max-w-[165px] cursor-pointer"
                                  title={lead.documentName || 'Preview Document'}
                                >
                                  <FileText className="w-3 h-3 shrink-0" />
                                  <span className="truncate">{lead.documentName || 'Document'}</span>
                                </button>
                              ) : (
                                <span className="text-[11px] text-[var(--text-tertiary)]">No file</span>
                              )}
                              {lead.message && (
                                <p className="text-[11px] text-[var(--text-secondary)] line-clamp-1" title={lead.message}>
                                  {lead.message}
                                </p>
                              )}
                            </div>
                          </td>

                          {/* Score */}
                          <td className="py-3.5 px-3 align-top">
                            <div className="w-24 space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-[var(--text-primary)] tabular-nums">
                                  {lead.score}
                                </span>
                                <span className={`font-bold text-[10px] ${sm.textClass}`}>
                                  {sm.label}
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                                <div
                                  className="h-full rounded-full"
                                  style={{
                                    width: `${Math.min(100, Math.max(0, lead.score))}%`,
                                    backgroundColor: sm.barColor,
                                  }}
                                />
                              </div>
                            </div>
                          </td>

                          {/* Priority */}
                          <td className="py-3.5 px-3 align-top">
                            <span
                              className={`inline-flex px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${priorityBadgeClasses(
                                lead.priority
                              )}`}
                            >
                              {lead.priority}
                            </span>
                          </td>

                          {/* Stage & Follow-Up */}
                          <td className="py-3.5 px-3 align-top">
                            <div className="space-y-1 min-w-[130px]">
                              <span
                                className={`inline-flex px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${statusBadgeClasses(
                                  lead.status
                                )}`}
                              >
                                {lead.stageKey}
                              </span>
                              {lead.followUpDate && (
                                <div
                                  className={`text-[10px] flex items-center gap-1 ${
                                    fuBucket === 'overdue'
                                      ? 'text-rose-400 font-semibold'
                                      : fuBucket === 'today'
                                      ? 'text-amber-400 font-semibold'
                                      : 'text-[var(--text-tertiary)]'
                                  }`}
                                >
                                  <Calendar className="w-3 h-3" />
                                  {formatShortDate(lead.followUpDate)}
                                </div>
                              )}
                            </div>
                          </td>

                          {/* Actions */}
                          <td
                            className="py-3.5 px-4 align-top text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => setSelectedLeadId(lead.id)}
                                className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--color-primary)] cursor-pointer"
                                title="Open 360° Lead Profile"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() => openEditModal(lead)}
                                  className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                                  title="Edit Lead"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {canConvertToClient && lead.stageKey !== 'Converted' && (
                                <button
                                  type="button"
                                  onClick={() => setConvertTargetLead(lead)}
                                  className="p-1.5 rounded-lg bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-[var(--color-primary)] hover:opacity-90 cursor-pointer"
                                  title="Convert Lead to Client"
                                >
                                  <UserCheck className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTargetLead(lead)}
                                  className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                                  title="Delete Lead"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile / Small Tablet Cards */}
              <div className="md:hidden divide-y divide-[var(--border-color)]">
                {paginatedLeads.map((lead) => {
                  const sm = scoreMeta(lead.score);
                  return (
                    <div
                      key={lead.id}
                      onClick={() => setSelectedLeadId(lead.id)}
                      className="p-4 space-y-3 hover:bg-[var(--hover-bg)] cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-[var(--color-primary-soft)] flex items-center justify-center text-xs font-bold text-[var(--color-primary)] shrink-0">
                            {getInitials(lead.name)}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-[var(--text-primary)] truncate">
                              {lead.name}
                            </div>
                            <div className="text-[11px] text-[var(--text-secondary)] truncate">
                              {lead.leadCode} • {lead.company || lead.projectType}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${priorityBadgeClasses(
                            lead.priority
                          )}`}
                        >
                          {lead.priority}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px] text-[var(--text-secondary)]">
                        <div className="truncate">{lead.email || '—'}</div>
                        <div className="text-right font-semibold text-[var(--text-primary)]">
                          {lead.value || 'TBD'}
                        </div>
                        <div>Stage: {lead.stageKey}</div>
                        <div className="text-right">
                          Score: <strong className="text-[var(--text-primary)]">{lead.score}</strong> ({sm.label})
                        </div>
                      </div>

                      <div
                        className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-color)]"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {lead.documentAvailable && lead.documentUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setViewDocument({
                                url: resolveAssetUrl(lead.documentUrl || ''),
                                name: lead.documentName || 'Document',
                              })
                            }
                            className="px-2.5 py-1 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[11px] font-semibold"
                          >
                            Doc
                          </button>
                        )}
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => openEditModal(lead)}
                            className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[11px] font-semibold text-[var(--text-primary)]"
                          >
                            Edit
                          </button>
                        )}
                        {canConvertToClient && lead.stageKey !== 'Converted' && (
                          <button
                            type="button"
                            onClick={() => setConvertTargetLead(lead)}
                            className="px-2.5 py-1 rounded-lg bg-[var(--color-primary)] text-[var(--text-on-primary)] text-[11px] font-bold"
                          >
                            Convert
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination Footer */}
              <div className="px-4 py-3 bg-[var(--bg-elevated)] border-t border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                  <span>
                    Showing{' '}
                    <strong className="text-[var(--text-primary)]">
                      {(safePage - 1) * pageSize + 1}–
                      {Math.min(safePage * pageSize, filteredLeads.length)}
                    </strong>{' '}
                    of <strong className="text-[var(--text-primary)]">{filteredLeads.length}</strong> leads
                  </span>
                  <select
                    value={pageSize}
                    onChange={(e) => setPageSize(Number(e.target.value))}
                    className="px-2 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] text-xs cursor-pointer"
                  >
                    <option value={10}>10 / page</option>
                    <option value={25}>25 / page</option>
                    <option value={50}>50 / page</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] font-semibold text-[var(--text-primary)]">
                    Page {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* 360-Degree Lead Profile Drawer */}
      <LeadProfileDrawer
        lead={selectedLead}
        canEdit={canEdit}
        canDelete={canDelete}
        isAnalyzing={isAnalyzing}
        analysisStep={analysisStep}
        analysisError={analysisError}
        onClose={() => {
          setSelectedLeadId(null);
          setAnalysisError(null);
        }}
        onEdit={(l) => openEditModal(l)}
        onDelete={(l) => setDeleteTargetLead(l)}
        onQuickUpdate={handleQuickUpdate}
        onUploadDocument={handleUploadDocument}
        onRunAnalysis={handleRunAnalysis}
        onPreviewDocument={(doc) =>
          setViewDocument({ url: resolveAssetUrl(doc.url), name: doc.name })
        }
        onOpenConvert={(l) => setConvertTargetLead(l)}
      />

      {/* Add / Edit Lead Modal */}
      <LeadFormModal
        open={formModalOpen}
        editingLead={editingLead}
        presetStageStatus={presetStageStatus}
        currentUserName={currentUserName}
        employeeOptions={employeeOptions}
        saving={savingLead}
        onClose={() => {
          setFormModalOpen(false);
          setEditingLead(null);
        }}
        onSave={handleSaveLead}
      />

      {/* Lead-to-Client Conversion Review Modal */}
      <LeadConversionModal
        lead={convertTargetLead}
        converting={convertingLead}
        onClose={() => setConvertTargetLead(null)}
        onConfirm={handleConfirmConversion}
      />

      {/* Document Viewer Modal */}
      {viewDocument && (
        <ModalPortal>
          <div
            {...backdropCloseProps(() => setViewDocument(null))}
            className="fixed inset-0 z-[110] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl h-[85vh] rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="px-5 py-3.5 bg-[var(--bg-elevated)] border-b border-[var(--border-color)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
                  <h3 className="text-sm font-bold text-[var(--text-primary)] truncate">
                    {viewDocument.name}
                  </h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={viewDocument.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-xs font-semibold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Open in Tab
                  </a>
                  <button
                    type="button"
                    onClick={() => setViewDocument(null)}
                    className="p-1.5 rounded-lg hover:bg-[var(--hover-bg)] text-[var(--text-secondary)] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="flex-1 bg-neutral-900">
                <iframe
                  src={viewDocument.url}
                  title={viewDocument.name}
                  className="w-full h-full border-0"
                />
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTargetLead && (
        <ModalPortal>
          <div
            {...backdropCloseProps(() => setDeleteTargetLead(null))}
            className="fixed inset-0 z-[110] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-5 space-y-4"
            >
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-rose-500/15 text-rose-400 shrink-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">Delete Lead Record?</h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">
                    Permanently remove <strong className="text-[var(--text-primary)]">{deleteTargetLead.name}</strong> ({deleteTargetLead.leadCode})? This cannot be undone.
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteTargetLead(null)}
                  className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deletingLead}
                  onClick={handleDeleteLead}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  {deletingLead ? 'Deleting...' : 'Delete Lead'}
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Non-intrusive Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-[120] space-y-2 max-w-sm">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`px-4 py-2.5 rounded-xl border shadow-lg text-xs font-semibold flex items-center gap-2 ${
                t.tone === 'error'
                  ? 'bg-rose-950/95 border-rose-500/40 text-rose-200'
                  : 'bg-[var(--bg-card)] border-[var(--color-primary)]/40 text-[var(--text-primary)]'
              }`}
            >
              <CheckCircle2
                className={`w-4 h-4 shrink-0 ${
                  t.tone === 'error' ? 'text-rose-400' : 'text-[var(--color-primary)]'
                }`}
              />
              <span>{t.message}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Leads;
