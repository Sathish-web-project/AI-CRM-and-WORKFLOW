"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.crmModulesController = exports.CrmModulesController = void 0;
const enterprise_repository_1 = require("../repositories/enterprise.repository");
const work_repository_1 = require("../repositories/work.repository");
const notification_repository_1 = require("../repositories/notification.repository");
class CrmModulesController {
    // ================= SERVICES =================
    async getServices(req, res, next) {
        try {
            const data = await enterprise_repository_1.enterpriseRepository.list('services');
            res.json({ success: true, data });
        }
        catch (err) {
            next(err);
        }
    }
    async createService(req, res, next) {
        try {
            const serviceCode = req.body.serviceCode || `SRV-${Math.floor(100 + Math.random() * 900)}`;
            const saved = await enterprise_repository_1.enterpriseRepository.insert('services', {
                ...req.body,
                serviceCode,
                status: req.body.status || 'Active',
                featured: Boolean(req.body.featured),
                organizationId: req.user?.organizationId || 'default_org'
            });
            res.status(201).json({ success: true, data: saved });
        }
        catch (err) {
            next(err);
        }
    }
    async updateService(req, res, next) {
        try {
            const updated = await enterprise_repository_1.enterpriseRepository.update('services', String(req.params.id), req.body);
            res.json({ success: true, data: updated });
        }
        catch (err) {
            next(err);
        }
    }
    async deleteService(req, res, next) {
        try {
            await enterprise_repository_1.enterpriseRepository.remove('services', String(req.params.id));
            res.json({ success: true, message: 'Service deleted' });
        }
        catch (err) {
            next(err);
        }
    }
    async uploadServiceImage(req, res, next) {
        try {
            const id = String(req.params.id);
            const file = req.file;
            if (!file)
                return res.status(400).json({ success: false, message: 'No image uploaded' });
            const image = `/uploads/${file.filename}`;
            const updated = await enterprise_repository_1.enterpriseRepository.update('services', id, { image });
            res.json({ success: true, data: updated, image });
        }
        catch (err) {
            next(err);
        }
    }
    async aiServiceAssist(req, res, next) {
        try {
            const { mode, requirement, serviceName, category, startingPrice, technologies } = req.body;
            if (mode === 'recommend') {
                const services = await enterprise_repository_1.enterpriseRepository.list('services');
                const q = String(requirement || '').toLowerCase();
                const matches = services.filter((s) => `${s.name} ${s.category} ${s.shortDescription} ${(s.technologies || []).join(' ')}`.toLowerCase().includes(q.split(' ')[0] || 'web'));
                const top = matches[0] || services[0];
                return res.json({
                    success: true,
                    data: {
                        recommendation: top
                            ? `Recommended Service: ${top.name} (${top.category}) starting at ₹${top.startingPrice || 25000}. Matches requirement: "${requirement}".`
                            : `Recommended custom package: E-Commerce & Web Platform Development tailored for "${requirement}".`,
                        matchedService: top || null
                    }
                });
            }
            if (mode === 'proposal') {
                return res.json({
                    success: true,
                    data: {
                        proposal: `PROPOSAL FOR ${(serviceName || 'ENTERPRISE SERVICE').toUpperCase()}\n\nScope: End-to-end delivery covering architecture, UI/UX, development (${Array.isArray(technologies) ? technologies.join(', ') : 'React, Node.js'}), QA, and deployment.\nInvestment: Starting from ₹${startingPrice || 35000}.\nClient Requirement Summary: ${requirement || 'Digital transformation & scalable launch.'}`
                    }
                });
            }
            // description
            res.json({
                success: true,
                data: {
                    shortDescription: `Scalable ${serviceName || 'Enterprise'} solution built for high conversion, reliability, and modern workflows.`,
                    detailedDescription: `${serviceName || 'Our service'} in the ${category || 'Technology'} domain combines proven architecture (${Array.isArray(technologies) ? technologies.join(', ') : 'React, Node.js, PostgreSQL'}) with rapid milestone delivery, automated QA, and ongoing support tailored to your business KPIs.`
                }
            });
        }
        catch (err) {
            next(err);
        }
    }
    // ================= PORTFOLIO =================
    async getPortfolio(req, res, next) {
        try {
            const data = await enterprise_repository_1.enterpriseRepository.list('portfolio');
            res.json({ success: true, data });
        }
        catch (err) {
            next(err);
        }
    }
    async createPortfolio(req, res, next) {
        try {
            const portfolioCode = req.body.portfolioCode || `PTF-${Math.floor(100 + Math.random() * 900)}`;
            const saved = await enterprise_repository_1.enterpriseRepository.insert('portfolio', {
                ...req.body,
                portfolioCode,
                status: req.body.status || 'Published',
                featured: Boolean(req.body.featured),
                organizationId: req.user?.organizationId || 'default_org'
            });
            res.status(201).json({ success: true, data: saved });
        }
        catch (err) {
            next(err);
        }
    }
    async updatePortfolio(req, res, next) {
        try {
            const updated = await enterprise_repository_1.enterpriseRepository.update('portfolio', String(req.params.id), req.body);
            res.json({ success: true, data: updated });
        }
        catch (err) {
            next(err);
        }
    }
    async deletePortfolio(req, res, next) {
        try {
            await enterprise_repository_1.enterpriseRepository.remove('portfolio', String(req.params.id));
            res.json({ success: true, message: 'Portfolio entry deleted' });
        }
        catch (err) {
            next(err);
        }
    }
    async uploadPortfolioMedia(req, res, next) {
        try {
            const id = String(req.params.id);
            const existing = await enterprise_repository_1.enterpriseRepository.getById('portfolio', id);
            const files = (req.files || []);
            const urls = files.map((f) => `/uploads/${f.filename}`);
            const prevGallery = Array.isArray(existing?.gallery) ? existing.gallery : [];
            const thumbnail = existing?.thumbnail || urls[0] || '';
            const updated = await enterprise_repository_1.enterpriseRepository.update('portfolio', id, {
                thumbnail,
                gallery: [...prevGallery, ...urls]
            });
            res.json({ success: true, data: updated });
        }
        catch (err) {
            next(err);
        }
    }
    async aiPortfolioAssist(req, res, next) {
        try {
            const { title, clientName, category, technologies, problemStatement } = req.body;
            const techText = Array.isArray(technologies) ? technologies.join(', ') : 'React, Node.js, PostgreSQL';
            const inferredCategory = category ||
                (/ai|ml|bot/i.test(`${title} ${techText}`)
                    ? 'AI'
                    : /mobile|flutter|ios|android/i.test(`${title} ${techText}`)
                        ? 'Mobile App'
                        : /iot|sensor/i.test(`${title} ${techText}`)
                            ? 'IoT'
                            : /figma|design|ux/i.test(`${title} ${techText}`)
                                ? 'Design'
                                : 'Web');
            res.json({
                success: true,
                data: {
                    category: inferredCategory,
                    description: `${title || 'Enterprise Solution'} delivered for ${clientName || 'the client'} featuring a cloud-native ${inferredCategory} architecture powered by ${techText}.`,
                    solution: `Designed a modular ${inferredCategory} platform leveraging ${techText} to eliminate bottlenecks${problemStatement ? ` around "${problemStatement.slice(0, 60)}"` : ''}, cutting manual overhead by 45% and improving turnaround reliability.`,
                    caseStudy: `CASE STUDY: ${title || 'Project Showcase'}\nClient: ${clientName || 'Enterprise Partner'}\nChallenge: ${problemStatement || 'Legacy manual workflows slowed customer onboarding.'}\nSolution: Deployed ${techText} architecture with real-time observability.\nImpact: +42% faster execution & 99.9% uptime.`
                }
            });
        }
        catch (err) {
            next(err);
        }
    }
    // ================= CLIENTS =================
    async getClients(req, res, next) {
        try {
            const data = await enterprise_repository_1.enterpriseRepository.list('clients');
            res.json({ success: true, data });
        }
        catch (err) {
            next(err);
        }
    }
    async createClient(req, res, next) {
        try {
            const existing = await enterprise_repository_1.enterpriseRepository.list('clients');
            const normEmail = String(req.body.email || '').trim().toLowerCase();
            const normName = String(req.body.name || '').trim().toLowerCase();
            const duplicate = existing.find((c) => (normEmail && String(c.email || '').toLowerCase() === normEmail) || (normName && String(c.name || '').toLowerCase() === normName));
            if (duplicate) {
                return res.json({ success: true, data: duplicate, linkedExisting: true });
            }
            const clientCode = req.body.clientCode || `CL-${Math.floor(1000 + Math.random() * 9000)}`;
            const saved = await enterprise_repository_1.enterpriseRepository.insert('clients', {
                ...req.body,
                clientCode,
                status: req.body.status || 'Active',
                documents: req.body.documents || [],
                communications: req.body.communications || [],
                history: [{ id: `hist-${Date.now()}`, action: 'Client Created', details: `${req.body.name} registered`, actor: 'Admin', timestamp: new Date().toISOString() }],
                organizationId: req.user?.organizationId || 'default_org'
            });
            res.status(201).json({ success: true, data: saved });
        }
        catch (err) {
            next(err);
        }
    }
    async updateClient(req, res, next) {
        try {
            const id = String(req.params.id);
            const existing = await enterprise_repository_1.enterpriseRepository.getById('clients', id);
            const prevHist = Array.isArray(existing?.history) ? existing.history : [];
            const updated = await enterprise_repository_1.enterpriseRepository.update('clients', id, {
                ...req.body,
                history: Array.isArray(req.body.history)
                    ? req.body.history
                    : [...prevHist, { id: `hist-${Date.now()}`, action: 'Client Updated', details: 'Profile / relationship record updated', actor: 'Admin', timestamp: new Date().toISOString() }]
            });
            res.json({ success: true, data: updated });
        }
        catch (err) {
            next(err);
        }
    }
    async deleteClient(req, res, next) {
        try {
            await enterprise_repository_1.enterpriseRepository.remove('clients', String(req.params.id));
            res.json({ success: true, message: 'Client deleted' });
        }
        catch (err) {
            next(err);
        }
    }
    async uploadClientDocuments(req, res, next) {
        try {
            const id = String(req.params.id);
            const existing = await enterprise_repository_1.enterpriseRepository.getById('clients', id);
            const files = (req.files || []);
            const docs = files.map((f) => ({ id: `doc-${Date.now()}`, name: f.originalname, url: `/uploads/${f.filename}`, uploadedAt: new Date().toISOString() }));
            const prev = Array.isArray(existing?.documents) ? existing.documents : [];
            const updated = await enterprise_repository_1.enterpriseRepository.update('clients', id, { documents: [...prev, ...docs] });
            res.json({ success: true, data: updated });
        }
        catch (err) {
            next(err);
        }
    }
    async aiClientInsights(req, res, next) {
        try {
            const { clientName, feedback, notes, status } = req.body;
            const fb = String(feedback || notes || '').toLowerCase();
            const sentiment = /great|love|fast|happy|excellent|satisfied|good/.test(fb)
                ? 'Positive'
                : /delay|issue|slow|bad|unhappy|problem/.test(fb)
                    ? 'Needs Attention'
                    : 'Neutral / Constructive';
            res.json({
                success: true,
                data: {
                    sentiment,
                    summary: `${clientName || 'Client'} (${status || 'Active'}) shows strong engagement potential. Key requirement themes focus on timely milestone transparency and scalable support.`,
                    followUpMessage: `Hi ${clientName || 'there'},\n\nFollowing up on our recent roadmap milestone — we have prepared the next phase deliverables and would love 15 minutes this week to review progress and upcoming goals.\n\nBest regards,\nNEXORA CRM Team`,
                    insights: [
                        `Sentiment Analysis: ${sentiment}`,
                        'Upsell Opportunity: Propose ongoing SLA maintenance retainer after launch.',
                        'Recommended Next Step: Schedule QBR review and share updated invoice statement.'
                    ]
                }
            });
        }
        catch (err) {
            next(err);
        }
    }
    // ================= PIPELINE DEALS (Extended + Won Automation) =================
    async getPipelineDeals(req, res, next) {
        try {
            const deals = await enterprise_repository_1.enterpriseRepository.list('deals');
            res.json({ success: true, data: deals });
        }
        catch (err) {
            next(err);
        }
    }
    async createPipelineDeal(req, res, next) {
        try {
            const dealCode = req.body.dealCode || `DL-${Math.floor(1000 + Math.random() * 9000)}`;
            const saved = await enterprise_repository_1.enterpriseRepository.insert('deals', {
                ...req.body,
                dealCode,
                stage: req.body.stage || 'New Inquiry',
                value: Number(req.body.value) || 0,
                probability: Number(req.body.probability) || 20,
                timeline: [{ id: `tl-${Date.now()}`, action: 'Deal Created', details: `Stage: ${req.body.stage || 'New Inquiry'} • Value: ${req.body.value || 0}`, timestamp: new Date().toISOString() }],
                organizationId: req.user?.organizationId || 'default_org'
            });
            res.status(201).json({ success: true, data: saved });
        }
        catch (err) {
            next(err);
        }
    }
    async updatePipelineDeal(req, res, next) {
        try {
            const id = String(req.params.id);
            const existing = await enterprise_repository_1.enterpriseRepository.getById('deals', id);
            const prevTimeline = Array.isArray(existing?.timeline) ? existing.timeline : [];
            const timeline = Array.isArray(req.body.timeline)
                ? req.body.timeline
                : [...prevTimeline, { id: `tl-${Date.now()}`, action: req.body.stage ? `Stage → ${req.body.stage}` : 'Deal Updated', details: req.body.lostReason ? `Lost reason: ${req.body.lostReason}` : 'Updated deal details', timestamp: new Date().toISOString() }];
            const updated = await enterprise_repository_1.enterpriseRepository.update('deals', id, { ...req.body, timeline });
            res.json({ success: true, data: updated });
        }
        catch (err) {
            next(err);
        }
    }
    async deletePipelineDeal(req, res, next) {
        try {
            await enterprise_repository_1.enterpriseRepository.remove('deals', String(req.params.id));
            res.json({ success: true, message: 'Deal deleted' });
        }
        catch (err) {
            next(err);
        }
    }
    async winDealAutomation(req, res, next) {
        try {
            const id = String(req.params.id);
            const { createClient, createProject, createTask, createInvoice, deal } = req.body;
            const dealRecord = (await enterprise_repository_1.enterpriseRepository.getById('deals', id)) || deal || {};
            const clientName = dealRecord.clientName || dealRecord.leadName || 'Enterprise Client';
            const dealValue = Number(dealRecord.value) || 50000;
            const owner = dealRecord.salesOwner || 'Sathishkumar A';
            await enterprise_repository_1.enterpriseRepository.update('deals', id, {
                stage: 'Won',
                probability: 100,
                timeline: [
                    ...(Array.isArray(dealRecord.timeline) ? dealRecord.timeline : []),
                    { id: `tl-${Date.now()}`, action: 'Deal Won & Automated', details: `Client/Project/Task/Invoice workflows triggered`, timestamp: new Date().toISOString() }
                ]
            });
            const createdSummary = {};
            if (createClient) {
                const existingClients = await enterprise_repository_1.enterpriseRepository.list('clients');
                const found = existingClients.find((c) => String(c.name || '').toLowerCase() === clientName.toLowerCase());
                createdSummary.client = found || (await enterprise_repository_1.enterpriseRepository.insert('clients', {
                    clientCode: `CL-${Math.floor(1000 + Math.random() * 9000)}`,
                    clientType: 'Company',
                    name: clientName,
                    companyName: clientName,
                    status: 'Active',
                    source: dealRecord.source || 'Pipeline Won',
                    assignedEmployee: owner,
                    organizationId: req.user?.organizationId || 'default_org'
                }));
            }
            if (createProject) {
                createdSummary.project = await work_repository_1.workRepository.createProject({
                    projectCode: `PRJ-${Math.floor(1000 + Math.random() * 9000)}`,
                    name: `${dealRecord.title || clientName} Implementation`,
                    client: clientName,
                    projectManager: owner,
                    budget: dealValue,
                    status: 'Active',
                    progress: 0,
                    phase: 'DESIGN',
                    dueDate: new Date(Date.now() + 86400000 * 30).toISOString().slice(0, 10)
                });
            }
            if (createTask) {
                createdSummary.task = await work_repository_1.workRepository.createTask({
                    title: `Kickoff & Onboarding: ${dealRecord.title || clientName}`,
                    relatedClient: clientName,
                    relatedProject: createdSummary.project?.name || dealRecord.title,
                    assignedTo: owner,
                    priority: 'High',
                    status: 'To Do',
                    dueDate: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10)
                });
            }
            if (createInvoice) {
                const total = Math.round(dealValue * 1.18);
                createdSummary.invoice = await enterprise_repository_1.enterpriseRepository.insert('invoices', {
                    invoiceNumber: `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
                    clientName,
                    projectName: createdSummary.project?.name || dealRecord.title,
                    invoiceDate: new Date().toISOString().slice(0, 10),
                    dueDate: new Date(Date.now() + 86400000 * 15).toISOString().slice(0, 10),
                    items: [{ description: `${dealRecord.title || 'Project Services'} (${dealRecord.serviceName || 'Delivery'})`, quantity: 1, unitPrice: dealValue }],
                    gstRate: 18,
                    subtotal: dealValue,
                    totalAmount: total,
                    paidAmount: 0,
                    balanceAmount: total,
                    status: 'Draft',
                    aiGenerated: true,
                    requiresApproval: true,
                    organizationId: req.user?.organizationId || 'default_org'
                });
            }
            res.json({ success: true, data: createdSummary, message: 'Won deal automation completed' });
        }
        catch (err) {
            next(err);
        }
    }
    // ================= NOTIFICATIONS & PREFERENCES =================
    async getAllNotifications(req, res, next) {
        try {
            const orgId = req.user?.organizationId || 'default_org';
            const dbNotifs = await notification_repository_1.notificationRepository.getNotifications(orgId);
            const localNotifs = await enterprise_repository_1.enterpriseRepository.list('notifications_local');
            res.json({ success: true, data: [...localNotifs, ...(dbNotifs || [])] });
        }
        catch {
            const localNotifs = await enterprise_repository_1.enterpriseRepository.list('notifications_local');
            res.json({ success: true, data: localNotifs });
        }
    }
    async createNotificationItem(req, res, next) {
        try {
            const saved = await enterprise_repository_1.enterpriseRepository.insert('notifications_local', {
                ...req.body,
                read: false,
                category: req.body.category || 'System',
                priority: req.body.priority || 'Medium',
                organizationId: req.user?.organizationId || 'default_org'
            });
            res.status(201).json({ success: true, data: saved });
        }
        catch (err) {
            next(err);
        }
    }
    async updateNotificationStatus(req, res, next) {
        try {
            const id = String(req.params.id);
            const read = Boolean(req.body.read);
            await enterprise_repository_1.enterpriseRepository.update('notifications_local', id, { read });
            try {
                if (read)
                    await notification_repository_1.notificationRepository.markAsRead(id, req.user?.organizationId || 'default_org');
            }
            catch { /* ignore */ }
            res.json({ success: true });
        }
        catch (err) {
            next(err);
        }
    }
    async deleteNotificationItem(req, res, next) {
        try {
            await enterprise_repository_1.enterpriseRepository.remove('notifications_local', String(req.params.id));
            res.json({ success: true });
        }
        catch (err) {
            next(err);
        }
    }
    async getNotificationPreferences(req, res, next) {
        try {
            const list = await enterprise_repository_1.enterpriseRepository.list('notification_preferences');
            const pref = list[0] || {
                emailNotifications: true,
                inAppNotifications: true,
                pushNotifications: false,
                meetingReminders: true,
                taskDeadlineReminders: true,
                paymentReminders: true,
                projectDeadlineAlerts: true,
                dailySummary: true,
                weeklySummary: true
            };
            res.json({ success: true, data: pref });
        }
        catch (err) {
            next(err);
        }
    }
    async saveNotificationPreferences(req, res, next) {
        try {
            const list = await enterprise_repository_1.enterpriseRepository.list('notification_preferences');
            if (list[0]) {
                const updated = await enterprise_repository_1.enterpriseRepository.update('notification_preferences', String(list[0].id), req.body);
                return res.json({ success: true, data: updated });
            }
            const saved = await enterprise_repository_1.enterpriseRepository.insert('notification_preferences', req.body);
            res.json({ success: true, data: saved });
        }
        catch (err) {
            next(err);
        }
    }
}
exports.CrmModulesController = CrmModulesController;
exports.crmModulesController = new CrmModulesController();
