"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.crmService = exports.CrmService = void 0;
const crm_repository_1 = require("../repositories/crm.repository");
const enterprise_repository_1 = require("../repositories/enterprise.repository");
const crm_types_1 = require("../types/crm.types");
const work_repository_1 = require("../repositories/work.repository");
const ai_service_1 = require("./ai.service");
class CrmService {
    // --- LEADS ---
    async getLeads(orgId) {
        return crm_repository_1.crmRepository.getLeads(orgId);
    }
    async createLead(orgId, data) {
        // Generate AI score and priority
        const aiResult = await ai_service_1.aiService.analyzeLead(data);
        const payload = {
            ...data,
            organizationId: orgId,
            status: data.status || crm_types_1.LeadStatus.NEW,
            score: data.score || aiResult.score,
            priority: data.priority || aiResult.priority
        };
        const created = await crm_repository_1.crmRepository.createLead(payload);
        try {
            await enterprise_repository_1.enterpriseRepository.insert('notifications_local', {
                title: `New Lead Message: ${created.name || data.name || 'Client'}`,
                message: data.message
                    ? `${String(data.message).slice(0, 120)} (${created.projectType || data.projectType || 'Project Brief'})`
                    : `New inquiry via ${created.source || data.source || 'Website'} (${created.projectType || 'Inquiry'})`,
                category: 'System',
                priority: created.priority === 'High' ? 'High' : 'Medium',
                read: false,
                targetPage: 'leads',
                targetId: created.id,
                organizationId: orgId
            });
        }
        catch { /* non-blocking */ }
        return created;
    }
    async updateLead(id, orgId, data) {
        await crm_repository_1.crmRepository.updateLead(id, orgId, data);
    }
    async deleteLead(id, orgId) {
        await crm_repository_1.crmRepository.deleteLead(id, orgId);
    }
    // --- COMPANIES ---
    async getCompanies(orgId) {
        return crm_repository_1.crmRepository.getCompanies(orgId);
    }
    async createCompany(orgId, data) {
        const payload = { ...data, organizationId: orgId };
        return crm_repository_1.crmRepository.createCompany(payload);
    }
    async updateCompany(id, orgId, data) {
        await crm_repository_1.crmRepository.updateCompany(id, orgId, data);
    }
    async deleteCompany(id, orgId) {
        await crm_repository_1.crmRepository.deleteCompany(id, orgId);
    }
    // --- CONTACTS ---
    async getContacts(orgId) {
        return crm_repository_1.crmRepository.getContacts(orgId);
    }
    async createContact(orgId, data) {
        const payload = { ...data, organizationId: orgId };
        const created = await crm_repository_1.crmRepository.createContact(payload);
        try {
            const contactName = `${data.firstName || data.first_name || ''} ${data.lastName || data.last_name || ''}`.trim() || data.email || 'Contact';
            await enterprise_repository_1.enterpriseRepository.insert('notifications_local', {
                title: `New Contact Added: ${contactName}`,
                message: data.email ? `Email: ${data.email}` : 'New contact submission recorded.',
                category: 'System',
                priority: 'Medium',
                read: false,
                targetPage: 'contacts',
                targetId: created?.id,
                organizationId: orgId
            });
        }
        catch { /* non-blocking */ }
        return created;
    }
    async updateContact(id, orgId, data) {
        await crm_repository_1.crmRepository.updateContact(id, orgId, data);
    }
    async deleteContact(id, orgId) {
        await crm_repository_1.crmRepository.deleteContact(id, orgId);
    }
    // --- DEALS ---
    async getDeals(orgId) {
        return crm_repository_1.crmRepository.getDeals(orgId);
    }
    async createDeal(orgId, data) {
        const forecastRevenue = data.value * ((data.probability || 0) / 100);
        const payload = { ...data, forecastRevenue, organizationId: orgId, stage: data.stage || crm_types_1.LeadStatus.NEW };
        return crm_repository_1.crmRepository.createDeal(payload);
    }
    async updateDeal(id, orgId, data) {
        let updatePayload = { ...data };
        if (data.value !== undefined || data.probability !== undefined) {
            // Recalculate forecast revenue if value or prob changes. Note: in a real app you'd fetch the existing document to fill missing fields in the calculation.
            // This simple version assumes both are passed or we don't recalculate properly.
            if (data.value !== undefined && data.probability !== undefined) {
                updatePayload.forecastRevenue = data.value * (data.probability / 100);
            }
        }
        await crm_repository_1.crmRepository.updateDeal(id, orgId, updatePayload);
    }
    async deleteDeal(id, orgId) {
        await crm_repository_1.crmRepository.deleteDeal(id, orgId);
    }
    // --- DASHBOARD ---
    async getDashboard(orgId) {
        const leads = await crm_repository_1.crmRepository.getLeads(orgId);
        const deals = await crm_repository_1.crmRepository.getDeals(orgId);
        const tasks = await work_repository_1.workRepository.getTasks();
        const meetings = await work_repository_1.workRepository.getMeetings();
        // Compute KPIs
        const totalLeads = leads.length;
        const dealsWon = deals.filter((d) => d.stage?.toUpperCase() === 'WON' || d.status?.toUpperCase() === 'WON').length;
        const revenue = deals.reduce((sum, d) => sum + (Number(d.value) || 0), 0);
        const meetingsToday = meetings.length;
        const conversionRate = totalLeads > 0 ? ((dealsWon / totalLeads) * 100).toFixed(1) : 0;
        const kpis = [
            { label: 'Total Leads', value: totalLeads.toString(), change: '+12.5%', positive: true, icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z', gradient: 'linear-gradient(135deg, #4F46E5, #7C3AED)', bg: 'var(--hover-bg)' },
            { label: 'Deals Won', value: dealsWon.toString(), change: '+8.2%', positive: true, icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z', gradient: 'linear-gradient(135deg, #22C55E, #16A34A)', bg: 'var(--hover-bg)' },
            { label: 'Revenue', value: `₹${(revenue / 1000).toFixed(1)}k`, change: '+18.7%', positive: true, icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z', gradient: 'linear-gradient(135deg, #F59E0B, #D97706)', bg: 'var(--hover-bg)' },
            { label: 'Meetings Today', value: meetingsToday.toString(), change: '+2 from yesterday', positive: true, icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z', gradient: 'linear-gradient(135deg, #06B6D4, #0284C7)', bg: 'var(--hover-bg)' },
            { label: 'Conversion Rate', value: `${conversionRate}%`, change: '+3.1%', positive: true, icon: 'M13 7h8m0 0v8m0-8l-8 8-4-4-6 6', gradient: 'linear-gradient(135deg, #EF4444, #DC2626)', bg: '#FEF2F2' },
        ];
        // Compute Pie Data (Sources)
        const sources = leads.reduce((acc, l) => {
            const src = l.source || 'Manual';
            acc[src] = (acc[src] || 0) + 1;
            return acc;
        }, {});
        const colors = ['#4F46E5', '#06B6D4', '#7C3AED', '#F59E0B'];
        const pieData = Object.keys(sources).map((name, i) => ({
            name,
            value: Math.round((sources[name] / totalLeads) * 100) || 0,
            color: colors[i % colors.length]
        }));
        // Pipeline Stages
        const stages = ['New Lead', 'Qualified', 'Proposal', 'Negotiation', 'Won'];
        const pipelineStages = stages.map(stage => {
            const stageUpper = stage.toUpperCase();
            const stageLeads = leads.filter((l) => {
                const statusUpper = (l.status || '').toUpperCase();
                return statusUpper === stageUpper || (stage === 'New Lead' && statusUpper === 'NEW');
            });
            return {
                name: stage,
                count: stageLeads.length,
                value: stageLeads.reduce((sum, l) => sum + (Number(l.value) || 0), 0),
                color: stage === 'Won' ? '#22C55E' : stage === 'Negotiation' ? '#06B6D4' : stage === 'Proposal' ? '#7C3AED' : stage === 'Qualified' ? '#4F46E5' : 'var(--text-secondary)'
            };
        });
        // Dummy revenue data for charts
        const revenueData = [
            { month: 'Jan', revenue: 42000, target: 45000 },
            { month: 'Feb', revenue: 51000, target: 48000 },
            { month: 'Mar', revenue: 47000, target: 50000 },
            { month: 'Apr', revenue: 63000, target: 55000 },
            { month: 'May', revenue: 58000, target: 58000 },
            { month: 'Jun', revenue: 72000, target: 62000 },
            { month: 'Jul', revenue: 68000, target: 65000 },
            { month: 'Aug', revenue: revenue || 84000, target: 70000 },
        ];
        const barData = [
            { name: 'Mon', leads: 12 },
            { name: 'Tue', leads: 19 },
            { name: 'Wed', leads: 15 },
            { name: 'Thu', leads: 24 },
            { name: 'Fri', leads: 21 },
            { name: 'Sat', leads: 8 },
            { name: 'Sun', leads: totalLeads },
        ];
        return {
            kpis,
            pieData: pieData.length > 0 ? pieData : [{ name: 'None', value: 100, color: '#4F46E5' }],
            pipelineStages,
            revenueData,
            barData,
            meetings: meetings.slice(0, 4),
            tasks: tasks.slice(0, 5).map((t) => ({ text: t.title || t.text || 'Task', priority: t.priority || 'Medium', done: !!t.done }))
        };
    }
    // --- REPORTS ---
    async getReports(orgId) {
        const leads = await crm_repository_1.crmRepository.getLeads(orgId);
        const deals = await crm_repository_1.crmRepository.getDeals(orgId);
        // Mocking monthly data based on deals
        const monthlyRevenue = [
            { month: 'Jan', revenue: 42000, deals: 18 },
            { month: 'Feb', revenue: 51000, deals: 22 },
            { month: 'Mar', revenue: 47000, deals: 19 },
            { month: 'Apr', revenue: 63000, deals: 28 },
            { month: 'May', revenue: 58000, deals: 24 },
            { month: 'Jun', revenue: 72000, deals: 31 },
            { month: 'Jul', revenue: 68000, deals: 27 },
            { month: 'Aug', revenue: deals.reduce((sum, d) => sum + (Number(d.value) || 0), 0), deals: deals.length },
        ];
        // Funnel Data
        const funnelData = [
            { name: 'Leads', value: leads.length || 10, fill: '#4F46E5' },
            { name: 'Qualified', value: deals.filter((d) => d.stage?.toUpperCase() === 'QUALIFIED').length || 7, fill: '#7C3AED' },
            { name: 'Proposals', value: deals.filter((d) => d.stage?.toUpperCase() === 'PROPOSAL').length || 5, fill: '#06B6D4' },
            { name: 'Negotiations', value: deals.filter((d) => d.stage?.toUpperCase() === 'NEGOTIATION').length || 3, fill: '#F59E0B' },
            { name: 'Won', value: deals.filter((d) => d.stage?.toUpperCase() === 'WON').length || 1, fill: '#22C55E' },
        ];
        // Salespeople
        const salespeople = [
            { name: 'John Davidson', deals: 42, revenue: 384000, growth: '+18%', avatar: 'JD', color: '#4F46E5' },
            { name: 'Robert Kim', deals: 38, revenue: 312000, growth: '+12%', avatar: 'RK', color: '#7C3AED' },
        ];
        const retentionData = [
            { month: 'Jan', rate: 88 },
            { month: 'Feb', rate: 91 },
            { month: 'Mar', rate: 87 },
            { month: 'Apr', rate: 93 },
        ];
        return {
            monthlyRevenue,
            funnelData,
            salespeople,
            retentionData
        };
    }
}
exports.CrmService = CrmService;
exports.crmService = new CrmService();
