import React from 'react';
import { ShieldCheck, FileText, X } from 'lucide-react';
import ModalPortal, { backdropCloseProps } from './ModalPortal';

export type LegalDocType = 'privacy' | 'terms';

interface LegalDocumentModalProps {
  docType: LegalDocType | null;
  companyName?: string;
  onClose: () => void;
  onSwitchDoc: (doc: LegalDocType) => void;
}

export default function LegalDocumentModal({
  docType,
  companyName = 'SR WEBWORKS',
  onClose,
  onSwitchDoc,
}: LegalDocumentModalProps) {
  if (!docType) return null;

  const isPrivacy = docType === 'privacy';
  const brand = companyName.trim() || 'SR WEBWORKS';

  const privacySections = [
    {
      title: '1. Scope & Workspace Governance',
      body: `This Privacy Policy describes how the ${brand} Business Management System ("BMS") collects, stores, processes, and protects business and personal information across your organization's workspace—including Client Management, Leads, Contacts, Sales Pipeline, Meetings, Tasks, Projects, Finance (Expenses, Invoices, Payments), Analytics, Team Management, and AI Assistant modules.`,
    },
    {
      title: '2. Information We Collect & Process',
      items: [
        'Account & Identity Data: Full name, work email address, encrypted password credentials, profile photo, designation, department, and assigned RBAC role.',
        'CRM & Operations Records: Client profiles, lead inquiries, contact records, sales deals, scheduled meetings, project deliverables, milestones, tasks, and uploaded project attachments.',
        'Financial & Billing Data: Expense claims, vendor names, payment statuses, paid/balance amounts, invoices, payment receipts, transaction IDs, and company billing metadata.',
        'Security, API & Integration Logs: Login history, IP audit records, scoped API keys, webhook configurations, and encrypted SMTP/email or gateway integration settings configured by administrators.',
      ],
    },
    {
      title: '3. How Information Is Used',
      items: [
        'Authenticate authorized personnel, enforce role-based permissions, and maintain audit accountability across workspace operations.',
        'Orchestrate lead-to-project workflows, calendar scheduling, task tracking, invoicing, and payment/expense reconciliation.',
        'Generate internal analytics reports and permission-scoped responses in the BMS AI Assistant strictly from authorized workspace records.',
        'Deliver workspace notifications, password-reset guidance, and client communications via administrator-configured email/SMTP channels.',
      ],
    },
    {
      title: '4. Data Protection & Access Controls',
      body: `${brand} BMS enforces password hashing, token-based session verification, granular module-level Role & Permission matrices (view, create, edit, delete, export, approve), and server-side authorization checks. Sensitive integration secrets and API credentials are restricted to authorized administrative roles.`,
    },
    {
      title: '5. Data Retention, Export & User Rights',
      body: `Workspace records are retained for active business operations, financial compliance, and audit integrity. Authorized administrators can review, update, export (CSV/PDF), or remove records directly within BMS modules. Users may contact their Workspace Administrator regarding profile corrections, credential resets, or data access requests.`,
    },
  ];

  const termsSections = [
    {
      title: '1. Acceptance & Authorized Workspace Use',
      body: `By accessing, registering for, or using the ${brand} Business Management System ("BMS"), you agree to comply with these Terms & Conditions and your organization's internal IT and data-handling policies. Access is strictly limited to authorized employees, managers, administrators, and approved stakeholders.`,
    },
    {
      title: '2. Account Security & Responsibilities',
      items: [
        'Users are responsible for keeping login credentials confidential and signing out from shared or untrusted devices.',
        'Users must not share API keys, bypass role-based access controls, probe unauthorized endpoints, or use BMS access for external unauthorized solicitation.',
        'Promptly notify a Workspace Administrator if credential compromise or unauthorized account activity is suspected.',
      ],
    },
    {
      title: '3. Operational Integrity & Financial Controls',
      items: [
        'All quotes, invoices, expense approvals, partial/full payment updates, client onboarding records, and project status transitions must accurately reflect approved business transactions.',
        'Role-Based Access Controls (Admin, Manager, Staff, and custom roles) govern approval and export privileges; administrative audit logs track critical account and workflow actions.',
      ],
    },
    {
      title: '4. AI Assistant & Automated Workflows',
      body: `BMS AI Assistant insights, document summaries, and automated workflow triggers are provided as operational productivity aids. Personnel remain solely responsible for verifying figures, legal clauses, client communications, and financial approvals before finalizing external emails, invoices, or payments.`,
    },
    {
      title: '5. Integrations & Third-Party Services',
      body: `Optional integrations—including SMTP/Gmail email delivery, payment gateways, webhooks, and external calendars—require valid administrator-configured credentials and are governed by the respective third-party provider's terms and uptime.`,
    },
    {
      title: '6. Confidentiality & Intellectual Property',
      body: `All software interfaces, analytics dashboards, client records, proposals, portfolio items, source deliverables, and proprietary business workflows stored within ${brand} BMS are confidential business assets. Unauthorized external distribution or reproduction is prohibited.`,
    },
    {
      title: '7. Suspension, Termination & Policy Updates',
      body: `Workspace Administrators may modify permissions, suspend, or revoke access at any time upon role changes, policy violations, or termination of engagement. Updated versions of these Terms & Conditions take effect immediately upon publication within BMS.`,
    },
  ];

  const activeSections = isPrivacy ? privacySections : termsSections;

  return (
    <ModalPortal>
      <div
        {...backdropCloseProps(onClose)}
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6"
      >
        <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl overflow-hidden animate-slide-up">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 bg-[var(--bg-card)] border-b border-[var(--border-color)] shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center shrink-0">
                {isPrivacy ? <ShieldCheck className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-highlight)] truncate">
                  {brand} • Business Management System (BMS)
                </div>
                <h2 className="text-lg font-bold text-[var(--text-primary)] m-0 truncate">
                  {isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <div className="flex items-center p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs">
                <button
                  type="button"
                  onClick={() => onSwitchDoc('privacy')}
                  className={`px-3 py-1.5 rounded-lg font-semibold border-none cursor-pointer transition-colors ${
                    isPrivacy
                      ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]'
                      : 'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Privacy Policy
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchDoc('terms')}
                  className={`px-3 py-1.5 rounded-lg font-semibold border-none cursor-pointer transition-colors ${
                    !isPrivacy
                      ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]'
                      : 'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Terms &amp; Conditions
                </button>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close legal dialog"
                className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)] bg-transparent border-none cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
            <div className="rounded-xl px-4 py-3 bg-[var(--bg-elevated)] border border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[var(--text-secondary)]">
                Platform: <strong className="text-[var(--text-primary)]">{brand} Enterprise BMS</strong>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold">
                Effective Date: December 2, 2026
              </span>
            </div>

            {activeSections.map((section) => (
              <div
                key={section.title}
                className="rounded-xl p-4 bg-[var(--bg-main)] border border-[var(--border-color)] space-y-2"
              >
                <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">
                  {section.title}
                </h3>
                {'body' in section && section.body && (
                  <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--text-secondary)] m-0">
                    {section.body}
                  </p>
                )}
                {'items' in section && section.items && (
                  <ul className="space-y-1.5 m-0 pl-4 text-xs sm:text-[13px] leading-relaxed text-[var(--text-secondary)] list-disc">
                    {section.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 bg-[var(--bg-card)] border-t border-[var(--border-color)] shrink-0">
            <span className="text-[11px] text-[var(--text-tertiary)]">
              BMS Workspace Governance • Version 2.0 • Last updated Dec 2, 2026
            </span>
            <button
              type="button"
              onClick={onClose}
              className="crm-btn-primary px-5 py-2 text-xs sm:text-sm"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
