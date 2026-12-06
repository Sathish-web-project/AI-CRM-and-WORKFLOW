"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorizeAnyPermission = exports.authorizeFinancialPermission = exports.authorizePermission = exports.authorizeRole = void 0;
exports.normalizeRoleName = normalizeRoleName;
exports.isSuperAdminRole = isSuperAdminRole;
exports.invalidateUserRbacCache = invalidateUserRbacCache;
exports.resolveLiveUserContext = resolveLiveUserContext;
exports.resolveRoleBundle = resolveRoleBundle;
exports.resolveRolePermissions = resolveRolePermissions;
const error_middleware_1 = require("./error.middleware");
const enterprise_repository_1 = require("../repositories/enterprise.repository");
const user_repository_1 = require("../repositories/user.repository");
const rbacCatalog_1 = require("../utils/rbacCatalog");
const ROLE_ALIASES = {
    SUPER_ADMIN: 'Super Admin',
    SUPERADMIN: 'Super Admin',
    ADMIN: 'Admin',
    DIRECTOR: 'Director',
    GENERAL_MANAGER: 'General Manager',
    HR_MANAGER: 'HR Manager',
    HR: 'HR',
    FINANCE_MANAGER: 'Finance Manager',
    PROJECT_MANAGER: 'Project Manager',
    SALES_MANAGER: 'Sales Manager',
    OPERATIONS_MANAGER: 'Operations Manager',
    MANAGER: 'Manager',
    TEAM_LEADER: 'Team Leader',
    HR_EXECUTIVE: 'HR Executive',
    ACCOUNTANT: 'Accountant',
    SALESPERSON: 'Sales Executive',
    SALES_EXECUTIVE: 'Sales Executive',
    DEVELOPER: 'Developer',
    DESIGNER: 'Designer',
    PROJECT_COORDINATOR: 'Project Coordinator',
    CUSTOMER_SUPPORT_EXECUTIVE: 'Customer Support Executive',
    MARKETING_EXECUTIVE: 'Marketing Executive',
    EMPLOYEE: 'Employee',
    CLIENT: 'Guest / Read Only',
    GUEST: 'Guest / Read Only',
    READ_ONLY: 'Guest / Read Only',
    GUEST_READ_ONLY: 'Guest / Read Only',
};
function normalizeRoleName(rawRole) {
    if (!rawRole)
        return 'Employee';
    const cleaned = String(rawRole).trim();
    const upper = cleaned.toUpperCase().replace(/[\s/()-]+/g, '_').replace(/^_+|_+$/g, '');
    return ROLE_ALIASES[upper] || cleaned;
}
function isSuperAdminRole(rawRole) {
    const norm = normalizeRoleName(rawRole).toLowerCase();
    return norm === 'super admin';
}
const userSessionCache = new Map();
const CACHE_TTL_MS = 5000;
function invalidateUserRbacCache(userId) {
    if (userId) {
        userSessionCache.delete(userId);
    }
    else {
        userSessionCache.clear();
    }
}
async function resolveLiveUserContext(req) {
    const fallbackRole = req.user?.role || 'Employee';
    const userId = req.user?.id;
    if (!userId) {
        return { id: 'anonymous', role: fallbackRole, isActive: false };
    }
    const cached = userSessionCache.get(userId);
    if (cached && cached.expiresAt > Date.now()) {
        return { id: userId, role: cached.role, isActive: cached.isActive, email: cached.email, name: cached.name };
    }
    try {
        const dbUser = await user_repository_1.userRepository.findById(userId);
        if (dbUser) {
            const effectiveStatus = dbUser.status || (dbUser.isActive ? 'Active' : 'Inactive');
            const isActive = Boolean(dbUser.isActive) && effectiveStatus !== 'Inactive' && effectiveStatus !== 'Suspended';
            const resolvedRole = dbUser.role || fallbackRole;
            const fullName = `${dbUser.firstName || ''} ${dbUser.lastName || ''}`.trim() || dbUser.email;
            userSessionCache.set(userId, {
                role: resolvedRole,
                isActive,
                email: dbUser.email,
                name: fullName,
                expiresAt: Date.now() + CACHE_TTL_MS,
            });
            return { id: userId, role: resolvedRole, isActive, email: dbUser.email, name: fullName };
        }
    }
    catch {
        // If DB lookup fails temporarily (e.g., synthetic test user), fallback to JWT claim
    }
    return { id: userId, role: fallbackRole, isActive: true };
}
async function resolveRoleBundle(rawRole) {
    const roleName = normalizeRoleName(rawRole);
    const roles = await enterprise_repository_1.enterpriseRepository.ensureSeededRoles();
    const matched = roles.find((r) => String(r.name || '').toLowerCase() === roleName.toLowerCase()) ||
        rbacCatalog_1.PREDEFINED_SYSTEM_ROLES.find((r) => r.name.toLowerCase() === roleName.toLowerCase()) ||
        rbacCatalog_1.LEGACY_ROLE_FALLBACKS[roleName];
    if (!matched) {
        return {
            roleName,
            roleRecord: null,
            active: false,
            permissions: (0, rbacCatalog_1.normalizeModuleMatrix)({}),
            financialPermissions: (0, rbacCatalog_1.normalizeFinancialPerms)(undefined, roleName),
        };
    }
    const active = matched.status !== 'Inactive';
    if (!active) {
        return {
            roleName,
            roleRecord: matched,
            active: false,
            permissions: (0, rbacCatalog_1.normalizeModuleMatrix)({}),
            financialPermissions: (0, rbacCatalog_1.normalizeFinancialPerms)({}),
        };
    }
    const permissions = (0, rbacCatalog_1.normalizeModuleMatrix)(matched.permissions);
    const financialPermissions = (0, rbacCatalog_1.normalizeFinancialPerms)(matched.financialPermissions, matched.name || roleName, permissions);
    return {
        roleName: matched.name || roleName,
        roleRecord: matched,
        active: true,
        permissions,
        financialPermissions,
    };
}
async function resolveRolePermissions(rawRole) {
    const bundle = await resolveRoleBundle(rawRole);
    return bundle.permissions;
}
const authorizeRole = (allowedRoles) => {
    return async (req, _res, next) => {
        if (!req.user || !req.user.role) {
            return next(new error_middleware_1.AppError('Forbidden: Access denied', 403));
        }
        const live = await resolveLiveUserContext(req);
        if (!live.isActive) {
            return next(new error_middleware_1.AppError('Forbidden: User account is inactive or suspended', 403));
        }
        if (isSuperAdminRole(live.role))
            return next();
        if (!allowedRoles.includes(live.role)) {
            return next(new error_middleware_1.AppError('Forbidden: You do not have permission to perform this action', 403));
        }
        next();
    };
};
exports.authorizeRole = authorizeRole;
const authorizePermission = (moduleName, action) => {
    return async (req, _res, next) => {
        if (!req.user || !req.user.role) {
            return next(new error_middleware_1.AppError('Forbidden: Access denied', 403));
        }
        try {
            const live = await resolveLiveUserContext(req);
            if (!live.isActive) {
                await enterprise_repository_1.enterpriseRepository.logAccess({
                    actor: live.id,
                    performedBy: live.email || live.id,
                    role: live.role,
                    module: moduleName,
                    action,
                    actionType: 'Access Denied',
                    target: req.originalUrl,
                    details: `Blocked ${action} on ${moduleName}: User session deactivated or suspended`,
                    ipAddress: req.ip || '',
                    status: 'Denied',
                    organizationId: req.user.organizationId,
                });
                return next(new error_middleware_1.AppError('Forbidden: Your account access has been deactivated or suspended', 403));
            }
            if (isSuperAdminRole(live.role)) {
                return next();
            }
            const bundle = await resolveRoleBundle(live.role);
            if (!bundle.active) {
                await enterprise_repository_1.enterpriseRepository.logAccess({
                    actor: live.id,
                    performedBy: live.email || live.id,
                    role: bundle.roleName,
                    module: moduleName,
                    action,
                    actionType: 'Access Denied',
                    target: req.originalUrl,
                    details: `Denied ${action} access on ${moduleName}: Role "${bundle.roleName}" is Inactive`,
                    ipAddress: req.ip || '',
                    status: 'Denied',
                    organizationId: req.user.organizationId,
                });
                return next(new error_middleware_1.AppError(`Forbidden: Role "${bundle.roleName}" is inactive`, 403));
            }
            const modulePerms = bundle.permissions[moduleName];
            if (!modulePerms || !modulePerms[action]) {
                await enterprise_repository_1.enterpriseRepository.logAccess({
                    actor: live.id,
                    performedBy: live.email || live.id,
                    role: bundle.roleName,
                    module: moduleName,
                    action,
                    actionType: 'Access Denied',
                    target: req.originalUrl,
                    details: `Denied ${action} access on ${moduleName} for role "${bundle.roleName}"`,
                    ipAddress: req.ip || '',
                    status: 'Denied',
                    organizationId: req.user.organizationId,
                });
                return next(new error_middleware_1.AppError(`Forbidden: Role "${bundle.roleName}" cannot ${action} ${moduleName}`, 403));
            }
            next();
        }
        catch {
            return next(new error_middleware_1.AppError('Forbidden: Authorization check failed (Deny by Default)', 403));
        }
    };
};
exports.authorizePermission = authorizePermission;
const authorizeFinancialPermission = (key, fallbackModule, fallbackAction) => {
    return async (req, _res, next) => {
        if (!req.user || !req.user.role) {
            return next(new error_middleware_1.AppError('Forbidden: Access denied', 403));
        }
        try {
            const live = await resolveLiveUserContext(req);
            if (!live.isActive) {
                return next(new error_middleware_1.AppError('Forbidden: User account is inactive or suspended', 403));
            }
            if (isSuperAdminRole(live.role))
                return next();
            const bundle = await resolveRoleBundle(live.role);
            const allowedByFlag = bundle.active && Boolean(bundle.financialPermissions[key]);
            const allowedByModule = fallbackModule && fallbackAction ? Boolean(bundle.permissions[fallbackModule]?.[fallbackAction]) : false;
            if (!bundle.active || (!allowedByFlag && !allowedByModule)) {
                await enterprise_repository_1.enterpriseRepository.logAccess({
                    actor: live.id,
                    performedBy: live.email || live.id,
                    role: bundle.roleName,
                    module: fallbackModule || 'Finance',
                    action: key,
                    actionType: 'Access Denied',
                    target: req.originalUrl,
                    details: `Denied restricted financial privilege "${key}" for role "${bundle.roleName}"`,
                    ipAddress: req.ip || '',
                    status: 'Denied',
                    organizationId: req.user.organizationId,
                });
                return next(new error_middleware_1.AppError(`Forbidden: Financial privilege "${key}" is restricted for role "${bundle.roleName}"`, 403));
            }
            next();
        }
        catch {
            return next(new error_middleware_1.AppError('Forbidden: Financial authorization verification failed', 403));
        }
    };
};
exports.authorizeFinancialPermission = authorizeFinancialPermission;
const authorizeAnyPermission = (modules, action) => {
    return async (req, _res, next) => {
        if (!req.user || !req.user.role) {
            return next(new error_middleware_1.AppError('Forbidden: Access denied', 403));
        }
        try {
            const live = await resolveLiveUserContext(req);
            if (!live.isActive) {
                return next(new error_middleware_1.AppError('Forbidden: User account is inactive or suspended', 403));
            }
            if (isSuperAdminRole(live.role))
                return next();
            const bundle = await resolveRoleBundle(live.role);
            const granted = bundle.active && modules.some((m) => Boolean(bundle.permissions[m]?.[action]));
            if (!granted) {
                await enterprise_repository_1.enterpriseRepository.logAccess({
                    actor: live.id,
                    performedBy: live.email || live.id,
                    role: bundle.roleName,
                    module: modules[0],
                    action,
                    actionType: 'Access Denied',
                    target: req.originalUrl,
                    details: `Denied ${action} access across [${modules.join(', ')}] for role "${bundle.roleName}"`,
                    ipAddress: req.ip || '',
                    status: 'Denied',
                    organizationId: req.user.organizationId,
                });
                return next(new error_middleware_1.AppError(`Forbidden: Role "${bundle.roleName}" cannot ${action} ${modules.join(' / ')}`, 403));
            }
            next();
        }
        catch {
            return next(new error_middleware_1.AppError('Forbidden: Authorization check failed', 403));
        }
    };
};
exports.authorizeAnyPermission = authorizeAnyPermission;
