"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.workRepository = exports.WorkRepository = void 0;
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
function readLocalWorkTable(table) {
    ensureLocalDir();
    const filePath = path_1.default.join(LOCAL_DB_DIR, `${table}.json`);
    if (!fs_1.default.existsSync(filePath))
        return [];
    try {
        const parsed = JSON.parse(fs_1.default.readFileSync(filePath, 'utf-8'));
        return Array.isArray(parsed) ? parsed : [];
    }
    catch {
        return [];
    }
}
function writeLocalWorkTable(table, rows) {
    ensureLocalDir();
    const filePath = path_1.default.join(LOCAL_DB_DIR, `${table}.json`);
    fs_1.default.writeFileSync(filePath, JSON.stringify(rows, null, 2), 'utf-8');
}
class WorkRepository {
    async safeInsert(table, payload) {
        const cleanPayload = { ...payload };
        try {
            for (let attempt = 0; attempt < 25; attempt++) {
                const { data: newData, error } = await database_1.supabase
                    .from(table)
                    .insert([cleanPayload])
                    .select()
                    .single();
                if (!error)
                    return { ...payload, ...newData };
                // Handle missing extended column gracefully (PGRST204)
                if (error.code === 'PGRST204' && error.message) {
                    const match = error.message.match(/Could not find the '([^']+)' column/);
                    if (match && match[1] && match[1] in cleanPayload) {
                        delete cleanPayload[match[1]];
                        continue;
                    }
                }
                break;
            }
        }
        catch {
            // Fallback to local JSON store below
        }
        const localRecord = { id: payload.id || crypto_1.default.randomUUID(), ...payload };
        const rows = readLocalWorkTable(table);
        rows.unshift(localRecord);
        writeLocalWorkTable(table, rows);
        return localRecord;
    }
    async safeUpdate(table, id, payload) {
        const localRows = readLocalWorkTable(table);
        const localIdx = localRows.findIndex((r) => String(r.id) === String(id));
        if (localIdx !== -1) {
            localRows[localIdx] = { ...localRows[localIdx], ...payload };
            writeLocalWorkTable(table, localRows);
            return localRows[localIdx];
        }
        const cleanPayload = { ...payload };
        try {
            for (let attempt = 0; attempt < 25; attempt++) {
                const { data: updatedData, error } = await database_1.supabase
                    .from(table)
                    .update(cleanPayload)
                    .eq('id', id)
                    .select()
                    .single();
                if (!error)
                    return { ...payload, ...updatedData };
                if (error.code === 'PGRST204' && error.message) {
                    const match = error.message.match(/Could not find the '([^']+)' column/);
                    if (match && match[1] && match[1] in cleanPayload) {
                        delete cleanPayload[match[1]];
                        continue;
                    }
                }
                break;
            }
        }
        catch {
            // Fallback below
        }
        const updatedLocal = { id, ...payload };
        localRows.unshift(updatedLocal);
        writeLocalWorkTable(table, localRows);
        return updatedLocal;
    }
    async safeGetById(table, id) {
        const localMatch = readLocalWorkTable(table).find((r) => String(r.id) === String(id));
        if (localMatch)
            return localMatch;
        try {
            const { data, error } = await database_1.supabase.from(table).select('*').eq('id', id).maybeSingle();
            if (!error && data)
                return data;
        }
        catch {
            // ignore
        }
        return null;
    }
    async safeDelete(table, id) {
        const localRows = readLocalWorkTable(table);
        const filtered = localRows.filter((r) => String(r.id) !== String(id));
        if (filtered.length !== localRows.length) {
            writeLocalWorkTable(table, filtered);
        }
        try {
            await database_1.supabase.from(table).delete().eq('id', id);
        }
        catch {
            // ignore RLS / missing table on fallback rows
        }
    }
    // Tasks
    computeIsOverdue(task) {
        const status = String(task.status || 'To Do');
        if (status === 'Completed' || status.toLowerCase() === 'completed')
            return false;
        if (!task.dueDate)
            return false;
        const dueStr = typeof task.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(task.dueDate)
            ? `${task.dueDate}T23:59:59`
            : task.dueDate;
        const due = new Date(dueStr);
        if (Number.isNaN(due.getTime()))
            return false;
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        return due < todayStart;
    }
    async safeSelectAll(table) {
        const localRows = readLocalWorkTable(table);
        let remoteRows = [];
        try {
            const first = await database_1.supabase.from(table).select('*').order('createdAt', { ascending: false });
            if (!first.error) {
                remoteRows = first.data || [];
            }
            else if (first.error.code === '42703') {
                const second = await database_1.supabase.from(table).select('*').order('created_at', { ascending: false });
                if (!second.error) {
                    remoteRows = second.data || [];
                }
                else {
                    const third = await database_1.supabase.from(table).select('*');
                    if (!third.error)
                        remoteRows = third.data || [];
                }
            }
        }
        catch {
            // use local fallback cleanly
        }
        const byId = new Map();
        for (const r of remoteRows)
            byId.set(String(r.id), r);
        for (const l of localRows)
            byId.set(String(l.id), l);
        return Array.from(byId.values()).sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    }
    async getTasks() {
        const data = await this.safeSelectAll('tasks');
        return (data || []).map((t) => ({
            ...t,
            isOverdue: this.computeIsOverdue(t)
        }));
    }
    async getTaskById(id) {
        const data = await this.safeGetById('tasks', id);
        return data ? { ...data, isOverdue: this.computeIsOverdue(data) } : null;
    }
    async createTask(data) {
        const now = new Date().toISOString();
        const isOverdue = this.computeIsOverdue(data);
        const initialHistory = Array.isArray(data.history) && data.history.length > 0
            ? data.history
            : [{ action: 'Task created', details: `Status: ${data.status || 'To Do'} • Priority: ${data.priority || 'Medium'}`, timestamp: now }];
        const saved = await this.safeInsert('tasks', {
            ...data,
            isOverdue,
            history: initialHistory,
            createdAt: now,
            updatedAt: now
        });
        return { ...saved, isOverdue };
    }
    async updateTask(id, data) {
        const existing = await this.getTaskById(id);
        const merged = { ...(existing || {}), ...data };
        const isOverdue = this.computeIsOverdue(merged);
        const updated = await this.safeUpdate('tasks', id, {
            ...data,
            isOverdue,
            updatedAt: new Date().toISOString()
        });
        return { ...updated, isOverdue };
    }
    async deleteTask(id) {
        await this.safeDelete('tasks', id);
    }
    // Meetings
    async getMeetings() {
        return this.safeSelectAll('meetings');
    }
    async getMeetingById(id) {
        return this.safeGetById('meetings', id);
    }
    async createMeeting(data) {
        const now = new Date().toISOString();
        const initialHistory = Array.isArray(data.history) && data.history.length > 0
            ? data.history
            : [{ action: 'Meeting scheduled', details: `Status: ${data.status || 'Scheduled'}`, timestamp: now }];
        return this.safeInsert('meetings', {
            ...data,
            history: initialHistory,
            createdAt: now,
            updatedAt: now
        });
    }
    async updateMeeting(id, data) {
        return this.safeUpdate('meetings', id, {
            ...data,
            updatedAt: new Date().toISOString()
        });
    }
    async deleteMeeting(id) {
        await this.safeDelete('meetings', id);
    }
    // Projects
    computeProjectDelayed(project) {
        const status = String(project.status || 'Active');
        if (status === 'Completed' || status === 'Cancelled')
            return false;
        if (status === 'Delayed')
            return true;
        const deadline = project.dueDate || project.deadline;
        if (!deadline)
            return false;
        const dueStr = typeof deadline === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(deadline)
            ? `${deadline}T23:59:59`
            : deadline;
        const due = new Date(dueStr);
        if (Number.isNaN(due.getTime()))
            return false;
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        return due < todayStart;
    }
    async getProjects() {
        const data = await this.safeSelectAll('projects');
        return (data || []).map((p) => ({
            ...p,
            isDelayed: this.computeProjectDelayed(p)
        }));
    }
    async getProjectById(id) {
        const data = await this.safeGetById('projects', id);
        return data ? { ...data, isDelayed: this.computeProjectDelayed(data) } : null;
    }
    async createProject(data) {
        const now = new Date().toISOString();
        const projectCode = data.projectCode || `PRJ-${Math.floor(1000 + Math.random() * 9000)}`;
        const isDelayed = this.computeProjectDelayed(data);
        const initialHistory = Array.isArray(data.history) && data.history.length > 0
            ? data.history
            : [{
                    id: `hist-${Date.now()}`,
                    action: 'Project Created',
                    details: `Status: ${data.status || 'Active'} • Manager: ${data.projectManager || 'Admin'}`,
                    actor: data.actor || data.projectManager || 'Admin',
                    timestamp: now
                }];
        const saved = await this.safeInsert('projects', {
            ...data,
            projectCode,
            history: initialHistory,
            createdAt: now,
            updatedAt: now
        });
        return { ...saved, projectCode, isDelayed };
    }
    async updateProject(id, data) {
        const existing = await this.getProjectById(id);
        const merged = { ...(existing || {}), ...data };
        const isDelayed = this.computeProjectDelayed(merged);
        const updated = await this.safeUpdate('projects', id, {
            ...data,
            updatedAt: new Date().toISOString()
        });
        return { ...updated, isDelayed };
    }
    async deleteProject(id) {
        await this.safeDelete('projects', id);
    }
    async updateProjectPhase(id, phase) {
        return this.safeUpdate('projects', id, {
            phase,
            updatedAt: new Date().toISOString()
        });
    }
}
exports.WorkRepository = WorkRepository;
exports.workRepository = new WorkRepository();
