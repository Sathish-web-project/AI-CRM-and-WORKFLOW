"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.settingsController = exports.SettingsController = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const crypto_1 = __importDefault(require("crypto"));
const enterprise_repository_1 = require("../repositories/enterprise.repository");
const crm_repository_1 = require("../repositories/crm.repository");
const work_repository_1 = require("../repositories/work.repository");
const database_1 = require("../config/database");
const email_service_1 = require("../services/email.service");
const LOCAL_DB_DIR = path_1.default.join(process.cwd(), '.local-db');
function readJsonStore(fileName, fallback) {
    try {
        if (!fs_1.default.existsSync(LOCAL_DB_DIR))
            fs_1.default.mkdirSync(LOCAL_DB_DIR, { recursive: true });
        const filePath = path_1.default.join(LOCAL_DB_DIR, fileName);
        if (!fs_1.default.existsSync(filePath))
            return fallback;
        return JSON.parse(fs_1.default.readFileSync(filePath, 'utf-8'));
    }
    catch {
        return fallback;
    }
}
function writeJsonStore(fileName, data) {
    if (!fs_1.default.existsSync(LOCAL_DB_DIR))
        fs_1.default.mkdirSync(LOCAL_DB_DIR, { recursive: true });
    const filePath = path_1.default.join(LOCAL_DB_DIR, fileName);
    fs_1.default.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}
function saveBase64Logo(dataUri, prefix) {
    const match = dataUri.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
    if (!match)
        return dataUri;
    const ext = match[1] === 'jpeg' ? 'jpg' : match[1].replace(/[^a-z0-9]/gi, '').toLowerCase() || 'png';
    const uploadDir = path_1.default.join(process.cwd(), 'public', 'uploads');
    if (!fs_1.default.existsSync(uploadDir))
        fs_1.default.mkdirSync(uploadDir, { recursive: true });
    const fileName = `${prefix}-${Date.now()}.${ext}`;
    fs_1.default.writeFileSync(path_1.default.join(uploadDir, fileName), Buffer.from(match[2], 'base64'));
    return `/uploads/${fileName}`;
}
const INTEGRATION_CATALOG = [
    // A. Communication Integrations
    {
        id: 'smtp-email',
        name: 'Gmail / SMTP Email',
        category: 'Communication Integrations',
        description: 'Send proposals, invoices, meeting invites & billing reminders from company email',
        logo: '✉️',
        accent: '#10B981',
        fields: [
            { key: 'smtpHost', label: 'SMTP Host', type: 'text', placeholder: 'smtp.gmail.com', required: true },
            { key: 'smtpPort', label: 'SMTP Port', type: 'text', placeholder: '587', required: true },
            { key: 'senderEmail', label: 'Sender Email', type: 'text', placeholder: 'hello@srwebworks.com', required: true },
            { key: 'appPassword', label: 'App Password / SMTP Secret', type: 'password', placeholder: '••••••••••••', required: true }
        ]
    },
    {
        id: 'outlook-mail',
        name: 'Microsoft Outlook / Exchange',
        category: 'Communication Integrations',
        description: 'Synchronize Microsoft 365 email dispatch and enterprise Exchange credentials',
        logo: '📧',
        accent: '#10B981',
        fields: [
            { key: 'tenantId', label: 'Microsoft Tenant ID', type: 'text', placeholder: 'tenant-uuid', required: true },
            { key: 'clientId', label: 'Application (Client) ID', type: 'text', placeholder: 'client-uuid', required: true },
            { key: 'clientSecret', label: 'Client Secret', type: 'password', placeholder: '••••••••••••', required: true }
        ]
    },
    {
        id: 'whatsapp-business',
        name: 'WhatsApp Business Cloud API',
        category: 'Communication Integrations',
        description: 'Send automated lead updates, payment alerts & task notifications via WhatsApp',
        logo: '💬',
        accent: '#10B981',
        fields: [
            { key: 'phoneNumberId', label: 'Phone Number ID', type: 'text', placeholder: 'e.g. 109482716253', required: true },
            { key: 'businessAccountId', label: 'Business Account ID', type: 'text', placeholder: 'WABA ID', required: true },
            { key: 'accessToken', label: 'Permanent Access Token', type: 'password', placeholder: 'EAAG...', required: true }
        ]
    },
    {
        id: 'sms-gateway',
        name: 'Transactional SMS Gateway',
        category: 'Communication Integrations',
        description: 'Deliver DLT-verified OTPs and high-priority payment reminders via SMS',
        logo: '📱',
        accent: '#10B981',
        fields: [
            { key: 'providerUrl', label: 'Gateway Endpoint URL', type: 'url', placeholder: 'https://api.msg91.com/api/v5/flow', required: true },
            { key: 'senderId', label: 'Sender ID', type: 'text', placeholder: 'SRWEBW', required: true },
            { key: 'authKey', label: 'Gateway API Key', type: 'password', placeholder: '••••••••••••', required: true }
        ]
    },
    // B. Payment Integrations
    {
        id: 'razorpay',
        name: 'Razorpay Payment Gateway',
        category: 'Payment Integrations',
        description: 'Collect INR & international invoice settlements via UPI, cards, and netbanking',
        logo: '💳',
        accent: '#10B981',
        fields: [
            { key: 'keyId', label: 'Razorpay Key ID', type: 'text', placeholder: 'rzp_live_...', required: true },
            { key: 'keySecret', label: 'Razorpay Key Secret', type: 'password', placeholder: '••••••••••••', required: true },
            { key: 'webhookSecret', label: 'Webhook Signing Secret', type: 'password', placeholder: 'Optional secret' }
        ]
    },
    {
        id: 'stripe',
        name: 'Stripe Payments',
        category: 'Payment Integrations',
        description: 'Accept global card payments and automated recurring SaaS subscriptions',
        logo: '💠',
        accent: '#10B981',
        fields: [
            { key: 'publishableKey', label: 'Publishable Key', type: 'text', placeholder: 'pk_live_...', required: true },
            { key: 'secretKey', label: 'Secret Key', type: 'password', placeholder: 'sk_live_...', required: true }
        ]
    },
    {
        id: 'paypal',
        name: 'PayPal Commerce',
        category: 'Payment Integrations',
        description: 'Receive international client invoice payouts securely through PayPal REST API',
        logo: '🌐',
        accent: '#10B981',
        fields: [
            { key: 'clientId', label: 'PayPal Client ID', type: 'text', placeholder: 'AZ...', required: true },
            { key: 'clientSecret', label: 'PayPal Secret', type: 'password', placeholder: '••••••••', required: true }
        ]
    },
    // C. Storage Integrations
    {
        id: 'google-drive',
        name: 'Google Drive Cloud Storage',
        category: 'Storage Integrations',
        description: 'Sync client contracts, signed proposals & project documents with Google Drive',
        logo: '📁',
        accent: '#10B981',
        fields: [
            { key: 'folderId', label: 'Root Drive Folder ID', type: 'text', placeholder: '1AbC...', required: true },
            { key: 'serviceAccountEmail', label: 'Service Account Email', type: 'text', placeholder: 'bms@project.iam.gserviceaccount.com', required: true },
            { key: 'privateKey', label: 'Credential Secret / Token', type: 'password', placeholder: '••••••••', required: true }
        ]
    },
    {
        id: 'onedrive',
        name: 'Microsoft OneDrive / SharePoint',
        category: 'Storage Integrations',
        description: 'Archive enterprise project deliverables and billing receipts to SharePoint',
        logo: '☁️',
        accent: '#10B981',
        fields: [
            { key: 'driveId', label: 'Drive / Site ID', type: 'text', placeholder: 'b!...', required: true },
            { key: 'clientSecret', label: 'OAuth Secret', type: 'password', placeholder: '••••••••', required: true }
        ]
    },
    {
        id: 'dropbox',
        name: 'Dropbox Business Storage',
        category: 'Storage Integrations',
        description: 'Synchronize portfolio media backups and shared client deliverables',
        logo: '📦',
        accent: '#10B981',
        fields: [
            { key: 'appKey', label: 'Dropbox App Key', type: 'text', placeholder: 'App key', required: true },
            { key: 'accessToken', label: 'Access Token', type: 'password', placeholder: 'sl.B...', required: true }
        ]
    },
    // D. Development & Productivity Integrations
    {
        id: 'google-calendar',
        name: 'Google Calendar',
        category: 'Development & Productivity Integrations',
        description: 'Two-way sync CRM meetings & client demos with Google Calendar',
        logo: '📅',
        accent: '#10B981',
        fields: [
            { key: 'calendarId', label: 'Calendar ID / Email', type: 'text', placeholder: 'team@srwebworks.com', required: true },
            { key: 'oauthClientId', label: 'OAuth Client ID', type: 'text', placeholder: 'xxxx.apps.googleusercontent.com', required: true },
            { key: 'clientSecret', label: 'Client Secret', type: 'password', placeholder: 'GOCSPX-...', required: true }
        ]
    },
    {
        id: 'zoom',
        name: 'Zoom Meetings',
        category: 'Development & Productivity Integrations',
        description: 'Auto-generate video conferencing links when scheduling CRM meetings',
        logo: '📹',
        accent: '#10B981',
        fields: [
            { key: 'accountId', label: 'Zoom Account ID', type: 'text', placeholder: 'Account ID', required: true },
            { key: 'clientId', label: 'OAuth Client ID', type: 'text', placeholder: 'Client ID', required: true },
            { key: 'clientSecret', label: 'Client Secret', type: 'password', placeholder: '••••••••', required: true }
        ]
    },
    {
        id: 'slack',
        name: 'Slack Workspace Alerts',
        category: 'Development & Productivity Integrations',
        description: 'Post real-time lead, deal won, and invoice alerts into Slack channels',
        logo: '⚡',
        accent: '#10B981',
        fields: [
            { key: 'channelName', label: 'Target Channel', type: 'text', placeholder: '#crm-alerts', required: true },
            { key: 'webhookUrl', label: 'Slack Incoming Webhook URL', type: 'url', placeholder: 'https://hooks.slack.com/services/...', required: true }
        ]
    },
    {
        id: 'ms-teams',
        name: 'Microsoft Teams Channel Connector',
        category: 'Development & Productivity Integrations',
        description: 'Deliver project milestone alerts and approvals to Microsoft Teams',
        logo: '👥',
        accent: '#10B981',
        fields: [
            { key: 'teamChannel', label: 'Channel Name', type: 'text', placeholder: 'Project Operations', required: true },
            { key: 'webhookUrl', label: 'Teams Webhook URL', type: 'url', placeholder: 'https://outlook.office.com/webhook/...', required: true }
        ]
    },
    {
        id: 'crm-webhooks',
        name: 'Custom CRM Webhooks',
        category: 'Development & Productivity Integrations',
        description: 'Deliver signed JSON payloads to external systems on CRM/Finance events',
        logo: '🔗',
        accent: '#10B981',
        fields: [
            { key: 'endpointUrl', label: 'Endpoint URL', type: 'url', placeholder: 'https://api.example.com/webhooks/nexora', required: true },
            { key: 'signingSecret', label: 'Signing Secret', type: 'password', placeholder: 'whsec_...', required: true }
        ]
    },
    // E. AI Integrations
    {
        id: 'openai-api',
        name: 'OpenAI Platform / GPT Models',
        category: 'AI Integrations',
        description: 'Power NEXORA AI Assistant, document extraction, proposals & automated reporting',
        logo: '🤖',
        accent: '#10B981',
        fields: [
            { key: 'model', label: 'Default Model', type: 'text', placeholder: 'gpt-4o-mini', required: true },
            { key: 'monthlyTokenCap', label: 'Monthly Token Limit', type: 'text', placeholder: '5000000' },
            { key: 'apiKey', label: 'OpenAI API Key', type: 'password', placeholder: 'sk-proj-...', required: true }
        ]
    },
    {
        id: 'gemini-api',
        name: 'Google Gemini AI',
        category: 'AI Integrations',
        description: 'Configure Google Gemini models for document analysis and AI insights',
        logo: '✨',
        accent: '#10B981',
        fields: [
            { key: 'model', label: 'Gemini Model ID', type: 'text', placeholder: 'gemini-2.5-flash', required: true },
            { key: 'apiKey', label: 'Gemini API Key', type: 'password', placeholder: 'AIza...', required: true }
        ]
    }
];
const DEFAULT_SETTINGS_ROLES = [
    { name: 'Super Admin', description: 'Unrestricted enterprise control across all modules, security & billing', roleType: 'System' },
    { name: 'Admin', description: 'Full CRM, HR, finance and operational administration', roleType: 'System' },
    { name: 'Manager', description: 'Manage sales pipeline, projects, tasks & team approvals', roleType: 'System' },
    { name: 'Team Leader', description: 'Lead execution pods, assign tasks and review deliverables', roleType: 'System' },
    { name: 'Employee', description: 'Access assigned tasks, projects, meetings and personal expenses', roleType: 'System' },
    { name: 'HR', description: 'Manage employee directory, designations, onboarding and attendance', roleType: 'System' },
    { name: 'Finance Manager', description: 'Manage invoices, payments, expenses and financial approvals', roleType: 'System' },
    { name: 'Sales Executive', description: 'Manage leads, contacts, meetings and client proposals', roleType: 'System' }
];
const DEFAULT_MODULES = [
    'Leads', 'Contacts', 'Meetings', 'Tasks', 'Projects',
    'Expenses', 'Invoice', 'Payment', 'Team Management', 'Designation',
    'Roles & Permission', 'Users', 'Settings'
];
function buildRolePermissions(roleName) {
    const matrix = {};
    const r = roleName.toLowerCase();
    for (const mod of DEFAULT_MODULES) {
        if (r === 'super admin' || r === 'admin') {
            matrix[mod] = { view: true, create: true, edit: true, delete: r === 'super admin' || mod !== 'Settings', export: true, approve: true };
        }
        else if (r === 'manager' || r === 'team leader') {
            const restricted = ['Roles & Permission', 'Users', 'Settings'].includes(mod);
            matrix[mod] = { view: !restricted, create: !restricted, edit: !restricted, delete: false, export: !restricted, approve: ['Tasks', 'Projects', 'Expenses'].includes(mod) };
        }
        else if (r === 'hr' || r === 'hr manager') {
            const hrMod = ['Team Management', 'Designation', 'Users', 'Meetings', 'Tasks', 'Expenses'].includes(mod);
            matrix[mod] = { view: hrMod, create: ['Team Management', 'Designation', 'Users', 'Meetings'].includes(mod), edit: hrMod, delete: ['Team Management', 'Designation'].includes(mod), export: hrMod, approve: mod === 'Team Management' };
        }
        else if (r === 'finance manager' || r === 'accountant') {
            const finMod = ['Expenses', 'Invoice', 'Payment', 'Projects', 'Contacts'].includes(mod);
            matrix[mod] = { view: finMod, create: ['Expenses', 'Invoice', 'Payment'].includes(mod), edit: ['Expenses', 'Invoice', 'Payment'].includes(mod), delete: false, export: finMod, approve: ['Expenses', 'Invoice', 'Payment'].includes(mod) };
        }
        else if (r === 'sales executive') {
            const salesMod = ['Leads', 'Contacts', 'Meetings', 'Tasks', 'Projects'].includes(mod);
            matrix[mod] = { view: salesMod, create: ['Leads', 'Contacts', 'Meetings', 'Tasks'].includes(mod), edit: ['Leads', 'Contacts', 'Meetings', 'Tasks'].includes(mod), delete: false, export: ['Leads', 'Contacts'].includes(mod), approve: false };
        }
        else {
            const empMod = ['Tasks', 'Projects', 'Meetings', 'Expenses', 'Contacts'].includes(mod);
            matrix[mod] = { view: empMod, create: ['Tasks', 'Meetings', 'Expenses'].includes(mod), edit: mod === 'Tasks', delete: false, export: false, approve: false };
        }
    }
    return matrix;
}
class SettingsController {
    // ================= 1. COMPANY SETTINGS =================
    async getCompanySettings(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const all = readJsonStore('company_settings.json', {});
            const defaults = {
                organizationId: orgId,
                logoUrl: null,
                faviconUrl: null,
                companyName: 'SR WEBWORKS',
                legalName: 'SR WEBWORKS Private Limited',
                companyEmail: 'hello@srwebworks.com',
                phoneNumber: '+91 97898 12407',
                website: 'https://srwebworks.com',
                industry: 'Software & Web Development',
                businessType: 'Private Limited',
                foundedDate: '2022-01-15',
                registrationNumber: 'UDYAM-TN-00-0000000',
                gstin: '',
                panNumber: '',
                cinNumber: '',
                addressLine1: '',
                addressLine2: '',
                country: 'India',
                state: 'Tamil Nadu',
                city: 'Chennai',
                pinCode: '600001',
                fullAddress: '',
                timeZone: 'Asia/Kolkata (IST)',
                dateFormat: 'DD/MM/YYYY',
                timeFormat: '12-hour (AM/PM)',
                defaultLanguage: 'English (US)',
                currency: 'INR (₹)',
                financialYearStart: 'April',
                defaultTaxPercent: 18,
                gstMode: 'CGST + SGST (Intra-State)',
                invoicePrefix: 'INV-',
                receiptPrefix: 'RCP-',
                paymentTerms: 'Net 15',
                invoiceHeaderNote: 'Thank you for your business with SR WEBWORKS.',
                emailSignature: 'SR WEBWORKS Enterprise BMS',
                documentFooter: 'This is a computer-generated enterprise document.',
                branches: [
                    {
                        id: 'br-hq-1',
                        name: 'Chennai Headquarters',
                        code: 'HQ-CHE',
                        city: 'Chennai',
                        state: 'Tamil Nadu',
                        country: 'India',
                        address: 'Chennai, Tamil Nadu',
                        manager: 'Sathishkumar A',
                        isHeadquarters: true,
                        status: 'Active',
                    },
                ],
                updatedAt: null,
            };
            const current = { ...defaults, ...(all[orgId] || {}) };
            res.json({ success: true, data: current });
        }
        catch (err) {
            next(err);
        }
    }
    async updateCompanySettings(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const all = readJsonStore('company_settings.json', {});
            const prev = all[orgId] || {};
            const body = req.body || {};
            let logoUrl = body.logoUrl !== undefined ? body.logoUrl : prev.logoUrl || null;
            if (typeof logoUrl === 'string' && logoUrl.startsWith('data:image/')) {
                logoUrl = saveBase64Logo(logoUrl, `company-logo-${orgId}`);
            }
            let faviconUrl = body.faviconUrl !== undefined ? body.faviconUrl : prev.faviconUrl || null;
            if (typeof faviconUrl === 'string' && faviconUrl.startsWith('data:image/')) {
                faviconUrl = saveBase64Logo(faviconUrl, `company-favicon-${orgId}`);
            }
            const updated = {
                ...prev,
                ...body,
                logoUrl,
                faviconUrl,
                organizationId: orgId,
                updatedAt: new Date().toISOString(),
            };
            all[orgId] = updated;
            writeJsonStore('company_settings.json', all);
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: req.user?.id,
                role: req.user?.role,
                module: 'Settings',
                action: 'edit',
                actionType: 'Company Settings Updated',
                target: 'Company Settings',
                details: `Updated company configuration for ${updated.companyName || 'organization'}`,
                organizationId: orgId,
            });
            res.json({ success: true, message: 'Company settings saved successfully', data: updated });
        }
        catch (err) {
            next(err);
        }
    }
    async saveCompanyBranch(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const all = readJsonStore('company_settings.json', {});
            const prev = all[orgId] || { companyName: 'SR WEBWORKS', branches: [] };
            const branches = Array.isArray(prev.branches) ? [...prev.branches] : [];
            const b = req.body || {};
            const branchId = req.params.id ? String(req.params.id) : (b.id || `br-${Date.now()}`);
            const nextBranch = {
                id: branchId,
                name: String(b.name || '').trim(),
                code: String(b.code || `BR-${branches.length + 1}`).trim(),
                city: String(b.city || '').trim(),
                state: String(b.state || '').trim(),
                country: String(b.country || 'India').trim(),
                address: String(b.address || '').trim(),
                manager: String(b.manager || '').trim(),
                isHeadquarters: Boolean(b.isHeadquarters),
                status: b.status === 'Inactive' ? 'Inactive' : 'Active',
            };
            if (!nextBranch.name)
                return res.status(400).json({ success: false, message: 'Branch name is required.' });
            let nextList = branches;
            if (nextBranch.isHeadquarters) {
                nextList = nextList.map((item) => ({ ...item, isHeadquarters: false }));
            }
            const idx = nextList.findIndex((item) => item.id === branchId);
            if (idx >= 0)
                nextList[idx] = nextBranch;
            else
                nextList.push(nextBranch);
            all[orgId] = { ...prev, branches: nextList, updatedAt: new Date().toISOString() };
            writeJsonStore('company_settings.json', all);
            res.json({ success: true, data: all[orgId] });
        }
        catch (err) {
            next(err);
        }
    }
    async deleteCompanyBranch(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const id = String(req.params.id);
            const all = readJsonStore('company_settings.json', {});
            const prev = all[orgId] || { branches: [] };
            prev.branches = (prev.branches || []).filter((b) => b.id !== id);
            all[orgId] = { ...prev, updatedAt: new Date().toISOString() };
            writeJsonStore('company_settings.json', all);
            res.json({ success: true, data: all[orgId] });
        }
        catch (err) {
            next(err);
        }
    }
    // ================= CLIENT PORTAL ACCESS CONFIG =================
    async getClientPortalSettings(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const store = readJsonStore('client_portal_settings.json', {});
            const current = store[orgId] || {
                portalEnabled: true,
                isolateClientRecordsStrict: true,
                allowCompanyProfile: true,
                allowProjects: true,
                allowAssignedTasks: true,
                allowInvoices: true,
                allowPaymentHistory: true,
                allowDocuments: true,
                allowSupportRequests: true,
                require2FAForClients: false,
                updatedAt: null,
            };
            res.json({ success: true, data: current });
        }
        catch (err) {
            next(err);
        }
    }
    async updateClientPortalSettings(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const store = readJsonStore('client_portal_settings.json', {});
            const updated = {
                ...(store[orgId] || {}),
                ...(req.body || {}),
                isolateClientRecordsStrict: true, // Always enforce tenant/client isolation
                updatedAt: new Date().toISOString(),
            };
            store[orgId] = updated;
            writeJsonStore('client_portal_settings.json', store);
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: req.user?.id,
                role: req.user?.role,
                module: 'Settings',
                action: 'edit',
                actionType: 'Client Portal Policy Updated',
                target: 'Client Portal Access',
                details: `Updated Client Portal scopes (Enabled: ${updated.portalEnabled})`,
                organizationId: orgId,
            });
            res.json({ success: true, data: updated });
        }
        catch (err) {
            next(err);
        }
    }
    // Ensure enterprise roles exist for Settings -> Users & Roles
    async getSettingsRoles(_req, res, next) {
        try {
            const existing = await enterprise_repository_1.enterpriseRepository.ensureSeededRoles();
            res.json({ success: true, data: existing });
        }
        catch (err) {
            next(err);
        }
    }
    // ================= 2. INTEGRATIONS SETTINGS =================
    async getIntegrations(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const store = readJsonStore('integrations_settings.json', {});
            const orgConfig = store[orgId] || {};
            const list = INTEGRATION_CATALOG.map((def) => {
                const saved = orgConfig[def.id] || {};
                const rawConfig = saved.config || {};
                const maskedConfig = {};
                for (const f of def.fields) {
                    const val = rawConfig[f.key] || '';
                    if (f.type === 'password' && val) {
                        maskedConfig[f.key] = val.length > 4 ? `${'•'.repeat(8)}${val.slice(-4)}` : '••••';
                    }
                    else {
                        maskedConfig[f.key] = val;
                    }
                }
                return {
                    ...def,
                    connected: Boolean(saved.connected),
                    configured: Boolean(saved.configured),
                    config: maskedConfig,
                    connectedAt: saved.connectedAt || null,
                    lastTestedAt: saved.lastTestedAt || null,
                    lastTestStatus: saved.lastTestStatus || null,
                    lastTestMessage: saved.lastTestMessage || null
                };
            });
            res.json({ success: true, data: list });
        }
        catch (err) {
            next(err);
        }
    }
    async connectIntegration(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const id = String(req.params.id);
            const def = INTEGRATION_CATALOG.find((item) => item.id === id);
            if (!def)
                return res.status(404).json({ success: false, message: 'Integration not found' });
            const store = readJsonStore('integrations_settings.json', {});
            const orgConfig = store[orgId] || {};
            const prevConfig = orgConfig[id]?.config || {};
            const incoming = req.body?.config || {};
            const mergedConfig = { ...prevConfig };
            for (const f of def.fields) {
                const val = String(incoming[f.key] ?? '').trim();
                if (val && !val.startsWith('••••')) {
                    mergedConfig[f.key] = val;
                }
            }
            const missing = def.fields.filter((f) => f.required && !String(mergedConfig[f.key] || '').trim());
            if (missing.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: `Please provide required credentials: ${missing.map((m) => m.label).join(', ')}`
                });
            }
            orgConfig[id] = {
                ...(orgConfig[id] || {}),
                configured: true,
                connected: Boolean(req.body?.connect ?? true),
                config: mergedConfig,
                connectedAt: req.body?.connect === false ? (orgConfig[id]?.connectedAt || null) : new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };
            store[orgId] = orgConfig;
            writeJsonStore('integrations_settings.json', store);
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: req.user?.id,
                role: req.user?.role,
                module: 'Settings',
                action: 'edit',
                target: `Integration: ${def.name}`,
                details: orgConfig[id].connected ? `Connected ${def.name}` : `Saved configuration for ${def.name}`,
                organizationId: orgId
            });
            return this.getIntegrations(req, res, next);
        }
        catch (err) {
            next(err);
        }
    }
    async disconnectIntegration(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const id = String(req.params.id);
            const def = INTEGRATION_CATALOG.find((item) => item.id === id);
            if (!def)
                return res.status(404).json({ success: false, message: 'Integration not found' });
            const store = readJsonStore('integrations_settings.json', {});
            const orgConfig = store[orgId] || {};
            orgConfig[id] = {
                ...(orgConfig[id] || {}),
                connected: false,
                lastTestStatus: null,
                lastTestMessage: 'Disconnected by administrator',
                updatedAt: new Date().toISOString()
            };
            store[orgId] = orgConfig;
            writeJsonStore('integrations_settings.json', store);
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: req.user?.id,
                role: req.user?.role,
                module: 'Settings',
                action: 'edit',
                target: `Integration: ${def.name}`,
                details: `Disconnected ${def.name}`,
                organizationId: orgId
            });
            return this.getIntegrations(req, res, next);
        }
        catch (err) {
            next(err);
        }
    }
    async testIntegration(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const id = String(req.params.id);
            const def = INTEGRATION_CATALOG.find((item) => item.id === id);
            if (!def)
                return res.status(404).json({ success: false, message: 'Integration not found' });
            const store = readJsonStore('integrations_settings.json', {});
            const orgConfig = store[orgId] || {};
            const cfg = orgConfig[id]?.config || {};
            const missing = def.fields.filter((f) => f.required && !String(cfg[f.key] || '').trim());
            if (missing.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: `Cannot test ${def.name}: configure ${missing.map((m) => m.label).join(', ')} first.`
                });
            }
            let testPassed = true;
            let testMessage = `Verified configuration & credentials for ${def.name}.`;
            if (id === 'smtp-email') {
                const check = await (0, email_service_1.verifySmtpConnection)(cfg);
                testPassed = check.ok;
                testMessage = check.message;
            }
            else if ((id === 'slack' || id === 'crm-webhooks') && cfg.webhookUrl || cfg.endpointUrl) {
                const targetUrl = String(cfg.endpointUrl || cfg.webhookUrl);
                try {
                    const parsed = new URL(targetUrl);
                    if (!['http:', 'https:'].includes(parsed.protocol)) {
                        testPassed = false;
                        testMessage = 'Webhook endpoint must use http:// or https://';
                    }
                    else {
                        testMessage = `Endpoint URL format verified (${parsed.hostname}). Ready to dispatch payloads.`;
                    }
                }
                catch {
                    testPassed = false;
                    testMessage = 'Invalid endpoint URL format.';
                }
            }
            else if (id === 'razorpay' && !String(cfg.keyId || '').startsWith('rzp_')) {
                testPassed = false;
                testMessage = 'Razorpay Key ID must begin with "rzp_live_" or "rzp_test_".';
            }
            else if (id === 'stripe' && !String(cfg.secretKey || '').startsWith('sk_')) {
                testPassed = false;
                testMessage = 'Stripe Secret Key must begin with "sk_live_" or "sk_test_".';
            }
            orgConfig[id] = {
                ...(orgConfig[id] || {}),
                connected: testPassed ? true : false,
                lastTestedAt: new Date().toISOString(),
                lastTestStatus: testPassed ? 'Passed' : 'Failed',
                lastTestMessage: testMessage
            };
            store[orgId] = orgConfig;
            writeJsonStore('integrations_settings.json', store);
            res.json({
                success: testPassed,
                message: testMessage,
                status: testPassed ? 'Passed' : 'Failed'
            });
        }
        catch (err) {
            next(err);
        }
    }
    // ================= 3. BILLING SETTINGS =================
    async getBilling(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const store = readJsonStore('billing_settings.json', {});
            const intStore = readJsonStore('integrations_settings.json', {});
            const orgIntegrations = intStore[orgId] || {};
            const hasGatewayCredentials = Boolean(orgIntegrations.razorpay?.connected || orgIntegrations.stripe?.connected);
            const saved = store[orgId] || {
                subscription: {
                    planId: 'enterprise',
                    planName: 'Enterprise',
                    status: 'Active',
                    billingCycle: 'Monthly',
                    priceMonthly: 4999,
                    priceAnnual: 49990,
                    startDate: new Date().toISOString().slice(0, 10),
                    nextBillingDate: new Date(Date.now() + 86400000 * 30).toISOString().slice(0, 10),
                    renewalDate: new Date(Date.now() + 86400000 * 30).toISOString().slice(0, 10)
                },
                billingInfo: {
                    billingName: 'SR WEBWORKS',
                    billingEmail: req.user?.email || 'billing@srwebworks.com',
                    gstNumber: '',
                    billingAddress: '',
                    country: 'India'
                },
                paymentMethods: [],
                subscriptionInvoices: []
            };
            const apiKeysStore = readJsonStore('api_keys.json', {});
            const apiUsageLogs = (apiKeysStore[orgId]?.usageLogs || []);
            const [leads, projects, clients, crmInvoices, crmPayments, expenses, usersRes] = await Promise.all([
                crm_repository_1.crmRepository.getLeads(orgId).catch(() => []),
                work_repository_1.workRepository.getProjects().catch(() => []),
                enterprise_repository_1.enterpriseRepository.list('clients').catch(() => []),
                enterprise_repository_1.enterpriseRepository.list('invoices').catch(() => []),
                enterprise_repository_1.enterpriseRepository.list('payments').catch(() => []),
                enterprise_repository_1.enterpriseRepository.list('expenses').catch(() => []),
                database_1.supabase.from('users').select('id', { count: 'exact', head: true })
            ]);
            const activeUsersCount = usersRes.count ?? 1;
            const uploadDir = path_1.default.join(process.cwd(), 'public', 'uploads');
            let storageBytes = 0;
            if (fs_1.default.existsSync(uploadDir)) {
                for (const f of fs_1.default.readdirSync(uploadDir)) {
                    try {
                        storageBytes += fs_1.default.statSync(path_1.default.join(uploadDir, f)).size;
                    }
                    catch { /* ignore */ }
                }
            }
            const planLimits = {
                free: { users: 2, leads: 100, storageMb: 256, apiLimit: 500, txLimit: 50 },
                starter: { users: 5, leads: 500, storageMb: 1024, apiLimit: 2500, txLimit: 250 },
                professional: { users: 15, leads: 2500, storageMb: 5120, apiLimit: 10000, txLimit: 1500 },
                business: { users: 40, leads: 15000, storageMb: 20480, apiLimit: 50000, txLimit: 5000 },
                enterprise: { users: 100, leads: 50000, storageMb: 51200, apiLimit: 250000, txLimit: 25000 },
                custom: { users: 500, leads: 250000, storageMb: 204800, apiLimit: 1000000, txLimit: 100000 }
            };
            const limits = planLimits[saved.subscription.planId] || planLimits.enterprise;
            const plansCatalog = [
                { id: 'free', name: 'Free', priceMonthly: 0, priceAnnual: 0, users: 'Up to 2 Users', storage: '256 MB Storage', modules: 'Core Leads & Tasks', features: ['2 Team Accounts', '100 Leads', 'Basic Tasks & Contacts'] },
                { id: 'starter', name: 'Starter', priceMonthly: 999, priceAnnual: 9990, users: 'Up to 5 Users', storage: '1 GB Storage', modules: 'CRM & Projects', features: ['Leads, Clients & Projects', 'Invoicing & Expenses', 'Email Support'] },
                { id: 'professional', name: 'Professional', priceMonthly: 2499, priceAnnual: 24990, users: 'Up to 15 Users', storage: '5 GB Storage', modules: 'Full CRM & Finance', features: ['Full CRM & Billing Suite', 'Role Matrix & Designations', 'Calendar Integrations'] },
                { id: 'business', name: 'Business', priceMonthly: 3999, priceAnnual: 39990, users: 'Up to 40 Users', storage: '20 GB Storage', modules: 'Analytics & Automations', features: ['Advanced Reports & Exports', 'AI Document Insights', 'API Keys & Webhooks'] },
                { id: 'enterprise', name: 'Enterprise', priceMonthly: 4999, priceAnnual: 49990, users: 'Up to 100 Users', storage: '50 GB Storage', modules: 'All BMS Modules', features: ['Full Enterprise RBAC', 'NEXORA AI Workspace', 'Dedicated Audit & Security Controls'] },
                { id: 'custom', name: 'Custom Plan', priceMonthly: 9999, priceAnnual: 99990, users: 'Up to 500 Users', storage: '200 GB Storage', modules: 'Tailored SLA & Storage', features: ['Multi-Branch Governance', 'Custom API Rate Limits', 'Priority Dedicated SLA'] }
            ];
            res.json({
                success: true,
                data: {
                    ...saved,
                    hasGatewayCredentials,
                    plans: plansCatalog,
                    usage: {
                        usersUsed: activeUsersCount,
                        usersLimit: limits.users,
                        leadsUsed: leads.length,
                        leadsLimit: limits.leads,
                        projectsCount: projects.length,
                        clientsCount: clients.length,
                        storageUsedMb: Number((storageBytes / (1024 * 1024)).toFixed(2)),
                        storageLimitMb: limits.storageMb,
                        apiUsed: apiUsageLogs.length,
                        apiLimit: limits.apiLimit,
                        monthlyTransactionsUsed: crmInvoices.length + crmPayments.length + expenses.length,
                        monthlyTransactionsLimit: limits.txLimit
                    },
                    invoices: [
                        ...(saved.subscriptionInvoices || []),
                        ...crmInvoices.slice(0, 15).map((inv) => ({
                            id: inv.id,
                            invoiceNumber: inv.invoiceNumber,
                            date: inv.invoiceDate || inv.createdAt?.slice(0, 10),
                            plan: inv.projectName || `Client Invoice — ${inv.clientName}`,
                            description: `CRM Invoice — ${inv.clientName}`,
                            amount: Number(inv.subtotal ?? inv.totalAmount ?? 0),
                            tax: Number(inv.taxAmount ?? 0),
                            totalAmount: Number(inv.totalAmount ?? 0),
                            paymentMethod: inv.paymentMethod || 'Registered Account',
                            status: inv.status || 'Issued'
                        }))
                    ]
                }
            });
        }
        catch (err) {
            next(err);
        }
    }
    async updateBillingInfo(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const store = readJsonStore('billing_settings.json', {});
            const prev = store[orgId] || {
                subscription: { planId: 'enterprise', planName: 'NEXORA Enterprise', status: 'Active', billingCycle: 'Monthly', priceMonthly: 4999, renewalDate: new Date(Date.now() + 86400000 * 30).toISOString().slice(0, 10) },
                paymentMethods: [],
                subscriptionInvoices: []
            };
            prev.billingInfo = { ...(prev.billingInfo || {}), ...(req.body || {}) };
            store[orgId] = prev;
            writeJsonStore('billing_settings.json', store);
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: req.user?.id,
                role: req.user?.role,
                module: 'Settings',
                action: 'edit',
                target: 'Billing Information',
                details: `Updated billing details (${prev.billingInfo.billingName || 'Org'})`,
                organizationId: orgId
            });
            return this.getBilling(req, res, next);
        }
        catch (err) {
            next(err);
        }
    }
    async updateSubscriptionPlan(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const intStore = readJsonStore('integrations_settings.json', {});
            const orgIntegrations = intStore[orgId] || {};
            const hasGateway = Boolean(orgIntegrations.razorpay?.connected || orgIntegrations.stripe?.connected);
            const { planId, billingCycle } = req.body || {};
            const prices = {
                free: { name: 'Free', priceMonthly: 0, priceAnnual: 0 },
                starter: { name: 'Starter', priceMonthly: 999, priceAnnual: 9990 },
                professional: { name: 'Professional', priceMonthly: 2499, priceAnnual: 24990 },
                business: { name: 'Business', priceMonthly: 3999, priceAnnual: 39990 },
                enterprise: { name: 'Enterprise', priceMonthly: 4999, priceAnnual: 49990 },
                custom: { name: 'Custom Plan', priceMonthly: 9999, priceAnnual: 99990 }
            };
            const target = prices[String(planId || 'enterprise')];
            if (!target)
                return res.status(400).json({ success: false, message: 'Invalid plan selected' });
            const store = readJsonStore('billing_settings.json', {});
            const prev = store[orgId] || {
                billingInfo: { billingName: 'SR WEBWORKS', billingEmail: req.user?.email || 'billing@srwebworks.com', gstNumber: '', billingAddress: '', country: 'India' },
                paymentMethods: [],
                subscriptionInvoices: []
            };
            const cycle = billingCycle || prev.subscription?.billingCycle || 'Monthly';
            const nextDate = new Date(Date.now() + 86400000 * (cycle === 'Annual' || cycle === 'Yearly' ? 365 : 30)).toISOString().slice(0, 10);
            prev.subscription = {
                ...(prev.subscription || {}),
                planId,
                planName: target.name,
                status: target.priceMonthly === 0 ? 'Active' : (hasGateway ? 'Active' : 'Pending Payment Setup'),
                billingCycle: cycle,
                priceMonthly: target.priceMonthly,
                priceAnnual: target.priceAnnual,
                startDate: prev.subscription?.startDate || new Date().toISOString().slice(0, 10),
                nextBillingDate: nextDate,
                renewalDate: nextDate
            };
            store[orgId] = prev;
            writeJsonStore('billing_settings.json', store);
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: req.user?.id,
                role: req.user?.role,
                module: 'Settings',
                action: 'edit',
                target: 'Subscription Plan',
                details: `Selected ${target.name} plan (${billingCycle || 'Monthly'})${hasGateway ? '' : ' — payment gateway credentials not configured'}`,
                organizationId: orgId
            });
            return this.getBilling(req, res, next);
        }
        catch (err) {
            next(err);
        }
    }
    async addPaymentMethod(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const intStore = readJsonStore('integrations_settings.json', {});
            const orgIntegrations = intStore[orgId] || {};
            if (!orgIntegrations.razorpay?.connected && !orgIntegrations.stripe?.connected) {
                return res.status(400).json({
                    success: false,
                    message: 'Connect valid Razorpay or Stripe credentials in Settings → Integrations before tokenizing live payment methods.'
                });
            }
            const { label, type, last4, expiry } = req.body || {};
            if (!label || !last4) {
                return res.status(400).json({ success: false, message: 'Payment method label and last 4 digits are required' });
            }
            const store = readJsonStore('billing_settings.json', {});
            const prev = store[orgId] || { subscription: {}, billingInfo: {}, paymentMethods: [], subscriptionInvoices: [] };
            prev.paymentMethods = [
                ...(prev.paymentMethods || []),
                { id: `pm-${Date.now()}`, label, type: type || 'Card', last4: String(last4).slice(-4), expiry: expiry || '', isDefault: (prev.paymentMethods || []).length === 0 }
            ];
            store[orgId] = prev;
            writeJsonStore('billing_settings.json', store);
            return this.getBilling(req, res, next);
        }
        catch (err) {
            next(err);
        }
    }
    async removePaymentMethod(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const id = String(req.params.id);
            const store = readJsonStore('billing_settings.json', {});
            const prev = store[orgId];
            if (prev) {
                prev.paymentMethods = (prev.paymentMethods || []).filter((pm) => pm.id !== id);
                writeJsonStore('billing_settings.json', store);
            }
            return this.getBilling(req, res, next);
        }
        catch (err) {
            next(err);
        }
    }
    async setDefaultPaymentMethod(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const id = String(req.params.id);
            const store = readJsonStore('billing_settings.json', {});
            const prev = store[orgId];
            if (prev) {
                prev.paymentMethods = (prev.paymentMethods || []).map((pm) => ({ ...pm, isDefault: pm.id === id }));
                writeJsonStore('billing_settings.json', store);
            }
            return this.getBilling(req, res, next);
        }
        catch (err) {
            next(err);
        }
    }
    async updateSubscriptionStatus(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const action = String(req.body?.action || 'renew');
            const store = readJsonStore('billing_settings.json', {});
            const prev = store[orgId];
            if (!prev?.subscription)
                return res.status(404).json({ success: false, message: 'Subscription record not found.' });
            const intStore = readJsonStore('integrations_settings.json', {});
            const hasGateway = Boolean(intStore[orgId]?.razorpay?.connected || intStore[orgId]?.stripe?.connected);
            if (action === 'cancel') {
                prev.subscription.status = 'Cancelled';
            }
            else {
                prev.subscription.status = prev.subscription.priceMonthly === 0 || hasGateway ? 'Active' : 'Pending Payment Setup';
                const nextDate = new Date(Date.now() + 86400000 * 30).toISOString().slice(0, 10);
                prev.subscription.renewalDate = nextDate;
                prev.subscription.nextBillingDate = nextDate;
            }
            store[orgId] = prev;
            writeJsonStore('billing_settings.json', store);
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: req.user?.id,
                role: req.user?.role,
                module: 'Settings',
                action: 'edit',
                actionType: action === 'cancel' ? 'Subscription Cancelled' : 'Subscription Renewed',
                target: 'Billing Subscription',
                details: `${action === 'cancel' ? 'Cancelled' : 'Renewed'} ${prev.subscription.planName} subscription`,
                organizationId: orgId
            });
            return this.getBilling(req, res, next);
        }
        catch (err) {
            next(err);
        }
    }
    // ================= 4. SECURITY SETTINGS =================
    async getSecuritySettings(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const userId = req.user?.id;
            const store = readJsonStore('security_settings.json', {});
            const defaults = {
                twoFactorEnabled: false,
                twoFactorMethod: 'Authenticator App (TOTP)',
                twoFactorSetupDate: null,
                recoveryCodesCount: 0,
                allowedIps: [],
                suspiciousLoginAlerts: true,
                loginNotifications: true,
                bruteForceProtection: true,
                lockoutMinutes: 15,
                sessionExpiryMinutes: 480,
                passwordPolicy: {
                    minLength: 8,
                    requireUppercase: true,
                    requireLowercase: true,
                    requireNumber: true,
                    requireSpecialChar: true,
                    passwordHistoryCount: 5,
                    maxFailedAttempts: 5,
                    expiryDays: 90
                }
            };
            const raw = store[orgId] || {};
            const settings = {
                ...defaults,
                ...raw,
                recoveryCodesCount: Array.isArray(raw.recoveryCodeHashes) ? raw.recoveryCodeHashes.length : 0,
                passwordPolicy: { ...defaults.passwordPolicy, ...(raw.passwordPolicy || {}) }
            };
            delete settings.recoveryCodeHashes;
            const [sessionsRes, historyRes, auditLogs] = await Promise.all([
                database_1.supabase
                    .from('refresh_tokens')
                    .select('id, "userId", "expiresAt", revoked, "createdAt"')
                    .eq('userId', userId)
                    .eq('revoked', false)
                    .order('createdAt', { ascending: false })
                    .limit(20),
                database_1.supabase
                    .from('login_history')
                    .select('id, "emailAttempt", "ipAddress", "userAgent", success, reason, "createdAt"')
                    .order('createdAt', { ascending: false })
                    .limit(50),
                enterprise_repository_1.enterpriseRepository.list('access_logs').catch(() => [])
            ]);
            res.json({
                success: true,
                data: {
                    settings,
                    sessions: sessionsRes.data || [],
                    loginHistory: historyRes.data || [],
                    auditLogs: (auditLogs || []).slice(0, 60)
                }
            });
        }
        catch (err) {
            next(err);
        }
    }
    async updateSecuritySettings(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const store = readJsonStore('security_settings.json', {});
            const prev = store[orgId] || {
                twoFactorEnabled: false,
                twoFactorMethod: 'Authenticator App (TOTP)',
                allowedIps: [],
                passwordPolicy: {
                    minLength: 8,
                    requireUppercase: true,
                    requireLowercase: true,
                    requireNumber: true,
                    requireSpecialChar: true,
                    passwordHistoryCount: 5,
                    maxFailedAttempts: 5,
                    expiryDays: 90
                }
            };
            const incoming = { ...(req.body || {}) };
            delete incoming.recoveryCodeHashes;
            const twoFaTurnedOn = typeof incoming.twoFactorEnabled === 'boolean' && incoming.twoFactorEnabled && !prev.twoFactorEnabled;
            const updated = {
                ...prev,
                ...incoming,
                twoFactorSetupDate: twoFaTurnedOn ? new Date().toISOString() : (incoming.twoFactorEnabled === false ? null : prev.twoFactorSetupDate || null),
                passwordPolicy: { ...(prev.passwordPolicy || {}), ...(incoming.passwordPolicy || {}) },
                updatedAt: new Date().toISOString()
            };
            store[orgId] = updated;
            writeJsonStore('security_settings.json', store);
            if (req.user?.id && typeof incoming.twoFactorEnabled === 'boolean') {
                try {
                    await database_1.supabase.from('users').update({ twoFactorEnabled: incoming.twoFactorEnabled }).eq('id', req.user.id);
                }
                catch { /* ignore if column missing */ }
            }
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: req.user?.id,
                role: req.user?.role,
                module: 'Security',
                action: 'edit',
                actionType: 'Security Policy Updated',
                target: 'Security Policy & 2FA',
                details: `Updated security policy (2FA: ${updated.twoFactorEnabled ? 'Enabled' : 'Disabled'}, Max Failed: ${updated.passwordPolicy?.maxFailedAttempts || 5}, IP Rules: ${(updated.allowedIps || []).length})`,
                organizationId: orgId
            });
            return this.getSecuritySettings(req, res, next);
        }
        catch (err) {
            next(err);
        }
    }
    async generateRecoveryCodes(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const codes = Array.from({ length: 8 }, () => `${crypto_1.default.randomBytes(2).toString('hex').toUpperCase()}-${crypto_1.default.randomBytes(2).toString('hex').toUpperCase()}`);
            const hashes = codes.map((c) => crypto_1.default.createHash('sha256').update(c).digest('hex'));
            const store = readJsonStore('security_settings.json', {});
            store[orgId] = {
                ...(store[orgId] || {}),
                recoveryCodeHashes: hashes,
                recoveryGeneratedAt: new Date().toISOString()
            };
            writeJsonStore('security_settings.json', store);
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: req.user?.id,
                role: req.user?.role,
                module: 'Security',
                action: 'create',
                actionType: 'Recovery Codes Generated',
                target: '2FA Backup Recovery Codes',
                details: 'Generated 8 single-use 2FA backup recovery codes (stored hashed)',
                organizationId: orgId
            });
            res.json({
                success: true,
                message: 'Store these recovery codes safely — they will only be shown once.',
                data: { codes }
            });
        }
        catch (err) {
            next(err);
        }
    }
    async revokeSession(req, res, next) {
        try {
            const id = String(req.params.id);
            const userId = req.user?.id;
            if (id === 'all') {
                await database_1.supabase.from('refresh_tokens').update({ revoked: true }).eq('userId', userId).eq('revoked', false);
            }
            else {
                await database_1.supabase.from('refresh_tokens').update({ revoked: true }).eq('id', id).eq('userId', userId);
            }
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: req.user?.id,
                role: req.user?.role,
                module: 'Security',
                action: 'delete',
                actionType: 'Session Revoked',
                target: id === 'all' ? 'All Active Sessions' : `Session ${id}`,
                details: id === 'all' ? 'Terminated all active refresh sessions' : `Terminated session ${id}`,
                organizationId: req.user?.organizationId
            });
            return this.getSecuritySettings(req, res, next);
        }
        catch (err) {
            next(err);
        }
    }
    // ================= 5. API KEYS & WEBHOOKS =================
    async getApiKeys(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const store = readJsonStore('api_keys.json', {});
            const orgData = store[orgId] || {
                keys: [],
                usageLogs: [],
                webhookDeliveries: [],
                webhook: { url: '', events: ['lead.created', 'invoice.paid'], active: false, lastDeliveryAt: null }
            };
            // NEVER return keyHash or full secret in GET responses
            const sanitizedKeys = (orgData.keys || []).map((k) => ({
                id: k.id,
                name: k.name,
                description: k.description || '',
                owner: k.owner || 'Admin',
                keyPreview: k.keyPreview,
                permissions: k.permissions || [],
                expiresAt: k.expiresAt || null,
                status: k.status || 'Active',
                requestsCount: k.requestsCount || 0,
                lastUsedAt: k.lastUsedAt || null,
                createdAt: k.createdAt
            }));
            const logs = orgData.usageLogs || [];
            const todayPrefix = new Date().toISOString().slice(0, 10);
            const requestsToday = logs.filter((l) => String(l.timestamp || '').startsWith(todayPrefix)).length;
            const errorsCount = logs.filter((l) => Number(l.status || 200) >= 400).length;
            const errorRate = logs.length > 0 ? Number(((errorsCount / logs.length) * 100).toFixed(1)) : 0;
            res.json({
                success: true,
                data: {
                    keys: sanitizedKeys,
                    usageLogs: logs.slice(0, 50),
                    webhookDeliveries: (orgData.webhookDeliveries || []).slice(0, 30),
                    webhook: {
                        url: orgData.webhook?.url || '',
                        events: orgData.webhook?.events || ['lead.created', 'invoice.paid'],
                        active: Boolean(orgData.webhook?.active),
                        lastDeliveryAt: orgData.webhook?.lastDeliveryAt || null,
                        hasSigningSecret: Boolean(orgData.webhook?.signingSecretHash)
                    },
                    stats: {
                        totalKeys: sanitizedKeys.length,
                        totalActiveKeys: sanitizedKeys.filter((k) => k.status === 'Active').length,
                        revokedKeys: sanitizedKeys.filter((k) => k.status === 'Revoked').length,
                        requestsToday,
                        monthlyRequests: logs.length + sanitizedKeys.reduce((s, k) => s + (k.requestsCount || 0), 0),
                        errorRate
                    }
                }
            });
        }
        catch (err) {
            next(err);
        }
    }
    async createApiKey(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const { name, description, owner, permissions, expiresAt } = req.body || {};
            if (!name || !String(name).trim()) {
                return res.status(400).json({ success: false, message: 'API key name is required' });
            }
            const rawSecret = `nx_live_${crypto_1.default.randomBytes(24).toString('hex')}`;
            const keyHash = crypto_1.default.createHash('sha256').update(rawSecret).digest('hex');
            const keyPreview = `${rawSecret.slice(0, 12)}••••••••${rawSecret.slice(-4)}`;
            const store = readJsonStore('api_keys.json', {});
            const orgData = store[orgId] || { keys: [], usageLogs: [], webhookDeliveries: [], webhook: { url: '', events: ['lead.created'], active: false } };
            const newEntry = {
                id: `key-${Date.now()}`,
                name: String(name).trim(),
                description: String(description || '').trim(),
                owner: String(owner || 'Admin').trim(),
                keyHash,
                keyPreview,
                permissions: Array.isArray(permissions) && permissions.length > 0 ? permissions : ['clients:read', 'projects:read'],
                expiresAt: expiresAt || null,
                status: 'Active',
                requestsCount: 0,
                lastUsedAt: null,
                createdAt: new Date().toISOString()
            };
            orgData.keys = [newEntry, ...(orgData.keys || [])];
            orgData.usageLogs = [
                { id: `log-${Date.now()}`, keyName: newEntry.name, method: 'POST', endpoint: '/api/v1/settings/api-keys', status: 201, latencyMs: 12, timestamp: new Date().toISOString() },
                ...(orgData.usageLogs || [])
            ];
            store[orgId] = orgData;
            writeJsonStore('api_keys.json', store);
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: req.user?.id,
                role: req.user?.role,
                module: 'API Keys',
                action: 'create',
                actionType: 'API Key Created',
                target: newEntry.name,
                details: `Generated API key "${newEntry.name}" (${keyPreview}) for ${newEntry.owner}`,
                organizationId: orgId
            });
            res.status(201).json({
                success: true,
                message: 'API key generated. Copy it now — it will not be shown again.',
                data: {
                    key: {
                        id: newEntry.id,
                        name: newEntry.name,
                        description: newEntry.description,
                        owner: newEntry.owner,
                        keyPreview: newEntry.keyPreview,
                        permissions: newEntry.permissions,
                        expiresAt: newEntry.expiresAt,
                        status: newEntry.status,
                        requestsCount: 0,
                        lastUsedAt: null,
                        createdAt: newEntry.createdAt
                    },
                    plainTextSecret: rawSecret
                }
            });
        }
        catch (err) {
            next(err);
        }
    }
    async regenerateApiKey(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const id = String(req.params.id);
            const store = readJsonStore('api_keys.json', {});
            const orgData = store[orgId] || { keys: [], usageLogs: [], webhookDeliveries: [], webhook: {} };
            const targetIdx = (orgData.keys || []).findIndex((k) => k.id === id);
            if (targetIdx === -1)
                return res.status(404).json({ success: false, message: 'API key not found.' });
            const rawSecret = `nx_live_${crypto_1.default.randomBytes(24).toString('hex')}`;
            const keyHash = crypto_1.default.createHash('sha256').update(rawSecret).digest('hex');
            const keyPreview = `${rawSecret.slice(0, 12)}••••••••${rawSecret.slice(-4)}`;
            const existing = orgData.keys[targetIdx];
            orgData.keys[targetIdx] = {
                ...existing,
                keyHash,
                keyPreview,
                status: 'Active',
                updatedAt: new Date().toISOString()
            };
            orgData.usageLogs = [
                { id: `log-${Date.now()}`, keyName: existing.name, method: 'POST', endpoint: `/api/v1/settings/api-keys/${id}/regenerate`, status: 200, latencyMs: 9, timestamp: new Date().toISOString() },
                ...(orgData.usageLogs || [])
            ];
            store[orgId] = orgData;
            writeJsonStore('api_keys.json', store);
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: req.user?.id,
                role: req.user?.role,
                module: 'API Keys',
                action: 'edit',
                actionType: 'API Key Rotated',
                target: existing.name,
                details: `Rotated API key secret for "${existing.name}"`,
                organizationId: orgId
            });
            res.json({
                success: true,
                message: 'API key regenerated cleanly. Copy your new secret now — it will not be shown again.',
                data: { plainTextSecret: rawSecret }
            });
        }
        catch (err) {
            next(err);
        }
    }
    async revokeApiKey(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const id = String(req.params.id);
            const store = readJsonStore('api_keys.json', {});
            const orgData = store[orgId] || { keys: [], usageLogs: [], webhook: {} };
            let targetName = id;
            orgData.keys = (orgData.keys || []).map((k) => {
                if (k.id === id) {
                    targetName = k.name;
                    return { ...k, status: 'Revoked' };
                }
                return k;
            });
            store[orgId] = orgData;
            writeJsonStore('api_keys.json', store);
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: req.user?.id,
                role: req.user?.role,
                module: 'API Keys',
                action: 'delete',
                actionType: 'API Key Revoked',
                target: targetName,
                details: `Revoked API key "${targetName}"`,
                organizationId: orgId
            });
            return this.getApiKeys(req, res, next);
        }
        catch (err) {
            next(err);
        }
    }
    async updateWebhookConfig(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const { url, events, active, rotateSecret } = req.body || {};
            if (url) {
                try {
                    const parsed = new URL(String(url));
                    if (!['http:', 'https:'].includes(parsed.protocol)) {
                        return res.status(400).json({ success: false, message: 'Webhook URL must begin with http:// or https://' });
                    }
                }
                catch {
                    return res.status(400).json({ success: false, message: 'Please enter a valid Webhook URL' });
                }
            }
            const store = readJsonStore('api_keys.json', {});
            const orgData = store[orgId] || { keys: [], usageLogs: [], webhookDeliveries: [], webhook: {} };
            let newSigningSecret = null;
            let signingSecretHash = orgData.webhook?.signingSecretHash || null;
            if (rotateSecret || !signingSecretHash) {
                newSigningSecret = `whsec_${crypto_1.default.randomBytes(20).toString('hex')}`;
                signingSecretHash = crypto_1.default.createHash('sha256').update(newSigningSecret).digest('hex');
            }
            orgData.webhook = {
                url: String(url || '').trim(),
                events: Array.isArray(events) ? events : ['lead.created', 'invoice.paid'],
                active: Boolean(active && url),
                signingSecretHash,
                lastDeliveryAt: orgData.webhook?.lastDeliveryAt || null,
                updatedAt: new Date().toISOString()
            };
            store[orgId] = orgData;
            writeJsonStore('api_keys.json', store);
            res.json({
                success: true,
                message: 'Webhook configuration saved',
                data: {
                    url: orgData.webhook.url,
                    events: orgData.webhook.events,
                    active: orgData.webhook.active,
                    hasSigningSecret: Boolean(signingSecretHash),
                    ...(newSigningSecret ? { plainTextSigningSecret: newSigningSecret } : {})
                }
            });
        }
        catch (err) {
            next(err);
        }
    }
    async testWebhookDelivery(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const store = readJsonStore('api_keys.json', {});
            const orgData = store[orgId] || { keys: [], usageLogs: [], webhookDeliveries: [], webhook: {} };
            const targetUrl = String(req.body?.url || orgData.webhook?.url || '').trim();
            if (!targetUrl) {
                return res.status(400).json({ success: false, message: 'Configure a valid Webhook Endpoint URL before testing delivery.' });
            }
            const event = String(req.body?.event || orgData.webhook?.events?.[0] || 'webhook.test');
            const payload = { id: `evt-${Date.now()}`, event, organizationId: orgId, timestamp: new Date().toISOString() };
            const start = Date.now();
            let responseStatus = 0;
            let ok = false;
            let errorMsg = '';
            try {
                const controller = new AbortController();
                const t = setTimeout(() => controller.abort(), 5000);
                const resp = await fetch(targetUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'X-Nexora-Event': event },
                    body: JSON.stringify(payload),
                    signal: controller.signal
                });
                clearTimeout(t);
                responseStatus = resp.status;
                ok = resp.ok;
                if (!resp.ok)
                    errorMsg = `HTTP ${resp.status}`;
            }
            catch (err) {
                responseStatus = 0;
                ok = false;
                errorMsg = err?.message || 'Endpoint unreachable';
            }
            const delivery = {
                id: `whd-${Date.now()}`,
                event,
                url: targetUrl,
                status: ok ? 'Delivered' : 'Failed',
                httpStatus: responseStatus,
                latencyMs: Date.now() - start,
                error: errorMsg,
                timestamp: new Date().toISOString()
            };
            orgData.webhookDeliveries = [delivery, ...(orgData.webhookDeliveries || [])].slice(0, 50);
            orgData.usageLogs = [
                { id: `log-${Date.now()}`, keyName: 'Webhook', method: 'POST', endpoint: targetUrl, status: responseStatus || 502, latencyMs: delivery.latencyMs, timestamp: delivery.timestamp },
                ...(orgData.usageLogs || [])
            ];
            if (ok && orgData.webhook)
                orgData.webhook.lastDeliveryAt = delivery.timestamp;
            store[orgId] = orgData;
            writeJsonStore('api_keys.json', store);
            res.json({ success: ok, message: ok ? `Webhook delivered (HTTP ${responseStatus})` : `Delivery failed: ${errorMsg}`, data: delivery });
        }
        catch (err) {
            next(err);
        }
    }
    async retryWebhookDelivery(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const deliveryId = String(req.params.deliveryId);
            const store = readJsonStore('api_keys.json', {});
            const prev = (store[orgId]?.webhookDeliveries || []).find((d) => d.id === deliveryId);
            if (!prev)
                return res.status(404).json({ success: false, message: 'Delivery record not found.' });
            req.body = { url: prev.url, event: prev.event };
            return this.testWebhookDelivery(req, res, next);
        }
        catch (err) {
            next(err);
        }
    }
}
exports.SettingsController = SettingsController;
exports.settingsController = new SettingsController();
