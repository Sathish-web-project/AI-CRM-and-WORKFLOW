import React, { useState } from 'react';
import {
  Globe,
  Star,
  Copy,
  Edit3,
  Eye,
  Trash2,
  Send,
  RotateCcw,
  Plus,
  ArrowUp,
  ArrowDown,
  FolderTree,
  Image as ImageIcon,
  CheckCircle2,
  AlertTriangle,
  Search,
  X,
} from 'lucide-react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import { PUBLIC_SITE_URL } from '../../utils/api';
import { resolveMediaUrl } from '../../utils/rbac';
import {
  getMissingPortfolioFields,
  PortfolioCategoryItem,
  PortfolioItem,
  PortfolioMediaItem,
  statusBadgeClass,
} from './portfolioTypes';

// 1. PUBLISHED PROJECTS TAB
export function PublishedProjectsView({
  items,
  canPublish,
  onPreview,
  onEdit,
  onWorkflow,
}: {
  items: PortfolioItem[];
  canPublish: boolean;
  onPreview: (p: PortfolioItem) => void;
  onEdit: (p: PortfolioItem) => void;
  onWorkflow: (id: string, action: string, notes?: string, extra?: any) => Promise<void>;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const published = items.filter((i) => i.status === 'Published');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Published Portfolio Projects ({published.length})</h3>
          <p className="text-xs text-[var(--text-secondary)] m-0">Live showcases currently syndicated to the public SR WEBWORKS company website</p>
        </div>
        <a href={`${PUBLIC_SITE_URL}/#work`} target="_blank" rel="noreferrer" className="crm-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 no-underline">
          <Globe className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Open Public Showcase
        </a>
      </div>

      {published.length === 0 ? (
        <div className="crm-card p-10 text-center text-xs text-[var(--text-tertiary)]">
          No published projects yet. Review &amp; approve a draft project to publish it live.
        </div>
      ) : (
        <div className="space-y-3">
          {published.map((p) => (
            <div key={p.id} className="crm-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0">
                {p.thumbnail || p.coverImage ? (
                  <img src={resolveMediaUrl(p.thumbnail || p.coverImage || '')} alt={p.title} className="w-20 h-14 rounded-xl object-cover shrink-0 border border-[var(--border-color)]" />
                ) : (
                  <div className="w-20 h-14 rounded-xl bg-[var(--color-primary-soft)] flex items-center justify-center shrink-0 text-[var(--color-primary)]">
                    <Globe className="w-5 h-5" />
                  </div>
                )}
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[var(--color-primary)]">{p.portfolioCode}</span>
                    <span className="text-sm font-bold text-[var(--text-primary)]">{p.title}</span>
                    {p.featured && <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />}
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${p.publicVisibility !== false ? 'bg-emerald-500/15 text-[var(--color-success)] border-emerald-500/30' : 'bg-slate-500/15 text-[var(--text-tertiary)] border-slate-500/25'}`}>
                      {p.publicVisibility !== false ? 'Publicly Visible' : 'Hidden from Listing'}
                    </span>
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {p.category} • Published: {p.publishedAt ? new Date(p.publishedAt).toLocaleDateString('en-IN') : 'Active'} • Updated: {p.updatedAt ? new Date(p.updatedAt).toLocaleDateString('en-IN') : '-'} • {Number(p.publicViewsCount || 0)} external views
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button type="button" onClick={() => onPreview(p)} className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5" /> Preview
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(`${PUBLIC_SITE_URL}/#work`);
                    setCopiedId(p.id);
                    setTimeout(() => setCopiedId(null), 2000);
                  }}
                  className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" /> {copiedId === p.id ? 'Copied!' : 'Copy URL'}
                </button>
                <button type="button" onClick={() => onEdit(p)} className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </button>
                <button type="button" onClick={() => onWorkflow(p.id, 'toggle_featured', undefined, { featured: !p.featured })} className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                  <Star className={`w-3.5 h-3.5 ${p.featured ? 'text-amber-400 fill-amber-400' : ''}`} /> {p.featured ? 'Unfeature' : 'Feature'}
                </button>
                {canPublish && (
                  <button type="button" onClick={() => onWorkflow(p.id, 'unpublish')} className="crm-btn-secondary px-3 py-1.5 text-xs text-[var(--color-danger)]">
                    Unpublish
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// 2. DRAFT PROJECTS TAB
export function DraftProjectsView({
  items,
  canPublish,
  onEdit,
  onPreview,
  onWorkflow,
  onDuplicate,
  onDeleteConfirm,
}: {
  items: PortfolioItem[];
  canPublish: boolean;
  onEdit: (p: PortfolioItem) => void;
  onPreview: (p: PortfolioItem) => void;
  onWorkflow: (id: string, action: string) => Promise<void>;
  onDuplicate: (p: PortfolioItem) => Promise<void>;
  onDeleteConfirm: (p: PortfolioItem) => void;
}) {
  const drafts = items.filter((i) => i.status === 'Draft' || i.status === 'In Review' || i.status === 'Changes Requested' || i.status === 'Approved' || i.status === 'Unpublished');

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Drafts &amp; Review Pipeline ({drafts.length})</h3>
        <p className="text-xs text-[var(--text-secondary)] m-0">Complete missing project details and verify client permissions prior to website publication</p>
      </div>

      {drafts.length === 0 ? (
        <div className="crm-card p-10 text-center text-xs text-[var(--text-tertiary)]">No draft or pending review projects.</div>
      ) : (
        <div className="space-y-3">
          {drafts.map((p) => {
            const missing = getMissingPortfolioFields(p);
            const completeness = Math.max(20, Math.round(((8 - missing.length) / 8) * 100));
            return (
              <div key={p.id} className="crm-card p-4 space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[var(--color-primary)]">{p.portfolioCode}</span>
                      <span className="text-sm font-bold text-[var(--text-primary)]">{p.title}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadgeClass(p.status)}`}>{p.status}</span>
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      Category: {p.category} • Created by: {p.createdBy || 'Admin'} • Updated: {p.updatedAt ? new Date(p.updatedAt).toLocaleDateString('en-IN') : '-'}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button type="button" onClick={() => onEdit(p)} className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                      <Edit3 className="w-3.5 h-3.5" /> Continue Editing
                    </button>
                    <button type="button" onClick={() => onPreview(p)} className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" /> Preview
                    </button>
                    {p.status === 'Draft' && (
                      <button type="button" onClick={() => onWorkflow(p.id, 'submit_review')} className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1 text-[var(--color-primary)]">
                        <Send className="w-3.5 h-3.5" /> Submit Review
                      </button>
                    )}
                    {canPublish && (
                      <button type="button" onClick={() => onWorkflow(p.id, 'publish')} className="crm-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                        <Globe className="w-3.5 h-3.5" /> Publish
                      </button>
                    )}
                    <button type="button" onClick={() => onDuplicate(p)} className="crm-btn-secondary px-2.5 py-1.5 text-xs">
                      Duplicate
                    </button>
                    <button type="button" onClick={() => onDeleteConfirm(p)} className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--color-danger)]">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Completion Progress + Missing Indicators */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-[var(--border-color)] text-xs">
                  <div className="flex items-center gap-2 min-w-[200px]">
                    <div className="w-32 h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                      <div className="h-full bg-[var(--color-primary)]" style={{ width: `${completeness}%` }} />
                    </div>
                    <span className="font-semibold text-[var(--text-primary)]">{completeness}% Complete</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {missing.length === 0 ? (
                      <span className="text-[11px] text-[var(--color-success)] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> All showcase requirements met
                      </span>
                    ) : (
                      missing.map((m) => (
                        <span key={m} className="px-2 py-0.5 rounded-full text-[10px] bg-amber-500/10 text-[var(--color-warning)] border border-amber-500/25 inline-flex items-center gap-1">
                          <AlertTriangle className="w-2.5 h-2.5" /> {m}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// 3. FEATURED PROJECTS TAB
export function FeaturedProjectsView({
  items,
  onPreview,
  onWorkflow,
  onUpdateFeaturedMeta,
  onReorderFeatured,
}: {
  items: PortfolioItem[];
  onPreview: (p: PortfolioItem) => void;
  onWorkflow: (id: string, action: string, notes?: string, extra?: any) => Promise<void>;
  onUpdateFeaturedMeta: (id: string, patch: Partial<PortfolioItem>) => Promise<void>;
  onReorderFeatured: (orderedIds: string[]) => Promise<void>;
}) {
  const featuredList = items
    .filter((i) => i.featured && i.status !== 'Archived')
    .sort((a, b) => Number(b.displayPriority || 0) - Number(a.displayPriority || 0));
  const candidates = items.filter((i) => !i.featured && i.status === 'Published');
  const [editingMetaId, setEditingMetaId] = useState<string | null>(null);
  const [featDesc, setFeatDesc] = useState('');
  const [featCover, setFeatCover] = useState('');

  const move = async (idx: number, dir: -1 | 1) => {
    const next = [...featuredList];
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= next.length) return;
    [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
    await onReorderFeatured(next.map((x) => x.id));
  };

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Featured Showcase Management ({featuredList.length})</h3>
        <p className="text-xs text-[var(--text-secondary)] m-0">Prioritize top published projects for prominent placement on the SR WEBWORKS homepage</p>
      </div>

      {featuredList.length === 0 ? (
        <div className="crm-card p-10 text-center text-xs text-[var(--text-tertiary)]">No featured projects yet. Publish a project first, then feature it below.</div>
      ) : (
        <div className="space-y-3">
          {featuredList.map((p, idx) => (
            <div key={p.id} className="crm-card p-4 space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-bold text-xs flex items-center justify-center shrink-0">
                    #{idx + 1}
                  </span>
                  {(p.featuredCoverImage || p.coverImage || p.thumbnail) && (
                    <img src={resolveMediaUrl(p.featuredCoverImage || p.coverImage || p.thumbnail || '')} alt="" className="w-16 h-11 rounded-lg object-cover border border-[var(--border-color)] shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[var(--text-primary)] truncate">{p.title}</div>
                    <div className="text-xs text-[var(--text-secondary)] truncate">
                      {p.category} • {p.featuredDescription || p.shortDescription || p.description}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button type="button" disabled={idx === 0} onClick={() => move(idx, -1)} className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] disabled:opacity-35">
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" disabled={idx === featuredList.length - 1} onClick={() => move(idx, 1)} className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] disabled:opacity-35">
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateFeaturedMeta(p.id, { homepageVisible: p.homepageVisible === false })}
                    className={`px-2.5 py-1.5 rounded-lg text-xs border ${p.homepageVisible !== false ? 'bg-emerald-500/15 text-[var(--color-success)] border-emerald-500/30' : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)]'}`}
                  >
                    {p.homepageVisible !== false ? 'Homepage: Visible' : 'Homepage: Hidden'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingMetaId(editingMetaId === p.id ? null : p.id);
                      setFeatDesc(p.featuredDescription || p.shortDescription || '');
                      setFeatCover(p.featuredCoverImage || p.coverImage || p.thumbnail || '');
                    }}
                    className="crm-btn-secondary px-3 py-1.5 text-xs"
                  >
                    Customize Highlight
                  </button>
                  <button type="button" onClick={() => onPreview(p)} className="crm-btn-secondary px-2.5 py-1.5 text-xs">
                    Preview
                  </button>
                  <button type="button" onClick={() => onWorkflow(p.id, 'toggle_featured', undefined, { featured: false })} className="crm-btn-secondary px-3 py-1.5 text-xs text-[var(--color-danger)]">
                    Unfeature
                  </button>
                </div>
              </div>

              {editingMetaId === p.id && (
                <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <input value={featCover} onChange={(e) => setFeatCover(e.target.value)} placeholder="Enter featured cover image URL" className="px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)]" />
                  <input value={featDesc} onChange={(e) => setFeatDesc(e.target.value)} placeholder="Enter featured homepage description" className="px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)]" />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setEditingMetaId(null)} className="crm-btn-secondary px-3 py-1.5 text-xs">Cancel</button>
                    <button
                      type="button"
                      onClick={async () => {
                        await onUpdateFeaturedMeta(p.id, { featuredCoverImage: featCover, featuredDescription: featDesc });
                        setEditingMetaId(null);
                      }}
                      className="crm-btn-primary px-3 py-1.5 text-xs"
                    >
                      Save Highlight
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {candidates.length > 0 && (
        <div className="crm-card p-4 space-y-3">
          <h4 className="text-xs font-bold text-[var(--text-primary)] m-0">Eligible Published Projects to Feature ({candidates.length})</h4>
          <div className="flex flex-wrap gap-2">
            {candidates.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onWorkflow(c.id, 'toggle_featured', undefined, { featured: true })}
                className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
              >
                <Star className="w-3.5 h-3.5 text-amber-400" /> Feature &ldquo;{c.title}&rdquo;
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// 4. ARCHIVED PROJECTS TAB
export function ArchivedProjectsView({
  items,
  categories,
  onWorkflow,
  onDeleteConfirm,
}: {
  items: PortfolioItem[];
  categories: PortfolioCategoryItem[];
  onWorkflow: (id: string, action: string) => Promise<void>;
  onDeleteConfirm: (p: PortfolioItem) => void;
}) {
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('All');

  const archived = items.filter((i) => {
    if (i.status !== 'Archived') return false;
    if (cat !== 'All' && i.category !== cat) return false;
    if (search.trim() && !`${i.title} ${i.portfolioCode} ${i.clientName}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Archived Portfolio Projects ({archived.length})</h3>
          <p className="text-xs text-[var(--text-secondary)] m-0">Archived records preserve internal project &amp; client relationships and can be restored anytime</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search archive..." className="pl-8 pr-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
          </div>
          <select value={cat} onChange={(e) => setCat(e.target.value)} className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
            <option value="All">Category: All</option>
            {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
          </select>
        </div>
      </div>

      {archived.length === 0 ? (
        <div className="crm-card p-10 text-center text-xs text-[var(--text-tertiary)]">No archived portfolio records match.</div>
      ) : (
        <div className="space-y-2.5">
          {archived.map((p) => (
            <div key={p.id} className="crm-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[var(--color-primary)]">{p.portfolioCode}</span>
                  <span className="text-sm font-bold text-[var(--text-primary)]">{p.title}</span>
                </div>
                <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Category: {p.category} • Previous Status: {p.previousStatus || 'Draft'} • Archived: {p.archivedAt ? new Date(p.archivedAt).toLocaleDateString('en-IN') : '-'}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => onWorkflow(p.id, 'restore')} className="crm-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                  <RotateCcw className="w-3.5 h-3.5" /> Restore Project
                </button>
                <button type="button" onClick={() => onDeleteConfirm(p)} className="crm-btn-secondary px-3 py-1.5 text-xs text-[var(--color-danger)] inline-flex items-center gap-1">
                  <Trash2 className="w-3.5 h-3.5" /> Delete Permanently
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// 5. PORTFOLIO CATEGORIES VIEW (CRUD + Reorder + Reassign-before-Delete)
export function PortfolioCategoriesView({
  categories,
  items,
  onSaveCategory,
  onDeleteCategory,
  onFilterByCategory,
}: {
  categories: PortfolioCategoryItem[];
  items: PortfolioItem[];
  onSaveCategory: (data: Partial<PortfolioCategoryItem>, id?: string) => Promise<void>;
  onDeleteCategory: (id: string, reassignTo?: string) => Promise<void>;
  onFilterByCategory: (catName: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PortfolioCategoryItem | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [desc, setDesc] = useState('');
  const [parentCategory, setParentCategory] = useState('');
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');

  const [reassignTarget, setReassignTarget] = useState<PortfolioCategoryItem | null>(null);
  const [reassignTo, setReassignTo] = useState('');

  const openModal = (c?: PortfolioCategoryItem) => {
    setEditing(c || null);
    setName(c?.name || '');
    setCode(c?.categoryCode || `PTF-CAT-${String(categories.length + 1).padStart(2, '0')}`);
    setDesc(c?.description || '');
    setParentCategory(c?.parentCategory || '');
    setStatus(c?.status || 'Active');
    setSeoTitle(c?.seoTitle || '');
    setSeoDescription(c?.seoDescription || '');
    setModalOpen(true);
  };

  const shown = categories.filter((c) => !search.trim() || `${c.name} ${c.categoryCode} ${c.description}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Portfolio Categories ({categories.length})</h3>
          <p className="text-xs text-[var(--text-secondary)] m-0">Organize company capabilities and protect linked projects during category edits or removal</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search categories..." className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs" />
          <button type="button" onClick={() => openModal()} className="crm-btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5" /> Add Category
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {shown.map((c) => {
          const count = items.filter((p) => p.category === c.name).length;
          return (
            <div key={c.id} className="crm-card p-5 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-bold text-[var(--color-primary)]">{c.categoryCode}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${c.status === 'Active' ? 'bg-emerald-500/15 text-[var(--color-success)]' : 'bg-slate-500/15 text-[var(--text-tertiary)]'}`}>
                    {c.status}
                  </span>
                </div>
                <div className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                  <FolderTree className="w-4 h-4 text-[var(--color-primary)]" /> {c.name}
                </div>
                <p className="text-xs text-[var(--text-secondary)] m-0 line-clamp-2">{c.description}</p>
              </div>

              <div className="pt-2 border-t border-[var(--border-color)] flex items-center justify-between text-xs">
                <button type="button" onClick={() => onFilterByCategory(c.name)} className="text-[var(--color-primary)] font-semibold hover:underline bg-transparent border-none cursor-pointer p-0">
                  {count} associated projects
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSaveCategory({ status: c.status === 'Active' ? 'Inactive' : 'Active' }, c.id)}
                    className="crm-btn-secondary px-2 py-1 text-[10px]"
                  >
                    {c.status === 'Active' ? 'Deactivate' : 'Activate'}
                  </button>
                  <button type="button" onClick={() => openModal(c)} className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (count > 0) {
                        const alt = categories.find((x) => x.id !== c.id)?.name || '';
                        setReassignTo(alt);
                        setReassignTarget(c);
                      } else {
                        onDeleteCategory(c.id);
                      }
                    }}
                    className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--color-danger)]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add/Edit Category Modal */}
      {modalOpen && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setModalOpen(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-base font-bold text-[var(--text-primary)] m-0">{editing ? 'Edit Category' : 'Add Portfolio Category'}</h3>
                <button type="button" onClick={() => setModalOpen(false)} className="text-[var(--text-secondary)] bg-transparent border-none cursor-pointer"><X className="w-5 h-5" /></button>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await onSaveCategory(
                    { name, categoryCode: code, description: desc, parentCategory, status, seoTitle, seoDescription },
                    editing?.id
                  );
                  setModalOpen(false);
                }}
                className="space-y-3 text-xs"
              >
                <div className="grid grid-cols-2 gap-3">
                  <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter category name" className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                  <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Enter category code" className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] font-mono" />
                </div>
                <textarea rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Enter category description" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                <div className="grid grid-cols-2 gap-3">
                  <select value={parentCategory} onChange={(e) => setParentCategory(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                    <option value="">Select selection</option>
                    {categories.filter((x) => x.id !== editing?.id).map((x) => <option key={x.id} value={x.name}>{x.name}</option>)}
                  </select>
                  <select value={status} onChange={(e) => setStatus(e.target.value as any)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
                <input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} placeholder="Enter SEO title" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                <input value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} placeholder="Enter SEO meta description" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setModalOpen(false)} className="crm-btn-secondary px-4 py-2">Cancel</button>
                  <button type="submit" className="crm-btn-primary px-4 py-2">Save Category</button>
                </div>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Reassign Before Safe Delete Modal */}
      {reassignTarget && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setReassignTarget(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-4 text-xs">
              <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Reassign Linked Projects Before Deletion</h3>
              <p className="text-[var(--text-secondary)] m-0">
                <strong>{reassignTarget.name}</strong> has linked portfolio projects. Select a replacement category so zero projects lose categorization:
              </p>
              <select value={reassignTo} onChange={(e) => setReassignTo(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                {categories.filter((x) => x.id !== reassignTarget.id).map((x) => <option key={x.id} value={x.name}>{x.name}</option>)}
              </select>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setReassignTarget(null)} className="crm-btn-secondary px-3 py-2">Cancel</button>
                <button
                  type="button"
                  disabled={!reassignTo}
                  onClick={async () => {
                    await onDeleteCategory(reassignTarget.id, reassignTo);
                    setReassignTarget(null);
                  }}
                  className="crm-btn-primary px-4 py-2"
                >
                  Reassign &amp; Delete
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}

// 6. CENTRALIZED MEDIA MANAGER TAB
export function PortfolioMediaManagerView({
  media,
  projects,
  onSetCover,
  onDeleteMedia,
  onRefresh,
}: {
  media: PortfolioMediaItem[];
  projects: PortfolioItem[];
  onSetCover: (portfolioId: string, url: string) => Promise<void>;
  onDeleteMedia: (portfolioId: string, url: string) => Promise<void>;
  onRefresh: () => Promise<void>;
}) {
  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  const filtered = media.filter((m) => {
    if (projectFilter !== 'All' && m.portfolioId !== projectFilter) return false;
    if (typeFilter === 'image' && !String(m.mimeType || 'image/jpeg').startsWith('image/')) return false;
    if (typeFilter === 'video' && !String(m.mimeType || '').startsWith('video/')) return false;
    if (typeFilter === 'cover' && !m.isCover) return false;
    if (search.trim() && !`${m.filename} ${m.caption} ${m.portfolioTitle}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Portfolio Media Library ({filtered.length})</h3>
          <p className="text-xs text-[var(--text-secondary)] m-0">Manage screenshots, cover images, alt text &amp; demos securely (private internal client documents are isolated)</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search media..." className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
          <select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
            <option value="All">All Projects</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
            <option value="All">All Types</option>
            <option value="image">Images</option>
            <option value="video">Videos</option>
            <option value="cover">Cover Images</option>
          </select>
          <button type="button" onClick={onRefresh} className="crm-btn-secondary px-3 py-1.5">Refresh</button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="crm-card p-10 text-center text-xs text-[var(--text-tertiary)]">
          No portfolio media uploaded yet. Upload screenshots or cover visuals inside any project form (Step 6).
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filtered.map((m) => (
            <div key={m.id} className="crm-card overflow-hidden flex flex-col justify-between">
              <div className="relative h-40 bg-[var(--bg-elevated)]">
                {String(m.mimeType || '').startsWith('video/') ? (
                  <div className="h-full flex items-center justify-center text-xs font-bold text-[var(--color-primary)]">DEMO VIDEO</div>
                ) : (
                  <img src={resolveMediaUrl(m.url)} alt={m.altText || m.caption || ''} className="w-full h-full object-cover" />
                )}
                {m.isCover && (
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--color-primary)] text-[var(--text-on-primary)]">
                    Cover
                  </span>
                )}
              </div>
              <div className="p-3 space-y-2 text-xs">
                <div className="font-bold text-[var(--text-primary)] truncate">{m.caption || m.filename}</div>
                <div className="text-[11px] text-[var(--text-secondary)] truncate flex items-center gap-1">
                  <ImageIcon className="w-3 h-3 shrink-0" /> {m.portfolioTitle} ({m.category})
                </div>
                <div className="flex justify-between items-center pt-1">
                  {m.portfolioId && !m.isCover ? (
                    <button type="button" onClick={() => onSetCover(m.portfolioId!, m.url)} className="crm-btn-secondary px-2 py-1 text-[10px]">
                      Set Cover
                    </button>
                  ) : (
                    <span className="text-[10px] text-[var(--text-tertiary)]">{m.isCover ? 'Active Cover' : ''}</span>
                  )}
                  {m.portfolioId && (
                    <button type="button" onClick={() => onDeleteMedia(m.portfolioId!, m.url)} className="p-1 text-[var(--color-danger)] bg-transparent border-none cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
