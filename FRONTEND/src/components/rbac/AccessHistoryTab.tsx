import React, { useMemo, useState } from 'react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import {
    History,
    Search,
    Download,
    FileText,
    Lock,
    Eye,
    RotateCcw,
    X,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';
import { exportToExcelCSV, printDocumentHTML } from '../../utils/rbac';
import { AccessLogRecord, RoleRecord } from './rbacTypes';

interface AccessHistoryTabProps {
    logs: AccessLogRecord[];
    roles: RoleRecord[];
}

const PAGE_SIZE = 15;

export default function AccessHistoryTab({ logs, roles }: AccessHistoryTabProps) {
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('All');
    const [moduleFilter, setModuleFilter] = useState('All');
    const [actionTypeFilter, setActionTypeFilter] = useState('All');
    const [statusFilter, setStatusFilter] = useState('All');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [page, setPage] = useState(1);
    const [selectedLog, setSelectedLog] = useState<AccessLogRecord | null>(null);

    const uniqueModules = useMemo(
        () => ['All', ...Array.from(new Set(logs.map((l) => l.module || 'System').filter(Boolean)))],
        [logs]
    );
    const uniqueActionTypes = useMemo(
        () => ['All', ...Array.from(new Set(logs.map((l) => l.actionType || l.action || 'Authorization').filter(Boolean)))],
        [logs]
    );

    const filteredLogs = useMemo(() => {
        return logs.filter((log) => {
            if (roleFilter !== 'All' && String(log.role || '').toLowerCase() !== roleFilter.toLowerCase()) return false;
            if (moduleFilter !== 'All' && String(log.module || '').toLowerCase() !== moduleFilter.toLowerCase()) return false;
            const actType = log.actionType || log.action || 'Authorization';
            if (actionTypeFilter !== 'All' && actType.toLowerCase() !== actionTypeFilter.toLowerCase()) return false;
            if (statusFilter !== 'All' && String(log.status || 'Allowed').toLowerCase() !== statusFilter.toLowerCase()) return false;
            if (startDate && String(log.createdAt || '') < startDate) return false;
            if (endDate && String(log.createdAt || '') > `${endDate}T23:59:59.999Z`) return false;
            if (search.trim()) {
                const hay = `${log.activityCode || ''} ${log.id} ${log.performedBy || ''} ${log.actor || ''} ${log.affectedEmployee || ''} ${log.role || ''} ${log.module || ''} ${actType} ${log.details || ''} ${log.previousValue || ''} ${log.newValue || ''} ${log.target || ''}`.toLowerCase();
                if (!hay.includes(search.toLowerCase())) return false;
            }
            return true;
        });
    }, [logs, roleFilter, moduleFilter, actionTypeFilter, statusFilter, startDate, endDate, search]);

    const totalPages = Math.max(1, Math.ceil(filteredLogs.length / PAGE_SIZE));
    const currentPage = Math.min(page, totalPages);
    const pageRows = useMemo(
        () => filteredLogs.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
        [filteredLogs, currentPage]
    );

    const resetFilters = () => {
        setSearch('');
        setRoleFilter('All');
        setModuleFilter('All');
        setActionTypeFilter('All');
        setStatusFilter('All');
        setStartDate('');
        setEndDate('');
        setPage(1);
    };

    const handleExportCSV = () => {
        const headers = ['Activity ID', 'Action Type', 'Status', 'Role', 'Module', 'Affected / Target', 'Previous Value', 'New Value', 'Performed By', 'IP Address', 'Date & Time', 'Details'];
        const rows = filteredLogs.map((l) => [
            l.activityCode || l.id,
            l.actionType || l.action || '',
            l.status || 'Allowed',
            l.role || '',
            l.module || '',
            l.affectedEmployee || l.target || '',
            l.previousValue || '',
            l.newValue || '',
            l.performedBy || l.actor || '',
            l.ipAddress || '',
            l.createdAt ? new Date(l.createdAt).toLocaleString() : '',
            l.details || '',
        ]);
        exportToExcelCSV('sr-webworks-rbac-audit-logs.csv', headers, rows);
    };

    const handleExportPDF = () => {
        const tableRows = filteredLogs.slice(0, 150).map((l) => `
          <tr>
            <td>${l.activityCode || String(l.id).slice(0, 8)}</td>
            <td>${l.actionType || l.action || ''}</td>
            <td>${l.status || 'Allowed'}</td>
            <td>${l.role || ''}</td>
            <td>${l.module || ''}</td>
            <td>${l.affectedEmployee || l.target || '—'}</td>
            <td>${l.performedBy || l.actor || 'System'}</td>
            <td>${l.createdAt ? new Date(l.createdAt).toLocaleString() : ''}</td>
          </tr>
        `).join('');

        printDocumentHTML(
            'SR WEBWORKS — RBAC Access & Audit Logs',
            `
              <div class="header">
                <div>
                  <div class="brand">SR WEBWORKS — ENTERPRISE BMS</div>
                  <div style="font-size:13px;color:#4a5568;">Security &amp; RBAC Audit Trail Report</div>
                </div>
                <div class="meta">
                  <div>Generated: ${new Date().toLocaleString()}</div>
                  <div>Records: ${filteredLogs.length}</div>
                </div>
              </div>
              <table>
                <thead>
                  <tr>
                    <th>Activity ID</th>
                    <th>Action Type</th>
                    <th>Status</th>
                    <th>Role</th>
                    <th>Module</th>
                    <th>Target / Employee</th>
                    <th>Performed By</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>${tableRows}</tbody>
              </table>
            `
        );
    };

    return (
        <div className="space-y-4">
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <History className="w-4 h-4 text-[var(--color-primary)]" />
                        <h3 className="text-sm font-bold text-[var(--text-primary)]">Security &amp; Access Audit History</h3>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[10px] font-semibold text-amber-300">
                            <Lock className="w-3 h-3" /> Immutable Log
                        </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <button type="button" onClick={handleExportCSV} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer">
                            <Download className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Export CSV
                        </button>
                        <button type="button" onClick={handleExportPDF} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer">
                            <FileText className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Export PDF
                        </button>
                    </div>
                </div>

                {/* Filters */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5 text-xs">
                    <div className="relative lg:col-span-2">
                        <Search className="w-3.5 h-3.5 text-[var(--text-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                            placeholder="Search activity ID, actor, details..."
                            className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                        />
                    </div>
                    <select value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }} className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                        <option value="All">Role: All</option>
                        {roles.map((r) => <option key={r.id} value={r.name}>{r.name}</option>)}
                    </select>
                    <select value={moduleFilter} onChange={(e) => { setModuleFilter(e.target.value); setPage(1); }} className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                        {uniqueModules.map((m) => <option key={m} value={m}>{m === 'All' ? 'Module: All' : m}</option>)}
                    </select>
                    <select value={actionTypeFilter} onChange={(e) => { setActionTypeFilter(e.target.value); setPage(1); }} className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                        {uniqueActionTypes.map((a) => <option key={a} value={a}>{a === 'All' ? 'Action: All' : a}</option>)}
                    </select>
                    <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                        <option value="All">Status: All</option>
                        <option value="Allowed">Allowed</option>
                        <option value="Denied">Denied</option>
                    </select>
                    <div className="flex gap-1.5">
                        <input type="date" value={startDate} onChange={(e) => { setStartDate(e.target.value); setPage(1); }} title="Start Date" className="w-full px-2 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] text-[11px]" />
                        <button type="button" onClick={resetFilters} title="Clear Filters" className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0">
                            <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                        <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-color)] text-[11px] uppercase text-[var(--text-secondary)]">
                            <tr>
                                <th className="py-3 px-3">Activity ID</th>
                                <th className="py-3 px-3">Status</th>
                                <th className="py-3 px-3">Action Type</th>
                                <th className="py-3 px-3">Module</th>
                                <th className="py-3 px-3">Role</th>
                                <th className="py-3 px-3">Target / Affected</th>
                                <th className="py-3 px-3">Change (Prev → New)</th>
                                <th className="py-3 px-3">Performed By</th>
                                <th className="py-3 px-3">Date &amp; Time</th>
                                <th className="py-3 px-3 text-right">Details</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-color)]">
                            {pageRows.length === 0 ? (
                                <tr>
                                    <td colSpan={10} className="py-10 text-center text-[var(--text-secondary)]">No audit events match your filters.</td>
                                </tr>
                            ) : (
                                pageRows.map((log) => (
                                    <tr key={log.id} className="hover:bg-[var(--bg-elevated)]/40">
                                        <td className="py-3 px-3 font-mono text-[11px] text-[var(--text-secondary)] whitespace-nowrap">
                                            {log.activityCode || `ACT-${String(log.id).slice(0, 6).toUpperCase()}`}
                                        </td>
                                        <td className="py-3 px-3 whitespace-nowrap">
                                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${log.status === 'Denied' ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                                                {log.status || 'Allowed'}
                                            </span>
                                        </td>
                                        <td className="py-3 px-3 font-semibold text-[var(--text-primary)] whitespace-nowrap">
                                            {log.actionType || log.action}
                                        </td>
                                        <td className="py-3 px-3 text-[var(--text-secondary)] whitespace-nowrap">{log.module || '—'}</td>
                                        <td className="py-3 px-3 text-[var(--color-primary)] font-semibold whitespace-nowrap">{log.role || '—'}</td>
                                        <td className="py-3 px-3 text-[var(--text-primary)] max-w-[160px] truncate">{log.affectedEmployee || log.target || '—'}</td>
                                        <td className="py-3 px-3 text-[var(--text-secondary)] max-w-[180px] truncate">
                                            {log.previousValue || log.newValue ? `${log.previousValue || '—'} → ${log.newValue || '—'}` : (log.details || '—')}
                                        </td>
                                        <td className="py-3 px-3 text-[var(--text-secondary)] whitespace-nowrap">{log.performedBy || log.actor || 'System'}</td>
                                        <td className="py-3 px-3 text-[var(--text-tertiary)] whitespace-nowrap">
                                            {log.createdAt ? new Date(log.createdAt).toLocaleString() : '—'}
                                        </td>
                                        <td className="py-3 px-3 text-right">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedLog(log)}
                                                className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--color-primary)] hover:bg-[var(--hover-bg)] cursor-pointer"
                                            >
                                                <Eye className="w-3.5 h-3.5" />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="px-4 py-3 border-t border-[var(--border-color)] bg-[var(--bg-elevated)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
                    <span>Showing {pageRows.length} of {filteredLogs.length} audit events</span>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            disabled={currentPage <= 1}
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            className="p-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] disabled:opacity-40 cursor-pointer"
                        >
                            <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <span>Page {currentPage} / {totalPages}</span>
                        <button
                            type="button"
                            disabled={currentPage >= totalPages}
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                            className="p-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] disabled:opacity-40 cursor-pointer"
                        >
                            <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Detail Modal */}
            {selectedLog && (
                <ModalPortal>
                    <div {...backdropCloseProps(() => setSelectedLog(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                        <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl overflow-hidden">
                            <div className="px-5 py-4 border-b border-[var(--border-color)] flex items-center justify-between">
                                <div>
                                    <h3 className="text-sm font-bold text-[var(--text-primary)]">Audit Event Details</h3>
                                    <div className="text-[11px] font-mono text-[var(--text-tertiary)]">{selectedLog.activityCode || selectedLog.id}</div>
                                </div>
                                <button type="button" onClick={() => setSelectedLog(null)} className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer">
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                            <div className="p-5 space-y-3 text-xs">
                                <div className="grid grid-cols-2 gap-2.5">
                                    <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                        <div className="text-[10px] text-[var(--text-tertiary)] uppercase">Status</div>
                                        <div className={`font-bold mt-0.5 ${selectedLog.status === 'Denied' ? 'text-rose-300' : 'text-emerald-300'}`}>{selectedLog.status || 'Allowed'}</div>
                                    </div>
                                    <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                        <div className="text-[10px] text-[var(--text-tertiary)] uppercase">Action Type</div>
                                        <div className="font-semibold text-[var(--text-primary)] mt-0.5">{selectedLog.actionType || selectedLog.action}</div>
                                    </div>
                                    <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                        <div className="text-[10px] text-[var(--text-tertiary)] uppercase">Performed By</div>
                                        <div className="font-semibold text-[var(--text-primary)] mt-0.5">{selectedLog.performedBy || selectedLog.actor || 'System'}</div>
                                    </div>
                                    <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                        <div className="text-[10px] text-[var(--text-tertiary)] uppercase">IP Address</div>
                                        <div className="font-mono text-[var(--text-primary)] mt-0.5">{selectedLog.ipAddress || 'Internal / Local'}</div>
                                    </div>
                                </div>
                                <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-1.5">
                                    <div><span className="text-[var(--text-tertiary)]">Role:</span> <strong className="text-[var(--color-primary)]">{selectedLog.role || '—'}</strong></div>
                                    <div><span className="text-[var(--text-tertiary)]">Module:</span> <strong className="text-[var(--text-primary)]">{selectedLog.module || '—'}</strong></div>
                                    <div><span className="text-[var(--text-tertiary)]">Target / Employee:</span> <span className="text-[var(--text-primary)]">{selectedLog.affectedEmployee || selectedLog.target || '—'}</span></div>
                                    <div><span className="text-[var(--text-tertiary)]">Previous Value:</span> <span className="text-[var(--text-secondary)]">{selectedLog.previousValue || '—'}</span></div>
                                    <div><span className="text-[var(--text-tertiary)]">New Value:</span> <span className="text-emerald-300">{selectedLog.newValue || '—'}</span></div>
                                    <div><span className="text-[var(--text-tertiary)]">Timestamp:</span> <span className="text-[var(--text-secondary)]">{new Date(selectedLog.createdAt).toLocaleString()}</span></div>
                                </div>
                                <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                    <div className="text-[10px] uppercase text-[var(--text-tertiary)] mb-1">Summary Details</div>
                                    <div className="text-[var(--text-primary)]">{selectedLog.details || 'No additional narrative recorded.'}</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </ModalPortal>
            )}
        </div>
    );
}
