import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Edit3,
  Eye,
  FolderKanban,
  LayoutGrid,
  List,
  ListTodo,
  MoreVertical,
  PauseCircle,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import type { ProjectCategory, ProjectItem } from '../../pages/ProjectManagement';

export type ProjectSortOption = 'newest' | 'oldest' | 'priority' | 'progress_desc';
export type ProjectViewMode = 'grid' | 'list';

interface LinkedTaskLite {
  id: string | number;
  status: string;
}

interface ProjectDashboardViewsProps {
  defaultCategory: ProjectCategory;
  activeCategory: ProjectCategory;
  onCategoryChange: (cat: ProjectCategory) => void;
  projects: ProjectItem[];
  filteredProjects: ProjectItem[];
  loading: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  priorityFilter: string;
  onPriorityFilterChange: (p: string) => void;
  statusFilter: string;
  onStatusFilterChange: (s: string) => void;
  managerFilter: string;
  onManagerFilterChange: (m: string) => void;
  sortOption: ProjectSortOption;
  onSortOptionChange: (s: ProjectSortOption) => void;
  viewMode: ProjectViewMode;
  onViewModeChange: (m: ProjectViewMode) => void;
  onClearAllFilters: () => void;
  onOpenCreate: () => void;
  onViewProject: (project: ProjectItem, initialTab?: 'overview' | 'tasks' | 'team' | 'history') => void;
  onEditProject: (project: ProjectItem) => void;
  onDeleteProject: (project: ProjectItem) => void;
  onDuplicateProject: (project: ProjectItem) => void;
  onArchiveProject: (project: ProjectItem) => void;
  getProjectTasks: (project: ProjectItem) => LinkedTaskLite[];
  formatCurrency: (val: number) => string;
  formatDateShort: (dateStr?: string) => string;
  priorityBadge: (priority: ProjectItem['priority']) => string;
  statusBadge: (status: ProjectItem['status']) => string;
}

function getDaysRemaining(dueDate?: string): number | null {
  if (!dueDate) return null;
  const due = new Date(dueDate);
  if (Number.isNaN(due.getTime())) return null;
  const now = new Date();
  const diffMs = due.setHours(23, 59, 59, 999) - now.getTime();
  return Math.ceil(diffMs / 86400000);
}

export const ProjectDashboardViews: React.FC<ProjectDashboardViewsProps> = ({
  defaultCategory,
  activeCategory,
  onCategoryChange,
  projects,
  filteredProjects,
  loading,
  searchQuery,
  onSearchChange,
  priorityFilter,
  onPriorityFilterChange,
  statusFilter,
  onStatusFilterChange,
  managerFilter,
  onManagerFilterChange,
  sortOption,
  onSortOptionChange,
  viewMode,
  onViewModeChange,
  onClearAllFilters,
  onOpenCreate,
  onViewProject,
  onEditProject,
  onDeleteProject,
  onDuplicateProject,
  onArchiveProject,
  getProjectTasks,
  formatCurrency,
  formatDateShort,
  priorityBadge,
  statusBadge,
}) => {
  const [openMenuId, setOpenMenuId] = useState<string | number | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 9;

  const meta = useMemo(() => {
    if (activeCategory === 'active') {
      return {
        title: 'Active Projects',
        subtitle: 'Track live project execution, milestone progress, team workload, and upcoming deadlines.',
      };
    }
    if (activeCategory === 'completed') {
      return {
        title: 'Completed Projects',
        subtitle: 'Archive of delivered projects, final budgets, completion timelines, and project history.',
      };
    }
    return {
      title: 'All Projects',
      subtitle: 'Centralized enterprise workspace for active, completed, on-hold, delayed, and cancelled projects.',
    };
  }, [activeCategory]);

  // Manager options from real project data
  const managerOptions = useMemo(() => {
    const set = new Set<string>();
    projects.forEach((p) => {
      if (p.projectManager) set.add(p.projectManager);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [projects]);

  // Real statistics per mode
  const allStats = useMemo(() => {
    return {
      total: projects.length,
      active: projects.filter((p) => p.status === 'Active').length,
      completed: projects.filter((p) => p.status === 'Completed').length,
      onHold: projects.filter((p) => p.status === 'On Hold').length,
      delayed: projects.filter((p) => p.isDelayed).length,
      cancelled: projects.filter((p) => p.status === 'Cancelled').length,
    };
  }, [projects]);

  const activeStats = useMemo(() => {
    const activeList = projects.filter((p) => p.status === 'Active');
    const nearCompletion = activeList.filter((p) => p.progress >= 75).length;
    const atRisk = activeList.filter((p) => p.isDelayed || p.priority === 'Urgent').length;
    const dueSoon = activeList.filter((p) => {
      const days = getDaysRemaining(p.dueDate);
      return days !== null && days >= 0 && days <= 7;
    }).length;
    return {
      total: activeList.length,
      nearCompletion,
      atRisk,
      dueSoon,
    };
  }, [projects]);

  const completedStats = useMemo(() => {
    const list = projects.filter((p) => p.status === 'Completed');
    const totalBudget = list.reduce((sum, p) => sum + (Number(p.budget) || 0), 0);
    const now = new Date();
    const thisMonth = list.filter((p) => {
      const dt = new Date(p.updatedAt || p.dueDate || p.createdAt || 0);
      return (
        !Number.isNaN(dt.getTime()) &&
        dt.getMonth() === now.getMonth() &&
        dt.getFullYear() === now.getFullYear()
      );
    }).length;
    const thisYear = list.filter((p) => {
      const dt = new Date(p.updatedAt || p.dueDate || p.createdAt || 0);
      return !Number.isNaN(dt.getTime()) && dt.getFullYear() === now.getFullYear();
    }).length;

    return {
      total: list.length,
      totalBudget,
      thisMonth,
      thisYear,
    };
  }, [projects]);

  const activeFilterChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; clear: () => void }> = [];
    if (priorityFilter !== 'All') {
      chips.push({ key: 'priority', label: `Priority: ${priorityFilter}`, clear: () => onPriorityFilterChange('All') });
    }
    if (statusFilter !== 'None') {
      chips.push({ key: 'status', label: `Status: ${statusFilter}`, clear: () => onStatusFilterChange('None') });
    }
    if (managerFilter !== 'All') {
      chips.push({ key: 'manager', label: `Manager: ${managerFilter}`, clear: () => onManagerFilterChange('All') });
    }
    return chips;
  }, [
    priorityFilter,
    statusFilter,
    managerFilter,
    onPriorityFilterChange,
    onStatusFilterChange,
    onManagerFilterChange,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProjects.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedProjects = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredProjects.slice(start, start + pageSize);
  }, [filteredProjects, safePage, pageSize]);

  return (
    <div
      className="space-y-4 pb-10"
      onClick={() => {
        if (openMenuId !== null) setOpenMenuId(null);
      }}
    >
      {/* Compact Enterprise Page Header */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 flex items-center justify-center shrink-0">
            <FolderKanban className="w-5 h-5 text-[var(--color-primary)]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold text-[var(--text-primary)] tracking-tight m-0">
                {meta.title}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/25">
                {activeCategory === 'active'
                  ? activeStats.total
                  : activeCategory === 'completed'
                  ? completedStats.total
                  : allStats.total}{' '}
                Projects
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 m-0">{meta.subtitle}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenCreate}
          className="self-start lg:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-bold shadow-sm transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Project
        </button>
      </div>

      {/* Category Switcher (when in All Projects mode) */}
      {defaultCategory === 'all' && (
        <div className="flex items-center gap-1.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl p-1.5 overflow-x-auto">
          {(
            [
              { id: 'all', label: 'All Projects', count: allStats.total },
              { id: 'active', label: 'Active Projects', count: allStats.active },
              { id: 'completed', label: 'Completed Projects', count: allStats.completed },
            ] as Array<{ id: ProjectCategory; label: string; count: number }>
          ).map((tab) => {
            const active = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  onCategoryChange(tab.id);
                  onStatusFilterChange('None');
                  setPage(1);
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                    active
                      ? 'bg-black/20 text-[var(--text-on-primary)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-tertiary)]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Context-Specific Summary KPI Cards */}
      {activeCategory === 'all' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            {
              label: 'Total Projects',
              val: allStats.total,
              desc: 'All BMS records',
              icon: <FolderKanban className="w-4 h-4 text-[var(--color-primary)]" />,
              active: statusFilter === 'None',
              onClick: () => onStatusFilterChange('None'),
            },
            {
              label: 'Active Projects',
              val: allStats.active,
              desc: 'In execution',
              icon: <TrendingUp className="w-4 h-4 text-emerald-400" />,
              active: false,
              onClick: () => onCategoryChange('active'),
            },
            {
              label: 'Completed',
              val: allStats.completed,
              desc: '100% delivered',
              icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
              active: false,
              onClick: () => onCategoryChange('completed'),
            },
            {
              label: 'On-Hold',
              val: allStats.onHold,
              desc: 'Paused scope',
              icon: <PauseCircle className="w-4 h-4 text-amber-400" />,
              active: statusFilter === 'On Hold',
              onClick: () => onStatusFilterChange(statusFilter === 'On Hold' ? 'None' : 'On Hold'),
            },
            {
              label: 'Delayed',
              val: allStats.delayed,
              desc: 'Past due date',
              icon: <AlertTriangle className="w-4 h-4 text-rose-400" />,
              active: statusFilter === 'Delayed',
              onClick: () => onStatusFilterChange(statusFilter === 'Delayed' ? 'None' : 'Delayed'),
            },
            {
              label: 'Cancelled',
              val: allStats.cancelled,
              desc: 'Closed / dropped',
              icon: <XCircle className="w-4 h-4 text-[var(--text-tertiary)]" />,
              active: statusFilter === 'Cancelled',
              onClick: () => onStatusFilterChange(statusFilter === 'Cancelled' ? 'None' : 'Cancelled'),
            },
          ].map((c) => (
            <button
              key={c.label}
              type="button"
              onClick={c.onClick}
              className={`text-left rounded-2xl p-3.5 border transition-all cursor-pointer ${
                c.active
                  ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)]'
                  : 'bg-[var(--bg-card)] border-[var(--border-color)] hover:border-[var(--color-primary)]/45'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[var(--text-secondary)] truncate">
                  {c.label}
                </span>
                <div className="w-7 h-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-center shrink-0">
                  {c.icon}
                </div>
              </div>
              <div className="text-2xl font-bold text-[var(--text-primary)] mt-1.5 tabular-nums">
                {c.val}
              </div>
              <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5 truncate">{c.desc}</div>
            </button>
          ))}
        </div>
      )}

      {activeCategory === 'active' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              label: 'Total Active Projects',
              val: activeStats.total,
              desc: 'Currently in progress',
              icon: <TrendingUp className="w-4 h-4 text-[var(--color-primary)]" />,
            },
            {
              label: 'Near Completion',
              val: activeStats.nearCompletion,
              desc: 'Progress ≥ 75%',
              icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
            },
            {
              label: 'Projects At Risk',
              val: activeStats.atRisk,
              desc: 'Delayed or Urgent',
              icon: <AlertTriangle className="w-4 h-4 text-rose-400" />,
            },
            {
              label: 'Projects Due Soon',
              val: activeStats.dueSoon,
              desc: 'Due within 7 days',
              icon: <Clock className="w-4 h-4 text-amber-400" />,
            },
          ].map((c) => (
            <div
              key={c.label}
              className="rounded-2xl p-4 border border-[var(--border-color)] bg-[var(--bg-card)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  {c.label}
                </span>
                <div className="w-7 h-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-center">
                  {c.icon}
                </div>
              </div>
              <div className="text-2xl font-bold text-[var(--text-primary)] mt-1.5 tabular-nums">
                {c.val}
              </div>
              <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">{c.desc}</div>
            </div>
          ))}
        </div>
      )}

      {activeCategory === 'completed' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              label: 'Total Completed',
              val: completedStats.total,
              desc: 'Delivered projects',
              icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
            },
            {
              label: 'Completed Budget',
              val: formatCurrency(completedStats.totalBudget),
              desc: 'Cumulative delivered value',
              icon: <Wallet className="w-4 h-4 text-[var(--color-primary)]" />,
            },
            {
              label: 'Completed This Month',
              val: completedStats.thisMonth,
              desc: 'Current month deliveries',
              icon: <Calendar className="w-4 h-4 text-sky-400" />,
            },
            {
              label: 'Completed This Year',
              val: completedStats.thisYear,
              desc: 'Annual delivery count',
              icon: <TrendingUp className="w-4 h-4 text-[var(--color-primary)]" />,
            },
          ].map((c) => (
            <div
              key={c.label}
              className="rounded-2xl p-4 border border-[var(--border-color)] bg-[var(--bg-card)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  {c.label}
                </span>
                <div className="w-7 h-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-center">
                  {c.icon}
                </div>
              </div>
              <div className="text-2xl font-bold text-[var(--text-primary)] mt-1.5 tabular-nums">
                {c.val}
              </div>
              <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">{c.desc}</div>
            </div>
          ))}
        </div>
      )}

      {/* Advanced Filter, Search, Sort & View Toolbar */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3.5 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setPage(1);
              }}
              placeholder="Enter project name, ID, client, or technology to search..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--color-primary)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={priorityFilter}
              onChange={(e) => {
                onPriorityFilterChange(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by priority"
              className="px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              <option value="All">Select Priority (All)</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </select>

            <select
              value={managerFilter}
              onChange={(e) => {
                onManagerFilterChange(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by manager"
              className="px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              <option value="All">Select Manager (All)</option>
              {managerOptions.map((mgr) => (
                <option key={mgr} value={mgr}>
                  {mgr}
                </option>
              ))}
            </select>

            <select
              value={sortOption}
              onChange={(e) => onSortOptionChange(e.target.value as ProjectSortOption)}
              aria-label="Sort projects"
              className="px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              <option value="newest">Select Sort: Newest</option>
              <option value="oldest">Oldest First</option>
              <option value="priority">Highest Priority</option>
              <option value="progress_desc">Highest Progress</option>
            </select>

            {/* Grid / List Toggle */}
            <div className="flex items-center bg-[var(--bg-elevated)] border border-[var(--border-color)] rounded-xl p-1">
              <button
                type="button"
                onClick={() => onViewModeChange('grid')}
                title="Grid View"
                className={`p-1.5 rounded-lg cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('list')}
                title="List View"
                className={`p-1.5 rounded-lg cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {(activeFilterChips.length > 0 || searchQuery.trim()) && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[var(--text-tertiary)] font-semibold">
                {filteredProjects.length} project(s) matched:
              </span>
              {activeFilterChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.clear}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/30 font-semibold cursor-pointer"
                >
                  {chip.label}
                  <X className="w-3 h-3" />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClearAllFilters}
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-semibold underline cursor-pointer"
            >
              Clear All
            </button>
          </div>
        )}
      </div>

      {/* Loading Skeletons */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="h-56 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] animate-pulse p-5"
            />
          ))}
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-color)] bg-[var(--bg-card)] p-12 text-center space-y-3">
          <FolderKanban className="w-10 h-10 text-[var(--color-primary)] mx-auto opacity-80" />
          <h3 className="text-base font-bold text-[var(--text-primary)] m-0">
            {projects.length === 0
              ? 'No projects available yet'
              : activeCategory === 'active'
              ? 'No active projects match this criteria'
              : activeCategory === 'completed'
              ? 'No completed projects found'
              : 'No projects match your filters'}
          </h3>
          <p className="text-xs text-[var(--text-secondary)] m-0">
            {activeFilterChips.length > 0 || searchQuery.trim()
              ? 'Clear active filters or adjust your search query.'
              : 'Create a new project to start tracking milestones, tasks, and budgets.'}
          </p>
          <div className="flex items-center justify-center gap-2 pt-1">
            {(activeFilterChips.length > 0 || searchQuery.trim()) && (
              <button
                type="button"
                onClick={onClearAllFilters}
                className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
              >
                Clear Filters
              </button>
            )}
            <button
              type="button"
              onClick={onOpenCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Project
            </button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID VIEW */
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {paginatedProjects.map((project) => {
              const linkedTasks = getProjectTasks(project);
              const doneTasks = linkedTasks.filter((t) => t.status === 'Completed').length;
              const daysLeft = getDaysRemaining(project.dueDate);
              const isMenuOpen = openMenuId === project.id;

              return (
                <div
                  key={project.id}
                  onClick={() => onViewProject(project, 'overview')}
                  className="group relative rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 hover:border-[var(--color-primary)]/50 transition-all cursor-pointer flex flex-col justify-between gap-4 shadow-sm"
                >
                  <div className="space-y-3">
                    {/* Top Row: Code, Priority, Status, Three-Dot Menu */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[11px] font-mono font-bold text-[var(--color-primary)]">
                        {project.projectCode}
                      </span>

                      <div
                        className="flex items-center gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${priorityBadge(
                            project.priority
                          )}`}
                        >
                          {project.priority}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${statusBadge(
                            project.status
                          )}`}
                        >
                          {project.status}
                        </span>
                        {project.isDelayed && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30">
                            Delayed
                          </span>
                        )}

                        {/* Three-dot action menu */}
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setOpenMenuId(isMenuOpen ? null : project.id)}
                            aria-label="Project actions"
                            className="p-1 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>

                          {isMenuOpen && (
                            <div className="absolute right-0 mt-1 w-44 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] shadow-xl py-1.5 z-30 text-xs">
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  onViewProject(project, 'overview');
                                }}
                                className="w-full px-3 py-1.5 text-left flex items-center gap-2 text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" /> View Project
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  onEditProject(project);
                                }}
                                className="w-full px-3 py-1.5 text-left flex items-center gap-2 text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" /> Edit Project
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  onViewProject(project, 'team');
                                }}
                                className="w-full px-3 py-1.5 text-left flex items-center gap-2 text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer"
                              >
                                <Users className="w-3.5 h-3.5" /> Manage Team
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  onViewProject(project, 'tasks');
                                }}
                                className="w-full px-3 py-1.5 text-left flex items-center gap-2 text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer"
                              >
                                <ListTodo className="w-3.5 h-3.5" /> View Tasks
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  onDuplicateProject(project);
                                }}
                                className="w-full px-3 py-1.5 text-left flex items-center gap-2 text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer"
                              >
                                <Copy className="w-3.5 h-3.5" /> Duplicate
                              </button>
                              {project.status === 'Completed' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    onArchiveProject(project);
                                  }}
                                  className="w-full px-3 py-1.5 text-left flex items-center gap-2 text-amber-400 hover:bg-[var(--hover-bg)] cursor-pointer"
                                >
                                  <Archive className="w-3.5 h-3.5" /> Move to On Hold
                                </button>
                              )}
                              <div className="my-1 border-t border-[var(--border-color)]" />
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  onDeleteProject(project);
                                }}
                                className="w-full px-3 py-1.5 text-left flex items-center gap-2 text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Delete Project
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Main: Name, Client, Manager */}
                    <div>
                      <h3 className="text-base font-bold text-[var(--text-primary)] group-hover:text-[var(--color-primary)] transition-colors line-clamp-1 m-0">
                        {project.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-[var(--text-secondary)]">
                        <span className="inline-flex items-center gap-1 truncate max-w-[160px]">
                          <Building2 className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0" />
                          {project.client}
                        </span>
                        <span className="inline-flex items-center gap-1 truncate max-w-[160px]">
                          <UserCheck className="w-3.5 h-3.5 text-[var(--text-tertiary)] shrink-0" />
                          {project.projectManager}
                        </span>
                      </div>
                    </div>

                    {/* Tech Stack */}
                    {project.technologies.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {project.technologies.slice(0, 4).map((tech) => (
                          <span
                            key={tech}
                            className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[10px] font-medium text-[var(--text-secondary)]"
                          >
                            {tech}
                          </span>
                        ))}
                        {project.technologies.length > 4 && (
                          <span className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] text-[10px] font-semibold text-[var(--text-tertiary)]">
                            +{project.technologies.length - 4}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Progress & Bottom Metadata */}
                  <div className="space-y-3 pt-2 border-t border-[var(--border-color)]">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[var(--text-secondary)] font-medium">
                          Completion
                        </span>
                        <div className="flex items-center gap-2">
                          {project.status === 'Active' && daysLeft !== null && (
                            <span
                              className={`text-[10px] font-semibold ${
                                daysLeft < 0
                                  ? 'text-rose-400'
                                  : daysLeft <= 7
                                  ? 'text-amber-400'
                                  : 'text-[var(--text-tertiary)]'
                              }`}
                            >
                              {daysLeft < 0
                                ? `${Math.abs(daysLeft)}d overdue`
                                : `${daysLeft}d left`}
                            </span>
                          )}
                          <span className="font-bold text-[var(--text-primary)] tabular-nums">
                            {project.progress}%
                          </span>
                        </div>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--color-primary)] transition-all"
                          style={{ width: `${Math.min(100, Math.max(0, project.progress))}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1" title="Team Members">
                          <Users className="w-3.5 h-3.5" />
                          {project.teamMembers.length}
                        </span>
                        <span className="inline-flex items-center gap-1" title="Tasks Completed">
                          <ListTodo className="w-3.5 h-3.5" />
                          {doneTasks}/{linkedTasks.length}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-[var(--text-primary)]">
                          {formatCurrency(project.budget)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {formatDateShort(project.dueDate)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        /* LIST VIEW TABLE */
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[var(--bg-elevated)] border-b border-[var(--border-color)] text-[10px] font-bold uppercase tracking-wider text-[var(--text-tertiary)]">
                  <th className="py-3.5 px-4">Project ID</th>
                  <th className="py-3.5 px-3">Project Name</th>
                  <th className="py-3.5 px-3">Client</th>
                  <th className="py-3.5 px-3">Manager</th>
                  <th className="py-3.5 px-3">Priority</th>
                  <th className="py-3.5 px-3">Status</th>
                  <th className="py-3.5 px-3">Progress</th>
                  <th className="py-3.5 px-3">Budget</th>
                  <th className="py-3.5 px-3">Due Date</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)] text-xs">
                {paginatedProjects.map((project) => (
                  <tr
                    key={project.id}
                    onClick={() => onViewProject(project, 'overview')}
                    className="hover:bg-[var(--hover-bg)] cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-[11px] font-bold text-[var(--color-primary)] whitespace-nowrap">
                      {project.projectCode}
                    </td>
                    <td className="py-3 px-3 font-bold text-[var(--text-primary)] max-w-[200px] truncate">
                      {project.name}
                    </td>
                    <td className="py-3 px-3 text-[var(--text-secondary)] max-w-[150px] truncate">
                      {project.client}
                    </td>
                    <td className="py-3 px-3 text-[var(--text-secondary)] whitespace-nowrap">
                      {project.projectManager}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${priorityBadge(
                          project.priority
                        )}`}
                      >
                        {project.priority}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${statusBadge(
                          project.status
                        )}`}
                      >
                        {project.status}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2 w-24">
                        <div className="flex-1 h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                          <div
                            className="h-full bg-[var(--color-primary)]"
                            style={{ width: `${project.progress}%` }}
                          />
                        </div>
                        <span className="font-bold text-[var(--text-primary)] tabular-nums">
                          {project.progress}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-semibold text-[var(--text-primary)] whitespace-nowrap">
                      {formatCurrency(project.budget)}
                    </td>
                    <td className="py-3 px-3 text-[var(--text-secondary)] whitespace-nowrap">
                      {formatDateShort(project.dueDate)}
                    </td>
                    <td
                      className="py-3 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onViewProject(project, 'overview')}
                          className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--color-primary)] cursor-pointer"
                          title="View Project"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditProject(project)}
                          className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                          title="Edit Project"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteProject(project)}
                          className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                          title="Delete Project"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination Bar */}
      {!loading && filteredProjects.length > 0 && (
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-[var(--text-secondary)]">
            <span>
              Showing{' '}
              <strong className="text-[var(--text-primary)]">
                {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filteredProjects.length)}
              </strong>{' '}
              of <strong className="text-[var(--text-primary)]">{filteredProjects.length}</strong> projects
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] font-semibold text-[var(--text-primary)]">
              Page {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
