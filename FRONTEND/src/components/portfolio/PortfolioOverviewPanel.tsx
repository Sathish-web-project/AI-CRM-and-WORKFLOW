import React, { useMemo } from 'react';
import {
  FolderKanban,
  Globe,
  FileEdit,
  Star,
  Archive,
  FolderTree,
  Eye,
  MessageSquarePlus,
  Activity,
  Clock,
  AlertCircle,
  ArrowUpRight,
  MousePointerClick,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { resolveMediaUrl } from '../../utils/rbac';
import {
  getMissingPortfolioFields,
  PortfolioActivityItem,
  PortfolioCategoryItem,
  PortfolioItem,
  PortfolioMainTab,
  statusBadgeClass,
} from './portfolioTypes';

interface PortfolioOverviewPanelProps {
  items: PortfolioItem[];
  categories: PortfolioCategoryItem[];
  activities: PortfolioActivityItem[];
  analytics: any;
  onSelectProject: (p: PortfolioItem) => void;
  onJumpTab: (tab: PortfolioMainTab) => void;
  onEditProject: (p: PortfolioItem) => void;
}

export default function PortfolioOverviewPanel({
  items,
  categories,
  activities,
  analytics,
  onSelectProject,
  onJumpTab,
  onEditProject,
}: PortfolioOverviewPanelProps) {
  const stats = useMemo(() => {
    const published = items.filter((i) => i.status === 'Published');
    const drafts = items.filter((i) => i.status === 'Draft' || i.status === 'Changes Requested');
    const featured = items.filter((i) => i.featured && i.status !== 'Archived');
    const archived = items.filter((i) => i.status === 'Archived');
    const pendingReview = items.filter(
      (i) =>
        i.status === 'In Review' ||
        i.clientApprovalStatus === 'Pending' ||
        (i.status === 'Draft' && getMissingPortfolioFields(i).length > 0)
    );
    const totalViews =
      analytics?.kpis?.totalPublicViews ??
      items.reduce((sum, i) => sum + Number(i.publicViewsCount || i.viewsCount || 0), 0);
    const totalInternalPreviews =
      analytics?.kpis?.totalInternalViews ??
      items.reduce((sum, i) => sum + Number(i.internalViewsCount || 0), 0);
    const totalDemoClicks =
      analytics?.kpis?.totalDemoClicks ??
      items.reduce((sum, i) => sum + Number(i.demoClicksCount || 0), 0);
    const totalEnquiries =
      analytics?.kpis?.totalEnquiries ??
      items.reduce((sum, i) => sum + Number(i.enquiriesCount || 0), 0);

    return {
      total: items.length,
      published,
      drafts,
      featured,
      archived,
      pendingReview,
      totalViews,
      totalInternalPreviews,
      totalDemoClicks,
      totalEnquiries,
    };
  }, [items, analytics]);

  const categoryChartData = useMemo(() => {
    const map: Record<string, number> = {};
    items.forEach((p) => {
      const k = p.category || 'Other';
      map[k] = (map[k] || 0) + 1;
    });
    return Object.entries(map)
      .map(([name, count]) => ({
        name: name.length > 16 ? `${name.slice(0, 15)}…` : name,
        fullName: name,
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [items]);

  const techChartData = useMemo(() => {
    const map: Record<string, number> = {};
    items.forEach((p) => {
      (p.technologies || []).forEach((t) => {
        map[t] = (map[t] || 0) + 1;
      });
    });
    return Object.entries(map)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [items]);

  const kpiCards = [
    { label: 'Total Portfolio Projects', value: stats.total, icon: FolderKanban, tab: 'all' as PortfolioMainTab, tone: 'text-[var(--color-primary)]' },
    { label: 'Published Projects', value: stats.published.length, icon: Globe, tab: 'published' as PortfolioMainTab, tone: 'text-[var(--color-success)]' },
    { label: 'Draft Projects', value: stats.drafts.length, icon: FileEdit, tab: 'draft' as PortfolioMainTab, tone: 'text-[var(--color-warning)]' },
    { label: 'Featured Projects', value: stats.featured.length, icon: Star, tab: 'featured' as PortfolioMainTab, tone: 'text-[var(--color-highlight)]' },
    { label: 'Archived Projects', value: stats.archived.length, icon: Archive, tab: 'archived' as PortfolioMainTab, tone: 'text-[var(--text-secondary)]' },
    { label: 'Total Categories', value: categories.length, icon: FolderTree, tab: 'categories' as PortfolioMainTab, tone: 'text-[var(--color-primary)]' },
    { label: 'Total Public Views', value: stats.totalViews, icon: Eye, tab: 'analytics' as PortfolioMainTab, tone: 'text-[var(--color-success)]' },
    { label: 'Portfolio Enquiries', value: stats.totalEnquiries, icon: MessageSquarePlus, tab: 'analytics' as PortfolioMainTab, tone: 'text-[var(--color-highlight)]' },
  ];

  const recentProjects = useMemo(
    () =>
      [...items]
        .sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')))
        .slice(0, 4),
    [items]
  );

  return (
    <div className="space-y-6">
      {/* 8 Real KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
        {kpiCards.map((k) => {
          const Icon = k.icon;
          return (
            <button
              key={k.label}
              type="button"
              onClick={() => onJumpTab(k.tab)}
              className="crm-card p-4 text-left hover:border-[var(--color-primary)]/45 transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <Icon className={`w-4 h-4 ${k.tone}`} />
                <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-tertiary)] opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <div className="text-2xl font-extrabold text-[var(--text-primary)]">{k.value}</div>
              <div className="text-[11px] font-medium text-[var(--text-secondary)] mt-0.5 leading-tight">{k.label}</div>
            </button>
          );
        })}
      </div>

      {/* Category & Technology Distributions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="crm-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Category Distribution</h3>
              <p className="text-xs text-[var(--text-secondary)] m-0">Portfolio showcases across specialization verticals</p>
            </div>
            <button type="button" onClick={() => onJumpTab('categories')} className="text-xs font-semibold text-[var(--color-primary)] hover:underline">
              Manage Categories
            </button>
          </div>
          {categoryChartData.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-[var(--text-tertiary)] border border-dashed border-[var(--border-color)] rounded-xl">
              Add portfolio projects to visualize category distribution.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData} margin={{ top: 8, right: 12, left: -16, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Projects" fill="#269B76" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="crm-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Technology Distribution</h3>
              <p className="text-xs text-[var(--text-secondary)] m-0">Most frequently delivered tools &amp; engineering stacks</p>
            </div>
            <button type="button" onClick={() => onJumpTab('analytics')} className="text-xs font-semibold text-[var(--color-primary)] hover:underline">
              Full Analytics
            </button>
          </div>
          {techChartData.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-[var(--text-tertiary)] border border-dashed border-[var(--border-color)] rounded-xl">
              Tag technologies on portfolio entries to see stack trends.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={techChartData} margin={{ top: 8, right: 12, left: -16, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Projects" fill="#174C3C" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Portfolio Engagement & Pending Review */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Engagement */}
        <div className="crm-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
              <MousePointerClick className="w-4 h-4 text-[var(--color-primary)]" /> Portfolio Engagement
            </h3>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
              Tracking Active
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
              <div className="text-[11px] text-[var(--text-secondary)]">External Public Views</div>
              <div className="text-xl font-extrabold text-[var(--color-primary)] mt-1">{stats.totalViews}</div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
              <div className="text-[11px] text-[var(--text-secondary)]">Admin Preview Views</div>
              <div className="text-xl font-extrabold text-[var(--text-primary)] mt-1">{stats.totalInternalPreviews}</div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
              <div className="text-[11px] text-[var(--text-secondary)]">Live / Demo Clicks</div>
              <div className="text-xl font-extrabold text-[var(--color-success)] mt-1">{stats.totalDemoClicks}</div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
              <div className="text-[11px] text-[var(--text-secondary)]">Website Enquiries</div>
              <div className="text-xl font-extrabold text-[var(--color-highlight)] mt-1">{stats.totalEnquiries}</div>
            </div>
          </div>
          <button type="button" onClick={() => onJumpTab('analytics')} className="crm-btn-secondary w-full py-2 text-xs">
            Open Engagement Analytics
          </button>
        </div>

        {/* Pending Review / Missing Info */}
        <div className="crm-card p-5 space-y-3 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-[var(--color-warning)]" /> Pending Review &amp; Client Verification ({stats.pendingReview.length})
              </h3>
              <p className="text-xs text-[var(--text-secondary)] m-0">Entries waiting for review, client permission, or missing showcase details</p>
            </div>
            <button type="button" onClick={() => onJumpTab('draft')} className="text-xs font-semibold text-[var(--color-primary)] hover:underline">
              View All Drafts
            </button>
          </div>
          {stats.pendingReview.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--text-tertiary)] border border-dashed border-[var(--border-color)] rounded-xl">
              All portfolio entries have complete details and verified permissions.
            </div>
          ) : (
            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {stats.pendingReview.slice(0, 5).map((p) => {
                const missing = getMissingPortfolioFields(p);
                return (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-[var(--color-primary)]">{p.portfolioCode}</span>
                        <span className="text-xs font-bold text-[var(--text-primary)] truncate">{p.title}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadgeClass(p.status)}`}>
                          {p.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] mt-0.5 truncate">
                        {missing.length > 0 ? `Needs: ${missing.join(', ')}` : 'Ready for final admin review'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button type="button" onClick={() => onEditProject(p)} className="crm-btn-secondary px-2.5 py-1 text-[11px]">
                        Complete
                      </button>
                      <button type="button" onClick={() => onSelectProject(p)} className="crm-btn-primary px-2.5 py-1 text-[11px]">
                        Review
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Projects, Featured & Published + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Recent Portfolio Projects */}
        <div className="crm-card p-5 space-y-3 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Recent, Published &amp; Featured Highlights</h3>
            <button type="button" onClick={() => onJumpTab('all')} className="text-xs font-semibold text-[var(--color-primary)] hover:underline">
              Open Catalog ({items.length})
            </button>
          </div>
          {recentProjects.length === 0 ? (
            <div className="p-10 text-center text-xs text-[var(--text-tertiary)] border border-dashed border-[var(--border-color)] rounded-xl">
              No portfolio projects created yet. Click &ldquo;Add Portfolio Project&rdquo; or &ldquo;Import Completed Project&rdquo; above.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {recentProjects.map((p) => (
                <div
                  key={p.id}
                  onClick={() => onSelectProject(p)}
                  className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/45 cursor-pointer transition-all flex gap-3"
                >
                  {p.thumbnail || p.coverImage ? (
                    <img
                      src={resolveMediaUrl(p.thumbnail || p.coverImage || '')}
                      alt={p.title}
                      className="w-16 h-16 rounded-lg object-cover shrink-0 border border-[var(--border-color)]"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center shrink-0">
                      <FolderKanban className="w-6 h-6" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[10px] font-bold text-[var(--color-primary)]">{p.portfolioCode}</span>
                      <div className="flex items-center gap-1">
                        {p.featured && <Star className="w-3 h-3 text-amber-400 fill-amber-400" />}
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-semibold border ${statusBadgeClass(p.status)}`}>
                          {p.status}
                        </span>
                      </div>
                    </div>
                    <div className="text-xs font-bold text-[var(--text-primary)] truncate">{p.title}</div>
                    <div className="text-[11px] text-[var(--text-secondary)] truncate">{p.category}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Portfolio Activities */}
        <div className="crm-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
            <Activity className="w-4 h-4 text-[var(--color-primary)]" /> Recent Activities
          </h3>
          {activities.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--text-tertiary)] border border-dashed border-[var(--border-color)] rounded-xl">
              No activity logged yet.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {activities.slice(0, 8).map((act) => (
                <div key={act.id} className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--text-primary)]">{act.action}</span>
                    <span className="text-[10px] text-[var(--text-tertiary)] inline-flex items-center gap-1">
                      <Clock className="w-2.5 h-2.5" />
                      {new Date(act.timestamp).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                    </span>
                  </div>
                  {act.projectTitle && <div className="text-[11px] text-[var(--color-primary)] font-medium truncate">{act.projectTitle}</div>}
                  <div className="text-[10px] text-[var(--text-secondary)] truncate">{act.details}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
