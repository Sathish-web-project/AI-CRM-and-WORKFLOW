"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminController = exports.AdminController = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const crypto_1 = __importDefault(require("crypto"));
const enterprise_repository_1 = require("../repositories/enterprise.repository");
const user_repository_1 = require("../repositories/user.repository");
const token_repository_1 = require("../repositories/token.repository");
const database_1 = require("../config/database");
const rbac_middleware_1 = require("../middleware/rbac.middleware");
const rbacCatalog_1 = require("../utils/rbacCatalog");
async function canViewSalary(role) {
    if ((0, rbac_middleware_1.isSuperAdminRole)(role))
        return true;
    const bundle = await (0, rbac_middleware_1.resolveRoleBundle)(role);
    return bundle.active && Boolean(bundle.financialPermissions.viewSalaryInfo);
}
function getActorLabel(req, live) {
    return live?.name || live?.email || req.body?.actor || req.user?.id || 'Admin';
}
function computeMatrixDiff(prevPerms, nextPerms, prevFin, nextFin) {
    const prevM = (0, rbacCatalog_1.normalizeModuleMatrix)(prevPerms);
    const nextM = (0, rbacCatalog_1.normalizeModuleMatrix)(nextPerms);
    const prevF = (0, rbacCatalog_1.normalizeFinancialPerms)(prevFin);
    const nextF = (0, rbacCatalog_1.normalizeFinancialPerms)(nextFin);
    const added = [];
    const removed = [];
    const affectedModules = new Set();
    let sensitiveChanged = false;
    for (const mod of rbacCatalog_1.BMS_MODULE_CATALOG) {
        for (const act of mod.applicableActions) {
            const before = Boolean(prevM[mod.id]?.[act]);
            const after = Boolean(nextM[mod.id]?.[act]);
            if (before !== after) {
                affectedModules.add(mod.id);
                if (after)
                    added.push(`${mod.id}:${act}`);
                else
                    removed.push(`${mod.id}:${act}`);
                if (mod.sensitive || act === 'delete' || act === 'approve' || act === 'manage') {
                    sensitiveChanged = true;
                }
            }
        }
    }
    for (const def of rbacCatalog_1.FINANCIAL_PERMISSION_DEFS) {
        const before = Boolean(prevF[def.key]);
        const after = Boolean(nextF[def.key]);
        if (before !== after) {
            affectedModules.add('Financial Security');
            if (after)
                added.push(`Financial:${def.label}`);
            else
                removed.push(`Financial:${def.label}`);
            if (def.restricted)
                sensitiveChanged = true;
        }
    }
    return { added, removed, affectedModules: Array.from(affectedModules), sensitiveChanged };
}
class AdminController {
    // ================= EMPLOYEES (Team Management) =================
    async getEmployees(req, res, next) {
        try {
            const live = await (0, rbac_middleware_1.resolveLiveUserContext)(req);
            const data = await enterprise_repository_1.enterpriseRepository.list('employees');
            const allowSalary = await canViewSalary(live.role);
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
            const live = await (0, rbac_middleware_1.resolveLiveUserContext)(req);
            const now = new Date().toISOString();
            const employeeCode = String(req.body.employeeCode || `EMP-${Math.floor(1000 + Math.random() * 9000)}`).trim();
            const existing = await enterprise_repository_1.enterpriseRepository.list('employees');
            if (existing.some((e) => String(e.employeeCode || '').toLowerCase() === employeeCode.toLowerCase())) {
                return res.status(409).json({ success: false, message: `Employee ID "${employeeCode}" already exists.` });
            }
            const payload = { ...req.body };
            if (!(await canViewSalary(live.role))) {
                delete payload.salary;
            }
            const saved = await enterprise_repository_1.enterpriseRepository.insert('employees', {
                ...payload,
                employeeCode,
                status: payload.status || 'Active',
                documents: payload.documents || [],
                attendance: payload.attendance || [],
                leaves: payload.leaves || [],
                performanceScore: payload.performanceScore ?? 92,
                performanceHistory: payload.performanceHistory || [],
                goals: payload.goals || [],
                history: [{
                        id: `hist-${Date.now()}`,
                        action: 'Employee Added',
                        details: `${payload.fullName} joined ${payload.department || 'Team'} as ${payload.designation || 'Staff'}`,
                        actor: payload.actor || 'HR Manager',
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
            const live = await (0, rbac_middleware_1.resolveLiveUserContext)(req);
            const id = String(req.params.id);
            const existing = await enterprise_repository_1.enterpriseRepository.getById('employees', id);
            const payload = { ...req.body };
            const allowSalary = await canViewSalary(live.role);
            if (!allowSalary) {
                delete payload.salary;
            }
            if (payload.employeeCode && String(payload.employeeCode).toLowerCase() !== String(existing?.employeeCode || '').toLowerCase()) {
                const allEmps = await enterprise_repository_1.enterpriseRepository.list('employees');
                if (allEmps.some((e) => String(e.id) !== id && String(e.employeeCode || '').toLowerCase() === String(payload.employeeCode).toLowerCase())) {
                    return res.status(409).json({ success: false, message: `Employee ID "${payload.employeeCode}" already exists.` });
                }
            }
            const prevHistory = Array.isArray(existing?.history) ? existing.history : [];
            const historyEntry = {
                id: `hist-${Date.now()}`,
                action: existing?.designation !== payload.designation && payload.designation
                    ? 'Designation Changed'
                    : 'Employee Profile Updated',
                details: existing?.designation !== payload.designation && payload.designation
                    ? `${existing?.designation || 'None'} → ${payload.designation}`
                    : 'Updated profile details',
                actor: payload.actor || 'Admin',
                timestamp: new Date().toISOString()
            };
            const updated = await enterprise_repository_1.enterpriseRepository.update('employees', id, {
                ...payload,
                history: Array.isArray(payload.history) ? payload.history : [...prevHistory, historyEntry]
            });
            const safeUpdated = allowSalary || !updated ? updated : { ...updated, salary: null, salaryRestricted: true };
            res.json({ success: true, data: safeUpdated });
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
    // ================= DEPARTMENTS =================
    async getDepartments(req, res, next) {
        try {
            let existing = await enterprise_repository_1.enterpriseRepository.list('departments');
            if (existing.length === 0) {
                const defaults = [
                    { name: 'Development', head: '', description: 'Software engineering, web & API architecture', status: 'Active' },
                    { name: 'Design', head: '', description: 'Product UI/UX, branding & interactive design', status: 'Active' },
                    { name: 'Marketing', head: '', description: 'Digital campaigns, SEO & growth funnels', status: 'Active' },
                    { name: 'Sales', head: '', description: 'Client acquisition, proposals & pipeline closing', status: 'Active' },
                    { name: 'Finance', head: '', description: 'Invoicing, reimbursements & accounting compliance', status: 'Active' },
                    { name: 'HR', head: '', description: 'People operations, onboarding & attendance', status: 'Active' },
                    { name: 'Management', head: '', description: 'Project delivery, governance & leadership', status: 'Active' },
                    { name: 'Operations', head: '', description: 'Business workflows, support & quality operations', status: 'Active' }
                ];
                for (const dep of defaults) {
                    await enterprise_repository_1.enterpriseRepository.insert('departments', {
                        ...dep,
                        organizationId: req.user?.organizationId || 'default_org'
                    });
                }
                existing = await enterprise_repository_1.enterpriseRepository.list('departments');
            }
            res.json({ success: true, data: existing });
        }
        catch (err) {
            next(err);
        }
    }
    async createDepartment(req, res, next) {
        try {
            const name = String(req.body?.name || '').trim();
            if (!name)
                return res.status(400).json({ success: false, message: 'Department name is required.' });
            const existing = await enterprise_repository_1.enterpriseRepository.list('departments');
            if (existing.some((d) => String(d.name || '').toLowerCase() === name.toLowerCase())) {
                return res.status(409).json({ success: false, message: `Department "${name}" already exists.` });
            }
            const saved = await enterprise_repository_1.enterpriseRepository.insert('departments', {
                name,
                head: String(req.body?.head || '').trim(),
                description: String(req.body?.description || '').trim(),
                status: req.body?.status === 'Inactive' ? 'Inactive' : 'Active',
                organizationId: req.user?.organizationId || 'default_org'
            });
            res.status(201).json({ success: true, data: saved });
        }
        catch (err) {
            next(err);
        }
    }
    async updateDepartment(req, res, next) {
        try {
            const id = String(req.params.id);
            const prev = await enterprise_repository_1.enterpriseRepository.getById('departments', id);
            if (!prev)
                return res.status(404).json({ success: false, message: 'Department not found.' });
            const nextName = req.body?.name !== undefined ? String(req.body.name).trim() : prev.name;
            const updated = await enterprise_repository_1.enterpriseRepository.update('departments', id, {
                name: nextName,
                head: req.body?.head !== undefined ? String(req.body.head).trim() : prev.head,
                description: req.body?.description !== undefined ? String(req.body.description).trim() : prev.description,
                status: req.body?.status !== undefined ? req.body.status : prev.status
            });
            if (nextName && prev.name && nextName !== prev.name) {
                const allEmps = await enterprise_repository_1.enterpriseRepository.list('employees');
                await Promise.all(allEmps
                    .filter((e) => e.department === prev.name)
                    .map((e) => enterprise_repository_1.enterpriseRepository.update('employees', String(e.id), { department: nextName })));
            }
            res.json({ success: true, data: updated });
        }
        catch (err) {
            next(err);
        }
    }
    async deleteDepartment(req, res, next) {
        try {
            await enterprise_repository_1.enterpriseRepository.remove('departments', String(req.params.id));
            res.json({ success: true, message: 'Department removed.' });
        }
        catch (err) {
            next(err);
        }
    }
    // ================= DESIGNATIONS =================
    wouldCreateHierarchyCycle(allDesignations, targetName, parentName) {
        if (!targetName || !parentName)
            return false;
        const tLow = targetName.trim().toLowerCase();
        let cur = parentName.trim().toLowerCase();
        const visited = new Set();
        while (cur) {
            if (cur === tLow)
                return true;
            if (visited.has(cur))
                break;
            visited.add(cur);
            const match = allDesignations.find((d) => String(d.name || '').trim().toLowerCase() === cur);
            cur = match ? String(match.parentDesignation || match.reportingTo || '').trim().toLowerCase() || undefined : undefined;
        }
        return false;
    }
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
            const name = String(req.body?.name || '').trim();
            const department = String(req.body?.department || 'Development').trim();
            if (!name) {
                return res.status(400).json({ success: false, message: 'Designation name is required.' });
            }
            const all = await enterprise_repository_1.enterpriseRepository.list('designations');
            if (all.some((d) => String(d.name || '').trim().toLowerCase() === name.toLowerCase() &&
                String(d.department || '').trim().toLowerCase() === department.toLowerCase())) {
                return res.status(409).json({
                    success: false,
                    message: `Designation "${name}" already exists in ${department}.`
                });
            }
            const designationCode = String(req.body.designationCode || `DES-${Math.floor(100 + Math.random() * 900)}`).trim();
            if (all.some((d) => String(d.designationCode || '').toLowerCase() === designationCode.toLowerCase())) {
                return res.status(409).json({
                    success: false,
                    message: `Designation ID "${designationCode}" already exists.`
                });
            }
            const parentName = String(req.body.parentDesignation || req.body.reportingTo || '').trim();
            if (this.wouldCreateHierarchyCycle(all, name, parentName)) {
                return res.status(400).json({
                    success: false,
                    message: 'Circular reporting hierarchy detected. Choose a different parent designation or reporting line.'
                });
            }
            const actor = String(req.body.actor || req.user?.id || 'Admin');
            const now = new Date().toISOString();
            const saved = await enterprise_repository_1.enterpriseRepository.insert('designations', {
                ...req.body,
                name,
                department,
                designationCode,
                status: req.body.status || 'Active',
                createdBy: actor,
                updatedBy: actor,
                createdAt: now,
                updatedAt: now,
                history: [{
                        id: `hist-${Date.now()}`,
                        action: 'Designation Created',
                        details: `${name} (${department} • ${req.body.level || 'Mid-Level Professional'})`,
                        actor,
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
    async bulkImportDesignations(req, res, next) {
        try {
            const items = Array.isArray(req.body?.items) ? req.body.items : [];
            const existing = await enterprise_repository_1.enterpriseRepository.ensureSeededDesignations();
            const actor = String(req.body?.actor || req.user?.id || 'Admin');
            const now = new Date().toISOString();
            let addedCount = 0;
            for (const item of items) {
                const nm = String(item.name || '').trim();
                const dept = String(item.department || 'Operations').trim();
                if (!nm)
                    continue;
                const exists = existing.some((e) => String(e.name || '').trim().toLowerCase() === nm.toLowerCase() &&
                    String(e.department || '').trim().toLowerCase() === dept.toLowerCase());
                if (exists)
                    continue;
                const code = item.designationCode || `DES-${Math.floor(200 + Math.random() * 799)}`;
                const created = await enterprise_repository_1.enterpriseRepository.insert('designations', {
                    ...item,
                    name: nm,
                    department: dept,
                    designationCode: code,
                    status: item.status || 'Active',
                    createdBy: actor,
                    updatedBy: actor,
                    createdAt: now,
                    updatedAt: now,
                    history: [{
                            id: `hist-${Date.now()}-${addedCount}`,
                            action: 'Master Designation Imported',
                            details: `${nm} (${dept})`,
                            actor,
                            timestamp: now
                        }],
                    organizationId: req.user?.organizationId || 'default_org'
                });
                existing.push(created);
                addedCount += 1;
            }
            res.status(201).json({ success: true, addedCount, data: existing });
        }
        catch (err) {
            next(err);
        }
    }
    async updateDesignation(req, res, next) {
        try {
            const id = String(req.params.id);
            const existing = await enterprise_repository_1.enterpriseRepository.getById('designations', id);
            if (!existing) {
                return res.status(404).json({ success: false, message: 'Designation not found.' });
            }
            const all = await enterprise_repository_1.enterpriseRepository.list('designations');
            const nextName = req.body?.name !== undefined ? String(req.body.name).trim() : existing.name;
            const nextDept = req.body?.department !== undefined ? String(req.body.department).trim() : existing.department;
            if (all.some((d) => String(d.id) !== id &&
                String(d.name || '').trim().toLowerCase() === String(nextName).toLowerCase() &&
                String(d.department || '').trim().toLowerCase() === String(nextDept).toLowerCase())) {
                return res.status(409).json({
                    success: false,
                    message: `Designation "${nextName}" already exists in ${nextDept}.`
                });
            }
            const parentName = String(req.body.parentDesignation ?? req.body.reportingTo ?? existing.parentDesignation ?? existing.reportingTo ?? '').trim();
            if (this.wouldCreateHierarchyCycle(all.filter((d) => String(d.id) !== id), nextName, parentName)) {
                return res.status(400).json({
                    success: false,
                    message: 'Circular reporting hierarchy detected. Choose a valid parent designation.'
                });
            }
            const actor = String(req.body.actor || req.user?.id || 'Admin');
            const prevHistory = Array.isArray(existing?.history) ? existing.history : [];
            const updated = await enterprise_repository_1.enterpriseRepository.update('designations', id, {
                ...req.body,
                name: nextName,
                department: nextDept,
                updatedBy: actor,
                updatedAt: new Date().toISOString(),
                history: Array.isArray(req.body.history)
                    ? req.body.history
                    : [
                        ...prevHistory,
                        {
                            id: `hist-${Date.now()}`,
                            action: 'Designation Updated',
                            details: `${nextName} updated`,
                            actor,
                            timestamp: new Date().toISOString()
                        }
                    ]
            });
            // Cascade designation name updates to assigned employees
            if (existing.name && nextName && existing.name !== nextName) {
                const allEmps = await enterprise_repository_1.enterpriseRepository.list('employees');
                await Promise.all(allEmps
                    .filter((e) => e.designation === existing.name)
                    .map((e) => enterprise_repository_1.enterpriseRepository.update('employees', String(e.id), { designation: nextName })));
            }
            res.json({ success: true, data: updated });
        }
        catch (err) {
            next(err);
        }
    }
    async deleteDesignation(req, res, next) {
        try {
            const id = String(req.params.id);
            const existing = await enterprise_repository_1.enterpriseRepository.getById('designations', id);
            if (existing) {
                const allEmps = await enterprise_repository_1.enterpriseRepository.list('employees');
                const assigned = allEmps.filter((e) => e.designation === existing.name);
                if (assigned.length > 0) {
                    const reassignTo = req.query.reassignTo ? String(req.query.reassignTo).trim() : '';
                    if (!reassignTo) {
                        return res.status(409).json({
                            success: false,
                            message: `Cannot delete "${existing.name}" because ${assigned.length} employee(s) are assigned to it. Reassign them first.`
                        });
                    }
                    await Promise.all(assigned.map((e) => enterprise_repository_1.enterpriseRepository.update('employees', String(e.id), { designation: reassignTo })));
                }
            }
            await enterprise_repository_1.enterpriseRepository.remove('designations', id);
            res.json({ success: true, message: 'Designation deleted' });
        }
        catch (err) {
            next(err);
        }
    }
    async getDesignationCategories(req, res, next) {
        try {
            const custom = await enterprise_repository_1.enterpriseRepository.list('designation_categories');
            res.json({ success: true, data: custom });
        }
        catch (err) {
            next(err);
        }
    }
    async createDesignationCategory(req, res, next) {
        try {
            const name = String(req.body?.name || '').trim();
            if (!name)
                return res.status(400).json({ success: false, message: 'Category name is required.' });
            const existing = await enterprise_repository_1.enterpriseRepository.list('designation_categories');
            if (existing.some((c) => String(c.name || '').toLowerCase() === name.toLowerCase())) {
                return res.status(409).json({ success: false, message: `Category "${name}" already exists.` });
            }
            const saved = await enterprise_repository_1.enterpriseRepository.insert('designation_categories', {
                name,
                organizationId: req.user?.organizationId || 'default_org'
            });
            res.status(201).json({ success: true, data: saved });
        }
        catch (err) {
            next(err);
        }
    }
    // ================= ROLES & PERMISSIONS =================
    async getRoles(_req, res, next) {
        try {
            const roles = await enterprise_repository_1.enterpriseRepository.ensureSeededRoles();
            const { data: users } = await database_1.supabase
                .from('users')
                .select('id, email, "firstName", "lastName", role, "isActive", status');
            const usersList = users || [];
            const enriched = roles.map((r) => {
                const matchedUsers = usersList.filter((u) => (0, rbac_middleware_1.normalizeRoleName)(u.role).toLowerCase() === String(r.name || '').toLowerCase());
                const assignedUserIds = Array.from(new Set([
                    ...(Array.isArray(r.assignedUsers) ? r.assignedUsers : []),
                    ...matchedUsers.map((u) => String(u.id)),
                ]));
                return {
                    ...r,
                    assignedUsers: matchedUsers.length > 0 ? matchedUsers.map((u) => String(u.id)) : assignedUserIds,
                    userCount: matchedUsers.length,
                };
            });
            res.json({ success: true, data: enriched });
        }
        catch (err) {
            next(err);
        }
    }
    async getRoleTemplates(_req, res, next) {
        try {
            res.json({
                success: true,
                data: {
                    templates: rbacCatalog_1.ROLE_TEMPLATES,
                    modules: rbacCatalog_1.BMS_MODULE_CATALOG,
                    financialPermissions: rbacCatalog_1.FINANCIAL_PERMISSION_DEFS,
                },
            });
        }
        catch (err) {
            next(err);
        }
    }
    async getMyPermissions(req, res, next) {
        try {
            const live = await (0, rbac_middleware_1.resolveLiveUserContext)(req);
            const bundle = await (0, rbac_middleware_1.resolveRoleBundle)(live.role);
            const allowSalary = (0, rbac_middleware_1.isSuperAdminRole)(live.role) || (bundle.active && Boolean(bundle.financialPermissions.viewSalaryInfo));
            res.json({
                success: true,
                data: {
                    role: bundle.roleName,
                    rawRole: live.role || 'ADMIN',
                    roleType: bundle.roleRecord?.roleType || 'System',
                    roleActive: bundle.active,
                    userActive: live.isActive,
                    permissions: bundle.permissions,
                    financialPermissions: bundle.financialPermissions,
                    salaryVisible: allowSalary,
                },
            });
        }
        catch (err) {
            next(err);
        }
    }
    async createRole(req, res, next) {
        try {
            const live = await (0, rbac_middleware_1.resolveLiveUserContext)(req);
            const actorName = getActorLabel(req, live);
            const name = String(req.body?.name || '').trim();
            if (!name) {
                return res.status(400).json({ success: false, message: 'Role Name is required.' });
            }
            const existingRoles = await enterprise_repository_1.enterpriseRepository.ensureSeededRoles();
            if (existingRoles.some((r) => String(r.name || '').trim().toLowerCase() === name.toLowerCase())) {
                return res.status(409).json({ success: false, message: `A role named "${name}" already exists.` });
            }
            const maxNum = existingRoles.reduce((acc, r) => {
                const m = String(r.roleCode || '').match(/(\d+)/);
                return m ? Math.max(acc, Number(m[1])) : acc;
            }, 20);
            const roleCode = String(req.body?.roleCode || `ROLE-${String(maxNum + 1).padStart(3, '0')}`).trim();
            const permissions = (0, rbacCatalog_1.normalizeModuleMatrix)(req.body?.permissions);
            const financialPermissions = (0, rbacCatalog_1.normalizeFinancialPerms)(req.body?.financialPermissions, name, permissions);
            const saved = await enterprise_repository_1.enterpriseRepository.insert('roles', {
                roleCode,
                name,
                description: String(req.body?.description || '').trim(),
                category: req.body?.category || 'Custom',
                roleType: 'Custom',
                priority: Number(req.body?.priority ?? 45),
                department: String(req.body?.department || ''),
                associatedDesignation: String(req.body?.associatedDesignation || ''),
                reportingLevel: String(req.body?.reportingLevel || 'Standard'),
                templateId: String(req.body?.templateId || ''),
                status: req.body?.status === 'Inactive' ? 'Inactive' : 'Active',
                permissions,
                financialPermissions,
                assignedUsers: Array.isArray(req.body?.assignedUsers) ? req.body.assignedUsers : [],
                createdBy: actorName,
                history: [
                    {
                        id: `hist-${Date.now()}`,
                        action: 'Role Created',
                        details: `Created custom role "${name}" (${roleCode})`,
                        actor: actorName,
                        timestamp: new Date().toISOString(),
                    },
                ],
                organizationId: req.user?.organizationId || 'default_org',
            });
            (0, rbac_middleware_1.invalidateUserRbacCache)();
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: live.id,
                performedBy: actorName,
                role: live.role,
                module: 'Roles & Permission',
                action: 'create',
                actionType: 'Role Created',
                target: name,
                previousValue: 'None',
                newValue: `${name} (${saved.status})`,
                details: `Created custom role "${name}" [${roleCode}]`,
                ipAddress: req.ip || '',
                organizationId: req.user?.organizationId,
            });
            res.status(201).json({ success: true, data: saved });
        }
        catch (err) {
            next(err);
        }
    }
    async duplicateRole(req, res, next) {
        try {
            const live = await (0, rbac_middleware_1.resolveLiveUserContext)(req);
            const actorName = getActorLabel(req, live);
            const sourceId = String(req.params.id);
            const source = await enterprise_repository_1.enterpriseRepository.getById('roles', sourceId);
            if (!source) {
                return res.status(404).json({ success: false, message: 'Source role not found.' });
            }
            const existingRoles = await enterprise_repository_1.enterpriseRepository.ensureSeededRoles();
            const baseName = String(req.body?.name || `${source.name} Copy`).trim();
            let candidateName = baseName;
            let idx = 2;
            while (existingRoles.some((r) => String(r.name || '').trim().toLowerCase() === candidateName.toLowerCase())) {
                candidateName = `${baseName} ${idx++}`;
            }
            const maxNum = existingRoles.reduce((acc, r) => {
                const m = String(r.roleCode || '').match(/(\d+)/);
                return m ? Math.max(acc, Number(m[1])) : acc;
            }, 20);
            const roleCode = `ROLE-${String(maxNum + 1).padStart(3, '0')}`;
            const cloned = await enterprise_repository_1.enterpriseRepository.insert('roles', {
                roleCode,
                name: candidateName,
                description: source.description ? `Cloned from ${source.name}: ${source.description}` : `Cloned from ${source.name}`,
                category: source.category || 'Custom',
                roleType: 'Custom',
                priority: Number(source.priority ?? 45),
                department: source.department || '',
                associatedDesignation: source.associatedDesignation || '',
                reportingLevel: source.reportingLevel || 'Standard',
                templateId: source.templateId || '',
                status: 'Active',
                permissions: (0, rbacCatalog_1.normalizeModuleMatrix)(source.permissions),
                financialPermissions: (0, rbacCatalog_1.normalizeFinancialPerms)(source.financialPermissions, source.name, source.permissions),
                assignedUsers: [],
                createdBy: actorName,
                history: [
                    {
                        id: `hist-${Date.now()}`,
                        action: 'Role Duplicated',
                        details: `Duplicated from "${source.name}" into "${candidateName}"`,
                        actor: actorName,
                        timestamp: new Date().toISOString(),
                    },
                ],
                organizationId: req.user?.organizationId || 'default_org',
            });
            (0, rbac_middleware_1.invalidateUserRbacCache)();
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: live.id,
                performedBy: actorName,
                role: live.role,
                module: 'Roles & Permission',
                action: 'create',
                actionType: 'Role Created',
                target: candidateName,
                previousValue: source.name,
                newValue: candidateName,
                details: `Duplicated role "${source.name}" as custom role "${candidateName}" (${roleCode})`,
                ipAddress: req.ip || '',
                organizationId: req.user?.organizationId,
            });
            res.status(201).json({ success: true, data: cloned });
        }
        catch (err) {
            next(err);
        }
    }
    async updateRole(req, res, next) {
        try {
            const live = await (0, rbac_middleware_1.resolveLiveUserContext)(req);
            const actorName = getActorLabel(req, live);
            const id = String(req.params.id);
            const existing = await enterprise_repository_1.enterpriseRepository.getById('roles', id);
            if (!existing) {
                return res.status(404).json({ success: false, message: 'Role not found.' });
            }
            const nextName = req.body?.name ? String(req.body.name).trim() : existing.name;
            if (nextName.toLowerCase() !== String(existing.name || '').trim().toLowerCase()) {
                if (existing.roleType === 'System') {
                    return res.status(400).json({ success: false, message: 'System role names cannot be renamed.' });
                }
                const allRoles = await enterprise_repository_1.enterpriseRepository.ensureSeededRoles();
                if (allRoles.some((r) => String(r.id) !== id && String(r.name || '').trim().toLowerCase() === nextName.toLowerCase())) {
                    return res.status(409).json({ success: false, message: `A role named "${nextName}" already exists.` });
                }
            }
            // Protect root Super Admin role from deactivation or stripping core RBAC control
            if ((0, rbac_middleware_1.isSuperAdminRole)(existing.name)) {
                if (req.body?.status === 'Inactive') {
                    return res.status(400).json({ success: false, message: 'Super Admin role cannot be deactivated.' });
                }
                if (req.body?.permissions && (!req.body.permissions['Roles & Permission']?.view || !req.body.permissions['Roles & Permission']?.edit)) {
                    return res.status(400).json({ success: false, message: 'Super Admin must retain Roles & Permission administrative access.' });
                }
            }
            const nextPermissions = req.body?.permissions ? (0, rbacCatalog_1.normalizeModuleMatrix)(req.body.permissions) : existing.permissions;
            const nextFinancial = req.body?.financialPermissions
                ? (0, rbacCatalog_1.normalizeFinancialPerms)(req.body.financialPermissions, nextName, nextPermissions)
                : existing.financialPermissions;
            const diff = computeMatrixDiff(existing.permissions, nextPermissions, existing.financialPermissions, nextFinancial);
            const statusChanged = req.body?.status && req.body.status !== existing.status;
            const historyDetailsParts = [];
            if (diff.added.length > 0)
                historyDetailsParts.push(`+${diff.added.length} granted`);
            if (diff.removed.length > 0)
                historyDetailsParts.push(`-${diff.removed.length} revoked`);
            if (statusChanged)
                historyDetailsParts.push(`status ${existing.status} → ${req.body.status}`);
            if (historyDetailsParts.length === 0)
                historyDetailsParts.push(`Updated settings for "${nextName}"`);
            const prevHistory = Array.isArray(existing.history) ? existing.history : [];
            const updatePayload = {
                ...req.body,
                name: nextName,
                roleType: existing.roleType, // Prevent arbitrary conversion of System/Custom flags
                permissions: nextPermissions,
                financialPermissions: nextFinancial,
                history: Array.isArray(req.body?.history)
                    ? req.body.history
                    : [
                        ...prevHistory,
                        {
                            id: `hist-${Date.now()}`,
                            action: statusChanged ? 'Role Status Changed' : 'Permissions Updated',
                            details: historyDetailsParts.join(' • '),
                            actor: actorName,
                            timestamp: new Date().toISOString(),
                        },
                    ],
            };
            const updated = await enterprise_repository_1.enterpriseRepository.update('roles', id, updatePayload);
            (0, rbac_middleware_1.invalidateUserRbacCache)();
            let actionType = 'Role Updated';
            if (statusChanged)
                actionType = 'Role Status Changed';
            else if (diff.sensitiveChanged)
                actionType = 'Privileged Access';
            else if (diff.added.length > 0 && diff.removed.length === 0)
                actionType = 'Permission Granted';
            else if (diff.removed.length > 0 && diff.added.length === 0)
                actionType = 'Permission Revoked';
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: live.id,
                performedBy: actorName,
                role: existing.name || nextName,
                module: diff.affectedModules[0] || 'Roles & Permission',
                action: 'edit',
                actionType,
                target: existing.name || id,
                previousValue: diff.removed.slice(0, 6).join(', ') || (statusChanged ? existing.status : `${diff.affectedModules.length} modules`),
                newValue: diff.added.slice(0, 6).join(', ') || (statusChanged ? req.body.status : historyDetailsParts.join(' • ')),
                details: `Updated role "${existing.name}" (${historyDetailsParts.join(' • ')})`,
                ipAddress: req.ip || '',
                organizationId: req.user?.organizationId,
            });
            res.json({ success: true, data: updated, diff });
        }
        catch (err) {
            next(err);
        }
    }
    async deleteRole(req, res, next) {
        try {
            const live = await (0, rbac_middleware_1.resolveLiveUserContext)(req);
            const actorName = getActorLabel(req, live);
            const id = String(req.params.id);
            const existing = await enterprise_repository_1.enterpriseRepository.getById('roles', id);
            if (!existing) {
                return res.status(404).json({ success: false, message: 'Role not found.' });
            }
            if (existing.roleType === 'System') {
                return res.status(400).json({ success: false, message: 'Predefined system roles are protected from deletion.' });
            }
            const { data: usersWithRole } = await database_1.supabase
                .from('users')
                .select('id, role')
                .ilike('role', String(existing.name || ''));
            if (usersWithRole && usersWithRole.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: `Cannot delete "${existing.name}" while ${usersWithRole.length} user(s) are still assigned to it. Reassign users first.`,
                });
            }
            await enterprise_repository_1.enterpriseRepository.remove('roles', id);
            (0, rbac_middleware_1.invalidateUserRbacCache)();
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: live.id,
                performedBy: actorName,
                role: live.role,
                module: 'Roles & Permission',
                action: 'delete',
                actionType: 'Role Deleted',
                target: existing.name,
                previousValue: existing.name,
                newValue: 'Deleted',
                details: `Deleted custom role "${existing.name}"`,
                ipAddress: req.ip || '',
                organizationId: req.user?.organizationId,
            });
            res.json({ success: true, message: 'Role deleted' });
        }
        catch (err) {
            next(err);
        }
    }
    async bulkAssignRole(req, res, next) {
        try {
            const live = await (0, rbac_middleware_1.resolveLiveUserContext)(req);
            const actorName = getActorLabel(req, live);
            const userIds = Array.isArray(req.body?.userIds) ? req.body.userIds.map(String) : [];
            const targetRoleName = String(req.body?.roleName || '').trim();
            if (userIds.length === 0 || !targetRoleName) {
                return res.status(400).json({ success: false, message: 'Select at least one employee/user and a target role.' });
            }
            const allRoles = await enterprise_repository_1.enterpriseRepository.ensureSeededRoles();
            const targetRole = allRoles.find((r) => String(r.name || '').toLowerCase() === targetRoleName.toLowerCase());
            if (!targetRole) {
                return res.status(404).json({ success: false, message: `Target role "${targetRoleName}" does not exist.` });
            }
            if (targetRole.status === 'Inactive') {
                return res.status(400).json({ success: false, message: `Cannot assign inactive role "${targetRole.name}".` });
            }
            // Fetch current users to validate final Super Admin protection
            const { data: allUsers, error: fetchErr } = await database_1.supabase
                .from('users')
                .select('id, email, "firstName", "lastName", role, "isActive", status');
            if (fetchErr)
                throw fetchErr;
            const userMap = new Map((allUsers || []).map((u) => [String(u.id), u]));
            const activeSuperAdmins = (allUsers || []).filter((u) => {
                const effActive = Boolean(u.isActive) && u.status !== 'Inactive' && u.status !== 'Suspended';
                return effActive && (0, rbac_middleware_1.isSuperAdminRole)(u.role);
            });
            if (!(0, rbac_middleware_1.isSuperAdminRole)(targetRole.name) && activeSuperAdmins.length > 0) {
                const demotedSuperAdmins = activeSuperAdmins.filter((sa) => userIds.includes(String(sa.id)));
                if (demotedSuperAdmins.length >= activeSuperAdmins.length) {
                    return res.status(400).json({
                        success: false,
                        message: 'Security policy violation: At least one active Super Admin account must remain assigned.',
                    });
                }
            }
            const now = new Date().toISOString();
            const updatedUsers = [];
            for (const uid of userIds) {
                const current = userMap.get(uid);
                if (!current)
                    continue;
                const previousRole = current.role || 'Employee';
                const { error: updErr } = await database_1.supabase
                    .from('users')
                    .update({ role: targetRole.name, updatedAt: now })
                    .eq('id', uid);
                if (updErr)
                    throw updErr;
                (0, rbac_middleware_1.invalidateUserRbacCache)(uid);
                updatedUsers.push({ id: uid, email: current.email, previousRole, newRole: targetRole.name });
                const empName = `${current.firstName || ''} ${current.lastName || ''}`.trim() || current.email;
                await enterprise_repository_1.enterpriseRepository.logAccess({
                    actor: live.id,
                    performedBy: actorName,
                    affectedEmployee: empName,
                    role: targetRole.name,
                    module: 'Roles & Permission',
                    action: 'assign',
                    actionType: previousRole ? 'User Role Changed' : 'User Role Assigned',
                    target: current.email || uid,
                    previousValue: (0, rbac_middleware_1.normalizeRoleName)(previousRole),
                    newValue: targetRole.name,
                    details: `Assigned role "${targetRole.name}" to ${empName} (${current.email})`,
                    ipAddress: req.ip || '',
                    organizationId: req.user?.organizationId,
                });
            }
            res.json({
                success: true,
                message: `Assigned "${targetRole.name}" to ${updatedUsers.length} user(s).`,
                data: updatedUsers,
            });
        }
        catch (err) {
            next(err);
        }
    }
    async removeRoleAssignment(req, res, next) {
        try {
            const live = await (0, rbac_middleware_1.resolveLiveUserContext)(req);
            const actorName = getActorLabel(req, live);
            const userId = String(req.body?.userId || '').trim();
            if (!userId) {
                return res.status(400).json({ success: false, message: 'userId is required.' });
            }
            const { data: allUsers, error: fetchErr } = await database_1.supabase
                .from('users')
                .select('id, email, "firstName", "lastName", role, "isActive", status');
            if (fetchErr)
                throw fetchErr;
            const targetUser = (allUsers || []).find((u) => String(u.id) === userId);
            if (!targetUser) {
                return res.status(404).json({ success: false, message: 'User not found.' });
            }
            if ((0, rbac_middleware_1.isSuperAdminRole)(targetUser.role)) {
                const activeSuperAdmins = (allUsers || []).filter((u) => {
                    const effActive = Boolean(u.isActive) && u.status !== 'Inactive' && u.status !== 'Suspended';
                    return effActive && (0, rbac_middleware_1.isSuperAdminRole)(u.role);
                });
                if (activeSuperAdmins.length <= 1 && activeSuperAdmins.some((u) => String(u.id) === userId)) {
                    return res.status(400).json({
                        success: false,
                        message: 'Security policy violation: Cannot remove access from the final active Super Admin.',
                    });
                }
            }
            const fallbackRole = String(req.body?.fallbackRole || 'Guest / Read Only');
            const now = new Date().toISOString();
            const { error: updErr } = await database_1.supabase
                .from('users')
                .update({ role: fallbackRole, updatedAt: now })
                .eq('id', userId);
            if (updErr)
                throw updErr;
            (0, rbac_middleware_1.invalidateUserRbacCache)(userId);
            const empName = `${targetUser.firstName || ''} ${targetUser.lastName || ''}`.trim() || targetUser.email;
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: live.id,
                performedBy: actorName,
                affectedEmployee: empName,
                role: fallbackRole,
                module: 'Roles & Permission',
                action: 'assign',
                actionType: 'User Access Removed',
                target: targetUser.email || userId,
                previousValue: (0, rbac_middleware_1.normalizeRoleName)(targetUser.role),
                newValue: fallbackRole,
                details: `Removed elevated role from ${empName}; reverted access to "${fallbackRole}"`,
                ipAddress: req.ip || '',
                organizationId: req.user?.organizationId,
            });
            res.json({ success: true, message: `Reverted ${empName} to "${fallbackRole}".` });
        }
        catch (err) {
            next(err);
        }
    }
    async getAccessLogs(req, res, next) {
        try {
            let logs = await enterprise_repository_1.enterpriseRepository.list('access_logs');
            const q = String(req.query.search || '').trim().toLowerCase();
            const roleFilter = String(req.query.role || '').trim().toLowerCase();
            const moduleFilter = String(req.query.module || '').trim().toLowerCase();
            const actionTypeFilter = String(req.query.actionType || '').trim().toLowerCase();
            const statusFilter = String(req.query.status || '').trim().toLowerCase();
            const userFilter = String(req.query.user || '').trim().toLowerCase();
            const startDate = String(req.query.startDate || '').trim();
            const endDate = String(req.query.endDate || '').trim();
            if (q || roleFilter || moduleFilter || actionTypeFilter || statusFilter || userFilter || startDate || endDate) {
                logs = logs.filter((log) => {
                    if (roleFilter && roleFilter !== 'all' && String(log.role || '').toLowerCase() !== roleFilter)
                        return false;
                    if (moduleFilter && moduleFilter !== 'all' && String(log.module || '').toLowerCase() !== moduleFilter)
                        return false;
                    if (actionTypeFilter && actionTypeFilter !== 'all' && String(log.actionType || log.action || '').toLowerCase() !== actionTypeFilter)
                        return false;
                    if (statusFilter && statusFilter !== 'all' && String(log.status || '').toLowerCase() !== statusFilter)
                        return false;
                    if (userFilter && !`${log.performedBy || ''} ${log.actor || ''} ${log.affectedEmployee || ''}`.toLowerCase().includes(userFilter))
                        return false;
                    if (startDate && String(log.createdAt || '') < startDate)
                        return false;
                    if (endDate && String(log.createdAt || '') > `${endDate}T23:59:59.999Z`)
                        return false;
                    if (q) {
                        const hay = `${log.activityCode || ''} ${log.id || ''} ${log.performedBy || ''} ${log.actor || ''} ${log.affectedEmployee || ''} ${log.role || ''} ${log.module || ''} ${log.action || ''} ${log.actionType || ''} ${log.target || ''} ${log.details || ''} ${log.previousValue || ''} ${log.newValue || ''}`.toLowerCase();
                        if (!hay.includes(q))
                            return false;
                    }
                    return true;
                });
            }
            const page = Math.max(1, Number(req.query.page || 1));
            const limit = Number(req.query.limit || 0);
            const total = logs.length;
            const items = limit > 0 ? logs.slice((page - 1) * limit, page * limit) : logs;
            res.json({
                success: true,
                data: items,
                meta: {
                    total,
                    page,
                    limit: limit || total,
                    totalPages: limit > 0 ? Math.max(1, Math.ceil(total / limit)) : 1,
                },
            });
        }
        catch (err) {
            next(err);
        }
    }
    async createAccessLog(req, res, next) {
        try {
            const live = await (0, rbac_middleware_1.resolveLiveUserContext)(req);
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: req.body.actor || live.id,
                performedBy: req.body.performedBy || getActorLabel(req, live),
                affectedEmployee: req.body.affectedEmployee,
                role: req.body.role || live.role,
                module: req.body.module || 'System',
                action: req.body.action || 'view',
                actionType: req.body.actionType,
                target: req.body.target,
                previousValue: req.body.previousValue,
                newValue: req.body.newValue,
                details: req.body.details,
                ipAddress: req.ip || '',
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
    async getUsers(_req, res, next) {
        try {
            let rows = [];
            const { data, error } = await database_1.supabase
                .from('users')
                .select('id, email, "firstName", "lastName", avatar, role, "isActive", "organizationId", username, "employeeId", department, designation, "twoFactorEnabled", status, "invitationSent", "lastLogin", "failedLoginAttempts", "lockedUntil", "createdAt", "updatedAt"')
                .order('createdAt', { ascending: false });
            if (error) {
                const fallback = await database_1.supabase
                    .from('users')
                    .select('id, email, "firstName", "lastName", avatar, role, "isActive", "organizationId", "failedLoginAttempts", "lockedUntil", "createdAt", "updatedAt"')
                    .order('createdAt', { ascending: false });
                if (fallback.error)
                    throw fallback.error;
                rows = fallback.data || [];
            }
            else {
                rows = data || [];
            }
            // Count active sessions (without exposing raw token strings)
            const activeSessionCountMap = new Map();
            try {
                const { data: activeTokens } = await database_1.supabase
                    .from('refresh_tokens')
                    .select('id, "userId", revoked, "expiresAt"')
                    .eq('revoked', false);
                const nowMs = Date.now();
                for (const t of activeTokens || []) {
                    if (t.expiresAt && new Date(t.expiresAt).getTime() > nowMs) {
                        const uid = String(t.userId);
                        activeSessionCountMap.set(uid, (activeSessionCountMap.get(uid) || 0) + 1);
                    }
                }
            }
            catch {
                // Optional session summary
            }
            const extraMap = (0, user_repository_1.readLocalProfiles)();
            const enriched = rows.map((u) => {
                const extra = extraMap[String(u.id)] || {};
                const lockedActive = Boolean(u.lockedUntil && new Date(u.lockedUntil).getTime() > Date.now());
                const merged = {
                    ...extra,
                    ...u,
                    username: u.username || extra.username || (u.email ? String(u.email).split('@')[0] : ''),
                    phone: u.phone || extra.phone || '',
                    avatar: u.avatar || extra.avatar || null,
                    employeeId: u.employeeId || extra.employeeId || null,
                    department: u.department || extra.department || '',
                    designation: u.designation || extra.designation || '',
                    reportingManager: u.reportingManager || extra.reportingManager || '',
                    employmentType: u.employmentType || extra.employmentType || '',
                    twoFactorEnabled: u.twoFactorEnabled ?? extra.twoFactorEnabled ?? false,
                    loginAccess: extra.loginAccess !== undefined ? extra.loginAccess : true,
                    forcePasswordChange: Boolean(extra.forcePasswordChange),
                    invitationSent: Boolean(u.invitationSent || extra.invitationSent),
                    invitationSentAt: extra.invitationSentAt || null,
                    invitationExpiresAt: extra.invitationExpiresAt || null,
                    accountExpiresAt: extra.accountExpiresAt || null,
                    passwordChangedAt: extra.passwordChangedAt || u.updatedAt || u.createdAt || null,
                    lastLogin: u.lastLogin || extra.lastLogin || null,
                    createdBy: extra.createdBy || 'System',
                    modifiedBy: extra.modifiedBy || null,
                    status: lockedActive ? 'Locked' : (u.status || extra.status || (u.isActive ? 'Active' : 'Inactive')),
                    isLocked: lockedActive,
                    activeSessionCount: activeSessionCountMap.get(String(u.id)) || 0,
                };
                delete merged.passwordHash;
                delete merged.passwordResetToken;
                delete merged.password;
                return merged;
            });
            res.json({ success: true, data: enriched });
        }
        catch (err) {
            next(err);
        }
    }
    async createUser(req, res, next) {
        try {
            const live = await (0, rbac_middleware_1.resolveLiveUserContext)(req);
            const actorName = getActorLabel(req, live);
            const normalizedEmail = String(req.body.email || '').trim().toLowerCase();
            if (!normalizedEmail)
                return res.status(400).json({ success: false, message: 'Email is required' });
            const { data: existing } = await database_1.supabase.from('users').select('id').ilike('email', normalizedEmail).limit(1).maybeSingle();
            if (existing) {
                return res.status(409).json({ success: false, message: 'A CRM user with this email already exists.' });
            }
            const username = String(req.body.username || normalizedEmail.split('@')[0]).trim();
            const setupMethod = String(req.body.passwordSetupMethod || 'manual');
            const rawPass = String(req.body.password || '').trim();
            if (setupMethod === 'manual' && rawPass && rawPass.length < 8) {
                return res.status(400).json({ success: false, message: 'Password policy requires at least 8 characters.' });
            }
            const passwordToHash = rawPass || `Nx!${crypto_1.default.randomBytes(12).toString('base64url')}`;
            const passwordHash = await bcrypt_1.default.hash(passwordToHash, 10);
            const fullName = String(req.body.fullName || username || normalizedEmail.split('@')[0]);
            const parts = fullName.trim().split(/\s+/);
            const firstName = req.body.firstName || parts[0] || 'User';
            const lastName = req.body.lastName || parts.slice(1).join(' ') || '';
            const accountStatus = req.body.status || (req.body.sendInvitation ? 'Pending' : 'Active');
            const nowIso = new Date().toISOString();
            const defaultInviteExp = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
            const payload = {
                email: normalizedEmail,
                passwordHash,
                firstName,
                lastName,
                avatar: req.body.avatar || null,
                role: req.body.role || 'Employee',
                isActive: accountStatus === 'Active',
                organizationId: req.user?.organizationId || 'default_org',
                username,
                employeeId: req.body.employeeId || null,
                department: req.body.department || '',
                designation: req.body.designation || '',
                twoFactorEnabled: Boolean(req.body.twoFactorEnabled),
                status: accountStatus,
                invitationSent: Boolean(req.body.sendInvitation || accountStatus === 'Pending'),
                failedLoginAttempts: 0,
                createdAt: nowIso,
                updatedAt: nowIso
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
            const extraData = {
                username,
                phone: String(req.body.phone || ''),
                avatar: req.body.avatar || null,
                employeeId: req.body.employeeId || null,
                department: req.body.department || '',
                designation: req.body.designation || '',
                reportingManager: String(req.body.reportingManager || ''),
                employmentType: String(req.body.employmentType || ''),
                status: accountStatus,
                twoFactorEnabled: Boolean(req.body.twoFactorEnabled),
                loginAccess: req.body.loginAccess !== false,
                forcePasswordChange: Boolean(req.body.forcePasswordChange ?? (setupMethod !== 'manual')),
                passwordSetupMethod: setupMethod,
                invitationSent: Boolean(req.body.sendInvitation || accountStatus === 'Pending'),
                invitationSentAt: req.body.sendInvitation ? nowIso : null,
                invitationExpiresAt: req.body.invitationExpiresAt || (req.body.sendInvitation ? defaultInviteExp : null),
                accountExpiresAt: req.body.accountExpiresAt || null,
                passwordChangedAt: nowIso,
                createdBy: actorName,
                modifiedBy: actorName,
            };
            if (createdUser?.id) {
                (0, user_repository_1.setLocalProfileExtra)(String(createdUser.id), extraData);
                createdUser = { ...createdUser, ...extraData };
                delete createdUser.passwordHash;
            }
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: live.id,
                performedBy: actorName,
                affectedEmployee: fullName,
                role: payload.role,
                module: 'Users',
                action: 'create',
                actionType: req.body.sendInvitation ? 'Invitation Sent' : 'User Created',
                target: normalizedEmail,
                previousValue: 'None',
                newValue: `${payload.role} (${accountStatus})`,
                details: `Created user account for ${normalizedEmail} (${accountStatus}, Role: ${payload.role})`,
                ipAddress: req.ip || '',
                organizationId: req.user?.organizationId,
            });
            res.status(201).json({ success: true, data: createdUser });
        }
        catch (err) {
            next(err);
        }
    }
    async updateUser(req, res, next) {
        try {
            const live = await (0, rbac_middleware_1.resolveLiveUserContext)(req);
            const actorName = getActorLabel(req, live);
            const id = String(req.params.id);
            const statusVal = req.body.status;
            const isActive = statusVal !== undefined ? statusVal === 'Active' : req.body.isActive;
            // Protect the final active Super Admin account from demotion, suspension or deactivation
            const { data: allUsers } = await database_1.supabase
                .from('users')
                .select('id, email, "firstName", "lastName", role, "isActive", status');
            const targetUser = (allUsers || []).find((u) => String(u.id) === id);
            if (targetUser && (0, rbac_middleware_1.isSuperAdminRole)(targetUser.role)) {
                const nextRole = req.body.role !== undefined ? req.body.role : targetUser.role;
                const nextActive = isActive !== undefined ? isActive : Boolean(targetUser.isActive);
                const demoting = !(0, rbac_middleware_1.isSuperAdminRole)(nextRole) || !nextActive || statusVal === 'Suspended' || req.body.loginAccess === false;
                if (demoting) {
                    const activeSuperAdmins = (allUsers || []).filter((u) => {
                        const effActive = Boolean(u.isActive) && u.status !== 'Inactive' && u.status !== 'Suspended';
                        return effActive && (0, rbac_middleware_1.isSuperAdminRole)(u.role);
                    });
                    if (activeSuperAdmins.length <= 1 && activeSuperAdmins.some((u) => String(u.id) === id)) {
                        return res.status(400).json({
                            success: false,
                            message: 'Security policy: Cannot demote, suspend, or deactivate the final active Super Admin account.',
                        });
                    }
                }
            }
            if (req.user?.id === id && (statusVal === 'Suspended' || statusVal === 'Inactive' || isActive === false)) {
                return res.status(400).json({
                    success: false,
                    message: 'You cannot suspend or deactivate your own currently logged-in session.',
                });
            }
            const payload = {
                ...req.body,
                ...(isActive !== undefined ? { isActive } : {}),
                updatedAt: new Date().toISOString()
            };
            delete payload.password;
            delete payload.passwordHash;
            delete payload.passwordResetToken;
            if (req.body.fullName && !req.body.firstName) {
                const parts = String(req.body.fullName).trim().split(/\s+/);
                payload.firstName = parts[0] || 'User';
                payload.lastName = parts.slice(1).join(' ') || '';
                delete payload.fullName;
            }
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
            (0, user_repository_1.setLocalProfileExtra)(id, { ...payload, modifiedBy: actorName });
            if (updatedUser) {
                updatedUser = { ...updatedUser, ...payload, modifiedBy: actorName };
                delete updatedUser.passwordHash;
            }
            // Immediately revoke active refresh tokens if deactivated, suspended, or login access removed
            if (statusVal === 'Suspended' || statusVal === 'Inactive' || isActive === false || req.body.loginAccess === false) {
                try {
                    await token_repository_1.tokenRepository.revokeAllUserTokens(id);
                }
                catch {
                    // Non-fatal
                }
            }
            (0, rbac_middleware_1.invalidateUserRbacCache)(id);
            const empName = targetUser ? `${targetUser.firstName || ''} ${targetUser.lastName || ''}`.trim() || targetUser.email : id;
            const roleChanged = Boolean(req.body.role && targetUser?.role && (0, rbac_middleware_1.normalizeRoleName)(req.body.role) !== (0, rbac_middleware_1.normalizeRoleName)(targetUser.role));
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: live.id,
                performedBy: actorName,
                affectedEmployee: empName,
                role: req.body.role || live.role,
                module: roleChanged ? 'Roles & Permission' : 'Users',
                action: roleChanged ? 'assign' : 'edit',
                actionType: roleChanged ? 'User Role Changed' : (statusVal ? `Account ${statusVal}` : 'Privileged Access'),
                target: targetUser?.email || id,
                previousValue: targetUser ? (0, rbac_middleware_1.normalizeRoleName)(targetUser.role) : '',
                newValue: req.body.role || statusVal || 'Updated',
                details: roleChanged
                    ? `Changed role for ${empName} from "${(0, rbac_middleware_1.normalizeRoleName)(targetUser?.role)}" to "${req.body.role}"`
                    : `Updated account settings (${statusVal || (req.body.twoFactorEnabled !== undefined ? `2FA=${req.body.twoFactorEnabled}` : 'profile')}) for ${empName}`,
                ipAddress: req.ip || '',
                organizationId: req.user?.organizationId
            });
            res.json({ success: true, data: updatedUser });
        }
        catch (err) {
            next(err);
        }
    }
    async uploadUserAvatar(req, res, next) {
        try {
            const id = String(req.params.id);
            const file = req.file;
            if (!file)
                return res.status(400).json({ success: false, message: 'No image file uploaded' });
            const avatar = `/uploads/${file.filename}`;
            await database_1.supabase.from('users').update({ avatar, updatedAt: new Date().toISOString() }).eq('id', id);
            (0, user_repository_1.setLocalProfileExtra)(id, { avatar });
            res.json({ success: true, avatar });
        }
        catch (err) {
            next(err);
        }
    }
    async unlockUser(req, res, next) {
        try {
            const live = await (0, rbac_middleware_1.resolveLiveUserContext)(req);
            const actorName = getActorLabel(req, live);
            const id = String(req.params.id);
            const nowIso = new Date().toISOString();
            const { error } = await database_1.supabase
                .from('users')
                .update({ failedLoginAttempts: 0, lockedUntil: null, isActive: true, updatedAt: nowIso })
                .eq('id', id);
            if (error)
                throw error;
            (0, user_repository_1.setLocalProfileExtra)(id, { failedLoginAttempts: 0, lockedUntil: null, status: 'Active', modifiedBy: actorName });
            (0, rbac_middleware_1.invalidateUserRbacCache)(id);
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: live.id,
                performedBy: actorName,
                role: live.role,
                module: 'Users',
                action: 'edit',
                actionType: 'Account Unlocked',
                target: id,
                details: `Unlocked user account and reset failed login attempts`,
                ipAddress: req.ip || '',
                organizationId: req.user?.organizationId,
            });
            res.json({ success: true, message: 'User account unlocked cleanly.' });
        }
        catch (err) {
            next(err);
        }
    }
    async resetUserPassword(req, res, next) {
        try {
            const live = await (0, rbac_middleware_1.resolveLiveUserContext)(req);
            const actorName = getActorLabel(req, live);
            const id = String(req.params.id);
            const newPass = String(req.body.newPassword || '').trim();
            if (newPass.length < 8) {
                return res.status(400).json({ success: false, message: 'Password must be at least 8 characters long.' });
            }
            const passwordHash = await bcrypt_1.default.hash(newPass, 10);
            const nowIso = new Date().toISOString();
            const { error } = await database_1.supabase
                .from('users')
                .update({ passwordHash, updatedAt: nowIso })
                .eq('id', id);
            if (error)
                throw error;
            (0, user_repository_1.setLocalProfileExtra)(id, {
                passwordChangedAt: nowIso,
                forcePasswordChange: Boolean(req.body.forcePasswordChange),
                modifiedBy: actorName,
            });
            try {
                await token_repository_1.tokenRepository.revokeAllUserTokens(id);
            }
            catch {
                // Non-fatal
            }
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: live.id,
                performedBy: actorName,
                role: live.role,
                module: 'Users',
                action: 'edit',
                actionType: 'Password Reset',
                target: id,
                details: 'Reset user password and invalidated active sessions',
                ipAddress: req.ip || '',
                organizationId: req.user?.organizationId,
            });
            res.json({ success: true, message: 'Password reset and existing sessions revoked.' });
        }
        catch (err) {
            next(err);
        }
    }
    async inviteUser(req, res, next) {
        try {
            const live = await (0, rbac_middleware_1.resolveLiveUserContext)(req);
            const actorName = getActorLabel(req, live);
            const id = String(req.params.id);
            const nowIso = new Date().toISOString();
            const expiresAt = req.body.invitationExpiresAt || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
            await database_1.supabase.from('users').update({ invitationSent: true, updatedAt: nowIso }).eq('id', id);
            (0, user_repository_1.setLocalProfileExtra)(id, { invitationSent: true, invitationSentAt: nowIso, invitationExpiresAt: expiresAt, modifiedBy: actorName });
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: live.id,
                performedBy: actorName,
                role: live.role,
                module: 'Users',
                action: 'edit',
                actionType: 'Invitation Sent',
                target: id,
                details: `Sent email invitation (expires ${new Date(expiresAt).toLocaleDateString()})`,
                ipAddress: req.ip || '',
                organizationId: req.user?.organizationId,
            });
            res.json({ success: true, message: 'Invitation email queued/dispatched', invitationExpiresAt: expiresAt });
        }
        catch (err) {
            next(err);
        }
    }
    async getUserLoginHistory(req, res, next) {
        try {
            const id = String(req.params.id);
            const [{ data: historyRows }, { data: sessionRows }] = await Promise.all([
                database_1.supabase
                    .from('login_history')
                    .select('*')
                    .eq('userId', id)
                    .order('createdAt', { ascending: false })
                    .limit(30),
                database_1.supabase
                    .from('refresh_tokens')
                    .select('id, "userId", revoked, "expiresAt", "createdAt"')
                    .eq('userId', id)
                    .order('createdAt', { ascending: false })
                    .limit(15),
            ]);
            const nowMs = Date.now();
            const sessions = (sessionRows || []).map((s) => ({
                id: s.id,
                userId: s.userId,
                createdAt: s.createdAt,
                expiresAt: s.expiresAt,
                revoked: Boolean(s.revoked),
                status: s.revoked ? 'Revoked' : (s.expiresAt && new Date(s.expiresAt).getTime() <= nowMs ? 'Expired' : 'Active'),
            }));
            res.json({ success: true, data: historyRows || [], sessions });
        }
        catch {
            res.json({ success: true, data: [], sessions: [] });
        }
    }
    async revokeUserSessions(req, res, next) {
        try {
            const live = await (0, rbac_middleware_1.resolveLiveUserContext)(req);
            const actorName = getActorLabel(req, live);
            const id = String(req.params.id);
            const sessionId = req.body?.sessionId ? String(req.body.sessionId) : null;
            if (sessionId) {
                const { error } = await database_1.supabase.from('refresh_tokens').update({ revoked: true }).eq('id', sessionId).eq('userId', id);
                if (error)
                    throw error;
            }
            else {
                await token_repository_1.tokenRepository.revokeAllUserTokens(id);
            }
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: live.id,
                performedBy: actorName,
                role: live.role,
                module: 'Users',
                action: 'edit',
                actionType: 'Sessions Revoked',
                target: id,
                details: sessionId ? `Revoked user session ${sessionId}` : 'Revoked all active user sessions',
                ipAddress: req.ip || '',
                organizationId: req.user?.organizationId,
            });
            res.json({ success: true, message: sessionId ? 'Session revoked.' : 'All active sessions revoked.' });
        }
        catch (err) {
            next(err);
        }
    }
    async getAllLoginActivity(req, res, next) {
        try {
            const [{ data: logs }, { data: users }, { data: tokens }] = await Promise.all([
                database_1.supabase.from('login_history').select('*').order('createdAt', { ascending: false }).limit(200),
                database_1.supabase.from('users').select('id, email, "firstName", "lastName", role'),
                database_1.supabase.from('refresh_tokens').select('id, "userId", revoked, "expiresAt"').eq('revoked', false),
            ]);
            const userMap = new Map((users || []).map((u) => [String(u.id), u]));
            const nowMs = Date.now();
            const activeUserIds = new Set((tokens || [])
                .filter((t) => !t.revoked && (!t.expiresAt || new Date(t.expiresAt).getTime() > nowMs))
                .map((t) => String(t.userId)));
            const enriched = (logs || []).map((row) => {
                const u = row.userId ? userMap.get(String(row.userId)) : null;
                return {
                    ...row,
                    userName: u ? `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email : row.emailAttempt || 'Unknown',
                    userRole: u?.role || '',
                    sessionStatus: row.userId && activeUserIds.has(String(row.userId)) ? 'Active Session' : 'Expired / Signed Out',
                };
            });
            res.json({ success: true, data: enriched });
        }
        catch {
            res.json({ success: true, data: [] });
        }
    }
    async bulkUserAction(req, res, next) {
        try {
            const live = await (0, rbac_middleware_1.resolveLiveUserContext)(req);
            const actorName = getActorLabel(req, live);
            const userIds = Array.isArray(req.body?.userIds) ? req.body.userIds.map(String) : [];
            const action = String(req.body?.action || '');
            const roleName = String(req.body?.roleName || '').trim();
            if (userIds.length === 0 || !action) {
                return res.status(400).json({ success: false, message: 'Select at least one user and an action.' });
            }
            const { data: allUsers, error: fetchErr } = await database_1.supabase
                .from('users')
                .select('id, email, "firstName", "lastName", role, "isActive", status');
            if (fetchErr)
                throw fetchErr;
            const activeSuperAdmins = (allUsers || []).filter((u) => {
                const effActive = Boolean(u.isActive) && u.status !== 'Inactive' && u.status !== 'Suspended';
                return effActive && (0, rbac_middleware_1.isSuperAdminRole)(u.role);
            });
            if (['deactivate', 'suspend'].includes(action) || (action === 'assign_role' && !(0, rbac_middleware_1.isSuperAdminRole)(roleName))) {
                const touchedSuperAdmins = activeSuperAdmins.filter((sa) => userIds.includes(String(sa.id)));
                if (touchedSuperAdmins.length > 0 && touchedSuperAdmins.length >= activeSuperAdmins.length) {
                    return res.status(400).json({
                        success: false,
                        message: 'Security policy: Cannot deactivate, suspend, or demote the final active Super Admin account.',
                    });
                }
                if (['deactivate', 'suspend'].includes(action) && req.user?.id && userIds.includes(req.user.id)) {
                    return res.status(400).json({
                        success: false,
                        message: 'You cannot suspend or deactivate your own logged-in session.',
                    });
                }
            }
            const nowIso = new Date().toISOString();
            let affected = 0;
            for (const uid of userIds) {
                if (action === 'activate') {
                    await database_1.supabase.from('users').update({ status: 'Active', isActive: true, updatedAt: nowIso }).eq('id', uid);
                    (0, user_repository_1.setLocalProfileExtra)(uid, { status: 'Active', isActive: true, modifiedBy: actorName });
                    affected += 1;
                }
                else if (action === 'deactivate') {
                    await database_1.supabase.from('users').update({ status: 'Inactive', isActive: false, updatedAt: nowIso }).eq('id', uid);
                    (0, user_repository_1.setLocalProfileExtra)(uid, { status: 'Inactive', isActive: false, modifiedBy: actorName });
                    try {
                        await token_repository_1.tokenRepository.revokeAllUserTokens(uid);
                    }
                    catch { /* ignore */ }
                    affected += 1;
                }
                else if (action === 'suspend') {
                    await database_1.supabase.from('users').update({ status: 'Suspended', isActive: false, updatedAt: nowIso }).eq('id', uid);
                    (0, user_repository_1.setLocalProfileExtra)(uid, { status: 'Suspended', isActive: false, modifiedBy: actorName });
                    try {
                        await token_repository_1.tokenRepository.revokeAllUserTokens(uid);
                    }
                    catch { /* ignore */ }
                    affected += 1;
                }
                else if (action === 'assign_role' && roleName) {
                    await database_1.supabase.from('users').update({ role: roleName, updatedAt: nowIso }).eq('id', uid);
                    (0, user_repository_1.setLocalProfileExtra)(uid, { role: roleName, modifiedBy: actorName });
                    affected += 1;
                }
                else if (action === 'send_invitation') {
                    const exp = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
                    await database_1.supabase.from('users').update({ invitationSent: true, updatedAt: nowIso }).eq('id', uid);
                    (0, user_repository_1.setLocalProfileExtra)(uid, { invitationSent: true, invitationSentAt: nowIso, invitationExpiresAt: exp, modifiedBy: actorName });
                    affected += 1;
                }
                (0, rbac_middleware_1.invalidateUserRbacCache)(uid);
            }
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: live.id,
                performedBy: actorName,
                role: live.role,
                module: 'Users',
                action: 'edit',
                actionType: `Bulk ${action}`,
                target: `${affected} account(s)`,
                newValue: action === 'assign_role' ? roleName : action,
                details: `Executed bulk user action "${action}" across ${affected} user account(s)`,
                ipAddress: req.ip || '',
                organizationId: req.user?.organizationId,
            });
            res.json({ success: true, message: `Bulk action completed for ${affected} user(s).`, affected });
        }
        catch (err) {
            next(err);
        }
    }
    async deleteUser(req, res, next) {
        try {
            const live = await (0, rbac_middleware_1.resolveLiveUserContext)(req);
            const actorName = getActorLabel(req, live);
            const id = String(req.params.id);
            if (req.user?.id === id) {
                return res.status(400).json({ success: false, message: 'You cannot delete your own active session account.' });
            }
            const { data: allUsers } = await database_1.supabase
                .from('users')
                .select('id, email, "firstName", "lastName", role, "isActive", status');
            const targetUser = (allUsers || []).find((u) => String(u.id) === id);
            if (targetUser && (0, rbac_middleware_1.isSuperAdminRole)(targetUser.role)) {
                const activeSuperAdmins = (allUsers || []).filter((u) => {
                    const effActive = Boolean(u.isActive) && u.status !== 'Inactive' && u.status !== 'Suspended';
                    return effActive && (0, rbac_middleware_1.isSuperAdminRole)(u.role);
                });
                if (activeSuperAdmins.length <= 1 && activeSuperAdmins.some((u) => String(u.id) === id)) {
                    return res.status(400).json({
                        success: false,
                        message: 'Security policy: Cannot delete the final active Super Admin account.',
                    });
                }
            }
            try {
                await token_repository_1.tokenRepository.revokeAllUserTokens(id);
            }
            catch { /* ignore */ }
            const { error } = await database_1.supabase.from('users').delete().eq('id', id);
            if (error)
                throw error;
            (0, user_repository_1.deleteLocalProfileExtra)(id);
            (0, rbac_middleware_1.invalidateUserRbacCache)(id);
            const empName = targetUser ? `${targetUser.firstName || ''} ${targetUser.lastName || ''}`.trim() || targetUser.email : id;
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: live.id,
                performedBy: actorName,
                affectedEmployee: empName,
                role: live.role,
                module: 'Users',
                action: 'delete',
                actionType: 'User Access Removed',
                target: targetUser?.email || id,
                previousValue: targetUser ? (0, rbac_middleware_1.normalizeRoleName)(targetUser.role) : '',
                newValue: 'Deleted',
                details: `Deleted CRM user account "${targetUser?.email || id}"`,
                ipAddress: req.ip || '',
                organizationId: req.user?.organizationId
            });
            res.json({ success: true, message: 'User account deleted' });
        }
        catch (err) {
            next(err);
        }
    }
}
exports.AdminController = AdminController;
exports.adminController = new AdminController();
