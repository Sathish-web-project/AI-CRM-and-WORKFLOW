"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.enterpriseRepository = exports.EnterpriseRepository = exports.DEFAULT_DESIGNATIONS_SEED = exports.DEFAULT_ROLE_MATRIX_SEED = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const crypto_1 = __importDefault(require("crypto"));
const database_1 = require("../config/database");
const LOCAL_DB_DIR = path_1.default.join(process.cwd(), '.local-db');
function ensureLocalDir() {
    if (!fs_1.default.existsSync(LOCAL_DB_DIR)) {
        fs_1.default.mkdirSync(LOCAL_DB_DIR, { recursive: true });
    }
}
function readLocalTable(table) {
    ensureLocalDir();
    const filePath = path_1.default.join(LOCAL_DB_DIR, `${table}.json`);
    if (!fs_1.default.existsSync(filePath))
        return [];
    try {
        const raw = fs_1.default.readFileSync(filePath, 'utf-8');
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    }
    catch {
        return [];
    }
}
function writeLocalTable(table, rows) {
    ensureLocalDir();
    const filePath = path_1.default.join(LOCAL_DB_DIR, `${table}.json`);
    fs_1.default.writeFileSync(filePath, JSON.stringify(rows, null, 2), 'utf-8');
}
function isMissingTableError(error) {
    if (!error)
        return false;
    const code = String(error.code || '');
    const msg = String(error.message || '').toLowerCase();
    return (code === '42P01' ||
        code === 'PGRST205' ||
        msg.includes('does not exist') ||
        msg.includes('could not find the table') ||
        msg.includes('schema cache'));
}
exports.DEFAULT_ROLE_MATRIX_SEED = [
    {
        name: 'Super Admin',
        description: 'Complete system access across all CRM, Finance, HR and Security modules',
        roleType: 'System',
        status: 'Active',
        permissions: {
            Leads: { view: true, create: true, edit: true, delete: true, approve: true },
            Contacts: { view: true, create: true, edit: true, delete: true, approve: true },
            Meetings: { view: true, create: true, edit: true, delete: true, approve: true },
            Tasks: { view: true, create: true, edit: true, delete: true, approve: true },
            Projects: { view: true, create: true, edit: true, delete: true, approve: true },
            Expenses: { view: true, create: true, edit: true, delete: true, approve: true },
            Invoice: { view: true, create: true, edit: true, delete: true, approve: true },
            Payment: { view: true, create: true, edit: true, delete: true, approve: true },
            'Team Management': { view: true, create: true, edit: true, delete: true, approve: true },
            Designation: { view: true, create: true, edit: true, delete: true, approve: true },
            'Roles & Permission': { view: true, create: true, edit: true, delete: true, approve: true },
            Users: { view: true, create: true, edit: true, delete: true, approve: true },
            Settings: { view: true, create: true, edit: true, delete: true, approve: true }
        }
    },
    {
        name: 'Admin',
        description: 'Manage CRM operations, finances, teams and user accounts',
        roleType: 'System',
        status: 'Active',
        permissions: {
            Leads: { view: true, create: true, edit: true, delete: true, approve: false },
            Contacts: { view: true, create: true, edit: true, delete: true, approve: false },
            Meetings: { view: true, create: true, edit: true, delete: true, approve: false },
            Tasks: { view: true, create: true, edit: true, delete: true, approve: false },
            Projects: { view: true, create: true, edit: true, delete: true, approve: false },
            Expenses: { view: true, create: true, edit: true, delete: false, approve: true },
            Invoice: { view: true, create: true, edit: true, delete: false, approve: true },
            Payment: { view: true, create: true, edit: true, delete: false, approve: true },
            'Team Management': { view: true, create: true, edit: true, delete: false, approve: false },
            Designation: { view: true, create: true, edit: true, delete: false, approve: false },
            'Roles & Permission': { view: true, create: true, edit: true, delete: false, approve: false },
            Users: { view: true, create: true, edit: true, delete: true, approve: false },
            Settings: { view: true, create: false, edit: true, delete: false, approve: false }
        }
    },
    {
        name: 'Manager',
        description: 'Manage team and projects with expense approval',
        roleType: 'System',
        status: 'Active',
        permissions: {
            Leads: { view: true, create: true, edit: true, delete: false, approve: false },
            Contacts: { view: true, create: true, edit: true, delete: false, approve: false },
            Meetings: { view: true, create: true, edit: true, delete: false, approve: false },
            Tasks: { view: true, create: true, edit: true, delete: true, approve: true },
            Projects: { view: true, create: true, edit: true, delete: false, approve: true },
            Expenses: { view: true, create: true, edit: true, delete: false, approve: true },
            Invoice: { view: true, create: false, edit: false, delete: false, approve: false },
            Payment: { view: true, create: false, edit: false, delete: false, approve: false },
            'Team Management': { view: true, create: false, edit: true, delete: false, approve: false },
            Designation: { view: true, create: false, edit: false, delete: false, approve: false },
            'Roles & Permission': { view: false, create: false, edit: false, delete: false, approve: false },
            Users: { view: true, create: false, edit: false, delete: false, approve: false },
            Settings: { view: true, create: false, edit: false, delete: false, approve: false }
        }
    },
    {
        name: 'Sales Executive',
        description: 'Manage leads, contacts, meetings and proposals',
        roleType: 'System',
        status: 'Active',
        permissions: {
            Leads: { view: true, create: true, edit: true, delete: false, approve: false },
            Contacts: { view: true, create: true, edit: true, delete: false, approve: false },
            Meetings: { view: true, create: true, edit: true, delete: false, approve: false },
            Tasks: { view: true, create: true, edit: true, delete: false, approve: false },
            Projects: { view: true, create: false, edit: false, delete: false, approve: false },
            Expenses: { view: true, create: true, edit: false, delete: false, approve: false },
            Invoice: { view: true, create: true, edit: false, delete: false, approve: false },
            Payment: { view: true, create: false, edit: false, delete: false, approve: false },
            'Team Management': { view: false, create: false, edit: false, delete: false, approve: false },
            Designation: { view: false, create: false, edit: false, delete: false, approve: false },
            'Roles & Permission': { view: false, create: false, edit: false, delete: false, approve: false },
            Users: { view: false, create: false, edit: false, delete: false, approve: false },
            Settings: { view: false, create: false, edit: false, delete: false, approve: false }
        }
    },
    {
        name: 'Project Manager',
        description: 'Manage assigned projects, milestones and team tasks',
        roleType: 'System',
        status: 'Active',
        permissions: {
            Leads: { view: true, create: false, edit: false, delete: false, approve: false },
            Contacts: { view: true, create: true, edit: true, delete: false, approve: false },
            Meetings: { view: true, create: true, edit: true, delete: false, approve: false },
            Tasks: { view: true, create: true, edit: true, delete: true, approve: true },
            Projects: { view: true, create: true, edit: true, delete: false, approve: true },
            Expenses: { view: true, create: true, edit: true, delete: false, approve: true },
            Invoice: { view: true, create: true, edit: false, delete: false, approve: false },
            Payment: { view: true, create: false, edit: false, delete: false, approve: false },
            'Team Management': { view: true, create: false, edit: false, delete: false, approve: false },
            Designation: { view: true, create: false, edit: false, delete: false, approve: false },
            'Roles & Permission': { view: false, create: false, edit: false, delete: false, approve: false },
            Users: { view: false, create: false, edit: false, delete: false, approve: false },
            Settings: { view: false, create: false, edit: false, delete: false, approve: false }
        }
    },
    {
        name: 'Developer',
        description: 'Manage assigned tasks and project engineering deliverables',
        roleType: 'System',
        status: 'Active',
        permissions: {
            Leads: { view: false, create: false, edit: false, delete: false, approve: false },
            Contacts: { view: false, create: false, edit: false, delete: false, approve: false },
            Meetings: { view: true, create: false, edit: false, delete: false, approve: false },
            Tasks: { view: true, create: true, edit: true, delete: false, approve: false },
            Projects: { view: true, create: false, edit: true, delete: false, approve: false },
            Expenses: { view: true, create: true, edit: false, delete: false, approve: false },
            Invoice: { view: false, create: false, edit: false, delete: false, approve: false },
            Payment: { view: false, create: false, edit: false, delete: false, approve: false },
            'Team Management': { view: true, create: false, edit: false, delete: false, approve: false },
            Designation: { view: false, create: false, edit: false, delete: false, approve: false },
            'Roles & Permission': { view: false, create: false, edit: false, delete: false, approve: false },
            Users: { view: false, create: false, edit: false, delete: false, approve: false },
            Settings: { view: false, create: false, edit: false, delete: false, approve: false }
        }
    },
    {
        name: 'Accountant',
        description: 'Manage expenses, invoices and client payments',
        roleType: 'System',
        status: 'Active',
        permissions: {
            Leads: { view: false, create: false, edit: false, delete: false, approve: false },
            Contacts: { view: true, create: false, edit: false, delete: false, approve: false },
            Meetings: { view: true, create: false, edit: false, delete: false, approve: false },
            Tasks: { view: true, create: false, edit: false, delete: false, approve: false },
            Projects: { view: true, create: false, edit: false, delete: false, approve: false },
            Expenses: { view: true, create: true, edit: true, delete: false, approve: true },
            Invoice: { view: true, create: true, edit: true, delete: false, approve: true },
            Payment: { view: true, create: true, edit: true, delete: false, approve: true },
            'Team Management': { view: true, create: false, edit: false, delete: false, approve: false },
            Designation: { view: false, create: false, edit: false, delete: false, approve: false },
            'Roles & Permission': { view: false, create: false, edit: false, delete: false, approve: false },
            Users: { view: false, create: false, edit: false, delete: false, approve: false },
            Settings: { view: false, create: false, edit: false, delete: false, approve: false }
        }
    },
    {
        name: 'HR Manager',
        description: 'Manage employee profiles, designations, attendance and leave',
        roleType: 'System',
        status: 'Active',
        permissions: {
            Leads: { view: false, create: false, edit: false, delete: false, approve: false },
            Contacts: { view: false, create: false, edit: false, delete: false, approve: false },
            Meetings: { view: true, create: true, edit: true, delete: false, approve: false },
            Tasks: { view: true, create: true, edit: true, delete: false, approve: false },
            Projects: { view: true, create: false, edit: false, delete: false, approve: false },
            Expenses: { view: true, create: true, edit: false, delete: false, approve: true },
            Invoice: { view: false, create: false, edit: false, delete: false, approve: false },
            Payment: { view: false, create: false, edit: false, delete: false, approve: false },
            'Team Management': { view: true, create: true, edit: true, delete: true, approve: true },
            Designation: { view: true, create: true, edit: true, delete: true, approve: false },
            'Roles & Permission': { view: true, create: false, edit: false, delete: false, approve: false },
            Users: { view: true, create: true, edit: true, delete: false, approve: false },
            Settings: { view: false, create: false, edit: false, delete: false, approve: false }
        }
    },
    {
        name: 'Employee',
        description: 'Access assigned work, meetings and personal expense claims',
        roleType: 'System',
        status: 'Active',
        permissions: {
            Leads: { view: false, create: false, edit: false, delete: false, approve: false },
            Contacts: { view: true, create: false, edit: false, delete: false, approve: false },
            Meetings: { view: true, create: true, edit: false, delete: false, approve: false },
            Tasks: { view: true, create: true, edit: true, delete: false, approve: false },
            Projects: { view: true, create: false, edit: false, delete: false, approve: false },
            Expenses: { view: true, create: true, edit: false, delete: false, approve: false },
            Invoice: { view: false, create: false, edit: false, delete: false, approve: false },
            Payment: { view: false, create: false, edit: false, delete: false, approve: false },
            'Team Management': { view: true, create: false, edit: false, delete: false, approve: false },
            Designation: { view: true, create: false, edit: false, delete: false, approve: false },
            'Roles & Permission': { view: false, create: false, edit: false, delete: false, approve: false },
            Users: { view: false, create: false, edit: false, delete: false, approve: false },
            Settings: { view: false, create: false, edit: false, delete: false, approve: false }
        }
    }
];
exports.DEFAULT_DESIGNATIONS_SEED = [
    { designationCode: 'DES-101', name: 'Junior Developer', department: 'Development', description: 'Implements UI and API features under technical guidance', reportingTo: 'Senior Developer', level: 'Junior', status: 'Active' },
    { designationCode: 'DES-102', name: 'Senior Developer', department: 'Development', description: 'Designs scalable services, mentors juniors, reviews code', reportingTo: 'Technical Lead', level: 'Senior', status: 'Active' },
    { designationCode: 'DES-103', name: 'Technical Lead', department: 'Development', description: 'Owns architecture, release quality and engineering delivery', reportingTo: 'Project Manager', level: 'Lead', status: 'Active' },
    { designationCode: 'DES-104', name: 'UI/UX Designer', department: 'Design', description: 'Creates user flows, wireframes and interactive design systems', reportingTo: 'Project Manager', level: 'Mid-Level', status: 'Active' },
    { designationCode: 'DES-105', name: 'Digital Marketing Executive', department: 'Marketing', description: 'Runs campaigns, SEO, and lead generation funnels', reportingTo: 'Sales Manager', level: 'Mid-Level', status: 'Active' },
    { designationCode: 'DES-106', name: 'Sales Manager', department: 'Sales', description: 'Leads client acquisition, pipeline targets and deal closures', reportingTo: 'Admin', level: 'Head', status: 'Active' },
    { designationCode: 'DES-107', name: 'Accountant', department: 'Finance', description: 'Manages invoicing, GST compliance, expense audits & payouts', reportingTo: 'Admin', level: 'Senior', status: 'Active' },
    { designationCode: 'DES-108', name: 'HR Manager', department: 'HR', description: 'Handles hiring, onboarding, attendance and team culture', reportingTo: 'Admin', level: 'Head', status: 'Active' },
    { designationCode: 'DES-109', name: 'Project Manager', department: 'Management', description: 'Coordinates delivery timelines, budgets and client comms', reportingTo: 'Admin', level: 'Lead', status: 'Active' }
];
class EnterpriseRepository {
    async list(table, orderBy = 'createdAt') {
        const localRows = readLocalTable(table);
        const mergeRows = (remoteRows) => {
            if (localRows.length === 0)
                return remoteRows;
            if (remoteRows.length === 0)
                return localRows;
            const byId = new Map();
            remoteRows.forEach((r) => byId.set(String(r.id), r));
            localRows.forEach((r) => {
                const key = String(r.id);
                const existing = byId.get(key);
                byId.set(key, existing ? { ...existing, ...r } : r);
            });
            return Array.from(byId.values()).sort((a, b) => String(b[orderBy] || b.createdAt || '').localeCompare(String(a[orderBy] || a.createdAt || '')));
        };
        try {
            const { data, error } = await database_1.supabase
                .from(table)
                .select('*')
                .order(orderBy, { ascending: false });
            if (error) {
                if (error.code === '42703') {
                    const second = await database_1.supabase.from(table).select('*').order('created_at', { ascending: false });
                    if (!second.error)
                        return mergeRows(second.data || []);
                    const third = await database_1.supabase.from(table).select('*');
                    if (!third.error)
                        return mergeRows(third.data || []);
                }
                if (isMissingTableError(error)) {
                    return localRows;
                }
                throw error;
            }
            return mergeRows(data || []);
        }
        catch {
            return localRows;
        }
    }
    async getById(table, id) {
        const localMatch = readLocalTable(table).find((r) => String(r.id) === String(id)) || null;
        try {
            const { data, error } = await database_1.supabase
                .from(table)
                .select('*')
                .eq('id', id)
                .maybeSingle();
            if (error) {
                if (isMissingTableError(error)) {
                    return localMatch;
                }
                throw error;
            }
            if (data && localMatch)
                return { ...data, ...localMatch };
            return localMatch || data;
        }
        catch {
            return localMatch;
        }
    }
    async insert(table, payload) {
        const now = new Date().toISOString();
        const record = {
            id: payload.id || crypto_1.default.randomUUID(),
            ...payload,
            createdAt: payload.createdAt || now,
            updatedAt: now
        };
        try {
            const cleanPayload = { ...record };
            for (let attempt = 0; attempt < 25; attempt++) {
                const { data, error } = await database_1.supabase
                    .from(table)
                    .insert([cleanPayload])
                    .select()
                    .single();
                if (!error)
                    return { ...record, ...data };
                if (isMissingTableError(error)) {
                    const rows = readLocalTable(table);
                    rows.unshift(record);
                    writeLocalTable(table, rows);
                    return record;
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
        }
        catch (err) {
            const rows = readLocalTable(table);
            rows.unshift(record);
            writeLocalTable(table, rows);
            return record;
        }
        return record;
    }
    async update(table, id, payload) {
        const now = new Date().toISOString();
        const updateData = { ...payload, updatedAt: now };
        const localRows = readLocalTable(table);
        const localIdx = localRows.findIndex((r) => String(r.id) === String(id));
        let updatedLocal = null;
        if (localIdx !== -1) {
            localRows[localIdx] = { ...localRows[localIdx], ...updateData };
            writeLocalTable(table, localRows);
            updatedLocal = localRows[localIdx];
        }
        try {
            const cleanPayload = { ...updateData };
            for (let attempt = 0; attempt < 25; attempt++) {
                const { data, error } = await database_1.supabase
                    .from(table)
                    .update(cleanPayload)
                    .eq('id', id)
                    .select()
                    .single();
                if (!error)
                    return { ...updateData, ...data, ...(updatedLocal || {}) };
                if (isMissingTableError(error)) {
                    return updatedLocal;
                }
                if (error.code === 'PGRST204' && error.message) {
                    const match = error.message.match(/Could not find the '([^']+)' column/);
                    if (match && match[1] && match[1] in cleanPayload) {
                        delete cleanPayload[match[1]];
                        continue;
                    }
                }
                if (updatedLocal)
                    return updatedLocal;
                throw error;
            }
        }
        catch {
            return updatedLocal;
        }
        return updatedLocal;
    }
    async remove(table, id) {
        try {
            const { error } = await database_1.supabase.from(table).delete().eq('id', id);
            if (error && !isMissingTableError(error)) {
                throw error;
            }
        }
        catch {
            // also clean local fallback below
        }
        const rows = readLocalTable(table);
        const filtered = rows.filter((r) => String(r.id) !== String(id));
        if (filtered.length !== rows.length) {
            writeLocalTable(table, filtered);
        }
    }
    async ensureSeededRoles() {
        let existing = await this.list('roles');
        if (existing.length === 0) {
            for (const roleSeed of exports.DEFAULT_ROLE_MATRIX_SEED) {
                await this.insert('roles', {
                    ...roleSeed,
                    assignedUsers: [],
                    history: [{ id: `hist-${Date.now()}`, action: 'System Role Initialized', details: roleSeed.name, actor: 'System', timestamp: new Date().toISOString() }]
                });
            }
            existing = await this.list('roles');
        }
        return existing;
    }
    async ensureSeededDesignations() {
        let existing = await this.list('designations');
        if (existing.length === 0) {
            for (const des of exports.DEFAULT_DESIGNATIONS_SEED) {
                await this.insert('designations', {
                    ...des,
                    history: [{ id: `hist-${Date.now()}`, action: 'Designation Created', details: `${des.name} (${des.department})`, actor: 'System', timestamp: new Date().toISOString() }]
                });
            }
            existing = await this.list('designations');
        }
        return existing;
    }
    async logAccess(entry) {
        try {
            await this.insert('access_logs', {
                actor: entry.actor || 'System',
                role: entry.role || 'ADMIN',
                module: entry.module,
                action: entry.action,
                target: entry.target || '',
                details: entry.details || '',
                status: entry.status || 'Allowed',
                organizationId: entry.organizationId || 'default_org'
            });
        }
        catch {
            // Never crash callers on audit logging
        }
    }
}
exports.EnterpriseRepository = EnterpriseRepository;
exports.enterpriseRepository = new EnterpriseRepository();
