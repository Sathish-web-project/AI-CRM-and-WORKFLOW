import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Sparkles,
  Upload,
  Check,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Star,
  ArrowUp,
  ArrowDown,
  Eye,
  Send,
  Globe,
  Save,
  ShieldCheck,
  Plus,
} from 'lucide-react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import DatePickerField from '../DatePickerField';
import api from '../../utils/api';
import { resolveMediaUrl } from '../../utils/rbac';
import {
  PortfolioCategoryItem,
  PortfolioItem,
  PortfolioMediaItem,
  PortfolioStatus,
  slugifyPortfolio,
  splitLines,
  TECH_STACK_GROUPS,
  TechGroupKey,
} from './portfolioTypes';

const STEPS = [
  { id: 1, label: 'Basic Info' },
  { id: 2, label: 'Client & Privacy' },
  { id: 3, label: 'Overview' },
  { id: 4, label: 'Timeline' },
  { id: 5, label: 'Tech Stack' },
  { id: 6, label: 'Media' },
  { id: 7, label: 'Links' },
  { id: 8, label: 'Results' },
  { id: 9, label: 'SEO & Publish' },
];

const DRAFT_STORAGE_KEY = 'srwebworks_portfolio_form_draft_v1';

interface PortfolioProjectFormModalProps {
  open: boolean;
  editing: PortfolioItem | null;
  categories: PortfolioCategoryItem[];
  clients: any[];
  services: any[];
  projects: any[];
  canPublish: boolean;
  onClose: () => void;
  onSaved: (item: PortfolioItem, message: string) => Promise<void> | void;
  onOpenPreview: (draftData: PortfolioItem) => void;
}

export default function PortfolioProjectFormModal({
  open,
  editing,
  categories,
  clients,
  services,
  projects,
  canPublish,
  onClose,
  onSaved,
  onOpenPreview,
}: PortfolioProjectFormModalProps) {
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Step 1: Basic Info
  const [portfolioCode, setPortfolioCode] = useState('');
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugManual, setSlugManual] = useState(false);
  const [category, setCategory] = useState('Website Development');
  const [projectType, setProjectType] = useState('Client Project');
  const [shortDescription, setShortDescription] = useState('');
  const [detailedDescription, setDetailedDescription] = useState('');
  const [status, setStatus] = useState<PortfolioStatus>('Draft');
  const [featured, setFeatured] = useState(false);

  // Step 2: Client & Permissions
  const [clientId, setClientId] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientCompany, setClientCompany] = useState('');
  const [clientContactPerson, setClientContactPerson] = useState('');
  const [industry, setIndustry] = useState('');
  const [clientLogo, setClientLogo] = useState('');
  const [clientWebsite, setClientWebsite] = useState('');
  const [clientTestimonial, setClientTestimonial] = useState('');
  const [showClientName, setShowClientName] = useState(true);
  const [showClientLogo, setShowClientLogo] = useState(false);
  const [showProjectDetails, setShowProjectDetails] = useState(true);
  const [clientApprovalStatus, setClientApprovalStatus] = useState<'Approved' | 'Pending' | 'Rejected' | 'Not Required'>('Approved');

  // Step 3: Project Overview
  const [objectives, setObjectives] = useState('');
  const [businessRequirements, setBusinessRequirements] = useState('');
  const [scope, setScope] = useState('');
  const [challenges, setChallenges] = useState('');
  const [solutionsProvided, setSolutionsProvided] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [keyFeaturesText, setKeyFeaturesText] = useState('');
  const [deliverablesText, setDeliverablesText] = useState('');
  const [outcomes, setOutcomes] = useState('');
  const [developmentApproach, setDevelopmentApproach] = useState('');

  // Step 4: Timeline
  const [startDate, setStartDate] = useState('');
  const [completionDate, setCompletionDate] = useState(new Date().toISOString().slice(0, 10));
  const [duration, setDuration] = useState('');
  const [deliveryType, setDeliveryType] = useState('End-to-End Delivery');
  const [milestonesText, setMilestonesText] = useState('');
  const [completionStatus, setCompletionStatus] = useState('Completed');

  // Step 5: Tech Stack
  const [techStack, setTechStack] = useState<Partial<Record<TechGroupKey, string[]>>>({});
  const [customTechGroup, setCustomTechGroup] = useState<TechGroupKey>('Frontend');
  const [customTechInput, setCustomTechInput] = useState('');

  // Step 6: Media
  const [thumbnail, setThumbnail] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [mediaItems, setMediaItems] = useState<PortfolioMediaItem[]>([]);
  const [pendingUploads, setPendingUploads] = useState<Array<{ file: File; mediaCategory: PortfolioMediaItem['category']; caption: string; altText: string }>>([]);
  const [uploadCategory, setUploadCategory] = useState<PortfolioMediaItem['category']>('gallery');
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploadAlt, setUploadAlt] = useState('');
  const [demoVideoUrl, setDemoVideoUrl] = useState('');
  const [documentationDocUrl, setDocumentationDocUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Step 7: Links
  const [liveUrl, setLiveUrl] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [documentationUrl, setDocumentationUrl] = useState('');
  const [relatedServiceId, setRelatedServiceId] = useState('');
  const [relatedServiceName, setRelatedServiceName] = useState('');
  const [relatedProjectId, setRelatedProjectId] = useState('');
  const [relatedProjectName, setRelatedProjectName] = useState('');

  // Step 8: Results
  const [achievementsText, setAchievementsText] = useState('');
  const [businessImpact, setBusinessImpact] = useState('');
  const [performanceImprovements, setPerformanceImprovements] = useState('');
  const [measurableResults, setMeasurableResults] = useState('');
  const [clientFeedback, setClientFeedback] = useState('');
  const [awards, setAwards] = useState('');

  // Step 9: SEO & Publishing
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [seoKeywordsText, setSeoKeywordsText] = useState('');
  const [canonicalUrl, setCanonicalUrl] = useState('');
  const [socialImage, setSocialImage] = useState('');
  const [publicVisibility, setPublicVisibility] = useState(true);
  const [displayPriority, setDisplayPriority] = useState('0');
  const [caseStudy, setCaseStudy] = useState('');

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setFormError(null);
    setPendingUploads([]);

    if (editing) {
      setPortfolioCode(editing.portfolioCode || '');
      setTitle(editing.title || '');
      setSlug(editing.slug || slugifyPortfolio(editing.title || ''));
      setSlugManual(Boolean(editing.slug));
      setCategory(editing.category || categories[0]?.name || 'Website Development');
      setProjectType(editing.projectType || 'Client Project');
      setShortDescription(editing.shortDescription || editing.description || '');
      setDetailedDescription(editing.detailedDescription || editing.description || '');
      setStatus(editing.status || 'Draft');
      setFeatured(Boolean(editing.featured));

      setClientId(editing.clientId || '');
      setClientName(editing.clientName || '');
      setClientCompany(editing.clientCompany || editing.clientName || '');
      setClientContactPerson(editing.clientContactPerson || '');
      setIndustry(editing.industry || '');
      setClientLogo(editing.clientLogo || '');
      setClientWebsite(editing.clientWebsite || '');
      setClientTestimonial(editing.clientTestimonial || '');
      setShowClientName(editing.showClientName !== false);
      setShowClientLogo(Boolean(editing.showClientLogo));
      setShowProjectDetails(editing.showProjectDetails !== false);
      setClientApprovalStatus(editing.clientApprovalStatus || 'Approved');

      setObjectives(editing.objectives || '');
      setBusinessRequirements(editing.businessRequirements || '');
      setScope(editing.scope || '');
      setChallenges(editing.challenges || editing.problemStatement || '');
      setSolutionsProvided(editing.solutionsProvided || editing.solution || '');
      setHighlightsText((editing.highlights || []).join('\n'));
      setKeyFeaturesText((editing.keyFeatures || []).join('\n'));
      setDeliverablesText((editing.deliverables || []).join('\n'));
      setOutcomes(editing.outcomes || '');
      setDevelopmentApproach(editing.developmentApproach || '');

      setStartDate(editing.startDate || '');
      setCompletionDate(editing.completionDate || new Date().toISOString().slice(0, 10));
      setDuration(editing.duration || '');
      setDeliveryType(editing.deliveryType || 'End-to-End Delivery');
      setMilestonesText((editing.milestones || []).join('\n'));
      setCompletionStatus(editing.completionStatus || 'Completed');

      const nextStack: Partial<Record<TechGroupKey, string[]>> = { ...(editing.techStack || {}) };
      if (Object.keys(nextStack).length === 0 && Array.isArray(editing.technologies) && editing.technologies.length > 0) {
        nextStack['Other Technologies'] = editing.technologies;
      }
      setTechStack(nextStack);

      setThumbnail(editing.thumbnail || '');
      setCoverImage(editing.coverImage || editing.thumbnail || '');
      const existingMedia: PortfolioMediaItem[] = Array.isArray(editing.mediaItems) && editing.mediaItems.length > 0
        ? editing.mediaItems
        : (editing.gallery || []).map((url, idx) => ({
            id: `legacy-${idx}`,
            url,
            filename: url.split('/').pop() || `image-${idx + 1}`,
            mimeType: 'image/jpeg',
            category: idx === 0 ? 'cover' : 'gallery',
            caption: '',
            altText: editing.title,
          }));
      setMediaItems(existingMedia);
      setDemoVideoUrl(editing.demoVideoUrl || '');
      setDocumentationDocUrl(editing.documentationDocUrl || '');

      setLiveUrl(editing.liveUrl || editing.projectUrl || '');
      setDemoUrl(editing.demoUrl || '');
      setGithubUrl(editing.githubUrl || '');
      setDocumentationUrl(editing.documentationUrl || '');
      setRelatedServiceId(editing.relatedServiceId || '');
      setRelatedServiceName(editing.relatedServiceName || '');
      setRelatedProjectId(editing.relatedProjectId || '');
      setRelatedProjectName(editing.relatedProjectName || '');

      setAchievementsText((editing.achievements || []).join('\n'));
      setBusinessImpact(editing.businessImpact || '');
      setPerformanceImprovements(editing.performanceImprovements || '');
      setMeasurableResults(editing.measurableResults || '');
      setClientFeedback(editing.clientFeedback || '');
      setAwards(editing.awards || '');

      setSeoTitle(editing.seoTitle || '');
      setSeoDescription(editing.seoDescription || '');
      setSeoKeywordsText((editing.seoKeywords || []).join(', '));
      setCanonicalUrl(editing.canonicalUrl || '');
      setSocialImage(editing.socialImage || '');
      setPublicVisibility(editing.publicVisibility !== false);
      setDisplayPriority(String(editing.displayPriority ?? 0));
      setCaseStudy(editing.caseStudy || '');
    } else {
      // Restore partial draft if present
      let restored: any = null;
      try {
        const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
        if (raw) restored = JSON.parse(raw);
      } catch {
        restored = null;
      }
      setPortfolioCode(restored?.portfolioCode || `PTF-${Math.floor(1000 + Math.random() * 9000)}`);
      setTitle(restored?.title || '');
      setSlug(restored?.slug || '');
      setSlugManual(false);
      setCategory(restored?.category || '');
      setProjectType(restored?.projectType || '');
      setShortDescription(restored?.shortDescription || '');
      setDetailedDescription(restored?.detailedDescription || '');
      setStatus(('' as any));
      setFeatured(Boolean(restored?.featured));

      setClientId(restored?.clientId || '');
      setClientName(restored?.clientName || '');
      setClientCompany(restored?.clientCompany || '');
      setClientContactPerson(restored?.clientContactPerson || '');
      setIndustry(restored?.industry || '');
      setClientLogo('');
      setClientWebsite(restored?.clientWebsite || '');
      setClientTestimonial(restored?.clientTestimonial || '');
      setShowClientName(restored?.showClientName ?? true);
      setShowClientLogo(Boolean(restored?.showClientLogo));
      setShowProjectDetails(restored?.showProjectDetails ?? true);
      setClientApprovalStatus((restored?.clientApprovalStatus || '') as any);

      setObjectives(restored?.objectives || '');
      setBusinessRequirements(restored?.businessRequirements || '');
      setScope(restored?.scope || '');
      setChallenges(restored?.challenges || '');
      setSolutionsProvided(restored?.solutionsProvided || '');
      setHighlightsText(restored?.highlightsText || '');
      setKeyFeaturesText(restored?.keyFeaturesText || '');
      setDeliverablesText(restored?.deliverablesText || '');
      setOutcomes(restored?.outcomes || '');
      setDevelopmentApproach(restored?.developmentApproach || '');

      setStartDate(restored?.startDate || '');
      setCompletionDate(restored?.completionDate || new Date().toISOString().slice(0, 10));
      setDuration(restored?.duration || '');
      setDeliveryType(restored?.deliveryType || '');
      setMilestonesText(restored?.milestonesText || '');
      setCompletionStatus('');

      setTechStack(restored?.techStack || { Frontend: ['React', 'TypeScript'], Backend: ['Node.js'] });
      setThumbnail('');
      setCoverImage('');
      setMediaItems([]);
      setDemoVideoUrl('');
      setDocumentationDocUrl('');
      setLiveUrl(restored?.liveUrl || '');
      setDemoUrl(restored?.demoUrl || '');
      setGithubUrl(restored?.githubUrl || '');
      setDocumentationUrl(restored?.documentationUrl || '');
      setRelatedServiceId('');
      setRelatedServiceName('');
      setRelatedProjectId('');
      setRelatedProjectName('');
      setAchievementsText('');
      setBusinessImpact('');
      setPerformanceImprovements('');
      setMeasurableResults('');
      setClientFeedback('');
      setAwards('');
      setSeoTitle(restored?.seoTitle || '');
      setSeoDescription(restored?.seoDescription || '');
      setSeoKeywordsText('');
      setCanonicalUrl('');
      setSocialImage('');
      setPublicVisibility(true);
      setDisplayPriority('0');
      setCaseStudy(restored?.caseStudy || '');
    }
  }, [open, editing, categories]);

  // Auto-preserve partial draft when creating new project
  useEffect(() => {
    if (!open || editing) return;
    if (!title && !shortDescription && !challenges) return;
    try {
      localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({
          portfolioCode,
          title,
          slug,
          category,
          projectType,
          shortDescription,
          detailedDescription,
          clientId,
          clientName,
          clientCompany,
          industry,
          objectives,
          challenges,
          solutionsProvided,
          techStack,
          liveUrl,
          seoTitle,
          seoDescription,
        })
      );
    } catch {
      // ignore storage quota
    }
  }, [open, editing, portfolioCode, title, slug, category, projectType, shortDescription, detailedDescription, clientId, clientName, clientCompany, industry, objectives, challenges, solutionsProvided, techStack, liveUrl, seoTitle, seoDescription]);

  if (!open) return null;

  const flatTechnologies = Array.from(
    new Set(Object.values(techStack).flat().filter(Boolean) as string[])
  );

  const toggleTech = (group: TechGroupKey, tech: string) => {
    setTechStack((prev) => {
      const current = prev[group] || [];
      const exists = current.includes(tech);
      return {
        ...prev,
        [group]: exists ? current.filter((t) => t !== tech) : [...current, tech],
      };
    });
  };

  const addCustomTech = () => {
    const val = customTechInput.trim();
    if (!val) return;
    setTechStack((prev) => {
      const current = prev[customTechGroup] || [];
      if (current.includes(val)) return prev;
      return { ...prev, [customTechGroup]: [...current, val] };
    });
    setCustomTechInput('');
  };

  const buildPayload = (overrideStatus?: PortfolioStatus): Partial<PortfolioItem> => {
    const finalStatus = overrideStatus || (status || 'Draft');
    return {
      portfolioCode,
      slug: slug.trim() || slugifyPortfolio(title || portfolioCode),
      title: title.trim(),
      projectType: projectType || 'Client Project',
      category: category || categories[0]?.name || 'Website Development',
      shortDescription: shortDescription.trim(),
      detailedDescription: detailedDescription.trim(),
      description: shortDescription.trim() || detailedDescription.trim(),
      status: finalStatus,
      featured,
      clientId,
      clientName: clientName.trim(),
      clientCompany: (clientCompany || clientName).trim(),
      clientContactPerson: clientContactPerson.trim(),
      industry: industry.trim(),
      clientLogo: clientLogo.trim(),
      clientWebsite: clientWebsite.trim(),
      clientTestimonial: clientTestimonial.trim(),
      showClientName,
      showClientLogo,
      showProjectDetails,
      clientApprovalStatus: clientApprovalStatus || 'Approved',
      objectives: objectives.trim(),
      businessRequirements: businessRequirements.trim(),
      scope: scope.trim(),
      challenges: challenges.trim(),
      problemStatement: challenges.trim(),
      solutionsProvided: solutionsProvided.trim(),
      solution: solutionsProvided.trim(),
      highlights: splitLines(highlightsText),
      keyFeatures: splitLines(keyFeaturesText),
      deliverables: splitLines(deliverablesText),
      outcomes: outcomes.trim(),
      developmentApproach: developmentApproach.trim(),
      startDate,
      completionDate,
      duration: duration.trim(),
      deliveryType: deliveryType || 'End-to-End Delivery',
      milestones: splitLines(milestonesText),
      completionStatus: completionStatus || 'Completed',
      techStack,
      technologies: flatTechnologies,
      thumbnail,
      coverImage: coverImage || thumbnail,
      mediaItems,
      gallery: mediaItems.filter((m) => !m.mimeType?.startsWith('video/')).map((m) => m.url),
      demoVideoUrl: demoVideoUrl.trim(),
      documentationDocUrl: documentationDocUrl.trim(),
      liveUrl: liveUrl.trim(),
      projectUrl: liveUrl.trim(),
      demoUrl: demoUrl.trim(),
      githubUrl: githubUrl.trim(),
      documentationUrl: documentationUrl.trim(),
      relatedServiceId,
      relatedServiceName,
      relatedProjectId,
      relatedProjectName,
      achievements: splitLines(achievementsText),
      businessImpact: businessImpact.trim(),
      performanceImprovements: performanceImprovements.trim(),
      measurableResults: measurableResults.trim(),
      clientFeedback: clientFeedback.trim(),
      awards: awards.trim(),
      seoTitle: seoTitle.trim(),
      seoDescription: seoDescription.trim(),
      seoKeywords: seoKeywordsText.split(',').map((s) => s.trim()).filter(Boolean),
      canonicalUrl: canonicalUrl.trim(),
      socialImage: socialImage.trim() || coverImage || thumbnail,
      publicVisibility,
      displayPriority: Number(displayPriority) || 0,
      caseStudy: caseStudy.trim(),
    };
  };

  const handleFilesSelected = (files: FileList | null) => {
    if (!files) return;
    const maxBytes = 15 * 1024 * 1024;
    const accepted: typeof pendingUploads = [];
    for (const f of Array.from(files)) {
      if (f.size > maxBytes) {
        setFormError(`File "${f.name}" exceeds the 15MB limit.`);
        continue;
      }
      accepted.push({
        file: f,
        mediaCategory: uploadCategory,
        caption: uploadCaption || f.name.replace(/\.[^.]+$/, ''),
        altText: uploadAlt || title || f.name,
      });
    }
    setPendingUploads((prev) => [...prev, ...accepted]);
    setUploadCaption('');
  };

  const handleSaveAction = async (mode: 'draft' | 'continue' | 'review' | 'publish') => {
    setFormError(null);
    if (!title.trim()) {
      setStep(1);
      setFormError('Project Title is required.');
      return;
    }

    const nextStatus: PortfolioStatus =
      mode === 'draft'
        ? 'Draft'
        : mode === 'review'
          ? 'In Review'
          : mode === 'publish'
            ? 'Published'
            : status;

    if (mode === 'publish' && !shortDescription.trim() && !detailedDescription.trim()) {
      setStep(1);
      setFormError('Please provide a Short or Detailed Description before publishing.');
      return;
    }

    setSaving(true);
    try {
      const payload = buildPayload(nextStatus);
      const res = editing
        ? await api.put(`/modules/portfolio/${editing.id}`, payload)
        : await api.post('/modules/portfolio', payload);
      let saved: PortfolioItem = res.data?.data;

      // Upload queued media files cleanly by category
      if (pendingUploads.length > 0 && saved?.id) {
        for (const item of pendingUploads) {
          const fd = new FormData();
          fd.append('mediaCategory', item.mediaCategory);
          fd.append('caption', item.caption);
          fd.append('altText', item.altText);
          fd.append('files', item.file);
          const upRes = await api.post(`/modules/portfolio/${saved.id}/media`, fd, {
            headers: { 'Content-Type': undefined },
          });
          if (upRes.data?.data) saved = upRes.data.data;
        }
        setPendingUploads([]);
      }

      if (!editing) {
        try { localStorage.removeItem(DRAFT_STORAGE_KEY); } catch { /* ignore */ }
      }

      const msg =
        mode === 'publish'
          ? `"${saved.title}" published cleanly!`
          : mode === 'review'
            ? `"${saved.title}" submitted for Admin Review.`
            : editing
              ? `Updated "${saved.title}".`
              : `Saved "${saved.title}" as Draft.`;

      await onSaved(saved, msg);

      if (mode === 'continue' && step < 9) {
        setStep(step + 1);
      } else {
        onClose();
      }
    } catch (err: any) {
      setFormError(err?.response?.data?.message || 'Could not save portfolio project.');
    } finally {
      setSaving(false);
    }
  };

  const handleAIAssist = async () => {
    setAiBusy(true);
    setFormError(null);
    try {
      const res = await api.post('/modules/portfolio/ai-assist', {
        mode: 'full',
        portfolioId: editing?.id,
        title,
        clientName,
        showClientName,
        category,
        technologies: flatTechnologies,
        problemStatement: challenges,
        solution: solutionsProvided,
        deliverables: splitLines(deliverablesText),
        outcomes,
      });
      const d = res.data?.data;
      if (d) {
        if (!shortDescription && d.shortDescription) setShortDescription(d.shortDescription);
        if (!detailedDescription && d.description) setDetailedDescription(d.description);
        if (!seoTitle && d.seoTitle) setSeoTitle(d.seoTitle);
        if (!seoDescription && d.seoDescription) setSeoDescription(d.seoDescription);
        if (!seoKeywordsText && Array.isArray(d.seoKeywords)) setSeoKeywordsText(d.seoKeywords.join(', '));
        if (!caseStudy && d.caseStudy) setCaseStudy(d.caseStudy);
        if (d.category) setCategory(d.category);
      }
    } catch {
      setFormError('AI assist unavailable right now.');
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <ModalPortal>
      <div
        {...backdropCloseProps(onClose)}
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5"
      >
        <div className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="px-5 py-4 border-b border-[var(--border-color)] flex items-center justify-between gap-3 bg-[var(--bg-card)]">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-[var(--color-primary)]">{portfolioCode}</span>
                <span className="text-[11px] text-[var(--text-tertiary)]">Step {step} of 9</span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0 truncate">
                {editing ? `Edit Portfolio Project — ${editing.title}` : 'Add Portfolio Project'}
              </h2>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleAIAssist}
                disabled={aiBusy}
                className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                <span className="hidden sm:inline">{aiBusy ? 'Drafting...' : 'AI Draft Assist'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-transparent border-none cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Stepper */}
          <div className="px-5 py-2.5 border-b border-[var(--border-color)] bg-[var(--bg-elevated)]/60 overflow-x-auto flex items-center gap-1.5">
            {STEPS.map((s) => {
              const active = step === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStep(s.id)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-all cursor-pointer border ${
                    active
                      ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] border-transparent'
                      : step > s.id
                        ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/30'
                        : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-color)]'
                  }`}
                >
                  {s.id}. {s.label}
                </button>
              );
            })}
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {formError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-[var(--color-danger)]">
                {formError}
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Project ID</label>
                    <input readOnly value={portfolioCode} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-xs font-mono text-[var(--color-primary)]" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Project Title *</label>
                    <input
                      value={title}
                      onChange={(e) => {
                        setTitle(e.target.value);
                        if (!slugManual) setSlug(slugifyPortfolio(e.target.value));
                      }}
                      placeholder="Enter project title"
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">URL Slug</label>
                    <input
                      value={slug}
                      onChange={(e) => {
                        setSlugManual(true);
                        setSlug(e.target.value);
                      }}
                      placeholder="enterprise-logistics-portal"
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-mono text-[var(--text-primary)]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Project Category *</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                    >
                      <option value="">Select project category</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                      {category && !categories.some((c) => c.name === category) && <option value={category}>{category}</option>}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Project Type</label>
                    <select
                      value={projectType}
                      onChange={(e) => setProjectType(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                    >
                      <option value="">Select project type</option>
                      <option value="Client Project">Client Project</option>
                      <option value="Internal Product">Internal Product</option>
                      <option value="SaaS Platform">SaaS Platform</option>
                      <option value="Consulting / Architecture">Consulting / Architecture</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Workflow Status</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as PortfolioStatus)}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                    >
                      <option value="">Select workflow status</option>
                      <option value="Draft">Draft</option>
                      <option value="In Review">In Review</option>
                      <option value="Approved">Approved</option>
                      {canPublish && <option value="Published">Published</option>}
                      <option value="Unpublished">Unpublished</option>
                      <option value="Archived">Archived</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Short Description *</label>
                  <textarea
                    rows={2}
                    value={shortDescription}
                    onChange={(e) => setShortDescription(e.target.value)}
                    placeholder="Enter short description"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Detailed Description</label>
                  <textarea
                    rows={4}
                    value={detailedDescription}
                    onChange={(e) => setDetailedDescription(e.target.value)}
                    placeholder="Enter detailed description"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Thumbnail URL (or upload in Step 6)</label>
                    <input
                      value={thumbnail}
                      onChange={(e) => setThumbnail(e.target.value)}
                      placeholder="Enter thumbnail URL"
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                    />
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-4 pt-4 sm:pt-0">
                    <label className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
                      <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
                      <Star className="w-4 h-4 text-amber-400" /> Mark Featured Project
                    </label>
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Select Existing BMS Client</label>
                    <select
                      value={clientId}
                      onChange={(e) => {
                        const cid = e.target.value;
                        setClientId(cid);
                        const found = clients.find((c) => c.id === cid);
                        if (found) {
                          setClientName(found.name || '');
                          setClientCompany(found.companyName || found.name || '');
                          setClientContactPerson(found.contactPerson || '');
                          setIndustry(found.industry || '');
                          setClientWebsite(found.website || '');
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                    >
                      <option value="">Select existing BMS client</option>
                      {clients.map((c) => (
                        <option key={c.id} value={c.id}>{c.companyName || c.name} ({c.clientCode || 'Client'})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Industry</label>
                    <input value={industry} onChange={(e) => setIndustry(e.target.value)} placeholder="Enter industry" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Client Company Name</label>
                    <input placeholder="Enter client company name" value={clientCompany || clientName} onChange={(e) => { setClientCompany(e.target.value); setClientName(e.target.value); }} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Client Contact Person</label>
                    <input placeholder="Enter client contact person" value={clientContactPerson} onChange={(e) => setClientContactPerson(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Client Website</label>
                    <input value={clientWebsite} onChange={(e) => setClientWebsite(e.target.value)} placeholder="Enter client website URL" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Client Logo URL (optional)</label>
                  <input value={clientLogo} onChange={(e) => setClientLogo(e.target.value)} placeholder="Enter client logo URL" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Client Testimonial</label>
                  <textarea rows={3} value={clientTestimonial} onChange={(e) => setClientTestimonial(e.target.value)} placeholder="Enter client testimonial" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                </div>

                {/* Privacy & Authorization Box */}
                <div className="p-4 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-xs font-bold text-[var(--color-primary)] flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4" /> Client Privacy &amp; Publishing Authorization
                    </span>
                    <select
                      value={clientApprovalStatus}
                      onChange={(e) => setClientApprovalStatus(e.target.value as any)}
                      className="px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)]"
                    >
                      <option value="">Select approval status</option>
                      <option value="Approved">Client Approval: Approved</option>
                      <option value="Pending">Client Approval: Pending</option>
                      <option value="Not Required">Client Approval: Not Required (NDA / Anonymized)</option>
                      <option value="Rejected">Client Approval: Rejected</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer text-[var(--text-primary)]">
                      <input type="checkbox" checked={showClientName} onChange={(e) => setShowClientName(e.target.checked)} />
                      Display Client Name publicly
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-[var(--text-primary)]">
                      <input type="checkbox" checked={showClientLogo} onChange={(e) => setShowClientLogo(e.target.checked)} />
                      Display Client Logo publicly
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-[var(--text-primary)]">
                      <input type="checkbox" checked={showProjectDetails} onChange={(e) => setShowProjectDetails(e.target.checked)} />
                      Display Detailed Project Case
                    </label>
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Project Objectives</label>
                    <textarea placeholder="Enter project objectives" rows={2} value={objectives} onChange={(e) => setObjectives(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Business Requirements</label>
                    <textarea placeholder="Enter business requirements" rows={2} value={businessRequirements} onChange={(e) => setBusinessRequirements(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Project Challenges / Problem Statement</label>
                    <textarea placeholder="Enter project challenges / problem statement" rows={3} value={challenges} onChange={(e) => setChallenges(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Solutions Provided</label>
                    <textarea placeholder="Enter solutions provided" rows={3} value={solutionsProvided} onChange={(e) => setSolutionsProvided(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Project Scope</label>
                    <textarea placeholder="Enter project scope" rows={2} value={scope} onChange={(e) => setScope(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Development Approach</label>
                    <textarea rows={2} value={developmentApproach} onChange={(e) => setDevelopmentApproach(e.target.value)} placeholder="Enter development approach" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Project Highlights (one per line)</label>
                    <textarea placeholder="Enter project highlights" rows={3} value={highlightsText} onChange={(e) => setHighlightsText(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Key Features (one per line)</label>
                    <textarea placeholder="Enter key features" rows={3} value={keyFeaturesText} onChange={(e) => setKeyFeaturesText(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Final Deliverables (one per line)</label>
                    <textarea placeholder="Enter final deliverables" rows={3} value={deliverablesText} onChange={(e) => setDeliverablesText(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Project Outcomes Summary</label>
                  <textarea placeholder="Enter project outcomes summary" rows={2} value={outcomes} onChange={(e) => setOutcomes(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Project Start Date</label>
                    <DatePickerField placeholder="Enter project start date" value={startDate} onChange={setStartDate} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Completion Date</label>
                    <DatePickerField placeholder="Enter completion date" value={completionDate} onChange={setCompletionDate} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Project Duration</label>
                    <input value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="Enter project duration" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Project Delivery Type</label>
                    <select value={deliveryType} onChange={(e) => setDeliveryType(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]">
                      <option value="">Select delivery type</option>
                      <option value="End-to-End Delivery">End-to-End Delivery</option>
                      <option value="Milestone Sprint Delivery">Milestone Sprint Delivery</option>
                      <option value="Dedicated Engineering Pod">Dedicated Engineering Pod</option>
                      <option value="MVP + Scaling Retainer">MVP + Scaling Retainer</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Completion Status</label>
                    <select value={completionStatus} onChange={(e) => setCompletionStatus(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]">
                      <option value="">Select completion status</option>
                      <option value="Completed">Completed &amp; Handed Over</option>
                      <option value="Live in Production">Live in Production</option>
                      <option value="Phase 1 Launched">Phase 1 Launched</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Major Milestones (one per line)</label>
                  <textarea rows={4} value={milestonesText} onChange={(e) => setMilestonesText(e.target.value)} placeholder="Enter major milestones" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                </div>
              </div>
            )}

            {step === 5 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                  <select
                    value={customTechGroup}
                    onChange={(e) => setCustomTechGroup(e.target.value as TechGroupKey)}
                    className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                  >
                    {(Object.keys(TECH_STACK_GROUPS) as TechGroupKey[]).map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                  <input
                    value={customTechInput}
                    onChange={(e) => setCustomTechInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomTech(); } }}
                    placeholder="Enter custom technology name"
                    className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                  />
                  <button type="button" onClick={addCustomTech} className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                    <Plus className="w-3.5 h-3.5" /> Add Custom
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(Object.entries(TECH_STACK_GROUPS) as Array<[TechGroupKey, string[]]>).map(([group, presets]) => {
                    const selected = techStack[group] || [];
                    const allOptions = Array.from(new Set([...presets, ...selected]));
                    return (
                      <div key={group} className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2">
                        <div className="text-xs font-bold text-[var(--text-primary)] flex justify-between">
                          <span>{group}</span>
                          <span className="text-[10px] text-[var(--color-primary)]">{selected.length} selected</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {allOptions.map((tech) => {
                            const active = selected.includes(tech);
                            return (
                              <button
                                key={tech}
                                type="button"
                                onClick={() => toggleTech(group, tech)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer transition-all ${
                                  active
                                    ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary)] font-semibold'
                                    : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-secondary)]'
                                }`}
                              >
                                {active && <Check className="w-3 h-3 inline mr-1" />}
                                {tech}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 6 && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-3">
                  <div className="text-xs font-bold text-[var(--text-primary)]">Upload Images, Screenshots, Demo Video or Docs (Max 15MB/file)</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <select
                      value={uploadCategory}
                      onChange={(e) => setUploadCategory(e.target.value as any)}
                      className="px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                    >
                      <option value="cover">Cover Image</option>
                      <option value="thumbnail">Project Thumbnail</option>
                      <option value="desktop">Desktop Screenshot</option>
                      <option value="dashboard">Dashboard Screenshot</option>
                      <option value="mobile">Mobile Screenshot</option>
                      <option value="tablet">Tablet Screenshot</option>
                      <option value="gallery">Image Gallery</option>
                      <option value="video">Demo Video (MP4/WebM)</option>
                      <option value="document">Project Documentation (PDF)</option>
                    </select>
                    <input value={uploadCaption} onChange={(e) => setUploadCaption(e.target.value)} placeholder="Enter image caption" className="px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                    <input value={uploadAlt} onChange={(e) => setUploadAlt(e.target.value)} placeholder="Enter alt text" className="px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button type="button" onClick={() => fileInputRef.current?.click()} className="crm-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5" /> Select Files to Queue ({pendingUploads.length} queued)
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,video/mp4,video/webm,application/pdf"
                      multiple
                      className="hidden"
                      onChange={(e) => handleFilesSelected(e.target.files)}
                    />
                  </div>
                  {pendingUploads.length > 0 && (
                    <div className="space-y-1.5 pt-2">
                      {pendingUploads.map((q, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)]">
                          <span className="truncate">[{q.mediaCategory}] {q.file.name} ({Math.round(q.file.size / 1024)} KB)</span>
                          <button type="button" onClick={() => setPendingUploads((p) => p.filter((_, i) => i !== idx))} className="text-[var(--color-danger)] bg-transparent border-none cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Existing Gallery Management */}
                {mediaItems.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-[var(--text-primary)]">Uploaded Media ({mediaItems.length})</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {mediaItems.map((m, idx) => (
                        <div key={m.id || idx} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex gap-3 items-start">
                          {m.mimeType?.startsWith('video/') ? (
                            <div className="w-20 h-16 rounded-lg bg-[var(--bg-card)] flex items-center justify-center text-[10px] font-bold">VIDEO</div>
                          ) : (
                            <img src={resolveMediaUrl(m.url)} alt={m.altText || ''} className="w-20 h-16 rounded-lg object-cover border border-[var(--border-color)] shrink-0" />
                          )}
                          <div className="flex-1 min-w-0 space-y-1.5 text-xs">
                            <input
                              value={m.caption || ''}
                              onChange={(e) => setMediaItems((prev) => prev.map((x, i) => (i === idx ? { ...x, caption: e.target.value } : x)))}
                              placeholder="Enter caption"
                              className="w-full px-2 py-1 rounded bg-[var(--bg-card)] border border-[var(--border-color)] text-[11px]"
                            />
                            <div className="flex flex-wrap gap-1.5">
                              <button type="button" onClick={() => setCoverImage(m.url)} className={`px-2 py-0.5 rounded text-[10px] border cursor-pointer ${coverImage === m.url ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] border-transparent' : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-secondary)]'}`}>
                                {coverImage === m.url ? 'Cover Selected' : 'Set Cover'}
                              </button>
                              <button type="button" onClick={() => setThumbnail(m.url)} className={`px-2 py-0.5 rounded text-[10px] border cursor-pointer ${thumbnail === m.url ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] border-transparent' : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-secondary)]'}`}>
                                {thumbnail === m.url ? 'Thumb Selected' : 'Set Thumb'}
                              </button>
                              {idx > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const copy = [...mediaItems];
                                    [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
                                    setMediaItems(copy);
                                  }}
                                  className="p-1 rounded bg-[var(--bg-card)] border border-[var(--border-color)]"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                              )}
                              {idx < mediaItems.length - 1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const copy = [...mediaItems];
                                    [copy[idx], copy[idx + 1]] = [copy[idx + 1], copy[idx]];
                                    setMediaItems(copy);
                                  }}
                                  className="p-1 rounded bg-[var(--bg-card)] border border-[var(--border-color)]"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setMediaItems((prev) => prev.filter((_, i) => i !== idx))}
                                className="p-1 rounded text-[var(--color-danger)] bg-[var(--bg-card)] border border-[var(--border-color)]"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Demo Video URL (optional)</label>
                    <input value={demoVideoUrl} onChange={(e) => setDemoVideoUrl(e.target.value)} placeholder="Enter demo video URL" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Documentation File / Link</label>
                    <input value={documentationDocUrl} onChange={(e) => setDocumentationDocUrl(e.target.value)} placeholder="Enter documentation file / link" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                </div>
              </div>
            )}

            {step === 7 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Live Project URL</label>
                    <input value={liveUrl} onChange={(e) => setLiveUrl(e.target.value)} placeholder="Enter live project URL" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Interactive Demo URL</label>
                    <input value={demoUrl} onChange={(e) => setDemoUrl(e.target.value)} placeholder="Enter interactive demo URL" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">GitHub Repository URL (Publicly Authorized Only)</label>
                    <input value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} placeholder="Enter github repository URL" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Documentation URL</label>
                    <input value={documentationUrl} onChange={(e) => setDocumentationUrl(e.target.value)} placeholder="Enter documentation URL" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Related Service Offering</label>
                    <select
                      value={relatedServiceId}
                      onChange={(e) => {
                        const s = services.find((x) => x.id === e.target.value);
                        setRelatedServiceId(e.target.value);
                        setRelatedServiceName(s?.name || '');
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                    >
                      <option value="">Select related service offering</option>
                      {services.map((s) => (
                        <option key={s.id} value={s.id}>{s.name} ({s.category})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Related Internal Project</label>
                    <select
                      value={relatedProjectId}
                      onChange={(e) => {
                        const p = projects.find((x) => x.id === e.target.value);
                        setRelatedProjectId(e.target.value);
                        setRelatedProjectName(p ? `${p.projectCode ? `${p.projectCode} - ` : ''}${p.name}` : '');
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                    >
                      <option value="">Select related internal project</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>{p.projectCode ? `${p.projectCode} — ` : ''}{p.name} ({p.status})</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {step === 8 && (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/25 text-[11px] text-[var(--text-primary)]">
                  Record only factual, verified outcomes and performance metrics approved for external sharing.
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Key Achievements (one per line)</label>
                    <textarea placeholder="Enter key achievements" rows={3} value={achievementsText} onChange={(e) => setAchievementsText(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Business Impact</label>
                    <textarea placeholder="Enter business impact" rows={3} value={businessImpact} onChange={(e) => setBusinessImpact(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Performance Improvements</label>
                    <textarea placeholder="Enter performance improvements" rows={2} value={performanceImprovements} onChange={(e) => setPerformanceImprovements(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Verified Measurable Results</label>
                    <textarea placeholder="Enter verified measurable results" rows={2} value={measurableResults} onChange={(e) => setMeasurableResults(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Client Feedback Summary</label>
                    <textarea placeholder="Enter client feedback summary" rows={2} value={clientFeedback} onChange={(e) => setClientFeedback(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Awards or Recognition</label>
                    <input placeholder="Enter awards or recognition" value={awards} onChange={(e) => setAwards(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                </div>
              </div>
            )}

            {step === 9 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">SEO Title</label>
                    <input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} placeholder="Enter SEO title" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">SEO Keywords (comma separated)</label>
                    <input value={seoKeywordsText} onChange={(e) => setSeoKeywordsText(e.target.value)} placeholder="Enter SEO keywords" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">SEO Meta Description</label>
                  <textarea placeholder="Enter SEO meta description" rows={2} value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Canonical URL</label>
                    <input value={canonicalUrl} onChange={(e) => setCanonicalUrl(e.target.value)} placeholder="Enter canonical URL" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Social Sharing Image URL</label>
                    <input placeholder="Enter social sharing image URL" value={socialImage} onChange={(e) => setSocialImage(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Display Priority</label>
                    <input placeholder="Enter display priority" type="number" value={displayPriority} onChange={(e) => setDisplayPriority(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-6 p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs">
                  <label className="flex items-center gap-2 cursor-pointer text-[var(--text-primary)]">
                    <input type="checkbox" checked={publicVisibility} onChange={(e) => setPublicVisibility(e.target.checked)} />
                    Public Website Visibility Enabled
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-[var(--text-primary)]">
                    <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
                    Feature on Company Homepage
                  </label>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Quick Case Study Summary (Optional)</label>
                  <textarea placeholder="Enter quick case study summary" rows={3} value={caseStudy} onChange={(e) => setCaseStudy(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                </div>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="px-5 py-3.5 border-t border-[var(--border-color)] bg-[var(--bg-card)] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={step === 1}
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                className="crm-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1 disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <button
                type="button"
                disabled={step === 9}
                onClick={() => setStep((s) => Math.min(9, s + 1))}
                className="crm-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1 disabled:opacity-40"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onOpenPreview({ ...(buildPayload() as PortfolioItem), id: editing?.id || 'preview' })}
                className="crm-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5"
              >
                <Eye className="w-3.5 h-3.5" /> Preview
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={onClose} className="crm-btn-secondary px-3 py-2 text-xs">
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveAction('draft')}
                className="crm-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1"
              >
                <Save className="w-3.5 h-3.5" /> Save Draft
              </button>
              {step < 9 && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveAction('continue')}
                  className="crm-btn-secondary px-3 py-2 text-xs"
                >
                  Save &amp; Continue
                </button>
              )}
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveAction('review')}
                className="crm-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1 text-[var(--color-primary)]"
              >
                <Send className="w-3.5 h-3.5" /> Submit Review
              </button>
              {canPublish && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveAction('publish')}
                  className="crm-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"
                >
                  <Globe className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Publish Project'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
