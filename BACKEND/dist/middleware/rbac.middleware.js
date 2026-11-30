"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorizePermission = exports.authorizeRole = void 0;
exports.normalizeRoleName = normalizeRoleName;
exports.resolveRolePermissions = resolveRolePermissions;
const error_middleware_1 = require("./error.middleware");
const enterprise_repository_1 = require("../repositories/enterprise.repository");
const ROLE_ALIASES = {
    SUPER_ADMIN: 'Super Admin',
    ADMIN: 'Admin',
    MANAGER: 'Manager',
    SALES_MANAGER: 'Sales Executive',
    SALESPERSON: 'Sales Executive',
    SALES_EXECUTIVE: 'Sales Executive',
    PROJECT_MANAGER: 'Project Manager',
    DEVELOPER: 'Developer',
    ACCOUNTANT: 'Accountant',
    HR_MANAGER: 'HR Manager',
    EMPLOYEE: 'Employee'
};
function normalizeRoleName(rawRole) {
    if (!rawRole)
        return 'Employee';
    const upper = rawRole.toUpperCase().replace(/\s+/g, '_');
    return ROLE_ALIASES[upper] || rawRole;
}
async function resolveRolePermissions(rawRole) {
    const roleName = normalizeRoleName(rawRole);
    const roles = await enterprise_repository_1.enterpriseRepository.ensureSeededRoles();
    const matched = roles.find((r) => String(r.name).toLowerCase() === roleName.toLowerCase()) ||
        enterprise_repository_1.DEFAULT_ROLE_MATRIX_SEED.find((r) => r.name.toLowerCase() === roleName.toLowerCase());
    return (matched?.permissions || {});
}
const authorizeRole = (allowedRoles) => {
    return (req, res, next) => {
        if (!req.user || !req.user.role) {
            return next(new error_middleware_1.AppError('Forbidden: Access denied', 403));
        }
        if (!allowedRoles.includes(req.user.role)) {
            return next(new error_middleware_1.AppError('Forbidden: You do not have permission to perform this action', 403));
        }
        next();
    };
};
exports.authorizeRole = authorizeRole;
const authorizePermission = (moduleName, action) => {
    return async (req, res, next) => {
        if (!req.user || !req.user.role) {
            return next(new error_middleware_1.AppError('Forbidden: Access denied', 403));
        }
        const roleUpper = String(req.user.role).toUpperCase();
        if (roleUpper === 'SUPER_ADMIN' || roleUpper === 'ADMIN' || roleUpper === 'SUPER ADMIN') {
            return next();
        }
        try {
            const permissions = await resolveRolePermissions(req.user.role);
            const modulePerms = permissions[moduleName];
            if (!modulePerms || !modulePerms[action]) {
                await enterprise_repository_1.enterpriseRepository.logAccess({
                    actor: req.user.id,
                    role: req.user.role,
                    module: moduleName,
                    action,
                    target: req.originalUrl,
                    details: `Denied ${action} access on ${moduleName}`,
                    status: 'Denied',
                    organizationId: req.user.organizationId
                });
                return next(new error_middleware_1.AppError(`Forbidden: Role "${req.user.role}" cannot ${action} ${moduleName}`, 403));
            }
            next();
        }
        catch {
            next();
        }
    };
};
exports.authorizePermission = authorizePermission;
