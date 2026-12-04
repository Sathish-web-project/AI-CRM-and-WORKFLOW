import React from 'react';
import {
  X,
  Star,
  Clock,
  Check,
  Edit3,
  Copy,
  Send,
  FileText,
  Globe,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import { formatINR, resolveMediaUrl } from '../../utils/rbac';
import type {
  ServiceItem,
  ServicePackageItem,
  ServiceProposalItem,
} from './serviceTypes';

interface ServiceDetailModalProps {
  service: ServiceItem | null;
  packages: ServicePackageItem[];
  proposals: ServiceProposalItem[];
  portfolio: any[];
  inquiries: any[];
  onClose: () => void;
  onEdit: (s: ServiceItem) => void;
  onDuplicate: (s: ServiceItem) => void;
  onEnquire: (s: ServiceItem) => void;
  onCreateProposal: (s: ServiceItem) => void;
}

export default function ServiceDetailModal({
  service,
  packages,
  proposals,
  portfolio,
  inquiries,
  onClose,
  onEdit,
  onDuplicate,
  onEnquire,
  onCreateProposal,
}: ServiceDetailModalProps) {
  if (!service) return null;

  const linkedPackages = packages.filter(
    (p) => p.serviceId === service.id || String(p.serviceName || '').toLowerCase() === service.name.toLowerCase()
  );
  const linkedProposals = proposals.filter(
    (p) => p.serviceId === service.id || String(p.serviceName || '').toLowerCase() === service.name.toLowerCase()
  );
  const linkedPortfolio = portfolio.filter(
    (pf) =>
      String(pf.category || '').toLowerCase() === String(service.category || '').toLowerCase() ||
      String(pf.title || '').toLowerCase().includes(service.name.toLowerCase())
  );
  const linkedInquiries = inquiries.filter((inq) =>
    `${inq.title || ''} ${inq.projectType || ''} ${inq.notes || ''}`
      .toLowerCase()
      .includes(service.name.toLowerCase()) ||
    String(inq.projectType || '').toLowerCase() === String(service.category || '').toLowerCase()
  );

  return (
    <ModalPortal>
      <div
        {...backdropCloseProps(onClose)}
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-6"
      >
        <div className="w-full max-w-4xl max-h-[92vh] rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl flex flex-col overflow-hidden animate-slide-up">
          {/* Header */}
          <div className="px-6 py-4 border-b border-[var(--border-color)] flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-[var(--color-primary)]">{service.serviceCode}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                  {service.category}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)]">
                  {service.status}
                </span>
                {service.featured && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-400">
                    <Star className="w-3 h-3 fill-amber-400" /> Featured
                  </span>
                )}
              </div>
              <h2 className="text-xl font-extrabold text-[var(--text-primary)] mt-1 mb-0 truncate">
                {service.name}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button type="button" onClick={() => onEdit(service)} className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                <Edit3 className="w-3.5 h-3.5" /> Edit
              </button>
              <button type="button" onClick={() => onDuplicate(service)} className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                <Copy className="w-3.5 h-3.5" /> Duplicate
              </button>
              <button type="button" onClick={() => onEnquire(service)} className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                <Send className="w-3.5 h-3.5" /> Log Inquiry
              </button>
              <button type="button" onClick={() => onCreateProposal(service)} className="crm-btn-primary px-3.5 py-1.5 text-xs inline-flex items-center gap-1">
                <FileText className="w-3.5 h-3.5" /> Create Proposal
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

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {service.image && (
              <img
                src={resolveMediaUrl(service.image)}
                alt={service.name}
                className="w-full h-52 object-cover rounded-2xl border border-[var(--border-color)]"
              />
            )}

            {/* Pricing & Delivery Summary Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                <div className="text-[var(--text-secondary)]">Starting Investment</div>
                <div className="text-lg font-extrabold text-[var(--color-primary)] mt-0.5">
                  {formatINR(service.startingPrice)}
                  {service.maxPrice ? ` – ${formatINR(service.maxPrice)}` : ''}
                </div>
                <div className="text-[10.5px] text-[var(--text-tertiary)]">{service.pricingModel} • {service.taxConfig || 'GST Standard'}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                <div className="text-[var(--text-secondary)]">Estimated Delivery</div>
                <div className="text-lg font-extrabold text-[var(--text-primary)] mt-0.5 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[var(--color-primary)]" /> {service.estimatedDuration}
                </div>
                <div className="text-[10.5px] text-[var(--text-tertiary)]">{service.deliveryMethod || 'Remote / Cloud'}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                <div className="text-[var(--text-secondary)]">Revisions &amp; Support</div>
                <div className="text-sm font-bold text-[var(--text-primary)] mt-1">{service.revisionsCount || 'Standard Revisions'}</div>
                <div className="text-[10.5px] text-[var(--text-tertiary)]">{service.supportPeriod || service.supportAvailability || 'Business Hours'}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                <div className="text-[var(--text-secondary)]">Channel Visibility</div>
                <div className="text-xs font-bold text-[var(--text-primary)] mt-1 flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5 text-[var(--color-success)]" /> {service.displayOnWebsite !== false ? 'Website Listed' : 'Internal Only'}
                </div>
                <div className="text-[10.5px] text-[var(--text-tertiary)] flex items-center gap-1 mt-0.5">
                  <ShieldCheck className="w-3 h-3" /> {service.availableForSales !== false ? 'Enabled for Sales Team' : 'Restricted'}
                </div>
              </div>
            </div>

            {/* Descriptions */}
            <div className="rounded-2xl p-4 bg-[var(--bg-main)] border border-[var(--border-color)] space-y-2">
              <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Service Overview &amp; Scope</h3>
              {service.shortDescription && (
                <p className="text-xs font-semibold text-[var(--color-primary)] m-0">{service.shortDescription}</p>
              )}
              <p className="text-xs leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap m-0">
                {service.detailedDescription || 'No detailed specification added yet.'}
              </p>
              {Array.isArray(service.tags) && service.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {service.tags.map((tg) => (
                    <span key={tg} className="px-2.5 py-0.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-color)] text-[10px] font-semibold text-[var(--text-secondary)]">
                      #{tg}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Features, Functionalities, Deliverables, Technologies */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2">
                <h4 className="font-bold text-[var(--text-primary)] m-0">Key Features</h4>
                <ul className="space-y-1.5 m-0 pl-0 list-none text-[var(--text-secondary)]">
                  {(service.features || []).map((f) => (
                    <li key={f} className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-[var(--color-success)] shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2">
                <h4 className="font-bold text-[var(--text-primary)] m-0">Deliverables</h4>
                <ul className="space-y-1.5 m-0 pl-0 list-none text-[var(--text-secondary)]">
                  {(service.deliverables && service.deliverables.length ? service.deliverables : service.coreFunctionalities || []).map((d) => (
                    <li key={d} className="flex items-start gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0 mt-0.5" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2">
                <h4 className="font-bold text-[var(--text-primary)] m-0">Technology Stack &amp; Tools</h4>
                <div className="flex flex-wrap gap-1.5">
                  {[...(service.technologies || []), ...(service.toolsPlatforms || [])].map((tech) => (
                    <span key={tech} className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-color)] text-[11px] text-[var(--text-primary)]">
                      {tech}
                    </span>
                  ))}
                </div>
                {service.warrantyTerms && (
                  <p className="text-[11px] text-[var(--text-secondary)] pt-2 border-t border-[var(--border-color)] m-0">
                    <strong>Warranty:</strong> {service.warrantyTerms}
                  </p>
                )}
              </div>
            </div>

            {/* Linked Packages, Portfolio, Inquiries & Proposals */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] space-y-2">
                <h4 className="font-bold text-[var(--text-primary)] m-0">
                  Linked Packages ({linkedPackages.length}) &amp; Proposals ({linkedProposals.length})
                </h4>
                {linkedPackages.map((p) => (
                  <div key={p.id} className="p-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] flex justify-between">
                    <span className="font-semibold text-[var(--text-primary)]">{p.tier}: {p.name}</span>
                    <span className="font-bold text-[var(--color-primary)]">{formatINR(p.price)}</span>
                  </div>
                ))}
                {linkedProposals.map((pr) => (
                  <div key={pr.id} className="p-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] flex justify-between">
                    <span className="truncate">{pr.proposalNumber} • {pr.clientName}</span>
                    <span className="font-bold text-[var(--color-primary)] shrink-0 ml-2">{pr.status}</span>
                  </div>
                ))}
                {linkedPackages.length === 0 && linkedProposals.length === 0 && (
                  <div className="text-[var(--text-tertiary)]">No packages or proposals attached yet.</div>
                )}
              </div>

              <div className="p-4 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] space-y-2">
                <h4 className="font-bold text-[var(--text-primary)] m-0">
                  Related Portfolio ({linkedPortfolio.length}) &amp; Inquiries ({linkedInquiries.length})
                </h4>
                {linkedPortfolio.slice(0, 3).map((pf) => (
                  <div key={pf.id} className="p-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] flex justify-between">
                    <span className="font-semibold text-[var(--text-primary)] truncate">{pf.title}</span>
                    <span className="text-[var(--text-secondary)] shrink-0 ml-2">{pf.clientName}</span>
                  </div>
                ))}
                {linkedInquiries.slice(0, 3).map((inq) => (
                  <div key={inq.id} className="p-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] flex justify-between">
                    <span className="truncate">{inq.name || inq.title}</span>
                    <span className="text-[var(--color-primary)] font-semibold shrink-0 ml-2">{inq.status || 'New'}</span>
                  </div>
                ))}
                {linkedPortfolio.length === 0 && linkedInquiries.length === 0 && (
                  <div className="text-[var(--text-tertiary)]">No linked portfolio case studies or inquiries yet.</div>
                )}
              </div>
            </div>

            {/* SEO Summary */}
            <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-0.5 min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-tertiary)]">SEO Metadata</div>
                <div className="font-semibold text-[var(--text-primary)] truncate">{service.seoTitle || service.name}</div>
                <div className="text-[11px] text-[var(--text-secondary)] truncate">{service.metaDescription || service.shortDescription}</div>
              </div>
              <span className="font-mono text-[11px] text-[var(--color-primary)] shrink-0">/{service.urlSlug || service.serviceCode.toLowerCase()}</span>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
