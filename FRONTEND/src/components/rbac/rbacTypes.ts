import {
    BMS_MODULE_DEFS,
    FINANCIAL_PERMISSION_DEFS,
    FinancialPermissionMap,
    RolePermissionMatrix,
    buildEmptyFinancialPermissions,
    buildEmptyPermissions,
} from '../../utils/rbac';

export interface RoleHistoryItem {
    id: string;
    action: string;
    details: string;
    actor: string;
    timestamp: string;
}

export interface RoleRecord {
    id: string;
    roleCode?: string;
    name: string;
    description: string;
    category?: string;
    roleType: 'System' | 'Custom';
    priority?: number;
    department?: string;
    associatedDesignation?: string;
    reportingLevel?: string;
    templateId?: string;
    permissions: RolePermissionMatrix;
    financialPermissions?: FinancialPermissionMap;
    assignedUsers: string[];
    userCount?: number;
    status: 'Active' | 'Inactive';
    createdBy?: string;
    history?: RoleHistoryItem[];
    createdAt?: string;
    updatedAt?: string;
}

export interface CRMUserRecord {
    id: string;
    email: string;
    username?: string;
    firstName?: string;
    lastName?: string;
    role: string;
    isActive: boolean;
    status?: string;
    employeeId?: string;
    department?: string;
    designation?: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface AccessLogRecord {
    id: string;
    activityCode?: string;
    actor?: string;
    performedBy?: string;
    affectedEmployee?: string;
    role?: string;
    module?: string;
    action?: string;
    actionType?: string;
    target?: string;
    previousValue?: string;
    newValue?: string;
    details?: string;
    ipAddress?: string;
    status?: 'Allowed' | 'Denied';
    createdAt: string;
}

export interface PermissionDiffSummary {
    added: Array<{ module: string; action: string; sensitive: boolean }>;
    removed: Array<{ module: string; action: string; sensitive: boolean }>;
    affectedModules: string[];
    sensitiveChanged: boolean;
}

export const ROLE_CATEGORIES = [
    'Executive & Administration',
    'Management',
    'Department Roles',
    'Standard Access',
    'Custom',
] as const;

export const REPORTING_LEVELS = [
    'Executive',
    'Department Head',
    'Team Lead',
    'Specialist',
    'Standard',
    'Guest',
] as const;

export function countRolePermissions(role: RoleRecord | null | undefined): {
    modulesEnabled: number;
    actionsEnabled: number;
    restrictedEnabled: number;
} {
    if (!role) return { modulesEnabled: 0, actionsEnabled: 0, restrictedEnabled: 0 };
    const perms = role.permissions || {};
    let modulesEnabled = 0;
    let actionsEnabled = 0;
    for (const mod of BMS_MODULE_DEFS) {
        const modRow = perms[mod.id] || {};
        if (modRow.view) modulesEnabled += 1;
        for (const act of mod.applicableActions) {
            if (modRow[act]) actionsEnabled += 1;
        }
    }
    const fin = role.financialPermissions || buildEmptyFinancialPermissions(false);
    let restrictedEnabled = 0;
    for (const def of FINANCIAL_PERMISSION_DEFS) {
        if (def.restricted && fin[def.key]) restrictedEnabled += 1;
    }
    if (perms['Roles & Permission']?.manage || perms['Roles & Permission']?.delete) restrictedEnabled += 1;
    if (perms['Users']?.delete || perms['Settings']?.manage) restrictedEnabled += 1;

    return { modulesEnabled, actionsEnabled, restrictedEnabled };
}

export function computePermissionDiff(
    beforePerms: RolePermissionMatrix | undefined,
    afterPerms: RolePermissionMatrix | undefined,
    beforeFin: FinancialPermissionMap | undefined,
    afterFin: FinancialPermissionMap | undefined
): PermissionDiffSummary {
    const prevM = { ...buildEmptyPermissions(false), ...(beforePerms || {}) };
    const nextM = { ...buildEmptyPermissions(false), ...(afterPerms || {}) };
    const prevF = { ...buildEmptyFinancialPermissions(false), ...(beforeFin || {}) };
    const nextF = { ...buildEmptyFinancialPermissions(false), ...(afterFin || {}) };

    const added: PermissionDiffSummary['added'] = [];
    const removed: PermissionDiffSummary['removed'] = [];
    const affected = new Set<string>();
    let sensitiveChanged = false;

    for (const mod of BMS_MODULE_DEFS) {
        for (const act of mod.applicableActions) {
            const b = Boolean(prevM[mod.id]?.[act]);
            const a = Boolean(nextM[mod.id]?.[act]);
            if (b !== a) {
                const isSens = Boolean(mod.sensitive || act === 'delete' || act === 'approve' || act === 'manage');
                if (isSens) sensitiveChanged = true;
                affected.add(mod.id);
                if (a) added.push({ module: mod.id, action: act, sensitive: isSens });
                else removed.push({ module: mod.id, action: act, sensitive: isSens });
            }
        }
    }

    for (const def of FINANCIAL_PERMISSION_DEFS) {
        const b = Boolean(prevF[def.key]);
        const a = Boolean(nextF[def.key]);
        if (b !== a) {
            if (def.restricted) sensitiveChanged = true;
            affected.add('Financial & Salary Security');
            if (a) added.push({ module: 'Financial Security', action: def.label, sensitive: def.restricted });
            else removed.push({ module: 'Financial Security', action: def.label, sensitive: def.restricted });
        }
    }

    return {
        added,
        removed,
        affectedModules: Array.from(affected),
        sensitiveChanged,
    };
}
