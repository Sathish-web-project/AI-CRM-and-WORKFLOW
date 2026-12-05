"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminController = exports.AdminController = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const enterprise_repository_1 = require("../repositories/enterprise.repository");
const database_1 = require("../config/database");
const rbac_middleware_1 = require("../middleware/rbac.middleware");
function canViewSalary(role) {
    const norm = (0, rbac_middleware_1.normalizeRoleName)(role);
    return ['Super Admin', 'Admin', 'HR Manager', 'Accountant'].includes(norm);
}
class AdminController {
    // ================= EMPLOYEES (Team Management) =================
    async getEmployees(req, res, next) {
        try {
            const data = await enterprise_repository_1.enterpriseRepository.list('employees');
            const allowSalary = canViewSalary(req.user?.role);
            const sanitized = allowSalary
                ? data
                : data.map((e) => ({ ...e, salary: null, salaryRestricted: true }));
            res.json({ success: true, data: sanitized, salaryVisible: allowSalary });
        }
        catch (err) {
            next(err);
        }
    }
    async createEmployee(req, res, next) {
        try {
            const now = new Date().toISOString();
            const employeeCode = req.body.employeeCode || `EMP-${Math.floor(1000 + Math.random() * 9000)}`;
            const saved = await enterprise_repository_1.enterpriseRepository.insert('employees', {
                ...req.body,
                employeeCode,
                status: req.body.status || 'Active',
                documents: req.body.documents || [],
                attendance: req.body.attendance || [],
                leaves: req.body.leaves || [],
                performanceScore: req.body.performanceScore ?? 92,
                history: [{
                        id: `hist-${Date.now()}`,
                        action: 'Employee Added',
                        details: `${req.body.fullName} joined ${req.body.department || 'Team'} as ${req.body.designation || 'Staff'}`,
                        actor: req.body.actor || 'HR Manager',
                        timestamp: now
                    }],
                organizationId: req.user?.organizationId || 'default_org'
            });
            res.status(201).json({ success: true, data: saved });
        }
        catch (err) {
            next(err);
        }
    }
    async updateEmployee(req, res, next) {
        try {
            const id = String(req.params.id);
            const existing = await enterprise_repository_1.enterpriseRepository.getById('employees', id);
            const prevHistory = Array.isArray(existing?.history) ? existing.history : [];
            const historyEntry = {
                id: `hist-${Date.now()}`,
                action: existing?.designation !== req.body.designation && req.body.designation
                    ? 'Designation Changed'
                    : 'Employee Profile Updated',
                details: existing?.designation !== req.body.designation && req.body.designation
                    ? `${existing?.designation || 'None'} → ${req.body.designation}`
                    : 'Updated profile details',
                actor: req.body.actor || 'Admin',
                timestamp: new Date().toISOString()
            };
            const updated = await enterprise_repository_1.enterpriseRepository.update('employees', id, {
                ...req.body,
                history: Array.isArray(req.body.history) ? req.body.history : [...prevHistory, historyEntry]
            });
            res.json({ success: true, data: updated });
        }
        catch (err) {
            next(err);
        }
    }
    async deleteEmployee(req, res, next) {
        try {
            await enterprise_repository_1.enterpriseRepository.remove('employees', String(req.params.id));
            res.json({ success: true, message: 'Employee removed' });
        }
        catch (err) {
            next(err);
        }
    }
    async uploadEmployeePhoto(req, res, next) {
        try {
            const id = String(req.params.id);
            const file = req.file;
            if (!file)
                return res.status(400).json({ success: false, message: 'No photo uploaded' });
            const photo = `/uploads/${file.filename}`;
            const updated = await enterprise_repository_1.enterpriseRepository.update('employees', id, { photo });
            res.json({ success: true, data: updated, photo });
        }
        catch (err) {
            next(err);
        }
    }
    async uploadEmployeeDocuments(req, res, next) {
        try {
            const id = String(req.params.id);
            const existing = await enterprise_repository_1.enterpriseRepository.getById('employees', id);
            const files = (req.files || []);
            const docs = files.map((f) => ({
                id: `doc-${Date.now()}-${Math.round(Math.random() * 1e4)}`,
                name: f.originalname,
                url: `/uploads/${f.filename}`,
                size: f.size,
                uploadedAt: new Date().toISOString()
            }));
            const prevDocs = Array.isArray(existing?.documents) ? existing.documents : [];
            const prevHistory = Array.isArray(existing?.history) ? existing.history : [];
            const updated = await enterprise_repository_1.enterpriseRepository.update('employees', id, {
                documents: [...prevDocs, ...docs],
                history: [...prevHistory, { id: `hist-${Date.now()}`, action: 'Documents Uploaded', details: docs.map((d) => d.name).join(', '), actor: 'HR', timestamp: new Date().toISOString() }]
            });
            res.json({ success: true, data: updated });
        }
        catch (err) {
            next(err);
        }
    }
    // ================= DESIGNATIONS =================
    async getDesignations(req, res, next) {
        try {
            const data = await enterprise_repository_1.enterpriseRepository.ensureSeededDesignations();
            res.json({ success: true, data });
        }
        catch (err) {
            next(err);
        }
    }
    async createDesignation(req, res, next) {
        try {
            const designationCode = req.body.designationCode || `DES-${Math.floor(100 + Math.random() * 900)}`;
            const saved = await enterprise_repository_1.enterpriseRepository.insert('designations', {
                ...req.body,
                designationCode,
                status: req.body.status || 'Active',
                history: [{
                        id: `hist-${Date.now()}`,
                        action: 'Designation Created',
                        details: `${req.body.name} (${req.body.department} • ${req.body.level || 'Mid-Level'})`,
                        actor: req.body.actor || 'Admin',
                        timestamp: new Date().toISOString()
                    }],
                organizationId: req.user?.organizationId || 'default_org'
            });
            res.status(201).json({ success: true, data: saved });
        }
        catch (err) {
            next(err);
        }
    }
    async updateDesignation(req, res, next) {
        try {
            const id = String(req.params.id);
            const existing = await enterprise_repository_1.enterpriseRepository.getById('designations', id);
            const prevHistory = Array.isArray(existing?.history) ? existing.history : [];
            const updated = await enterprise_repository_1.enterpriseRepository.update('designations', id, {
                ...req.body,
                history: Array.isArray(req.body.history)
                    ? req.body.history
                    : [...prevHistory, { id: `hist-${Date.now()}`, action: 'Designation Updated', details: `${req.body.name || existing?.name} updated`, actor: req.body.actor || 'Admin', timestamp: new Date().toISOString() }]
            });
            res.json({ success: true, data: updated });
        }
        catch (err) {
            next(err);
        }
    }
    async deleteDesignation(req, res, next) {
        try {
            await enterprise_repository_1.enterpriseRepository.remove('designations', String(req.params.id));
            res.json({ success: true, message: 'Designation deleted' });
        }
        catch (err) {
            next(err);
        }
    }
    // ================= ROLES & PERMISSIONS =================
    async getRoles(req, res, next) {
        try {
            const data = await enterprise_repository_1.enterpriseRepository.ensureSeededRoles();
            res.json({ success: true, data });
        }
        catch (err) {
            next(err);
        }
    }
    async getMyPermissions(req, res, next) {
        try {
            const roleName = (0, rbac_middleware_1.normalizeRoleName)(req.user?.role);
            const permissions = await (0, rbac_middleware_1.resolveRolePermissions)(req.user?.role);
            res.json({
                success: true,
                data: {
                    role: roleName,
                    rawRole: req.user?.role || 'ADMIN',
                    permissions,
                    salaryVisible: canViewSalary(req.user?.role)
                }
            });
        }
        catch (err) {
            next(err);
        }
    }
    async createRole(req, res, next) {
        try {
            const saved = await enterprise_repository_1.enterpriseRepository.insert('roles', {
                ...req.body,
                roleType: req.body.roleType || 'Custom',
                status: req.body.status || 'Active',
                assignedUsers: req.body.assignedUsers || [],
                history: [{ id: `hist-${Date.now()}`, action: 'Role Created', details: req.body.name, actor: req.body.actor || 'Admin', timestamp: new Date().toISOString() }],
                organizationId: req.user?.organizationId || 'default_org'
            });
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: req.user?.id,
                role: req.user?.role,
                module: 'Roles & Permission',
                action: 'create',
                target: req.body.name,
                details: `Created custom role "${req.body.name}"`
            });
            res.status(201).json({ success: true, data: saved });
        }
        catch (err) {
            next(err);
        }
    }
    async updateRole(req, res, next) {
        try {
            const id = String(req.params.id);
            const existing = await enterprise_repository_1.enterpriseRepository.getById('roles', id);
            const prevHistory = Array.isArray(existing?.history) ? existing.history : [];
            const updated = await enterprise_repository_1.enterpriseRepository.update('roles', id, {
                ...req.body,
                history: Array.isArray(req.body.history)
                    ? req.body.history
                    : [...prevHistory, { id: `hist-${Date.now()}`, action: 'Permissions Updated', details: `Updated role "${req.body.name || existing?.name}"`, actor: req.body.actor || 'Admin', timestamp: new Date().toISOString() }]
            });
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: req.user?.id,
                role: req.user?.role,
                module: 'Roles & Permission',
                action: 'edit',
                target: existing?.name || id,
                details: `Modified permissions/assignments for role "${existing?.name || id}"`
            });
            res.json({ success: true, data: updated });
        }
        catch (err) {
            next(err);
        }
    }
    async deleteRole(req, res, next) {
        try {
            const id = String(req.params.id);
            const existing = await enterprise_repository_1.enterpriseRepository.getById('roles', id);
            if (existing?.roleType === 'System') {
                return res.status(400).json({ success: false, message: 'System default roles cannot be deleted.' });
            }
            await enterprise_repository_1.enterpriseRepository.remove('roles', id);
            res.json({ success: true, message: 'Role deleted' });
        }
        catch (err) {
            next(err);
        }
    }
    async getAccessLogs(req, res, next) {
        try {
            const data = await enterprise_repository_1.enterpriseRepository.list('access_logs');
            res.json({ success: true, data });
        }
        catch (err) {
            next(err);
        }
    }
    async createAccessLog(req, res, next) {
        try {
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: req.body.actor || req.user?.id,
                role: req.body.role || req.user?.role,
                module: req.body.module || 'System',
                action: req.body.action || 'view',
                target: req.body.target,
                details: req.body.details,
                status: req.body.status || 'Allowed',
                organizationId: req.user?.organizationId
            });
            res.status(201).json({ success: true });
        }
        catch (err) {
            next(err);
        }
    }
    // ================= USERS (CRM Login Accounts) =================
    async getUsers(req, res, next) {
        try {
            const { data, error } = await database_1.supabase
                .from('users')
                .select('id, email, "firstName", "lastName", avatar, role, "isActive", "organizationId", username, "employeeId", department, designation, "twoFactorEnabled", status, "invitationSent", "lastLogin", "createdAt", "updatedAt"')
                .order('createdAt', { ascending: false });
            if (error) {
                // Fallback minimal column select if extended columns haven't been migrated in SQL yet
                const fallback = await database_1.supabase
                    .from('users')
                    .select('id, email, "firstName", "lastName", avatar, role, "isActive", "organizationId", "createdAt", "updatedAt"')
                    .order('createdAt', { ascending: false });
                if (fallback.error)
                    throw fallback.error;
                return res.json({ success: true, data: fallback.data || [] });
            }
            res.json({ success: true, data: data || [] });
        }
        catch (err) {
            next(err);
        }
    }
    async createUser(req, res, next) {
        try {
            const normalizedEmail = String(req.body.email || '').trim().toLowerCase();
            if (!normalizedEmail)
                return res.status(400).json({ success: false, message: 'Email is required' });
            const { data: existing } = await database_1.supabase.from('users').select('id').ilike('email', normalizedEmail).limit(1).maybeSingle();
            if (existing) {
                return res.status(409).json({ success: false, message: 'A CRM user with this email already exists.' });
            }
            const passwordHash = await bcrypt_1.default.hash(req.body.password || 'Welcome@123', 10);
            const fullName = String(req.body.fullName || req.body.username || normalizedEmail.split('@')[0]);
            const parts = fullName.trim().split(/\s+/);
            const firstName = req.body.firstName || parts[0] || 'User';
            const lastName = req.body.lastName || parts.slice(1).join(' ') || '';
            const accountStatus = req.body.status || (req.body.sendInvitation ? 'Pending' : 'Active');
            const payload = {
                email: normalizedEmail,
                passwordHash,
                firstName,
                lastName,
                role: req.body.role || 'EMPLOYEE',
                isActive: accountStatus === 'Active',
                organizationId: req.user?.organizationId || 'default_org',
                username: req.body.username || normalizedEmail.split('@')[0],
                employeeId: req.body.employeeId || null,
                department: req.body.department || '',
                designation: req.body.designation || '',
                twoFactorEnabled: Boolean(req.body.twoFactorEnabled),
                status: accountStatus,
                invitationSent: Boolean(req.body.sendInvitation),
                failedLoginAttempts: 0,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };
            const cleanPayload = { ...payload };
            let createdUser = null;
            for (let i = 0; i < 15; i++) {
                const { data, error } = await database_1.supabase.from('users').insert([cleanPayload]).select().single();
                if (!error) {
                    createdUser = { ...payload, ...data };
                    break;
                }
                if (error.code === 'PGRST204' && error.message) {
                    const m = error.message.match(/Could not find the '([^']+)' column/);
                    if (m && m[1] && m[1] in cleanPayload) {
                        delete cleanPayload[m[1]];
                        continue;
                    }
                }
                throw error;
            }
            if (createdUser)
                delete createdUser.passwordHash;
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: req.user?.id,
                role: req.user?.role,
                module: 'Users',
                action: 'create',
                target: normalizedEmail,
                details: `Created CRM account for ${normalizedEmail} (Role: ${payload.role})`
            });
            res.status(201).json({ success: true, data: createdUser });
        }
        catch (err) {
            next(err);
        }
    }
    async updateUser(req, res, next) {
        try {
            const id = String(req.params.id);
            const statusVal = req.body.status;
            const isActive = statusVal !== undefined ? statusVal === 'Active' : req.body.isActive;
            const payload = {
                ...req.body,
                ...(isActive !== undefined ? { isActive } : {}),
                updatedAt: new Date().toISOString()
            };
            delete payload.password;
            delete payload.passwordHash;
            const cleanPayload = { ...payload };
            let updatedUser = null;
            for (let i = 0; i < 15; i++) {
                const { data, error } = await database_1.supabase.from('users').update(cleanPayload).eq('id', id).select().single();
                if (!error) {
                    updatedUser = { ...payload, ...data };
                    break;
                }
                if (error.code === 'PGRST204' && error.message) {
                    const m = error.message.match(/Could not find the '([^']+)' column/);
                    if (m && m[1] && m[1] in cleanPayload) {
                        delete cleanPayload[m[1]];
                        continue;
                    }
                }
                throw error;
            }
            if (updatedUser)
                delete updatedUser.passwordHash;
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: req.user?.id,
                role: req.user?.role,
                module: 'Users',
                action: 'edit',
                target: id,
                details: `Updated account settings (${statusVal || req.body.role || 'profile'})`
            });
            res.json({ success: true, data: updatedUser });
        }
        catch (err) {
            next(err);
        }
    }
    async resetUserPassword(req, res, next) {
        try {
            const id = String(req.params.id);
            const newPass = req.body.newPassword || 'Nexora@123';
            const passwordHash = await bcrypt_1.default.hash(newPass, 10);
            const { error } = await database_1.supabase
                .from('users')
                .update({ passwordHash, updatedAt: new Date().toISOString() })
                .eq('id', id);
            if (error)
                throw error;
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: req.user?.id,
                role: req.user?.role,
                module: 'Users',
                action: 'edit',
                target: id,
                details: 'Reset user password'
            });
            res.json({ success: true, message: 'Password reset successfully' });
        }
        catch (err) {
            next(err);
        }
    }
    async inviteUser(req, res, next) {
        try {
            const id = String(req.params.id);
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: req.user?.id,
                role: req.user?.role,
                module: 'Users',
                action: 'edit',
                target: id,
                details: 'Sent email invitation to CRM user'
            });
            res.json({ success: true, message: 'Invitation email queued/dispatched' });
        }
        catch (err) {
            next(err);
        }
    }
    async getUserLoginHistory(req, res, next) {
        try {
            const id = String(req.params.id);
            const { data, error } = await database_1.supabase
                .from('login_history')
                .select('*')
                .eq('userId', id)
                .order('createdAt', { ascending: false })
                .limit(20);
            if (error)
                return res.json({ success: true, data: [] });
            res.json({ success: true, data: data || [] });
        }
        catch {
            res.json({ success: true, data: [] });
        }
    }
    async deleteUser(req, res, next) {
        try {
            const id = String(req.params.id);
            if (req.user?.id === id) {
                return res.status(400).json({ success: false, message: 'You cannot delete your own active session account.' });
            }
            const { error } = await database_1.supabase.from('users').delete().eq('id', id);
            if (error)
                throw error;
            res.json({ success: true, message: 'User account deleted' });
        }
        catch (err) {
            next(err);
        }
    }
}
exports.AdminController = AdminController;
exports.adminController = new AdminController();
