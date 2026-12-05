import React, { useState } from 'react';
import {
  Download,
  Printer,
  Settings,
  Bell,
  FolderInput,
  CheckCircle2,
  X,
  BarChart3,
  Clock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import DatePickerField from '../DatePickerField';
import { exportToExcelCSV, printDocumentHTML } from '../../utils/rbac';
import {
  PortfolioActivityItem,
  PortfolioCategoryItem,
  PortfolioItem,
  PortfolioNotificationItem,
  PortfolioSettingsData,
} from './portfolioTypes';

// 1. PORTFOLIO ANALYTICS & REPORTING VIEW
export function PortfolioAnalyticsView({
  analytics,
  items,
  range,
  customFrom,
  customTo,
  onChangeRange,
}: {
  analytics: any;
  items: PortfolioItem[];
  range: string;
  customFrom: string;
  customTo: string;
  onChangeRange: (r: string, from?: string, to?: string) => void;
}) {
  const [reportSections, setReportSections] = useState({
    kpis: true,
    categories: true,
    technologies: true,
    engagement: true,
  });

  const kpis = analytics?.kpis || {
    totalProjects: items.length,
    publishedProjects: items.filter((i) => i.status === 'Published').length,
    totalPublicViews: items.reduce((s, i) => s + Number(i.publicViewsCount || 0), 0),
    totalInternalViews: items.reduce((s, i) => s + Number(i.internalViewsCount || 0), 0),
    featuredViews: items.filter((i) => i.featured).reduce((s, i) => s + Number(i.publicViewsCount || 0), 0),
    totalDemoClicks: items.reduce((s, i) => s + Number(i.demoClicksCount || 0), 0),
    totalEnquiries: items.reduce((s, i) => s + Number(i.enquiriesCount || 0), 0),
    avgViewsPerPublished: 0,
  };

  const catDist: Array<{ name: string; count: number }> = analytics?.categoryDistribution || [];
  const techDist: Array<{ name: string; count: number }> = analytics?.techDistribution || [];
  const growth: Array<{ month: string; count: number }> = analytics?.portfolioGrowth || [];
  const mostViewed: any[] = analytics?.mostViewed || [];
  const enquiries: any[] = analytics?.recentEnquiries || [];

  const handleExportCSV = () => {
    exportToExcelCSV(
      `sr-webworks-portfolio-analytics-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Code', 'Title', 'Category', 'Status', 'Featured', 'Public Views', 'Internal Previews', 'Demo Clicks', 'Enquiries', 'Completion Date'],
      items.map((p) => [
        p.portfolioCode,
        p.title,
        p.category,
        p.status,
        p.featured ? 'Yes' : 'No',
        Number(p.publicViewsCount || 0),
        Number(p.internalViewsCount || 0),
        Number(p.demoClicksCount || 0),
        Number(p.enquiriesCount || 0),
        p.completionDate || '',
      ])
    );
  };

  const handleExportPDF = () => {
    printDocumentHTML(
      'SR WEBWORKS — Portfolio Performance Report',
      `<div class="header">
        <div><div class="brand">SR WEBWORKS — Portfolio Analytics Report</div><div>Reporting Range: ${range.toUpperCase()}</div></div>
        <div class="meta">Generated: ${new Date().toLocaleDateString('en-IN')}</div>
      </div>
      ${
        reportSections.kpis
          ? `<h3>Executive KPIs</h3>
          <table><tbody>
            <tr><th>Total Projects</th><td>${kpis.totalProjects}</td><th>Published Projects</th><td>${kpis.publishedProjects}</td></tr>
            <tr><th>External Public Views</th><td>${kpis.totalPublicViews}</td><th>Internal Admin Previews</th><td>${kpis.totalInternalViews}</td></tr>
            <tr><th>Featured Views</th><td>${kpis.featuredViews}</td><th>Demo Clicks / Enquiries</th><td>${kpis.totalDemoClicks} / ${kpis.totalEnquiries}</td></tr>
          </tbody></table>`
          : ''
      }
      ${
        reportSections.categories && catDist.length
          ? `<h3>Category Breakdown</h3><table><thead><tr><th>Category</th><th>Projects</th></tr></thead><tbody>${catDist.map((c) => `<tr><td>${c.name}</td><td>${c.count}</td></tr>`).join('')}</tbody></table>`
          : ''
      }
      ${
        reportSections.technologies && techDist.length
          ? `<h3>Top Technologies</h3><table><thead><tr><th>Technology</th><th>Count</th></tr></thead><tbody>${techDist.map((t) => `<tr><td>${t.name}</td><td>${t.count}</td></tr>`).join('')}</tbody></table>`
          : ''
      }
      ${
        reportSections.engagement && mostViewed.length
          ? `<h3>Project Engagement</h3><table><thead><tr><th>Project</th><th>Category</th><th>External Views</th><th>Internal Previews</th><th>Demo Clicks</th><th>Enquiries</th></tr></thead><tbody>${mostViewed.map((m) => `<tr><td>${m.title}</td><td>${m.category}</td><td>${m.publicViews}</td><td>${m.internalPreviews}</td><td>${m.demoClicks}</td><td>${m.enquiries}</td></tr>`).join('')}</tbody></table>`
          : ''
      }`
    );
  };

  return (
    <div className="space-y-5">
      {/* Header + Date Range Filters + Export */}
      <div className="crm-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <BarChart3 className="w-4 h-4 text-[var(--color-primary)]" />
          <span className="font-bold text-[var(--text-primary)] mr-2">Period Filter:</span>
          {[
            { id: 'all', label: 'All Time' },
            { id: 'today', label: 'Today' },
            { id: 'week', label: 'This Week' },
            { id: 'month', label: 'This Month' },
            { id: 'last_month', label: 'Last Month' },
            { id: 'quarter', label: 'This Quarter' },
            { id: 'year', label: 'This Year' },
            { id: 'custom', label: 'Custom' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeRange(opt.id, customFrom, customTo)}
              className={`px-2.5 py-1 rounded-lg border cursor-pointer ${range === opt.id ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] border-transparent font-semibold' : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)]'}`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handleExportCSV} className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button type="button" onClick={handleExportPDF} className="crm-btn-primary px-3.5 py-1.5 text-xs inline-flex items-center gap-1.5">
            <Printer className="w-3.5 h-3.5" /> Generate PDF Report
          </button>
        </div>
      </div>

      {range === 'custom' && (
        <div className="crm-card p-4 flex flex-wrap items-center gap-3 text-xs">
          <span className="font-semibold">Custom Date Range:</span>
          <DatePickerField placeholder="Enter date" value={customFrom} onChange={(v) => onChangeRange('custom', v, customTo)} className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
          <span>to</span>
          <DatePickerField placeholder="Enter date" value={customTo} onChange={(v) => onChangeRange('custom', customFrom, v)} className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
        </div>
      )}

      {/* Report Section Toggle Bar */}
      <div className="flex flex-wrap items-center gap-4 px-2 text-xs text-[var(--text-secondary)]">
        <span className="font-semibold text-[var(--text-primary)]">PDF Report Sections:</span>
        {(['kpis', 'categories', 'technologies', 'engagement'] as const).map((sec) => (
          <label key={sec} className="flex items-center gap-1.5 cursor-pointer capitalize">
            <input
              type="checkbox"
              checked={reportSections[sec]}
              onChange={(e) => setReportSections((s) => ({ ...s, [sec]: e.target.checked }))}
            />
            {sec}
          </label>
        ))}
      </div>

      {/* Analytics KPIs (Strict Internal vs External View Separation) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="crm-card p-4">
          <div className="text-[11px] text-[var(--text-secondary)]">External Public Views</div>
          <div className="text-2xl font-extrabold text-[var(--color-primary)] mt-1">{kpis.totalPublicViews}</div>
          <div className="text-[10px] text-[var(--text-tertiary)] mt-0.5">Avg {kpis.avgViewsPerPublished} per published project</div>
        </div>
        <div className="crm-card p-4">
          <div className="text-[11px] text-[var(--text-secondary)]">Internal Admin Previews</div>
          <div className="text-2xl font-extrabold text-[var(--text-primary)] mt-1">{kpis.totalInternalViews}</div>
          <div className="text-[10px] text-[var(--text-tertiary)] mt-0.5">Excluded from public engagement</div>
        </div>
        <div className="crm-card p-4">
          <div className="text-[11px] text-[var(--text-secondary)]">Featured Project Views</div>
          <div className="text-2xl font-extrabold text-[var(--color-success)] mt-1">{kpis.featuredViews}</div>
          <div className="text-[10px] text-[var(--text-tertiary)] mt-0.5">Live Demo Clicks: {kpis.totalDemoClicks}</div>
        </div>
        <div className="crm-card p-4">
          <div className="text-[11px] text-[var(--text-secondary)]">Portfolio Website Enquiries</div>
          <div className="text-2xl font-extrabold text-[var(--color-highlight)] mt-1">{kpis.totalEnquiries}</div>
          <div className="text-[10px] text-[var(--text-tertiary)] mt-0.5">Tracked directly to BMS Leads</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="crm-card p-5 space-y-3">
          <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">Portfolio Growth Over Time</h4>
          {growth.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-xs text-[var(--text-tertiary)]">No growth records yet.</div>
          ) : (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={growth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" name="Added Projects" stroke="#269B76" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="crm-card p-5 space-y-3">
          <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">Most Viewed &amp; Engaging Projects</h4>
          {mostViewed.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-xs text-[var(--text-tertiary)]">No engagement tracked yet.</div>
          ) : (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={mostViewed}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                  <XAxis dataKey="title" tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                  <Tooltip />
                  <Bar dataKey="publicViews" name="Public Views" fill="#269B76" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="demoClicks" name="Demo Clicks" fill="#D6A85F" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Recent Enquiries */}
      <div className="crm-card p-5 space-y-3">
        <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">Recent Public Portfolio Enquiries ({enquiries.length})</h4>
        {enquiries.length === 0 ? (
          <div className="p-6 text-center text-xs text-[var(--text-tertiary)] border border-dashed border-[var(--border-color)] rounded-xl">
            No enquiries submitted from public portfolio pages yet.
          </div>
        ) : (
          <div className="space-y-2">
            {enquiries.map((l) => (
              <div key={l.id} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex flex-wrap justify-between gap-2 text-xs">
                <div>
                  <strong className="text-[var(--text-primary)]">{l.name}</strong> ({l.email}) — <span className="text-[var(--color-primary)]">{l.portfolioTitle || l.projectType}</span>
                  <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">{l.message}</div>
                </div>
                <span className="text-[10px] text-[var(--text-tertiary)]">{l.createdAt ? new Date(l.createdAt).toLocaleDateString('en-IN') : ''}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// 2. PORTFOLIO SETTINGS WORKSPACE
export function PortfolioSettingsView({
  settings,
  categories,
  canEditSettings,
  onSaveSettings,
}: {
  settings: PortfolioSettingsData;
  categories: PortfolioCategoryItem[];
  canEditSettings: boolean;
  onSaveSettings: (next: PortfolioSettingsData) => Promise<void>;
}) {
  const [draft, setDraft] = useState<PortfolioSettingsData>(settings);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await onSaveSettings(draft);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
            <Settings className="w-4 h-4 text-[var(--color-primary)]" /> Portfolio Governance, SEO &amp; Access Settings
          </h3>
          <p className="text-xs text-[var(--text-secondary)] m-0">Control website synchronization, review gates, client privacy rules, media policies &amp; RBAC</p>
        </div>
        {canEditSettings && (
          <button type="button" disabled={saving} onClick={save} className="crm-btn-primary px-4 py-2 text-xs">
            {saving ? 'Saving Settings...' : 'Save Portfolio Settings'}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
        {/* A. General Settings */}
        <div className="crm-card p-5 space-y-3">
          <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">A. General Settings</h4>
          <input value={draft.general.portfolioTitle} onChange={(e) => setDraft({ ...draft, general: { ...draft.general, portfolioTitle: e.target.value } })} placeholder="Enter company portfolio title" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
          <textarea rows={2} value={draft.general.companyIntro} onChange={(e) => setDraft({ ...draft, general: { ...draft.general, companyIntro: e.target.value } })} placeholder="Enter company introduction" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
          <div className="grid grid-cols-3 gap-2">
            <select value={draft.general.defaultCategory} onChange={(e) => setDraft({ ...draft, general: { ...draft.general, defaultCategory: e.target.value } })} className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
              {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
            <select value={draft.general.defaultLayout} onChange={(e) => setDraft({ ...draft, general: { ...draft.general, defaultLayout: e.target.value as any } })} className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
              <option value="grid">Grid View</option>
              <option value="table">Table View</option>
            </select>
            <select value={draft.general.defaultStatus} onChange={(e) => setDraft({ ...draft, general: { ...draft.general, defaultStatus: e.target.value as any } })} className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
              <option value="Draft">Draft</option>
              <option value="In Review">In Review</option>
            </select>
          </div>
        </div>

        {/* B & C. Branding & SEO */}
        <div className="crm-card p-5 space-y-3">
          <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">B &amp; C. Branding &amp; SEO Defaults</h4>
          <input value={draft.seo.defaultSeoTitle} onChange={(e) => setDraft({ ...draft, seo: { ...draft.seo, defaultSeoTitle: e.target.value } })} placeholder="Enter default SEO title" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
          <textarea rows={2} value={draft.seo.defaultMetaDescription} onChange={(e) => setDraft({ ...draft, seo: { ...draft.seo, defaultMetaDescription: e.target.value } })} placeholder="Enter default meta description" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
          <div className="grid grid-cols-2 gap-2">
            <input value={draft.seo.urlStructure} onChange={(e) => setDraft({ ...draft, seo: { ...draft.seo, urlStructure: e.target.value } })} placeholder="Enter URL structure" className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
            <input value={draft.branding.accentColor} onChange={(e) => setDraft({ ...draft, branding: { ...draft.branding, accentColor: e.target.value } })} placeholder="Enter brand accent" className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
          </div>
        </div>

        {/* D & E. Publishing & Media */}
        <div className="crm-card p-5 space-y-3">
          <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">D &amp; E. Publishing Rules &amp; Media Limits</h4>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={draft.publishing.requireReview} onChange={(e) => setDraft({ ...draft, publishing: { ...draft.publishing, requireReview: e.target.checked } })} />
            Require internal review workflow before external publication
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={draft.publishing.requireClientPermission} onChange={(e) => setDraft({ ...draft, publishing: { ...draft.publishing, requireClientPermission: e.target.checked } })} />
            Require verified Client Permission to display client details publicly
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={draft.publishing.autoSyncWebsite} onChange={(e) => setDraft({ ...draft, publishing: { ...draft.publishing, autoSyncWebsite: e.target.checked } })} />
            Synchronize Published portfolio projects with SR WEBWORKS public website
          </label>
          <div className="flex items-center gap-3 pt-1">
            <span>Max Upload Size (MB):</span>
            <input placeholder="Enter max upload size (MB)" type="number" min={1} max={50} value={draft.media.maxUploadSizeMb} onChange={(e) => setDraft({ ...draft, media: { ...draft.media, maxUploadSizeMb: Number(e.target.value) || 15 } })} className="w-20 px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
          </div>
        </div>

        {/* F. Notifications */}
        <div className="crm-card p-5 space-y-2.5">
          <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">F. Notification Triggers</h4>
          {([
            ['onCreated', 'Portfolio Project Created'],
            ['onSubmittedForReview', 'Project Submitted for Review'],
            ['onApproved', 'Project Approved'],
            ['onPublished', 'Project Published'],
            ['onUpdated', 'Project Updated'],
            ['onClientPermissionPending', 'Client Permission Pending'],
          ] as const).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(draft.notifications[key])}
                onChange={(e) => setDraft({ ...draft, notifications: { ...draft.notifications, [key]: e.target.checked } })}
              />
              {label}
            </label>
          ))}
        </div>
      </div>

      {/* G. Role-Based Access Matrix */}
      <div className="crm-card p-5 space-y-3 overflow-x-auto">
        <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">G. Role-Based Portfolio Access Control</h4>
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--border-color)] text-[var(--text-secondary)]">
              <th className="py-2 pr-4">BMS Role</th>
              <th className="py-2 px-2">Create</th>
              <th className="py-2 px-2">Edit</th>
              <th className="py-2 px-2">Publish</th>
              <th className="py-2 px-2">Delete</th>
              <th className="py-2 px-2">Categories</th>
              <th className="py-2 px-2">Analytics</th>
              <th className="py-2 px-2">Settings</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(draft.accessControl || {}).map(([roleName, perms]) => (
              <tr key={roleName} className="border-b border-[var(--border-color)]/60">
                <td className="py-2 pr-4 font-bold text-[var(--text-primary)]">{roleName}</td>
                {['create', 'edit', 'publish', 'delete', 'manageCategories', 'viewAnalytics', 'manageSettings'].map((pk) => (
                  <td key={pk} className="py-2 px-2">
                    <input
                      type="checkbox"
                      disabled={roleName === 'Super Admin' || !canEditSettings}
                      checked={Boolean(perms[pk])}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          accessControl: {
                            ...draft.accessControl,
                            [roleName]: { ...perms, [pk]: e.target.checked },
                          },
                        })
                      }
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// 3. IMPORT COMPLETED PROJECT MODAL
export function ImportCompletedProjectModal({
  open,
  importable,
  loading,
  onClose,
  onImport,
}: {
  open: boolean;
  importable: any[];
  loading: boolean;
  onClose: () => void;
  onImport: (projectId: string, overrides: any) => Promise<void>;
}) {
  const [selected, setSelected] = useState<any | null>(null);
  const [title, setTitle] = useState('');
  const [clientName, setClientName] = useState('');
  const [category, setCategory] = useState('');
  const [shortDesc, setShortDesc] = useState('');
  const [showClientName, setShowClientName] = useState(true);
  const [importing, setImporting] = useState(false);

  if (!open) return null;

  const choose = (proj: any) => {
    setSelected(proj);
    setTitle(proj.name || '');
    setClientName(proj.client || '');
    setCategory(proj.category || 'Website Development');
    setShortDesc(proj.description || '');
    setShowClientName(true);
  };

  return (
    <ModalPortal>
      <div {...backdropCloseProps(onClose)} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4">
        <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] overflow-hidden">
          <div className="px-6 py-4 border-b border-[var(--border-color)] flex justify-between items-center">
            <div>
              <h3 className="text-base font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
                <FolderInput className="w-4 h-4 text-[var(--color-primary)]" /> Import Completed Internal Project
              </h3>
              <p className="text-xs text-[var(--text-secondary)] m-0">Safely converts a completed BMS Project into a Draft Portfolio showcase without exposing budgets or internal notes</p>
            </div>
            <button type="button" onClick={onClose} className="text-[var(--text-secondary)] bg-transparent border-none cursor-pointer"><X className="w-5 h-5" /></button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
            {loading ? (
              <div className="py-10 text-center text-[var(--text-secondary)]">Scanning completed projects...</div>
            ) : !selected ? (
              importable.length === 0 ? (
                <div className="p-8 text-center text-[var(--text-tertiary)] border border-dashed border-[var(--border-color)] rounded-xl">
                  No completed projects (Status: Completed / 100% progress / Deployment phase) available yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {importable.map((proj) => (
                    <div key={proj.id} className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[var(--color-primary)]">{proj.projectCode || 'PRJ'}</span>
                          <span className="font-bold text-[var(--text-primary)] text-sm">{proj.name}</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/15 text-[var(--color-success)]">
                            {proj.status} ({proj.progress}%)
                          </span>
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                          Client: {proj.client || 'Internal'} • Phase: {proj.phase || '-'} • Completed: {proj.dueDate || '-'}
                        </div>
                      </div>
                      {proj.alreadyImported ? (
                        <span className="px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[11px] text-[var(--text-tertiary)]">
                          Already Imported
                        </span>
                      ) : (
                        <button type="button" onClick={() => choose(proj)} className="crm-btn-primary px-3.5 py-1.5 text-xs shrink-0">
                          Review &amp; Import
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )
            ) : (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-[var(--text-primary)]">
                  Imported project will be saved as <strong>Draft</strong> with <strong>Client Approval: Pending</strong>. Original internal project &amp; financial budget remain untouched.
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Public Portfolio Title</label>
                  <input placeholder="Enter public portfolio title" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Client Display Name</label>
                    <input placeholder="Enter client display name" value={clientName} onChange={(e) => setClientName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Portfolio Category</label>
                    <input placeholder="Enter portfolio category" value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Public Summary</label>
                  <textarea placeholder="Enter public summary" rows={3} value={shortDesc} onChange={(e) => setShortDesc(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={showClientName} onChange={(e) => setShowClientName(e.target.checked)} />
                  Request client permission to display client name publicly
                </label>
              </div>
            )}
          </div>

          <div className="px-6 py-3.5 border-t border-[var(--border-color)] flex justify-between gap-2">
            {selected ? (
              <>
                <button type="button" onClick={() => setSelected(null)} className="crm-btn-secondary px-4 py-2 text-xs">Back</button>
                <button
                  type="button"
                  disabled={importing}
                  onClick={async () => {
                    setImporting(true);
                    try {
                      await onImport(selected.id, { title, clientName, category, shortDescription: shortDesc, showClientName });
                      onClose();
                    } finally {
                      setImporting(false);
                    }
                  }}
                  className="crm-btn-primary px-4 py-2 text-xs"
                >
                  {importing ? 'Importing Draft...' : 'Save Imported Draft'}
                </button>
              </>
            ) : (
              <button type="button" onClick={onClose} className="crm-btn-secondary px-4 py-2 text-xs ml-auto">Close</button>
            )}
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}

// 4. NOTIFICATIONS & ACTIVITY CENTER MODAL
export function PortfolioActivityCenterModal({
  open,
  notifications,
  activities,
  onClose,
  onUpdateNotification,
  onOpenProject,
}: {
  open: boolean;
  notifications: PortfolioNotificationItem[];
  activities: PortfolioActivityItem[];
  onClose: () => void;
  onUpdateNotification: (id: string, patch: any) => Promise<void>;
  onOpenProject: (portfolioId: string) => void;
}) {
  const [tab, setTab] = useState<'notifications' | 'timeline'>('notifications');
  const [catFilter, setCatFilter] = useState('All');

  if (!open) return null;

  const filteredNotifs = notifications.filter((n) => catFilter === 'All' || n.category === catFilter);

  return (
    <ModalPortal>
      <div {...backdropCloseProps(onClose)} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4">
        <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] overflow-hidden">
          <div className="px-6 py-4 border-b border-[var(--border-color)] flex justify-between items-center">
            <div className="flex items-center gap-3">
              <Bell className="w-4 h-4 text-[var(--color-primary)]" />
              <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Portfolio Activity &amp; Notification Center</h3>
            </div>
            <button type="button" onClick={onClose} className="text-[var(--text-secondary)] bg-transparent border-none cursor-pointer"><X className="w-5 h-5" /></button>
          </div>

          <div className="px-6 pt-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-3 text-xs">
            <div className="flex gap-2">
              <button type="button" onClick={() => setTab('notifications')} className={`px-3 py-1.5 rounded-lg font-semibold ${tab === 'notifications' ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'}`}>
                Notifications ({notifications.filter((n) => !n.read).length} unread)
              </button>
              <button type="button" onClick={() => setTab('timeline')} className={`px-3 py-1.5 rounded-lg font-semibold ${tab === 'timeline' ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'}`}>
                Audit Timeline ({activities.length})
              </button>
            </div>
            {tab === 'notifications' && (
              <div className="flex gap-2">
                <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                  <option value="All">All Categories</option>
                  {Array.from(new Set(notifications.map((n) => n.category))).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <button type="button" onClick={() => onUpdateNotification('read-all', {})} className="crm-btn-secondary px-2.5 py-1">
                  Mark All Read
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-2.5 text-xs">
            {tab === 'notifications' ? (
              filteredNotifs.length === 0 ? (
                <div className="py-10 text-center text-[var(--text-tertiary)]">No notifications right now.</div>
              ) : (
                filteredNotifs.map((n) => (
                  <div key={n.id} className={`p-3 rounded-xl border flex justify-between gap-3 ${n.read ? 'bg-[var(--bg-elevated)]/60 border-[var(--border-color)]' : 'bg-[var(--color-primary-soft)] border-[var(--color-primary)]/35'}`}>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[var(--text-primary)]">{n.title}</span>
                        <span className="px-1.5 py-0.5 rounded text-[9px] bg-[var(--bg-card)] border border-[var(--border-color)]">{n.priority}</span>
                      </div>
                      <div className="text-[var(--text-secondary)]">{n.message}</div>
                      {n.portfolioId && (
                        <button type="button" onClick={() => { onOpenProject(n.portfolioId!); onClose(); }} className="text-[11px] font-semibold text-[var(--color-primary)] hover:underline bg-transparent border-none p-0 cursor-pointer">
                          View Project &rarr;
                        </button>
                      )}
                    </div>
                    <div className="flex items-start gap-1.5 shrink-0">
                      {!n.read && (
                        <button type="button" onClick={() => onUpdateNotification(n.id, { read: true })} className="p-1 text-[var(--color-primary)]" title="Mark Read">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button type="button" onClick={() => onUpdateNotification(n.id, { dismissed: true })} className="p-1 text-[var(--text-tertiary)]" title="Dismiss">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )
            ) : (
              activities.map((a) => (
                <div key={a.id} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between gap-2">
                  <div>
                    <div className="font-bold text-[var(--text-primary)]">{a.action} — <span className="text-[var(--color-primary)]">{a.projectTitle || 'System'}</span></div>
                    <div className="text-[var(--text-secondary)]">{a.details}</div>
                    {(a.previousStatus || a.newStatus) && (
                      <div className="text-[10px] text-[var(--text-tertiary)] mt-0.5">
                        Actor: {a.actor} • Transition: {a.previousStatus || 'None'} &rarr; {a.newStatus || '-'}
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] text-[var(--text-tertiary)] inline-flex items-center gap-1 shrink-0">
                    <Clock className="w-3 h-3" /> {new Date(a.timestamp).toLocaleString('en-IN')}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
