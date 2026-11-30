import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth.middleware';
import { AppError } from './error.middleware';
import { Role } from '../types/auth.types';
import { enterpriseRepository, DEFAULT_ROLE_MATRIX_SEED } from '../repositories/enterprise.repository';

export type PermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'approve';

const ROLE_ALIASES: Record<string, string> = {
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

export function normalizeRoleName(rawRole?: string): string {
  if (!rawRole) return 'Employee';
  const upper = rawRole.toUpperCase().replace(/\s+/g, '_');
  return ROLE_ALIASES[upper] || rawRole;
}

export async function resolveRolePermissions(rawRole?: string): Promise<Record<string, Record<PermissionAction, boolean>>> {
  const roleName = normalizeRoleName(rawRole);
  const roles = await enterpriseRepository.ensureSeededRoles();
  const matched =
    roles.find((r: any) => String(r.name).toLowerCase() === roleName.toLowerCase()) ||
    DEFAULT_ROLE_MATRIX_SEED.find((r) => r.name.toLowerCase() === roleName.toLowerCase());

  return (matched?.permissions || {}) as Record<string, Record<PermissionAction, boolean>>;
}

export const authorizeRole = (allowedRoles: Role[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !req.user.role) {
      return next(new AppError('Forbidden: Access denied', 403));
    }

    if (!allowedRoles.includes(req.user.role as Role)) {
      return next(new AppError('Forbidden: You do not have permission to perform this action', 403));
    }

    next();
  };
};

export const authorizePermission = (moduleName: string, action: PermissionAction) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !req.user.role) {
      return next(new AppError('Forbidden: Access denied', 403));
    }

    const roleUpper = String(req.user.role).toUpperCase();
    if (roleUpper === 'SUPER_ADMIN' || roleUpper === 'ADMIN' || roleUpper === 'SUPER ADMIN') {
      return next();
    }

    try {
      const permissions = await resolveRolePermissions(req.user.role);
      const modulePerms = permissions[moduleName];
      if (!modulePerms || !modulePerms[action]) {
        await enterpriseRepository.logAccess({
          actor: req.user.id,
          role: req.user.role,
          module: moduleName,
          action,
          target: req.originalUrl,
          details: `Denied ${action} access on ${moduleName}`,
          status: 'Denied',
          organizationId: req.user.organizationId
        });
        return next(new AppError(`Forbidden: Role "${req.user.role}" cannot ${action} ${moduleName}`, 403));
      }
      next();
    } catch {
      next();
    }
  };
};
