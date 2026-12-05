import React, { useEffect, useState } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  X,
  Check,
  Sparkles,
  FileText,
  Send,
  Printer,
  Download,
  Mail,
  ArrowRight,
  FolderPlus,
  Layers,
  Star,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import DatePickerField from '../DatePickerField';
import api from '../../utils/api';
import { formatINR, printDocumentHTML, resolveMediaUrl } from '../../utils/rbac';
import type { Page } from '../../App';
import {
  AIRecommendationMatch,
  ProposalStatus,
  ServiceCategoryItem,
  ServiceItem,
  ServicePackageItem,
  ServiceProposalItem,
  splitLines,
} from './serviceTypes';

// 1. CATEGORIES TAB VIEW
export function ServiceCategoriesView({
  categories,
  services,
  onAddCategory,
  onEditCategory,
  onDeleteCategory,
  onFilterByCategory,
}: {
  categories: ServiceCategoryItem[];
  services: ServiceItem[];
  onAddCategory: () => void;
  onEditCategory: (c: ServiceCategoryItem) => void;
  onDeleteCategory: (c: ServiceCategoryItem) => void;
  onFilterByCategory: (catName: string) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Service Categories</h3>
          <p className="text-xs text-[var(--text-secondary)] m-0">Organize offerings by business practice and domain</p>
        </div>
        <button type="button" onClick={onAddCategory} className="crm-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5">
          <FolderPlus className="w-3.5 h-3.5" /> Add Category
        </button>
      </div>

      {categories.length === 0 ? (
        <div className="crm-card p-10 text-center text-xs text-[var(--text-tertiary)]">
          No service categories found. Click "Add Category" to create one.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => {
            const matched = services.filter((s) => s.category === cat.name);
            return (
              <div key={cat.id} className="crm-card p-5 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">{cat.name}</h4>
                      <span className="text-[11px] font-semibold text-[var(--color-primary)]">
                        {matched.length} service(s)
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditCategory(cat)}
                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)] bg-transparent border-none cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCategory(cat)}
                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--color-danger)] hover:bg-[var(--hover-bg)] bg-transparent border-none cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] m-0 leading-relaxed">
                    {cat.description || 'Service delivery category'}
                  </p>
                  <div className="space-y-1 text-xs pt-1">
                    {matched.slice(0, 3).map((s) => (
                      <div key={s.id} className="flex justify-between text-[var(--text-secondary)]">
                        <span className="truncate">{s.name}</span>
                        <span className="font-semibold text-[var(--text-primary)] ml-2 shrink-0">{formatINR(s.startingPrice)}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onFilterByCategory(cat.name)}
                  className="crm-btn-secondary w-full py-2 text-xs inline-flex items-center justify-center gap-1"
                >
                  View Services in Category <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// 2. SERVICE PACKAGES & PRICING COMPARISON TAB
export function ServicePricingPackagesView({
  services,
  packages,
  onAddPackage,
  onEditPackage,
  onDeletePackage,
  onEnquireService,
  onCreateProposalFromPackage,
}: {
  services: ServiceItem[];
  packages: ServicePackageItem[];
  onAddPackage: () => void;
  onEditPackage: (pkg: ServicePackageItem) => void;
  onDeletePackage: (pkg: ServicePackageItem) => void;
  onEnquireService: (s: ServiceItem) => void;
  onCreateProposalFromPackage: (pkg: ServicePackageItem) => void;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Service Packages &amp; Pricing Tiers</h3>
          <p className="text-xs text-[var(--text-secondary)] m-0">Configure packaged pricing plans and compare deliverables side-by-side</p>
        </div>
        <button type="button" onClick={onAddPackage} className="crm-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5" /> Create Package
        </button>
      </div>

      {packages.length === 0 ? (
        <div className="crm-card p-8 text-center space-y-2">
          <Layers className="w-7 h-7 text-[var(--text-tertiary)] mx-auto" />
          <div className="text-sm font-bold text-[var(--text-primary)]">No tiered packages created yet</div>
          <p className="text-xs text-[var(--text-secondary)] m-0">Create Basic, Standard, or Enterprise packages linked to any service for instant proposal generation.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              className={`crm-card p-5 flex flex-col justify-between gap-4 ${
                pkg.highlighted ? 'border-[var(--color-primary)] ring-1 ring-[var(--color-primary)]/30' : ''
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                      {pkg.tier} • {pkg.packageCode}
                    </span>
                    <h4 className="text-base font-bold text-[var(--text-primary)] mt-1.5 mb-0">{pkg.name}</h4>
                    <div className="text-xs text-[var(--text-secondary)]">{pkg.serviceName}</div>
                  </div>
                  <div className="flex gap-1">
                    <button type="button" onClick={() => onEditPackage(pkg)} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-transparent border-none cursor-pointer">
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" onClick={() => onDeletePackage(pkg)} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--color-danger)] bg-transparent border-none cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="text-2xl font-extrabold text-[var(--text-primary)]">
                  {formatINR(pkg.price)} <span className="text-xs font-normal text-[var(--text-secondary)]">/ {pkg.billingCycle}</span>
                </div>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  Delivery: {pkg.deliveryDays} days • Revisions: {pkg.revisions} • Support: {pkg.support}
                </div>
                <ul className="space-y-1.5 text-xs text-[var(--text-secondary)] m-0 pl-0 list-none pt-2 border-t border-[var(--border-color)]">
                  {(pkg.features || []).map((f) => (
                    <li key={f} className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-[var(--color-success)] shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => onCreateProposalFromPackage(pkg)}
                className="crm-btn-primary w-full py-2 text-xs inline-flex items-center justify-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" /> Generate Proposal from Package
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Catalog Base Pricing Table */}
      <div className="crm-card p-5 space-y-3">
        <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">Catalog Service Base Pricing Overview</h4>
        {services.length === 0 ? (
          <p className="text-xs text-[var(--text-tertiary)] m-0">Add services to populate the base pricing catalog.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {services.map((s) => (
              <div key={s.id} className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[11px] font-bold text-[var(--color-primary)]">{s.pricingModel}</span>
                      <div className="text-sm font-bold text-[var(--text-primary)]">{s.name}</div>
                    </div>
                    {s.featured && <Star className="w-4 h-4 text-amber-400 fill-amber-400" />}
                  </div>
                  <div className="text-lg font-extrabold text-[var(--text-primary)]">
                    {formatINR(s.startingPrice)}
                    {s.maxPrice ? ` – ${formatINR(s.maxPrice)}` : ''}
                    <span className="text-xs font-normal text-[var(--text-secondary)]"> / {s.estimatedDuration}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onEnquireService(s)}
                  className="crm-btn-secondary w-full py-2 text-xs"
                >
                  Request Quotation
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// 3. CLIENT INQUIRIES TAB
export function ServiceInquiriesView({
  inquiries,
  onNewInquiry,
  onAnalyzeWithAI,
  onConvertToProposal,
  onNavigate,
}: {
  inquiries: any[];
  onNewInquiry: () => void;
  onAnalyzeWithAI: (reqText: string) => void;
  onConvertToProposal: (inq: any) => void;
  onNavigate?: (page: Page) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Customer Service Inquiries ({inquiries.length})</h3>
          <p className="text-xs text-[var(--text-secondary)] m-0">Live inquiries from Leads &amp; Service Catalog forms ready for AI requirement analysis</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => onNavigate?.('leads')} className="crm-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1">
            Open Leads Module <ExternalLink className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={onNewInquiry} className="crm-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5" /> Log Service Inquiry
          </button>
        </div>
      </div>

      {inquiries.length === 0 ? (
        <div className="crm-card p-10 text-center text-xs text-[var(--text-tertiary)]">
          No customer inquiries recorded yet. Click "Log Service Inquiry" or submit an inquiry on any service card.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {inquiries.map((inq) => (
            <div key={inq.id} className="crm-card p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[var(--text-primary)]">{inq.name || inq.title}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                      {inq.status || 'New'}
                    </span>
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {inq.projectType || 'Service Inquiry'} • {inq.email || 'No email'} {inq.company ? `• ${inq.company}` : ''}
                  </div>
                </div>
                <span className="text-[11px] text-[var(--text-tertiary)]">{String(inq.createdAt || '').slice(0, 10)}</span>
              </div>
              {(inq.notes || inq.message) && (
                <p className="text-xs text-[var(--text-secondary)] bg-[var(--bg-elevated)] p-2.5 rounded-xl border border-[var(--border-color)] m-0">
                  {inq.notes || inq.message}
                </p>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onAnalyzeWithAI(`${inq.projectType || ''} ${inq.title || ''} ${inq.notes || inq.message || ''}`.trim())}
                  className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[var(--color-primary)]" /> AI Recommend Service
                </button>
                <button
                  type="button"
                  onClick={() => onConvertToProposal(inq)}
                  className="crm-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1"
                >
                  <FileText className="w-3.5 h-3.5" /> Draft Proposal
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

type PrintableProposal = {
  proposalNumber?: string;
  status?: string;
  title?: string;
  clientName?: string;
  clientEmail?: string;
  serviceName?: string;
  estimatedTimeline?: string;
  validUntil?: string;
  amount?: number;
  taxRate?: number;
  totalAmount?: number;
  scopeItems?: string[];
  summary?: string;
};

function escHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function exportProposalQuotationPDF(p: PrintableProposal): void {
  let companyName = 'SR WEBWORKS';
  let logoUrl: string | null = null;
  try {
    const raw = localStorage.getItem('nexora_company_branding');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.companyName) companyName = parsed.companyName;
      if (parsed?.logoUrl) logoUrl = resolveMediaUrl(parsed.logoUrl);
    }
  } catch {
    // ignore storage errors
  }

  const baseAmt = Number(p.amount) || 0;
  const gstPct = Number(p.taxRate) || 0;
  const gstAmt = Math.round((baseAmt * gstPct) / 100);
  const grandTotal = Number(p.totalAmount) || Math.round(baseAmt + gstAmt);
  const docNum = p.proposalNumber || 'DRAFT-QTN';
  const issueDate = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const scopeList = (p.scopeItems || []).filter((it) => it && it.trim());

  printDocumentHTML(
    `${docNum} — Quotation`,
    `<div class="header">
      <div style="display:flex;align-items:center;gap:12px;">
        ${logoUrl ? `<img src="${escHtml(logoUrl)}" alt="${escHtml(companyName)}" style="height:42px;width:auto;object-fit:contain;border-radius:8px;" />` : ''}
        <div>
          <div class="brand">${escHtml(companyName)}</div>
          <div style="font-size:13px;font-weight:700;color:#0F172A;margin-top:2px;">${escHtml(p.title || `${p.serviceName || 'Service'} Proposal & Quotation`)}</div>
          <div style="font-size:11px;color:#64748B;">Official Service Proposal &amp; Commercial Quotation</div>
        </div>
      </div>
      <div class="meta">
        <strong>${escHtml(docNum)}</strong><br/>
        Status: ${escHtml(p.status || 'Draft')}<br/>
        Issued: ${escHtml(issueDate)}<br/>
        Valid Until: ${escHtml(p.validUntil || '30 Days')}
      </div>
    </div>
    <table><tbody>
      <tr>
        <th>Prepared For</th><td><strong>${escHtml(p.clientName || 'Valued Client')}</strong>${p.clientEmail ? `<br/><span style="color:#475569;font-size:11px;">${escHtml(p.clientEmail)}</span>` : ''}</td>
        <th>Service Offering</th><td><strong>${escHtml(p.serviceName || 'Custom Service')}</strong></td>
      </tr>
      <tr>
        <th>Estimated Timeline</th><td>${escHtml(p.estimatedTimeline || 'To Be Confirmed')}</td>
        <th>Tax Treatment</th><td>GST @ ${gstPct}%</td>
      </tr>
    </tbody></table>
    ${p.summary ? `<h3 style="margin-top:18px;font-size:13px;color:#0F172A;">Executive Summary</h3><p style="font-size:12px;line-height:1.6;color:#334155;">${escHtml(p.summary)}</p>` : ''}
    <h3 style="margin-top:18px;font-size:13px;color:#0F172A;">Scope &amp; Deliverables</h3>
    ${
      scopeList.length > 0
        ? `<ol style="font-size:12px;line-height:1.7;color:#1E293B;padding-left:18px;">${scopeList.map((it) => `<li>${escHtml(it)}</li>`).join('')}</ol>`
        : '<p style="font-size:12px;color:#64748B;">As discussed and agreed in project brief.</p>'
    }
    <div class="totals" style="margin-top:20px;">
      <div style="display:flex;justify-content:space-between;padding:4px 0;font-size:12px;color:#475569;">
        <span>Base Amount</span><span>${formatINR(baseAmt)}</span>
      </div>
      <div style="display:flex;justify-content:space-between;padding:4px 0;font-size:12px;color:#475569;">
        <span>GST (${gstPct}%)</span><span>${formatINR(gstAmt)}</span>
      </div>
      <div class="grand"><span>Total Quotation</span><span>${formatINR(grandTotal)}</span></div>
    </div>
    <p style="margin-top:24px;font-size:11px;color:#64748B;border-top:1px solid #E2E8F0;padding-top:10px;">
      Please confirm acceptance by replying to this quotation. Once accepted, our team will initiate onboarding and milestone scheduling.
    </p>`
  );
}

// 4. PROPOSALS & QUOTATIONS TAB
export function ServiceProposalsView({
  proposals,
  onCreateProposal,
  onEditProposal,
  onUpdateStatus,
  onConvertProposal,
  onEmailProposal,
  emailingId,
  onDeleteProposal,
  onNavigate,
}: {
  proposals: ServiceProposalItem[];
  onCreateProposal: () => void;
  onEditProposal: (p: ServiceProposalItem) => void;
  onUpdateStatus: (p: ServiceProposalItem, status: ProposalStatus) => void;
  onConvertProposal: (p: ServiceProposalItem) => void;
  onEmailProposal?: (p: ServiceProposalItem) => void;
  emailingId?: string | null;
  onDeleteProposal: (p: ServiceProposalItem) => void;
  onNavigate?: (page: Page) => void;
}) {
  const handlePrintProposal = (p: ServiceProposalItem) => {
    exportProposalQuotationPDF(p);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Proposals &amp; Quotations ({proposals.length})</h3>
          <p className="text-xs text-[var(--text-secondary)] m-0">Create quotations, track client approval &amp; connect accepted proposals directly to Pipeline &amp; Projects</p>
        </div>
        <button type="button" onClick={onCreateProposal} className="crm-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5" /> Create Proposal
        </button>
      </div>

      {proposals.length === 0 ? (
        <div className="crm-card p-10 text-center text-xs text-[var(--text-tertiary)]">
          No service proposals created yet. Generate one from a service card, AI recommendation, or click "Create Proposal".
        </div>
      ) : (
        <div className="space-y-3">
          {proposals.map((prop) => (
            <div key={prop.id} className="crm-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[var(--color-primary)]">{prop.proposalNumber}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      prop.status === 'Accepted'
                        ? 'bg-emerald-500/15 text-[var(--color-success)]'
                        : prop.status === 'Rejected' || prop.status === 'Expired'
                          ? 'bg-rose-500/15 text-[var(--color-danger)]'
                          : 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                    }`}
                  >
                    {prop.status}
                  </span>
                  {prop.linkedProjectId && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--color-highlight-soft)] text-[var(--color-highlight)]">
                      Linked to Pipeline &amp; Project
                    </span>
                  )}
                </div>
                <div className="text-base font-bold text-[var(--text-primary)]">{prop.title}</div>
                <div className="text-xs text-[var(--text-secondary)]">
                  Client: <strong className="text-[var(--text-primary)]">{prop.clientName}</strong> • Service: {prop.serviceName} • Total:{' '}
                  <strong className="text-[var(--color-primary)]">{formatINR(prop.totalAmount)}</strong> • Valid Until: {prop.validUntil || '30 Days'}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {prop.status === 'Draft' && (
                  <button type="button" onClick={() => onUpdateStatus(prop, 'Sent')} className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                    <Send className="w-3.5 h-3.5" /> Mark Sent
                  </button>
                )}
                {(prop.status === 'Draft' || prop.status === 'Sent') && (
                  <button type="button" onClick={() => onConvertProposal(prop)} className="crm-btn-primary px-3.5 py-1.5 text-xs inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Accept &amp; Create Pipeline + Project
                  </button>
                )}
                {prop.status === 'Accepted' && (
                  <>
                    <button type="button" onClick={() => onNavigate?.('pipeline')} className="crm-btn-secondary px-3 py-1.5 text-xs">
                      Open Pipeline
                    </button>
                    <button type="button" onClick={() => onNavigate?.('projects-active')} className="crm-btn-secondary px-3 py-1.5 text-xs">
                      Open Projects
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => handlePrintProposal(prop)}
                  title="Export Quotation PDF"
                  className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Export PDF
                </button>
                {onEmailProposal && (
                  <button
                    type="button"
                    disabled={emailingId === prop.id}
                    onClick={() => onEmailProposal(prop)}
                    title="Email Quotation via Gmail"
                    className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Mail className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                    {emailingId === prop.id ? 'Sending...' : 'Email Gmail'}
                  </button>
                )}
                <button type="button" onClick={() => onEditProposal(prop)} className="p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer">
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => onDeleteProposal(prop)} className="p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--color-danger)] cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// 5. SERVICE PORTFOLIO SHOWCASE TAB
export function ServicePortfolioShowcaseView({
  portfolio,
  categories,
  onNavigate,
}: {
  portfolio: any[];
  categories: ServiceCategoryItem[];
  onNavigate?: (page: Page) => void;
}) {
  const [catFilter, setCatFilter] = useState('All');
  const shown = portfolio.filter((pf) => catFilter === 'All' || pf.category === catFilter);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Service Portfolio Showcase ({shown.length})</h3>
          <p className="text-xs text-[var(--text-secondary)] m-0">Case studies and delivered client work aligned with company services</p>
        </div>
        <div className="flex gap-2 items-center">
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]">
            <option value="All">All Categories</option>
            {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
          </select>
          <button type="button" onClick={() => onNavigate?.('portfolio')} className="crm-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1">
            Manage Portfolio <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="crm-card p-10 text-center text-xs text-[var(--text-tertiary)]">
          No portfolio items match the selected category yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {shown.map((pf) => (
            <div key={pf.id} className="crm-card overflow-hidden flex flex-col justify-between">
              {Array.isArray(pf.gallery) && pf.gallery[0] && (
                <img src={resolveMediaUrl(pf.gallery[0])} alt={pf.title} className="h-36 w-full object-cover border-b border-[var(--border-color)]" />
              )}
              <div className="p-4 space-y-2">
                <span className="text-[10px] font-bold uppercase text-[var(--color-primary)]">{pf.category || 'Showcase'}</span>
                <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">{pf.title}</h4>
                <div className="text-xs text-[var(--text-secondary)]">Client: {pf.clientName || 'Enterprise Client'}</div>
                <p className="text-xs text-[var(--text-secondary)] line-clamp-2 m-0">{pf.solution || pf.problemStatement || ''}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// 6. MODALS: CATEGORY, PACKAGE, PROPOSAL, AI ASSISTANT, DELETE CONFIRM
export function CategoryFormModal({
  open,
  editing,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: ServiceCategoryItem | null;
  onClose: () => void;
  onSave: (data: Partial<ServiceCategoryItem>, id?: string) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');

  useEffect(() => {
    if (open) {
      setName(editing?.name || '');
      setDescription(editing?.description || '');
      setStatus((editing?.status || '') as any);
    }
  }, [open, editing]);

  if (!open) return null;

  return (
    <ModalPortal>
      <div {...backdropCloseProps(onClose)} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
        <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-base font-bold text-[var(--text-primary)] m-0">{editing ? 'Edit Category' : 'Add Service Category'}</h3>
            <button type="button" onClick={onClose} className="text-[var(--text-secondary)] bg-transparent border-none cursor-pointer"><X className="w-5 h-5" /></button>
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!name.trim()) return;
              await onSave({ name: name.trim(), description: description.trim(), status: (status || 'Active') as 'Active' | 'Inactive' }, editing?.id);
              onClose();
            }}
            className="space-y-3"
          >
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Category Name *</label>
              <input placeholder="Enter category name" required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Description</label>
              <textarea placeholder="Enter description" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]">
                <option value="">Select status</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={onClose} className="crm-btn-secondary px-4 py-2 text-xs">Cancel</button>
              <button type="submit" className="crm-btn-primary px-4 py-2 text-xs">Save Category</button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
}

export function PackageFormModal({
  open,
  editing,
  services,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: ServicePackageItem | null;
  services: ServiceItem[];
  onClose: () => void;
  onSave: (data: Partial<ServicePackageItem>, id?: string) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [tier, setTier] = useState<ServicePackageItem['tier']>('Standard');
  const [price, setPrice] = useState('45000');
  const [billingCycle, setBillingCycle] = useState('One-Time');
  const [deliveryDays, setDeliveryDays] = useState('21');
  const [revisions, setRevisions] = useState('3 Revisions');
  const [support, setSupport] = useState('30 Days Support');
  const [featuresText, setFeaturesText] = useState('Full Source Code\nResponsive UI\nDeployment Setup');
  const [highlighted, setHighlighted] = useState(false);

  useEffect(() => {
    if (open) {
      setName(editing?.name || '');
      setServiceId(editing?.serviceId || '');
      setTier((editing?.tier || '') as any);
      setPrice(String(editing?.price ?? 45000));
      setBillingCycle(editing?.billingCycle || 'One-Time');
      setDeliveryDays(String(editing?.deliveryDays ?? 21));
      setRevisions(editing?.revisions || '3 Revisions');
      setSupport(editing?.support || '30 Days Support');
      setFeaturesText((editing?.features || ['Full Source Code', 'Responsive UI', 'Deployment Setup']).join('\n'));
      setHighlighted(Boolean(editing?.highlighted));
    }
  }, [open, editing, services]);

  if (!open) return null;

  return (
    <ModalPortal>
      <div {...backdropCloseProps(onClose)} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
        <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-base font-bold text-[var(--text-primary)] m-0">{editing ? 'Edit Service Package' : 'Create Service Package'}</h3>
            <button type="button" onClick={onClose} className="text-[var(--text-secondary)] bg-transparent border-none cursor-pointer"><X className="w-5 h-5" /></button>
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const matchedService = services.find((s) => s.id === serviceId);
              await onSave(
                {
                  name: name.trim(),
                  serviceId,
                  serviceName: matchedService?.name || 'General Service',
                  tier: (tier || 'Standard') as ServicePackageItem['tier'],
                  price: Number(price) || 0,
                  billingCycle,
                  deliveryDays: Number(deliveryDays) || 14,
                  revisions,
                  support,
                  features: splitLines(featuresText),
                  highlighted,
                },
                editing?.id
              );
              onClose();
            }}
            className="space-y-3"
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Package Name *</label>
                <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter package name" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Tier</label>
                <select value={tier} onChange={(e) => setTier(e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]">
                  <option value="">Select tier</option>
                  <option value="Basic">Basic</option>
                  <option value="Standard">Standard</option>
                  <option value="Enterprise">Enterprise</option>
                  <option value="Custom">Custom</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Linked Service</label>
              <select value={serviceId} onChange={(e) => setServiceId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]">
                <option value="">Select linked service</option>
                {services.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.serviceCode})</option>)}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Price (INR)</label>
                <input placeholder="Enter price" type="number" min="0" value={price} onChange={(e) => setPrice(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Billing</label>
                <input placeholder="Enter billing cycle" value={billingCycle} onChange={(e) => setBillingCycle(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Delivery (Days)</label>
                <input placeholder="Enter delivery" type="number" min="1" value={deliveryDays} onChange={(e) => setDeliveryDays(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Included Features (one per line)</label>
              <textarea placeholder="Enter included features" rows={3} value={featuresText} onChange={(e) => setFeaturesText(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
            </div>
            <label className="flex items-center gap-2 text-xs text-[var(--text-primary)]">
              <input type="checkbox" checked={highlighted} onChange={(e) => setHighlighted(e.target.checked)} />
              Highlight as Recommended Package Tier
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={onClose} className="crm-btn-secondary px-4 py-2 text-xs">Cancel</button>
              <button type="submit" className="crm-btn-primary px-4 py-2 text-xs">Save Package</button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
}

export function ProposalFormModal({
  open,
  editing,
  preset,
  services,
  onClose,
  onSave,
  onEmailResult,
}: {
  open: boolean;
  editing: ServiceProposalItem | null;
  preset: Partial<ServiceProposalItem> | null;
  services: ServiceItem[];
  onClose: () => void;
  onSave: (data: Partial<ServiceProposalItem>, id?: string) => Promise<ServiceProposalItem | null | void>;
  onEmailResult?: (message: string, type?: 'success' | 'error') => void;
}) {
  const [title, setTitle] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [amount, setAmount] = useState('50000');
  const [taxRate, setTaxRate] = useState('18');
  const [validUntil, setValidUntil] = useState(new Date(Date.now() + 86400000 * 30).toISOString().slice(0, 10));
  const [timeline, setTimeline] = useState('4 Weeks');
  const [scopeText, setScopeText] = useState('Architecture & Design\nFull Implementation & QA\nDeployment & Handover');
  const [summary, setSummary] = useState('');
  const [emailSending, setEmailSending] = useState(false);
  const [emailNotice, setEmailNotice] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
    gmailComposeUrl?: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    const src = editing || preset;
    const defaultSrv = services[0];
    setTitle(src?.title || (src?.serviceName ? `${src.serviceName} Proposal` : ''));
    setClientName(src?.clientName || '');
    setClientEmail(src?.clientEmail || '');
    setServiceId(src?.serviceId || '');
    setServiceName(src?.serviceName || '');
    setAmount(String(src?.amount ?? defaultSrv?.startingPrice ?? 50000));
    setTaxRate(String(src?.taxRate ?? 18));
    setValidUntil(src?.validUntil || new Date(Date.now() + 86400000 * 30).toISOString().slice(0, 10));
    setTimeline(src?.estimatedTimeline || defaultSrv?.estimatedDuration || '4 Weeks');
    setScopeText((src?.scopeItems || ['Architecture & UI/UX Prototype', 'Full Implementation & QA', 'Deployment & Support']).join('\n'));
    setSummary(src?.summary || '');
    setEmailNotice(null);
    setEmailSending(false);
  }, [open, editing, preset, services]);

  if (!open) return null;

  const baseAmt = Number(amount) || 0;
  const gstPct = Number(taxRate) || 0;
  const totalAmt = Math.round(baseAmt + (baseAmt * gstPct) / 100);

  const buildPayload = (): Partial<ServiceProposalItem> => ({
    title: title.trim() || `${serviceName} Proposal`,
    clientName: clientName.trim(),
    clientEmail: clientEmail.trim(),
    serviceId,
    serviceName: serviceName || 'Custom Service',
    amount: baseAmt,
    taxRate: gstPct,
    totalAmount: totalAmt,
    validUntil,
    estimatedTimeline: timeline,
    scopeItems: splitLines(scopeText),
    summary: summary.trim(),
    status: editing?.status || 'Draft',
  });

  const handleExportPdf = () => {
    exportProposalQuotationPDF({
      ...buildPayload(),
      proposalNumber: editing?.proposalNumber || 'DRAFT-QTN',
    });
  };

  const handleEmailViaGmail = async () => {
    setEmailNotice(null);
    const trimmedEmail = clientEmail.trim();
    if (!clientName.trim()) {
      setEmailNotice({ type: 'error', text: 'Please enter Client / Company Name before sending.' });
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailNotice({ type: 'error', text: 'Please enter a valid Client Email address to send via Gmail.' });
      return;
    }

    setEmailSending(true);
    try {
      const saved = await onSave(buildPayload(), editing?.id);
      const targetId = saved?.id || editing?.id;
      if (!targetId) {
        setEmailNotice({ type: 'error', text: 'Could not save proposal before sending email.' });
        return;
      }
      const res = await api.post(`/modules/service-proposals/${targetId}/send-email`, {
        clientEmail: trimmedEmail,
      });
      const emailResult = res.data?.data?.emailResult;
      if (emailResult?.sent) {
        onEmailResult?.(`Quotation emailed to ${trimmedEmail} via Gmail!`, 'success');
        onClose();
      } else {
        const composeUrl = emailResult?.gmailComposeUrl;
        if (composeUrl) {
          window.open(composeUrl, '_blank', 'noopener,noreferrer');
        }
        setEmailNotice({
          type: 'info',
          text:
            emailResult?.reason === 'SMTP_NOT_CONFIGURED'
              ? 'Proposal saved! Gmail SMTP is not configured in Settings -> Integrations, so Gmail Web Compose has been prepared.'
              : `Proposal saved! Direct SMTP failed (${emailResult?.error || 'check Gmail settings'}). Use Gmail Web Compose below.`,
          gmailComposeUrl: composeUrl,
        });
        onEmailResult?.('Proposal saved & Gmail compose draft opened.', 'success');
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to send quotation via Gmail.';
      setEmailNotice({ type: 'error', text: msg });
      onEmailResult?.(msg, 'error');
    } finally {
      setEmailSending(false);
    }
  };

  return (
    <ModalPortal>
      <div {...backdropCloseProps(onClose)} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
        <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-base font-bold text-[var(--text-primary)] m-0">
              {editing ? `Edit Proposal • ${editing.proposalNumber}` : 'Create Service Proposal / Quotation'}
            </h3>
            <button type="button" onClick={onClose} className="text-[var(--text-secondary)] bg-transparent border-none cursor-pointer"><X className="w-5 h-5" /></button>
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await onSave(buildPayload(), editing?.id);
              onClose();
            }}
            className="space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Proposal Title *</label>
                <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Enter proposal title" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Service Offering</label>
                <select
                  value={serviceId}
                  onChange={(e) => {
                    const s = services.find((x) => x.id === e.target.value);
                    setServiceId(e.target.value);
                    if (s) {
                      setServiceName(s.name);
                      setAmount(String(s.startingPrice || 0));
                      setTimeline(s.estimatedDuration || '4 Weeks');
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                >
                  <option value="">Select service offering</option>
                  {services.map((s) => <option key={s.id} value={s.id}>{s.name} ({formatINR(s.startingPrice)})</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Client / Company Name *</label>
                <input placeholder="Enter client / company name" required value={clientName} onChange={(e) => setClientName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Client Email</label>
                <input placeholder="Enter client email" type="email" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Base Amount (INR)</label>
                <input placeholder="Enter base amount" type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">GST %</label>
                <input placeholder="Enter GST %" type="number" min="0" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Timeline</label>
                <input placeholder="Enter timeline" value={timeline} onChange={(e) => setTimeline(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Valid Until</label>
                <DatePickerField placeholder="Enter valid until" value={validUntil} onChange={setValidUntil} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Scope &amp; Deliverables (one per line)</label>
              <textarea placeholder="Enter scope & deliverables" rows={3} value={scopeText} onChange={(e) => setScopeText(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Executive Summary / Notes</label>
              <textarea placeholder="Enter executive summary / notes" rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
            </div>

            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between items-center text-xs">
              <span className="text-[var(--text-secondary)]">Total Quotation (incl. {gstPct}% GST):</span>
              <span className="text-base font-extrabold text-[var(--color-primary)]">{formatINR(totalAmt)}</span>
            </div>

            {emailNotice && (
              <div
                className={`p-3 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
                  emailNotice.type === 'error'
                    ? 'bg-rose-500/10 border-rose-500/30 text-[var(--color-danger)]'
                    : 'bg-[var(--color-primary-soft)] border-[var(--color-primary)]/30 text-[var(--text-primary)]'
                }`}
              >
                <span className="flex-1 min-w-[200px]">{emailNotice.text}</span>
                {emailNotice.gmailComposeUrl && (
                  <a
                    href={emailNotice.gmailComposeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="crm-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1.5 no-underline shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Open Gmail Compose
                  </a>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="crm-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Export PDF
                </button>
                <button
                  type="button"
                  disabled={emailSending}
                  onClick={handleEmailViaGmail}
                  className="crm-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Mail className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                  {emailSending ? 'Sending via Gmail...' : 'Email via Gmail'}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={onClose} className="crm-btn-secondary px-4 py-2 text-xs">Cancel</button>
                <button type="submit" className="crm-btn-primary px-4 py-2 text-xs">Save Proposal</button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
}

export function AIServiceAssistantModal({
  open,
  initialRequirement,
  onClose,
  onAnalyze,
  loading,
  narrative,
  matches,
  onCreateProposalForMatch,
}: {
  open: boolean;
  initialRequirement: string;
  onClose: () => void;
  onAnalyze: (requirement: string, mode: 'recommend' | 'proposal') => Promise<void>;
  loading: boolean;
  narrative: string;
  matches: AIRecommendationMatch[];
  onCreateProposalForMatch: (match: AIRecommendationMatch) => void;
}) {
  const [reqText, setReqText] = useState(initialRequirement);

  useEffect(() => {
    if (open && initialRequirement) setReqText(initialRequirement);
  }, [open, initialRequirement]);

  if (!open) return null;

  return (
    <ModalPortal>
      <div {...backdropCloseProps(onClose)} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
        <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-premium flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[var(--text-primary)] m-0">AI Service Requirement Analyzer &amp; Recommender</h3>
                <p className="text-xs text-[var(--text-secondary)] m-0">Matches customer requirements strictly against your live service catalog</p>
              </div>
            </div>
            <button type="button" onClick={onClose} className="text-[var(--text-secondary)] bg-transparent border-none cursor-pointer"><X className="w-5 h-5" /></button>
          </div>

          <textarea
            rows={3}
            value={reqText}
            onChange={(e) => setReqText(e.target.value)}
            placeholder="Enter client requirement brief"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={loading || !reqText.trim()}
              onClick={() => onAnalyze(reqText, 'recommend')}
              className="crm-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" /> {loading ? 'Analyzing...' : 'Analyze & Recommend Services'}
            </button>
            <button
              type="button"
              disabled={loading || !reqText.trim()}
              onClick={() => onAnalyze(reqText, 'proposal')}
              className="crm-btn-secondary px-4 py-2 text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <FileText className="w-3.5 h-3.5" /> Generate AI Proposal Draft
            </button>
          </div>

          {narrative && (
            <div className="p-4 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] whitespace-pre-wrap leading-relaxed">
              {narrative}
            </div>
          )}

          {matches.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-xs font-bold text-[var(--text-primary)]">Ranked Catalog Matches:</div>
              {matches.map((m) => (
                <div key={m.serviceId} className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[var(--text-primary)]">{m.name}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-[var(--color-success)]">
                        {m.matchScore}% Match
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                      {m.category} • {formatINR(m.startingPrice)} ({m.pricingModel}) • {m.estimatedDuration}
                    </div>
                    <div className="text-[11px] text-[var(--color-primary)] mt-0.5">{m.reason}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCreateProposalForMatch(m)}
                    className="crm-btn-primary px-3 py-1.5 text-xs shrink-0 inline-flex items-center gap-1"
                  >
                    <FileText className="w-3 h-3" /> Use in Proposal
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </ModalPortal>
  );
}
