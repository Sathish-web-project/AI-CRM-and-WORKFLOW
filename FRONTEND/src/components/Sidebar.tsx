import type { Page } from '../App'
import { useUser } from '../UserContext'
import api from '../utils/api'
import { resolveMediaUrl } from '../utils/rbac'
import { useState, useEffect } from 'react'
import {
  LayoutDashboard,
  Briefcase,
  FolderKanban,
  Users,
  Target,
  Contact,
  GitMerge,
  Calendar,
  CheckSquare,
  FolderOpen,
  Receipt,
  FileText,
  CreditCard,
  Sparkles,
  Bell,
  BarChart3,
  Users2,
  Award,
  Shield,
  UserCog,
  Settings,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LogOut,
  X
} from 'lucide-react'

interface SidebarProps {
  activePage: Page
  onNavigate: (p: Page) => void
  open: boolean
  onToggle: () => void
  darkMode: boolean
  unreadNotifications?: number
  isAdmin?: boolean
  onLogout?: () => void
}

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Main' },
  { id: 'services', label: 'Services', icon: Briefcase, group: 'Main' },
  { id: 'portfolio', label: 'Portfolio', icon: FolderKanban, group: 'Main' },
  { id: 'clients', label: 'Client', icon: Users, group: 'BMS' },
  { id: 'leads', label: 'Leads', icon: Target, group: 'BMS' },
  { id: 'contacts', label: 'Contacts', icon: Contact, group: 'BMS' },
  { id: 'pipeline', label: 'Sales Pipeline', icon: GitMerge, group: 'Sales' },
  { id: 'meetings', label: 'Meetings', icon: Calendar, group: 'Sales' },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare, group: 'Work' },
  {
    id: 'projects',
    label: 'Projects',
    icon: FolderOpen,
    group: 'Work',
    subItems: [
      { id: 'projects-all', label: 'All Projects' },
      { id: 'projects-active', label: 'Active Projects' },
      { id: 'projects-completed', label: 'Completed Projects' },
    ]
  },
  { id: 'expenses', label: 'Expenses', icon: Receipt, group: 'Finance' },
  { id: 'invoice', label: 'Invoice', icon: FileText, group: 'Finance' },
  { id: 'payment', label: 'Payment', icon: CreditCard, group: 'Finance' },
  { id: 'ai', label: 'AI Assistant', icon: Sparkles, group: 'Intelligence' },
  { id: 'notifications', label: 'Notifications', icon: Bell, group: 'Intelligence' },
  { id: 'reports', label: 'Analytics', icon: BarChart3, group: 'Analytics' },
  { id: 'team-management', label: 'Team Management', icon: Users2, group: 'System' },
  { id: 'designation', label: 'Designation', icon: Award, group: 'System' },
  { id: 'roles-permissions', label: 'Roles & Permission', icon: Shield, group: 'System' },
  { id: 'users', label: 'Users', icon: UserCog, group: 'System' },
  { id: 'settings', label: 'Settings', icon: Settings, group: 'System' },
]

const groups = ['Main', 'BMS', 'Sales', 'Work', 'Finance', 'Intelligence', 'Analytics', 'System']

export default function Sidebar({ activePage, onNavigate, open, onToggle, unreadNotifications = 0, isAdmin = true, onLogout }: SidebarProps) {
  const { profile } = useUser()
  const [projectsExpanded, setProjectsExpanded] = useState(
    activePage === 'projects' || activePage.startsWith('projects-')
  )
  const [companyBranding, setCompanyBranding] = useState<{ companyName: string; logoUrl: string | null }>(() => {
    try {
      const raw = localStorage.getItem('nexora_company_branding')
      if (raw) {
        const parsed = JSON.parse(raw)
        return {
          companyName: parsed.companyName || 'SR WEBWORKS',
          logoUrl: resolveMediaUrl(parsed.logoUrl) || null,
        }
      }
    } catch { /* ignore */ }
    return { companyName: 'SR WEBWORKS', logoUrl: null }
  })

  useEffect(() => {
    api.get('/settings/company')
      .then((res) => {
        if (res.data?.success && res.data?.data) {
          const next = {
            companyName: res.data.data.companyName || 'SR WEBWORKS',
            logoUrl: resolveMediaUrl(res.data.data.logoUrl) || null,
          }
          setCompanyBranding(next)
          try {
            localStorage.setItem('nexora_company_branding', JSON.stringify(next))
          } catch { /* ignore */ }
        }
      })
      .catch(() => { /* fallback cleanly */ })

    const onUpdated = (e: Event) => {
      const detail = (e as CustomEvent)?.detail
      if (detail) {
        setCompanyBranding({
          companyName: detail.companyName || 'SR WEBWORKS',
          logoUrl: resolveMediaUrl(detail.logoUrl) || null,
        })
      }
    }
    window.addEventListener('company:updated', onUpdated)
    return () => window.removeEventListener('company:updated', onUpdated)
  }, [])

  return (
    <aside
      className={`fixed top-0 left-0 h-screen bg-[var(--bg-secondary)] border-r border-[var(--border-color)] flex flex-col z-50 transition-all duration-300 ease-out shadow-[var(--shadow-sm)] ${
        open
          ? 'w-[260px] translate-x-0'
          : 'w-[260px] -translate-x-full md:translate-x-0 md:w-[74px]'
      }`}
    >
      {/* Brand Logo & Collapse Control */}
      <div className="px-4 h-16 flex items-center justify-between gap-2.5 border-b border-[var(--border-color)] shrink-0">
        <div
          onClick={() => onNavigate(isAdmin ? 'dashboard' : 'tasks')}
          className="flex items-center gap-3 min-w-0 cursor-pointer"
        >
          <div className={`w-9 h-9 rounded-xl ${companyBranding.logoUrl ? 'bg-[var(--bg-elevated)] border border-[var(--border-color)]' : 'bg-gradient-premium'} flex items-center justify-center shrink-0 shadow-[var(--shadow-sm)] relative overflow-hidden`}>
            {companyBranding.logoUrl ? (
              <img
                src={companyBranding.logoUrl}
                alt={companyBranding.companyName}
                className="w-full h-full object-cover"
              />
            ) : (
              <>
                <Sparkles size={18} />
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[var(--color-highlight)] border-2 border-[var(--bg-secondary)]" />
              </>
            )}
          </div>
          <div className={`flex flex-col min-w-0 ${open ? 'block' : 'md:hidden'}`}>
            <div className="text-[var(--text-primary)] font-extrabold text-[14px] tracking-tight truncate">
              {companyBranding.companyName}
            </div>
            <div className="text-[var(--color-primary)] text-[10px] font-bold uppercase tracking-widest truncate">
              Enterprise BMS
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggle}
          title={open ? 'Collapse sidebar' : 'Expand sidebar'}
          aria-label={open ? 'Collapse sidebar' : 'Expand sidebar'}
          className="hidden md:flex w-7 h-7 rounded-lg border border-[var(--border-color)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] items-center justify-center cursor-pointer transition-colors shrink-0"
        >
          {open ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
        </button>

        <button
          type="button"
          onClick={onToggle}
          aria-label="Close navigation menu"
          className="flex md:hidden w-8 h-8 rounded-lg border border-[var(--border-color)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] items-center justify-center cursor-pointer"
        >
          <X size={16} />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden py-3 px-2.5 space-y-3">
        {groups.map((group) => {
          const items = navItems.filter((i) => i.group === group && (i.id !== 'dashboard' || isAdmin))
          if (!items.length) return null

          return (
            <div key={group}>
              <div
                className={`px-3 pb-1.5 text-[10px] font-bold text-[var(--text-tertiary)] uppercase tracking-[0.09em] ${
                  open ? 'block' : 'md:hidden'
                }`}
              >
                {group}
              </div>

              <div className="flex flex-col gap-0.5">
                {items.map((item) => {
                  const isActive =
                    activePage === item.id ||
                    (item.subItems && item.subItems.some((sub) => sub.id === activePage))
                  const Icon = item.icon

                  return (
                    <div key={item.id}>
                      <button
                        type="button"
                        title={!open ? item.label : undefined}
                        onClick={() => {
                          if (item.subItems) {
                            if (!open) onToggle()
                            setProjectsExpanded((p) => !p)
                          } else {
                            onNavigate(item.id as Page)
                          }
                        }}
                        className={`w-full flex items-center gap-3 ${
                          open ? 'px-3 py-2.5' : 'px-3 py-2.5 md:px-0 md:justify-center'
                        } rounded-xl cursor-pointer transition-all duration-150 border relative group ${
                          isActive && !item.subItems
                            ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/20 shadow-[var(--shadow-sm)]'
                            : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {isActive && !item.subItems && (
                          <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-[var(--color-primary)] rounded-r-full" />
                        )}

                        <Icon
                          size={18}
                          strokeWidth={isActive ? 2.2 : 1.85}
                          className={`shrink-0 transition-transform duration-150 ${
                            isActive ? 'text-[var(--color-primary)]' : 'group-hover:scale-105'
                          }`}
                        />

                        <span
                          className={`text-[13px] whitespace-nowrap flex-1 text-left ${
                            isActive && !item.subItems ? 'font-bold' : 'font-medium'
                          } ${open ? 'block' : 'md:hidden'}`}
                        >
                          {item.label}
                        </span>

                        {item.subItems && open && (
                          <ChevronDown
                            size={15}
                            className={`shrink-0 text-[var(--text-tertiary)] transition-transform duration-200 ${
                              projectsExpanded ? 'rotate-180' : ''
                            }`}
                          />
                        )}

                        {item.id === 'notifications' && unreadNotifications > 0 && (
                          <span
                            className={`${
                              open
                                ? 'ml-auto min-w-[20px] h-[20px] px-1.5'
                                : 'md:absolute md:top-1.5 md:right-2 md:min-w-[16px] md:h-[16px] md:px-1 ml-auto min-w-[20px] h-[20px] px-1.5'
                            } bg-[var(--color-danger)] text-white text-[10px] font-bold rounded-full flex items-center justify-center shrink-0`}
                          >
                            {unreadNotifications > 99 ? '99+' : unreadNotifications}
                          </span>
                        )}
                      </button>

                      {open && item.subItems && projectsExpanded && (
                        <div className="ml-5 pl-3.5 my-1 border-l border-[var(--border-color)] flex flex-col gap-0.5 animate-slide-up">
                          {item.subItems.map((sub) => {
                            const isSubActive = activePage === sub.id
                            return (
                              <button
                                type="button"
                                key={sub.id}
                                onClick={() => onNavigate(sub.id as Page)}
                                className={`w-full text-left px-3 py-1.5 rounded-lg text-[12.5px] border-none cursor-pointer transition-colors ${
                                  isSubActive
                                    ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold'
                                    : 'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)]'
                                }`}
                              >
                                {sub.label}
                              </button>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </nav>

      {/* Bottom User Profile + Quick Settings & Logout */}
      <div className="p-3 border-t border-[var(--border-color)] bg-[var(--bg-elevated)]/60 shrink-0">
        <div className={`flex items-center gap-2.5 ${open ? 'justify-between' : 'md:flex-col md:gap-2'}`}>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            title="Profile & Settings"
            className="flex items-center gap-2.5 min-w-0 flex-1 bg-transparent border-none p-1 rounded-xl hover:bg-[var(--hover-bg)] cursor-pointer text-left transition-colors"
          >
            <div className="w-9 h-9 rounded-full bg-gradient-premium flex items-center justify-center shrink-0 overflow-hidden shadow-[var(--shadow-sm)]">
              {profile.avatar ? (
                <img src={profile.avatar} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <span className="text-[12px] font-bold">
                  {profile.firstName.charAt(0)}
                  {profile.lastName.charAt(0)}
                </span>
              )}
            </div>
            <div className={`min-w-0 flex-1 ${open ? 'block' : 'md:hidden'}`}>
              <div className="text-[var(--text-primary)] text-[12.5px] font-semibold truncate">
                {profile.firstName} {profile.lastName}
              </div>
              <div className="text-[var(--text-secondary)] text-[11px] truncate">{profile.role}</div>
            </div>
          </button>

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="w-8 h-8 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--color-danger)] hover:border-[var(--color-danger)]/40 flex items-center justify-center cursor-pointer transition-colors shrink-0"
            >
              <LogOut size={15} />
            </button>
          )}
        </div>
      </div>
    </aside>
  )
}
