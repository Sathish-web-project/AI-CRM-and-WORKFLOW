import React, { useEffect, useState } from 'react';
import {
  FileText,
  Plus,
  Edit3,
  Trash2,
  Eye,
  Globe,
  Send,
  Archive,
  X,
  Link2,
} from 'lucide-react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import { resolveMediaUrl } from '../../utils/rbac';
import {
  CaseStudyItem,
  PortfolioItem,
  splitLines,
  statusBadgeClass,
} from './portfolioTypes';

export default function PortfolioCaseStudiesView({
  caseStudies,
  projects,
  services,
  canPublish,
  initialPresetPortfolio,
  onClearPreset,
  onSaveCaseStudy,
  onDeleteCaseStudy,
}: {
  caseStudies: CaseStudyItem[];
  projects: PortfolioItem[];
  services: any[];
  canPublish: boolean;
  initialPresetPortfolio?: PortfolioItem | null;
  onClearPreset?: () => void;
  onSaveCaseStudy: (data: Partial<CaseStudyItem>, id?: string) => Promise<void>;
  onDeleteCaseStudy: (id: string) => Promise<void>;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CaseStudyItem | null>(null);
  const [previewItem, setPreviewItem] = useState<CaseStudyItem | null>(null);
  const [statusFilter, setStatusFilter] = useState('All');

  // 17-field state
  const [title, setTitle] = useState('');
  const [relatedPortfolioId, setRelatedPortfolioId] = useState('');
  const [relatedPortfolioTitle, setRelatedPortfolioTitle] = useState('');
  const [relatedServiceId, setRelatedServiceId] = useState('');
  const [relatedServiceName, setRelatedServiceName] = useState('');
  const [projectOverview, setProjectOverview] = useState('');
  const [clientBackground, setClientBackground] = useState('');
  const [businessProblem, setBusinessProblem] = useState('');
  const [objectives, setObjectives] = useState('');
  const [challenges, setChallenges] = useState('');
  const [proposedSolution, setProposedSolution] = useState('');
  const [developmentProcess, setDevelopmentProcess] = useState('');
  const [technologiesText, setTechnologiesText] = useState('');
  const [keyFeaturesText, setKeyFeaturesText] = useState('');
  const [implementationDetails, setImplementationDetails] = useState('');
  const [finalDeliverablesText, setFinalDeliverablesText] = useState('');
  const [resultsAchievements, setResultsAchievements] = useState('');
  const [clientFeedback, setClientFeedback] = useState('');
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);

  useEffect(() => {
    if (initialPresetPortfolio) {
      openCreateFromPortfolio(initialPresetPortfolio);
      onClearPreset?.();
    }
  }, [initialPresetPortfolio]);

  const openCreateFromPortfolio = (p?: PortfolioItem) => {
    setEditing(null);
    setTitle(p ? `${p.title} — Business Case Study` : '');
    setRelatedPortfolioId(p?.id || '');
    setRelatedPortfolioTitle(p?.title || '');
    setRelatedServiceId(p?.relatedServiceId || '');
    setRelatedServiceName(p?.relatedServiceName || '');
    setProjectOverview(p?.detailedDescription || p?.description || p?.shortDescription || '');
    setClientBackground(
      p
        ? `${p.showClientName !== false ? p.clientCompany || p.clientName || 'Client Organization' : 'Confidential Client'}${p.industry ? ` (${p.industry})` : ''}`
        : ''
    );
    setBusinessProblem(p?.businessRequirements || p?.challenges || p?.problemStatement || '');
    setObjectives(p?.objectives || '');
    setChallenges(p?.challenges || p?.problemStatement || '');
    setProposedSolution(p?.solutionsProvided || p?.solution || '');
    setDevelopmentProcess(p?.developmentApproach || '');
    setTechnologiesText((p?.technologies || []).join(', '));
    setKeyFeaturesText((p?.keyFeatures || []).join('\n'));
    setImplementationDetails(p?.scope || '');
    setFinalDeliverablesText((p?.deliverables || []).join('\n'));
    setResultsAchievements(p?.businessImpact || p?.measurableResults || p?.outcomes || '');
    setClientFeedback(p?.clientTestimonial || p?.clientFeedback || '');
    setGalleryUrls(Array.isArray(p?.gallery) ? p.gallery : []);
    setModalOpen(true);
  };

  const openEdit = (cs: CaseStudyItem) => {
    setEditing(cs);
    setTitle(cs.title || '');
    setRelatedPortfolioId(cs.relatedPortfolioId || '');
    setRelatedPortfolioTitle(cs.relatedPortfolioTitle || '');
    setRelatedServiceId(cs.relatedServiceId || '');
    setRelatedServiceName(cs.relatedServiceName || '');
    setProjectOverview(cs.projectOverview || '');
    setClientBackground(cs.clientBackground || '');
    setBusinessProblem(cs.businessProblem || '');
    setObjectives(cs.objectives || '');
    setChallenges(cs.challenges || '');
    setProposedSolution(cs.proposedSolution || '');
    setDevelopmentProcess(cs.developmentProcess || '');
    setTechnologiesText((cs.technologies || []).join(', '));
    setKeyFeaturesText((cs.keyFeatures || []).join('\n'));
    setImplementationDetails(cs.implementationDetails || '');
    setFinalDeliverablesText((cs.finalDeliverables || []).join('\n'));
    setResultsAchievements(cs.resultsAchievements || '');
    setClientFeedback(cs.clientFeedback || '');
    setGalleryUrls(cs.gallery || []);
    setModalOpen(true);
  };

  const handleSave = async (nextStatus: CaseStudyItem['status']) => {
    if (!title.trim()) return;
    await onSaveCaseStudy(
      {
        title: title.trim(),
        relatedPortfolioId,
        relatedPortfolioTitle,
        relatedServiceId,
        relatedServiceName,
        projectOverview: projectOverview.trim(),
        clientBackground: clientBackground.trim(),
        businessProblem: businessProblem.trim(),
        objectives: objectives.trim(),
        challenges: challenges.trim(),
        proposedSolution: proposedSolution.trim(),
        developmentProcess: developmentProcess.trim(),
        technologies: technologiesText.split(',').map((s) => s.trim()).filter(Boolean),
        keyFeatures: splitLines(keyFeaturesText),
        implementationDetails: implementationDetails.trim(),
        finalDeliverables: splitLines(finalDeliverablesText),
        resultsAchievements: resultsAchievements.trim(),
        clientFeedback: clientFeedback.trim(),
        gallery: galleryUrls,
        status: nextStatus,
      },
      editing?.id
    );
    setModalOpen(false);
  };

  const shown = caseStudies.filter((c) => statusFilter === 'All' || c.status === statusFilter);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Case Studies ({caseStudies.length})</h3>
          <p className="text-xs text-[var(--text-secondary)] m-0">In-depth problem-to-solution narratives linked directly to showcased projects &amp; services</p>
        </div>
        <div className="flex items-center gap-2">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs">
            <option value="All">All Status</option>
            <option value="Draft">Draft</option>
            <option value="In Review">In Review</option>
            <option value="Published">Published</option>
            <option value="Archived">Archived</option>
          </select>
          <button type="button" onClick={() => openCreateFromPortfolio()} className="crm-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5" /> Create Case Study
          </button>
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="crm-card p-10 text-center text-xs text-[var(--text-tertiary)]">
          No case studies created yet. Click &ldquo;Create Case Study&rdquo; or generate one from any portfolio project.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {shown.map((cs) => (
            <div key={cs.id} className="crm-card p-5 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[var(--color-primary)]">{cs.caseStudyCode}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadgeClass(cs.status)}`}>{cs.status}</span>
                </div>
                <h4 className="text-base font-bold text-[var(--text-primary)] m-0">{cs.title}</h4>
                {cs.relatedPortfolioTitle && (
                  <div className="text-[11px] text-[var(--color-primary)] font-medium inline-flex items-center gap-1">
                    <Link2 className="w-3 h-3" /> Linked Project: {cs.relatedPortfolioTitle}
                  </div>
                )}
                <p className="text-xs text-[var(--text-secondary)] m-0 line-clamp-2">{cs.projectOverview || cs.businessProblem}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-color)]">
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => setPreviewItem(cs)} className="crm-btn-secondary px-2.5 py-1.5 text-xs inline-flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" /> Preview
                  </button>
                  <button type="button" onClick={() => openEdit(cs)} className="crm-btn-secondary px-2.5 py-1.5 text-xs inline-flex items-center gap-1">
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                </div>
                <div className="flex items-center gap-1.5">
                  {cs.status === 'Draft' && (
                    <button type="button" onClick={() => onSaveCaseStudy({ status: 'In Review' }, cs.id)} className="crm-btn-secondary px-2.5 py-1.5 text-xs inline-flex items-center gap-1">
                      <Send className="w-3 h-3" /> Review
                    </button>
                  )}
                  {canPublish && cs.status !== 'Published' && (
                    <button type="button" onClick={() => onSaveCaseStudy({ status: 'Published' }, cs.id)} className="crm-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                      <Globe className="w-3 h-3" /> Publish
                    </button>
                  )}
                  {canPublish && cs.status === 'Published' && (
                    <button type="button" onClick={() => onSaveCaseStudy({ status: 'Unpublished' }, cs.id)} className="crm-btn-secondary px-2.5 py-1.5 text-xs">
                      Unpublish
                    </button>
                  )}
                  {cs.status !== 'Archived' && (
                    <button type="button" onClick={() => onSaveCaseStudy({ status: 'Archived' }, cs.id)} className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)]" title="Archive Case Study">
                      <Archive className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button type="button" onClick={() => onDeleteCaseStudy(cs.id)} className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--color-danger)]">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Case Study Editor Modal */}
      {modalOpen && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setModalOpen(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] overflow-hidden">
              <div className="px-6 py-4 border-b border-[var(--border-color)] flex justify-between items-center">
                <h3 className="text-base font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[var(--color-primary)]" />
                  {editing ? `Edit Case Study • ${editing.caseStudyCode}` : 'Create Structured Case Study'}
                </h3>
                <button type="button" onClick={() => setModalOpen(false)} className="text-[var(--text-secondary)] bg-transparent border-none cursor-pointer"><X className="w-5 h-5" /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">1. Case Study Title *</label>
                    <input placeholder="Enter case study title" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Link Portfolio Project</label>
                    <select
                      value={relatedPortfolioId}
                      onChange={(e) => {
                        const p = projects.find((x) => x.id === e.target.value);
                        setRelatedPortfolioId(e.target.value);
                        setRelatedPortfolioTitle(p?.title || '');
                        if (p && !title) setTitle(`${p.title} Case Study`);
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]"
                    >
                      <option value="">Select portfolio project</option>
                      {projects.map((p) => <option key={p.id} value={p.id}>{p.portfolioCode} — {p.title}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">2. Project Overview</label>
                    <textarea placeholder="Enter project overview" rows={3} value={projectOverview} onChange={(e) => setProjectOverview(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">3. Client Background (Authorized Info Only)</label>
                    <textarea placeholder="Enter client background" rows={3} value={clientBackground} onChange={(e) => setClientBackground(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">4. Business Problem</label>
                    <textarea placeholder="Enter business problem" rows={3} value={businessProblem} onChange={(e) => setBusinessProblem(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">5. Project Objectives</label>
                    <textarea placeholder="Enter project objectives" rows={3} value={objectives} onChange={(e) => setObjectives(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">6. Technical &amp; Operational Challenges</label>
                    <textarea placeholder="Enter technical & operational challenges" rows={3} value={challenges} onChange={(e) => setChallenges(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">7. Proposed Solution</label>
                    <textarea placeholder="Enter proposed solution" rows={3} value={proposedSolution} onChange={(e) => setProposedSolution(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">8. Development Process</label>
                    <textarea placeholder="Enter development process" rows={2} value={developmentProcess} onChange={(e) => setDevelopmentProcess(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">9. Technologies Used (comma separated)</label>
                    <textarea placeholder="Enter technologies used" rows={2} value={technologiesText} onChange={(e) => setTechnologiesText(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">10. Key Features (one per line)</label>
                    <textarea placeholder="Enter key features" rows={3} value={keyFeaturesText} onChange={(e) => setKeyFeaturesText(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">11. Final Deliverables (one per line)</label>
                    <textarea placeholder="Enter final deliverables" rows={3} value={finalDeliverablesText} onChange={(e) => setFinalDeliverablesText(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">12. Implementation Details</label>
                  <textarea placeholder="Enter implementation details" rows={3} value={implementationDetails} onChange={(e) => setImplementationDetails(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">13. Results &amp; Achievements (Factual Only)</label>
                    <textarea placeholder="Enter results & achievements" rows={2} value={resultsAchievements} onChange={(e) => setResultsAchievements(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">14. Client Feedback</label>
                    <textarea placeholder="Enter client feedback" rows={2} value={clientFeedback} onChange={(e) => setClientFeedback(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">15. Related Service</label>
                    <select
                      value={relatedServiceId}
                      onChange={(e) => {
                        const s = services.find((x) => x.id === e.target.value);
                        setRelatedServiceId(e.target.value);
                        setRelatedServiceName(s?.name || '');
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]"
                    >
                      <option value="">Select related service</option>
                      {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              <div className="px-6 py-3.5 border-t border-[var(--border-color)] flex flex-wrap justify-between gap-2">
                <button type="button" onClick={() => setModalOpen(false)} className="crm-btn-secondary px-4 py-2 text-xs">Cancel</button>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => handleSave('Draft')} className="crm-btn-secondary px-4 py-2 text-xs">Save Draft</button>
                  <button type="button" onClick={() => handleSave('In Review')} className="crm-btn-secondary px-4 py-2 text-xs text-[var(--color-primary)]">Submit Review</button>
                  {canPublish && (
                    <button type="button" onClick={() => handleSave('Published')} className="crm-btn-primary px-4 py-2 text-xs">Publish Case Study</button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Preview Modal */}
      {previewItem && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setPreviewItem(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-4 text-xs">
              <div className="flex justify-between items-start">
                <div>
                  <span className="font-mono font-bold text-[var(--color-primary)]">{previewItem.caseStudyCode}</span>
                  <h2 className="text-xl font-bold text-[var(--text-primary)] m-0 mt-1">{previewItem.title}</h2>
                </div>
                <button type="button" onClick={() => setPreviewItem(null)} className="text-[var(--text-secondary)] bg-transparent border-none cursor-pointer"><X className="w-5 h-5" /></button>
              </div>
              {previewItem.projectOverview && <div><strong className="block text-[var(--text-primary)] mb-0.5">Project Overview</strong><p className="m-0 text-[var(--text-secondary)] whitespace-pre-wrap">{previewItem.projectOverview}</p></div>}
              {previewItem.clientBackground && <div><strong className="block text-[var(--text-primary)] mb-0.5">Client Background</strong><p className="m-0 text-[var(--text-secondary)]">{previewItem.clientBackground}</p></div>}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                  <strong className="block text-[var(--text-primary)] mb-1">Business Problem &amp; Challenges</strong>
                  <p className="m-0 text-[var(--text-secondary)] whitespace-pre-wrap">{previewItem.businessProblem || previewItem.challenges || '—'}</p>
                </div>
                <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                  <strong className="block text-[var(--text-primary)] mb-1">Proposed Solution &amp; Process</strong>
                  <p className="m-0 text-[var(--text-secondary)] whitespace-pre-wrap">{previewItem.proposedSolution || previewItem.developmentProcess || '—'}</p>
                </div>
              </div>
              {previewItem.resultsAchievements && (
                <div className="p-3 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/25">
                  <strong className="block text-[var(--color-primary)] mb-1">Verified Results &amp; Achievements</strong>
                  <p className="m-0 text-[var(--text-primary)]">{previewItem.resultsAchievements}</p>
                </div>
              )}
              {(previewItem.gallery || []).length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(previewItem.gallery || []).map((u, i) => (
                    <img key={i} src={resolveMediaUrl(u)} alt="" className="h-28 w-full object-cover rounded-xl border border-[var(--border-color)]" />
                  ))}
                </div>
              )}
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
