import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { supabase } from '../config/database';

const LOCAL_DB_DIR = path.join(process.cwd(), '.local-db');

function ensureLocalDir() {
  if (!fs.existsSync(LOCAL_DB_DIR)) {
    fs.mkdirSync(LOCAL_DB_DIR, { recursive: true });
  }
}

function readLocalTable<T = Record<string, any>>(table: string): T[] {
  ensureLocalDir();
  const filePath = path.join(LOCAL_DB_DIR, `${table}.json`);
  if (!fs.existsSync(filePath)) return [];
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalTable<T = Record<string, any>>(table: string, rows: T[]) {
  ensureLocalDir();
  const filePath = path.join(LOCAL_DB_DIR, `${table}.json`);
  fs.writeFileSync(filePath, JSON.stringify(rows, null, 2), 'utf-8');
}

function isMissingTableError(error: any): boolean {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table') ||
    msg.includes('schema cache')
  );
}

export const DEFAULT_ROLE_MATRIX_SEED = [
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

export const DEFAULT_DESIGNATIONS_SEED = [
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

export class EnterpriseRepository {
  async list(table: string, orderBy = 'createdAt'): Promise<any[]> {
    const localRows = readLocalTable(table);
    const mergeRows = (remoteRows: any[]) => {
      if (localRows.length === 0) return remoteRows;
      if (remoteRows.length === 0) return localRows;
      const byId = new Map<string, any>();
      remoteRows.forEach((r: any) => byId.set(String(r.id), r));
      localRows.forEach((r: any) => {
        const key = String(r.id);
        const existing = byId.get(key);
        byId.set(key, existing ? { ...existing, ...r } : r);
      });
      return Array.from(byId.values()).sort((a: any, b: any) =>
        String(b[orderBy] || b.createdAt || '').localeCompare(String(a[orderBy] || a.createdAt || ''))
      );
    };

    try {
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .order(orderBy, { ascending: false });
      if (error) {
        if (error.code === '42703') {
          const second = await supabase.from(table).select('*').order('created_at', { ascending: false });
          if (!second.error) return mergeRows(second.data || []);
          const third = await supabase.from(table).select('*');
          if (!third.error) return mergeRows(third.data || []);
        }
        if (isMissingTableError(error)) {
          return localRows;
        }
        throw error;
      }
      return mergeRows(data || []);
    } catch {
      return localRows;
    }
  }

  async getById(table: string, id: string): Promise<any | null> {
    const localMatch = readLocalTable(table).find((r: any) => String(r.id) === String(id)) || null;
    try {
      const { data, error } = await supabase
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
      if (data && localMatch) return { ...data, ...localMatch };
      return localMatch || data;
    } catch {
      return localMatch;
    }
  }

  async insert(table: string, payload: Record<string, any>): Promise<any> {
    const now = new Date().toISOString();
    const record = {
      id: payload.id || crypto.randomUUID(),
      ...payload,
      createdAt: payload.createdAt || now,
      updatedAt: now
    };

    try {
      const cleanPayload: Record<string, any> = { ...record };
      for (let attempt = 0; attempt < 25; attempt++) {
        const { data, error } = await supabase
          .from(table)
          .insert([cleanPayload])
          .select()
          .single();
        if (!error) return { ...record, ...data };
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
    } catch (err: any) {
      const rows = readLocalTable(table);
      rows.unshift(record);
      writeLocalTable(table, rows);
      return record;
    }
    return record;
  }

  async update(table: string, id: string, payload: Record<string, any>): Promise<any> {
    const now = new Date().toISOString();
    const updateData = { ...payload, updatedAt: now };
    const localRows = readLocalTable(table);
    const localIdx = localRows.findIndex((r: any) => String(r.id) === String(id));
    let updatedLocal: any = null;
    if (localIdx !== -1) {
      localRows[localIdx] = { ...localRows[localIdx], ...updateData };
      writeLocalTable(table, localRows);
      updatedLocal = localRows[localIdx];
    }

    try {
      const cleanPayload: Record<string, any> = { ...updateData };
      for (let attempt = 0; attempt < 25; attempt++) {
        const { data, error } = await supabase
          .from(table)
          .update(cleanPayload)
          .eq('id', id)
          .select()
          .single();
        if (!error) return { ...updateData, ...data, ...(updatedLocal || {}) };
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
        if (updatedLocal) return updatedLocal;
        throw error;
      }
    } catch {
      return updatedLocal;
    }
    return updatedLocal;
  }

  async remove(table: string, id: string): Promise<void> {
    try {
      const { error } = await supabase.from(table).delete().eq('id', id);
      if (error && !isMissingTableError(error)) {
        throw error;
      }
    } catch {
      // also clean local fallback below
    }
    const rows = readLocalTable(table);
    const filtered = rows.filter((r: any) => String(r.id) !== String(id));
    if (filtered.length !== rows.length) {
      writeLocalTable(table, filtered);
    }
  }

  async ensureSeededRoles(): Promise<any[]> {
    let existing = await this.list('roles');
    if (existing.length === 0) {
      for (const roleSeed of DEFAULT_ROLE_MATRIX_SEED) {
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

  async ensureSeededDesignations(): Promise<any[]> {
    let existing = await this.list('designations');
    if (existing.length === 0) {
      for (const des of DEFAULT_DESIGNATIONS_SEED) {
        await this.insert('designations', {
          ...des,
          history: [{ id: `hist-${Date.now()}`, action: 'Designation Created', details: `${des.name} (${des.department})`, actor: 'System', timestamp: new Date().toISOString() }]
        });
      }
      existing = await this.list('designations');
    }
    return existing;
  }

  async logAccess(entry: {
    actor?: string;
    role?: string;
    module: string;
    action: string;
    target?: string;
    details?: string;
    status?: 'Allowed' | 'Denied';
    organizationId?: string;
  }) {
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
    } catch {
      // Never crash callers on audit logging
    }
  }
}

export const enterpriseRepository = new EnterpriseRepository();
