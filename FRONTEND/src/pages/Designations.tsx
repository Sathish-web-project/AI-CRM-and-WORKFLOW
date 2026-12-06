import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal';
import {
    Award,
    Plus,
    Search,
    Edit3,
    Trash2,
    X,
    GitBranch,
    Info,
    Download,
    Printer,
    RefreshCw,
    MoreVertical,
    LayoutGrid,
    List,
    Network,
    Users,
    Building2,
    CheckCircle2,
    AlertTriangle,
    Copy,
    Power,
    Eye,
    RotateCcw,
    ChevronRight,
    ChevronDown,
    SlidersHorizontal,
    Layers,
    ShieldCheck,
    Briefcase,
    ChevronLeft
} from 'lucide-react';
import api from '../utils/api';
import { useUser } from '../UserContext';
import {
    exportToExcelCSV,
    printDocumentHTML,
    hasModulePermission,
    RolePermissionMatrix
} from '../utils/rbac';
import {
    DEFAULT_DESIGNATION_CATEGORIES,
    JOB_LEVELS,
    MANAGEMENT_LEVELS,
    MASTER_DESIGNATIONS,
    normalizeJobLevel
} from '../data/designationMasterCatalog';
import type { Page } from '../App';

type DesignationTab = 'all' | 'active' | 'inactive' | 'categories';
type ViewMode = 'cards' | 'list' | 'tree';
type SortOption = 'name' | 'department' | 'employees' | 'createdAt';

interface DesignationItem {
    id: string;
    designationCode: string;
    name: string;
    department: string;
    category?: string;
    employmentType?: 'Full-time' | 'Part-time' | 'Contract' | 'Intern';
    description: string;
    reportingTo: string;
    parentDesignation?: string;
    reportingDepartment?: string;
    level: string;
    requiredSkills?: string;
    minExperience?: string;
    responsibilities?: string;
    status: 'Active' | 'Inactive';
    createdAt?: string;
    updatedAt?: string;
    createdBy?: string;
    updatedBy?: string;
    history?: Array<{ id?: string; action: string; details: string; actor?: string; timestamp: string }>;
}

interface DesignationsProps {
    rbacPermissions?: RolePermissionMatrix | null;
    userRole?: string;
    onNavigate?: (page: Page) => void;
}

const DEFAULT_DEPARTMENTS = ['Development', 'Design', 'Marketing', 'Sales', 'Finance', 'HR', 'Management', 'Operations'];
const EMPLOYMENT_TYPES: Array<'Full-time' | 'Part-time' | 'Contract' | 'Intern'> = ['Full-time', 'Part-time', 'Contract', 'Intern'];
const PAGE_SIZE = 9;

const statusStyle = (status: string) =>
    status === 'Active'
        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
        : 'bg-rose-500/15 text-rose-400 border-rose-500/30';

export default function Designations({ rbacPermissions, userRole, onNavigate }: DesignationsProps) {
    const { profile } = useUser();
    const effectiveRole = userRole || profile.role || 'Staff';
    const currentUserName =
        `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || profile.email || 'Workspace User';

    const canCreate = hasModulePermission(rbacPermissions, effectiveRole, 'Designation', 'create');
    const canEdit = hasModulePermission(rbacPermissions, effectiveRole, 'Designation', 'edit');
    const canDelete = hasModulePermission(rbacPermissions, effectiveRole, 'Designation', 'delete');

    const [designations, setDesignations] = useState<DesignationItem[]>([]);
    const [employees, setEmployees] = useState<any[]>([]);
    const [customCategories, setCustomCategories] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [errorState, setErrorState] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    // Navigation, Filters & Sorting
    const [activeTab, setActiveTab] = useState<DesignationTab>('all');
    const [viewMode, setViewMode] = useState<ViewMode>('cards');
    const [searchQuery, setSearchQuery] = useState('');
    const [deptFilter, setDeptFilter] = useState('All');
    const [catFilter, setCatFilter] = useState('All');
    const [levelFilter, setLevelFilter] = useState('All');
    const [empTypeFilter, setEmpTypeFilter] = useState('All');
    const [assignFilter, setAssignFilter] = useState<'all' | 'assigned' | 'unassigned'>('all');
    const [sortBy, setSortBy] = useState<SortOption>('name');
    const [showFilters, setShowFilters] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);

    // Menus & Modals
    const [moreMenuOpen, setMoreMenuOpen] = useState(false);
    const [openCardMenuId, setOpenCardMenuId] = useState<string | null>(null);
    const [detailDes, setDetailDes] = useState<DesignationItem | null>(null);
    const [confirmDeleteDes, setConfirmDeleteDes] = useState<DesignationItem | null>(null);
    const [reassignTarget, setReassignTarget] = useState('');
    const [newCategoryName, setNewCategoryName] = useState('');

    // Org Tree expand/collapse state
    const [collapsedNodes, setCollapsedNodes] = useState<Record<string, boolean>>({});

    // Form Modal
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editing, setEditing] = useState<DesignationItem | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const [formCode, setFormCode] = useState('');
    const [formName, setFormName] = useState('');
    const [formDept, setFormDept] = useState('');
    const [formCategory, setFormCategory] = useState('');
    const [formLevel, setFormLevel] = useState('');
    const [formEmpType, setFormEmpType] = useState<'Full-time' | 'Part-time' | 'Contract' | 'Intern'>('Full-time');
    const [formDesc, setFormDesc] = useState('');
    const [formReportingTo, setFormReportingTo] = useState('');
    const [formParentDes, setFormParentDes] = useState('');
    const [formReportingDept, setFormReportingDept] = useState('');
    const [formSkills, setFormSkills] = useState('');
    const [formMinExp, setFormMinExp] = useState('');
    const [formResponsibilities, setFormResponsibilities] = useState('');
    const [formStatus, setFormStatus] = useState<'Active' | 'Inactive'>('Active');

    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
        if (toastTimer.current) clearTimeout(toastTimer.current);
        setToast({ message, type });
        toastTimer.current = setTimeout(() => setToast(null), 4000);
    }, []);

    useEffect(() => {
        return () => {
            if (toastTimer.current) clearTimeout(toastTimer.current);
        };
    }, []);

    const loadAll = useCallback(async (silent = false) => {
        if (silent) setRefreshing(true);
        else {
            setLoading(true);
            setErrorState(null);
        }
        try {
            const [dRes, eRes, cRes] = await Promise.allSettled([
                api.get('/admin/designations'),
                api.get('/admin/employees'),
                api.get('/admin/designation-categories')
            ]);
            if (dRes.status === 'fulfilled' && dRes.value.data?.success) {
                setDesignations(dRes.value.data.data || []);
            } else if (dRes.status === 'rejected' && !silent) {
                setErrorState('Unable to load designations from server. Please retry.');
            }
            if (eRes.status === 'fulfilled' && eRes.value.data?.success) {
                setEmployees(eRes.value.data.data || []);
            }
            if (cRes.status === 'fulfilled' && cRes.value.data?.success) {
                setCustomCategories((cRes.value.data.data || []).map((x: any) => x.name).filter(Boolean));
            }
        } catch {
            if (!silent) setErrorState('Unexpected error loading Designations & Job Hierarchy.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadAll(false);
    }, [loadAll]);

    useEffect(() => {
        setCurrentPage(1);
    }, [activeTab, deptFilter, catFilter, levelFilter, empTypeFilter, assignFilter, searchQuery, sortBy]);

    const allCategories = useMemo(
        () =>
            Array.from(
                new Set([
                    ...DEFAULT_DESIGNATION_CATEGORIES,
                    ...customCategories,
                    ...designations.map((d) => d.category).filter((x): x is string => Boolean(x))
                ])
            ),
        [customCategories, designations]
    );

    const allDepartments = useMemo(
        () =>
            Array.from(
                new Set([
                    ...DEFAULT_DEPARTMENTS,
                    ...designations.map((d) => d.department).filter(Boolean),
                    ...employees.map((e) => e.department).filter(Boolean)
                ])
            ),
        [designations, employees]
    );

    const holderCountMap = useMemo(() => {
        const map = new Map<string, any[]>();
        employees.forEach((emp) => {
            const key = String(emp.designation || '').trim().toLowerCase();
            if (!key) return;
            const list = map.get(key) || [];
            list.push(emp);
            map.set(key, list);
        });
        return map;
    }, [employees]);

    const getAssignedEmployees = useCallback(
        (desName: string) => holderCountMap.get(String(desName || '').trim().toLowerCase()) || [],
        [holderCountMap]
    );

    const kpiMetrics = useMemo(() => {
        const active = designations.filter((d) => d.status === 'Active').length;
        const inactive = designations.filter((d) => d.status !== 'Active').length;
        const assignedTotal = designations.reduce((sum, d) => sum + getAssignedEmployees(d.name).length, 0);
        const deptsCovered = new Set(designations.map((d) => d.department).filter(Boolean)).size;
        const mgmtRoles = designations.filter((d) => MANAGEMENT_LEVELS.has(normalizeJobLevel(d.level)));
        const vacantMgmt = mgmtRoles.filter((d) => getAssignedEmployees(d.name).length === 0).length;
        return {
            total: designations.length,
            active,
            inactive,
            assignedTotal,
            deptsCovered,
            managementCount: mgmtRoles.length,
            vacantMgmt
        };
    }, [designations, getAssignedEmployees]);

    const filtered = useMemo(() => {
        const list = designations.filter((d) => {
            if (activeTab === 'active' && d.status !== 'Active') return false;
            if (activeTab === 'inactive' && d.status !== 'Inactive') return false;
            if (deptFilter !== 'All' && d.department !== deptFilter) return false;
            if (catFilter !== 'All' && (d.category || '') !== catFilter) return false;
            if (levelFilter !== 'All' && normalizeJobLevel(d.level) !== levelFilter) return false;
            if (empTypeFilter !== 'All' && (d.employmentType || 'Full-time') !== empTypeFilter) return false;
            const count = getAssignedEmployees(d.name).length;
            if (assignFilter === 'assigned' && count === 0) return false;
            if (assignFilter === 'unassigned' && count > 0) return false;

            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const hay = [
                    d.designationCode,
                    d.name,
                    d.department,
                    d.category,
                    normalizeJobLevel(d.level),
                    d.reportingTo,
                    d.parentDesignation,
                    d.description
                ]
                    .filter(Boolean)
                    .join(' ')
                    .toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        return [...list].sort((a, b) => {
            if (sortBy === 'employees') {
                return getAssignedEmployees(b.name).length - getAssignedEmployees(a.name).length;
            }
            if (sortBy === 'department') {
                return String(a.department || '').localeCompare(String(b.department || ''));
            }
            if (sortBy === 'createdAt') {
                return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
            }
            return String(a.name || '').localeCompare(String(b.name || ''));
        });
    }, [
        designations,
        activeTab,
        deptFilter,
        catFilter,
        levelFilter,
        empTypeFilter,
        assignFilter,
        searchQuery,
        sortBy,
        getAssignedEmployees
    ]);

    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const safePage = Math.min(currentPage, totalPages);
    const paginated = useMemo(() => {
        const start = (safePage - 1) * PAGE_SIZE;
        return filtered.slice(start, start + PAGE_SIZE);
    }, [filtered, safePage]);

    const hasActiveFilters =
        Boolean(searchQuery.trim()) ||
        deptFilter !== 'All' ||
        catFilter !== 'All' ||
        levelFilter !== 'All' ||
        empTypeFilter !== 'All' ||
        assignFilter !== 'all';

    const clearFilters = () => {
        setSearchQuery('');
        setDeptFilter('All');
        setCatFilter('All');
        setLevelFilter('All');
        setEmpTypeFilter('All');
        setAssignFilter('all');
        setCurrentPage(1);
    };

    // Hierarchy cycle helper (client pre-check matching backend)
    const hasCycle = (targetName: string, parentName?: string, excludeId?: string) => {
        if (!targetName || !parentName) return false;
        const tLow = targetName.trim().toLowerCase();
        let cur: string | undefined = parentName.trim().toLowerCase();
        const seen = new Set<string>();
        while (cur) {
            if (cur === tLow) return true;
            if (seen.has(cur)) break;
            seen.add(cur);
            const node = designations.find(
                (d) => (!excludeId || String(d.id) !== String(excludeId)) && d.name.trim().toLowerCase() === cur
            );
            cur = node ? String(node.parentDesignation || node.reportingTo || '').trim().toLowerCase() || undefined : undefined;
        }
        return false;
    };

    const resetFormFields = () => {
        setEditing(null);
        setFormError(null);
        setFormCode(`DES-${Math.floor(100 + Math.random() * 899)}`);
        setFormName('');
        setFormDept('');
        setFormCategory('');
        setFormLevel('Mid-Level Professional');
        setFormEmpType('Full-time');
        setFormDesc('');
        setFormReportingTo('Project Manager');
        setFormParentDes('');
        setFormReportingDept('');
        setFormSkills('');
        setFormMinExp('');
        setFormResponsibilities('');
        setFormStatus('Active');
    };

    const openCreate = () => {
        resetFormFields();
        setIsFormOpen(true);
    };

    const openEdit = (d: DesignationItem) => {
        setEditing(d);
        setFormError(null);
        setFormCode(d.designationCode);
        setFormName(d.name);
        setFormDept(d.department);
        setFormCategory(d.category || '');
        setFormLevel(normalizeJobLevel(d.level));
        setFormEmpType(d.employmentType || 'Full-time');
        setFormDesc(d.description || '');
        setFormReportingTo(d.reportingTo || 'Admin');
        setFormParentDes(d.parentDesignation || d.reportingTo || '');
        setFormReportingDept(d.reportingDepartment || '');
        setFormSkills(d.requiredSkills || '');
        setFormMinExp(d.minExperience || '');
        setFormResponsibilities(d.responsibilities || '');
        setFormStatus(d.status);
        setIsFormOpen(true);
    };

    const openDuplicate = (d: DesignationItem) => {
        setEditing(null);
        setFormError(null);
        setFormCode(`DES-${Math.floor(100 + Math.random() * 899)}`);
        setFormName(`${d.name} (Copy)`);
        setFormDept(d.department);
        setFormCategory(d.category || '');
        setFormLevel(normalizeJobLevel(d.level));
        setFormEmpType(d.employmentType || 'Full-time');
        setFormDesc(d.description || '');
        setFormReportingTo(d.reportingTo || 'Admin');
        setFormParentDes(d.parentDesignation || d.reportingTo || '');
        setFormReportingDept(d.reportingDepartment || '');
        setFormSkills(d.requiredSkills || '');
        setFormMinExp(d.minExperience || '');
        setFormResponsibilities(d.responsibilities || '');
        setFormStatus('Active');
        setIsFormOpen(true);
    };

    const submitDesignationForm = async (addAnother = false) => {
        setFormError(null);
        const trimmedName = formName.trim();
        const dept = formDept || 'Development';
        if (!trimmedName) {
            setFormError('Designation Name is required.');
            return;
        }
        const dupName = designations.some(
            (d) =>
                d.name.trim().toLowerCase() === trimmedName.toLowerCase() &&
                d.department.trim().toLowerCase() === dept.toLowerCase() &&
                (!editing || String(d.id) !== String(editing.id))
        );
        if (dupName) {
            setFormError(`"${trimmedName}" already exists in ${dept}. Duplicate names in the same department are not allowed.`);
            return;
        }
        const effectiveParent = (formParentDes || formReportingTo).trim();
        if (hasCycle(trimmedName, effectiveParent, editing?.id)) {
            setFormError('Circular reporting hierarchy detected. Choose a valid parent designation.');
            return;
        }

        setSaving(true);
        try {
            const payload = {
                designationCode: formCode.trim(),
                name: trimmedName,
                department: dept,
                category: formCategory || 'Operations',
                level: formLevel || 'Mid-Level Professional',
                employmentType: formEmpType,
                description: formDesc.trim(),
                reportingTo: formReportingTo.trim() || effectiveParent || 'Admin',
                parentDesignation: formParentDes.trim(),
                reportingDepartment: formReportingDept.trim(),
                requiredSkills: formSkills.trim(),
                minExperience: formMinExp.trim(),
                responsibilities: formResponsibilities.trim(),
                status: formStatus,
                actor: currentUserName
            };
            if (editing) {
                await api.put(`/admin/designations/${editing.id}`, payload);
                showToast(`Updated designation "${trimmedName}".`);
            } else {
                await api.post('/admin/designations', payload);
                showToast(`Created designation "${trimmedName}".`);
            }
            await loadAll(true);
            if (addAnother && !editing) {
                resetFormFields();
            } else {
                setIsFormOpen(false);
            }
        } catch (err: any) {
            const msg = err?.response?.data?.message || 'Failed to save designation.';
            setFormError(msg);
            showToast(msg, 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleToggleStatus = async (des: DesignationItem) => {
        const nextStatus = des.status === 'Active' ? 'Inactive' : 'Active';
        try {
            await api.put(`/admin/designations/${des.id}`, { status: nextStatus, actor: currentUserName });
            await loadAll(true);
            showToast(`Marked "${des.name}" as ${nextStatus}.`);
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'Failed to update designation status.', 'error');
        }
    };

    const handleConfirmDelete = async () => {
        if (!confirmDeleteDes) return;
        const assigned = getAssignedEmployees(confirmDeleteDes.name);
        if (assigned.length > 0 && !reassignTarget) {
            showToast('Select a replacement designation before deleting.', 'error');
            return;
        }
        setSaving(true);
        try {
            const q = reassignTarget ? `?reassignTo=${encodeURIComponent(reassignTarget)}` : '';
            await api.delete(`/admin/designations/${confirmDeleteDes.id}${q}`);
            if (detailDes?.id === confirmDeleteDes.id) setDetailDes(null);
            setConfirmDeleteDes(null);
            setReassignTarget('');
            await loadAll(true);
            showToast(`Removed designation "${confirmDeleteDes.name}".`);
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'Cannot delete designation.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleBulkImportMaster = async () => {
        setMoreMenuOpen(false);
        setSaving(true);
        try {
            const res = await api.post('/admin/designations/bulk-import', {
                items: MASTER_DESIGNATIONS,
                actor: currentUserName
            });
            const added = res.data?.addedCount ?? 0;
            await loadAll(true);
            showToast(
                added > 0
                    ? `Imported ${added} enterprise designation(s) into your catalog.`
                    : 'All master designations are already present in your catalog.'
            );
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'Failed to import master designations.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleAddCustomCategory = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newCategoryName.trim()) return;
        try {
            await api.post('/admin/designation-categories', { name: newCategoryName.trim() });
            setNewCategoryName('');
            await loadAll(true);
            showToast(`Added category "${newCategoryName.trim()}".`);
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'Could not add category.', 'error');
        }
    };

    const handleExportCSV = () => {
        exportToExcelCSV(
            `srwebworks-designations-${new Date().toISOString().slice(0, 10)}`,
            ['Code', 'Designation Name', 'Department', 'Category', 'Job Level', 'Employment Type', 'Reporting To', 'Assigned Employees', 'Status'],
            filtered.map((d) => [
                d.designationCode,
                d.name,
                d.department,
                d.category || 'Operations',
                normalizeJobLevel(d.level),
                d.employmentType || 'Full-time',
                d.reportingTo || 'Admin',
                getAssignedEmployees(d.name).length,
                d.status
            ])
        );
        showToast(`Exported ${filtered.length} designation(s) to CSV.`);
    };

    const handleExportPDF = (single?: DesignationItem) => {
        const list = single ? [single] : filtered;
        printDocumentHTML(
            single ? `Designation: ${single.name}` : 'SR WEBWORKS Designations & Job Hierarchy',
            `<div class="header"><div><div class="brand">SR WEBWORKS Enterprise BMS — Designations &amp; Job Hierarchy</div></div><div class="meta">Records: ${list.length}<br/>Generated: ${new Date().toLocaleString()}</div></div>
             <table><thead><tr><th>Code</th><th>Designation</th><th>Department</th><th>Job Level</th><th>Reporting To</th><th>Employees</th><th>Status</th></tr></thead><tbody>
             ${list
                 .map(
                     (d) =>
                         `<tr><td>${d.designationCode}</td><td>${d.name}</td><td>${d.department}</td><td>${normalizeJobLevel(d.level)}</td><td>${d.reportingTo || 'Admin'}</td><td>${getAssignedEmployees(d.name).length}</td><td>${d.status}</td></tr>`
                 )
                 .join('')}
             </tbody></table>`
        );
        showToast('Opened printable PDF report.');
    };

    // Build Hierarchical Org Tree
    const orgTreeRoots = useMemo(() => {
        const byLowerName = new Map<string, DesignationItem & { children: any[] }>();
        designations.forEach((d) => {
            byLowerName.set(d.name.trim().toLowerCase(), { ...d, children: [] });
        });
        const roots: Array<DesignationItem & { children: any[] }> = [];
        byLowerName.forEach((node) => {
            const parentKey = String(node.parentDesignation || node.reportingTo || '').trim().toLowerCase();
            const parent = parentKey && parentKey !== node.name.trim().toLowerCase() ? byLowerName.get(parentKey) : undefined;
            if (parent) {
                parent.children.push(node);
            } else {
                roots.push(node);
            }
        });
        const levelRank = (lvl?: string) => {
            const idx = JOB_LEVELS.indexOf(normalizeJobLevel(lvl) as any);
            return idx === -1 ? 99 : idx;
        };
        const sortNodes = (arr: any[]) => {
            arr.sort((a, b) => levelRank(a.level) - levelRank(b.level));
            arr.forEach((n) => sortNodes(n.children));
        };
        sortNodes(roots);
        return roots;
    }, [designations]);

    const renderOrgTreeNode = (node: DesignationItem & { children: any[] }, depth = 0) => {
        const holders = getAssignedEmployees(node.name);
        const isMgmt = MANAGEMENT_LEVELS.has(normalizeJobLevel(node.level));
        const hasChildren = node.children.length > 0;
        const isCollapsed = Boolean(collapsedNodes[node.id]);

        return (
            <div key={node.id} className={depth > 0 ? 'ml-4 sm:ml-7 pl-4 border-l border-[var(--border-color)] space-y-2' : 'space-y-2'}>
                <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[var(--color-primary)]/40 p-3.5 flex flex-wrap items-center justify-between gap-3 transition-colors">
                    <div className="flex items-center gap-2.5 min-w-0">
                        {hasChildren ? (
                            <button
                                type="button"
                                onClick={() => setCollapsedNodes((prev) => ({ ...prev, [node.id]: !isCollapsed }))}
                                className="p-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--color-primary)]"
                            >
                                {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                            </button>
                        ) : (
                            <span className="w-6 h-6 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-center text-[var(--text-tertiary)]">
                                <GitBranch className="w-3 h-3" />
                            </span>
                        )}
                        <div className="min-w-0 cursor-pointer" onClick={() => setDetailDes(node)}>
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-[10px] text-[var(--color-primary)]">{node.designationCode}</span>
                                <span className="text-sm font-bold text-[var(--text-primary)]">{node.name}</span>
                                <span className="px-2 py-0.5 rounded bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[10px] font-semibold">
                                    {normalizeJobLevel(node.level)}
                                </span>
                                {isMgmt && holders.length === 0 && (
                                    <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-500/30 text-[10px] font-semibold">
                                        Vacant Role
                                    </span>
                                )}
                            </div>
                            <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                                {node.department} • Reports to: {node.reportingTo || 'Executive Board'} • {holders.length} assigned
                            </div>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setDetailDes(node)}
                        className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[11px] font-semibold text-[var(--color-primary)]"
                    >
                        Inspect
                    </button>
                </div>
                {hasChildren && !isCollapsed && (
                    <div className="space-y-2 pt-1">
                        {node.children.map((ch) => renderOrgTreeNode(ch, depth + 1))}
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="space-y-6 animate-slide-up pb-12">
            {toast && (
                <div className={`fixed bottom-6 right-6 z-[10000] px-4 py-3 rounded-xl bg-[var(--bg-card)] border text-xs font-semibold shadow-2xl flex items-center gap-2 ${toast.type === 'error' ? 'border-rose-500/40 text-rose-400' : 'border-[var(--color-primary)]/40 text-[var(--color-primary)]'}`}>
                    {toast.type === 'error' ? <AlertTriangle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
                    <span>{toast.message}</span>
                </div>
            )}

            {/* 1. Header */}
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-[var(--color-primary)] flex items-center justify-center shrink-0">
                        <Award className="w-5 h-5" />
                    </div>
                    <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">Designations &amp; Job Hierarchy</h1>
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/30">
                                {designations.length} Titles
                            </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
                            Manage organizational designations, job titles, seniority levels, reporting relationships, and department structures.
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={handleExportCSV} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/35 text-xs font-semibold text-[var(--text-primary)]">
                        <Download className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Export CSV
                    </button>
                    <button type="button" onClick={() => handleExportPDF()} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/35 text-xs font-semibold text-[var(--text-primary)]">
                        <Printer className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Export PDF
                    </button>
                    <button type="button" onClick={() => loadAll(true)} disabled={refreshing} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                        <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
                    </button>
                    <div className="relative">
                        <button type="button" onClick={() => setMoreMenuOpen((v) => !v)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)]">
                            <MoreVertical className="w-3.5 h-3.5" /> More Actions
                        </button>
                        {moreMenuOpen && (
                            <div className="absolute right-0 mt-1.5 w-60 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-2xl py-1.5 z-30 text-xs">
                                {canCreate && (
                                    <button type="button" onClick={handleBulkImportMaster} className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[var(--text-primary)] hover:bg-[var(--hover-bg)]">
                                        <Layers className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Import Master Catalog ({MASTER_DESIGNATIONS.length})
                                    </button>
                                )}
                                <button type="button" onClick={() => { setActiveTab('categories'); setMoreMenuOpen(false); }} className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[var(--text-primary)] hover:bg-[var(--hover-bg)]">
                                    <Briefcase className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Manage Categories
                                </button>
                                <button type="button" onClick={() => { setViewMode('tree'); setMoreMenuOpen(false); }} className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[var(--text-primary)] hover:bg-[var(--hover-bg)]">
                                    <Network className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Open Hierarchy Tree
                                </button>
                            </div>
                        )}
                    </div>
                    {canCreate && (
                        <button type="button" onClick={openCreate} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs sm:text-sm font-semibold">
                            <Plus className="w-4 h-4" /> Add Designation
                        </button>
                    )}
                </div>
            </div>

            {/* Info Banner */}
            <div className="rounded-2xl border border-[var(--color-primary)]/30 bg-[var(--color-primary-soft)] p-3.5 flex items-start gap-3 text-xs text-[var(--text-primary)]">
                <Info className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" />
                <div>
                    <strong>Designation vs Role:</strong> Designation defines an employee&apos;s job title &amp; reporting hierarchy (e.g., <em>Senior Software Developer</em>), whereas <strong>Roles &amp; Permission</strong> controls BMS module access.
                </div>
            </div>

            {/* 2. 6 Dashboard Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
                <button type="button" onClick={() => setActiveTab('all')} className="text-left rounded-2xl border border-[var(--border-color)] hover:border-[var(--color-primary)]/35 bg-[var(--bg-card)] p-4 transition-all">
                    <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]"><span>Total Designations</span><Award className="w-4 h-4 text-[var(--color-primary)]" /></div>
                    <div className="text-2xl font-bold text-[var(--text-primary)] mt-1.5">{kpiMetrics.total}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">{allCategories.length} categories</div>
                </button>
                <button type="button" onClick={() => setActiveTab('active')} className="text-left rounded-2xl border border-[var(--border-color)] hover:border-emerald-500/35 bg-[var(--bg-card)] p-4 transition-all">
                    <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]"><span>Active Designations</span><CheckCircle2 className="w-4 h-4 text-emerald-400" /></div>
                    <div className="text-2xl font-bold text-emerald-400 mt-1.5">{kpiMetrics.active}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">Available for assignment</div>
                </button>
                <button type="button" onClick={() => setActiveTab('inactive')} className="text-left rounded-2xl border border-[var(--border-color)] hover:border-rose-500/35 bg-[var(--bg-card)] p-4 transition-all">
                    <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]"><span>Inactive Designations</span><Power className="w-4 h-4 text-rose-400" /></div>
                    <div className="text-2xl font-bold text-rose-400 mt-1.5">{kpiMetrics.inactive}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">Archived titles</div>
                </button>
                <button type="button" onClick={() => setAssignFilter(assignFilter === 'assigned' ? 'all' : 'assigned')} className="text-left rounded-2xl border border-[var(--border-color)] hover:border-[var(--color-primary)]/35 bg-[var(--bg-card)] p-4 transition-all">
                    <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]"><span>Employees Assigned</span><Users className="w-4 h-4 text-[var(--color-primary)]" /></div>
                    <div className="text-2xl font-bold text-[var(--text-primary)] mt-1.5">{kpiMetrics.assignedTotal}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">Active headcount mapped</div>
                </button>
                <button type="button" onClick={() => setActiveTab('all')} className="text-left rounded-2xl border border-[var(--border-color)] hover:border-[var(--color-primary)]/35 bg-[var(--bg-card)] p-4 transition-all">
                    <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]"><span>Departments Covered</span><Building2 className="w-4 h-4 text-[var(--color-primary)]" /></div>
                    <div className="text-2xl font-bold text-[var(--text-primary)] mt-1.5">{kpiMetrics.deptsCovered}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">Functional units</div>
                </button>
                <button type="button" onClick={() => setViewMode('tree')} className="text-left rounded-2xl border border-[var(--border-color)] hover:border-[var(--color-primary)]/35 bg-[var(--bg-card)] p-4 transition-all">
                    <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]"><span>Management Roles</span><ShieldCheck className="w-4 h-4 text-amber-400" /></div>
                    <div className="text-2xl font-bold text-amber-400 mt-1.5">{kpiMetrics.managementCount}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">{kpiMetrics.vacantMgmt} vacant positions</div>
                </button>
            </div>

            {/* 3. Navigation Tabs + View Toggle */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-color)] pb-3">
                <div className="flex flex-wrap gap-2">
                    {[
                        { id: 'all' as DesignationTab, label: 'All Designations', count: kpiMetrics.total },
                        { id: 'active' as DesignationTab, label: 'Active Designations', count: kpiMetrics.active },
                        { id: 'inactive' as DesignationTab, label: 'Inactive Designations', count: kpiMetrics.inactive },
                        { id: 'categories' as DesignationTab, label: 'Categories', count: allCategories.length }
                    ].map((t) => (
                        <button
                            key={t.id}
                            onClick={() => setActiveTab(t.id)}
                            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${activeTab === t.id ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'}`}
                        >
                            <span>{t.label}</span>
                            <span className="px-1.5 py-0.5 rounded bg-[var(--bg-card)] text-[11px]">{t.count}</span>
                        </button>
                    ))}
                </div>

                {activeTab !== 'categories' && (
                    <div className="flex items-center rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-0.5 self-start">
                        <button type="button" onClick={() => setViewMode('cards')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${viewMode === 'cards' ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]' : 'text-[var(--text-secondary)]'}`}>
                            <LayoutGrid className="w-3.5 h-3.5" /> Cards
                        </button>
                        <button type="button" onClick={() => setViewMode('list')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${viewMode === 'list' ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]' : 'text-[var(--text-secondary)]'}`}>
                            <List className="w-3.5 h-3.5" /> List
                        </button>
                        <button type="button" onClick={() => setViewMode('tree')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${viewMode === 'tree' ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]' : 'text-[var(--text-secondary)]'}`}>
                            <Network className="w-3.5 h-3.5" /> Org Tree
                        </button>
                    </div>
                )}
            </div>

            {/* 4. Search & Filter Toolbar */}
            {activeTab !== 'categories' && (
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-3.5 space-y-3">
                    <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                        <div className="relative flex-1">
                            <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Enter designation name, ID, department, job level, or reporting manager..."
                                className="w-full pl-10 pr-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                            />
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]">
                                <option value="All">Select department (All)</option>
                                {allDepartments.map((d) => <option key={d} value={d}>{d}</option>)}
                            </select>
                            <select value={sortBy} onChange={(e) => setSortBy(e.target.value as SortOption)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]">
                                <option value="name">Sort by Name</option>
                                <option value="department">Sort by Department</option>
                                <option value="employees">Sort by Employee Count</option>
                                <option value="createdAt">Sort by Created Date</option>
                            </select>
                            <button type="button" onClick={() => setShowFilters((v) => !v)} className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold ${showFilters ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)]'}`}>
                                <SlidersHorizontal className="w-3.5 h-3.5" /> Filters
                            </button>
                            {hasActiveFilters && (
                                <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--color-primary)]">
                                    <RotateCcw className="w-3.5 h-3.5" /> Clear Filters
                                </button>
                            )}
                        </div>
                    </div>

                    {showFilters && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-[var(--border-color)] text-xs">
                            <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                                <option value="All">Select category (All)</option>
                                {allCategories.map((c) => <option key={c} value={c}>{c}</option>)}
                            </select>
                            <select value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                                <option value="All">Select job level (All)</option>
                                {JOB_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                            </select>
                            <select value={empTypeFilter} onChange={(e) => setEmpTypeFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                                <option value="All">Select employment type (All)</option>
                                {EMPLOYMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                            </select>
                            <select value={assignFilter} onChange={(e) => setAssignFilter(e.target.value as any)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                                <option value="all">Select assignment (All)</option>
                                <option value="assigned">Assigned (1+ Employees)</option>
                                <option value="unassigned">Unassigned / Vacant</option>
                            </select>
                        </div>
                    )}
                </div>
            )}

            {/* Main Body */}
            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="h-48 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] animate-pulse p-5" />
                    ))}
                </div>
            ) : errorState ? (
                <div className="rounded-2xl border border-rose-500/30 bg-[var(--bg-card)] p-10 text-center space-y-3">
                    <AlertTriangle className="w-8 h-8 text-rose-400 mx-auto" />
                    <p className="text-xs text-[var(--text-secondary)]">{errorState}</p>
                    <button type="button" onClick={() => loadAll(false)} className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold">Retry</button>
                </div>
            ) : activeTab === 'categories' ? (
                <div className="space-y-4">
                    {canCreate && (
                        <form onSubmit={handleAddCustomCategory} className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 flex flex-col sm:flex-row gap-2.5 text-xs">
                            <input
                                value={newCategoryName}
                                onChange={(e) => setNewCategoryName(e.target.value)}
                                placeholder="Enter custom designation category name..."
                                className="flex-1 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                            />
                            <button type="submit" disabled={!newCategoryName.trim()} className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold disabled:opacity-50">
                                Add Custom Category
                            </button>
                        </form>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {allCategories.map((cat) => {
                            const count = designations.filter((d) => (d.category || '') === cat).length;
                            return (
                                <div
                                    key={cat}
                                    onClick={() => {
                                        setCatFilter(cat);
                                        setActiveTab('all');
                                    }}
                                    className="cursor-pointer rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[var(--color-primary)]/40 p-4 flex items-center justify-between gap-2 transition-all"
                                >
                                    <div className="min-w-0">
                                        <div className="text-sm font-bold text-[var(--text-primary)] truncate">{cat}</div>
                                        <div className="text-xs text-[var(--text-secondary)] mt-0.5">{count} designation(s)</div>
                                    </div>
                                    <span className="px-2.5 py-1 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-xs font-bold shrink-0">{count}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : viewMode === 'tree' ? (
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-3">
                        <div>
                            <h3 className="text-sm font-bold text-[var(--text-primary)]">Organizational Reporting Hierarchy</h3>
                            <p className="text-xs text-[var(--text-secondary)]">Expandable reporting lines showing parent designations, levels, and assigned headcount</p>
                        </div>
                        <button type="button" onClick={() => setCollapsedNodes({})} className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--color-primary)]">
                            Expand All
                        </button>
                    </div>
                    {orgTreeRoots.length === 0 ? (
                        <p className="text-xs text-[var(--text-secondary)]">No designations found to map hierarchy.</p>
                    ) : (
                        <div className="space-y-3">{orgTreeRoots.map((root) => renderOrgTreeNode(root, 0))}</div>
                    )}
                </div>
            ) : filtered.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border-color)] bg-[var(--bg-card)]/60 p-12 text-center space-y-3">
                    <p className="text-sm text-[var(--text-secondary)]">No designations match the current filters.</p>
                    {hasActiveFilters && (
                        <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--color-primary)]">
                            <RotateCcw className="w-3.5 h-3.5" /> Clear Filters
                        </button>
                    )}
                </div>
            ) : (
                <div className="space-y-4">
                    {viewMode === 'list' ? (
                        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse text-xs min-w-[780px]">
                                    <thead>
                                        <tr className="border-b border-[var(--border-color)] bg-[var(--bg-elevated)] text-[11px] uppercase text-[var(--text-tertiary)]">
                                            <th className="py-3.5 px-4">Designation</th>
                                            <th className="py-3.5 px-4">Department &amp; Category</th>
                                            <th className="py-3.5 px-4">Job Level</th>
                                            <th className="py-3.5 px-4">Reporting To</th>
                                            <th className="py-3.5 px-4">Employees</th>
                                            <th className="py-3.5 px-4">Status</th>
                                            <th className="py-3.5 px-4 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[var(--border-color)]">
                                        {paginated.map((des) => {
                                            const holders = getAssignedEmployees(des.name);
                                            return (
                                                <tr key={des.id} onClick={() => setDetailDes(des)} className="cursor-pointer hover:bg-[var(--hover-bg)]">
                                                    <td className="py-3.5 px-4">
                                                        <div className="font-mono text-[10px] text-[var(--color-primary)]">{des.designationCode}</div>
                                                        <div className="font-bold text-[var(--text-primary)]">{des.name}</div>
                                                    </td>
                                                    <td className="py-3.5 px-4">
                                                        <div className="text-[var(--text-primary)]">{des.department}</div>
                                                        <div className="text-[11px] text-[var(--text-tertiary)]">{des.category || 'Operations'}</div>
                                                    </td>
                                                    <td className="py-3.5 px-4 text-[var(--text-secondary)]">{normalizeJobLevel(des.level)}</td>
                                                    <td className="py-3.5 px-4 text-[var(--text-secondary)]">{des.reportingTo || 'Admin'}</td>
                                                    <td className="py-3.5 px-4 font-semibold text-[var(--color-primary)]">{holders.length}</td>
                                                    <td className="py-3.5 px-4"><span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${statusStyle(des.status)}`}>{des.status}</span></td>
                                                    <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                                                        <div className="inline-flex items-center gap-1">
                                                            {canEdit && <button type="button" onClick={() => openEdit(des)} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--color-primary)]"><Edit3 className="w-4 h-4" /></button>}
                                                            {canDelete && <button type="button" onClick={() => { setConfirmDeleteDes(des); setReassignTarget(''); }} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-rose-400"><Trash2 className="w-4 h-4" /></button>}
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                            {paginated.map((des) => {
                                const holders = getAssignedEmployees(des.name);
                                const normLevel = normalizeJobLevel(des.level);
                                const isVacantMgmt = MANAGEMENT_LEVELS.has(normLevel) && holders.length === 0;
                                return (
                                    <div key={des.id} onClick={() => setDetailDes(des)} className="relative cursor-pointer rounded-2xl border border-[var(--border-color)] hover:border-[var(--color-primary)]/40 bg-[var(--bg-card)] p-5 flex flex-col justify-between gap-4 transition-all">
                                        <div className="space-y-3">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-mono text-[11px] text-[var(--color-primary)]">{des.designationCode}</span>
                                                        <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[10px] text-[var(--text-secondary)]">
                                                            {des.employmentType || 'Full-time'}
                                                        </span>
                                                    </div>
                                                    <h3 className="text-base font-bold text-[var(--text-primary)] mt-1 truncate">{des.name}</h3>
                                                    <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                                                        {des.department} • {normLevel}
                                                    </div>
                                                </div>
                                                <span className={`px-2 py-0.5 rounded text-[11px] font-semibold border shrink-0 ${statusStyle(des.status)}`}>{des.status}</span>
                                            </div>

                                            <p className="text-xs text-[var(--text-secondary)] line-clamp-2 min-h-[32px]">
                                                {des.description || 'Enterprise operational responsibility and delivery alignment.'}
                                            </p>

                                            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-color)] text-xs text-[var(--text-secondary)]">
                                                <span className="flex items-center gap-1 min-w-0">
                                                    <GitBranch className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0" />
                                                    <span className="truncate">Reports to: <strong className="text-[var(--text-primary)]">{des.reportingTo || 'Admin'}</strong></span>
                                                </span>
                                                <span className={`font-semibold shrink-0 ${isVacantMgmt ? 'text-amber-400' : 'text-[var(--color-primary)]'}`}>
                                                    {holders.length} employee(s){isVacantMgmt ? ' • Vacant' : ''}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-color)] text-xs" onClick={(e) => e.stopPropagation()}>
                                            <span className="text-[10px] text-[var(--text-tertiary)]">
                                                {des.createdAt ? `Added ${String(des.createdAt).slice(0, 10)}` : des.category || 'Standard'}
                                            </span>
                                            <div className="flex items-center gap-1 relative">
                                                <button type="button" onClick={() => setDetailDes(des)} title="View Details" className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--color-primary)]"><Eye className="w-4 h-4" /></button>
                                                {canEdit && <button type="button" onClick={() => openEdit(des)} title="Edit" className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--color-primary)]"><Edit3 className="w-4 h-4" /></button>}
                                                <button type="button" onClick={() => setOpenCardMenuId((c) => (c === des.id ? null : des.id))} title="More" className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                                                    <MoreVertical className="w-4 h-4" />
                                                </button>
                                                {openCardMenuId === des.id && (
                                                    <div className="absolute right-0 bottom-9 w-44 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-2xl py-1.5 z-30 text-xs">
                                                        {canCreate && (
                                                            <button type="button" onClick={() => { setOpenCardMenuId(null); openDuplicate(des); }} className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[var(--text-primary)] hover:bg-[var(--hover-bg)]">
                                                                <Copy className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Duplicate
                                                            </button>
                                                        )}
                                                        {canEdit && (
                                                            <button type="button" onClick={() => { setOpenCardMenuId(null); handleToggleStatus(des); }} className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-amber-400 hover:bg-[var(--hover-bg)]">
                                                                <Power className="w-3.5 h-3.5" /> {des.status === 'Active' ? 'Deactivate' : 'Activate'}
                                                            </button>
                                                        )}
                                                        {canDelete && (
                                                            <button type="button" onClick={() => { setOpenCardMenuId(null); setConfirmDeleteDes(des); setReassignTarget(''); }} className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-rose-400 hover:bg-rose-500/10">
                                                                <Trash2 className="w-3.5 h-3.5" /> Delete
                                                            </button>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* Clean Pagination Bar (without rows-per-page selector) */}
                    {totalPages > 1 && (
                        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                            <span className="text-[var(--text-secondary)]">
                                Showing <span className="font-semibold text-[var(--text-primary)]">{(safePage - 1) * PAGE_SIZE + 1}</span>–
                                <span className="font-semibold text-[var(--text-primary)]">{Math.min(safePage * PAGE_SIZE, filtered.length)}</span> of <span className="font-semibold text-[var(--text-primary)]">{filtered.length}</span> designations
                            </span>
                            <div className="flex items-center gap-1.5">
                                <button type="button" disabled={safePage === 1} onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] disabled:opacity-40">
                                    <ChevronLeft className="w-3.5 h-3.5" /> Prev
                                </button>
                                <span className="px-2.5 text-[var(--text-secondary)] font-semibold">Page {safePage} / {totalPages}</span>
                                <button type="button" disabled={safePage === totalPages} onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] disabled:opacity-40">
                                    Next <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* DETAIL VIEW MODAL */}
            {detailDes && (
                <ModalPortal>
                    <div {...backdropCloseProps(() => setDetailDes(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6">
                        <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-5 text-xs">
                            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-color)] pb-4">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="font-mono text-xs text-[var(--color-primary)]">{detailDes.designationCode}</span>
                                        <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${statusStyle(detailDes.status)}`}>{detailDes.status}</span>
                                    </div>
                                    <h2 className="text-lg font-bold text-[var(--text-primary)] mt-1">{detailDes.name}</h2>
                                    <p className="text-[var(--text-secondary)]">{detailDes.department} • {detailDes.category || 'Operations'} • {normalizeJobLevel(detailDes.level)}</p>
                                </div>
                                <button type="button" onClick={() => setDetailDes(null)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"><X className="w-5 h-5" /></button>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-[var(--bg-elevated)] border border-[var(--border-color)] rounded-xl p-4">
                                <div><span className="text-[var(--text-tertiary)] block">Reporting Manager</span><strong className="text-[var(--text-primary)]">{detailDes.reportingTo || 'Admin'}</strong></div>
                                <div><span className="text-[var(--text-tertiary)] block">Parent Designation</span><strong className="text-[var(--text-primary)]">{detailDes.parentDesignation || detailDes.reportingTo || 'Executive Board'}</strong></div>
                                <div><span className="text-[var(--text-tertiary)] block">Employment Type</span><strong className="text-[var(--text-primary)]">{detailDes.employmentType || 'Full-time'}</strong></div>
                                <div><span className="text-[var(--text-tertiary)] block">Min Experience</span><strong className="text-[var(--text-primary)]">{detailDes.minExperience || 'As per role'}</strong></div>
                                <div><span className="text-[var(--text-tertiary)] block">Created</span><strong className="text-[var(--text-primary)]">{detailDes.createdAt ? String(detailDes.createdAt).slice(0, 10) : '—'}</strong></div>
                                <div><span className="text-[var(--text-tertiary)] block">Updated</span><strong className="text-[var(--text-primary)]">{detailDes.updatedAt ? String(detailDes.updatedAt).slice(0, 10) : '—'}</strong></div>
                            </div>

                            <div className="space-y-2">
                                <div className="font-bold text-[var(--text-primary)]">Job Description &amp; Responsibilities</div>
                                <p className="text-[var(--text-secondary)] leading-relaxed">{detailDes.responsibilities || detailDes.description || 'No description provided.'}</p>
                                {detailDes.requiredSkills && (
                                    <p className="text-[var(--text-secondary)]"><strong className="text-[var(--text-primary)]">Required Skills:</strong> {detailDes.requiredSkills}</p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="font-bold text-[var(--text-primary)]">Assigned Employees ({getAssignedEmployees(detailDes.name).length})</span>
                                    {onNavigate && (
                                        <button type="button" onClick={() => { setDetailDes(null); onNavigate('team-management'); }} className="text-[var(--color-primary)] font-semibold hover:underline">
                                            Open Team Management
                                        </button>
                                    )}
                                </div>
                                {getAssignedEmployees(detailDes.name).length === 0 ? (
                                    <p className="text-[var(--text-tertiary)]">No employees currently assigned to this designation.</p>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        {getAssignedEmployees(detailDes.name).map((e) => (
                                            <div key={e.id} className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between items-center">
                                                <div>
                                                    <div className="font-semibold text-[var(--text-primary)]">{e.fullName}</div>
                                                    <div className="text-[10px] text-[var(--text-tertiary)]">{e.employeeCode} • {e.department}</div>
                                                </div>
                                                <span className={`px-2 py-0.5 rounded border text-[10px] ${statusStyle(e.status)}`}>{e.status}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {(detailDes.history || []).length > 0 && (
                                <div className="space-y-2 pt-2 border-t border-[var(--border-color)]">
                                    <div className="font-bold text-[var(--text-primary)]">Activity History</div>
                                    {[...(detailDes.history || [])].reverse().slice(0, 6).map((h, idx) => (
                                        <div key={h.id || idx} className="flex justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
                                            <span><strong className="text-[var(--color-primary)]">{h.action}:</strong> {h.details}</span>
                                            <span className="text-[var(--text-tertiary)] shrink-0">{new Date(h.timestamp).toLocaleDateString()}</span>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
                                <button type="button" onClick={() => handleExportPDF(detailDes)} className="px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] font-semibold text-[var(--text-primary)]">Export PDF</button>
                                {canEdit && (
                                    <button type="button" onClick={() => { const d = detailDes; setDetailDes(null); openEdit(d); }} className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold">Edit Designation</button>
                                )}
                            </div>
                        </div>
                    </div>
                </ModalPortal>
            )}

            {/* DELETE & DEPENDENCY REASSIGN MODAL */}
            {confirmDeleteDes && (() => {
                const holders = getAssignedEmployees(confirmDeleteDes.name);
                const replacementOptions = designations.filter((d) => String(d.id) !== String(confirmDeleteDes.id) && d.status === 'Active');
                return (
                    <ModalPortal>
                        <div {...backdropCloseProps(() => !saving && setConfirmDeleteDes(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                            <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4 text-xs">
                                <div className="flex items-start gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0">
                                        <AlertTriangle className="w-5 h-5 text-rose-400" />
                                    </div>
                                    <div>
                                        <h3 className="text-base font-bold text-[var(--text-primary)]">Delete Designation?</h3>
                                        {holders.length > 0 ? (
                                            <p className="text-[var(--text-secondary)] mt-1">
                                                <strong className="text-amber-400">{holders.length} employee(s)</strong> currently hold <strong className="text-[var(--text-primary)]">{confirmDeleteDes.name}</strong>. Select a replacement designation to reassign them before deleting.
                                            </p>
                                        ) : (
                                            <p className="text-[var(--text-secondary)] mt-1">
                                                Are you sure you want to permanently remove <strong className="text-[var(--text-primary)]">{confirmDeleteDes.name}</strong> ({confirmDeleteDes.designationCode})?
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {holders.length > 0 && (
                                    <div>
                                        <label className="block font-semibold text-[var(--text-secondary)] mb-1">Reassign Employees To *</label>
                                        <select value={reassignTarget} onChange={(e) => setReassignTarget(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                                            <option value="">Select replacement designation</option>
                                            {replacementOptions.map((r) => <option key={r.id} value={r.name}>{r.name} ({r.department})</option>)}
                                        </select>
                                    </div>
                                )}

                                <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
                                    <button type="button" onClick={() => setConfirmDeleteDes(null)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-secondary)]">Cancel</button>
                                    <button type="button" disabled={saving || (holders.length > 0 && !reassignTarget)} onClick={handleConfirmDelete} className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold disabled:opacity-50">
                                        {saving ? 'Deleting...' : holders.length > 0 ? 'Reassign & Delete' : 'Delete Designation'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </ModalPortal>
                );
            })()}

            {/* ADD / EDIT DESIGNATION MODAL */}
            {isFormOpen && (
                <ModalPortal>
                    <div {...backdropCloseProps(() => !saving && setIsFormOpen(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6">
                        <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
                            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)]">
                                <div>
                                    <h2 className="text-lg font-bold text-[var(--text-primary)]">{editing ? 'Edit Designation' : 'Add Designation'}</h2>
                                    <p className="text-xs text-[var(--text-secondary)]">Configure job title, category, seniority level, and reporting structure</p>
                                </div>
                                <button type="button" onClick={() => !saving && setIsFormOpen(false)} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)]"><X className="w-5 h-5" /></button>
                            </div>

                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    submitDesignationForm(false);
                                }}
                                className="p-6 space-y-5"
                            >
                                {formError && (
                                    <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400 flex items-center gap-2">
                                        <AlertTriangle className="w-4 h-4 shrink-0" />
                                        <span>{formError}</span>
                                    </div>
                                )}

                                {!editing && (
                                    <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-3 text-xs">
                                        <label className="block font-semibold text-[var(--color-primary)] mb-1">Quick-Fill from Enterprise Master Designation Catalog (Optional)</label>
                                        <select
                                            value=""
                                            onChange={(e) => {
                                                const tpl = MASTER_DESIGNATIONS.find((m) => m.name === e.target.value);
                                                if (tpl) {
                                                    setFormName(tpl.name);
                                                    setFormCategory(tpl.category);
                                                    setFormDept(tpl.department);
                                                    setFormLevel(tpl.level);
                                                    setFormReportingTo(tpl.reportingTo);
                                                    setFormParentDes(tpl.reportingTo);
                                                    setFormEmpType(tpl.employmentType);
                                                    setFormDesc(tpl.description);
                                                }
                                            }}
                                            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                        >
                                            <option value="">Select master designation template...</option>
                                            {MASTER_DESIGNATIONS.map((m) => (
                                                <option key={`${m.category}-${m.name}`} value={m.name}>
                                                    [{m.category}] {m.name} — {m.level}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                {/* Section 1: Basic Information */}
                                <div className="space-y-4">
                                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-primary)] border-b border-[var(--border-color)] pb-1.5">
                                        1. Basic Information
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Designation ID</label>
                                            <input readOnly value={formCode} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-sm font-mono text-[var(--color-primary)]" />
                                        </div>
                                        <div className="md:col-span-2">
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Designation Name *</label>
                                            <input required value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="Enter designation name" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Department</label>
                                            <select value={formDept} onChange={(e) => setFormDept(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                                <option value="">Select department</option>
                                                {allDepartments.map((d) => <option key={d} value={d}>{d}</option>)}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Category</label>
                                            <select value={formCategory} onChange={(e) => setFormCategory(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                                <option value="">Select category</option>
                                                {allCategories.map((c) => <option key={c} value={c}>{c}</option>)}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Job Level</label>
                                            <select value={formLevel} onChange={(e) => setFormLevel(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                                <option value="">Select job level</option>
                                                {JOB_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Employment Type</label>
                                            <select value={formEmpType} onChange={(e) => setFormEmpType(e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                                {EMPLOYMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                                            </select>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Designation Description</label>
                                        <textarea rows={2} value={formDesc} onChange={(e) => setFormDesc(e.target.value)} placeholder="Enter role scope and summary..." className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                    </div>
                                </div>

                                {/* Section 2: Reporting Information */}
                                <div className="space-y-4">
                                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-primary)] border-b border-[var(--border-color)] pb-1.5">
                                        2. Reporting &amp; Hierarchy Structure
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Reports To</label>
                                            <input value={formReportingTo} onChange={(e) => setFormReportingTo(e.target.value)} placeholder="Enter reporting manager/title" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Parent Designation</label>
                                            <select value={formParentDes} onChange={(e) => { setFormParentDes(e.target.value); if (e.target.value) setFormReportingTo(e.target.value); }} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                                <option value="">Select parent designation</option>
                                                {designations.filter((d) => !editing || String(d.id) !== String(editing.id)).map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Reporting Department</label>
                                            <select value={formReportingDept} onChange={(e) => setFormReportingDept(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                                <option value="">Select reporting department</option>
                                                {allDepartments.map((d) => <option key={d} value={d}>{d}</option>)}
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                {/* Section 3: Additional Information */}
                                <div className="space-y-4">
                                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-primary)] border-b border-[var(--border-color)] pb-1.5">
                                        3. Skills, Experience &amp; Status
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Required Skills</label>
                                            <input value={formSkills} onChange={(e) => setFormSkills(e.target.value)} placeholder="Enter key skills" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Minimum Experience</label>
                                            <input value={formMinExp} onChange={(e) => setFormMinExp(e.target.value)} placeholder="Enter experience (e.g. 3+ Years)" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Status</label>
                                            <select value={formStatus} onChange={(e) => setFormStatus(e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                                <option value="Active">Active</option>
                                                <option value="Inactive">Inactive</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Key Responsibilities</label>
                                        <textarea rows={2} value={formResponsibilities} onChange={(e) => setFormResponsibilities(e.target.value)} placeholder="Enter core responsibilities & KPIs..." className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                    </div>
                                </div>

                                <div className="flex flex-wrap justify-end gap-2.5 pt-2 border-t border-[var(--border-color)]">
                                    <button type="button" onClick={() => setIsFormOpen(false)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs sm:text-sm text-[var(--text-secondary)]">Cancel</button>
                                    {!editing && (
                                        <button type="button" disabled={saving} onClick={() => submitDesignationForm(true)} className="px-4 py-2 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/35 text-[var(--color-primary)] text-xs sm:text-sm font-semibold disabled:opacity-60">
                                            Save &amp; Add Another
                                        </button>
                                    )}
                                    <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs sm:text-sm font-semibold disabled:opacity-60">
                                        {saving ? 'Saving...' : 'Save Designation'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </ModalPortal>
            )}
        </div>
    );
}
