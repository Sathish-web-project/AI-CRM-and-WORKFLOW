import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Sparkles,
  Upload,
  Eye,
  Save,
  CheckCircle2,
  Plus,
  AlertCircle,
} from 'lucide-react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import api from '../../utils/api';
import { formatINR } from '../../utils/rbac';
import {
  CURRENCY_OPTIONS,
  DELIVERY_METHODS,
  PRICING_MODELS,
  SERVICE_ICON_OPTIONS,
  SERVICE_STATUSES,
  SERVICE_TYPES,
  TECH_PRESETS,
  TOOL_PRESETS,
  ServiceCategoryItem,
  ServiceItem,
  ServiceStatus,
  slugifyServiceName,
  splitLines,
} from './serviceTypes';

interface ServiceFormModalProps {
  open: boolean;
  editing: ServiceItem | null;
  categories: ServiceCategoryItem[];
  onClose: () => void;
  onSave: (payload: Partial<ServiceItem>, imageFile: File | null, editingId?: string) => Promise<void>;
}

type FormSectionId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

const SECTIONS: Array<{ id: FormSectionId; label: string }> = [
  { id: 'A', label: 'A. Basic Info' },
  { id: 'B', label: 'B. Service Details' },
  { id: 'C', label: 'C. Pricing' },
  { id: 'D', label: 'D. Delivery' },
  { id: 'E', label: 'E. Visibility' },
  { id: 'F', label: 'F. SEO' },
];

export default function ServiceFormModal({
  open,
  editing,
  categories,
  onClose,
  onSave,
}: ServiceFormModalProps) {
  const [activeSection, setActiveSection] = useState<FormSectionId>('A');
  const [previewMode, setPreviewMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Section A – Basic Information
  const [serviceCode, setServiceCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [detailedDescription, setDetailedDescription] = useState('');
  const [iconName, setIconName] = useState('Briefcase');
  const [tagsText, setTagsText] = useState('');
  const [featured, setFeatured] = useState(false);
  const [pendingImg, setPendingImg] = useState<File | null>(null);
  const imgRef = useRef<HTMLInputElement | null>(null);

  // Section B – Service Details
  const [serviceType, setServiceType] = useState(SERVICE_TYPES[0]);
  const [technologies, setTechnologies] = useState<string[]>(['React', 'Node.js']);
  const [customTech, setCustomTech] = useState('');
  const [toolsPlatforms, setToolsPlatforms] = useState<string[]>(['Figma']);
  const [customTool, setCustomTool] = useState('');
  const [featuresText, setFeaturesText] = useState('Responsive Design\nREST API Integration\nAdmin Dashboard');
  const [functionalitiesText, setFunctionalitiesText] = useState('Role-Based Access Control\nAutomated Reporting');
  const [deliverablesText, setDeliverablesText] = useState('Source Code Repository\nDeployment & Handover Guide');
  const [targetAudience, setTargetAudience] = useState('Startups, SMEs & Enterprise Teams');
  const [industry, setIndustry] = useState('Cross-Industry / SaaS');
  const [prerequisites, setPrerequisites] = useState('Brand guidelines and stakeholder point of contact');
  const [supportAvailability, setSupportAvailability] = useState('Business Hours + Priority SLA');

  // Section C – Pricing
  const [pricingModel, setPricingModel] = useState<string>('Fixed Price');
  const [startingPrice, setStartingPrice] = useState('35000');
  const [maxPrice, setMaxPrice] = useState('');
  const [currency, setCurrency] = useState('INR (₹)');
  const [taxConfig, setTaxConfig] = useState('18% GST Applicable');
  const [discountAvailable, setDiscountAvailable] = useState(false);
  const [discountLabel, setDiscountLabel] = useState('10% Annual / Bundled Discount');
  const [additionalCharges, setAdditionalCharges] = useState('Third-party cloud hosting or licensed API fees if applicable');
  const [pricingValidity, setPricingValidity] = useState('30 Days');

  // Section D – Delivery
  const [estimatedDuration, setEstimatedDuration] = useState('4 Weeks');
  const [minDeliveryDays, setMinDeliveryDays] = useState('14');
  const [maxDeliveryDays, setMaxDeliveryDays] = useState('30');
  const [deliveryMethod, setDeliveryMethod] = useState<string>('Remote / Cloud');
  const [revisionsCount, setRevisionsCount] = useState('3 Milestone Revisions');
  const [maintenanceAvailable, setMaintenanceAvailable] = useState(true);
  const [supportPeriod, setSupportPeriod] = useState('30 Days Post-Launch');
  const [warrantyTerms, setWarrantyTerms] = useState('30-day bug-fix warranty covering delivered scope');

  // Section E – Visibility & Status
  const [status, setStatus] = useState<ServiceStatus>('Active');
  const [displayOnWebsite, setDisplayOnWebsite] = useState(true);
  const [availableForSales, setAvailableForSales] = useState(true);

  // Section F – SEO
  const [seoTitle, setSeoTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [seoKeywords, setSeoKeywords] = useState('');
  const [urlSlug, setUrlSlug] = useState('');

  useEffect(() => {
    if (!open) return;
    setActiveSection('A');
    setPreviewMode(false);
    setErrorMsg(null);
    setPendingImg(null);

    const fallbackCat = categories[0]?.name || 'Website Development';

    if (editing) {
      setServiceCode(editing.serviceCode);
      setName(editing.name || '');
      setCategory(editing.category || fallbackCat);
      setShortDescription(editing.shortDescription || '');
      setDetailedDescription(editing.detailedDescription || '');
      setIconName(editing.iconName || 'Briefcase');
      setTagsText((editing.tags || []).join(', '));
      setFeatured(Boolean(editing.featured));

      setServiceType(editing.serviceType || SERVICE_TYPES[0]);
      setTechnologies(editing.technologies || []);
      setToolsPlatforms(editing.toolsPlatforms || []);
      setFeaturesText((editing.features || []).join('\n'));
      setFunctionalitiesText((editing.coreFunctionalities || []).join('\n'));
      setDeliverablesText((editing.deliverables || []).join('\n'));
      setTargetAudience(editing.targetAudience || '');
      setIndustry(editing.industry || '');
      setPrerequisites(editing.prerequisites || '');
      setSupportAvailability(editing.supportAvailability || 'Business Hours');

      setPricingModel(editing.pricingModel || 'Fixed Price');
      setStartingPrice(String(editing.startingPrice ?? 0));
      setMaxPrice(editing.maxPrice ? String(editing.maxPrice) : '');
      setCurrency(editing.currency || 'INR (₹)');
      setTaxConfig(editing.taxConfig || '18% GST Applicable');
      setDiscountAvailable(Boolean(editing.discountAvailable));
      setDiscountLabel(editing.discountLabel || '');
      setAdditionalCharges(editing.additionalCharges || '');
      setPricingValidity(editing.pricingValidity || '30 Days');

      setEstimatedDuration(editing.estimatedDuration || '4 Weeks');
      setMinDeliveryDays(editing.minDeliveryDays ? String(editing.minDeliveryDays) : '14');
      setMaxDeliveryDays(editing.maxDeliveryDays ? String(editing.maxDeliveryDays) : '30');
      setDeliveryMethod(editing.deliveryMethod || 'Remote / Cloud');
      setRevisionsCount(editing.revisionsCount || '3 Revisions');
      setMaintenanceAvailable(editing.maintenanceAvailable !== false);
      setSupportPeriod(editing.supportPeriod || '30 Days');
      setWarrantyTerms(editing.warrantyTerms || '');

      setStatus(editing.status || 'Active');
      setDisplayOnWebsite(editing.displayOnWebsite !== false);
      setAvailableForSales(editing.availableForSales !== false);

      setSeoTitle(editing.seoTitle || '');
      setMetaDescription(editing.metaDescription || '');
      setSeoKeywords(editing.seoKeywords || '');
      setUrlSlug(editing.urlSlug || slugifyServiceName(editing.name || ''));
    } else {
      setServiceCode(`SRV-${Math.floor(1000 + Math.random() * 9000)}`);
      setName('');
      setCategory('');
      setShortDescription('');
      setDetailedDescription('');
      setIconName('');
      setTagsText('');
      setFeatured(false);

      setServiceType('');
      setTechnologies(['React', 'Node.js']);
      setToolsPlatforms(['Figma']);
      setFeaturesText('Responsive UI/UX\nAPI Integration\nCloud Deployment');
      setFunctionalitiesText('Role-Based Access Control\nAnalytics Reporting');
      setDeliverablesText('Production Build\nDocumentation & Handover');
      setTargetAudience('Startups, SMEs & Enterprise Teams');
      setIndustry('Technology & Services');
      setPrerequisites('Project requirements & brand assets');
      setSupportAvailability('Business Hours + Priority SLA');

      setPricingModel('');
      setStartingPrice('35000');
      setMaxPrice('');
      setCurrency('');
      setTaxConfig('18% GST Applicable');
      setDiscountAvailable(false);
      setDiscountLabel('10% Bundled Discount');
      setAdditionalCharges('External third-party subscriptions billed at actuals');
      setPricingValidity('30 Days');

      setEstimatedDuration('4 Weeks');
      setMinDeliveryDays('14');
      setMaxDeliveryDays('30');
      setDeliveryMethod('');
      setRevisionsCount('3 Milestone Revisions');
      setMaintenanceAvailable(true);
      setSupportPeriod('30 Days Post-Launch');
      setWarrantyTerms('30-day defect warranty');

      setStatus('Active');
      setDisplayOnWebsite(true);
      setAvailableForSales(true);

      setSeoTitle('');
      setMetaDescription('');
      setSeoKeywords('');
      setUrlSlug('');
    }
  }, [open, editing, categories]);

  if (!open) return null;

  const handleAIAssist = async () => {
    setAiLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.post('/modules/services/ai-assist', {
        mode: 'description',
        serviceName: name.trim() || 'Enterprise Digital Service',
        category,
        technologies,
      });
      const d = res.data?.data;
      if (d) {
        if (d.shortDescription) setShortDescription(d.shortDescription);
        if (d.detailedDescription) setDetailedDescription(d.detailedDescription);
        if (d.seoTitle && !seoTitle) setSeoTitle(d.seoTitle);
        if (d.metaDescription && !metaDescription) setMetaDescription(d.metaDescription);
        if (Array.isArray(d.deliverables) && !deliverablesText.trim()) setDeliverablesText(d.deliverables.join('\n'));
      }
    } catch {
      setErrorMsg('AI description generator unavailable right now.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAddTech = () => {
    const val = customTech.trim();
    if (!val) return;
    if (!technologies.includes(val)) setTechnologies((p) => [...p, val]);
    setCustomTech('');
  };

  const handleAddTool = () => {
    const val = customTool.trim();
    if (!val) return;
    if (!toolsPlatforms.includes(val)) setToolsPlatforms((p) => [...p, val]);
    setCustomTool('');
  };

  const handleSubmitWithStatus = async (overrideStatus?: ServiceStatus) => {
    if (!name.trim()) {
      setErrorMsg('Service Name is required.');
      setActiveSection('A');
      return;
    }
    const startNum = Number(startingPrice) || 0;
    const maxNum = maxPrice.trim() ? Number(maxPrice) : null;
    if (startNum < 0) {
      setErrorMsg('Starting Price cannot be negative.');
      setActiveSection('C');
      return;
    }
    if (maxNum !== null && maxNum < startNum) {
      setErrorMsg('Maximum Price must be greater than or equal to Starting Price.');
      setActiveSection('C');
      return;
    }
    const minD = minDeliveryDays.trim() ? Number(minDeliveryDays) : null;
    const maxD = maxDeliveryDays.trim() ? Number(maxDeliveryDays) : null;
    if (minD !== null && maxD !== null && maxD < minD) {
      setErrorMsg('Maximum Delivery Days cannot be less than Minimum Delivery Days.');
      setActiveSection('D');
      return;
    }

    setErrorMsg(null);
    setSaving(true);
    try {
      const payload: Partial<ServiceItem> = {
        serviceCode,
        name: name.trim(),
        category: category || categories[0]?.name || 'Website Development',
        shortDescription: shortDescription.trim(),
        detailedDescription: detailedDescription.trim(),
        iconName: iconName || 'Briefcase',
        tags: tagsText.split(',').map((t) => t.trim()).filter(Boolean),
        featured,
        serviceType: serviceType || SERVICE_TYPES[0],
        technologies,
        toolsPlatforms,
        features: splitLines(featuresText),
        coreFunctionalities: splitLines(functionalitiesText),
        deliverables: splitLines(deliverablesText),
        targetAudience: targetAudience.trim(),
        industry: industry.trim(),
        prerequisites: prerequisites.trim(),
        supportAvailability: supportAvailability.trim(),
        pricingModel: pricingModel || 'Fixed Price',
        startingPrice: startNum,
        maxPrice: maxNum,
        currency: currency || 'INR (₹)',
        taxConfig: taxConfig.trim(),
        discountAvailable,
        discountLabel: discountLabel.trim(),
        additionalCharges: additionalCharges.trim(),
        pricingValidity: pricingValidity.trim(),
        estimatedDuration: estimatedDuration.trim() || '4 Weeks',
        minDeliveryDays: minD,
        maxDeliveryDays: maxD,
        deliveryMethod: deliveryMethod || 'Remote / Cloud',
        revisionsCount: revisionsCount.trim(),
        maintenanceAvailable,
        supportPeriod: supportPeriod.trim(),
        warrantyTerms: warrantyTerms.trim(),
        status: overrideStatus || status,
        displayOnWebsite,
        availableForSales,
        seoTitle: seoTitle.trim() || `${name.trim()} | SR WEBWORKS`,
        metaDescription: metaDescription.trim() || shortDescription.trim(),
        seoKeywords: seoKeywords.trim(),
        urlSlug: urlSlug.trim() || slugifyServiceName(name),
      };
      await onSave(payload, pendingImg, editing?.id);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Failed to save service. Please review fields.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalPortal>
      <div
        {...backdropCloseProps(onClose)}
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-6"
      >
        <div className="w-full max-w-4xl max-h-[92vh] rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl flex flex-col overflow-hidden animate-slide-up">
          {/* Header */}
          <div className="px-6 py-4 border-b border-[var(--border-color)] flex items-center justify-between gap-3 bg-[var(--bg-card)] shrink-0">
            <div>
              <h2 className="text-lg font-bold text-[var(--text-primary)] m-0">
                {editing ? `Edit Service • ${editing.serviceCode}` : 'Create New Service'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] m-0">
                Complete Sections A–F for pricing, delivery SLAs, visibility, and SEO.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewMode((p) => !p)}
                className={`crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5 ${
                  previewMode ? 'border-[var(--color-primary)] text-[var(--color-primary)]' : ''
                }`}
              >
                <Eye className="w-3.5 h-3.5" /> {previewMode ? 'Back to Editor' : 'Preview Service'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)] bg-transparent border-none cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Section Switcher */}
          {!previewMode && (
            <div className="px-6 py-2.5 border-b border-[var(--border-color)] bg-[var(--bg-main)] flex items-center gap-1.5 overflow-x-auto shrink-0">
              {SECTIONS.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSection(sec.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border cursor-pointer transition-colors ${
                    activeSection === sec.id
                      ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] border-[var(--color-primary)]'
                      : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {sec.label}
                </button>
              ))}
            </div>
          )}

          {/* Error Banner */}
          {errorMsg && (
            <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-500/12 border border-rose-500/35 text-xs text-[var(--color-danger)] flex items-center gap-2 shrink-0">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Form Body or Preview */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {previewMode ? (
              <div className="space-y-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-main)] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs text-[var(--color-primary)] font-bold">{serviceCode}</span>
                    <h3 className="text-xl font-extrabold text-[var(--text-primary)] mt-0.5 mb-0">
                      {name || 'Untitled Service'}
                    </h3>
                    <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {category} • {serviceType} • {pricingModel}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-extrabold text-[var(--color-primary)]">
                      {formatINR(Number(startingPrice) || 0)}
                      {maxPrice ? ` – ${formatINR(Number(maxPrice))}` : ''}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">{estimatedDuration} • {deliveryMethod}</div>
                  </div>
                </div>
                <p className="text-sm text-[var(--text-primary)] m-0">{shortDescription || 'No short summary yet.'}</p>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap m-0">
                  {detailedDescription || 'Detailed description will appear here.'}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-2 border-t border-[var(--border-color)]">
                  <div>
                    <strong className="text-[var(--text-primary)] block mb-1">Key Features</strong>
                    <ul className="m-0 pl-4 space-y-1 text-[var(--text-secondary)]">
                      {splitLines(featuresText).map((f) => <li key={f}>{f}</li>)}
                    </ul>
                  </div>
                  <div>
                    <strong className="text-[var(--text-primary)] block mb-1">Deliverables &amp; Stack</strong>
                    <ul className="m-0 pl-4 space-y-1 text-[var(--text-secondary)]">
                      {splitLines(deliverablesText).map((d) => <li key={d}>{d}</li>)}
                    </ul>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {technologies.map((t) => (
                        <span key={t} className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-color)] text-[10px]">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* SECTION A – BASIC INFORMATION */}
                {activeSection === 'A' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Service Code</label>
                        <input
                          readOnly
                          value={serviceCode}
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-sm font-mono text-[var(--color-primary)]"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Service Name *</label>
                        <input
                          required
                          value={name}
                          onChange={(e) => {
                            const val = e.target.value;
                            setName(val);
                            if (!editing) setUrlSlug(slugifyServiceName(val));
                          }}
                          placeholder="Enter service name"
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Service Category *</label>
                        <select
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                        >
                          <option value="">Select service category</option>
                          {categories.map((c) => (
                            <option key={c.id} value={c.name}>{c.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Service Icon</label>
                        <select
                          value={iconName}
                          onChange={(e) => setIconName(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                        >
                          <option value="">Select service icon</option>
                          {SERVICE_ICON_OPTIONS.map((ic) => (
                            <option key={ic} value={ic}>{ic}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Service Image</label>
                        <button
                          type="button"
                          onClick={() => imgRef.current?.click()}
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-secondary)] text-left truncate inline-flex items-center gap-2 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0" />
                          <span className="truncate">{pendingImg ? pendingImg.name : editing?.image ? 'Replace existing image...' : 'Upload cover image...'}</span>
                        </button>
                        <input ref={imgRef} type="file" accept="image/*" className="hidden" onChange={(e) => setPendingImg(e.target.files?.[0] || null)} />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <label className="text-xs font-semibold text-[var(--text-secondary)]">Descriptions &amp; Scope Summary</label>
                      <button
                        type="button"
                        onClick={handleAIAssist}
                        disabled={aiLoading}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/35 text-xs font-semibold cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" /> {aiLoading ? 'Generating...' : 'AI Write Description & SEO'}
                      </button>
                    </div>
                    <input
                      value={shortDescription}
                      onChange={(e) => setShortDescription(e.target.value)}
                      placeholder="Enter concise one-line value proposition"
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                    />
                    <textarea
                      rows={4}
                      value={detailedDescription}
                      onChange={(e) => setDetailedDescription(e.target.value)}
                      placeholder="Enter comprehensive service scope, business impact, and implementation approach"
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Service Tags (comma-separated)</label>
                        <input
                          value={tagsText}
                          onChange={(e) => setTagsText(e.target.value)}
                          placeholder="Enter service tags"
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                        />
                      </div>
                      <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] cursor-pointer mt-4">
                        <div>
                          <div className="text-xs font-bold text-[var(--text-primary)]">Featured Service</div>
                          <div className="text-[11px] text-[var(--text-secondary)]">Highlight in Featured Services &amp; Top Picks</div>
                        </div>
                        <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
                      </label>
                    </div>
                  </div>
                )}

                {/* SECTION B – SERVICE DETAILS */}
                {activeSection === 'B' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Service Type</label>
                        <select
                          value={serviceType}
                          onChange={(e) => setServiceType(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                        >
                          <option value="">Select service type</option>
                          {SERVICE_TYPES.map((st) => <option key={st} value={st}>{st}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Target Audience</label>
                        <input placeholder="Enter target audience"
                          value={targetAudience}
                          onChange={(e) => setTargetAudience(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Primary Industry</label>
                        <input placeholder="Enter primary industry"
                          value={industry}
                          onChange={(e) => setIndustry(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">Technologies Used</label>
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {Array.from(new Set([...TECH_PRESETS, ...technologies])).map((t) => {
                          const active = technologies.includes(t);
                          return (
                            <button
                              type="button"
                              key={t}
                              onClick={() => setTechnologies((p) => (active ? p.filter((x) => x !== t) : [...p, t]))}
                              className={`px-2.5 py-1 rounded-lg text-xs border cursor-pointer ${
                                active
                                  ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary)] font-semibold'
                                  : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)]'
                              }`}
                            >
                              {t}
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex gap-2 max-w-sm">
                        <input
                          value={customTech}
                          onChange={(e) => setCustomTech(e.target.value)}
                          placeholder="Enter custom tech"
                          className="flex-1 px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                        />
                        <button type="button" onClick={handleAddTech} className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                          <Plus className="w-3 h-3" /> Add
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">Tools &amp; Platforms</label>
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {Array.from(new Set([...TOOL_PRESETS, ...toolsPlatforms])).map((t) => {
                          const active = toolsPlatforms.includes(t);
                          return (
                            <button
                              type="button"
                              key={t}
                              onClick={() => setToolsPlatforms((p) => (active ? p.filter((x) => x !== t) : [...p, t]))}
                              className={`px-2.5 py-1 rounded-lg text-xs border cursor-pointer ${
                                active
                                  ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary)] font-semibold'
                                  : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)]'
                              }`}
                            >
                              {t}
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex gap-2 max-w-sm">
                        <input
                          value={customTool}
                          onChange={(e) => setCustomTool(e.target.value)}
                          placeholder="Enter custom tool/platform"
                          className="flex-1 px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                        />
                        <button type="button" onClick={handleAddTool} className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                          <Plus className="w-3 h-3" /> Add
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Key Features (one per line)</label>
                        <textarea placeholder="Enter key features" rows={4} value={featuresText} onChange={(e) => setFeaturesText(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Core Functionalities (one per line)</label>
                        <textarea placeholder="Enter core functionalities" rows={4} value={functionalitiesText} onChange={(e) => setFunctionalitiesText(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Deliverables (one per line)</label>
                        <textarea placeholder="Enter deliverables" rows={4} value={deliverablesText} onChange={(e) => setDeliverablesText(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Client Prerequisites</label>
                        <input placeholder="Enter client prerequisites" value={prerequisites} onChange={(e) => setPrerequisites(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Support Availability</label>
                        <input placeholder="Enter support availability" value={supportAvailability} onChange={(e) => setSupportAvailability(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                      </div>
                    </div>
                  </div>
                )}

                {/* SECTION C – PRICING INFORMATION */}
                {activeSection === 'C' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Pricing Model</label>
                        <select
                          value={pricingModel}
                          onChange={(e) => setPricingModel(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                        >
                          <option value="">Select pricing model</option>
                          {PRICING_MODELS.map((m) => <option key={m} value={m}>{m}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Starting Price</label>
                        <input placeholder="Enter starting price"
                          type="number"
                          min="0"
                          value={startingPrice}
                          onChange={(e) => setStartingPrice(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Maximum Price (Optional)</label>
                        <input
                          type="number"
                          min="0"
                          placeholder="Enter maximum price"
                          value={maxPrice}
                          onChange={(e) => setMaxPrice(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Currency</label>
                        <select
                          value={currency}
                          onChange={(e) => setCurrency(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                        >
                          <option value="">Select currency</option>
                          {CURRENCY_OPTIONS.map((cur) => <option key={cur} value={cur}>{cur}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Tax Configuration</label>
                        <input placeholder="Enter tax configuration"
                          value={taxConfig}
                          onChange={(e) => setTaxConfig(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Pricing Validity</label>
                        <input
                          value={pricingValidity}
                          onChange={(e) => setPricingValidity(e.target.value)}
                          placeholder="Enter pricing validity"
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                      <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] cursor-pointer">
                        <div>
                          <div className="text-xs font-bold text-[var(--text-primary)]">Discount Availability</div>
                          <div className="text-[11px] text-[var(--text-secondary)]">Enable volume or annual plan discount</div>
                        </div>
                        <input type="checkbox" checked={discountAvailable} onChange={(e) => setDiscountAvailable(e.target.checked)} />
                      </label>
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Discount Terms (if enabled)</label>
                        <input placeholder="Enter discount terms"
                          disabled={!discountAvailable}
                          value={discountLabel}
                          onChange={(e) => setDiscountLabel(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] disabled:opacity-50"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Additional Charges / Notes</label>
                      <input placeholder="Enter additional charges / notes"
                        value={additionalCharges}
                        onChange={(e) => setAdditionalCharges(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                      />
                    </div>
                  </div>
                )}

                {/* SECTION D – DELIVERY INFORMATION */}
                {activeSection === 'D' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Estimated Duration</label>
                        <input
                          value={estimatedDuration}
                          onChange={(e) => setEstimatedDuration(e.target.value)}
                          placeholder="Enter estimated duration"
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Min Delivery Days</label>
                        <input placeholder="Enter min delivery days"
                          type="number"
                          min="1"
                          value={minDeliveryDays}
                          onChange={(e) => setMinDeliveryDays(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Max Delivery Days</label>
                        <input placeholder="Enter max delivery days"
                          type="number"
                          min="1"
                          value={maxDeliveryDays}
                          onChange={(e) => setMaxDeliveryDays(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Delivery Method</label>
                        <select
                          value={deliveryMethod}
                          onChange={(e) => setDeliveryMethod(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                        >
                          <option value="">Select delivery method</option>
                          {DELIVERY_METHODS.map((dm) => <option key={dm} value={dm}>{dm}</option>)}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Number of Revisions</label>
                        <input placeholder="Enter number of revisions"
                          value={revisionsCount}
                          onChange={(e) => setRevisionsCount(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Support Period</label>
                        <input placeholder="Enter support period"
                          value={supportPeriod}
                          onChange={(e) => setSupportPeriod(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                        />
                      </div>
                      <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] cursor-pointer mt-4">
                        <span className="text-xs font-bold text-[var(--text-primary)]">Maintenance Available</span>
                        <input type="checkbox" checked={maintenanceAvailable} onChange={(e) => setMaintenanceAvailable(e.target.checked)} />
                      </label>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Warranty / Service Terms</label>
                      <textarea placeholder="Enter warranty / service terms"
                        rows={3}
                        value={warrantyTerms}
                        onChange={(e) => setWarrantyTerms(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                      />
                    </div>
                  </div>
                )}

                {/* SECTION E – VISIBILITY & STATUS */}
                {activeSection === 'E' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2">Service Lifecycle Status</label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {SERVICE_STATUSES.map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setStatus(st)}
                            className={`p-3 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                              status === st
                                ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary)]'
                                : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)]'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <label className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] cursor-pointer">
                        <div>
                          <div className="text-xs font-bold text-[var(--text-primary)]">Featured Service</div>
                          <div className="text-[11px] text-[var(--text-secondary)]">Promote prominently across overview and catalog rankings</div>
                        </div>
                        <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
                      </label>
                      <label className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] cursor-pointer">
                        <div>
                          <div className="text-xs font-bold text-[var(--text-primary)]">Display on Website (Public Interface)</div>
                          <div className="text-[11px] text-[var(--text-secondary)]">Include service in customer-facing offering feeds</div>
                        </div>
                        <input type="checkbox" checked={displayOnWebsite} onChange={(e) => setDisplayOnWebsite(e.target.checked)} />
                      </label>
                      <label className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] cursor-pointer">
                        <div>
                          <div className="text-xs font-bold text-[var(--text-primary)]">Available for Sales Team &amp; Proposals</div>
                          <div className="text-[11px] text-[var(--text-secondary)]">Selectable when creating proposals, quotations, and pipeline deals</div>
                        </div>
                        <input type="checkbox" checked={availableForSales} onChange={(e) => setAvailableForSales(e.target.checked)} />
                      </label>
                    </div>
                  </div>
                )}

                {/* SECTION F – SEO INFORMATION */}
                {activeSection === 'F' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">SEO Title</label>
                        <input
                          value={seoTitle}
                          onChange={(e) => setSeoTitle(e.target.value)}
                          placeholder="Enter SEO title"
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">URL Slug</label>
                        <input
                          value={urlSlug}
                          onChange={(e) => setUrlSlug(e.target.value)}
                          placeholder="Enter URL slug"
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-mono text-[var(--text-primary)]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Meta Description</label>
                      <textarea
                        rows={3}
                        value={metaDescription}
                        onChange={(e) => setMetaDescription(e.target.value)}
                        placeholder="Search snippet description (140–160 characters recommended)..."
                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">SEO Keywords</label>
                      <input
                        value={seoKeywords}
                        onChange={(e) => setSeoKeywords(e.target.value)}
                        placeholder="Enter SEO keywords"
                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                      />
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Footer Actions */}
          <div className="px-6 py-4 border-t border-[var(--border-color)] bg-[var(--bg-card)] flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="text-[11px] text-[var(--text-tertiary)]">
              Section {activeSection} of F • Validation enabled
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={onClose} className="crm-btn-secondary px-4 py-2 text-xs">
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSubmitWithStatus('Draft')}
                className="crm-btn-secondary px-4 py-2 text-xs inline-flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" /> Save as Draft
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSubmitWithStatus('Active')}
                className="crm-btn-primary px-5 py-2 text-xs inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> {saving ? 'Saving...' : editing ? 'Save & Update' : 'Save & Activate'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
