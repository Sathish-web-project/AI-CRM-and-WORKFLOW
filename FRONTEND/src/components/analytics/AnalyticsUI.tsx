import React, { useState, useMemo } from 'react';
import {
    TrendingUp,
    TrendingDown,
    Minus,
    Info,
    Search,
    ArrowUpDown,
    ArrowUp,
    ArrowDown,
    Columns3,
    Download,
    ChevronLeft,
    ChevronRight,
    BarChart3,
    RotateCcw
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area } from 'recharts';

export type DateRangeKey =
    | 'today'
    | 'yesterday'
    | 'week'
    | 'month'
    | 'last_month'
    | 'quarter'
    | 'last_quarter'
    | 'year'
    | 'custom';

export interface DateBounds {
    start: number;
    end: number;
    label: string;
}

export function getDateBounds(range: DateRangeKey, customFrom?: string, customTo?: string): DateBounds {
    const now = new Date();
    const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).getTime();
    const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).getTime();

    if (range === 'today') {
        return { start: startOfDay(now), end: endOfDay(now), label: 'Today' };
    }
    if (range === 'yesterday') {
        const y = new Date(now);
        y.setDate(now.getDate() - 1);
        return { start: startOfDay(y), end: endOfDay(y), label: 'Yesterday' };
    }
    if (range === 'week') {
        const s = new Date(now);
        const day = s.getDay();
        const diff = day === 0 ? 6 : day - 1;
        s.setDate(now.getDate() - diff);
        return { start: startOfDay(s), end: endOfDay(now), label: 'This Week' };
    }
    if (range === 'month') {
        const s = new Date(now.getFullYear(), now.getMonth(), 1);
        return { start: startOfDay(s), end: endOfDay(now), label: 'This Month' };
    }
    if (range === 'last_month') {
        const s = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const e = new Date(now.getFullYear(), now.getMonth(), 0);
        return { start: startOfDay(s), end: endOfDay(e), label: 'Last Month' };
    }
    if (range === 'quarter') {
        const qStartMonth = Math.floor(now.getMonth() / 3) * 3;
        const s = new Date(now.getFullYear(), qStartMonth, 1);
        return { start: startOfDay(s), end: endOfDay(now), label: 'This Quarter' };
    }
    if (range === 'last_quarter') {
        const curQStart = Math.floor(now.getMonth() / 3) * 3;
        const s = new Date(now.getFullYear(), curQStart - 3, 1);
        const e = new Date(now.getFullYear(), curQStart, 0);
        return { start: startOfDay(s), end: endOfDay(e), label: 'Last Quarter' };
    }
    if (range === 'custom' && (customFrom || customTo)) {
        const s = customFrom ? startOfDay(new Date(customFrom)) : 0;
        const e = customTo ? endOfDay(new Date(customTo)) : endOfDay(now);
        return { start: s, end: e, label: `${customFrom || 'Start'} to ${customTo || 'Today'}` };
    }
    const yearStart = new Date(now.getFullYear(), 0, 1);
    return { start: startOfDay(yearStart), end: endOfDay(now), label: 'This Year' };
}

export function getPreviousBounds(bounds: DateBounds): DateBounds {
    const duration = Math.max(86400000, bounds.end - bounds.start + 1);
    return {
        start: bounds.start - duration,
        end: bounds.start - 1,
        label: 'Previous Period'
    };
}

export function isDateInBounds(rawDate: any, bounds: DateBounds): boolean {
    if (!rawDate) return false;
    const t = new Date(rawDate).getTime();
    if (Number.isNaN(t)) return false;
    return t >= bounds.start && t <= bounds.end;
}

export function calcTrendPct(current: number, previous: number): { pct: number | null; direction: 'up' | 'down' | 'flat' } {
    if (previous === 0 && current === 0) return { pct: 0, direction: 'flat' };
    if (previous === 0) return { pct: null, direction: current > 0 ? 'up' : 'down' };
    const pct = Math.round(((current - previous) / Math.abs(previous)) * 100);
    return {
        pct,
        direction: pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat'
    };
}

interface KpiCardProps {
    title: string;
    value: string | number;
    icon: React.ReactNode;
    trend?: { pct: number | null; direction: 'up' | 'down' | 'flat' };
    invertTrendColors?: boolean;
    tooltip: string;
    subtitle?: string;
    sparkData?: number[];
    valueColorClass?: string;
    onClick?: () => void;
    active?: boolean;
}

export function KpiCard({
    title,
    value,
    icon,
    trend,
    invertTrendColors = false,
    tooltip,
    subtitle,
    sparkData,
    valueColorClass = 'text-[var(--text-primary)]',
    onClick,
    active = false
}: KpiCardProps) {
    const sparkPoints = useMemo(
        () => (sparkData && sparkData.length > 1 ? sparkData.map((v, i) => ({ i, v })) : []),
        [sparkData]
    );

    const trendColor = (() => {
        if (!trend || trend.direction === 'flat') return 'text-[var(--text-tertiary)] bg-[var(--bg-elevated)] border-[var(--border-color)]';
        const good = invertTrendColors ? trend.direction === 'down' : trend.direction === 'up';
        return good
            ? 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30'
            : 'text-rose-400 bg-rose-500/15 border-rose-500/30';
    })();

    return (
        <div
            onClick={onClick}
            className={`group relative rounded-2xl border bg-[var(--bg-card)] p-4 flex flex-col justify-between gap-3 transition-all ${
                onClick ? 'cursor-pointer hover:border-[var(--color-primary)]/45' : ''
            } ${active ? 'border-[var(--color-primary)]/50' : 'border-[var(--border-color)]'}`}
        >
            <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-1.5 min-w-0 pt-0.5">
                    <span className="text-xs font-semibold text-[var(--text-secondary)] leading-snug">{title}</span>
                    <span title={tooltip} className="text-[var(--text-tertiary)] hover:text-[var(--color-primary)] shrink-0">
                        <Info className="w-3.5 h-3.5" />
                    </span>
                </div>
                <div className="w-8 h-8 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/25 text-[var(--color-primary)] flex items-center justify-center shrink-0">
                    {icon}
                </div>
            </div>

            <div className="flex items-center justify-between gap-3">
                <div className={`text-lg sm:text-xl font-extrabold font-numbers tracking-tight leading-tight ${valueColorClass}`}>
                    {value}
                </div>

                {sparkPoints.length > 0 && (
                    <div className="w-16 h-8 shrink-0 opacity-85">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={sparkPoints}>
                                <Area
                                    type="monotone"
                                    dataKey="v"
                                    stroke="var(--color-primary)"
                                    strokeWidth={1.6}
                                    fill="var(--color-primary)"
                                    fillOpacity={0.18}
                                    isAnimationActive={false}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </div>

            {(trend || subtitle) && (
                <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-[var(--border-color)]/50">
                    {trend && (
                        <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md border text-[10px] font-semibold shrink-0 ${trendColor}`}>
                            {trend.direction === 'up' ? (
                                <TrendingUp className="w-3 h-3" />
                            ) : trend.direction === 'down' ? (
                                <TrendingDown className="w-3 h-3" />
                            ) : (
                                <Minus className="w-3 h-3" />
                            )}
                            {trend.pct === null ? 'New' : `${trend.pct > 0 ? '+' : ''}${trend.pct}%`}
                        </span>
                    )}
                    {subtitle && <span className="text-[11px] text-[var(--text-tertiary)] leading-tight">{subtitle}</span>}
                </div>
            )}
        </div>
    );
}

export function ChartCard({
    title,
    subtitle,
    rightSlot,
    isEmpty,
    emptyMessage = 'No records available for the selected date range.',
    onClearFilters,
    children,
    className = ''
}: {
    title: string;
    subtitle?: string;
    rightSlot?: React.ReactNode;
    isEmpty?: boolean;
    emptyMessage?: string;
    onClearFilters?: () => void;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <div className={`rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-4 ${className}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">{title}</h3>
                    {subtitle && <p className="text-xs text-[var(--text-secondary)] mt-0.5 mb-0">{subtitle}</p>}
                </div>
                {rightSlot}
            </div>
            {isEmpty ? (
                <div className="h-56 rounded-xl border border-dashed border-[var(--border-color)] bg-[var(--bg-elevated)]/40 flex flex-col items-center justify-center text-center p-6 gap-2.5">
                    <BarChart3 className="w-7 h-7 text-[var(--text-tertiary)]" />
                    <p className="text-xs text-[var(--text-secondary)] max-w-xs m-0">{emptyMessage}</p>
                    {onClearFilters && (
                        <button
                            type="button"
                            onClick={onClearFilters}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[11px] font-semibold text-[var(--color-primary)]"
                        >
                            <RotateCcw className="w-3 h-3" /> Reset Filters
                        </button>
                    )}
                </div>
            ) : (
                children
            )}
        </div>
    );
}

export interface TableColumn<T> {
    key: string;
    label: string;
    sortValue?: (row: T) => string | number;
    render: (row: T) => React.ReactNode;
    exportValue?: (row: T) => string | number;
    defaultVisible?: boolean;
    align?: 'left' | 'right';
}

interface AnalyticsDataTableProps<T extends { id?: string | number }> {
    title: string;
    subtitle?: string;
    rows: T[];
    columns: TableColumn<T>[];
    searchPlaceholder?: string;
    searchText?: (row: T) => string;
    onRowClick?: (row: T) => void;
    filterSlot?: React.ReactNode;
    onExportRows?: (selectedOrFiltered: T[]) => void;
    emptyMessage?: string;
    pageSize?: number;
}

export function AnalyticsDataTable<T extends { id?: string | number }>({
    title,
    subtitle,
    rows,
    columns,
    searchPlaceholder = 'Enter keyword to search records...',
    searchText,
    onRowClick,
    filterSlot,
    onExportRows,
    emptyMessage = 'No matching records found for this period.',
    pageSize = 8
}: AnalyticsDataTableProps<T>) {
    const [query, setQuery] = useState('');
    const [sortKey, setSortKey] = useState<string>('');
    const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
    const [page, setPage] = useState(1);
    const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
    const [showColsMenu, setShowColsMenu] = useState(false);
    const [visibleCols, setVisibleCols] = useState<Record<string, boolean>>(() => {
        const init: Record<string, boolean> = {};
        columns.forEach((c) => {
            init[c.key] = c.defaultVisible !== false;
        });
        return init;
    });

    const filteredRows = useMemo(() => {
        const q = query.trim().toLowerCase();
        let list = rows;
        if (q) {
            list = rows.filter((r) => {
                if (searchText) return searchText(r).toLowerCase().includes(q);
                return JSON.stringify(r).toLowerCase().includes(q);
            });
        }
        if (sortKey) {
            const col = columns.find((c) => c.key === sortKey);
            if (col) {
                list = [...list].sort((a, b) => {
                    const va = col.sortValue ? col.sortValue(a) : String((a as any)[sortKey] ?? '');
                    const vb = col.sortValue ? col.sortValue(b) : String((b as any)[sortKey] ?? '');
                    if (typeof va === 'number' && typeof vb === 'number') {
                        return sortDir === 'asc' ? va - vb : vb - va;
                    }
                    return sortDir === 'asc'
                        ? String(va).localeCompare(String(vb))
                        : String(vb).localeCompare(String(va));
                });
            }
        }
        return list;
    }, [rows, query, sortKey, sortDir, columns, searchText]);

    const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
    const safePage = Math.min(page, totalPages);
    const pageRows = useMemo(() => {
        const start = (safePage - 1) * pageSize;
        return filteredRows.slice(start, start + pageSize);
    }, [filteredRows, safePage, pageSize]);

    const activeCols = columns.filter((c) => visibleCols[c.key] !== false);

    const rowKey = (r: T, idx: number) => String(r.id ?? `row-${idx}`);
    const allPageSelected =
        pageRows.length > 0 && pageRows.every((r, idx) => selectedKeys.includes(rowKey(r, (safePage - 1) * pageSize + idx)));

    const handleSort = (key: string) => {
        if (sortKey === key) {
            setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortKey(key);
            setSortDir('desc');
        }
        setPage(1);
    };

    const handleExportAction = () => {
        if (!onExportRows) return;
        if (selectedKeys.length > 0) {
            const picked = filteredRows.filter((r, idx) => selectedKeys.includes(rowKey(r, idx)));
            onExportRows(picked);
        } else {
            onExportRows(filteredRows);
        }
    };

    return (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">{title}</h3>
                    {subtitle && <p className="text-xs text-[var(--text-secondary)] mt-0.5 mb-0">{subtitle}</p>}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <div className="relative min-w-[220px] flex-1 sm:flex-initial">
                        <Search className="w-3.5 h-3.5 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            value={query}
                            onChange={(e) => {
                                setQuery(e.target.value);
                                setPage(1);
                            }}
                            placeholder={searchPlaceholder}
                            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                        />
                    </div>
                    {filterSlot}

                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => setShowColsMenu((v) => !v)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        >
                            <Columns3 className="w-3.5 h-3.5" /> Columns
                        </button>
                        {showColsMenu && (
                            <div className="absolute right-0 mt-1.5 w-48 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-2xl p-2 z-30 space-y-1 text-xs">
                                {columns.map((c) => (
                                    <label
                                        key={c.key}
                                        className="flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-[var(--hover-bg)] cursor-pointer text-[var(--text-primary)]"
                                    >
                                        <span className="truncate">{c.label}</span>
                                        <input
                                            type="checkbox"
                                            checked={visibleCols[c.key] !== false}
                                            onChange={(e) =>
                                                setVisibleCols((prev) => ({ ...prev, [c.key]: e.target.checked }))
                                            }
                                        />
                                    </label>
                                ))}
                            </div>
                        )}
                    </div>

                    {onExportRows && (
                        <button
                            type="button"
                            onClick={handleExportAction}
                            disabled={filteredRows.length === 0}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-xs font-semibold text-[var(--color-primary)] disabled:opacity-45"
                        >
                            <Download className="w-3.5 h-3.5" />
                            {selectedKeys.length > 0 ? `Export (${selectedKeys.length})` : 'Export CSV'}
                        </button>
                    )}
                </div>
            </div>

            {filteredRows.length === 0 ? (
                <div className="py-10 text-center rounded-xl border border-dashed border-[var(--border-color)] bg-[var(--bg-elevated)]/40 text-xs text-[var(--text-secondary)]">
                    {emptyMessage}
                </div>
            ) : (
                <>
                    <div className="overflow-x-auto rounded-xl border border-[var(--border-color)]">
                        <table className="w-full text-left border-collapse text-xs min-w-[680px]">
                            <thead>
                                <tr className="border-b border-[var(--border-color)] bg-[var(--bg-elevated)] text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                                    <th className="py-3 px-3 w-8">
                                        <input
                                            type="checkbox"
                                            checked={allPageSelected}
                                            onChange={(e) => {
                                                const keys = pageRows.map((r, idx) =>
                                                    rowKey(r, (safePage - 1) * pageSize + idx)
                                                );
                                                setSelectedKeys(e.target.checked ? keys : []);
                                            }}
                                        />
                                    </th>
                                    {activeCols.map((col) => (
                                        <th
                                            key={col.key}
                                            onClick={() => handleSort(col.key)}
                                            className={`py-3 px-3 font-semibold cursor-pointer select-none hover:text-[var(--text-primary)] ${
                                                col.align === 'right' ? 'text-right' : 'text-left'
                                            }`}
                                        >
                                            <span className="inline-flex items-center gap-1">
                                                {col.label}
                                                {sortKey === col.key ? (
                                                    sortDir === 'asc' ? (
                                                        <ArrowUp className="w-3 h-3 text-[var(--color-primary)]" />
                                                    ) : (
                                                        <ArrowDown className="w-3 h-3 text-[var(--color-primary)]" />
                                                    )
                                                ) : (
                                                    <ArrowUpDown className="w-3 h-3 opacity-40" />
                                                )}
                                            </span>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border-color)]">
                                {pageRows.map((row, idx) => {
                                    const rk = rowKey(row, (safePage - 1) * pageSize + idx);
                                    const checked = selectedKeys.includes(rk);
                                    return (
                                        <tr
                                            key={rk}
                                            onClick={() => onRowClick?.(row)}
                                            className={`${onRowClick ? 'cursor-pointer' : ''} hover:bg-[var(--hover-bg)] transition-colors`}
                                        >
                                            <td className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={(e) =>
                                                        setSelectedKeys((prev) =>
                                                            e.target.checked ? [...prev, rk] : prev.filter((k) => k !== rk)
                                                        )
                                                    }
                                                />
                                            </td>
                                            {activeCols.map((col) => (
                                                <td
                                                    key={col.key}
                                                    className={`py-3 px-3 ${col.align === 'right' ? 'text-right' : 'text-left'}`}
                                                >
                                                    {col.render(row)}
                                                </td>
                                            ))}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {totalPages > 1 && (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs pt-1">
                            <span className="text-[var(--text-secondary)]">
                                Showing <span className="font-semibold text-[var(--text-primary)]">{(safePage - 1) * pageSize + 1}</span>–
                                <span className="font-semibold text-[var(--text-primary)]">
                                    {Math.min(safePage * pageSize, filteredRows.length)}
                                </span>{' '}
                                of <span className="font-semibold text-[var(--text-primary)]">{filteredRows.length}</span> records
                            </span>
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    disabled={safePage === 1}
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40"
                                >
                                    <ChevronLeft className="w-3.5 h-3.5" /> Prev
                                </button>
                                <span className="px-2.5 py-1 text-[var(--text-secondary)] font-semibold">
                                    Page {safePage} / {totalPages}
                                </span>
                                <button
                                    type="button"
                                    disabled={safePage === totalPages}
                                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40"
                                >
                                    Next <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
