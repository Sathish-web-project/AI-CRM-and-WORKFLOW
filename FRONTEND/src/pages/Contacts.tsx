import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Archive,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Contact,
  Copy,
  Download,
  Edit3,
  Eye,
  Filter,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Upload,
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
  CONTACT_CATEGORY_OPTIONS,
  CONTACT_STATUS_OPTIONS,
  ContactRecord,
  ContactSortOption,
  ContactStatusTab,
  ContactWorkspaceMode,
  SERVICE_DOMAIN_OPTIONS,
  contactStatusBadgeClasses,
  getContactScheduleBucket,
  getInitials,
  mapContactFromApi,
} from '../components/contacts/contactTypes';
import { ContactFormModal, ContactFormPayload } from '../components/contacts/ContactFormModal';
import {
  ContactConversionModal,
  ContactCsvImportModal,
  ContactMessageModal,
  ContactProfileDrawer,
} from '../components/contacts/ContactProfileDrawer';
import {
  ContactAnalyticsPanel,
  ContactFollowUpsPanel,
} from '../components/contacts/ContactViewsAndAnalytics';

interface ContactsProps {
  type?: 'contacts' | 'companies';
  onNavigate?: (page: Page) => void;
  rbacPermissions?: RolePermissionMatrix | null;
  userRole?: string;
}

interface ToastItem {
  id: number;
  message: string;
  tone: 'success' | 'error';
}

export default function Contacts({
  type = 'contacts',
  rbacPermissions,
  userRole,
}: ContactsProps) {
  const { profile } = useUser();
  const effectiveRole = userRole || profile.role || 'Staff';
  const currentUserName =
    [profile.firstName, profile.lastName].filter(Boolean).join(' ').trim() || 'Workspace User';

  const canCreate = hasModulePermission(rbacPermissions, effectiveRole, 'Contacts', 'create');
  const canEdit = hasModulePermission(rbacPermissions, effectiveRole, 'Contacts', 'edit');
  const canDelete = hasModulePermission(rbacPermissions, effectiveRole, 'Contacts', 'delete');
  const canConvertLead = hasModulePermission(rbacPermissions, effectiveRole, 'Leads', 'create');
  const canConvertClient = hasModulePermission(rbacPermissions, effectiveRole, 'Contacts', 'edit');

  const [contacts, setContacts] = useState<ContactRecord[]>([]);
  const [companiesData, setCompaniesData] = useState<any[]>([]);
  const [employeeOptions, setEmployeeOptions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Navigation & Filter states
  const [workspaceMode, setWorkspaceMode] = useState<ContactWorkspaceMode>('directory');
  const [statusTab, setStatusTab] = useState<ContactStatusTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [sortOption, setSortOption] = useState<ContactSortOption>('newest');

  const [statusFilter, setStatusFilter] = useState('All');
  const [serviceFilter, setServiceFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [scheduledDateFilter, setScheduledDateFilter] = useState('');
  const [submissionDateFilter, setSubmissionDateFilter] = useState('');

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Drawers & Modals
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
  const [messageModalContact, setMessageModalContact] = useState<ContactRecord | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<ContactRecord | null>(null);
  const [savingContact, setSavingContact] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ContactRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [convertState, setConvertState] = useState<{
    contact: ContactRecord;
    target: 'lead' | 'client';
  } | null>(null);
  const [converting, setConverting] = useState(false);

  const [csvImportOpen, setCsvImportOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const fetchContacts = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setLoading(true);
        const res = await api.get('/crm/contacts');
        const list = Array.isArray(res.data?.data) ? res.data.data : [];
        setContacts(list.map((c: any, idx: number) => mapContactFromApi(c, idx)));
      } catch (err) {
        console.error('Failed to fetch contacts:', err);
        if (!silent) showToast('Failed to fetch contacts', 'error');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [showToast]
  );

  const fetchCompanies = useCallback(async () => {
    try {
      const res = await api.get('/crm/companies');
      setCompaniesData(
        (res.data?.data || []).map((c: any) => ({
          id: c.id,
          name: c.name,
          industry: c.industry || 'N/A',
          employees: 0,
          revenue: c.revenue ? `₹${c.revenue}` : 'N/A',
          contacts: 0,
          deals: 0,
          location: c.website || 'N/A',
          status: 'Customer',
          color: 'var(--color-secondary)',
        }))
      );
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchEmployees = useCallback(async () => {
    try {
      const res = await api.get('/admin/employees');
      const raw = res.data?.data || res.data || [];
      if (Array.isArray(raw)) {
        const names = raw
          .map((e: any) => e.name || [e.firstName, e.lastName].filter(Boolean).join(' '))
          .filter(Boolean);
        setEmployeeOptions(Array.from(new Set([currentUserName, ...names])));
        return;
      }
    } catch {
      // Optional directory endpoint
    }
    setEmployeeOptions([currentUserName]);
  }, [currentUserName]);

  useEffect(() => {
    if (type === 'companies') {
      fetchCompanies();
      return;
    }
    fetchContacts();
    fetchEmployees();

    const interval = setInterval(() => fetchContacts(true), 20000);
    const onFocus = () => fetchContacts(true);
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [type, fetchContacts, fetchCompanies, fetchEmployees]);

  // Quick action support (+ New -> Contact)
  useEffect(() => {
    if (type !== 'contacts') return;
    if (localStorage.getItem('bms_quick_action') === 'contacts') {
      localStorage.removeItem('bms_quick_action');
      if (canCreate) {
        setEditingContact(null);
        setFormOpen(true);
      }
    }
  }, [type, canCreate]);

  const selectedContact = useMemo(
    () => contacts.find((c) => c.id === selectedContactId) || null,
    [contacts, selectedContactId]
  );

  // Dynamic services option list preserving real DB values
  const allServicesOptions = useMemo(() => {
    const set = new Set<string>(SERVICE_DOMAIN_OPTIONS);
    contacts.forEach((c) => {
      if (c.serviceDomain && c.serviceDomain !== '-') set.add(c.serviceDomain);
    });
    return Array.from(set);
  }, [contacts]);

  // Real statistics from loaded contacts
  const metrics = useMemo(() => {
    const total = contacts.length;
    const active = contacts.filter((c) => c.status === 'Active').length;
    const newSubmissions = contacts.filter((c) => c.status === 'New').length;
    const pendingFollowUps = contacts.filter(
      (c) =>
        c.status === 'Pending' ||
        getContactScheduleBucket(c) === 'today' ||
        getContactScheduleBucket(c) === 'overdue'
    ).length;
    const completed = contacts.filter((c) => c.status === 'Completed').length;
    const archived = contacts.filter((c) => c.status === 'Archived').length;
    const scheduledCount = contacts.filter((c) => Boolean(c.followUpDate || c.scheduledDateIso)).length;

    return {
      total,
      active,
      newSubmissions,
      pendingFollowUps,
      completed,
      archived,
      scheduledCount,
    };
  }, [contacts]);

  // Filtered + Sorted list
  const filteredContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = contacts.filter((c) => {
      if (statusTab === 'new' && c.status !== 'New') return false;
      if (statusTab === 'active' && c.status !== 'Active') return false;
      if (statusTab === 'pending' && c.status !== 'Pending') return false;
      if (statusTab === 'completed' && c.status !== 'Completed') return false;
      if (statusTab === 'archived' && c.status !== 'Archived') return false;

      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (serviceFilter !== 'All' && c.serviceDomain !== serviceFilter) return false;
      if (categoryFilter !== 'All' && c.category !== categoryFilter) return false;
      if (
        scheduledDateFilter &&
        !(c.followUpDate === scheduledDateFilter || c.scheduledDateIso === scheduledDateFilter)
      ) {
        return false;
      }
      if (submissionDateFilter && !String(c.createdAtIso || '').includes(submissionDateFilter)) {
        return false;
      }

      if (q) {
        const haystack = [
          c.contactCode,
          c.name,
          c.email,
          c.phone,
          c.company,
          c.serviceDomain,
          c.domain,
          c.message,
          c.notes,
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
        return new Date(b.createdAtIso || 0).getTime() - new Date(a.createdAtIso || 0).getTime();
      }
      if (sortOption === 'oldest') {
        return new Date(a.createdAtIso || 0).getTime() - new Date(b.createdAtIso || 0).getTime();
      }
      if (sortOption === 'name_asc') {
        return a.name.localeCompare(b.name);
      }
      if (sortOption === 'name_desc') {
        return b.name.localeCompare(a.name);
      }
      if (sortOption === 'scheduled_asc') {
        const at = a.followUpDate || a.scheduledDateIso || '9999-12-31';
        const bt = b.followUpDate || b.scheduledDateIso || '9999-12-31';
        return at.localeCompare(bt);
      }
      return 0;
    });

    return sorted;
  }, [
    contacts,
    searchQuery,
    statusTab,
    statusFilter,
    serviceFilter,
    categoryFilter,
    scheduledDateFilter,
    submissionDateFilter,
    sortOption,
  ]);

  useEffect(() => {
    setPage(1);
  }, [
    searchQuery,
    statusTab,
    statusFilter,
    serviceFilter,
    categoryFilter,
    scheduledDateFilter,
    submissionDateFilter,
    pageSize,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredContacts.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedContacts = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredContacts.slice(start, start + pageSize);
  }, [filteredContacts, safePage, pageSize]);

  const activeFilterChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; clear: () => void }> = [];
    if (statusTab !== 'all') chips.push({ key: 'tab', label: `Tab: ${statusTab}`, clear: () => setStatusTab('all') });
    if (statusFilter !== 'All') chips.push({ key: 'status', label: `Status: ${statusFilter}`, clear: () => setStatusFilter('All') });
    if (serviceFilter !== 'All') chips.push({ key: 'service', label: `Service: ${serviceFilter}`, clear: () => setServiceFilter('All') });
    if (categoryFilter !== 'All') chips.push({ key: 'category', label: `Category: ${categoryFilter}`, clear: () => setCategoryFilter('All') });
    if (scheduledDateFilter) chips.push({ key: 'sched', label: `Scheduled: ${scheduledDateFilter}`, clear: () => setScheduledDateFilter('') });
    if (submissionDateFilter) chips.push({ key: 'sub', label: `Submitted: ${submissionDateFilter}`, clear: () => setSubmissionDateFilter('') });
    return chips;
  }, [statusTab, statusFilter, serviceFilter, categoryFilter, scheduledDateFilter, submissionDateFilter]);

  const clearAllFilters = () => {
    setSearchQuery('');
    setStatusTab('all');
    setStatusFilter('All');
    setServiceFilter('All');
    setCategoryFilter('All');
    setScheduledDateFilter('');
    setSubmissionDateFilter('');
  };

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${label} copied to clipboard`);
    } catch {
      showToast(`Could not copy ${label.toLowerCase()}`, 'error');
    }
  };

  // CRUD Handlers
  const handleSaveContact = async (
    payload: ContactFormPayload,
    editingId: string | null,
    addAnother: boolean
  ): Promise<boolean> => {
    setSavingContact(true);
    try {
      const existing = editingId ? contacts.find((c) => c.id === editingId) : null;
      const historyEntry = {
        id: `ch-${Date.now()}`,
        action: editingId ? 'Contact Updated' : 'Contact Created',
        details: editingId
          ? `Updated details (${payload.status} • ${payload.serviceDomain})`
          : `Created contact inquiry for ${payload.serviceDomain}`,
        actor: currentUserName,
        timestamp: new Date().toISOString(),
      };
      const mergedHistory = [historyEntry, ...(existing?.history || [])];

      const apiBody: Record<string, any> = {
        firstName: payload.firstName,
        lastName: payload.lastName,
        name: `${payload.firstName} ${payload.lastName}`.trim(),
        email: payload.email,
        phone: payload.phone || undefined,
        alternatePhone: payload.alternatePhone || undefined,
        company: payload.company || undefined,
        serviceDomain: payload.serviceDomain || undefined,
        domain: payload.domain || undefined,
        category: payload.category || undefined,
        source: payload.source || undefined,
        message: payload.message || undefined,
        requirements: payload.requirements || undefined,
        scheduledDate: payload.scheduledDate || payload.followUpDate || undefined,
        followUpDate: payload.followUpDate || payload.scheduledDate || undefined,
        followUpTime: payload.followUpTime || undefined,
        followUpNotes: payload.followUpNotes || undefined,
        followUpStatus:
          payload.followUpDate || payload.scheduledDate ? 'Scheduled' : existing?.followUpStatus,
        notes: payload.notes || undefined,
        status: payload.status || 'Active',
        assigned: payload.assigned || undefined,
        history: mergedHistory,
      };

      if (editingId) {
        await api.put(`/crm/contacts/${editingId}`, apiBody);
        showToast(`Contact "${apiBody.name}" updated`);
      } else {
        await api.post('/crm/contacts', apiBody);
        showToast(`Contact "${apiBody.name}" added`);
      }

      await fetchContacts(true);
      if (!addAnother) {
        setFormOpen(false);
        setEditingContact(null);
      }
      return true;
    } catch (err: any) {
      console.error('Failed to save contact:', err);
      showToast(err?.response?.data?.message || 'Failed to save contact', 'error');
      return false;
    } finally {
      setSavingContact(false);
    }
  };

  const handleQuickUpdate = async (
    contact: ContactRecord,
    updates: Record<string, any>,
    toastMsg?: string
  ) => {
    try {
      const { _activityAction, _activityDetails, ...cleanUpdates } = updates;
      const mergedHistory = [...(cleanUpdates.history || contact.history || [])];
      if (_activityAction) {
        mergedHistory.unshift({
          id: `ch-${Date.now()}`,
          action: String(_activityAction),
          details: String(_activityDetails || ''),
          actor: currentUserName,
          timestamp: new Date().toISOString(),
        });
      }

      // Preserve required Zod contactSchema fields for PUT validation
      const body: Record<string, any> = {
        firstName: contact.firstName || contact.name.split(' ')[0] || 'Contact',
        lastName: contact.lastName || '',
        email: contact.email,
        phone: contact.phone || undefined,
        serviceDomain: contact.serviceDomain !== '-' ? contact.serviceDomain : undefined,
        status: cleanUpdates.status || contact.status,
        ...cleanUpdates,
        history: mergedHistory,
      };

      await api.put(`/crm/contacts/${contact.id}`, body);
      await fetchContacts(true);
      if (toastMsg) showToast(toastMsg);
    } catch (err: any) {
      console.error('Quick update contact failed:', err);
      showToast(err?.response?.data?.message || 'Failed to update contact', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/crm/contacts/${deleteTarget.id}`);
      if (selectedContactId === deleteTarget.id) setSelectedContactId(null);
      setContacts((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      showToast(`Contact "${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
    } catch (err: any) {
      console.error('Delete contact failed:', err);
      showToast(err?.response?.data?.message || 'Failed to delete contact', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmConvert = async (
    contact: ContactRecord,
    target: 'lead' | 'client',
    draft: {
      name: string;
      companyName: string;
      email: string;
      phone: string;
      projectType: string;
      notes: string;
    }
  ) => {
    setConverting(true);
    try {
      const emailLower = (draft.email || '').trim().toLowerCase();
      const nameLower = (draft.name || '').trim().toLowerCase();

      if (target === 'lead') {
        let matchedLead: any = null;
        try {
          const existingRes = await api.get('/crm/leads');
          const list = existingRes.data?.data || [];
          matchedLead = list.find(
            (l: any) =>
              (emailLower && String(l.email || '').trim().toLowerCase() === emailLower) ||
              (nameLower && String(l.name || '').trim().toLowerCase() === nameLower)
          );
        } catch {
          // Proceed if check fails
        }

        let leadId = matchedLead?.id;
        if (!matchedLead) {
          const leadForm = new FormData();
          leadForm.append('name', draft.name.trim());
          if (draft.companyName) leadForm.append('company', draft.companyName.trim());
          if (draft.email) leadForm.append('email', draft.email.trim());
          if (draft.phone) leadForm.append('phone', draft.phone.trim());
          leadForm.append('projectType', draft.projectType || 'General Inquiry');
          leadForm.append('type', draft.projectType || 'General Inquiry');
          leadForm.append('message', draft.notes.trim());
          leadForm.append('source', contact.source || 'CRM Contact');
          leadForm.append('status', 'NEW');
          leadForm.append('priority', 'Medium');
          const created = await api.post('/crm/leads', leadForm, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
          leadId = created.data?.data?.id || `lead-${Date.now()}`;
        }

        await handleQuickUpdate(
          contact,
          {
            convertedLeadId: leadId,
            category: 'Lead Prospect',
            _activityAction: 'Converted to Lead',
            _activityDetails: matchedLead
              ? `Linked to existing lead "${matchedLead.name || draft.name}"`
              : `Created new lead "${draft.name}"`,
          },
          matchedLead
            ? `Linked "${contact.name}" to existing Lead`
            : `"${contact.name}" converted to Lead successfully`
        );
      } else {
        let matchedClient: any = null;
        try {
          const existingRes = await api.get('/modules/clients');
          const list = existingRes.data?.data || existingRes.data || [];
          if (Array.isArray(list)) {
            matchedClient = list.find(
              (cl: any) =>
                (emailLower && String(cl.email || '').trim().toLowerCase() === emailLower) ||
                (nameLower &&
                  String(cl.name || cl.companyName || '').trim().toLowerCase() === nameLower)
            );
          }
        } catch {
          // Proceed if check fails
        }

        let clientId = matchedClient?.id || matchedClient?._id;
        if (!matchedClient) {
          const created = await api.post('/modules/clients', {
            name: draft.name.trim(),
            companyName: draft.companyName.trim() || draft.name.trim(),
            contactPerson: draft.name.trim(),
            clientType: draft.companyName ? 'Company' : 'Individual',
            email: draft.email.trim(),
            phone: draft.phone.trim(),
            status: 'Active',
            industry: draft.projectType || 'Technology',
            notes: draft.notes.trim(),
            sourceContactId: contact.id,
          });
          const resObj = created.data?.data || created.data;
          clientId = resObj?.id || resObj?._id || `cli-${Date.now()}`;
        }

        await handleQuickUpdate(
          contact,
          {
            convertedClientId: clientId,
            status: 'Completed',
            _activityAction: 'Converted to Client',
            _activityDetails: matchedClient
              ? `Linked to existing client "${matchedClient.name || draft.name}"`
              : `Created new client "${draft.name}"`,
          },
          matchedClient
            ? `Linked "${contact.name}" to existing Client`
            : `"${contact.name}" converted to Client successfully`
        );
      }

      setConvertState(null);
    } catch (err: any) {
      console.error('Conversion failed:', err);
      showToast(err?.response?.data?.message || `Failed to convert contact to ${target}`, 'error');
    } finally {
      setConverting(false);
    }
  };

  const handleImportCsvRows = async (
    rows: Array<{
      name: string;
      email: string;
      phone: string;
      serviceDomain: string;
      message: string;
    }>
  ) => {
    let created = 0;
    let failed = 0;
    for (const row of rows) {
      try {
        const parts = row.name.trim().split(/\s+/);
        await api.post('/crm/contacts', {
          firstName: parts[0] || row.name,
          lastName: parts.slice(1).join(' '),
          email: row.email,
          phone: row.phone || undefined,
          serviceDomain: row.serviceDomain || 'General Inquiry',
          message: row.message || undefined,
          source: 'CSV Import',
          status: 'New',
        });
        created++;
      } catch {
        failed++;
      }
    }
    await fetchContacts(true);
    showToast(`CSV Import complete: ${created} created`);
    return { created, failed };
  };

  const handleExportCSV = () => {
    const headers = [
      'Contact ID',
      'Name',
      'Email',
      'Mobile',
      'Service / Domain',
      'Category',
      'Message',
      'Scheduled Date',
      'Status',
      'Assigned To',
      'Submitted Date',
    ];
    const rows = filteredContacts.map((c) => [
      c.contactCode,
      c.name,
      c.email,
      c.phone,
      c.serviceDomain,
      c.category,
      c.message,
      c.followUpDate || c.scheduledDateIso || '',
      c.status,
      c.assigned,
      c.createdDateLabel,
    ]);
    exportToExcelCSV(`SR_WEBWORKS_Contacts_${new Date().toISOString().split('T')[0]}`, headers, rows);
    showToast(`Exported ${rows.length} contact(s) to CSV`);
  };

  // Preserve Companies card view if rendered via legacy type prop
  if (type === 'companies') {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
        {companiesData.map((co, i) => (
          <div
            key={co.id || i}
            className="card-hover"
            style={{
              background: 'var(--bg-card)',
              borderRadius: 16,
              border: '1px solid var(--border-color)',
              padding: 20,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, marginBottom: 16 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  background: `linear-gradient(135deg, ${co.color}, ${co.color}88)`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--bg-card)',
                  fontSize: 16,
                  fontWeight: 800,
                }}
              >
                {co.name.charAt(0)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>{co.name}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{co.industry}</div>
              </div>
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>{co.location}</div>
          </div>
        ))}
      </div>
    );
  }

  const kpiCards: Array<{
    id: string;
    label: string;
    value: number;
    desc: string;
    icon: React.ReactNode;
    active: boolean;
    onClick: () => void;
  }> = [
    {
      id: 'total',
      label: 'Total Contacts',
      value: metrics.total,
      desc: 'All stored entries',
      icon: <Users className="w-4 h-4 text-[var(--color-primary)]" />,
      active: statusTab === 'all' && statusFilter === 'All',
      onClick: () => {
        setWorkspaceMode('directory');
        clearAllFilters();
      },
    },
    {
      id: 'active',
      label: 'Active Contacts',
      value: metrics.active,
      desc: 'Engaged inquiries',
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
      active: statusTab === 'active',
      onClick: () => {
        setWorkspaceMode('directory');
        setStatusFilter('All');
        setStatusTab('active');
      },
    },
    {
      id: 'new',
      label: 'New Submissions',
      value: metrics.newSubmissions,
      desc: 'Fresh entries',
      icon: <Sparkles className="w-4 h-4 text-sky-400" />,
      active: statusTab === 'new',
      onClick: () => {
        setWorkspaceMode('directory');
        setStatusFilter('All');
        setStatusTab('new');
      },
    },
    {
      id: 'pending',
      label: 'Pending Follow-Ups',
      value: metrics.pendingFollowUps,
      desc: 'Due or pending',
      icon: <Clock className="w-4 h-4 text-amber-400" />,
      active: statusTab === 'pending',
      onClick: () => {
        setWorkspaceMode('directory');
        setStatusFilter('All');
        setStatusTab('pending');
      },
    },
    {
      id: 'completed',
      label: 'Completed Contacts',
      value: metrics.completed,
      desc: 'Resolved or closed',
      icon: <UserCheck className="w-4 h-4 text-emerald-400" />,
      active: statusTab === 'completed',
      onClick: () => {
        setWorkspaceMode('directory');
        setStatusFilter('All');
        setStatusTab('completed');
      },
    },
    {
      id: 'archived',
      label: 'Archived Contacts',
      value: metrics.archived,
      desc: 'Inactive archive',
      icon: <Archive className="w-4 h-4 text-[var(--text-tertiary)]" />,
      active: statusTab === 'archived',
      onClick: () => {
        setWorkspaceMode('directory');
        setStatusFilter('All');
        setStatusTab('archived');
      },
    },
  ];

  const segmentedTabs: Array<{ id: ContactStatusTab; label: string; count: number }> = [
    { id: 'all', label: 'All Contacts', count: metrics.total },
    { id: 'new', label: 'New Submissions', count: metrics.newSubmissions },
    { id: 'active', label: 'Active', count: metrics.active },
    { id: 'pending', label: 'Pending', count: contacts.filter((c) => c.status === 'Pending').length },
    { id: 'completed', label: 'Completed', count: metrics.completed },
    { id: 'archived', label: 'Archived', count: metrics.archived },
  ];

  return (
    <div className="space-y-4">
      {/* Compact Enterprise Page Header */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 flex items-center justify-center shrink-0">
            <Contact className="w-5 h-5 text-[var(--color-primary)]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold text-[var(--text-primary)] tracking-tight m-0">
                Contact Management
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/25">
                {metrics.total} Total
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 m-0">
              Manage incoming inquiries, customer communication, contact records and follow-up activities from one centralized workspace.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canCreate && (
            <button
              type="button"
              onClick={() => setCsvImportOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Import CSV
            </button>
          )}

          <button
            type="button"
            onClick={handleExportCSV}
            disabled={filteredContacts.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--hover-bg)] disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => {
              setRefreshing(true);
              fetchContacts(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[var(--color-primary)]' : ''}`}
            />
            Refresh
          </button>

          {canCreate && (
            <button
              type="button"
              onClick={() => {
                setEditingContact(null);
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-bold shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add New Contact
            </button>
          )}
        </div>
      </div>

      {/* 6 Clickable Contact Overview Summary Cards */}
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
              {card.desc}
            </div>
          </button>
        ))}
      </div>

      {/* Workspace Mode & Segmented Status Navigation */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-center gap-1 bg-[var(--bg-elevated)] border border-[var(--border-color)] rounded-xl p-1 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => setWorkspaceMode('directory')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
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
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
              workspaceMode === 'followups'
                ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            Follow-Ups ({metrics.scheduledCount})
          </button>
          <button
            type="button"
            onClick={() => setWorkspaceMode('analytics')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
              workspaceMode === 'analytics'
                ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            Analytics
          </button>
        </div>

        {workspaceMode === 'directory' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {segmentedTabs.map((tab) => {
              const active = statusTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap cursor-pointer ${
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

      {/* Search, Advanced Filters & Sort Bar */}
      {workspaceMode !== 'analytics' && (
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3.5 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Enter name, email, mobile, service, domain, message keyword, or contact ID..."
                className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--color-primary)]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowFilters((p) => !p)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                  showFilters || activeFilterChips.length > 0
                    ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary)]'
                    : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-primary)]'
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
                onChange={(e) => setSortOption(e.target.value as ContactSortOption)}
                aria-label="Sort contacts"
                className="px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
              >
                <option value="newest">Select Sort: Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="name_asc">Name A–Z</option>
                <option value="name_desc">Name Z–A</option>
                <option value="scheduled_asc">Upcoming Scheduled Date</option>
              </select>
            </div>
          </div>

          {showFilters && (
            <div className="pt-3 border-t border-[var(--border-color)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1">
                  Contact Status
                </label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                >
                  <option value="All">Select Status (All)</option>
                  {CONTACT_STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1">
                  Service / Domain
                </label>
                <select
                  value={serviceFilter}
                  onChange={(e) => setServiceFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                >
                  <option value="All">Select Service / Domain (All)</option>
                  {allServicesOptions.map((svc) => (
                    <option key={svc} value={svc}>
                      {svc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1">
                  Category
                </label>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                >
                  <option value="All">Select Category (All)</option>
                  {CONTACT_CATEGORY_OPTIONS.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1">
                  Scheduled Date
                </label>
                <DatePickerField
                  value={scheduledDateFilter}
                  onChange={setScheduledDateFilter}
                  placeholder="Enter scheduled date"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1">
                  Submission Date
                </label>
                <DatePickerField
                  value={submissionDateFilter}
                  onChange={setSubmissionDateFilter}
                  placeholder="Enter submission date"
                />
              </div>
            </div>
          )}

          {/* Active filter chips & match count */}
          {(activeFilterChips.length > 0 || searchQuery.trim()) && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[var(--text-tertiary)] font-semibold">
                  Showing {filteredContacts.length} result(s):
                </span>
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
              </div>
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-semibold underline cursor-pointer"
              >
                Clear All Filters
              </button>
            </div>
          )}
        </div>
      )}

      {/* Workspace Content Views */}
      {loading ? (
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-3">
          {[1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="h-12 rounded-xl bg-[var(--bg-elevated)] animate-pulse border border-[var(--border-color)]"
            />
          ))}
        </div>
      ) : workspaceMode === 'followups' ? (
        <ContactFollowUpsPanel
          contacts={filteredContacts}
          canEdit={canEdit}
          onSelectContact={(c) => setSelectedContactId(c.id)}
          onReschedule={(c) => {
            setEditingContact(c);
            setFormOpen(true);
          }}
          onMarkCompleted={(c) =>
            handleQuickUpdate(
              c,
              {
                followUpStatus: 'Completed',
                status: 'Completed',
                _activityAction: 'Follow-Up Completed',
                _activityDetails: 'Marked scheduled contact activity completed',
              },
              `Contact "${c.name}" marked completed`
            )
          }
        />
      ) : workspaceMode === 'analytics' ? (
        <ContactAnalyticsPanel contacts={contacts} />
      ) : (
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] overflow-hidden">
          {filteredContacts.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-center mx-auto text-[var(--text-tertiary)]">
                <Contact className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">
                  {contacts.length === 0
                    ? 'No contacts available yet.'
                    : 'No contacts match your search.'}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1 m-0">
                  {contacts.length === 0
                    ? 'Add a new contact record or wait for incoming website inquiries.'
                    : 'Try adjusting active filters or clearing your search query.'}
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 pt-1">
                {activeFilterChips.length > 0 || searchQuery.trim() ? (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                  >
                    Clear Filters
                  </button>
                ) : null}
                {canCreate && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingContact(null);
                      setFormOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add New Contact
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
                      <th className="py-3.5 px-4">Contact Info</th>
                      <th className="py-3.5 px-3">Email</th>
                      <th className="py-3.5 px-3">Mobile</th>
                      <th className="py-3.5 px-3">Service / Domain</th>
                      <th className="py-3.5 px-3">Message Preview</th>
                      <th className="py-3.5 px-3">Scheduled Date</th>
                      <th className="py-3.5 px-3">Status</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-color)] text-xs">
                    {paginatedContacts.map((c) => {
                      const bucket = getContactScheduleBucket(c);
                      return (
                        <tr
                          key={c.id}
                          onClick={() => setSelectedContactId(c.id)}
                          className="hover:bg-[var(--hover-bg)] transition-colors cursor-pointer group"
                        >
                          {/* Contact Information */}
                          <td className="py-3.5 px-4 align-top">
                            <div className="flex items-start gap-2.5 min-w-[180px]">
                              <div className="w-9 h-9 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 flex items-center justify-center text-xs font-bold text-[var(--color-primary)] shrink-0">
                                {getInitials(c.name)}
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-[var(--text-primary)] group-hover:text-[var(--color-primary)] truncate max-w-[165px]">
                                  {c.name}
                                </div>
                                <div className="text-[10px] text-[var(--text-tertiary)] mt-0.5 flex items-center gap-1.5">
                                  <span className="font-mono">{c.contactCode}</span>
                                  <span>•</span>
                                  <span>{c.createdDateLabel}</span>
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Email */}
                          <td
                            className="py-3.5 px-3 align-top"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {c.email ? (
                              <div className="flex items-center gap-1.5 max-w-[195px]">
                                <a
                                  href={`mailto:${c.email}`}
                                  className="text-[var(--text-primary)] hover:text-[var(--color-primary)] truncate"
                                  title={c.email}
                                >
                                  {c.email}
                                </a>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(c.email, 'Email')}
                                  className="p-1 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] shrink-0 cursor-pointer"
                                  title="Copy Email"
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <span className="text-[var(--text-tertiary)]">—</span>
                            )}
                          </td>

                          {/* Mobile */}
                          <td
                            className="py-3.5 px-3 align-top"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {c.phone ? (
                              <div className="flex items-center gap-1.5 whitespace-nowrap">
                                <a
                                  href={`tel:${c.phone}`}
                                  className="text-[var(--text-secondary)] hover:text-[var(--color-primary)] flex items-center gap-1"
                                >
                                  <Phone className="w-3 h-3 shrink-0" />
                                  {c.phone}
                                </a>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(c.phone, 'Mobile number')}
                                  className="p-1 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
                                  title="Copy Mobile"
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <span className="text-[var(--text-tertiary)]">—</span>
                            )}
                          </td>

                          {/* Service / Domain */}
                          <td className="py-3.5 px-3 align-top">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[11px] font-semibold text-[var(--text-primary)] max-w-[175px] truncate">
                              <Briefcase className="w-3 h-3 text-[var(--color-primary)] shrink-0" />
                              <span className="truncate">{c.serviceDomain}</span>
                            </span>
                          </td>

                          {/* Message Preview */}
                          <td
                            className="py-3.5 px-3 align-top"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {c.message ? (
                              <div className="max-w-[205px] space-y-1">
                                <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2 m-0">
                                  {c.message}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => setMessageModalContact(c)}
                                  className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--color-primary)] hover:underline cursor-pointer"
                                >
                                  <MessageSquare className="w-3 h-3" /> View Message
                                </button>
                              </div>
                            ) : (
                              <span className="text-[11px] text-[var(--text-tertiary)]">No message</span>
                            )}
                          </td>

                          {/* Scheduled Date */}
                          <td className="py-3.5 px-3 align-top whitespace-nowrap">
                            <div
                              className={`text-xs font-medium ${
                                bucket === 'overdue'
                                  ? 'text-rose-400 font-semibold'
                                  : bucket === 'today'
                                  ? 'text-amber-400 font-semibold'
                                  : 'text-[var(--text-secondary)]'
                              }`}
                            >
                              {c.scheduledDateLabel}
                              {bucket === 'overdue' && (
                                <span className="block text-[10px] text-rose-400">Overdue</span>
                              )}
                              {bucket === 'today' && (
                                <span className="block text-[10px] text-amber-400">Due Today</span>
                              )}
                            </div>
                          </td>

                          {/* Status */}
                          <td className="py-3.5 px-3 align-top">
                            <span
                              className={`inline-flex px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${contactStatusBadgeClasses(
                                c.status
                              )}`}
                            >
                              {c.status}
                            </span>
                          </td>

                          {/* Actions */}
                          <td
                            className="py-3.5 px-4 align-top text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => setSelectedContactId(c.id)}
                                className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--color-primary)] cursor-pointer"
                                title="View 360° Contact Profile"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingContact(c);
                                    setFormOpen(true);
                                  }}
                                  className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                                  title="Edit Contact"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {canConvertLead && (
                                <button
                                  type="button"
                                  onClick={() => setConvertState({ contact: c, target: 'lead' })}
                                  className="p-1.5 rounded-lg bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-[var(--color-primary)] hover:opacity-90 cursor-pointer"
                                  title="Convert to Lead"
                                >
                                  <Target className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(c)}
                                  className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                                  title="Delete Contact"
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
                {paginatedContacts.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => setSelectedContactId(c.id)}
                    className="p-4 space-y-2.5 hover:bg-[var(--hover-bg)] cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-[var(--color-primary-soft)] flex items-center justify-center text-xs font-bold text-[var(--color-primary)] shrink-0">
                          {getInitials(c.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-[var(--text-primary)] truncate">
                            {c.name}
                          </div>
                          <div className="text-[11px] text-[var(--text-secondary)] truncate">
                            {c.contactCode} • {c.serviceDomain}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${contactStatusBadgeClasses(
                          c.status
                        )}`}
                      >
                        {c.status}
                      </span>
                    </div>

                    <div className="text-[11px] text-[var(--text-secondary)] space-y-1">
                      <div className="truncate">{c.email || '—'}</div>
                      <div className="flex justify-between">
                        <span>{c.phone || '—'}</span>
                        <span>{c.scheduledDateLabel}</span>
                      </div>
                      {c.message && <p className="line-clamp-2 text-[var(--text-primary)] m-0">{c.message}</p>}
                    </div>

                    <div
                      className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-color)]"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {c.message && (
                        <button
                          type="button"
                          onClick={() => setMessageModalContact(c)}
                          className="px-2.5 py-1 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[11px] font-semibold"
                        >
                          Message
                        </button>
                      )}
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingContact(c);
                            setFormOpen(true);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[11px] font-semibold text-[var(--text-primary)]"
                        >
                          Edit
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(c)}
                          className="px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-400 text-[11px] font-semibold"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination Footer */}
              <div className="px-4 py-3 bg-[var(--bg-elevated)] border-t border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                  <span>
                    Showing{' '}
                    <strong className="text-[var(--text-primary)]">
                      {(safePage - 1) * pageSize + 1}–
                      {Math.min(safePage * pageSize, filteredContacts.length)}
                    </strong>{' '}
                    of <strong className="text-[var(--text-primary)]">{filteredContacts.length}</strong> contacts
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

      {/* Contact 360° Profile Slide-Over Drawer */}
      <ContactProfileDrawer
        contact={selectedContact}
        canEdit={canEdit}
        canDelete={canDelete}
        canConvertLead={canConvertLead}
        canConvertClient={canConvertClient}
        onClose={() => setSelectedContactId(null)}
        onEdit={(c) => {
          setEditingContact(c);
          setFormOpen(true);
        }}
        onDelete={(c) => setDeleteTarget(c)}
        onCopy={handleCopy}
        onQuickUpdate={handleQuickUpdate}
        onOpenConvert={(c, target) => setConvertState({ contact: c, target })}
      />

      {/* Full Message Reader Modal */}
      <ContactMessageModal
        contact={messageModalContact}
        onClose={() => setMessageModalContact(null)}
      />

      {/* Add / Edit Contact Form Modal */}
      <ContactFormModal
        open={formOpen}
        editingContact={editingContact}
        currentUserName={currentUserName}
        employeeOptions={employeeOptions}
        saving={savingContact}
        onClose={() => {
          setFormOpen(false);
          setEditingContact(null);
        }}
        onSave={handleSaveContact}
      />

      {/* Controlled Lead / Client Conversion Modal */}
      <ContactConversionModal
        contact={convertState?.contact || null}
        target={convertState?.target || 'lead'}
        converting={converting}
        onClose={() => setConvertState(null)}
        onConfirm={handleConfirmConvert}
      />

      {/* Real CSV Import Modal */}
      <ContactCsvImportModal
        open={csvImportOpen}
        existingEmails={new Set(contacts.map((c) => c.email.trim().toLowerCase()).filter(Boolean))}
        onClose={() => setCsvImportOpen(false)}
        onImportRows={handleImportCsvRows}
      />

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <ModalPortal>
          <div
            {...backdropCloseProps(() => setDeleteTarget(null))}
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
                  <h3 className="text-base font-bold text-[var(--text-primary)] m-0">
                    Delete Contact?
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-1 m-0">
                    Are you sure you want to delete{' '}
                    <strong className="text-[var(--text-primary)]">{deleteTarget.name}</strong>? This
                    action cannot be undone.
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  {deleting ? 'Deleting...' : 'Delete Contact'}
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
}
