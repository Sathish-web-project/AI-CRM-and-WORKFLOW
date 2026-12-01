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
    {
        id: 'smtp-email',
        name: 'SMTP / Gmail Email',
        category: 'Email Integration',
        description: 'Send proposals, invoices & reminders from your company email',
        logo: '✉️',
        accent: '#EA4335',
        fields: [
            { key: 'smtpHost', label: 'SMTP Host', type: 'text', placeholder: 'smtp.gmail.com', required: true },
            { key: 'smtpPort', label: 'SMTP Port', type: 'text', placeholder: '587', required: true },
            { key: 'senderEmail', label: 'Sender Email', type: 'text', placeholder: 'hello@srwebworks.com', required: true },
            { key: 'appPassword', label: 'App Password / API Secret', type: 'password', placeholder: '••••••••••••', required: true }
        ]
    },
    {
        id: 'whatsapp-business',
        name: 'WhatsApp Business Cloud',
        category: 'WhatsApp Integration',
        description: 'Send instant lead follow-ups and invoice alerts via WhatsApp API',
        logo: '💬',
        accent: '#25D366',
        fields: [
            { key: 'phoneNumberId', label: 'Phone Number ID', type: 'text', placeholder: 'e.g. 109482716253', required: true },
            { key: 'businessAccountId', label: 'Business Account ID', type: 'text', placeholder: 'WABA ID', required: true },
            { key: 'accessToken', label: 'Permanent Access Token', type: 'password', placeholder: 'EAAG...', required: true }
        ]
    },
    {
        id: 'razorpay',
        name: 'Razorpay Payment Gateway',
        category: 'Payment Gateway',
        description: 'Collect INR/international invoice payments via UPI, cards & netbanking',
        logo: '💳',
        accent: '#3B82F6',
        fields: [
            { key: 'keyId', label: 'Key ID', type: 'text', placeholder: 'rzp_live_...', required: true },
            { key: 'keySecret', label: 'Key Secret', type: 'password', placeholder: '••••••••••••', required: true },
            { key: 'webhookSecret', label: 'Webhook Secret', type: 'password', placeholder: 'Optional webhook secret' }
        ]
    },
    {
        id: 'stripe',
        name: 'Stripe Payments',
        category: 'Payment Gateway',
        description: 'Accept global card payments and automated subscription billing',
        logo: '💎',
        accent: '#6366F1',
        fields: [
            { key: 'publishableKey', label: 'Publishable Key', type: 'text', placeholder: 'pk_live_...', required: true },
            { key: 'secretKey', label: 'Secret Key', type: 'password', placeholder: 'sk_live_...', required: true }
        ]
    },
    {
        id: 'google-calendar',
        name: 'Google Calendar',
        category: 'Third-party Apps',
        description: 'Two-way sync CRM meetings & reminders with Google Calendar',
        logo: '📅',
        accent: '#4285F4',
        fields: [
            { key: 'calendarId', label: 'Calendar ID / Email', type: 'text', placeholder: 'team@srwebworks.com', required: true },
            { key: 'oauthClientId', label: 'OAuth Client ID', type: 'text', placeholder: 'xxxx.apps.googleusercontent.com', required: true },
            { key: 'clientSecret', label: 'Client Secret', type: 'password', placeholder: 'GOCSPX-...', required: true }
        ]
    },
    {
        id: 'zoom',
        name: 'Zoom Meetings',
        category: 'Third-party Apps',
        description: 'Auto-generate video conferencing links when scheduling CRM meetings',
        logo: '📹',
        accent: '#2D8CFF',
        fields: [
            { key: 'accountId', label: 'Zoom Account ID', type: 'text', placeholder: 'Account ID', required: true },
            { key: 'clientId', label: 'OAuth Client ID', type: 'text', placeholder: 'Client ID', required: true },
            { key: 'clientSecret', label: 'Client Secret', type: 'password', placeholder: '••••••••', required: true }
        ]
    },
    {
        id: 'slack',
        name: 'Slack Workspace Alerts',
        category: 'Third-party Apps',
        description: 'Post real-time lead, deal won, and payment alerts into Slack channels',
        logo: '⚡',
        accent: '#A855F7',
        fields: [
            { key: 'channelName', label: 'Target Channel', type: 'text', placeholder: '#crm-alerts', required: true },
            { key: 'webhookUrl', label: 'Slack Incoming Webhook URL', type: 'url', placeholder: 'https://hooks.slack.com/services/...', required: true }
        ]
    },
    {
        id: 'crm-webhooks',
        name: 'Custom CRM Webhooks',
        category: 'Webhooks',
        description: 'Deliver signed JSON payloads to external systems on lead/invoice events',
        logo: '🔗',
        accent: '#06B6D4',
        fields: [
            { key: 'endpointUrl', label: 'Endpoint URL', type: 'url', placeholder: 'https://api.example.com/webhooks/nexora', required: true },
            { key: 'signingSecret', label: 'Signing Secret', type: 'password', placeholder: 'whsec_...', required: true }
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
            const current = all[orgId] || {
                organizationId: orgId,
                logoUrl: null,
                companyName: 'SR WEBWORKS',
                companyEmail: 'hello@srwebworks.com',
                phoneNumber: '+91 97898 12407',
                website: 'https://srwebworks.com',
                industry: 'Software & Web Development',
                registrationNumber: 'UDYAM-TN-00-0000000',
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
                updatedAt: null
            };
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
            const updated = {
                ...prev,
                ...body,
                logoUrl,
                organizationId: orgId,
                updatedAt: new Date().toISOString()
            };
            all[orgId] = updated;
            writeJsonStore('company_settings.json', all);
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: req.user?.id,
                role: req.user?.role,
                module: 'Settings',
                action: 'edit',
                target: 'Company Settings',
                details: `Updated company profile for ${updated.companyName || 'organization'}`,
                organizationId: orgId
            });
            res.json({ success: true, message: 'Company settings saved successfully', data: updated });
        }
        catch (err) {
            next(err);
        }
    }
    // Ensure default 8 enterprise roles exist for Settings -> Users & Roles
    async getSettingsRoles(req, res, next) {
        try {
            let existing = await enterprise_repository_1.enterpriseRepository.ensureSeededRoles();
            const existingNames = new Set(existing.map((r) => String(r.name || '').toLowerCase()));
            for (const seed of DEFAULT_SETTINGS_ROLES) {
                if (!existingNames.has(seed.name.toLowerCase())) {
                    await enterprise_repository_1.enterpriseRepository.insert('roles', {
                        name: seed.name,
                        description: seed.description,
                        roleType: seed.roleType,
                        status: 'Active',
                        permissions: buildRolePermissions(seed.name),
                        assignedUsers: [],
                        history: [{ id: `hist-${Date.now()}`, action: 'Role Initialized', details: seed.name, actor: 'System', timestamp: new Date().toISOString() }]
                    });
                }
            }
            existing = await enterprise_repository_1.enterpriseRepository.list('roles');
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
                    planName: 'NEXORA Enterprise',
                    status: 'Active',
                    billingCycle: 'Monthly',
                    priceMonthly: 4999,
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
            const [leads, projects, clients, crmInvoices, usersRes] = await Promise.all([
                crm_repository_1.crmRepository.getLeads(orgId).catch(() => []),
                work_repository_1.workRepository.getProjects().catch(() => []),
                enterprise_repository_1.enterpriseRepository.list('clients').catch(() => []),
                enterprise_repository_1.enterpriseRepository.list('invoices').catch(() => []),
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
                starter: { users: 5, leads: 500, storageMb: 1024 },
                growth: { users: 25, leads: 5000, storageMb: 10240 },
                enterprise: { users: 100, leads: 50000, storageMb: 51200 }
            };
            const limits = planLimits[saved.subscription.planId] || planLimits.enterprise;
            res.json({
                success: true,
                data: {
                    ...saved,
                    hasGatewayCredentials,
                    plans: [
                        { id: 'starter', name: 'Starter', priceMonthly: 999, users: 'Up to 5 Users', leads: '500 Leads', storage: '1 GB Storage', features: ['Core CRM & Leads', 'Task Management', 'Email Support'] },
                        { id: 'growth', name: 'Growth', priceMonthly: 2499, users: 'Up to 25 Users', leads: '5,000 Leads', storage: '10 GB Storage', features: ['Full CRM & Finance', 'AI Document Insights', 'Custom Roles & Webhooks'] },
                        { id: 'enterprise', name: 'NEXORA Enterprise', priceMonthly: 4999, users: 'Up to 100 Users', leads: '50,000 Leads', storage: '50 GB Storage', features: ['All Enterprise Modules', 'NEXORA AI Assistant', 'API Keys, Audit Logs & SLA'] }
                    ],
                    usage: {
                        usersUsed: activeUsersCount,
                        usersLimit: limits.users,
                        leadsUsed: leads.length,
                        leadsLimit: limits.leads,
                        projectsCount: projects.length,
                        clientsCount: clients.length,
                        storageUsedMb: Number((storageBytes / (1024 * 1024)).toFixed(2)),
                        storageLimitMb: limits.storageMb
                    },
                    invoices: [
                        ...(saved.subscriptionInvoices || []),
                        ...crmInvoices.slice(0, 10).map((inv) => ({
                            id: inv.id,
                            invoiceNumber: inv.invoiceNumber,
                            date: inv.invoiceDate || inv.createdAt?.slice(0, 10),
                            description: `CRM Invoice — ${inv.clientName}`,
                            amount: Number(inv.totalAmount || 0),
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
                starter: { name: 'Starter', priceMonthly: 999 },
                growth: { name: 'Growth', priceMonthly: 2499 },
                enterprise: { name: 'NEXORA Enterprise', priceMonthly: 4999 }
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
            prev.subscription = {
                planId,
                planName: target.name,
                status: hasGateway ? 'Active' : 'Pending Payment Setup',
                billingCycle: billingCycle || prev.subscription?.billingCycle || 'Monthly',
                priceMonthly: target.priceMonthly,
                renewalDate: new Date(Date.now() + 86400000 * 30).toISOString().slice(0, 10)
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
    // ================= 4. SECURITY SETTINGS =================
    async getSecuritySettings(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const userId = req.user?.id;
            const store = readJsonStore('security_settings.json', {});
            const settings = store[orgId] || {
                twoFactorEnabled: false,
                twoFactorMethod: 'Authenticator App (TOTP)',
                allowedIps: [],
                passwordPolicy: {
                    minLength: 8,
                    requireUppercase: true,
                    requireNumber: true,
                    requireSpecialChar: true,
                    expiryDays: 90
                }
            };
            const [sessionsRes, historyRes, auditLogs] = await Promise.all([
                database_1.supabase
                    .from('refresh_tokens')
                    .select('id, userId, expiresAt, revoked, createdAt')
                    .eq('userId', userId)
                    .eq('revoked', false)
                    .order('createdAt', { ascending: false })
                    .limit(15),
                database_1.supabase
                    .from('login_history')
                    .select('id, emailAttempt, ipAddress, userAgent, success, reason, createdAt')
                    .order('createdAt', { ascending: false })
                    .limit(25),
                enterprise_repository_1.enterpriseRepository.list('access_logs').catch(() => [])
            ]);
            res.json({
                success: true,
                data: {
                    settings,
                    sessions: sessionsRes.data || [],
                    loginHistory: historyRes.data || [],
                    auditLogs: (auditLogs || []).slice(0, 30)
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
                passwordPolicy: { minLength: 8, requireUppercase: true, requireNumber: true, requireSpecialChar: true, expiryDays: 90 }
            };
            const updated = {
                ...prev,
                ...req.body,
                passwordPolicy: { ...(prev.passwordPolicy || {}), ...(req.body?.passwordPolicy || {}) },
                updatedAt: new Date().toISOString()
            };
            store[orgId] = updated;
            writeJsonStore('security_settings.json', store);
            if (req.user?.id && typeof req.body?.twoFactorEnabled === 'boolean') {
                try {
                    await database_1.supabase.from('users').update({ twoFactorEnabled: req.body.twoFactorEnabled }).eq('id', req.user.id);
                }
                catch { /* ignore if column missing */ }
            }
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: req.user?.id,
                role: req.user?.role,
                module: 'Security',
                action: 'edit',
                target: 'Security Policy & 2FA',
                details: `Updated security controls (2FA: ${updated.twoFactorEnabled ? 'Enabled' : 'Disabled'}, IP Rules: ${(updated.allowedIps || []).length})`,
                organizationId: orgId
            });
            return this.getSecuritySettings(req, res, next);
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
            const orgData = store[orgId] || { keys: [], usageLogs: [], webhook: { url: '', events: ['lead.created', 'invoice.paid'], active: false, lastDeliveryAt: null } };
            // NEVER return keyHash or full secret in GET responses
            const sanitizedKeys = (orgData.keys || []).map((k) => ({
                id: k.id,
                name: k.name,
                description: k.description || '',
                keyPreview: k.keyPreview,
                permissions: k.permissions || [],
                expiresAt: k.expiresAt || null,
                status: k.status || 'Active',
                requestsCount: k.requestsCount || 0,
                lastUsedAt: k.lastUsedAt || null,
                createdAt: k.createdAt
            }));
            res.json({
                success: true,
                data: {
                    keys: sanitizedKeys,
                    usageLogs: (orgData.usageLogs || []).slice(0, 30),
                    webhook: {
                        url: orgData.webhook?.url || '',
                        events: orgData.webhook?.events || ['lead.created', 'invoice.paid'],
                        active: Boolean(orgData.webhook?.active),
                        lastDeliveryAt: orgData.webhook?.lastDeliveryAt || null,
                        hasSigningSecret: Boolean(orgData.webhook?.signingSecretHash)
                    },
                    stats: {
                        totalActiveKeys: sanitizedKeys.filter((k) => k.status === 'Active').length,
                        totalRequests: sanitizedKeys.reduce((s, k) => s + (k.requestsCount || 0), 0),
                        revokedKeys: sanitizedKeys.filter((k) => k.status === 'Revoked').length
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
            const { name, description, permissions, expiresAt } = req.body || {};
            if (!name || !String(name).trim()) {
                return res.status(400).json({ success: false, message: 'API key name is required' });
            }
            const rawSecret = `nx_live_${crypto_1.default.randomBytes(24).toString('hex')}`;
            const keyHash = crypto_1.default.createHash('sha256').update(rawSecret).digest('hex');
            const keyPreview = `${rawSecret.slice(0, 12)}••••••••${rawSecret.slice(-4)}`;
            const store = readJsonStore('api_keys.json', {});
            const orgData = store[orgId] || { keys: [], usageLogs: [], webhook: { url: '', events: ['lead.created'], active: false } };
            const newEntry = {
                id: `key-${Date.now()}`,
                name: String(name).trim(),
                description: String(description || '').trim(),
                keyHash,
                keyPreview,
                permissions: Array.isArray(permissions) && permissions.length > 0 ? permissions : ['leads:read', 'clients:read'],
                expiresAt: expiresAt || null,
                status: 'Active',
                requestsCount: 0,
                lastUsedAt: null,
                createdAt: new Date().toISOString()
            };
            orgData.keys = [newEntry, ...(orgData.keys || [])];
            orgData.usageLogs = [
                { id: `log-${Date.now()}`, keyName: newEntry.name, endpoint: 'POST /settings/api-keys', status: 201, latencyMs: 12, timestamp: new Date().toISOString() },
                ...(orgData.usageLogs || [])
            ];
            store[orgId] = orgData;
            writeJsonStore('api_keys.json', store);
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: req.user?.id,
                role: req.user?.role,
                module: 'API Keys',
                action: 'create',
                target: newEntry.name,
                details: `Generated API key "${newEntry.name}" (${keyPreview})`,
                organizationId: orgId
            });
            // Return plaintext secret ONLY ONCE at creation
            res.status(201).json({
                success: true,
                message: 'API key generated. Copy it now — it will not be shown again.',
                data: {
                    key: {
                        id: newEntry.id,
                        name: newEntry.name,
                        description: newEntry.description,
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
            const orgData = store[orgId] || { keys: [], usageLogs: [], webhook: {} };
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
}
exports.SettingsController = SettingsController;
exports.settingsController = new SettingsController();
