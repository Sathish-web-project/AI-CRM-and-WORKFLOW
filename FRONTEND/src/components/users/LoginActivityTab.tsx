import React, { useMemo, useState } from 'react';
import { Search, Download, RotateCcw, Clock, Shield } from 'lucide-react';
import { exportToExcelCSV } from '../../utils/rbac';
import { CRMUserRecord, LoginActivityRecord, getUserFullName, parseUserAgent } from './userTypes';

interface LoginActivityTabProps {
    activities: LoginActivityRecord[];
    users: CRMUserRecord[];
    auditLogs: any[];
}

export default function LoginActivityTab({ activities, users, auditLogs }: LoginActivityTabProps) {
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | 'success' | 'failed' | 'active_session' | 'expired_session'>('all');
    const [userFilter, setUserFilter] = useState('All');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    const filtered = useMemo(() => {
        return activities.filter((a) => {
            if (statusFilter === 'success' && !a.success) return false;
            if (statusFilter === 'failed' && a.success) return false;
            if (statusFilter === 'active_session' && a.sessionStatus !== 'Active Session') return false;
            if (statusFilter === 'expired_session' && a.sessionStatus === 'Active Session') return false;
            if (userFilter !== 'All' && String(a.userId || '') !== userFilter && String(a.emailAttempt || '') !== userFilter) return false;
            if (startDate && String(a.createdAt || '') < startDate) return false;
            if (endDate && String(a.createdAt || '') > `${endDate}T23:59:59.999Z`) return false;
            if (search.trim()) {
                const { device, browser } = parseUserAgent(a.userAgent);
                const hay = `${a.userName || ''} ${a.emailAttempt || ''} ${a.ipAddress || ''} ${device} ${browser} ${a.reason || ''}`.toLowerCase();
                if (!hay.includes(search.toLowerCase())) return false;
            }
            return true;
        });
    }, [activities, statusFilter, userFilter, startDate, endDate, search]);

    const userAdminAudits = useMemo(
        () => auditLogs.filter((l) => ['Users', 'Roles & Permission'].includes(String(l.module || ''))).slice(0, 25),
        [auditLogs]
    );

    const handleExport = () => {
        const headers = ['User', 'Email Attempt', 'Date & Time', 'Device', 'Browser', 'IP Address', 'Login Status', 'Session Status', 'Reason'];
        const rows = filtered.map((a) => {
            const parsed = parseUserAgent(a.userAgent);
            return [
                a.userName || 'Unknown',
                a.emailAttempt || '',
                a.createdAt ? new Date(a.createdAt).toLocaleString() : '',
                parsed.device,
                parsed.browser,
                a.ipAddress || 'Internal',
                a.success ? 'Success' : 'Failed',
                a.sessionStatus || '—',
                a.reason || '',
            ];
        });
        exportToExcelCSV('sr-webworks-login-activity.csv', headers, rows);
    };

    return (
        <div className="space-y-5 text-xs">
            {/* Filter Bar */}
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                        {[
                            { id: 'all', label: 'All Events' },
                            { id: 'success', label: 'Successful Logins' },
                            { id: 'failed', label: 'Failed Logins' },
                            { id: 'active_session', label: 'Active Sessions' },
                            { id: 'expired_session', label: 'Expired Sessions' },
                        ].map((chip) => (
                            <button
                                key={chip.id}
                                type="button"
                                onClick={() => setStatusFilter(chip.id as any)}
                                className={`px-3 py-1.5 rounded-xl font-semibold border cursor-pointer ${statusFilter === chip.id ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/40' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'}`}
                            >
                                {chip.label}
                            </button>
                        ))}
                    </div>
                    <button
                        type="button"
                        onClick={handleExport}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] hover:bg-[var(--hover-bg)] font-semibold cursor-pointer"
                    >
                        <Download className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Export Login CSV
                    </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                    <div className="relative lg:col-span-2">
                        <Search className="w-3.5 h-3.5 text-[var(--text-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search user, IP, device, browser..."
                            className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                        />
                    </div>
                    <select value={userFilter} onChange={(e) => setUserFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                        <option value="All">User: All Accounts</option>
                        {users.map((u) => <option key={u.id} value={u.id}>{getUserFullName(u)} ({u.email})</option>)}
                    </select>
                    <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
                    <div className="flex gap-2">
                        <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
                        <button
                            type="button"
                            onClick={() => { setSearch(''); setStatusFilter('all'); setUserFilter('All'); setStartDate(''); setEndDate(''); }}
                            title="Reset Filters"
                            className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                            <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Login Events Table */}
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-color)] text-[11px] uppercase text-[var(--text-secondary)]">
                            <tr>
                                <th className="py-3 px-4">User / Email Attempt</th>
                                <th className="py-3 px-4">Login Date &amp; Time</th>
                                <th className="py-3 px-4">Device</th>
                                <th className="py-3 px-4">Browser</th>
                                <th className="py-3 px-4">IP Address</th>
                                <th className="py-3 px-4">Login Status</th>
                                <th className="py-3 px-4">Session Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-color)]">
                            {filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="py-10 text-center text-[var(--text-secondary)]">
                                        No login activity records match the active filters.
                                    </td>
                                </tr>
                            ) : (
                                filtered.map((a) => {
                                    const parsed = parseUserAgent(a.userAgent);
                                    return (
                                        <tr key={a.id} className="hover:bg-[var(--bg-elevated)]/40">
                                            <td className="py-3 px-4">
                                                <div className="font-semibold text-[var(--text-primary)]">{a.userName || a.emailAttempt || 'Unknown'}</div>
                                                {a.emailAttempt && <div className="text-[11px] text-[var(--text-tertiary)]">{a.emailAttempt}</div>}
                                            </td>
                                            <td className="py-3 px-4 text-[var(--text-secondary)] whitespace-nowrap">
                                                <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {new Date(a.createdAt).toLocaleString()}</span>
                                            </td>
                                            <td className="py-3 px-4 text-[var(--text-secondary)] whitespace-nowrap">{parsed.device}</td>
                                            <td className="py-3 px-4 text-[var(--text-secondary)] whitespace-nowrap">{parsed.browser}</td>
                                            <td className="py-3 px-4 font-mono text-[11px] text-[var(--text-secondary)] whitespace-nowrap">{a.ipAddress || 'localhost'}</td>
                                            <td className="py-3 px-4 whitespace-nowrap">
                                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${a.success ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                                                    {a.success ? 'Success' : `Failed${a.reason ? `: ${a.reason}` : ''}`}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 whitespace-nowrap">
                                                <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${a.sessionStatus === 'Active Session' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-[var(--bg-elevated)] text-[var(--text-tertiary)]'}`}>
                                                    {a.sessionStatus || '—'}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Administrative Account Change Audit */}
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 space-y-3">
                <div className="font-bold text-sm text-[var(--text-primary)] flex items-center gap-2">
                    <Shield className="w-4 h-4 text-[var(--color-primary)]" /> Administrative Account Change Audit Trail
                </div>
                {userAdminAudits.length === 0 ? (
                    <p className="text-[var(--text-secondary)]">No administrative user account changes logged yet.</p>
                ) : (
                    <div className="divide-y divide-[var(--border-color)]">
                        {userAdminAudits.map((l) => (
                            <div key={l.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div>
                                    <span className="font-semibold text-[var(--color-primary)] mr-2">{l.actionType || l.action}</span>
                                    <span className="text-[var(--text-primary)]">{l.details}</span>
                                </div>
                                <div className="text-[11px] text-[var(--text-tertiary)] whitespace-nowrap">
                                    {l.performedBy || l.actor} • {new Date(l.createdAt).toLocaleString()}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
