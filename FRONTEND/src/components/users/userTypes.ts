export type AccountStatus = 'Active' | 'Inactive' | 'Pending' | 'Suspended' | 'Locked';

export type UserTab =
    | 'all'
    | 'active'
    | 'inactive'
    | 'pending'
    | 'suspended'
    | 'tfa_enabled'
    | 'tfa_disabled'
    | 'login_activity';

export interface CRMUserRecord {
    id: string;
    email: string;
    username?: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
    avatar?: string | null;
    role: string;
    isActive: boolean;
    employeeId?: string | null;
    department?: string;
    designation?: string;
    reportingManager?: string;
    employmentType?: string;
    twoFactorEnabled?: boolean;
    status?: AccountStatus;
    isLocked?: boolean;
    loginAccess?: boolean;
    forcePasswordChange?: boolean;
    invitationSent?: boolean;
    invitationSentAt?: string | null;
    invitationExpiresAt?: string | null;
    accountExpiresAt?: string | null;
    passwordChangedAt?: string | null;
    failedLoginAttempts?: number;
    lockedUntil?: string | null;
    activeSessionCount?: number;
    createdBy?: string;
    modifiedBy?: string;
    lastLogin?: string | null;
    createdAt?: string;
    updatedAt?: string;
}

export interface LoginActivityRecord {
    id: string;
    userId?: string;
    emailAttempt?: string;
    userName?: string;
    userRole?: string;
    ipAddress?: string;
    userAgent?: string;
    location?: string;
    success: boolean;
    reason?: string;
    sessionStatus?: string;
    createdAt: string;
}

export interface UserSessionRecord {
    id: string;
    userId: string;
    createdAt: string;
    expiresAt: string;
    revoked: boolean;
    status: 'Active' | 'Expired' | 'Revoked';
}

export function resolveAccountStatus(u: CRMUserRecord): AccountStatus {
    if (u.isLocked || (u.lockedUntil && new Date(u.lockedUntil).getTime() > Date.now())) {
        return 'Locked';
    }
    if (u.status === 'Active' || u.status === 'Inactive' || u.status === 'Pending' || u.status === 'Suspended' || u.status === 'Locked') {
        return u.status;
    }
    return u.isActive ? 'Active' : 'Inactive';
}

export function getUserFullName(u: CRMUserRecord): string {
    const joined = `${u.firstName || ''} ${u.lastName || ''}`.trim();
    return joined || u.username || u.email.split('@')[0];
}

export function getUserInitials(nameOrEmail: string): string {
    const parts = String(nameOrEmail || 'U').trim().split(/[\s.@]+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return String(parts[0] || 'U').slice(0, 2).toUpperCase();
}

export function parseUserAgent(ua?: string): { device: string; browser: string } {
    const raw = String(ua || '');
    if (!raw) return { device: 'Desktop / Web', browser: 'Standard Browser' };
    let device = 'Desktop';
    if (/mobile|iphone|android/i.test(raw)) device = 'Mobile Device';
    else if (/ipad|tablet/i.test(raw)) device = 'Tablet';
    else if (/mac os x|macintosh/i.test(raw)) device = 'macOS Workstation';
    else if (/windows/i.test(raw)) device = 'Windows Workstation';
    else if (/linux/i.test(raw)) device = 'Linux Workstation';

    let browser = 'Browser';
    if (/edg\//i.test(raw)) browser = 'Microsoft Edge';
    else if (/chrome\//i.test(raw) && !/edg\//i.test(raw)) browser = 'Google Chrome';
    else if (/firefox\//i.test(raw)) browser = 'Mozilla Firefox';
    else if (/safari\//i.test(raw) && !/chrome\//i.test(raw)) browser = 'Apple Safari';
    else if (/curl|node|postman/i.test(raw)) browser = 'API Client';

    return { device, browser };
}

export function statusBadgeClass(st: AccountStatus): string {
    switch (st) {
        case 'Active':
            return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
        case 'Pending':
            return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
        case 'Suspended':
        case 'Locked':
            return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
        case 'Inactive':
        default:
            return 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)]';
    }
}
