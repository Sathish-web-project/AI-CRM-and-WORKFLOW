import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Briefcase,
  Plus,
  Search,
  Sparkles,
  Star,
  Clock,
  X,
  Edit3,
  Trash2,
  GitCompare,
  Send,
  LayoutGrid,
  List as ListIcon,
  Copy,
  Power,
  Eye,
  Download,
  Printer,
  FolderPlus,
  DollarSign,
  FileText,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal';
import api from '../utils/api';
import { exportToExcelCSV, formatINR, printDocumentHTML, resolveMediaUrl } from '../utils/rbac';
import type { Page } from '../App';
import {
  AIRecommendationMatch,
  PRICING_MODELS,
  ProposalStatus,
  SERVICE_STATUSES,
  ServiceActivityItem,
  ServiceCategoryItem,
  ServiceItem,
  ServicePackageItem,
  ServiceProposalItem,
} from '../components/services/serviceTypes';
import ServicesOverviewPanel from '../components/services/ServicesOverviewPanel';
import ServiceFormModal from '../components/services/ServiceFormModal';
import ServiceDetailModal from '../components/services/ServiceDetailModal';
import {
  AIServiceAssistantModal,
  CategoryFormModal,
  PackageFormModal,
  ProposalFormModal,
  ServiceCategoriesView,
  ServiceInquiriesView,
  ServicePortfolioShowcaseView,
  ServicePricingPackagesView,
  ServiceProposalsView,
} from '../components/services/ServicesWorkflowModalsAndTabs';

type ServicesMainTab =
  | 'overview'
  | 'all'
  | 'categories'
  | 'pricing'
  | 'inquiries'
  | 'proposals'
  | 'portfolio';

type SortOption = 'updated_desc' | 'created_desc' | 'name_asc' | 'price_asc' | 'price_desc';

export default function Services({ onNavigate }: { onNavigate?: (page: Page) => void }) {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [categories, setCategories] = useState<ServiceCategoryItem[]>([]);
  const [packages, setPackages] = useState<ServicePackageItem[]>([]);
  const [proposals, setProposals] = useState<ServiceProposalItem[]>([]);
  const [activities, setActivities] = useState<ServiceActivityItem[]>([]);
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [deals, setDeals] = useState<any[]>([]);
  const [portfolio, setPortfolio] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<ServicesMainTab>('overview');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [pricingFilter, setPricingFilter] = useState('All');
  const [featuredFilter, setFeaturedFilter] = useState<'all' | 'featured' | 'standard'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('updated_desc');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 6;

  // Comparison
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);

  // Modals
  const [serviceFormOpen, setServiceFormOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [detailService, setDetailService] = useState<ServiceItem | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    type: 'service' | 'category' | 'package' | 'proposal';
    id: string;
    label: string;
  } | null>(null);

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<ServiceCategoryItem | null>(null);

  const [pkgModalOpen, setPkgModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState<ServicePackageItem | null>(null);

  const [proposalModalOpen, setProposalModalOpen] = useState(false);
  const [editingProposal, setEditingProposal] = useState<ServiceProposalItem | null>(null);
  const [proposalPreset, setProposalPreset] = useState<Partial<ServiceProposalItem> | null>(null);
  const [emailingProposalId, setEmailingProposalId] = useState<string | null>(null);

  // Service Enquiry Modal
  const [enquiryModalOpen, setEnquiryModalOpen] = useState(false);
  const [enquiryService, setEnquiryService] = useState<ServiceItem | null>(null);
  const [enqClientName, setEnqClientName] = useState('');
  const [enqEmail, setEnqEmail] = useState('');
  const [enqNotes, setEnqNotes] = useState('');

  // AI Service Assistant Modal
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiInitialReq, setAiInitialReq] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNarrative, setAiNarrative] = useState('');
  const [aiMatches, setAiMatches] = useState<AIRecommendationMatch[]>([]);

  // Toast
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const showToast = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ type, msg });
    window.setTimeout(() => setToast(null), 4000);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [srvR, catR, pkgR, propR, actR, leadR, dealR, portR] = await Promise.allSettled([
        api.get('/modules/services'),
        api.get('/modules/service-categories'),
        api.get('/modules/service-packages'),
        api.get('/modules/service-proposals'),
        api.get('/modules/service-activities'),
        api.get('/crm/leads'),
        api.get('/modules/deals'),
        api.get('/modules/portfolio'),
      ]);

      if (srvR.status === 'fulfilled') setServices(srvR.value.data?.data || []);
      if (catR.status === 'fulfilled') setCategories(catR.value.data?.data || []);
      if (pkgR.status === 'fulfilled') setPackages(pkgR.value.data?.data || []);
      if (propR.status === 'fulfilled') setProposals(propR.value.data?.data || []);
      if (actR.status === 'fulfilled') setActivities(actR.value.data?.data || []);
      if (leadR.status === 'fulfilled') setInquiries(leadR.value.data?.data || []);
      if (dealR.status === 'fulfilled') setDeals(dealR.value.data?.data || []);
      if (portR.status === 'fulfilled') setPortfolio(portR.value.data?.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Filtering & Sorting for Catalog
  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = services.filter((s) => {
      if (categoryFilter !== 'All' && s.category !== categoryFilter) return false;
      if (statusFilter !== 'All' && s.status !== statusFilter) return false;
      if (pricingFilter !== 'All' && s.pricingModel !== pricingFilter) return false;
      if (featuredFilter === 'featured' && !s.featured) return false;
      if (featuredFilter === 'standard' && s.featured) return false;
      if (q) {
        const text = `${s.serviceCode} ${s.name} ${s.category} ${s.shortDescription} ${(s.technologies || []).join(' ')} ${(s.tags || []).join(' ')}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name);
      if (sortBy === 'price_asc') return (Number(a.startingPrice) || 0) - (Number(b.startingPrice) || 0);
      if (sortBy === 'price_desc') return (Number(b.startingPrice) || 0) - (Number(a.startingPrice) || 0);
      if (sortBy === 'created_desc') return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
      return String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || ''));
    });
    return sorted;
  }, [services, categoryFilter, statusFilter, pricingFilter, featuredFilter, searchQuery, sortBy]);

  useEffect(() => {
    setCurrentPage(1);
  }, [categoryFilter, statusFilter, pricingFilter, featuredFilter, searchQuery, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredServices.length / pageSize));
  const paginatedServices = useMemo(() => {
    const startIdx = (currentPage - 1) * pageSize;
    return filteredServices.slice(startIdx, startIdx + pageSize);
  }, [filteredServices, currentPage]);

  // CRUD Handlers
  const handleSaveService = async (
    payload: Partial<ServiceItem>,
    imageFile: File | null,
    editingId?: string
  ) => {
    let saved: any;
    if (editingId) {
      const res = await api.put(`/modules/services/${editingId}`, payload);
      saved = res.data?.data;
      showToast(`Updated "${payload.name}".`);
    } else {
      const res = await api.post('/modules/services', payload);
      saved = res.data?.data;
      showToast(`Saved service "${payload.name}".`);
    }
    if (imageFile && saved?.id) {
      const fd = new FormData();
      fd.append('image', imageFile);
      await api.post(`/modules/services/${saved.id}/image`, fd, {
        headers: { 'Content-Type': undefined },
      });
    }
    setServiceFormOpen(false);
    setEditingService(null);
    await loadAll();
  };

  const handleDuplicateService = async (srv: ServiceItem) => {
    const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = srv;
    await api.post('/modules/services', {
      ...rest,
      serviceCode: `SRV-${Math.floor(1000 + Math.random() * 9000)}`,
      name: `${srv.name} (Copy)`,
      status: 'Draft',
      featured: false,
    });
    showToast(`Duplicated "${srv.name}" as Draft.`);
    await loadAll();
  };

  const handleToggleFeatured = async (srv: ServiceItem) => {
    await api.put(`/modules/services/${srv.id}`, { featured: !srv.featured });
    showToast(`${srv.name} ${srv.featured ? 'removed from Featured' : 'marked Featured'}.`);
    await loadAll();
  };

  const handleToggleActive = async (srv: ServiceItem) => {
    const nextStatus = srv.status === 'Active' ? 'Inactive' : 'Active';
    await api.put(`/modules/services/${srv.id}`, { status: nextStatus });
    showToast(`${srv.name} set to ${nextStatus}.`);
    await loadAll();
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return;
    if (deleteConfirm.type === 'service') await api.delete(`/modules/services/${deleteConfirm.id}`);
    if (deleteConfirm.type === 'category') await api.delete(`/modules/service-categories/${deleteConfirm.id}`);
    if (deleteConfirm.type === 'package') await api.delete(`/modules/service-packages/${deleteConfirm.id}`);
    if (deleteConfirm.type === 'proposal') await api.delete(`/modules/service-proposals/${deleteConfirm.id}`);
    showToast(`Deleted "${deleteConfirm.label}".`);
    setDeleteConfirm(null);
    await loadAll();
  };

  const handleSaveCategory = async (data: Partial<ServiceCategoryItem>, id?: string) => {
    if (id) await api.put(`/modules/service-categories/${id}`, data);
    else await api.post('/modules/service-categories', data);
    showToast(id ? 'Category updated.' : 'Category created.');
    await loadAll();
  };

  const handleSavePackage = async (data: Partial<ServicePackageItem>, id?: string) => {
    if (id) await api.put(`/modules/service-packages/${id}`, data);
    else await api.post('/modules/service-packages', data);
    showToast(id ? 'Package updated.' : 'Service package created.');
    await loadAll();
  };

  const handleSaveProposal = async (
    data: Partial<ServiceProposalItem>,
    id?: string
  ): Promise<ServiceProposalItem | null> => {
    const res = id
      ? await api.put(`/modules/service-proposals/${id}`, data)
      : await api.post('/modules/service-proposals', data);
    const saved = (res.data?.data as ServiceProposalItem) || null;
    showToast(id ? 'Proposal updated.' : 'Proposal created.');
    await loadAll();
    return saved;
  };

  const handleEmailProposal = async (prop: ServiceProposalItem) => {
    if (!prop.clientEmail || !prop.clientEmail.trim()) {
      showToast('Please add a valid Client Email first to send via Gmail.', 'error');
      setEditingProposal(prop);
      setProposalPreset(null);
      setProposalModalOpen(true);
      return;
    }
    setEmailingProposalId(prop.id);
    try {
      const res = await api.post(`/modules/service-proposals/${prop.id}/send-email`, {
        clientEmail: prop.clientEmail.trim(),
      });
      const emailResult = res.data?.data?.emailResult;
      if (emailResult?.sent) {
        showToast(`Quotation ${prop.proposalNumber} emailed to ${prop.clientEmail} via Gmail!`);
      } else {
        if (emailResult?.gmailComposeUrl) {
          window.open(emailResult.gmailComposeUrl, '_blank', 'noopener,noreferrer');
        }
        showToast(
          emailResult?.reason === 'SMTP_NOT_CONFIGURED'
            ? 'Opening Gmail Compose draft (configure Gmail SMTP in Settings -> Integrations for direct sending).'
            : 'SMTP unavailable; opened Gmail Compose draft instead.'
        );
      }
      await loadAll();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to email quotation.', 'error');
    } finally {
      setEmailingProposalId(null);
    }
  };

  const handleUpdateProposalStatus = async (prop: ServiceProposalItem, status: ProposalStatus) => {
    await api.put(`/modules/service-proposals/${prop.id}`, { status });
    showToast(`Proposal ${prop.proposalNumber} marked ${status}.`);
    await loadAll();
  };

  const handleConvertProposal = async (prop: ServiceProposalItem) => {
    try {
      await api.post(`/modules/service-proposals/${prop.id}/convert`, {
        createPipelineDeal: true,
        createProject: true,
        createClient: true,
      });
      showToast(`Accepted ${prop.proposalNumber} & created linked Sales Pipeline Deal + Active Project!`);
      await loadAll();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to convert proposal.', 'error');
    }
  };

  const handleSubmitEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enqClientName.trim()) return;
    await api.post('/crm/leads', {
      title: enquiryService ? `${enquiryService.name} Inquiry` : 'General Service Inquiry',
      name: enqClientName.trim(),
      email: enqEmail.trim(),
      company: enqClientName.trim(),
      projectType: enquiryService?.category || categories[0]?.name || 'Business Solutions',
      notes: enquiryService
        ? `Service: ${enquiryService.name} (${enquiryService.serviceCode})\n${enqNotes}`
        : enqNotes,
      status: 'New',
      source: 'Service Catalog',
    });
    setEnquiryModalOpen(false);
    setEnquiryService(null);
    setEnqClientName('');
    setEnqEmail('');
    setEnqNotes('');
    showToast('Client service inquiry saved & linked to Leads!');
    await loadAll();
  };

  const handleRunAIAnalysis = async (requirement: string, mode: 'recommend' | 'proposal') => {
    setAiLoading(true);
    try {
      const topService = services[0];
      const res = await api.post('/modules/services/ai-assist', {
        mode,
        requirement,
        serviceName: topService?.name,
        category: topService?.category,
        startingPrice: topService?.startingPrice,
        technologies: topService?.technologies,
        estimatedDuration: topService?.estimatedDuration,
        deliverables: topService?.deliverables,
      });
      const d = res.data?.data;
      setAiNarrative(d?.recommendation || d?.proposal || 'Analysis completed.');
      setAiMatches(Array.isArray(d?.recommendations) ? d.recommendations : []);
    } finally {
      setAiLoading(false);
    }
  };

  const handleExportCSV = () => {
    exportToExcelCSV(
      `sr-webworks-services-catalog-${new Date().toISOString().slice(0, 10)}`,
      ['Service Code', 'Name', 'Category', 'Pricing Model', 'Starting Price (INR)', 'Duration', 'Status', 'Featured'],
      services.map((s) => [
        s.serviceCode,
        s.name,
        s.category,
        s.pricingModel,
        s.startingPrice,
        s.estimatedDuration,
        s.status,
        s.featured ? 'Yes' : 'No',
      ])
    );
    showToast('Services Catalog CSV exported.');
  };

  const handleExportPDF = () => {
    printDocumentHTML(
      'SR WEBWORKS — Services Catalog & Proposals Report',
      `<div class="header">
        <div><div class="brand">SR WEBWORKS — Services Catalog &amp; Management</div><div>Catalog, Inquiries &amp; Proposals Report</div></div>
        <div class="meta">Generated: ${new Date().toLocaleString()}<br/>Services: ${services.length} • Proposals: ${proposals.length}</div>
      </div>
      <h3>Service Offerings (${services.length})</h3>
      <table>
        <thead><tr><th>Code</th><th>Service Name</th><th>Category</th><th>Pricing</th><th>Duration</th><th>Status</th></tr></thead>
        <tbody>
          ${services.map((s) => `<tr><td>${s.serviceCode}</td><td>${s.name}</td><td>${s.category}</td><td>${formatINR(s.startingPrice)} (${s.pricingModel})</td><td>${s.estimatedDuration}</td><td>${s.status}</td></tr>`).join('')}
        </tbody>
      </table>`
    );
  };

  const mainTabs: Array<{ id: ServicesMainTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'all', label: `All Services (${services.length})` },
    { id: 'categories', label: `Categories (${categories.length})` },
    { id: 'pricing', label: `Pricing & Packages (${packages.length})` },
    { id: 'inquiries', label: `Inquiries (${inquiries.length})` },
    { id: 'proposals', label: `Proposals (${proposals.length})` },
    { id: 'portfolio', label: `Portfolio (${portfolio.length})` },
  ];

  return (
    <div className="space-y-6 animate-slide-up pb-12">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-[9998] px-4 py-3 rounded-xl shadow-2xl border text-xs font-semibold flex items-center gap-2 ${
            toast.type === 'error'
              ? 'bg-rose-950/95 border-rose-500/40 text-rose-100'
              : 'bg-[var(--bg-card)] border-[var(--color-primary)]/40 text-[var(--text-primary)]'
          }`}
        >
          {toast.type === 'error' ? <AlertTriangle className="w-4 h-4 text-rose-400" /> : <CheckCircle2 className="w-4 h-4 text-[var(--color-success)]" />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Header */}
      <div className="crm-card p-5 sm:p-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-premium flex items-center justify-center shadow-[var(--shadow-sm)] shrink-0">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] tracking-tight m-0">
              Services Catalog &amp; Management
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5 mb-0">
              Manage company offerings, pricing, customer inquiries, proposals, and service performance.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setEditingService(null);
              setServiceFormOpen(true);
            }}
            className="crm-btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Add Service
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingCat(null);
              setCatModalOpen(true);
            }}
            className="crm-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5"
          >
            <FolderPlus className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Add Category
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pricing')}
            className="crm-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5"
          >
            <DollarSign className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Manage Pricing
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingProposal(null);
              setProposalPreset(null);
              setProposalModalOpen(true);
            }}
            className="crm-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5"
          >
            <FileText className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Create Proposal
          </button>
          <button
            type="button"
            onClick={() => {
              setAiInitialReq('');
              setAiNarrative('');
              setAiMatches([]);
              setAiModalOpen(true);
            }}
            className="crm-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5 border-[var(--color-primary)]/40 text-[var(--color-primary)]"
          >
            <Sparkles className="w-3.5 h-3.5" /> AI Service Assistant
          </button>
          <button type="button" onClick={handleExportCSV} className="crm-btn-secondary px-2.5 py-2 text-xs inline-flex items-center gap-1" title="Export CSV">
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button type="button" onClick={handleExportPDF} className="crm-btn-secondary px-2.5 py-2 text-xs inline-flex items-center gap-1" title="Export Report PDF">
            <Printer className="w-3.5 h-3.5" /> Report
          </button>
          {compareIds.length >= 2 && (
            <button type="button" onClick={() => setShowCompare(true)} className="crm-btn-primary px-3 py-2 text-xs inline-flex items-center gap-1">
              <GitCompare className="w-3.5 h-3.5" /> Compare ({compareIds.length})
            </button>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--border-color)] pb-3">
        {mainTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-all ${
              activeTab === t.id
                ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/40'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Main Content */}
      {loading ? (
        <div className="crm-card p-12 text-center text-xs text-[var(--text-secondary)]">
          Loading Services Catalog &amp; Analytics...
        </div>
      ) : activeTab === 'overview' ? (
        <ServicesOverviewPanel
          services={services}
          categories={categories}
          proposals={proposals}
          activities={activities}
          inquiries={inquiries}
          deals={deals}
          onSelectService={(srv) => setDetailService(srv)}
          onJumpTab={(t) => setActiveTab(t as ServicesMainTab)}
        />
      ) : activeTab === 'categories' ? (
        <ServiceCategoriesView
          categories={categories}
          services={services}
          onAddCategory={() => {
            setEditingCat(null);
            setCatModalOpen(true);
          }}
          onEditCategory={(c) => {
            setEditingCat(c);
            setCatModalOpen(true);
          }}
          onDeleteCategory={(c) => setDeleteConfirm({ type: 'category', id: c.id, label: c.name })}
          onFilterByCategory={(catName) => {
            setCategoryFilter(catName);
            setActiveTab('all');
          }}
        />
      ) : activeTab === 'pricing' ? (
        <ServicePricingPackagesView
          services={services}
          packages={packages}
          onAddPackage={() => {
            setEditingPkg(null);
            setPkgModalOpen(true);
          }}
          onEditPackage={(pkg) => {
            setEditingPkg(pkg);
            setPkgModalOpen(true);
          }}
          onDeletePackage={(pkg) => setDeleteConfirm({ type: 'package', id: pkg.id, label: pkg.name })}
          onEnquireService={(s) => {
            setEnquiryService(s);
            setEnquiryModalOpen(true);
          }}
          onCreateProposalFromPackage={(pkg) => {
            setEditingProposal(null);
            setProposalPreset({
              title: `${pkg.serviceName} — ${pkg.name} Package`,
              serviceId: pkg.serviceId,
              serviceName: pkg.serviceName,
              packageId: pkg.id,
              packageName: pkg.name,
              amount: pkg.price,
              estimatedTimeline: `${pkg.deliveryDays} Days`,
              scopeItems: pkg.features,
            });
            setProposalModalOpen(true);
          }}
        />
      ) : activeTab === 'inquiries' ? (
        <ServiceInquiriesView
          inquiries={inquiries}
          onNewInquiry={() => {
            setEnquiryService(services[0] || null);
            setEnquiryModalOpen(true);
          }}
          onAnalyzeWithAI={(reqText) => {
            setAiInitialReq(reqText);
            setAiModalOpen(true);
            handleRunAIAnalysis(reqText, 'recommend');
          }}
          onConvertToProposal={(inq) => {
            setEditingProposal(null);
            setProposalPreset({
              title: `${inq.projectType || 'Service'} Proposal — ${inq.name || inq.title}`,
              clientName: inq.name || inq.company || '',
              clientEmail: inq.email || '',
              leadId: inq.id,
              summary: inq.notes || inq.message || '',
            });
            setProposalModalOpen(true);
          }}
          onNavigate={onNavigate}
        />
      ) : activeTab === 'proposals' ? (
        <ServiceProposalsView
          proposals={proposals}
          onCreateProposal={() => {
            setEditingProposal(null);
            setProposalPreset(null);
            setProposalModalOpen(true);
          }}
          onEditProposal={(p) => {
            setEditingProposal(p);
            setProposalPreset(null);
            setProposalModalOpen(true);
          }}
          onUpdateStatus={handleUpdateProposalStatus}
          onConvertProposal={handleConvertProposal}
          onEmailProposal={handleEmailProposal}
          emailingId={emailingProposalId}
          onDeleteProposal={(p) => setDeleteConfirm({ type: 'proposal', id: p.id, label: p.proposalNumber })}
          onNavigate={onNavigate}
        />
      ) : activeTab === 'portfolio' ? (
        <ServicePortfolioShowcaseView
          portfolio={portfolio}
          categories={categories}
          onNavigate={onNavigate}
        />
      ) : (
        /* ALL SERVICES CATALOG */
        <div className="space-y-4">
          {/* Search, Filters, Sorting, View Mode */}
          <div className="crm-card p-4 flex flex-col gap-3">
            <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[var(--text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search services, code, tags or technologies..."
                  className="w-full pl-9 pr-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                  <option value="All">Category: All</option>
                  {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                  <option value="All">Status: All</option>
                  {SERVICE_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
                <select value={pricingFilter} onChange={(e) => setPricingFilter(e.target.value)} className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                  <option value="All">Pricing: All</option>
                  {PRICING_MODELS.map((pm) => <option key={pm} value={pm}>{pm}</option>)}
                </select>
                <select value={featuredFilter} onChange={(e) => setFeaturedFilter(e.target.value as any)} className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                  <option value="all">Featured: All</option>
                  <option value="featured">Featured Only</option>
                  <option value="standard">Non-Featured</option>
                </select>
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value as SortOption)} className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                  <option value="updated_desc">Sort: Recently Updated</option>
                  <option value="created_desc">Sort: Recently Created</option>
                  <option value="name_asc">Sort: Name (A–Z)</option>
                  <option value="price_asc">Sort: Price (Low → High)</option>
                  <option value="price_desc">Sort: Price (High → Low)</option>
                </select>

                <div className="flex items-center rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    title="Grid View"
                    className={`p-1.5 rounded-lg border-none cursor-pointer ${viewMode === 'grid' ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]' : 'bg-transparent text-[var(--text-secondary)]'}`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('table')}
                    title="Table View"
                    className={`p-1.5 rounded-lg border-none cursor-pointer ${viewMode === 'table' ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]' : 'bg-transparent text-[var(--text-secondary)]'}`}
                  >
                    <ListIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {filteredServices.length === 0 ? (
            <div className="crm-card p-12 text-center space-y-3">
              <Briefcase className="w-8 h-8 text-[var(--text-tertiary)] mx-auto" />
              <div className="text-sm font-bold text-[var(--text-primary)]">No services match your filters</div>
              <p className="text-xs text-[var(--text-secondary)] m-0">
                Adjust filters or click &ldquo;Add Service&rdquo; to publish a new company service.
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditingService(null);
                  setServiceFormOpen(true);
                }}
                className="crm-btn-primary px-4 py-2 text-xs"
              >
                + Add Service
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {paginatedServices.map((srv) => {
                const compared = compareIds.includes(srv.id);
                return (
                  <div key={srv.id} className="crm-card overflow-hidden flex flex-col justify-between">
                    {srv.image && (
                      <img
                        src={resolveMediaUrl(srv.image)}
                        alt={srv.name}
                        onClick={() => setDetailService(srv)}
                        className="h-36 w-full object-cover border-b border-[var(--border-color)] cursor-pointer"
                      />
                    )}
                    <div className="p-5 space-y-3 flex-1">
                      <div className="flex justify-between items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-[var(--color-primary)]">{srv.serviceCode}</span>
                        <div className="flex items-center gap-1.5">
                          {srv.featured && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 text-[10px] font-bold">
                              <Star className="w-3 h-3 fill-amber-400" /> Featured
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              srv.status === 'Active'
                                ? 'bg-emerald-500/15 text-[var(--color-success)] border-emerald-500/30'
                                : srv.status === 'Draft'
                                  ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/30'
                                  : 'bg-rose-500/15 text-[var(--color-danger)] border-rose-500/30'
                            }`}
                          >
                            {srv.status}
                          </span>
                        </div>
                      </div>

                      <div className="cursor-pointer" onClick={() => setDetailService(srv)}>
                        <h3 className="text-base font-bold text-[var(--text-primary)] m-0 hover:text-[var(--color-primary)] transition-colors">
                          {srv.name}
                        </h3>
                        <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                          {srv.category} • {srv.pricingModel}
                        </div>
                      </div>

                      <p className="text-xs text-[var(--text-secondary)] line-clamp-2 m-0">
                        {srv.shortDescription || srv.detailedDescription}
                      </p>

                      <div className="flex flex-wrap gap-1.5">
                        {(srv.technologies || []).slice(0, 4).map((t) => (
                          <span key={t} className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[10px] text-[var(--text-secondary)] border border-[var(--border-color)]">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="px-5 py-3 border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2 text-xs bg-[var(--bg-main)]/50">
                      <div>
                        <span className="font-extrabold text-[var(--text-primary)]">{formatINR(srv.startingPrice)}</span>
                        <span className="text-[var(--text-secondary)] ml-1.5 inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {srv.estimatedDuration}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setCompareIds((prev) => (compared ? prev.filter((x) => x !== srv.id) : [...prev, srv.id]))}
                          className={`px-2 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                            compared ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary)]' : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {compared ? 'Comparing' : 'Compare'}
                        </button>
                        <button type="button" onClick={() => setDetailService(srv)} title="View Details" className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--color-primary)] bg-transparent border-none cursor-pointer">
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => { setEditingService(srv); setServiceFormOpen(true); }} title="Edit" className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-transparent border-none cursor-pointer">
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => handleDuplicateService(srv)} title="Duplicate" className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--color-primary)] bg-transparent border-none cursor-pointer">
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => handleToggleFeatured(srv)} title={srv.featured ? 'Unfeature' : 'Feature'} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-amber-400 bg-transparent border-none cursor-pointer">
                          <Star className={`w-3.5 h-3.5 ${srv.featured ? 'text-amber-400 fill-amber-400' : ''}`} />
                        </button>
                        <button type="button" onClick={() => handleToggleActive(srv)} title={srv.status === 'Active' ? 'Deactivate' : 'Activate'} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--color-success)] bg-transparent border-none cursor-pointer">
                          <Power className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => { setEnquiryService(srv); setEnquiryModalOpen(true); }} title="Log Inquiry" className="p-1.5 rounded-lg text-[var(--color-info)] bg-transparent border-none cursor-pointer">
                          <Send className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => setDeleteConfirm({ type: 'service', id: srv.id, label: srv.name })} title="Delete" className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--color-danger)] bg-transparent border-none cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="crm-card overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-color)] text-[var(--text-secondary)]">
                    <th className="py-3 px-4">Code &amp; Service</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Pricing</th>
                    <th className="py-3 px-4">Delivery</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)]">
                  {paginatedServices.map((srv) => (
                    <tr key={srv.id} className="hover:bg-[var(--bg-elevated)]/40">
                      <td className="py-3 px-4">
                        <div className="font-mono text-[11px] text-[var(--color-primary)] font-bold">{srv.serviceCode}</div>
                        <button
                          type="button"
                          onClick={() => setDetailService(srv)}
                          className="font-bold text-sm text-[var(--text-primary)] hover:text-[var(--color-primary)] bg-transparent border-none p-0 cursor-pointer text-left"
                        >
                          {srv.name}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-[var(--text-secondary)]">{srv.category}</td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-[var(--text-primary)]">{formatINR(srv.startingPrice)}</div>
                        <div className="text-[11px] text-[var(--text-secondary)]">{srv.pricingModel}</div>
                      </td>
                      <td className="py-3 px-4 text-[var(--text-secondary)]">{srv.estimatedDuration}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                          {srv.status}{srv.featured ? ' • Featured' : ''}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button type="button" onClick={() => setDetailService(srv)} title="View" className="p-1.5 text-[var(--text-secondary)] bg-transparent border-none cursor-pointer"><Eye className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => { setEditingService(srv); setServiceFormOpen(true); }} title="Edit" className="p-1.5 text-[var(--text-secondary)] bg-transparent border-none cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => handleDuplicateService(srv)} title="Duplicate" className="p-1.5 text-[var(--text-secondary)] bg-transparent border-none cursor-pointer"><Copy className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => handleToggleActive(srv)} title="Toggle Status" className="p-1.5 text-[var(--text-secondary)] bg-transparent border-none cursor-pointer"><Power className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => setDeleteConfirm({ type: 'service', id: srv.id, label: srv.name })} title="Delete" className="p-1.5 text-[var(--color-danger)] bg-transparent border-none cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {filteredServices.length > pageSize && (
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>
                Showing {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, filteredServices.length)} of {filteredServices.length} services
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="crm-btn-secondary px-3 py-1.5 text-xs disabled:opacity-40 inline-flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Prev
                </button>
                <span className="font-semibold text-[var(--text-primary)]">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="crm-btn-secondary px-3 py-1.5 text-xs disabled:opacity-40 inline-flex items-center gap-1"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Multi-Section Service Add/Edit Modal */}
      <ServiceFormModal
        open={serviceFormOpen}
        editing={editingService}
        categories={categories}
        onClose={() => {
          setServiceFormOpen(false);
          setEditingService(null);
        }}
        onSave={handleSaveService}
      />

      {/* Full Service Detail Modal */}
      <ServiceDetailModal
        service={detailService}
        packages={packages}
        proposals={proposals}
        portfolio={portfolio}
        inquiries={inquiries}
        onClose={() => setDetailService(null)}
        onEdit={(s) => {
          setDetailService(null);
          setEditingService(s);
          setServiceFormOpen(true);
        }}
        onDuplicate={async (s) => {
          setDetailService(null);
          await handleDuplicateService(s);
        }}
        onEnquire={(s) => {
          setDetailService(null);
          setEnquiryService(s);
          setEnquiryModalOpen(true);
        }}
        onCreateProposal={(s) => {
          setDetailService(null);
          setEditingProposal(null);
          setProposalPreset({
            serviceId: s.id,
            serviceName: s.name,
            title: `${s.name} Proposal`,
            amount: s.startingPrice,
            estimatedTimeline: s.estimatedDuration,
            scopeItems: s.deliverables && s.deliverables.length ? s.deliverables : s.features,
          });
          setProposalModalOpen(true);
        }}
      />

      {/* Category Modal */}
      <CategoryFormModal
        open={catModalOpen}
        editing={editingCat}
        onClose={() => setCatModalOpen(false)}
        onSave={handleSaveCategory}
      />

      {/* Package Modal */}
      <PackageFormModal
        open={pkgModalOpen}
        editing={editingPkg}
        services={services}
        onClose={() => setPkgModalOpen(false)}
        onSave={handleSavePackage}
      />

      {/* Proposal Modal */}
      <ProposalFormModal
        open={proposalModalOpen}
        editing={editingProposal}
        preset={proposalPreset}
        services={services}
        onClose={() => setProposalModalOpen(false)}
        onSave={handleSaveProposal}
        onEmailResult={(msg, type) => {
          showToast(msg, type);
          void loadAll();
        }}
      />

      {/* AI Service Assistant Modal */}
      <AIServiceAssistantModal
        open={aiModalOpen}
        initialRequirement={aiInitialReq}
        onClose={() => setAiModalOpen(false)}
        onAnalyze={handleRunAIAnalysis}
        loading={aiLoading}
        narrative={aiNarrative}
        matches={aiMatches}
        onCreateProposalForMatch={(m) => {
          setAiModalOpen(false);
          setEditingProposal(null);
          setProposalPreset({
            serviceId: m.serviceId,
            serviceName: m.name,
            title: `${m.name} Recommendation Proposal`,
            amount: m.startingPrice,
            estimatedTimeline: m.estimatedDuration,
            summary: aiInitialReq || m.reason,
          });
          setProposalModalOpen(true);
        }}
      />

      {/* Compare Services Modal */}
      {showCompare && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setShowCompare(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-4xl rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold text-[var(--text-primary)] m-0">Side-by-Side Service Comparison</h3>
                <button type="button" onClick={() => setShowCompare(false)} className="text-[var(--text-secondary)] bg-transparent border-none cursor-pointer"><X className="w-5 h-5" /></button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                {services.filter((s) => compareIds.includes(s.id)).map((s) => (
                  <div key={s.id} className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2">
                    <div className="text-sm font-bold text-[var(--text-primary)]">{s.name}</div>
                    <div className="text-[var(--color-primary)] font-bold">{formatINR(s.startingPrice)} ({s.pricingModel})</div>
                    <div className="text-[var(--text-secondary)]">Duration: {s.estimatedDuration}</div>
                    <div className="text-[var(--text-secondary)]">Tech: {(s.technologies || []).join(', ')}</div>
                    <div className="text-[var(--text-secondary)] pt-2 border-t border-[var(--border-color)]">{(s.features || []).join(' • ')}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Enquiry Modal */}
      {enquiryModalOpen && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setEnquiryModalOpen(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-base font-bold text-[var(--text-primary)] m-0">
                  Service Inquiry{enquiryService ? `: ${enquiryService.name}` : ''}
                </h3>
                <button type="button" onClick={() => setEnquiryModalOpen(false)} className="text-[var(--text-secondary)] bg-transparent border-none cursor-pointer"><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleSubmitEnquiry} className="space-y-3">
                <input required value={enqClientName} onChange={(e) => setEnqClientName(e.target.value)} placeholder="Enter client / company name" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                <input required type="email" value={enqEmail} onChange={(e) => setEnqEmail(e.target.value)} placeholder="Enter client email" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                <textarea rows={3} value={enqNotes} onChange={(e) => setEnqNotes(e.target.value)} placeholder="Enter project requirements & timeline" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                <button type="submit" className="crm-btn-primary w-full py-2.5 text-xs">Create Linked Lead Inquiry</button>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Destructive Delete Confirmation Dialog */}
      {deleteConfirm && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setDeleteConfirm(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4">
              <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Confirm Deletion</h3>
              <p className="text-xs text-[var(--text-secondary)] m-0 leading-relaxed">
                Are you sure you want to permanently remove <strong>{deleteConfirm.label}</strong>? This action cannot be undone.
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setDeleteConfirm(null)} className="crm-btn-secondary px-4 py-2 text-xs">Cancel</button>
                <button type="button" onClick={handleConfirmDelete} className="crm-btn-danger px-4 py-2 text-xs">Delete</button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
