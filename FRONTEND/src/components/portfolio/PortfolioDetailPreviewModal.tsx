import React, { useState } from 'react';
import {
  X,
  Globe,
  ExternalLink,
  Code2,
  Star,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Send,
  Archive,
  RotateCcw,
  Share2,
  ListTodo,
  FileText,
  Edit3,
  Copy,
} from 'lucide-react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import { PUBLIC_SITE_URL } from '../../utils/api';
import { resolveMediaUrl } from '../../utils/rbac';
import {
  getMissingPortfolioFields,
  PortfolioItem,
  statusBadgeClass,
} from './portfolioTypes';

interface PortfolioDetailPreviewModalProps {
  item: PortfolioItem | null;
  canPublish: boolean;
  leads: any[];
  deals: any[];
  onClose: () => void;
  onEdit: (p: PortfolioItem) => void;
  onWorkflow: (id: string, action: string, notes?: string) => Promise<void>;
  onCreatePrepTask: (p: PortfolioItem) => Promise<void>;
  onShareToSales: (portfolioId: string, targetType: 'lead' | 'deal', targetId: string) => Promise<void>;
  onCreateCaseStudy: (p: PortfolioItem) => void;
}

export default function PortfolioDetailPreviewModal({
  item,
  canPublish,
  leads,
  deals,
  onClose,
  onEdit,
  onWorkflow,
  onCreatePrepTask,
  onShareToSales,
  onCreateCaseStudy,
}: PortfolioDetailPreviewModalProps) {
  const [previewMode, setPreviewMode] = useState<'internal' | 'public'>('internal');
  const [reviewNote, setReviewNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareType, setShareType] = useState<'deal' | 'lead'>('deal');
  const [shareTargetId, setShareTargetId] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (!item) return null;

  const isSavedRecord = Boolean(item.id && item.id !== 'preview');
  const missing = getMissingPortfolioFields(item);
  const publicUrl = `${PUBLIC_SITE_URL}/#work`;

  const runWorkflow = async (action: string) => {
    if (!isSavedRecord) return;
    setBusy(true);
    try {
      await onWorkflow(item.id, action, reviewNote.trim() || undefined);
      setReviewNote('');
    } finally {
      setBusy(false);
    }
  };

  const shownClientName =
    previewMode === 'public' && item.showClientName === false
      ? 'Confidential Client'
      : item.clientCompany || item.clientName || 'Enterprise Partner';

  return (
    <ModalPortal>
      <div
        {...backdropCloseProps(onClose)}
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5"
      >
        <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="px-6 py-4 border-b border-[var(--border-color)] flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-[var(--color-primary)]">{item.portfolioCode}</span>
                <span className="text-xs text-[var(--text-secondary)]">{item.category}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadgeClass(item.status)}`}>
                  {item.status}
                </span>
                {item.featured && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-400 inline-flex items-center gap-1">
                    <Star className="w-3 h-3 fill-amber-400" /> Featured
                  </span>
                )}
              </div>
              <h2 className="text-lg font-bold text-[var(--text-primary)] m-0 mt-0.5 truncate">{item.title}</h2>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-xl p-0.5 bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs">
                <button
                  type="button"
                  onClick={() => setPreviewMode('internal')}
                  className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${previewMode === 'internal' ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]' : 'text-[var(--text-secondary)]'}`}
                >
                  Internal Review
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('public')}
                  className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${previewMode === 'public' ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]' : 'text-[var(--text-secondary)]'}`}
                >
                  Public Preview
                </button>
              </div>
              <button type="button" onClick={onClose} className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-transparent border-none cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {/* Hero Visual */}
            {(item.coverImage || item.thumbnail) && (
              <div className="rounded-2xl overflow-hidden border border-[var(--border-color)] max-h-72">
                <img
                  src={resolveMediaUrl(item.coverImage || item.thumbnail || '')}
                  alt={item.title}
                  className="w-full h-72 object-cover"
                />
              </div>
            )}

            {/* Internal Review Banner */}
            {previewMode === 'internal' && (
              <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[var(--color-primary)]" />
                    Client Permission Status:{' '}
                    <span className="text-[var(--color-primary)]">{item.clientApprovalStatus || 'Approved'}</span>
                    <span className="text-[var(--text-tertiary)] font-normal ml-2">
                      ({item.showClientName !== false ? 'Name Visible' : 'Name Hidden'} • {item.showClientLogo ? 'Logo Visible' : 'Logo Hidden'})
                    </span>
                  </div>
                  {item.relatedProjectName && (
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold">
                      Linked Project: {item.relatedProjectName}
                    </span>
                  )}
                </div>

                {missing.length > 0 && (
                  <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-[var(--color-warning)] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Incomplete before publication: {missing.join(', ')}</span>
                  </div>
                )}

                {isSavedRecord && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <input
                      value={reviewNote}
                      onChange={(e) => setReviewNote(e.target.value)}
                      placeholder="Enter optional review comment or change request note"
                      className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                    />
                    {item.status === 'Draft' && (
                      <button type="button" disabled={busy} onClick={() => runWorkflow('submit_review')} className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                        <Send className="w-3.5 h-3.5" /> Submit Review
                      </button>
                    )}
                    {canPublish && (item.status === 'In Review' || item.status === 'Draft' || item.status === 'Changes Requested') && (
                      <button type="button" disabled={busy} onClick={() => runWorkflow('approve')} className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1 text-[var(--color-success)]">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                      </button>
                    )}
                    {canPublish && item.status === 'In Review' && (
                      <button type="button" disabled={busy} onClick={() => runWorkflow('request_changes')} className="crm-btn-secondary px-3 py-1.5 text-xs text-[var(--color-danger)]">
                        Request Changes
                      </button>
                    )}
                    {canPublish && item.status !== 'Published' && item.status !== 'Archived' && (
                      <button type="button" disabled={busy} onClick={() => runWorkflow('publish')} className="crm-btn-primary px-3.5 py-1.5 text-xs inline-flex items-center gap-1">
                        <Globe className="w-3.5 h-3.5" /> Publish to Website
                      </button>
                    )}
                    {canPublish && item.status === 'Published' && (
                      <button type="button" disabled={busy} onClick={() => runWorkflow('unpublish')} className="crm-btn-secondary px-3 py-1.5 text-xs">
                        Unpublish
                      </button>
                    )}
                    {item.status === 'Archived' ? (
                      <button type="button" disabled={busy} onClick={() => runWorkflow('restore')} className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                        <RotateCcw className="w-3.5 h-3.5" /> Restore
                      </button>
                    ) : (
                      <button type="button" disabled={busy} onClick={() => runWorkflow('archive')} className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                        <Archive className="w-3.5 h-3.5" /> Archive
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                <div className="text-[10px] text-[var(--text-tertiary)] uppercase">Client</div>
                <div className="font-bold text-[var(--text-primary)] mt-0.5">{shownClientName}</div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                <div className="text-[10px] text-[var(--text-tertiary)] uppercase">Industry</div>
                <div className="font-bold text-[var(--text-primary)] mt-0.5">{item.industry || item.category}</div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                <div className="text-[10px] text-[var(--text-tertiary)] uppercase">Completed</div>
                <div className="font-bold text-[var(--text-primary)] mt-0.5">{item.completionDate || 'Completed'}</div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                <div className="text-[10px] text-[var(--text-tertiary)] uppercase">Engagement</div>
                <div className="font-bold text-[var(--color-primary)] mt-0.5">
                  {Number(item.publicViewsCount || 0)} views • {Number(item.enquiriesCount || 0)} enquiries
                </div>
              </div>
            </div>

            {/* Descriptions & Narrative */}
            <div className="space-y-3 text-xs text-[var(--text-secondary)] leading-relaxed">
              <div>
                <h4 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider mb-1">Overview</h4>
                <p className="m-0 whitespace-pre-wrap">{item.detailedDescription || item.description || item.shortDescription || '—'}</p>
              </div>

              {(previewMode === 'internal' || item.showProjectDetails !== false) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                    <h4 className="text-xs font-bold text-[var(--text-primary)] mb-1">Challenges &amp; Problem</h4>
                    <p className="m-0 whitespace-pre-wrap">{item.challenges || item.problemStatement || '—'}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                    <h4 className="text-xs font-bold text-[var(--text-primary)] mb-1">Solution Delivered</h4>
                    <p className="m-0 whitespace-pre-wrap">{item.solutionsProvided || item.solution || '—'}</p>
                  </div>
                </div>
              )}

              {(item.keyFeatures?.length || item.deliverables?.length) ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {item.keyFeatures && item.keyFeatures.length > 0 && (
                    <div>
                      <h4 className="text-xs font-bold text-[var(--text-primary)] mb-1">Key Features</h4>
                      <ul className="list-disc pl-4 space-y-1 m-0">
                        {item.keyFeatures.map((f, i) => <li key={i}>{f}</li>)}
                      </ul>
                    </div>
                  )}
                  {item.deliverables && item.deliverables.length > 0 && (
                    <div>
                      <h4 className="text-xs font-bold text-[var(--text-primary)] mb-1">Final Deliverables</h4>
                      <ul className="list-disc pl-4 space-y-1 m-0">
                        {item.deliverables.map((d, i) => <li key={i}>{d}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              ) : null}

              {(item.outcomes || item.businessImpact || item.measurableResults) && (
                <div className="p-3.5 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/25 text-[var(--text-primary)]">
                  <h4 className="text-xs font-bold text-[var(--color-primary)] mb-1">Verified Results &amp; Business Impact</h4>
                  <p className="m-0 whitespace-pre-wrap">{item.businessImpact || item.measurableResults || item.outcomes}</p>
                </div>
              )}

              {item.clientTestimonial && (previewMode === 'internal' || item.showClientName !== false) && (
                <blockquote className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border-l-4 border-[var(--color-primary)] italic text-[var(--text-primary)] m-0">
                  &ldquo;{item.clientTestimonial}&rdquo; — {shownClientName}
                </blockquote>
              )}
            </div>

            {/* Tech Tags */}
            {(item.technologies || []).length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {item.technologies.map((t) => (
                  <span key={t} className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[11px] font-medium text-[var(--text-primary)]">
                    {t}
                  </span>
                ))}
              </div>
            )}

            {/* Gallery */}
            {(item.gallery || []).length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-[var(--text-primary)] mb-2">Project Gallery</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {(item.gallery || []).map((url, idx) => (
                    <img key={idx} src={resolveMediaUrl(url)} alt={`${item.title} screenshot ${idx + 1}`} className="h-32 w-full object-cover rounded-xl border border-[var(--border-color)]" />
                  ))}
                </div>
              </div>
            )}

            {/* Approval History */}
            {previewMode === 'internal' && (item.approvals || []).length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-[var(--text-primary)] mb-2">Approval &amp; Review History</h4>
                <div className="space-y-1.5">
                  {(item.approvals || []).slice(0, 6).map((a) => (
                    <div key={a.id} className="text-[11px] p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between gap-2">
                      <span><strong>{a.action}</strong> by {a.actor}{a.notes ? ` — "${a.notes}"` : ''}</span>
                      <span className="text-[var(--text-tertiary)] shrink-0">{new Date(a.timestamp).toLocaleDateString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Share to Sales Panel */}
            {shareOpen && isSavedRecord && (
              <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--color-primary)]/35 space-y-2 text-xs">
                <div className="font-bold text-[var(--text-primary)]">Share Portfolio Reference with Sales Lead or Pipeline Deal</div>
                <div className="flex flex-wrap gap-2">
                  <select value={shareType} onChange={(e) => { setShareType(e.target.value as any); setShareTargetId(''); }} className="px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)]">
                    <option value="deal">Pipeline Deal</option>
                    <option value="lead">Sales Lead</option>
                  </select>
                  <select value={shareTargetId} onChange={(e) => setShareTargetId(e.target.value)} className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)]">
                    <option value="">Select linked deal or lead</option>
                    {(shareType === 'deal' ? deals : leads).map((x) => (
                      <option key={x.id} value={x.id}>{x.title || x.name} ({x.clientName || x.company || x.email || ''})</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!shareTargetId}
                    onClick={async () => {
                      await onShareToSales(item.id, shareType, shareTargetId);
                      setShareOpen(false);
                    }}
                    className="crm-btn-primary px-3 py-1.5 text-xs disabled:opacity-40"
                  >
                    Attach Portfolio
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-3.5 border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {(item.liveUrl || item.projectUrl) && (
                <a href={item.liveUrl || item.projectUrl} target="_blank" rel="noreferrer" className="crm-btn-secondary px-3 py-1.5 inline-flex items-center gap-1 no-underline">
                  <ExternalLink className="w-3.5 h-3.5" /> Live Site
                </a>
              )}
              {item.githubUrl && (
                <a href={item.githubUrl} target="_blank" rel="noreferrer" className="crm-btn-secondary px-3 py-1.5 inline-flex items-center gap-1 no-underline">
                  <Code2 className="w-3.5 h-3.5" /> Repository
                </a>
              )}
              {item.status === 'Published' && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(publicUrl);
                    setCopiedUrl(true);
                    setTimeout(() => setCopiedUrl(false), 2000);
                  }}
                  className="crm-btn-secondary px-3 py-1.5 inline-flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" /> {copiedUrl ? 'Copied Public Link!' : 'Copy Public URL'}
                </button>
              )}
            </div>

            {isSavedRecord && (
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => setShareOpen((s) => !s)} className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                  <Share2 className="w-3.5 h-3.5" /> Share to Sales
                </button>
                <button type="button" onClick={() => onCreatePrepTask(item)} className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                  <ListTodo className="w-3.5 h-3.5" /> Prep Task
                </button>
                <button type="button" onClick={() => { onClose(); onCreateCaseStudy(item); }} className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5" /> Case Study
                </button>
                <button type="button" onClick={() => { onClose(); onEdit(item); }} className="crm-btn-primary px-3.5 py-1.5 text-xs inline-flex items-center gap-1">
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
