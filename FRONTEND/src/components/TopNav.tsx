import { useState, useEffect } from 'react'
import api from '../utils/api'
import type { Page } from '../App'
import { useUser } from '../UserContext'
import { Search, Bell, Sun, Moon, Plus, Menu, ChevronDown } from 'lucide-react'

interface TopNavProps {
  activePage: Page
  darkMode: boolean
  onToggleDark: () => void
  onMenuToggle: () => void
  onNavigate: (p: Page) => void
}

const pageLabels: Record<Page, string> = {
  dashboard: 'Dashboard',
  leads: 'Leads',
  contacts: 'Contacts',
  companies: 'Companies',
  pipeline: 'Sales Pipeline',
  meetings: 'Meetings',
  tasks: 'Tasks',
  projects: 'Projects',
  workflow: 'Workflow Automation',
  ai: 'AI Assistant',
  notifications: 'Notifications',
  reports: 'Reports & Analytics',
  settings: 'Settings',
  'agent-requirements': 'Agent - Requirements',
  'agent-scoring': 'Agent - Scoring',
  'agent-meetings': 'Agent - Meetings',
  'agent-negotiation': 'Agent - Negotiation',
  'agent-proposals': 'Agent - Proposals',
  'agent-planning': 'Agent - Planning',
  'agent-tasks': 'Agent - Tasks',
  'agent-team': 'Agent - Team',
  'agent-progress': 'Agent - Progress',
  'agent-deployment': 'Agent - Deployment',
  'agent-maintenance': 'Agent - Maintenance',
  'clients': 'Clients',
  'projects-all': 'All Projects',
  'projects-active': 'Active Projects',
  'projects-completed': 'Completed Projects',
  'expenses': 'Expenses',
  'invoice': 'Invoice',
  'payment': 'Payment',
  'team-management': 'Team Management',
  'designation': 'Designation',
  'roles-permissions': 'Roles & Permissions',
  'users': 'Users',
  'services': 'Services',
  'portfolio': 'Portfolio'
}

export default function TopNav({ activePage, darkMode, onToggleDark, onMenuToggle, onNavigate }: TopNavProps) {
  const [search, setSearch] = useState('')
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifications, setNotifications] = useState<any[]>([])

  useEffect(() => {
    fetchNotifications()
  }, [])

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/work/notifications')
      if (res.data.success && res.data.data.length > 0) {
        setNotifications(res.data.data.filter((n: any) => !n.read))
      } else {
        setNotifications([
          { id: 1, title: 'New lead assigned', desc: 'Sarah Chen was assigned to your pipeline', time: '2m ago', dot: '#8b5cf6', page: 'leads' },
          { id: 2, title: 'Deal won!', desc: 'TechCorp deal closed for $48,000', time: '1h ago', dot: '#22d3ee', page: 'pipeline' },
          { id: 3, title: 'AI Insight', desc: '3 leads showing high buying intent', time: '3h ago', dot: '#6366f1', page: 'ai' },
        ])
      }
    } catch (err) {
      console.error(err)
    }
  }

  const markNotificationAsRead = async (id: string | number) => {
    if (typeof id === 'string') {
      try {
        await api.put(`/work/notifications/${id}/read`)
        setNotifications(prev => prev.filter(n => n.id !== id))
      } catch (err) { console.error(err) }
    } else {
      setNotifications(prev => prev.filter(n => n.id !== id))
    }
  }
  
  const [isCreatingProject, setIsCreatingProject] = useState(false)
  const [newProjectTitle, setNewProjectTitle] = useState('')
  const { profile } = useUser()

  const now = new Date()
  const hour = now.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <>
    <header className="h-16 flex items-center px-6 gap-4 sticky top-0 z-40 glass-panel border-b border-[var(--border-color)]">
      {/* Menu toggle */}
      <button
        onClick={onMenuToggle}
        className="w-9 h-9 rounded-lg border border-[var(--border-color)] flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--hover-bg)] transition-colors flex-shrink-0 hover-lift"
      >
        <Menu size={18} />
      </button>

      {/* Page breadcrumb */}
      <div className="flex flex-col gap-0.5 min-w-0">
        <span className="text-[11px] text-[var(--text-secondary)] font-medium">
          {greeting}, {profile.firstName} 👋
        </span>
        <span className="text-[15px] font-semibold text-[var(--text-primary)]">
          {pageLabels[activePage] || 'Dashboard'}
        </span>
      </div>

      {/* Search */}
      <div className="flex-1 max-w-[420px] ml-auto relative group">
        <Search 
          size={16} 
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] group-focus-within:text-[var(--color-primary)] transition-colors pointer-events-none" 
        />
        <input
          type="text"
          placeholder="Search anything... ⌘K"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full py-2 pl-9 pr-12 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)]/20 transition-all placeholder:text-[var(--text-secondary)]"
        />
        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] text-[10px] font-bold px-1.5 py-0.5 rounded shadow-sm">
          ⌘K
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setIsCreatingProject(true)}
          className="px-3.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] text-[12px] font-semibold flex items-center gap-1.5 hover-lift"
        >
          <Plus size={14} /> New
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setNotifOpen((p) => !p)}
            className="w-9 h-9 rounded-lg border border-[var(--border-color)] flex items-center justify-center text-[var(--text-secondary)] hover-lift bg-[var(--bg-card)] relative"
          >
            <Bell size={16} />
            {notifications.length > 0 && (
              <div className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-red-500 border-2 border-[var(--bg-card)] animate-pulse" />
            )}
          </button>
          
          {notifOpen && (
            <div className="absolute top-12 right-0 w-80 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl shadow-[0_20px_60px_rgba(0,0,0,0.3)] z-50 overflow-hidden animate-slide-up glass-panel">
              <div className="px-4 py-3 border-b border-[var(--border-color)]">
                <div className="font-semibold text-sm text-[var(--text-primary)]">Notifications</div>
              </div>
              {notifications.length === 0 ? (
                <div className="px-4 py-6 text-center text-[var(--text-secondary)] text-sm">
                  No new notifications
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => {
                      markNotificationAsRead(n.id)
                      setNotifOpen(false)
                      onNavigate(n.page as Page)
                    }}
                    className="px-4 py-3 border-b border-[var(--border-color)] flex gap-3 cursor-pointer hover-row"
                  >
                    <div className="w-2 h-2 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: n.dot }} />
                    <div>
                      <div className="text-[13px] font-medium text-[var(--text-primary)]">{n.title}</div>
                      <div className="text-[12px] text-[var(--text-secondary)] mt-0.5">{n.desc}</div>
                      <div className="text-[11px] text-[var(--text-secondary)] mt-1.5 opacity-70">{n.time}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Theme toggle */}
        <button
          onClick={onToggleDark}
          className="w-9 h-9 rounded-lg border border-[var(--border-color)] flex items-center justify-center text-[var(--text-secondary)] hover-lift bg-[var(--bg-card)]"
        >
          {darkMode ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        {/* Profile */}
        <div
          onClick={() => onNavigate('settings')}
          className="flex items-center gap-2.5 px-2 py-1.5 rounded-xl cursor-pointer border border-[var(--border-color)] bg-[var(--bg-card)] hover-lift"
        >
          <div className="w-7 h-7 rounded-full bg-gradient-premium flex items-center justify-center text-white text-[11px] font-bold overflow-hidden shadow-inner">
            {profile.avatar ? (
              <img src={profile.avatar} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              `${profile.firstName.charAt(0).toUpperCase()}${profile.lastName.charAt(0).toUpperCase()}`
            )}
          </div>
          <div className="flex flex-col">
            <span className="text-[12px] font-semibold text-[var(--text-primary)] leading-[1.2]">
              {profile.firstName} {profile.lastName}
            </span>
            <span className="text-[10px] text-[var(--text-secondary)] font-medium">{profile.role}</span>
          </div>
          <ChevronDown size={14} className="text-[var(--text-secondary)] ml-1" />
        </div>
      </div>
    </header>

    {isCreatingProject && (
      <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center backdrop-blur-sm animate-slide-up">
        <div className="bg-[var(--bg-card)] p-6 rounded-2xl w-[400px] border border-[var(--border-color)] shadow-[0_20px_60px_rgba(0,0,0,0.4)] glass-panel preserve-3d">
          <h3 className="m-0 mb-5 text-[18px] font-semibold text-[var(--text-primary)]">Create New Project</h3>
          <div className="mb-5">
            <label className="block text-[13px] mb-1.5 font-medium text-[var(--text-secondary)]">Project Title</label>
            <input
              value={newProjectTitle}
              onChange={e => setNewProjectTitle(e.target.value)}
              placeholder="e.g. Nexus CRM Migration"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-main)] text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)]/20 transition-all text-sm"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setIsCreatingProject(false)}
              className="px-4 py-2 rounded-xl border border-[var(--border-color)] bg-transparent text-[var(--text-primary)] text-sm font-medium hover:bg-[var(--hover-bg)] transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if(newProjectTitle.trim()) {
                  setIsCreatingProject(false)
                  setNewProjectTitle('')
                }
              }}
              className="px-4 py-2 rounded-xl border-none bg-gradient-premium text-white text-sm font-semibold shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all"
            >
              Create Project
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  )
}
