import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  FolderKanban,
  Plus,
  Search,
  Sparkles,
  Star,
  ExternalLink,
  Code2,
  Edit3,
  Trash2,
  FolderInput,
  FileText,
  Download,
  Bell,
  LayoutGrid,
  List as ListIcon,
  Eye,
  Copy,
  Archive,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal';
import DatePickerField from '../components/DatePickerField';
import api from '../utils/api';
import { exportToExcelCSV, isAdminRole, resolveMediaUrl } from '../utils/rbac';
import { useUser } from '../UserContext';
import {
  CaseStudyItem,
  PortfolioActivityItem,
  PortfolioCategoryItem,
  PortfolioItem,
  PortfolioMainTab,
  PortfolioMediaItem,
  PortfolioNotificationItem,
  PortfolioSettingsData,
  statusBadgeClass,
} from '../components/portfolio/portfolioTypes';
import PortfolioOverviewPanel from '../components/portfolio/PortfolioOverviewPanel';
import PortfolioProjectFormModal from '../components/portfolio/PortfolioProjectFormModal';
import PortfolioDetailPreviewModal from '../components/portfolio/PortfolioDetailPreviewModal';
import {
  ArchivedProjectsView,
  DraftProjectsView,
  FeaturedProjectsView,
  PortfolioCategoriesView,
  PortfolioMediaManagerView,
  PublishedProjectsView,
} from '../components/portfolio/PortfolioSecondaryViews';
import PortfolioCaseStudiesView from '../components/portfolio/PortfolioCaseStudiesView';
import PortfolioAIAssistantView from '../components/portfolio/PortfolioAIAssistantView';
import {
  ImportCompletedProjectModal,
  PortfolioActivityCenterModal,
  PortfolioAnalyticsView,
  PortfolioSettingsView,
} from '../components/portfolio/PortfolioAnalyticsSettingsViews';

type SortOption = 'updated_desc' | 'created_desc' | 'name_asc' | 'completion_desc' | 'category_asc' | 'views_desc';

export default function Portfolio() {
  const { profile } = useUser();
  const canPublish = isAdminRole(profile?.role);
  const canEditSettings = isAdminRole(profile?.role);

  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [categories, setCategories] = useState<PortfolioCategoryItem[]>([]);
  const [caseStudies, setCaseStudies] = useState<CaseStudyItem[]>([]);
  const [mediaLibrary, setMediaLibrary] = useState<PortfolioMediaItem[]>([]);
  const [activities, setActivities] = useState<PortfolioActivityItem[]>([]);
  const [notifications, setNotifications] = useState<PortfolioNotificationItem[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [settings, setSettings] = useState<PortfolioSettingsData | null>(null);

  // Linked BMS datasets
  const [clients, setClients] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [deals, setDeals] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<PortfolioMainTab>('overview');

  // All Portfolio View Filters
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [industryFilter, setIndustryFilter] = useState('All');
  const [techFilter, setTechFilter] = useState('All');
  const [featuredFilter, setFeaturedFilter] = useState<'all' | 'featured' | 'standard'>('all');
  const [dateFilter, setDateFilter] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('updated_desc');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 6;

  // Analytics range
  const [analyticsRange, setAnalyticsRange] = useState('all');
  const [analyticsFrom, setAnalyticsFrom] = useState('');
  const [analyticsTo, setAnalyticsTo] = useState('');

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PortfolioItem | null>(null);
  const [detailItem, setDetailItem] = useState<PortfolioItem | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importableProjects, setImportableProjects] = useState<any[]>([]);
  const [importLoading, setImportLoading] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [caseStudyPreset, setCaseStudyPreset] = useState<PortfolioItem | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<PortfolioItem | null>(null);

  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3800);
  };

  const loadAnalytics = useCallback(async (range = analyticsRange, from = analyticsFrom, to = analyticsTo) => {
    try {
      const qs = new URLSearchParams({ range });
      if (from) qs.set('from', from);
      if (to) qs.set('to', to);
      const res = await api.get(`/modules/portfolio-analytics?${qs.toString()}`);
      setAnalytics(res.data?.data || null);
    } catch {
      // ignore
    }
  }, [analyticsRange, analyticsFrom, analyticsTo]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [
        portR,
        catR,
        csR,
        medR,
        actR,
        notR,
        anaR,
        setR,
        cliR,
        srvR,
        prjR,
        leadR,
        dealR,
      ] = await Promise.allSettled([
        api.get('/modules/portfolio'),
        api.get('/modules/portfolio-categories'),
        api.get('/modules/portfolio-case-studies'),
        api.get('/modules/portfolio-media'),
        api.get('/modules/portfolio-activities'),
        api.get('/modules/portfolio-notifications'),
        api.get('/modules/portfolio-analytics'),
        api.get('/modules/portfolio-settings'),
        api.get('/modules/clients'),
        api.get('/modules/services'),
        api.get('/work/projects'),
        api.get('/crm/leads'),
        api.get('/modules/deals'),
      ]);

      if (portR.status === 'fulfilled') setItems(portR.value.data?.data || []);
      if (catR.status === 'fulfilled') setCategories(catR.value.data?.data || []);
      if (csR.status === 'fulfilled') setCaseStudies(csR.value.data?.data || []);
      if (medR.status === 'fulfilled') setMediaLibrary(medR.value.data?.data || []);
      if (actR.status === 'fulfilled') setActivities(actR.value.data?.data || []);
      if (notR.status === 'fulfilled') setNotifications(notR.value.data?.data || []);
      if (anaR.status === 'fulfilled') setAnalytics(anaR.value.data?.data || null);
      if (setR.status === 'fulfilled') setSettings(setR.value.data?.data || null);
      if (cliR.status === 'fulfilled') setClients(cliR.value.data?.data || []);
      if (srvR.status === 'fulfilled') setServices(srvR.value.data?.data || []);
      if (prjR.status === 'fulfilled') setProjects(prjR.value.data?.data || []);
      if (leadR.status === 'fulfilled') setLeads(leadR.value.data?.data || []);
      if (dealR.status === 'fulfilled') setDeals(dealR.value.data?.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const allIndustries = useMemo(
    () => Array.from(new Set(items.map((i) => i.industry).filter(Boolean))) as string[],
    [items]
  );

  const allTechTags = useMemo(
    () => Array.from(new Set(items.flatMap((i) => i.technologies || []))).sort(),
    [items]
  );

  const filteredPortfolio = useMemo(() => {
    const list = items.filter((it) => {
      if (catFilter !== 'All' && it.category !== catFilter) return false;
      if (statusFilter !== 'All' && it.status !== statusFilter) return false;
      if (industryFilter !== 'All' && it.industry !== industryFilter) return false;
      if (techFilter !== 'All' && !(it.technologies || []).includes(techFilter)) return false;
      if (featuredFilter === 'featured' && !it.featured) return false;
      if (featuredFilter === 'standard' && it.featured) return false;
      if (dateFilter && !(it.completionDate || '').startsWith(dateFilter)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${it.portfolioCode} ${it.title} ${it.clientName} ${it.clientCompany} ${it.category} ${it.description} ${(it.technologies || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'name_asc') return a.title.localeCompare(b.title);
      if (sortBy === 'category_asc') return a.category.localeCompare(b.category);
      if (sortBy === 'completion_desc') return String(b.completionDate || '').localeCompare(String(a.completionDate || ''));
      if (sortBy === 'views_desc') return Number(b.publicViewsCount || 0) - Number(a.publicViewsCount || 0);
      if (sortBy === 'created_desc') return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
      return String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || ''));
    });

    return list;
  }, [items, catFilter, statusFilter, industryFilter, techFilter, featuredFilter, dateFilter, searchQuery, sortBy]);

  useEffect(() => {
    setCurrentPage(1);
  }, [catFilter, statusFilter, industryFilter, techFilter, featuredFilter, dateFilter, searchQuery, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredPortfolio.length / pageSize));
  const paginatedItems = filteredPortfolio.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const openDetailPreview = async (item: PortfolioItem) => {
    setDetailItem(item);
    if (item.id && item.id !== 'preview') {
      try {
        await api.post(`/modules/portfolio/${item.id}/track-preview`);
      } catch {
        // non-blocking
      }
    }
  };

  const handleOpenImport = async () => {
    setImportOpen(true);
    setImportLoading(true);
    try {
      const res = await api.get('/modules/portfolio/importable-projects');
      setImportableProjects(res.data?.data || []);
    } finally {
      setImportLoading(false);
    }
  };

  const handleImportProject = async (projectId: string, overrides: any) => {
    const res = await api.post('/modules/portfolio/import-project', { projectId, overrides });
    showToast(`Imported "${res.data?.data?.title}" as Draft! Complete media & verify client permission before publishing.`);
    await loadAll();
    setActiveTab('draft');
  };

  const handleWorkflow = async (id: string, action: string, notes?: string, extra?: any) => {
    try {
      const res = await api.post(`/modules/portfolio/${id}/workflow`, { action, notes, ...extra });
      const updated = res.data?.data;
      if (detailItem && detailItem.id === id && updated) {
        setDetailItem(updated);
      }
      showToast(`Portfolio workflow updated (${action.replace('_', ' ')}).`);
      await loadAll();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Workflow action failed.', 'error');
    }
  };

  const handleDuplicate = async (p: PortfolioItem) => {
    await api.post(`/modules/portfolio/${p.id}/duplicate`);
    showToast(`Duplicated "${p.title}" as Draft.`);
    await loadAll();
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await api.delete(`/modules/portfolio/${deleteConfirm.id}`);
      showToast(`Deleted "${deleteConfirm.title}". Internal project & client records remain intact.`);
      setDeleteConfirm(null);
      await loadAll();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Delete failed.', 'error');
    }
  };

  const handleSaveCategory = async (data: Partial<PortfolioCategoryItem>, id?: string) => {
    if (id) await api.put(`/modules/portfolio-categories/${id}`, data);
    else await api.post('/modules/portfolio-categories', data);
    showToast(id ? 'Category updated.' : 'Category created.');
    await loadAll();
  };

  const handleDeleteCategory = async (id: string, reassignTo?: string) => {
    try {
      const url = reassignTo
        ? `/modules/portfolio-categories/${id}?reassignTo=${encodeURIComponent(reassignTo)}`
        : `/modules/portfolio-categories/${id}`;
      await api.delete(url);
      showToast('Category removed safely.');
      await loadAll();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Could not remove category.', 'error');
    }
  };

  const handleSaveCaseStudy = async (data: Partial<CaseStudyItem>, id?: string) => {
    if (id) await api.put(`/modules/portfolio-case-studies/${id}`, data);
    else await api.post('/modules/portfolio-case-studies', data);
    showToast(id ? 'Case Study updated.' : 'Case Study saved.');
    await loadAll();
  };

  const handleDeleteCaseStudy = async (id: string) => {
    await api.delete(`/modules/portfolio-case-studies/${id}`);
    showToast('Case study deleted.');
    await loadAll();
  };

  const handleCreatePrepTask = async (p: PortfolioItem) => {
    const res = await api.post(`/modules/portfolio/${p.id}/prep-task`, {});
    showToast(`Created Task "${res.data?.data?.title}" in Tasks module!`);
  };

  const handleShareToSales = async (portfolioId: string, targetType: 'lead' | 'deal', targetId: string) => {
    await api.post(`/modules/portfolio/${portfolioId}/share`, { targetType, targetId });
    showToast(`Portfolio linked to ${targetType === 'deal' ? 'Sales Pipeline Deal' : 'Lead'}!`);
  };

  const handleExportPortfolioReport = () => {
    exportToExcelCSV(
      `sr-webworks-portfolio-catalog-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Code', 'Title', 'Category', 'Client', 'Industry', 'Status', 'Featured', 'Technologies', 'Completion Date', 'Public Views', 'Enquiries', 'Live URL'],
      items.map((p) => [
        p.portfolioCode,
        p.title,
        p.category,
        p.clientCompany || p.clientName || '',
        p.industry || '',
        p.status,
        p.featured ? 'Yes' : 'No',
        (p.technologies || []).join(' | '),
        p.completionDate || '',
        Number(p.publicViewsCount || 0),
        Number(p.enquiriesCount || 0),
        p.liveUrl || p.projectUrl || '',
      ])
    );
    showToast('Exported complete Portfolio Catalog CSV report.');
  };

  const unreadNotifsCount = notifications.filter((n) => !n.read).length;

  const tabs: Array<{ id: PortfolioMainTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'all', label: `All Portfolio (${items.length})` },
    { id: 'published', label: `Published (${items.filter((i) => i.status === 'Published').length})` },
    { id: 'draft', label: `Drafts (${items.filter((i) => i.status !== 'Published' && i.status !== 'Archived').length})` },
    { id: 'featured', label: `Featured (${items.filter((i) => i.featured && i.status !== 'Archived').length})` },
    { id: 'archived', label: `Archived (${items.filter((i) => i.status === 'Archived').length})` },
    { id: 'categories', label: `Categories (${categories.length})` },
    { id: 'case_studies', label: `Case Studies (${caseStudies.length})` },
    { id: 'media', label: `Media (${mediaLibrary.length})` },
    { id: 'ai_assistant', label: 'AI Assistant' },
    { id: 'analytics', label: 'Analytics' },
    { id: 'settings', label: 'Settings' },
  ];

  return (
    <div className="space-y-6 animate-slide-up pb-12">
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

      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[var(--color-primary)] text-[var(--text-on-primary)] flex items-center justify-center shadow-lg shrink-0">
            <FolderKanban className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight m-0">
              Company Portfolio Showcase
            </h1>
            <p className="text-sm text-[var(--text-secondary)] m-0">
              Manage completed work, case studies, project demonstrations, company achievements, and external showcases.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActivityOpen(true)}
            className="crm-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5 relative"
          >
            <Bell className="w-3.5 h-3.5" />
            Activity
            {unreadNotifsCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[var(--color-primary)] text-[var(--text-on-primary)]">
                {unreadNotifsCount}
              </span>
            )}
          </button>
          <button type="button" onClick={handleExportPortfolioReport} className="crm-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5" /> Export Report
          </button>
          <button type="button" onClick={() => setActiveTab('ai_assistant')} className="crm-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[var(--color-primary)]" /> AI Assistant
          </button>
          <button type="button" onClick={() => setActiveTab('case_studies')} className="crm-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" /> Create Case Study
          </button>
          <button type="button" onClick={handleOpenImport} className="crm-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5">
            <FolderInput className="w-3.5 h-3.5" /> Import Completed Project
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="crm-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add Portfolio Project
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-color)] pb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-all ${
              activeTab === t.id
                ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] border-transparent shadow-sm'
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
          Loading Company Portfolio Workspace...
        </div>
      ) : activeTab === 'overview' ? (
        <PortfolioOverviewPanel
          items={items}
          categories={categories}
          activities={activities}
          analytics={analytics}
          onSelectProject={openDetailPreview}
          onJumpTab={setActiveTab}
          onEditProject={(p) => {
            setEditing(p);
            setFormOpen(true);
          }}
        />
      ) : activeTab === 'published' ? (
        <PublishedProjectsView
          items={items}
          canPublish={canPublish}
          onPreview={openDetailPreview}
          onEdit={(p) => {
            setEditing(p);
            setFormOpen(true);
          }}
          onWorkflow={handleWorkflow}
        />
      ) : activeTab === 'draft' ? (
        <DraftProjectsView
          items={items}
          canPublish={canPublish}
          onEdit={(p) => {
            setEditing(p);
            setFormOpen(true);
          }}
          onPreview={openDetailPreview}
          onWorkflow={handleWorkflow}
          onDuplicate={handleDuplicate}
          onDeleteConfirm={(p) => setDeleteConfirm(p)}
        />
      ) : activeTab === 'featured' ? (
        <FeaturedProjectsView
          items={items}
          onPreview={openDetailPreview}
          onWorkflow={handleWorkflow}
          onUpdateFeaturedMeta={async (id, patch) => {
            await api.put(`/modules/portfolio/${id}`, patch);
            showToast('Updated featured showcase highlight.');
            await loadAll();
          }}
          onReorderFeatured={async (orderedIds) => {
            await api.post('/modules/portfolio/featured/reorder', { orderedIds });
            showToast('Updated featured homepage display order.');
            await loadAll();
          }}
        />
      ) : activeTab === 'archived' ? (
        <ArchivedProjectsView
          items={items}
          categories={categories}
          onWorkflow={handleWorkflow}
          onDeleteConfirm={(p) => setDeleteConfirm(p)}
        />
      ) : activeTab === 'categories' ? (
        <PortfolioCategoriesView
          categories={categories}
          items={items}
          onSaveCategory={handleSaveCategory}
          onDeleteCategory={handleDeleteCategory}
          onFilterByCategory={(catName) => {
            setCatFilter(catName);
            setActiveTab('all');
          }}
        />
      ) : activeTab === 'case_studies' ? (
        <PortfolioCaseStudiesView
          caseStudies={caseStudies}
          projects={items}
          services={services}
          canPublish={canPublish}
          initialPresetPortfolio={caseStudyPreset}
          onClearPreset={() => setCaseStudyPreset(null)}
          onSaveCaseStudy={handleSaveCaseStudy}
          onDeleteCaseStudy={handleDeleteCaseStudy}
        />
      ) : activeTab === 'media' ? (
        <PortfolioMediaManagerView
          media={mediaLibrary}
          projects={items}
          onSetCover={async (portfolioId, url) => {
            await api.put(`/modules/portfolio/${portfolioId}/media`, { coverImage: url, thumbnail: url });
            showToast('Cover & thumbnail updated.');
            await loadAll();
          }}
          onDeleteMedia={async (portfolioId, url) => {
            await api.put(`/modules/portfolio/${portfolioId}/media`, { removeUrl: url });
            showToast('Media asset removed.');
            await loadAll();
          }}
          onRefresh={loadAll}
        />
      ) : activeTab === 'ai_assistant' ? (
        <PortfolioAIAssistantView
          projects={items}
          onInsertToPortfolio={(aiData, source) => {
            if (source) {
              setEditing({
                ...source,
                shortDescription: aiData.shortDescription || source.shortDescription,
                detailedDescription: aiData.description || source.detailedDescription,
                solutionsProvided: aiData.solution || source.solutionsProvided,
                caseStudy: aiData.caseStudy || source.caseStudy,
                seoTitle: aiData.seoTitle || source.seoTitle,
                seoDescription: aiData.seoDescription || source.seoDescription,
                seoKeywords: aiData.seoKeywords || source.seoKeywords,
              });
            } else {
              try {
                localStorage.setItem(
                  'srwebworks_portfolio_form_draft_v1',
                  JSON.stringify({
                    category: aiData.category,
                    shortDescription: aiData.shortDescription,
                    detailedDescription: aiData.description,
                    solutionsProvided: aiData.solution,
                    seoTitle: aiData.seoTitle,
                    seoDescription: aiData.seoDescription,
                    caseStudy: aiData.caseStudy,
                  })
                );
              } catch { /* ignore */ }
              setEditing(null);
            }
            setFormOpen(true);
          }}
          onSaveDraftProject={async (aiData, source) => {
            if (source) {
              await api.put(`/modules/portfolio/${source.id}`, {
                shortDescription: aiData.shortDescription || source.shortDescription,
                detailedDescription: aiData.description || source.detailedDescription,
                caseStudy: aiData.customEditedText || aiData.caseStudy || source.caseStudy,
                seoTitle: aiData.seoTitle || source.seoTitle,
                seoDescription: aiData.seoDescription || source.seoDescription,
              });
              showToast(`Saved AI draft updates to "${source.title}".`);
            } else {
              await api.post('/modules/portfolio', {
                title: 'AI Portfolio Draft (Needs Review)',
                category: aiData.category || categories[0]?.name || 'Website Development',
                shortDescription: aiData.shortDescription,
                detailedDescription: aiData.customEditedText || aiData.description,
                caseStudy: aiData.caseStudy,
                seoTitle: aiData.seoTitle,
                seoDescription: aiData.seoDescription,
                status: 'Draft',
              });
              showToast('Created new Draft portfolio project from AI workspace.');
            }
            await loadAll();
          }}
        />
      ) : activeTab === 'analytics' ? (
        <PortfolioAnalyticsView
          analytics={analytics}
          items={items}
          range={analyticsRange}
          customFrom={analyticsFrom}
          customTo={analyticsTo}
          onChangeRange={(r, f, t) => {
            setAnalyticsRange(r);
            if (typeof f === 'string') setAnalyticsFrom(f);
            if (typeof t === 'string') setAnalyticsTo(t);
            void loadAnalytics(r, f ?? analyticsFrom, t ?? analyticsTo);
          }}
        />
      ) : activeTab === 'settings' && settings ? (
        <PortfolioSettingsView
          settings={settings}
          categories={categories}
          canEditSettings={canEditSettings}
          onSaveSettings={async (next) => {
            await api.put('/modules/portfolio-settings', next);
            showToast('Portfolio settings & permissions saved.');
            await loadAll();
          }}
        />
      ) : (
        /* ALL PORTFOLIO CATALOG (GRID + TABLE VIEW + FULL FILTERS + PAGINATION) */
        <div className="space-y-4">
          <div className="crm-card p-4 space-y-3">
            <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[var(--text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by project title, ID, client, or technology..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                  <option value="All">Category: All</option>
                  {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                  <option value="All">Status: All</option>
                  <option value="Draft">Draft</option>
                  <option value="In Review">In Review</option>
                  <option value="Changes Requested">Changes Requested</option>
                  <option value="Approved">Approved</option>
                  <option value="Published">Published</option>
                  <option value="Unpublished">Unpublished</option>
                  <option value="Archived">Archived</option>
                </select>
                <select value={industryFilter} onChange={(e) => setIndustryFilter(e.target.value)} className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                  <option value="All">Industry: All</option>
                  {allIndustries.map((ind) => <option key={ind} value={ind}>{ind}</option>)}
                </select>
                <select value={techFilter} onChange={(e) => setTechFilter(e.target.value)} className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                  <option value="All">Technology: All</option>
                  {allTechTags.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                <select value={featuredFilter} onChange={(e) => setFeaturedFilter(e.target.value as any)} className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                  <option value="all">Featured: All</option>
                  <option value="featured">Featured Only</option>
                  <option value="standard">Non-Featured</option>
                </select>
                <div className="w-44">
                  <DatePickerField
                    mode="month"
                    value={dateFilter}
                    onChange={setDateFilter}
                    placeholder="Enter completion month"
                    className="w-full px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                  />
                </div>
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value as SortOption)} className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                  <option value="updated_desc">Sort: Recently Updated</option>
                  <option value="created_desc">Sort: Recently Created</option>
                  <option value="name_asc">Sort: Project Name (A-Z)</option>
                  <option value="completion_desc">Sort: Completion Date</option>
                  <option value="category_asc">Sort: Category</option>
                  <option value="views_desc">Sort: Most Viewed</option>
                </select>
                <div className="inline-flex rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-0.5">
                  <button type="button" onClick={() => setViewMode('grid')} className={`p-1.5 rounded-lg ${viewMode === 'grid' ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]' : 'text-[var(--text-secondary)]'}`} title="Grid View">
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => setViewMode('table')} className={`p-1.5 rounded-lg ${viewMode === 'table' ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]' : 'text-[var(--text-secondary)]'}`} title="Table View">
                    <ListIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {paginatedItems.length === 0 ? (
            <div className="crm-card p-12 text-center text-xs text-[var(--text-tertiary)]">
              No portfolio showcases match these filters yet. Click &ldquo;Add Portfolio Project&rdquo; or import a completed project.
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {paginatedItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => openDetailPreview(item)}
                  className="cursor-pointer crm-card overflow-hidden hover:border-[var(--color-primary)]/45 transition-all flex flex-col justify-between group"
                >
                  {item.thumbnail || item.coverImage ? (
                    <img src={resolveMediaUrl(item.thumbnail || item.coverImage || '')} alt={item.title} className="h-44 w-full object-cover border-b border-[var(--border-color)] group-hover:scale-[1.02] transition-transform duration-300" />
                  ) : (
                    <div className="h-44 w-full bg-[var(--bg-elevated)] border-b border-[var(--border-color)] flex items-center justify-center text-[var(--text-tertiary)] text-xs">
                      <FolderKanban className="w-8 h-8 opacity-40" />
                    </div>
                  )}
                  <div className="p-5 space-y-2.5 flex-1">
                    <div className="flex justify-between items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-[var(--color-primary)]">{item.portfolioCode} • {item.category}</span>
                      <div className="flex items-center gap-1.5">
                        {item.featured && <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />}
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadgeClass(item.status)}`}>{item.status}</span>
                      </div>
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[var(--text-primary)] m-0">{item.title}</h3>
                      <p className="text-xs text-[var(--text-secondary)] m-0 mt-0.5">
                        Client: {item.showClientName !== false ? (item.clientCompany || item.clientName || 'Internal') : 'Confidential Client'}
                        {item.industry ? ` • ${item.industry}` : ''}
                      </p>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] line-clamp-2 m-0">{item.shortDescription || item.description}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {(item.technologies || []).slice(0, 4).map((t) => (
                        <span key={t} className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[10px] text-[var(--text-secondary)]">{t}</span>
                      ))}
                    </div>
                  </div>
                  <div className="px-5 py-3 border-t border-[var(--border-color)] flex justify-between items-center text-xs" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center gap-1.5">
                      {canPublish && (item.status === 'Published' ? (
                        <button type="button" onClick={() => handleWorkflow(item.id, 'unpublish')} className="crm-btn-secondary px-2.5 py-1 text-[11px]">Unpublish</button>
                      ) : item.status !== 'Archived' ? (
                        <button type="button" onClick={() => handleWorkflow(item.id, 'publish')} className="crm-btn-secondary px-2.5 py-1 text-[11px] text-[var(--color-primary)]">Publish</button>
                      ) : (
                        <button type="button" onClick={() => handleWorkflow(item.id, 'restore')} className="crm-btn-secondary px-2.5 py-1 text-[11px]">Restore</button>
                      ))}
                      <button type="button" onClick={() => openDetailPreview(item)} title="Preview" className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"><Eye className="w-3.5 h-3.5" /></button>
                    </div>
                    <div className="flex items-center gap-1">
                      {item.liveUrl && <a href={item.liveUrl} target="_blank" rel="noreferrer" className="p-1.5 text-[var(--color-primary)]"><ExternalLink className="w-3.5 h-3.5" /></a>}
                      {item.githubUrl && <a href={item.githubUrl} target="_blank" rel="noreferrer" className="p-1.5 text-[var(--text-secondary)]"><Code2 className="w-3.5 h-3.5" /></a>}
                      <button type="button" onClick={() => handleDuplicate(item)} title="Duplicate" className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"><Copy className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => { setEditing(item); setFormOpen(true); }} title="Edit" className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"><Edit3 className="w-3.5 h-3.5" /></button>
                      {item.status !== 'Archived' ? (
                        <button type="button" onClick={() => handleWorkflow(item.id, 'archive')} title="Archive" className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--color-warning)]"><Archive className="w-3.5 h-3.5" /></button>
                      ) : null}
                      <button type="button" onClick={() => setDeleteConfirm(item)} title="Delete" className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--color-danger)]"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Table View */
            <div className="crm-card overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-color)] text-[var(--text-secondary)] bg-[var(--bg-elevated)]/60">
                    <th className="py-3 px-4">ID / Project</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-3">Client</th>
                    <th className="py-3 px-3">Completion</th>
                    <th className="py-3 px-3">Views</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedItems.map((item) => (
                    <tr key={item.id} className="border-b border-[var(--border-color)]/60 hover:bg-[var(--bg-elevated)]/40">
                      <td className="py-3 px-4">
                        <div className="font-mono text-[10px] font-bold text-[var(--color-primary)]">{item.portfolioCode}</div>
                        <button type="button" onClick={() => openDetailPreview(item)} className="font-bold text-[var(--text-primary)] hover:underline bg-transparent border-none p-0 cursor-pointer text-left">
                          {item.title} {item.featured ? '★' : ''}
                        </button>
                      </td>
                      <td className="py-3 px-3 text-[var(--text-secondary)]">{item.category}</td>
                      <td className="py-3 px-3 text-[var(--text-secondary)]">{item.showClientName !== false ? (item.clientCompany || item.clientName || '-') : 'Confidential'}</td>
                      <td className="py-3 px-3 text-[var(--text-secondary)]">{item.completionDate || '-'}</td>
                      <td className="py-3 px-3 font-semibold text-[var(--color-primary)]">{Number(item.publicViewsCount || 0)}</td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadgeClass(item.status)}`}>{item.status}</span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button type="button" onClick={() => openDetailPreview(item)} className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"><Eye className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => { setEditing(item); setFormOpen(true); }} className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"><Edit3 className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => handleDuplicate(item)} className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"><Copy className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => setDeleteConfirm(item)} className="p-1.5 text-[var(--color-danger)]"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between text-xs pt-2">
              <span className="text-[var(--text-secondary)]">
                Showing page {currentPage} of {totalPages} ({filteredPortfolio.length} total)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => p - 1)}
                  className="crm-btn-secondary px-3 py-1.5 disabled:opacity-40 inline-flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => p + 1)}
                  className="crm-btn-secondary px-3 py-1.5 disabled:opacity-40 inline-flex items-center gap-1"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 9-Step Create / Edit Form Modal */}
      <PortfolioProjectFormModal
        open={formOpen}
        editing={editing}
        categories={categories}
        clients={clients}
        services={services}
        projects={projects}
        canPublish={canPublish}
        onClose={() => setFormOpen(false)}
        onSaved={async (_item, message) => {
          showToast(message);
          await loadAll();
        }}
        onOpenPreview={(draft) => setDetailItem(draft)}
      />

      {/* Detail / Approval / Preview Modal */}
      <PortfolioDetailPreviewModal
        item={detailItem}
        canPublish={canPublish}
        leads={leads}
        deals={deals}
        onClose={() => setDetailItem(null)}
        onEdit={(p) => {
          setEditing(p);
          setFormOpen(true);
        }}
        onWorkflow={handleWorkflow}
        onCreatePrepTask={handleCreatePrepTask}
        onShareToSales={handleShareToSales}
        onCreateCaseStudy={(p) => {
          setCaseStudyPreset(p);
          setActiveTab('case_studies');
        }}
      />

      {/* Import Completed Project Modal */}
      <ImportCompletedProjectModal
        open={importOpen}
        importable={importableProjects}
        loading={importLoading}
        onClose={() => setImportOpen(false)}
        onImport={handleImportProject}
      />

      {/* Activity & Notifications Modal */}
      <PortfolioActivityCenterModal
        open={activityOpen}
        notifications={notifications}
        activities={activities}
        onClose={() => setActivityOpen(false)}
        onUpdateNotification={async (id, patch) => {
          await api.put(`/modules/portfolio-notifications/${id}`, patch);
          await loadAll();
        }}
        onOpenProject={(portfolioId) => {
          const found = items.find((i) => i.id === portfolioId);
          if (found) openDetailPreview(found);
        }}
      />

      {/* Confirm Permanent Delete Dialog */}
      {deleteConfirm && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setDeleteConfirm(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4 text-xs">
              <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Confirm Permanent Deletion</h3>
              <p className="text-[var(--text-secondary)] m-0 leading-relaxed">
                Are you sure you want to permanently remove <strong>{deleteConfirm.title}</strong> ({deleteConfirm.portfolioCode})? Linked internal Projects and Client records will remain safely intact.
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setDeleteConfirm(null)} className="crm-btn-secondary px-4 py-2">Cancel</button>
                <button type="button" onClick={handleConfirmDelete} className="crm-btn-danger px-4 py-2 inline-flex items-center gap-1">
                  <Trash2 className="w-3.5 h-3.5" /> Delete Forever
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
