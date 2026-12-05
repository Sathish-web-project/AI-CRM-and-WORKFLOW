import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Edit3,
  Eye,
  Filter,
  Globe,
  LayoutGrid,
  List as ListIcon,
  Mail,
  MapPin,
  MoreVertical,
  Phone,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal';
import DatePickerField from '../components/DatePickerField';
import api from '../utils/api';
import { useUser } from '../UserContext';
import { RolePermissionMatrix, exportToExcelCSV, hasModulePermission } from '../utils/rbac';
import {
  ALL_COUNTRIES,
  CLIENT_STATUSES,
  ClientRecord,
  ClientRelatedData,
  ClientSortOption,
  ClientTab,
  ClientViewMode,
  INDUSTRIES,
  extractCountry,
  formatShortDate,
  getInitials,
  matchesClientRecord,
  statusBadgeClasses,
} from '../components/clients/clientTypes';
import ClientFormModal from '../components/clients/ClientFormModal';
import ClientProfileView from '../components/clients/ClientProfileView';

interface ClientsProps {
  onNavigate?: (page: any) => void;
  rbacPermissions?: RolePermissionMatrix | null;
  userRole?: string;
}

export default function Clients({ onNavigate, rbacPermissions, userRole }: ClientsProps) {
  const { profile } = useUser();
  const currentUserName =
    `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || profile.email || 'Sathishkumar A';

  const effectiveRole = userRole || profile.role;
  const canCreate = hasModulePermission(rbacPermissions, effectiveRole, 'Contacts', 'create');
  const canEdit = hasModulePermission(rbacPermissions, effectiveRole, 'Contacts', 'edit');
  const canDelete = hasModulePermission(rbacPermissions, effectiveRole, 'Contacts', 'delete');

  // Backend data state
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [contacts, setContacts] = useState<any[]>([]);
  const [meetings, setMeetings] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [employeesList, setEmployeesList] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Navigation, search, filters, view mode
  const [activeTab, setActiveTab] = useState<ClientTab>('all');
  const [viewMode, setViewMode] = useState<ClientViewMode>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [countryFilter, setCountryFilter] = useState<string>('All');
  const [industryFilter, setIndustryFilter] = useState<string>('All');
  const [ratingFilter, setRatingFilter] = useState<string>('All');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('All');
  const [createdMonthFilter, setCreatedMonthFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState<ClientSortOption>('newest');

  // Pagination & bulk selection for List View
  const [listPage, setListPage] = useState(1);
  const [selectedRowIds, setSelectedRowIds] = useState<string[]>([]);
  const PAGE_SIZE = 10;

  // Card dropdown menus
  const [openMenuClientId, setOpenMenuClientId] = useState<string | null>(null);

  // Selected profile & modals
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [aiInsights, setAiInsights] = useState<any>(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<ClientRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ClientRecord | null>(null);
  const [statusConfirm, setStatusConfirm] = useState<{
    client: ClientRecord;
    nextStatus: ClientRecord['status'];
  } | null>(null);

  // Toast banner
  const [toast, setToast] = useState<{ type: 'success' | 'info' | 'error'; message: string } | null>(null);
  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToast({ type, message });
    window.setTimeout(() => setToast(null), 4200);
  };

  useEffect(() => {
    if (!openMenuClientId) return;
    const closeMenu = () => setOpenMenuClientId(null);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, [openMenuClientId]);

  const employeeOptions = useMemo(() => {
    return Array.from(new Set([currentUserName, ...employeesList].filter(Boolean)));
  }, [currentUserName, employeesList]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [cR, lR, ctR, mR, pR, tR, sR, iR, payR, empR] = await Promise.allSettled([
        api.get('/modules/clients'),
        api.get('/crm/leads'),
        api.get('/crm/contacts'),
        api.get('/work/meetings'),
        api.get('/work/projects'),
        api.get('/work/tasks'),
        api.get('/modules/services'),
        api.get('/finance/invoices'),
        api.get('/finance/payments'),
        api.get('/admin/employees'),
      ]);

      if (cR.status === 'fulfilled') setClients(cR.value.data?.data || []);
      if (lR.status === 'fulfilled') setLeads(lR.value.data?.data || []);
      if (ctR.status === 'fulfilled') setContacts(ctR.value.data?.data || []);
      if (mR.status === 'fulfilled') setMeetings(mR.value.data?.data || []);
      if (pR.status === 'fulfilled') setProjects(pR.value.data?.data || []);
      if (tR.status === 'fulfilled') setTasks(tR.value.data?.data || []);
      if (sR.status === 'fulfilled') setServices(sR.value.data?.data || []);
      if (iR.status === 'fulfilled') setInvoices(iR.value.data?.data || []);
      if (payR.status === 'fulfilled') setPayments(payR.value.data?.data || []);
      if (empR.status === 'fulfilled' && empR.value.data?.success) {
        const names = (empR.value.data.data || [])
          .map((e: any) => String(e.fullName || `${e.firstName || ''} ${e.lastName || ''}`.trim() || e.name || '').trim())
          .filter(Boolean);
        setEmployeesList(names);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    if (sessionStorage.getItem('bms_quick_action') === 'clients') {
      sessionStorage.removeItem('bms_quick_action');
      setEditing(null);
      setIsFormOpen(true);
    }
  }, []);

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId) || null,
    [clients, selectedClientId]
  );

  const relatedData: ClientRelatedData = useMemo(
    () => ({
      leads,
      contacts,
      meetings,
      projects,
      tasks,
      services,
      invoices,
      payments,
    }),
    [leads, contacts, meetings, projects, tasks, services, invoices, payments]
  );

  // Dynamic filter choices combining all world countries + existing records
  const countryOptions = useMemo(() => {
    const set = new Set<string>(ALL_COUNTRIES);
    clients.forEach((c) => {
      const country = extractCountry(c);
      if (country) set.add(country);
    });
    return Array.from(set).sort();
  }, [clients]);

  const industryOptions = useMemo(() => {
    const set = new Set<string>(INDUSTRIES);
    clients.forEach((c) => {
      if (c.industry?.trim()) set.add(c.industry.trim());
    });
    return Array.from(set);
  }, [clients]);

  // Statistics counts from real backend records
  const stats = useMemo(() => {
    const total = clients.length;
    const active = clients.filter((c) => c.status === 'Active').length;
    const inactive = clients.filter((c) => c.status === 'Inactive').length;
    const prospective = clients.filter((c) => c.status === 'Prospective').length;
    const individual = clients.filter((c) => c.clientType === 'Individual').length;
    const corporate = clients.filter((c) => c.clientType === 'Company').length;
    const archived = clients.filter((c) => c.status === 'Archived').length;
    return { total, active, inactive, prospective, individual, corporate, archived };
  }, [clients]);

  const activeFilterCount = useMemo(() => {
    let n = 0;
    if (typeFilter !== 'All') n++;
    if (statusFilter !== 'All') n++;
    if (countryFilter !== 'All') n++;
    if (industryFilter !== 'All') n++;
    if (ratingFilter !== 'All') n++;
    if (assigneeFilter !== 'All') n++;
    if (createdMonthFilter) n++;
    return n;
  }, [typeFilter, statusFilter, countryFilter, industryFilter, ratingFilter, assigneeFilter, createdMonthFilter]);

  const filteredClients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = clients.filter((c) => {
      if (activeTab === 'active' && c.status !== 'Active') return false;
      if (activeTab === 'inactive' && c.status !== 'Inactive') return false;
      if (activeTab === 'prospective' && c.status !== 'Prospective') return false;
      if (activeTab === 'individual' && c.clientType !== 'Individual') return false;
      if (activeTab === 'corporate' && c.clientType !== 'Company') return false;
      if (activeTab === 'archived' && c.status !== 'Archived') return false;

      if (typeFilter !== 'All' && c.clientType !== typeFilter) return false;
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (countryFilter !== 'All' && extractCountry(c) !== countryFilter) return false;
      if (industryFilter !== 'All' && (c.industry || '') !== industryFilter) return false;
      if (ratingFilter !== 'All' && Number(c.rating || 0) < Number(ratingFilter)) return false;
      if (assigneeFilter !== 'All' && (c.assignedEmployee || '') !== assigneeFilter) return false;
      if (createdMonthFilter && !(c.createdAt || '').startsWith(createdMonthFilter)) return false;

      if (q) {
        const hay = `${c.clientCode || ''} ${c.name || ''} ${c.companyName || ''} ${c.email || ''} ${c.phone || ''} ${c.alternatePhone || ''} ${c.gstNumber || ''} ${c.industry || ''} ${c.location || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name);
      if (sortBy === 'rating_desc') return Number(b.rating || 0) - Number(a.rating || 0);
      if (sortBy === 'status') return a.status.localeCompare(b.status);
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });
  }, [
    clients,
    activeTab,
    typeFilter,
    statusFilter,
    countryFilter,
    industryFilter,
    ratingFilter,
    assigneeFilter,
    createdMonthFilter,
    searchQuery,
    sortBy,
  ]);

  useEffect(() => {
    setListPage(1);
    setSelectedRowIds([]);
  }, [activeTab, typeFilter, statusFilter, countryFilter, industryFilter, ratingFilter, assigneeFilter, createdMonthFilter, searchQuery, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredClients.length / PAGE_SIZE));
  const paginatedClients = useMemo(() => {
    const start = (listPage - 1) * PAGE_SIZE;
    return filteredClients.slice(start, start + PAGE_SIZE);
  }, [filteredClients, listPage]);

  const clearAllFilters = () => {
    setActiveTab('all');
    setSearchQuery('');
    setTypeFilter('All');
    setStatusFilter('All');
    setCountryFilter('All');
    setIndustryFilter('All');
    setRatingFilter('All');
    setAssigneeFilter('All');
    setCreatedMonthFilter('');
  };

  // Actions
  const openCreate = () => {
    if (!canCreate) {
      showToast('You do not have permission to create clients.', 'error');
      return;
    }
    setEditing(null);
    setIsFormOpen(true);
  };

  const openEdit = (c: ClientRecord) => {
    if (!canEdit) {
      showToast('You do not have permission to edit clients.', 'error');
      return;
    }
    setEditing(c);
    setIsFormOpen(true);
  };

  const uploadDocumentsForClient = async (clientId: string, files: File[] | FileList) => {
    const arr = Array.from(files);
    if (arr.length === 0) return;
    const fd = new FormData();
    arr.forEach((f) => fd.append('files', f));
    await api.post(`/modules/clients/${clientId}/documents`, fd, {
      headers: { 'Content-Type': undefined },
    });
  };

  const handleSaveClient = async (
    payload: Record<string, any>,
    pendingFiles: File[],
    editingId?: string,
    addAnother?: boolean
  ): Promise<boolean> => {
    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/modules/clients/${editingId}`, payload);
        if (pendingFiles.length > 0) {
          await uploadDocumentsForClient(editingId, pendingFiles);
        }
        showToast(`Updated client "${payload.name}".`);
      } else {
        const res = await api.post('/modules/clients', payload);
        const createdId = res.data?.data?.id;
        if (createdId && pendingFiles.length > 0) {
          await uploadDocumentsForClient(createdId, pendingFiles);
        }
        if (res.data?.linkedExisting) {
          showToast(`Linked to existing client "${res.data?.data?.name}" (prevented duplicate).`, 'info');
        } else {
          showToast(`Client "${payload.name}" registered.`);
        }
      }
      if (!addAnother) {
        setIsFormOpen(false);
      }
      await loadAll();
      return true;
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Unable to save client record.', 'error');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleRunAIInsights = async (c: ClientRecord) => {
    setLoadingAI(true);
    try {
      const res = await api.post('/modules/clients/ai-insights', {
        clientName: c.name,
        feedback: c.feedback,
        notes: c.notes,
        status: c.status,
      });
      setAiInsights(res.data?.data || null);
    } catch {
      showToast('Failed to generate AI Client Insights.', 'error');
    } finally {
      setLoadingAI(false);
    }
  };

  const handleConfirmedStatusChange = async () => {
    if (!statusConfirm) return;
    const { client, nextStatus } = statusConfirm;
    setStatusConfirm(null);
    if (client.status === nextStatus) return;
    try {
      await api.put(`/modules/clients/${client.id}`, {
        status: nextStatus,
        history: [
          ...(client.history || []),
          {
            id: `hist-${Date.now()}`,
            action: 'Status Changed',
            details: `Status changed from ${client.status} to ${nextStatus}`,
            actor: currentUserName,
            timestamp: new Date().toISOString(),
          },
        ],
      });
      showToast(`"${client.name}" status updated to ${nextStatus}.`);
      await loadAll();
    } catch {
      showToast('Failed to update client status.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    if (!canDelete) {
      showToast('You do not have permission to delete clients.', 'error');
      return;
    }
    try {
      await api.delete(`/modules/clients/${target.id}`);
      if (selectedClientId === target.id) setSelectedClientId(null);
      showToast(`Deleted client "${target.name}".`, 'info');
      await loadAll();
    } catch {
      showToast('Failed to delete client.', 'error');
    }
  };

  const handleBulkAction = async (action: 'Active' | 'Archived' | 'export') => {
    const selectedRecords = filteredClients.filter((c) => selectedRowIds.includes(c.id));
    if (selectedRecords.length === 0) return;
    if (action === 'export') {
      handleExportCSV(selectedRecords);
      return;
    }
    try {
      await Promise.all(
        selectedRecords.map((c) => api.put(`/modules/clients/${c.id}`, { status: action }))
      );
      showToast(`${selectedRecords.length} client(s) marked as ${action}.`);
      setSelectedRowIds([]);
      await loadAll();
    } catch {
      showToast('Bulk update failed for one or more clients.', 'error');
    }
  };

  const handleExportCSV = (records = filteredClients) => {
    const headers = [
      'Client ID',
      'Name',
      'Type',
      'Company',
      'Email',
      'Phone',
      'Industry',
      'Location',
      'Status',
      'Rating',
      'Assigned Employee',
      'Created Date',
    ];
    const rows = records.map((c) => [
      c.clientCode || '',
      c.name || '',
      c.clientType || '',
      c.companyName || '',
      c.email || '',
      c.phone || '',
      c.industry || '',
      c.location || extractCountry(c),
      c.status || '',
      c.rating || 0,
      c.assignedEmployee || '',
      formatShortDate(c.createdAt),
    ]);
    exportToExcelCSV(`sr-webworks-clients-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    showToast(`Exported ${records.length} client record(s) to CSV.`, 'info');
  };

  const handleQuickActionNavigate = (modulePage: string) => {
    if (!onNavigate) return;
    const actionMap: Record<string, string> = {
      meetings: 'meetings',
      tasks: 'tasks',
      'projects-all': 'projects',
      invoice: 'invoices',
    };
    if (actionMap[modulePage]) {
      sessionStorage.setItem('bms_quick_action', actionMap[modulePage]);
    }
    onNavigate(modulePage);
  };

  // RENDER 360° CLIENT PROFILE IF SELECTED
  if (selectedClient) {
    return (
      <>
        {toast && (
          <div className="fixed bottom-6 right-6 z-[110] px-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--color-primary)]/40 text-[var(--color-primary)] text-xs font-semibold shadow-2xl">
            {toast.message}
          </div>
        )}
        <ClientProfileView
          client={selectedClient}
          related={relatedData}
          aiInsights={aiInsights}
          loadingAI={loadingAI}
          onBack={() => {
            setSelectedClientId(null);
            setAiInsights(null);
          }}
          onCloseAI={() => setAiInsights(null)}
          onRunAIInsights={handleRunAIInsights}
          onEdit={openEdit}
          onRequestStatusChange={(client, nextStatus) => {
            if (client.status !== nextStatus) setStatusConfirm({ client, nextStatus });
          }}
          onUpdateRating={async (client, rating) => {
            await api.put(`/modules/clients/${client.id}`, { rating });
            showToast(`Updated rating for "${client.name}" to ${rating}/5.`);
            loadAll();
          }}
          onToggleService={async (client, srvName) => {
            const current = client.servicesPurchased || [];
            const exists = current.includes(srvName);
            const next = exists ? current.filter((x) => x !== srvName) : [...current, srvName];
            await api.put(`/modules/clients/${client.id}`, { servicesPurchased: next });
            loadAll();
          }}
          onUploadDocuments={async (client, files) => {
            await uploadDocumentsForClient(client.id, files);
            showToast(`Uploaded ${files.length} document(s) to "${client.name}".`);
            loadAll();
          }}
          onLogCommunication={async (client, channel, summary) => {
            const entry = {
              id: `comm-${Date.now()}`,
              channel,
              summary,
              actor: currentUserName,
              date: new Date().toLocaleString(),
            };
            await api.put(`/modules/clients/${client.id}`, {
              communications: [entry, ...(client.communications || [])],
            });
            showToast(`Logged ${channel} interaction for "${client.name}".`);
            loadAll();
          }}
          onQuickActionNavigate={onNavigate ? handleQuickActionNavigate : undefined}
        />

        <ClientFormModal
          open={isFormOpen}
          editing={editing}
          currentUserName={currentUserName}
          employeeOptions={employeeOptions}
          services={services}
          saving={saving}
          onClose={() => setIsFormOpen(false)}
          onSave={handleSaveClient}
        />

        {statusConfirm && (
          <ModalPortal>
            <div
              {...backdropCloseProps(() => setStatusConfirm(null))}
              className="fixed inset-0 z-[105] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-5 space-y-4"
              >
                <h3 className="text-base font-bold text-[var(--text-primary)]">Confirm Status Change</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Change status for <strong className="text-[var(--text-primary)]">{statusConfirm.client.name}</strong>{' '}
                  from <strong>{statusConfirm.client.status}</strong> to{' '}
                  <strong className="text-[var(--color-primary)]">{statusConfirm.nextStatus}</strong>?
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setStatusConfirm(null)}
                    className="px-4 py-2 rounded-xl border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmedStatusChange}
                    className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold cursor-pointer"
                  >
                    Confirm Status
                  </button>
                </div>
              </div>
            </div>
          </ModalPortal>
        )}
      </>
    );
  }

  const statCards: {
    id: ClientTab;
    label: string;
    value: number;
    subtext: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'all',
      label: 'Total Clients',
      value: stats.total,
      subtext: `${stats.archived} archived`,
      icon: <Users className="w-4 h-4" />,
    },
    {
      id: 'active',
      label: 'Active Clients',
      value: stats.active,
      subtext:
        stats.total > 0 ? `${Math.round((stats.active / stats.total) * 100)}% of database` : 'Currently active',
      icon: <CheckCircle2 className="w-4 h-4" />,
    },
    {
      id: 'inactive',
      label: 'Inactive Clients',
      value: stats.inactive,
      subtext: 'Paused retainers',
      icon: <Clock className="w-4 h-4" />,
    },
    {
      id: 'prospective',
      label: 'Prospective',
      value: stats.prospective,
      subtext: 'Warm prospects',
      icon: <Sparkles className="w-4 h-4" />,
    },
    {
      id: 'individual',
      label: 'Individual',
      value: stats.individual,
      subtext: 'Personal accounts',
      icon: <User className="w-4 h-4" />,
    },
    {
      id: 'corporate',
      label: 'Business / Corp',
      value: stats.corporate,
      subtext: 'Enterprise & SMBs',
      icon: <Building2 className="w-4 h-4" />,
    },
  ];

  const categoryTabs: Array<{ id: ClientTab; label: string; count: number }> = [
    { id: 'all', label: 'All Clients', count: stats.total },
    { id: 'active', label: 'Active', count: stats.active },
    { id: 'inactive', label: 'Inactive', count: stats.inactive },
    { id: 'prospective', label: 'Prospective', count: stats.prospective },
    { id: 'individual', label: 'Individual', count: stats.individual },
    { id: 'corporate', label: 'Business / Corporate', count: stats.corporate },
    { id: 'archived', label: 'Archived', count: stats.archived },
  ];

  const emptyMessage =
    activeTab === 'archived'
      ? {
          title: 'Archived client records will appear here.',
          subtitle: 'Archive inactive accounts cleanly without losing invoices or communication history.',
        }
      : searchQuery.trim() || activeFilterCount > 0
        ? {
            title: 'No clients match your search.',
            subtitle: 'Try adjusting your search keywords or clearing active filters.',
          }
        : {
            title: 'No clients added yet. Start building your client database.',
            subtitle: 'Add an Individual or Business/Corporate client record to get started.',
          };

  return (
    <div className="space-y-5 animate-slide-up pb-12">
      {/* TOAST */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-[110] px-4 py-3 rounded-xl bg-[var(--bg-card)] border text-xs font-semibold shadow-2xl ${
            toast.type === 'error'
              ? 'border-rose-500/40 text-[var(--color-danger)]'
              : 'border-[var(--color-primary)]/40 text-[var(--color-primary)]'
          }`}
        >
          {toast.message}
        </div>
      )}

      {/* 1. CLIENT MANAGEMENT HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] flex items-center justify-center shadow-lg shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                Client Management
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/25">
                {stats.total} {stats.total === 1 ? 'Client' : 'Clients'}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
              Individual &amp; corporate accounts, 360° timelines, invoices/payments &amp; duplicate-free lead conversion
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleExportCSV()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/40 text-xs font-semibold text-[var(--text-primary)] transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/40 text-xs font-semibold text-[var(--text-primary)] transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          {canCreate && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs sm:text-sm font-semibold shadow-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Client
            </button>
          )}
        </div>
      </div>

      {/* 2. CLIENT STATISTICS CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {statCards.map((card) => {
          const active = activeTab === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setActiveTab(card.id)}
              className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                active
                  ? 'bg-[var(--bg-card)] border-[var(--color-primary)] ring-1 ring-[var(--color-primary)]/30 shadow-md'
                  : 'bg-[var(--bg-card)] border-[var(--border-color)] hover:border-[var(--color-primary)]/35'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[var(--text-secondary)] truncate">{card.label}</span>
                <span className="w-7 h-7 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center shrink-0">
                  {card.icon}
                </span>
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-bold text-[var(--text-primary)] leading-none">{card.value}</span>
                <span className="text-[10px] font-medium text-[var(--text-tertiary)] truncate">{card.subtext}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* 3. CLIENT CATEGORY NAVIGATION TABS */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-[var(--border-color)]">
        {categoryTabs.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border whitespace-nowrap transition cursor-pointer ${
                active
                  ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/40'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span>{t.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                  active ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]' : 'bg-[var(--bg-card)] text-[var(--text-secondary)]'
                }`}
              >
                {t.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* 5. ADVANCED SEARCH & FILTER TOOLBAR */}
      <div className="p-3.5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="relative flex-1 max-w-xl">
            <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, client ID, email, phone, company, GST, or industry..."
              className="w-full pl-10 pr-8 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[var(--color-primary)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFiltersOpen((p) => !p)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                filtersOpen || activeFilterCount > 0
                  ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)]/40 text-[var(--color-primary)]'
                  : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-primary)]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[var(--color-primary)] text-[var(--text-on-primary)] leading-none">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <div className="w-44">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as ClientSortOption)}
                aria-label="Sort clients"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)]"
              >
                <option value="newest">Sort: Recently Added</option>
                <option value="name_asc">Sort: Name (A–Z)</option>
                <option value="rating_desc">Sort: Highest Rated</option>
                <option value="status">Sort: Status</option>
              </select>
            </div>

            {/* Grid / List View Switch */}
            <div className="flex items-center p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                title="Grid Cards View"
                aria-label="Grid view"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                title="Client Directory Table"
                aria-label="List view"
              >
                <ListIcon className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Expandable Filter Grid */}
        {filtersOpen && (
          <div className="pt-3 border-t border-[var(--border-color)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-2.5 text-xs">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                Client Type
              </label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              >
                <option value="All">All Types</option>
                <option value="Company">Company</option>
                <option value="Individual">Individual</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              >
                <option value="All">All Statuses</option>
                {CLIENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                Country
              </label>
              <select
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              >
                <option value="All">All Countries</option>
                {countryOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                Industry
              </label>
              <select
                value={industryFilter}
                onChange={(e) => setIndustryFilter(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              >
                <option value="All">All Industries</option>
                {industryOptions.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                Min Rating
              </label>
              <select
                value={ratingFilter}
                onChange={(e) => setRatingFilter(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              >
                <option value="All">Any Rating</option>
                <option value="5">5 Stars</option>
                <option value="4">4+ Stars</option>
                <option value="3">3+ Stars</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                Account Owner
              </label>
              <select
                value={assigneeFilter}
                onChange={(e) => setAssigneeFilter(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              >
                <option value="All">All Owners</option>
                {employeeOptions.map((emp) => (
                  <option key={emp} value={emp}>
                    {emp}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                Created Month
              </label>
              <DatePickerField
                mode="month"
                value={createdMonthFilter}
                onChange={setCreatedMonthFilter}
                placeholder="Enter created month"
                className="w-full px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              />
            </div>
          </div>
        )}

        {/* Active Filter Indicators */}
        {(activeFilterCount > 0 || activeTab !== 'all' || searchQuery.trim()) && (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
            <span className="text-[var(--text-secondary)] flex items-center gap-1">
              <Filter className="w-3 h-3" /> Active filters:
            </span>
            {activeTab !== 'all' && (
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold cursor-pointer"
              >
                Category: {activeTab} <X className="w-3 h-3" />
              </button>
            )}
            {typeFilter !== 'All' && (
              <button
                type="button"
                onClick={() => setTypeFilter('All')}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] cursor-pointer"
              >
                Type: {typeFilter} <X className="w-3 h-3" />
              </button>
            )}
            {statusFilter !== 'All' && (
              <button
                type="button"
                onClick={() => setStatusFilter('All')}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] cursor-pointer"
              >
                Status: {statusFilter} <X className="w-3 h-3" />
              </button>
            )}
            {countryFilter !== 'All' && (
              <button
                type="button"
                onClick={() => setCountryFilter('All')}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] cursor-pointer"
              >
                Country: {countryFilter} <X className="w-3 h-3" />
              </button>
            )}
            {industryFilter !== 'All' && (
              <button
                type="button"
                onClick={() => setIndustryFilter('All')}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] cursor-pointer"
              >
                Industry: {industryFilter} <X className="w-3 h-3" />
              </button>
            )}
            {ratingFilter !== 'All' && (
              <button
                type="button"
                onClick={() => setRatingFilter('All')}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] cursor-pointer"
              >
                Rating: {ratingFilter}+ Stars <X className="w-3 h-3" />
              </button>
            )}
            {assigneeFilter !== 'All' && (
              <button
                type="button"
                onClick={() => setAssigneeFilter('All')}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] cursor-pointer"
              >
                Owner: {assigneeFilter} <X className="w-3 h-3" />
              </button>
            )}
            {createdMonthFilter && (
              <button
                type="button"
                onClick={() => setCreatedMonthFilter('')}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] cursor-pointer"
              >
                Month: {createdMonthFilter} <X className="w-3 h-3" />
              </button>
            )}
            {searchQuery.trim() && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] cursor-pointer"
              >
                Search: &ldquo;{searchQuery.trim()}&rdquo; <X className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={clearAllFilters}
              className="ml-auto font-semibold text-[var(--color-primary)] hover:underline cursor-pointer"
            >
              Clear All
            </button>
          </div>
        )}
      </div>

      {/* BULK ACTIONS BAR WHEN ROWS SELECTED */}
      {viewMode === 'list' && selectedRowIds.length > 0 && (
        <div className="px-4 py-2.5 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/35 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[var(--color-primary)]">
            {selectedRowIds.length} client(s) selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleBulkAction('Active')}
              className="px-3 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              Set Active
            </button>
            <button
              type="button"
              onClick={() => handleBulkAction('Archived')}
              className="px-3 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              Archive Selected
            </button>
            <button
              type="button"
              onClick={() => handleBulkAction('export')}
              className="px-3 py-1 rounded-lg bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer"
            >
              Export Selected CSV
            </button>
          </div>
        </div>
      )}

      {/* 6. CLIENTS CONTENT: LOADING SKELETON / EMPTY STATE / GRID CARDS / LIST TABLE */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-56 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 animate-pulse space-y-3"
            >
              <div className="flex justify-between">
                <div className="h-4 w-28 rounded bg-[var(--bg-elevated)]" />
                <div className="h-5 w-16 rounded bg-[var(--bg-elevated)]" />
              </div>
              <div className="h-5 w-44 rounded bg-[var(--bg-elevated)]" />
              <div className="h-4 w-32 rounded bg-[var(--bg-elevated)]" />
              <div className="h-12 rounded bg-[var(--bg-elevated)]/60" />
            </div>
          ))}
        </div>
      ) : filteredClients.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-color)] bg-[var(--bg-card)]/70 p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center mx-auto">
            {activeTab === 'archived' ? <Archive className="w-5 h-5" /> : <Users className="w-5 h-5" />}
          </div>
          <h3 className="text-base font-bold text-[var(--text-primary)]">{emptyMessage.title}</h3>
          <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">{emptyMessage.subtitle}</p>
          <div className="pt-2 flex flex-wrap justify-center gap-2">
            {(searchQuery.trim() || activeFilterCount > 0 || activeTab !== 'all') && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
              >
                Clear Filters
              </button>
            )}
            {canCreate && (
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Client
              </button>
            )}
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredClients.map((c) => {
            const clientProjectsCount = projects.filter((p) =>
              matchesClientRecord(`${p.client || ''} ${p.clientName || ''} ${p.name || ''}`, c)
            ).length;
            const lastInteraction =
              c.communications?.[0]?.date || formatShortDate(c.updatedAt || c.createdAt);
            const ratingVal = typeof c.rating === 'number' && c.rating > 0 ? c.rating : 0;
            const menuOpen = openMenuClientId === c.id;

            return (
              <div
                key={c.id}
                onClick={() => setSelectedClientId(c.id)}
                className="group rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[var(--color-primary)]/50 transition-all shadow-sm hover:shadow-md flex flex-col justify-between p-5 cursor-pointer relative"
              >
                {/* TOP SECTION */}
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/25 text-[var(--color-primary)] font-bold text-xs flex items-center justify-center shrink-0">
                        {getInitials(c.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono text-[11px] font-bold text-[var(--color-primary)]">
                            {c.clientCode}
                          </span>
                          <span className="text-[10px] text-[var(--text-tertiary)]">•</span>
                          <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                            {c.clientType === 'Company' ? 'Corporate' : 'Individual'}
                          </span>
                        </div>
                        <span
                          className={`inline-block mt-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border ${statusBadgeClasses(c.status)}`}
                        >
                          {c.status}
                        </span>
                      </div>
                    </div>

                    {/* Three-dot Action Menu */}
                    <div className="relative" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => setOpenMenuClientId(menuOpen ? null : c.id)}
                        className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                        aria-label={`More actions for ${c.name}`}
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                      {menuOpen && (
                        <div className="absolute right-0 top-8 z-30 w-44 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl py-1 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuClientId(null);
                              setSelectedClientId(c.id);
                            }}
                            className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                          >
                            <Eye className="w-3.5 h-3.5" /> View 360° Profile
                          </button>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuClientId(null);
                                openEdit(c);
                              }}
                              className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                            >
                              <Edit3 className="w-3.5 h-3.5" /> Edit Client
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuClientId(null);
                              setSelectedClientId(c.id);
                              handleRunAIInsights(c);
                            }}
                            className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-[var(--bg-elevated)] text-[var(--color-primary)]"
                          >
                            <Sparkles className="w-3.5 h-3.5" /> AI Client Insights
                          </button>
                          {canEdit && c.status !== 'Archived' && (
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuClientId(null);
                                setStatusConfirm({ client: c, nextStatus: 'Archived' });
                              }}
                              className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                            >
                              <Archive className="w-3.5 h-3.5" /> Archive Client
                            </button>
                          )}
                          {canDelete && (
                            <>
                              <div className="my-1 border-t border-[var(--border-color)]" />
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuClientId(null);
                                  setDeleteTarget(c);
                                }}
                                className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-rose-500/10 text-[var(--color-danger)]"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Delete Client
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* MAIN SECTION */}
                  <div>
                    <h3 className="text-base font-bold text-[var(--text-primary)] truncate group-hover:text-[var(--color-primary)] transition-colors">
                      {c.name}
                    </h3>
                    {c.clientType === 'Company' && c.companyName && c.companyName !== c.name && (
                      <div className="text-xs font-medium text-[var(--text-secondary)] truncate">{c.companyName}</div>
                    )}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[var(--text-secondary)] mt-1">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[var(--text-tertiary)]" />
                        {extractCountry(c)}
                      </span>
                      {c.industry && (
                        <>
                          <span>•</span>
                          <span className="truncate">{c.industry}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* CONTACT SECTION */}
                  <div className="pt-2.5 border-t border-[var(--border-color)] space-y-1.5 text-xs text-[var(--text-secondary)]">
                    <div className="flex items-center gap-2 truncate">
                      <Mail className="w-3.5 h-3.5 text-[var(--text-tertiary)] shrink-0" />
                      <span className="truncate">{c.email || '—'}</span>
                    </div>
                    <div className="flex items-center gap-2 truncate">
                      <Phone className="w-3.5 h-3.5 text-[var(--text-tertiary)] shrink-0" />
                      <span className="truncate">{c.phone || '—'}</span>
                    </div>
                    {c.website && (
                      <div className="flex items-center gap-2 truncate">
                        <Globe className="w-3.5 h-3.5 text-[var(--text-tertiary)] shrink-0" />
                        <span className="truncate text-[var(--color-primary)]">{c.website}</span>
                      </div>
                    )}
                  </div>

                  {/* ADDITIONAL INFORMATION */}
                  <div className="pt-2.5 border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-0.5" aria-label={ratingVal ? `Rating ${ratingVal} of 5` : 'Unrated'}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-3.5 h-3.5 ${
                            star <= ratingVal
                              ? 'text-[var(--color-highlight)] fill-[var(--color-highlight)]'
                              : 'text-[var(--text-tertiary)]/50'
                          }`}
                        />
                      ))}
                      {ratingVal === 0 && <span className="ml-1 text-[10px] text-[var(--text-tertiary)]">Unrated</span>}
                    </div>

                    <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                      {clientProjectsCount > 0 && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] font-medium">
                          <Briefcase className="w-3 h-3 text-[var(--color-primary)]" />
                          {clientProjectsCount}
                        </span>
                      )}
                      {c.assignedEmployee && (
                        <span className="truncate max-w-[110px]" title={`Owner: ${c.assignedEmployee}`}>
                          {c.assignedEmployee}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* CARD FOOTER */}
                <div
                  className="mt-3 pt-3 border-t border-[var(--border-color)] flex items-center justify-between gap-2 text-xs"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedClientId(c.id)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold hover:bg-[var(--color-primary)] hover:text-[var(--text-on-primary)] transition cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" /> View Profile
                  </button>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-[var(--text-tertiary)] hidden sm:inline" title="Last activity">
                      {lastInteraction}
                    </span>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                        title="Edit Client"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(c)}
                        className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--color-danger)] cursor-pointer"
                        title="Delete Client"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* LIST VIEW: DESKTOP TABLE + MOBILE CARDS */
        <>
          <div className="hidden sm:block rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[var(--bg-elevated)] border-b border-[var(--border-color)] text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                    <th className="py-3 px-3 w-9">
                      <input
                        type="checkbox"
                        checked={
                          paginatedClients.length > 0 &&
                          paginatedClients.every((c) => selectedRowIds.includes(c.id))
                        }
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedRowIds(paginatedClients.map((c) => c.id));
                          } else {
                            setSelectedRowIds([]);
                          }
                        }}
                        aria-label="Select all clients on page"
                        className="rounded cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-3 font-bold">Client ID</th>
                    <th className="py-3 px-3 font-bold">Client Name</th>
                    <th className="py-3 px-3 font-bold">Type</th>
                    <th className="py-3 px-3 font-bold">Email</th>
                    <th className="py-3 px-3 font-bold">Phone</th>
                    <th className="py-3 px-3 font-bold">Industry</th>
                    <th className="py-3 px-3 font-bold">Status</th>
                    <th className="py-3 px-3 font-bold">Rating</th>
                    <th className="py-3 px-3 font-bold">Created</th>
                    <th className="py-3 px-4 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)]">
                  {paginatedClients.map((c) => {
                    const ratingVal = typeof c.rating === 'number' && c.rating > 0 ? c.rating : 0;
                    return (
                      <tr
                        key={c.id}
                        onClick={() => setSelectedClientId(c.id)}
                        className="hover:bg-[var(--bg-elevated)]/50 transition cursor-pointer"
                      >
                        <td className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selectedRowIds.includes(c.id)}
                            onChange={(e) =>
                              setSelectedRowIds((prev) =>
                                e.target.checked ? [...prev, c.id] : prev.filter((id) => id !== c.id)
                              )
                            }
                            aria-label={`Select ${c.name}`}
                            className="rounded cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-[var(--color-primary)] whitespace-nowrap">
                          {c.clientCode}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-[var(--text-primary)]">{c.name}</div>
                          {c.companyName && c.companyName !== c.name && (
                            <div className="text-[11px] text-[var(--text-secondary)]">{c.companyName}</div>
                          )}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-[var(--text-secondary)]">
                          {c.clientType === 'Company' ? 'Corporate' : 'Individual'}
                        </td>
                        <td className="py-3 px-3 text-[var(--text-secondary)]">{c.email || '—'}</td>
                        <td className="py-3 px-3 whitespace-nowrap text-[var(--text-secondary)]">
                          {c.phone || '—'}
                        </td>
                        <td className="py-3 px-3 text-[var(--text-secondary)]">{c.industry || '—'}</td>
                        <td className="py-3 px-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <select
                            value={c.status}
                            disabled={!canEdit}
                            onChange={(e) =>
                              setStatusConfirm({
                                client: c,
                                nextStatus: e.target.value as ClientRecord['status'],
                              })
                            }
                            className={`px-2 py-1 rounded-lg text-[11px] font-semibold border ${statusBadgeClasses(c.status)}`}
                          >
                            {CLIENT_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-0.5 text-[var(--color-highlight)]">
                            <Star className="w-3.5 h-3.5 fill-current" />
                            <span className="font-semibold text-[var(--text-primary)]">
                              {ratingVal > 0 ? ratingVal : '—'}
                            </span>
                          </span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-[var(--text-secondary)]">
                          {formatShortDate(c.createdAt)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setSelectedClientId(c.id)}
                              className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--color-primary)]"
                              title="View 360° Profile"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => openEdit(c)}
                                className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                                title="Edit Client"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(c)}
                                className="p-1.5 rounded-lg hover:bg-rose-500/15 text-[var(--text-secondary)] hover:text-[var(--color-danger)]"
                                title="Delete Client"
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

            {filteredClients.length > PAGE_SIZE && (
              <div className="px-4 py-3 border-t border-[var(--border-color)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span>
                  Showing {(listPage - 1) * PAGE_SIZE + 1}–{Math.min(listPage * PAGE_SIZE, filteredClients.length)} of{' '}
                  {filteredClients.length} clients
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={listPage <= 1}
                    onClick={() => setListPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-elevated)] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-2 font-semibold text-[var(--text-primary)]">
                    Page {listPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={listPage >= totalPages}
                    onClick={() => setListPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-elevated)] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Mobile Responsive Directory Cards when List View selected on small viewports */}
          <div className="sm:hidden space-y-3">
            {paginatedClients.map((c) => (
              <div
                key={c.id}
                onClick={() => setSelectedClientId(c.id)}
                className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-[var(--color-primary)]">{c.clientCode}</span>
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${statusBadgeClasses(c.status)}`}>
                    {c.status}
                  </span>
                </div>
                <div className="font-bold text-sm text-[var(--text-primary)]">{c.name}</div>
                <div className="text-[var(--text-secondary)]">
                  {c.email || '—'} • {c.phone || '—'}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ADD / EDIT CLIENT MODAL */}
      <ClientFormModal
        open={isFormOpen}
        editing={editing}
        currentUserName={currentUserName}
        employeeOptions={employeeOptions}
        services={services}
        saving={saving}
        onClose={() => setIsFormOpen(false)}
        onSave={handleSaveClient}
      />

      {/* STATUS CHANGE CONFIRMATION MODAL */}
      {statusConfirm && (
        <ModalPortal>
          <div
            {...backdropCloseProps(() => setStatusConfirm(null))}
            className="fixed inset-0 z-[105] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-5 space-y-4"
            >
              <h3 className="text-base font-bold text-[var(--text-primary)]">Confirm Client Status Update</h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Are you sure you want to update{' '}
                <strong className="text-[var(--text-primary)]">{statusConfirm.client.name}</strong> from{' '}
                <strong>{statusConfirm.client.status}</strong> to{' '}
                <strong className="text-[var(--color-primary)]">{statusConfirm.nextStatus}</strong>?
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStatusConfirm(null)}
                  className="px-4 py-2 rounded-xl border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmedStatusChange}
                  className="px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-semibold cursor-pointer"
                >
                  Update Status
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* DELETE CLIENT CONFIRMATION MODAL */}
      {deleteTarget && (
        <ModalPortal>
          <div
            {...backdropCloseProps(() => setDeleteTarget(null))}
            className="fixed inset-0 z-[105] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-5 space-y-4"
            >
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-rose-500/15 text-[var(--color-danger)] shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">Delete Client Record?</h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                    Are you sure you want to delete{' '}
                    <strong className="text-[var(--text-primary)]">&ldquo;{deleteTarget.name}&rdquo;</strong> (
                    {deleteTarget.clientCode})? Consider archiving instead if you want to retain billing history.
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 rounded-xl border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="px-4 py-2 rounded-xl bg-[var(--color-danger)] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                >
                  Delete Client
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
