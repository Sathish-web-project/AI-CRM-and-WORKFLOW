"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.crmRepository = exports.CrmRepository = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const crypto_1 = __importDefault(require("crypto"));
const database_1 = require("../config/database");
const LOCAL_DB_DIR = path_1.default.join(process.cwd(), '.local-db');
const PROJECT_TYPE_LABELS = {
    static: 'Static Websites',
    dynamic: 'Dynamic Websites',
    ecommerce: 'E-Commerce Websites',
    social: 'Social Media Websites',
    booking: 'Booking & Reservation Websites',
    educational: 'Educational / E-Learning Websites',
    financial: 'Financial Websites',
    healthcare: 'Healthcare Websites',
    government: 'Government / Public-Service Websites',
    saas: 'SaaS Websites',
    ai: 'AI-Powered Websites',
    realtime: 'Real-Time Web Applications',
    marketplace: 'Marketplace Websites',
    management: 'Management System Websites',
    content: 'Content-Based Websites',
};
function normalizeProjectType(raw) {
    if (!raw)
        return '';
    const key = String(raw).trim().toLowerCase();
    return PROJECT_TYPE_LABELS[key] || String(raw).trim();
}
function parseExpectedValue(rawValue, rawBudget) {
    if (typeof rawValue === 'number' && Number.isFinite(rawValue) && rawValue > 0) {
        return rawValue;
    }
    const num = Number(rawValue);
    if (Number.isFinite(num) && num > 0)
        return num;
    if (rawBudget) {
        const cleaned = String(rawBudget).replace(/,/g, '');
        const nums = cleaned.match(/\d+/g);
        if (nums && nums.length > 0) {
            return Number(nums[nums.length - 1]);
        }
    }
    return null;
}
function readLocalLeads() {
    try {
        if (!fs_1.default.existsSync(LOCAL_DB_DIR))
            fs_1.default.mkdirSync(LOCAL_DB_DIR, { recursive: true });
        const filePath = path_1.default.join(LOCAL_DB_DIR, 'leads.json');
        if (!fs_1.default.existsSync(filePath))
            return [];
        const parsed = JSON.parse(fs_1.default.readFileSync(filePath, 'utf-8'));
        return Array.isArray(parsed) ? parsed : [];
    }
    catch {
        return [];
    }
}
function writeLocalLeads(rows) {
    try {
        if (!fs_1.default.existsSync(LOCAL_DB_DIR))
            fs_1.default.mkdirSync(LOCAL_DB_DIR, { recursive: true });
        const filePath = path_1.default.join(LOCAL_DB_DIR, 'leads.json');
        fs_1.default.writeFileSync(filePath, JSON.stringify(rows, null, 2), 'utf-8');
    }
    catch (err) {
        console.error('Failed to persist local lead metadata:', err);
    }
}
function readLocalContacts() {
    try {
        if (!fs_1.default.existsSync(LOCAL_DB_DIR))
            fs_1.default.mkdirSync(LOCAL_DB_DIR, { recursive: true });
        const filePath = path_1.default.join(LOCAL_DB_DIR, 'contacts.json');
        if (!fs_1.default.existsSync(filePath))
            return [];
        const parsed = JSON.parse(fs_1.default.readFileSync(filePath, 'utf-8'));
        return Array.isArray(parsed) ? parsed : [];
    }
    catch {
        return [];
    }
}
function writeLocalContacts(rows) {
    try {
        if (!fs_1.default.existsSync(LOCAL_DB_DIR))
            fs_1.default.mkdirSync(LOCAL_DB_DIR, { recursive: true });
        const filePath = path_1.default.join(LOCAL_DB_DIR, 'contacts.json');
        fs_1.default.writeFileSync(filePath, JSON.stringify(rows, null, 2), 'utf-8');
    }
    catch (err) {
        console.error('Failed to persist local contact metadata:', err);
    }
}
class CrmRepository {
    async safeSelectOrg(table, orgId) {
        const first = await database_1.supabase.from(table).select('*').eq('organizationId', orgId);
        if (!first.error)
            return first.data || [];
        if (first.error.code === '42703') {
            const fallback = await database_1.supabase.from(table).select('*');
            if (!fallback.error)
                return fallback.data || [];
        }
        throw first.error;
    }
    async safeInsertRow(table, payload) {
        const cleanPayload = { ...payload };
        for (let attempt = 0; attempt < 25; attempt++) {
            const { data: created, error } = await database_1.supabase
                .from(table)
                .insert([cleanPayload])
                .select()
                .single();
            if (!error)
                return created;
            if (error.code === 'PGRST204' && error.message) {
                const match = error.message.match(/Could not find the '([^']+)' column/);
                if (match && match[1] && match[1] in cleanPayload) {
                    delete cleanPayload[match[1]];
                    continue;
                }
            }
            throw error;
        }
        throw new Error(`Failed to insert into ${table}`);
    }
    async safeUpdateRow(table, id, orgId, payload) {
        const cleanPayload = { ...payload };
        for (let attempt = 0; attempt < 25; attempt++) {
            let query = database_1.supabase.from(table).update(cleanPayload).eq('id', id);
            if (orgId)
                query = query.eq('organizationId', orgId);
            const { data: updated, error } = await query.select().maybeSingle();
            if (!error)
                return updated;
            if (error.code === '42703' && orgId) {
                return this.safeUpdateRow(table, id, null, cleanPayload);
            }
            if (error.code === 'PGRST204' && error.message) {
                const match = error.message.match(/Could not find the '([^']+)' column/);
                if (match && match[1] && match[1] in cleanPayload) {
                    delete cleanPayload[match[1]];
                    continue;
                }
            }
            throw error;
        }
        return null;
    }
    buildMergedLead(dbRow, contactRow, localMeta) {
        const fullNameFromContact = contactRow
            ? `${contactRow.first_name || contactRow.firstName || ''} ${contactRow.last_name || contactRow.lastName || ''}`.trim()
            : '';
        const fullNameFromRow = dbRow?.name ||
            `${dbRow?.firstName || dbRow?.first_name || ''} ${dbRow?.lastName || dbRow?.last_name || ''}`.trim();
        const name = localMeta?.name || fullNameFromRow || fullNameFromContact || 'Unknown';
        const projectType = normalizeProjectType(localMeta?.projectType ||
            dbRow?.projectType ||
            dbRow?.type ||
            contactRow?.job_title ||
            '');
        const budget = localMeta?.budget ||
            dbRow?.budget ||
            (dbRow?.expected_value ? `₹${Number(dbRow.expected_value).toLocaleString('en-IN')}` : '');
        return {
            ...(localMeta || {}),
            ...(dbRow || {}),
            id: dbRow?.id || localMeta?.id,
            name,
            firstName: localMeta?.firstName || dbRow?.firstName || contactRow?.first_name || name.split(/\s+/)[0] || '',
            lastName: localMeta?.lastName || dbRow?.lastName || contactRow?.last_name || name.split(/\s+/).slice(1).join(' ') || '',
            email: localMeta?.email || dbRow?.email || contactRow?.email || '',
            phone: localMeta?.phone || dbRow?.phone || contactRow?.phone || '',
            projectType,
            budget,
            value: budget || localMeta?.value || dbRow?.value || dbRow?.expected_value || '',
            message: localMeta?.message || dbRow?.message || dbRow?.notes || '',
            source: localMeta?.source || dbRow?.source || 'Website',
            status: dbRow?.status || localMeta?.status || 'NEW',
            score: Number(localMeta?.score ?? dbRow?.score ?? dbRow?.ai_score ?? 0),
            priority: localMeta?.priority || dbRow?.priority || 'Medium',
            documentAvailable: Boolean(localMeta?.documentAvailable ?? dbRow?.documentAvailable),
            documentName: localMeta?.documentName || dbRow?.documentName || '',
            documentUrl: localMeta?.documentUrl || dbRow?.documentUrl || '',
            aiAnalysis: localMeta?.aiAnalysis || dbRow?.aiAnalysis || null,
            organizationId: localMeta?.organizationId || dbRow?.organizationId || 'default_org',
            createdAt: dbRow?.createdAt || dbRow?.created_at || localMeta?.createdAt || new Date().toISOString(),
        };
    }
    // --- LEADS ---
    async getLeads(orgId) {
        const dbLeads = await this.safeSelectOrg('leads', orgId);
        let dbContacts = [];
        try {
            const { data } = await database_1.supabase.from('contacts').select('*');
            if (Array.isArray(data))
                dbContacts = data;
        }
        catch {
            dbContacts = [];
        }
        const contactsById = new Map(dbContacts.map((c) => [c.id, c]));
        const localLeads = readLocalLeads();
        const localById = new Map(localLeads.map((l) => [l.id, l]));
        const merged = [];
        const seenIds = new Set();
        for (const row of dbLeads) {
            seenIds.add(row.id);
            const localMeta = localById.get(row.id);
            const effectiveOrg = localMeta?.organizationId || row.organizationId || 'default_org';
            if (effectiveOrg !== orgId)
                continue;
            const contactRow = row.contact_id ? contactsById.get(row.contact_id) : undefined;
            merged.push(this.buildMergedLead(row, contactRow, localMeta));
        }
        for (const local of localLeads) {
            if (!seenIds.has(local.id) && (local.organizationId || 'default_org') === orgId) {
                merged.push(this.buildMergedLead(local, undefined, local));
            }
        }
        merged.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        return merged;
    }
    async getLeadById(id, orgId) {
        const leads = await this.getLeads(orgId);
        return leads.find((l) => String(l.id) === String(id)) || null;
    }
    async createLead(data) {
        const now = new Date().toISOString();
        const fullName = String(data.name || `${data.firstName || ''} ${data.lastName || ''}`).trim() || 'Unknown';
        const parts = fullName.split(/\s+/).filter(Boolean);
        const firstName = data.firstName || parts[0] || 'Unknown';
        const lastName = data.lastName !== undefined ? data.lastName : parts.slice(1).join(' ');
        const projectType = normalizeProjectType(data.projectType || data.type || '');
        const expectedValue = parseExpectedValue(data.value, data.budget);
        const score = Number(data.score || 0);
        // 1. Store contact details in Supabase `contacts` table so client identity exists in relational DB
        let contactId = data.contact_id || null;
        if (!contactId && (data.email || data.phone || firstName)) {
            try {
                if (data.email) {
                    const { data: existingContact } = await database_1.supabase
                        .from('contacts')
                        .select('id')
                        .eq('email', String(data.email).trim().toLowerCase())
                        .maybeSingle();
                    if (existingContact?.id)
                        contactId = existingContact.id;
                }
                if (!contactId) {
                    const insertedContact = await this.safeInsertRow('contacts', {
                        first_name: firstName,
                        last_name: lastName || null,
                        email: data.email ? String(data.email).trim().toLowerCase() : null,
                        phone: data.phone || null,
                        job_title: projectType || null,
                        status: 'Active',
                    });
                    contactId = insertedContact?.id || null;
                }
            }
            catch (contactErr) {
                console.warn('Could not persist linked contact row for lead:', contactErr);
            }
        }
        // 2. Store lead in Supabase `leads` table (stripping any non-existent schema cache columns)
        const leadInsertPayload = {
            ...data,
            name: fullName,
            firstName,
            lastName,
            projectType,
            contact_id: contactId,
            source: data.source || 'Website',
            status: data.status || 'NEW',
            score,
            ai_score: score,
            expected_value: expectedValue,
            organizationId: data.organizationId || 'default_org',
        };
        let insertedLead = null;
        try {
            insertedLead = await this.safeInsertRow('leads', leadInsertPayload);
        }
        catch (leadErr) {
            console.error('Supabase leads insert failed, saving local record:', leadErr);
        }
        const finalId = insertedLead?.id || crypto_1.default.randomUUID();
        const fullRecord = {
            ...leadInsertPayload,
            id: finalId,
            createdAt: insertedLead?.createdAt || insertedLead?.created_at || now,
            updatedAt: now,
        };
        // 3. Persist complete metadata (message, budget string, projectType, document, AI analysis)
        const localLeads = readLocalLeads();
        localLeads.unshift(fullRecord);
        writeLocalLeads(localLeads);
        return this.buildMergedLead(insertedLead || fullRecord, {
            first_name: firstName,
            last_name: lastName,
            email: data.email,
            phone: data.phone,
            job_title: projectType,
        }, fullRecord);
    }
    async updateLead(id, orgId, data) {
        const cleanData = { ...data };
        if (cleanData.projectType || cleanData.type) {
            cleanData.projectType = normalizeProjectType(cleanData.projectType || cleanData.type);
            delete cleanData.type;
        }
        if (cleanData.firstName || cleanData.lastName) {
            cleanData.name = cleanData.name || `${cleanData.firstName || ''} ${cleanData.lastName || ''}`.trim();
        }
        if (cleanData.score !== undefined) {
            cleanData.ai_score = Number(cleanData.score);
        }
        if (cleanData.value !== undefined || cleanData.budget !== undefined) {
            const ev = parseExpectedValue(cleanData.value, cleanData.budget);
            if (ev !== null)
                cleanData.expected_value = ev;
        }
        await this.safeUpdateRow('leads', id, orgId, cleanData);
        const localLeads = readLocalLeads();
        const idx = localLeads.findIndex((l) => String(l.id) === String(id));
        if (idx >= 0) {
            localLeads[idx] = { ...localLeads[idx], ...cleanData, updatedAt: new Date().toISOString() };
            writeLocalLeads(localLeads);
            const contactId = localLeads[idx].contact_id;
            if (contactId && (cleanData.firstName || cleanData.lastName || cleanData.email || cleanData.phone || cleanData.projectType)) {
                try {
                    await this.safeUpdateRow('contacts', contactId, null, {
                        ...(cleanData.firstName ? { first_name: cleanData.firstName } : {}),
                        ...(cleanData.lastName !== undefined ? { last_name: cleanData.lastName } : {}),
                        ...(cleanData.email ? { email: cleanData.email } : {}),
                        ...(cleanData.phone ? { phone: cleanData.phone } : {}),
                        ...(cleanData.projectType ? { job_title: cleanData.projectType } : {}),
                    });
                }
                catch {
                    // ignore contact sync failure
                }
            }
        }
        else {
            localLeads.unshift({ id, organizationId: orgId, ...cleanData, updatedAt: new Date().toISOString() });
            writeLocalLeads(localLeads);
        }
    }
    async deleteLead(id, orgId) {
        const first = await database_1.supabase
            .from('leads')
            .delete()
            .eq('id', id)
            .eq('organizationId', orgId);
        if (first.error && first.error.code === '42703') {
            const fallback = await database_1.supabase.from('leads').delete().eq('id', id);
            if (fallback.error)
                throw fallback.error;
        }
        else if (first.error) {
            throw first.error;
        }
        const localLeads = readLocalLeads();
        writeLocalLeads(localLeads.filter((l) => String(l.id) !== String(id)));
    }
    // --- COMPANIES ---
    async getCompanies(orgId) {
        return (await this.safeSelectOrg('companies', orgId));
    }
    async createCompany(data) {
        const { data: newCompany, error } = await database_1.supabase
            .from('companies')
            .insert([data])
            .select()
            .single();
        if (error)
            throw error;
        return newCompany;
    }
    async updateCompany(id, orgId, data) {
        const { error } = await database_1.supabase
            .from('companies')
            .update(data)
            .eq('id', id)
            .eq('organizationId', orgId);
        if (error)
            throw error;
    }
    async deleteCompany(id, orgId) {
        const { error } = await database_1.supabase
            .from('companies')
            .delete()
            .eq('id', id)
            .eq('organizationId', orgId);
        if (error)
            throw error;
    }
    // --- CONTACTS ---
    async getContacts(orgId) {
        const dbContacts = await this.safeSelectOrg('contacts', orgId);
        const localContacts = readLocalContacts();
        const localById = new Map(localContacts.map((lc) => [String(lc.id), lc]));
        const leads = await this.getLeads(orgId).catch(() => []);
        const leadsByContactId = new Map();
        const leadsByEmail = new Map();
        for (const l of leads) {
            if (l.contact_id)
                leadsByContactId.set(String(l.contact_id), l);
            if (l.email)
                leadsByEmail.set(String(l.email).trim().toLowerCase(), l);
        }
        const seenIds = new Set();
        const buildContactRecord = (c, localMeta) => {
            const emailKey = String(c.email || localMeta?.email || '').trim().toLowerCase();
            const matchedLead = leadsByContactId.get(String(c.id)) || (emailKey ? leadsByEmail.get(emailKey) : undefined);
            const firstName = c.firstName || c.first_name || localMeta?.firstName || matchedLead?.firstName || '';
            const lastName = c.lastName ?? c.last_name ?? localMeta?.lastName ?? matchedLead?.lastName ?? '';
            const fullName = `${firstName} ${lastName}`.trim() || localMeta?.name || matchedLead?.name || c.email || 'Unknown';
            const serviceDomain = normalizeProjectType(localMeta?.serviceDomain || matchedLead?.projectType || c.serviceDomain || c.job_title || c.company || '');
            const description = localMeta?.message !== undefined
                ? localMeta.message
                : (matchedLead?.message || c.message || c.title || '');
            const rawDate = localMeta?.scheduledDate !== undefined
                ? localMeta.scheduledDate
                : (matchedLead?.next_follow_up || c.scheduledDate || c.created_at || c.createdAt || matchedLead?.createdAt || null);
            return {
                ...localMeta,
                ...c,
                id: c.id,
                firstName: firstName || fullName.split(' ')[0] || '',
                lastName,
                name: fullName,
                email: c.email || localMeta?.email || matchedLead?.email || '',
                phone: c.phone || localMeta?.phone || matchedLead?.phone || '',
                alternatePhone: localMeta?.alternatePhone || c.alternatePhone || '',
                company: localMeta?.company || c.company || matchedLead?.company || '',
                serviceDomain: serviceDomain || '-',
                domain: localMeta?.domain || c.domain || '',
                category: localMeta?.category || c.category || (matchedLead ? 'Lead Prospect' : 'Client Inquiry'),
                message: description || '-',
                requirements: localMeta?.requirements || matchedLead?.requirements || '',
                notes: localMeta?.notes || c.notes || '',
                scheduledDate: rawDate,
                followUpDate: localMeta?.followUpDate || '',
                followUpTime: localMeta?.followUpTime || '',
                followUpNotes: localMeta?.followUpNotes || '',
                followUpStatus: localMeta?.followUpStatus || undefined,
                followUpHistory: Array.isArray(localMeta?.followUpHistory) ? localMeta.followUpHistory : [],
                assigned: localMeta?.assigned || matchedLead?.assigned || '',
                budget: matchedLead?.budget || localMeta?.budget || '',
                source: localMeta?.source || matchedLead?.source || 'CRM',
                documentName: matchedLead?.documentName || localMeta?.documentName || '',
                documentUrl: matchedLead?.documentUrl || localMeta?.documentUrl || '',
                status: localMeta?.status || c.status || 'Active',
                history: Array.isArray(localMeta?.history) ? localMeta.history : [],
                convertedClientId: localMeta?.convertedClientId || undefined,
                convertedLeadId: localMeta?.convertedLeadId || matchedLead?.id || undefined,
                createdAt: c.created_at || c.createdAt || localMeta?.createdAt || matchedLead?.createdAt
            };
        };
        const enriched = [];
        for (const c of dbContacts || []) {
            seenIds.add(String(c.id));
            enriched.push(buildContactRecord(c, localById.get(String(c.id))));
        }
        for (const lc of localContacts) {
            if (!seenIds.has(String(lc.id)) && (!lc.organizationId || lc.organizationId === orgId)) {
                enriched.push(buildContactRecord(lc, lc));
            }
        }
        enriched.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
        return enriched;
    }
    async createContact(data) {
        const now = new Date().toISOString();
        const firstName = data.firstName || data.first_name || String(data.name || '').trim().split(/\s+/)[0] || 'Unknown';
        const lastName = data.lastName ?? data.last_name ?? String(data.name || '').trim().split(/\s+/).slice(1).join(' ');
        const payload = {
            first_name: firstName,
            last_name: lastName || null,
            email: data.email ? String(data.email).trim().toLowerCase() : null,
            phone: data.phone || null,
            job_title: data.serviceDomain || data.title || data.job_title || null,
            status: data.status || 'Active',
        };
        let created = null;
        try {
            created = await this.safeInsertRow('contacts', payload);
        }
        catch (err) {
            console.warn('Supabase contacts insert fallback to local:', err);
        }
        const id = created?.id || crypto_1.default.randomUUID();
        const localRecord = {
            id,
            organizationId: data.organizationId || 'default_org',
            firstName,
            lastName,
            name: `${firstName} ${lastName}`.trim(),
            email: payload.email || '',
            phone: data.phone || '',
            alternatePhone: data.alternatePhone || '',
            company: data.company || '',
            serviceDomain: normalizeProjectType(data.serviceDomain || data.title || data.job_title || '') || '-',
            domain: data.domain || '',
            category: data.category || 'Client Inquiry',
            message: data.message || '',
            requirements: data.requirements || '',
            notes: data.notes || '',
            scheduledDate: data.scheduledDate || null,
            followUpDate: data.followUpDate || '',
            followUpTime: data.followUpTime || '',
            followUpNotes: data.followUpNotes || '',
            followUpStatus: data.followUpStatus || undefined,
            followUpHistory: Array.isArray(data.followUpHistory) ? data.followUpHistory : [],
            assigned: data.assigned || '',
            source: data.source || 'BMS',
            status: payload.status,
            history: Array.isArray(data.history)
                ? data.history
                : [{ id: `ch-${Date.now()}`, action: 'Contact Created', details: `Created contact "${firstName} ${lastName}".`.trim(), timestamp: now }],
            createdAt: created?.created_at || created?.createdAt || now,
        };
        const localContacts = readLocalContacts();
        localContacts.unshift(localRecord);
        writeLocalContacts(localContacts);
        return {
            ...localRecord,
            ...(created || {}),
            id,
            firstName,
            lastName,
            name: localRecord.name,
            serviceDomain: localRecord.serviceDomain,
            message: localRecord.message || '-',
        };
    }
    async updateContact(id, orgId, data) {
        const payload = {};
        if (data.firstName !== undefined || data.first_name !== undefined)
            payload.first_name = data.firstName ?? data.first_name;
        if (data.lastName !== undefined || data.last_name !== undefined)
            payload.last_name = (data.lastName ?? data.last_name) || null;
        if (data.email !== undefined)
            payload.email = String(data.email).trim().toLowerCase();
        if (data.phone !== undefined)
            payload.phone = data.phone || null;
        if (data.serviceDomain !== undefined || data.title !== undefined || data.job_title !== undefined) {
            payload.job_title = data.serviceDomain ?? data.title ?? data.job_title;
        }
        if (data.status !== undefined)
            payload.status = data.status;
        if (Object.keys(payload).length > 0) {
            try {
                await this.safeUpdateRow('contacts', id, orgId, payload);
            }
            catch (err) {
                console.warn('Supabase contacts update fallback to local:', err);
            }
        }
        const localContacts = readLocalContacts();
        const idx = localContacts.findIndex((c) => String(c.id) === String(id));
        const existing = idx >= 0 ? localContacts[idx] : { id, organizationId: orgId };
        const updatedMeta = {
            ...existing,
            ...data,
            id,
            updatedAt: new Date().toISOString(),
        };
        if (updatedMeta.serviceDomain) {
            updatedMeta.serviceDomain = normalizeProjectType(updatedMeta.serviceDomain);
        }
        if (idx >= 0) {
            localContacts[idx] = updatedMeta;
        }
        else {
            localContacts.unshift(updatedMeta);
        }
        writeLocalContacts(localContacts);
    }
    async deleteContact(id, orgId) {
        try {
            await database_1.supabase.from('leads').update({ contact_id: null }).eq('contact_id', id);
        }
        catch { /* ignore if no linked leads */ }
        const first = await database_1.supabase
            .from('contacts')
            .delete()
            .eq('id', id)
            .eq('organizationId', orgId);
        if (first.error && first.error.code === '42703') {
            const fallback = await database_1.supabase.from('contacts').delete().eq('id', id);
            if (fallback.error)
                throw fallback.error;
        }
        else if (first.error) {
            throw first.error;
        }
        const localContacts = readLocalContacts().filter((c) => String(c.id) !== String(id));
        writeLocalContacts(localContacts);
    }
    // --- DEALS ---
    async getDeals(orgId) {
        return (await this.safeSelectOrg('deals', orgId));
    }
    async createDeal(data) {
        const { data: newDeal, error } = await database_1.supabase
            .from('deals')
            .insert([data])
            .select()
            .single();
        if (error)
            throw error;
        return newDeal;
    }
    async updateDeal(id, orgId, data) {
        const { error } = await database_1.supabase
            .from('deals')
            .update(data)
            .eq('id', id)
            .eq('organizationId', orgId);
        if (error)
            throw error;
    }
    async deleteDeal(id, orgId) {
        const { error } = await database_1.supabase
            .from('deals')
            .delete()
            .eq('id', id)
            .eq('organizationId', orgId);
        if (error)
            throw error;
    }
}
exports.CrmRepository = CrmRepository;
exports.crmRepository = new CrmRepository();
