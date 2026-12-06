import { useState, useEffect, useRef } from 'react'
import api from '../utils/api'
import type { Page, ThemeMode } from '../App'
import { useUser } from '../UserContext'
import { backdropCloseProps } from './ModalPortal'
import { Search, Bell, Sun, Moon, Monitor, Plus, Menu, ChevronDown, Check, Sparkles, User, LogOut } from 'lucide-react'

interface TopNavProps {
  activePage: Page
  darkMode: boolean
  themeMode?: ThemeMode
  onSetThemeMode?: (mode: ThemeMode) => void
  onToggleDark: () => void
  onMenuToggle: () => void
  onNavigate: (p: Page) => void
  onLogout?: () => void
}

const pageLabels: Record<Page, { section: string; label: string }> = {
  dashboard: { section: 'Main', label: 'Dashboard' },
  services: { section: 'Main', label: 'Services' },
  portfolio: { section: 'Main', label: 'Portfolio' },
  clients: { section: 'BMS', label: 'Clients' },
  leads: { section: 'BMS', label: 'Leads' },
  contacts: { section: 'BMS', label: 'Contacts' },
  pipeline: { section: 'Sales', label: 'Sales Pipeline' },
  meetings: { section: 'Sales', label: 'Meetings & Calendar' },
  tasks: { section: 'Work', label: 'Tasks' },
  projects: { section: 'Work', label: 'Projects' },
  'projects-all': { section: 'Work', label: 'All Projects' },
  'projects-active': { section: 'Work', label: 'Active Projects' },
  'projects-completed': { section: 'Work', label: 'Completed Projects' },
  expenses: { section: 'Finance', label: 'Expenses' },
  invoice: { section: 'Finance', label: 'Invoices' },
  payment: { section: 'Finance', label: 'Payments' },
  ai: { section: 'Intelligence', label: 'AI Assistant' },
  notifications: { section: 'Intelligence', label: 'Notifications' },
  reports: { section: 'Analytics', label: 'Reports & Analytics' },
  'team-management': { section: 'System', label: 'Team Management' },
  designation: { section: 'System', label: 'Designation' },
  'roles-permissions': { section: 'System', label: 'Roles & Permissions' },
  users: { section: 'System', label: 'Users' },
  settings: { section: 'System', label: 'Settings' },
  'agent-requirements': { section: 'Intelligence', label: 'Agent - Requirements' },
  'agent-scoring': { section: 'Intelligence', label: 'Agent - Scoring' },
  'agent-meetings': { section: 'Intelligence', label: 'Agent - Meetings' },
  'agent-negotiation': { section: 'Intelligence', label: 'Agent - Negotiation' },
  'agent-proposals': { section: 'Intelligence', label: 'Agent - Proposals' },
  'agent-planning': { section: 'Intelligence', label: 'Agent - Planning' },
  'agent-tasks': { section: 'Intelligence', label: 'Agent - Tasks' },
  'agent-team': { section: 'Intelligence', label: 'Agent - Team' },
  'agent-progress': { section: 'Intelligence', label: 'Agent - Progress' },
  'agent-deployment': { section: 'Intelligence', label: 'Agent - Deployment' },
  'agent-maintenance': { section: 'Intelligence', label: 'Agent - Maintenance' },
}

const quickSearchRoutes: Array<{ page: Page; label: string; section: string }> = [
  { page: 'leads', label: 'Leads', section: 'BMS' },
  { page: 'clients', label: 'Clients', section: 'BMS' },
  { page: 'contacts', label: 'Contacts', section: 'BMS' },
  { page: 'pipeline', label: 'Sales Pipeline', section: 'Sales' },
  { page: 'meetings', label: 'Meetings & Calendar', section: 'Sales' },
  { page: 'tasks', label: 'Tasks', section: 'Work' },
  { page: 'projects-all', label: 'Projects', section: 'Work' },
  { page: 'expenses', label: 'Expenses', section: 'Finance' },
  { page: 'invoice', label: 'Invoices', section: 'Finance' },
  { page: 'payment', label: 'Payments', section: 'Finance' },
  { page: 'services', label: 'Services', section: 'Main' },
  { page: 'portfolio', label: 'Portfolio', section: 'Main' },
  { page: 'reports', label: 'Analytics & Reports', section: 'Analytics' },
  { page: 'ai', label: 'AI Assistant', section: 'Intelligence' },
  { page: 'settings', label: 'Settings', section: 'System' },
]

export default function TopNav({
  activePage,
  darkMode,
  themeMode = darkMode ? 'dark' : 'light',
  onSetThemeMode,
  onToggleDark,
  onMenuToggle,
  onNavigate,
  onLogout
}: TopNavProps) {
  const [search, setSearch] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [themeOpen, setThemeOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [notifications, setNotifications] = useState<any[]>([])
  const [isCreatingProject, setIsCreatingProject] = useState(false)
  const [newProjectTitle, setNewProjectTitle] = useState('')
  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const { profile } = useUser()

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    fetchNotifications()
    const onUpdated = () => fetchNotifications()
    window.addEventListener('notifications:updated', onUpdated)
    window.addEventListener('focus', onUpdated)
    const timer = window.setInterval(onUpdated, 15000)
    return () => {
      window.removeEventListener('notifications:updated', onUpdated)
      window.removeEventListener('focus', onUpdated)
      window.clearInterval(timer)
    }
  }, [activePage])

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/modules/notifications')
      const raw: any[] = res.data?.data || []
      const seen = new Set<string>()
      const unread: any[] = []
      for (const n of raw) {
        const key = `${n.title}-${n.message || ''}`
        if (seen.has(key)) continue
        seen.add(key)
        if (!n.read && !n.archived) {
          unread.push({
            id: n.id,
            title: n.title,
            desc: n.message || n.desc || '',
            time: n.createdAt ? new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now',
            dot: n.priority === 'Critical' || n.priority === 'High' ? 'var(--color-danger)' : 'var(--color-primary)',
            page: n.targetPage || 'notifications'
          })
        }
      }
      setNotifications(unread)
    } catch (err) {
      console.error(err)
    }
  }

  const markNotificationAsRead = async (id: string | number) => {
    try {
      await api.put(`/modules/notifications/${id}/status`, { read: true })
    } catch (err) {
      console.error(err)
    } finally {
      setNotifications((prev) => prev.filter((n) => n.id !== id))
      window.dispatchEvent(new Event('notifications:updated'))
    }
  }

  const currentInfo = pageLabels[activePage] || { section: 'BMS', label: 'Dashboard' }
  const now = new Date()
  const hour = now.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  const matchedRoutes = search.trim()
    ? quickSearchRoutes.filter((r) => `${r.label} ${r.section}`.toLowerCase().includes(search.toLowerCase()))
    : []

  return (
    <>
      <header className="h-16 flex items-center px-4 sm:px-6 gap-3 sticky top-0 z-30 glass-panel border-b border-[var(--border-color)]">
        {/* Mobile / Collapse Menu toggle */}
        <button
          type="button"
          onClick={onMenuToggle}
          aria-label="Toggle navigation"
          className="w-9 h-9 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)] transition-colors shrink-0 cursor-pointer"
        >
          <Menu size={17} />
        </button>

        {/* Page Title & Breadcrumb */}
        <div className="flex flex-col min-w-0">
          <div className="text-[11px] text-[var(--text-secondary)] font-medium truncate">
            {greeting}, {profile.firstName} <span className="mx-1 opacity-50">•</span> {currentInfo.section}
          </div>
          <div className="text-[15px] font-bold text-[var(--text-primary)] truncate">
            {currentInfo.label}
          </div>
        </div>

        {/* Global Search */}
        <div className="hidden sm:block flex-1 max-w-[380px] ml-auto relative">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] pointer-events-none"
          />
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Jump to module or search... ⌘K"
            value={search}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
            onChange={(e) => {
              setSearch(e.target.value)
              setSearchOpen(true)
            }}
            className="w-full py-2 pl-9 pr-11 bg-[var(--bg-elevated)] border border-[var(--border-color)] rounded-xl text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
          />
          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-tertiary)] text-[10px] font-bold px-1.5 py-0.5 rounded">
            ⌘K
          </span>

          {searchOpen && matchedRoutes.length > 0 && (
            <div className="absolute top-11 left-0 right-0 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl shadow-[var(--shadow-lg)] z-50 overflow-hidden animate-slide-up py-1">
              {matchedRoutes.slice(0, 6).map((item) => (
                <button
                  type="button"
                  key={item.page}
                  onMouseDown={() => {
                    onNavigate(item.page)
                    setSearch('')
                    setSearchOpen(false)
                  }}
                  className="w-full px-3.5 py-2 text-left flex items-center justify-between text-xs bg-transparent border-none hover:bg-[var(--hover-bg)] cursor-pointer text-[var(--text-primary)]"
                >
                  <span className="font-semibold">{item.label}</span>
                  <span className="text-[11px] text-[var(--text-tertiary)]">{item.section}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 ml-auto sm:ml-2">
          <button
            type="button"
            onClick={() => setIsCreatingProject(true)}
            className="crm-btn-primary px-3 py-2 text-xs flex items-center gap-1.5"
          >
            <Plus size={14} />
            <span className="hidden md:inline">New</span>
          </button>

          {/* Notifications Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((p) => !p)
                setThemeOpen(false)
                setProfileOpen(false)
              }}
              aria-label="Notifications"
              className="w-9 h-9 rounded-xl border border-[var(--border-color)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-card)] relative cursor-pointer transition-colors"
            >
              <Bell size={16} />
              {notifications.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-[var(--color-danger)] border-2 border-[var(--bg-card)]" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute top-11 right-0 w-80 max-w-[90vw] bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl shadow-[var(--shadow-lg)] z-50 overflow-hidden animate-slide-up">
                <div className="px-4 py-3 border-b border-[var(--border-color)] flex items-center justify-between">
                  <span className="font-bold text-xs uppercase tracking-wider text-[var(--text-primary)]">
                    Notifications ({notifications.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false)
                      onNavigate('notifications')
                    }}
                    className="text-[11px] font-semibold text-[var(--color-primary)] bg-transparent border-none cursor-pointer hover:underline"
                  >
                    View all
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <div className="px-4 py-7 text-center text-[var(--text-secondary)] text-xs">
                    You&apos;re all caught up — no unread alerts.
                  </div>
                ) : (
                  <div className="max-h-72 overflow-y-auto">
                    {notifications.slice(0, 6).map((n) => (
                      <div
                        key={n.id}
                        onClick={() => {
                          markNotificationAsRead(n.id)
                          setNotifOpen(false)
                          onNavigate(n.page as Page)
                        }}
                        className="px-4 py-3 border-b border-[var(--border-color)] last:border-b-0 flex gap-3 cursor-pointer hover-row"
                      >
                        <div className="w-2 h-2 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: n.dot }} />
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-semibold text-[var(--text-primary)] truncate">{n.title}</div>
                          <div className="text-[11.5px] text-[var(--text-secondary)] mt-0.5 line-clamp-2">{n.desc}</div>
                          <div className="text-[10.5px] text-[var(--text-tertiary)] mt-1">{n.time}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Theme Switcher (Light / Dark / System) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                if (onSetThemeMode) {
                  setThemeOpen((p) => !p)
                  setNotifOpen(false)
                  setProfileOpen(false)
                } else {
                  onToggleDark()
                }
              }}
              aria-label="Theme switcher"
              title={`Theme: ${themeMode}`}
              className="w-9 h-9 rounded-xl border border-[var(--border-color)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-card)] cursor-pointer transition-colors"
            >
              {themeMode === 'system' ? (
                <Monitor size={16} />
              ) : darkMode ? (
                <Sun size={16} className="text-[var(--color-highlight)]" />
              ) : (
                <Moon size={16} className="text-[var(--color-primary)]" />
              )}
            </button>

            {themeOpen && onSetThemeMode && (
              <div className="absolute top-11 right-0 w-44 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl shadow-[var(--shadow-lg)] z-50 p-1.5 animate-slide-up">
                {(
                  [
                    { id: 'light', label: 'Light Mode', icon: Sun },
                    { id: 'dark', label: 'Dark Mode', icon: Moon },
                    { id: 'system', label: 'System Default', icon: Monitor },
                  ] as const
                ).map((opt) => {
                  const Icon = opt.icon
                  const active = themeMode === opt.id
                  return (
                    <button
                      type="button"
                      key={opt.id}
                      onClick={() => {
                        onSetThemeMode(opt.id)
                        setThemeOpen(false)
                      }}
                      className={`w-full px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between border-none cursor-pointer transition-colors ${
                        active
                          ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold'
                          : 'bg-transparent text-[var(--text-secondary)] hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Icon size={14} />
                        {opt.label}
                      </span>
                      {active && <Check size={13} />}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Profile Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((p) => !p)
                setNotifOpen(false)
                setThemeOpen(false)
              }}
              className="flex items-center gap-2 px-2 py-1 rounded-xl cursor-pointer border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] transition-colors"
            >
              <div className="w-7 h-7 rounded-full bg-gradient-premium flex items-center justify-center text-[11px] font-bold overflow-hidden shrink-0">
                {profile.avatar ? (
                  <img src={profile.avatar} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  `${profile.firstName.charAt(0).toUpperCase()}${profile.lastName.charAt(0).toUpperCase()}`
                )}
              </div>
              <div className="hidden lg:flex flex-col text-left">
                <span className="text-[12px] font-semibold text-[var(--text-primary)] leading-tight">
                  {profile.firstName} {profile.lastName}
                </span>
                <span className="text-[10px] text-[var(--text-secondary)] font-medium">{profile.role}</span>
              </div>
              <ChevronDown size={13} className={`text-[var(--text-tertiary)] hidden sm:block transition-transform duration-150 ${profileOpen ? 'rotate-180' : ''}`} />
            </button>

            {profileOpen && (
              <div className="absolute top-11 right-0 w-56 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl shadow-[var(--shadow-lg)] z-50 overflow-hidden animate-slide-up">
                <div className="px-4 py-3 border-b border-[var(--border-color)] bg-[var(--bg-elevated)]/60">
                  <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                    {profile.firstName} {profile.lastName}
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
                    {profile.email || profile.role}
                  </div>
                </div>
                <div className="p-1.5 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false)
                      onNavigate('settings')
                    }}
                    className="w-full px-3 py-2 rounded-xl text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--hover-bg)] bg-transparent border-none flex items-center gap-2.5 cursor-pointer text-left transition-colors"
                  >
                    <User size={14} className="text-[var(--color-primary)]" />
                    Profile &amp; Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false)
                      if (onLogout) {
                        onLogout()
                      } else {
                        localStorage.removeItem('accessToken')
                        localStorage.removeItem('refreshToken')
                        localStorage.removeItem('user')
                        window.location.reload()
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl text-xs font-semibold text-[var(--color-danger)] hover:bg-[rgba(217,87,87,0.1)] bg-transparent border-none flex items-center gap-2.5 cursor-pointer text-left transition-colors"
                  >
                    <LogOut size={14} />
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {isCreatingProject && (
        <div {...backdropCloseProps(() => setIsCreatingProject(false))} className="fixed inset-0 bg-black/55 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-slide-up">
          <div className="bg-[var(--bg-card)] p-6 rounded-2xl w-full max-w-[420px] border border-[var(--border-color)] shadow-[var(--shadow-lg)]">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center">
                <Sparkles size={17} />
              </div>
              <div>
                <h3 className="m-0 text-[16px] font-bold text-[var(--text-primary)]">Quick Navigate to Projects</h3>
                <p className="m-0 text-xs text-[var(--text-secondary)]">Create or manage workspace project delivery</p>
              </div>
            </div>
            <div className="mb-5">
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 text-[var(--text-secondary)]">
                Project Title
              </label>
              <input
                value={newProjectTitle}
                onChange={(e) => setNewProjectTitle(e.target.value)}
                placeholder="Enter project title"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] text-[var(--text-primary)] text-sm"
              />
            </div>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsCreatingProject(false)}
                className="crm-btn-secondary px-4 py-2 text-xs sm:text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsCreatingProject(false)
                  setNewProjectTitle('')
                  onNavigate('projects-all')
                }}
                className="crm-btn-primary px-4 py-2 text-xs sm:text-sm"
              >
                Open Projects
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
