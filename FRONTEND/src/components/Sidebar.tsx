import type { Page } from '../App'
import { useUser } from '../UserContext'
import { useState } from 'react'
import {
  LayoutDashboard,
  Briefcase,
  FolderKanban,
  Users,
  Target,
  Contact,
  Building2,
  GitMerge,
  Calendar,
  CheckSquare,
  FolderOpen,
  Receipt,
  FileText,
  CreditCard,
  Workflow,
  Sparkles,
  Bell,
  BarChart3,
  Users2,
  Award,
  Shield,
  UserCog,
  Settings,
  ChevronDown
} from 'lucide-react'

interface SidebarProps {
  activePage: Page
  onNavigate: (p: Page) => void
  open: boolean
  onToggle: () => void
  darkMode: boolean
}

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Main' },
  { id: 'services', label: 'Services', icon: Briefcase, group: 'Main' },
  { id: 'portfolio', label: 'Portfolio', icon: FolderKanban, group: 'Main' },
  { id: 'clients', label: 'Client', icon: Users, group: 'CRM' },
  { id: 'leads', label: 'Leads', icon: Target, group: 'CRM' },
  { id: 'contacts', label: 'Contacts', icon: Contact, group: 'CRM' },
  { id: 'companies', label: 'Companies', icon: Building2, group: 'CRM' },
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
  { id: 'workflow', label: 'Automation', icon: Workflow, group: 'Intelligence' },
  { id: 'ai', label: 'AI Assistant', icon: Sparkles, group: 'Intelligence' },
  { id: 'notifications', label: 'Notifications', icon: Bell, group: 'Intelligence' },
  { id: 'reports', label: 'Analytics', icon: BarChart3, group: 'Analytics' },
  { id: 'team-management', label: 'Team Management', icon: Users2, group: 'System' },
  { id: 'designation', label: 'Designation', icon: Award, group: 'System' },
  { id: 'roles-permissions', label: 'Roles & Permission', icon: Shield, group: 'System' },
  { id: 'users', label: 'Users', icon: UserCog, group: 'System' },
  { id: 'settings', label: 'Settings', icon: Settings, group: 'System' },
]

const groups = ['Main', 'CRM', 'Sales', 'Work', 'Finance', 'Intelligence', 'Analytics', 'System']

export default function Sidebar({ activePage, onNavigate, open, darkMode }: SidebarProps) {
  const { profile } = useUser()
  const [projectsExpanded, setProjectsExpanded] = useState(false)
  
  const widthClass = open ? 'w-[260px]' : 'w-[72px]'

  return (
    <div
      className={`fixed top-0 left-0 h-screen ${widthClass} bg-[var(--bg-main)] border-r border-[var(--border-color)] flex flex-col z-50 transition-[width] duration-300 ease-out overflow-hidden`}
    >
      {/* Logo */}
      <div className="p-5 flex items-center gap-3 border-b border-[var(--border-color)] min-h-[64px]">
        <div className="w-9 h-9 rounded-xl bg-gradient-premium flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(139,92,246,0.4)]">
          <Sparkles size={20} className="text-white" />
        </div>
        {open && (
          <div className="flex flex-col min-w-0 animate-slide-up">
            <div className="text-white font-bold text-[15px] tracking-tight truncate">NEXORA CRM</div>
            <div className="text-[var(--text-secondary)] text-[11px] font-medium uppercase tracking-wider truncate">Enterprise</div>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-4">
        {groups.map((group) => {
          const items = navItems.filter((i) => i.group === group)
          if (!items.length) return null
          
          return (
            <div key={group} className="mb-2">
              {open && (
                <div className="px-5 py-2 text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-[1px] opacity-70">
                  {group}
                </div>
              )}
              
              <div className="px-3 flex flex-col gap-1">
                {items.map((item) => {
                  const isActive = activePage === item.id || (item.subItems && item.subItems.some(sub => sub.id === activePage))
                  const Icon = item.icon
                  
                  return (
                    <div key={item.id}>
                      <button
                        onClick={() => {
                          if (item.subItems) {
                            setProjectsExpanded(!projectsExpanded)
                          } else {
                            onNavigate(item.id as Page)
                          }
                        }}
                        className={`w-full flex items-center gap-3 ${open ? 'px-3 py-2.5' : 'px-0 py-2.5 justify-center'} rounded-xl cursor-pointer transition-all duration-200 border border-transparent ${
                          isActive && !item.subItems
                            ? 'bg-[var(--color-primary)]/10 text-white border-[var(--color-primary)]/20 shadow-[0_0_12px_rgba(139,92,246,0.1)]'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]'
                        } relative group`}
                      >
                        {isActive && !item.subItems && (
                          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-gradient-premium rounded-r-full" />
                        )}
                        
                        <Icon 
                          size={18} 
                          className={`shrink-0 transition-transform duration-200 ${isActive && !item.subItems ? 'text-[var(--color-primary)]' : 'group-hover:scale-110'}`} 
                        />
                        
                        {open && (
                          <span className={`text-[13.5px] whitespace-nowrap flex-1 text-left ${isActive && !item.subItems ? 'font-semibold' : 'font-medium'}`}>
                            {item.label}
                          </span>
                        )}
                        
                        {open && item.subItems && (
                          <ChevronDown 
                            size={16} 
                            className={`shrink-0 text-[var(--text-secondary)] transition-transform duration-200 ${projectsExpanded ? 'rotate-180' : ''}`}
                          />
                        )}
                        
                        {open && item.id === 'notifications' && (
                          <div className="ml-auto bg-red-500 text-white text-[10px] font-bold w-[18px] h-[18px] rounded-full flex items-center justify-center shrink-0">
                            5
                          </div>
                        )}
                        
                        {open && item.id === 'ai' && (
                          <div className="ml-auto bg-gradient-premium text-white text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 uppercase tracking-wide">
                            New
                          </div>
                        )}
                      </button>
                      
                      {open && item.subItems && projectsExpanded && (
                        <div className="pl-9 pr-2 py-2 flex flex-col gap-1 overflow-hidden animate-slide-up">
                          {item.subItems.map(sub => {
                            const isSubActive = activePage === sub.id
                            return (
                              <button
                                key={sub.id}
                                onClick={() => onNavigate(sub.id as Page)}
                                className={`w-full text-left px-3 py-2 rounded-lg text-[13px] transition-all duration-200 ${
                                  isSubActive
                                    ? 'bg-[var(--color-primary)]/10 text-white font-medium border border-[var(--color-primary)]/20'
                                    : 'text-[var(--text-secondary)] hover:text-white hover:bg-[var(--hover-bg)]'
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

      {/* User profile (Bottom) */}
      <div className="p-4 border-t border-[var(--border-color)]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-premium flex items-center justify-center shrink-0 overflow-hidden shadow-inner cursor-pointer">
            {profile.avatar ? (
              <img src={profile.avatar} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              <span className="text-white text-[13px] font-bold">
                {profile.firstName.charAt(0)}{profile.lastName.charAt(0)}
              </span>
            )}
          </div>
          {open && (
            <div className="min-w-0 flex-1">
              <div className="text-white text-[13px] font-semibold truncate">
                {profile.firstName} {profile.lastName}
              </div>
              <div className="text-[var(--text-secondary)] text-[11px] truncate">
                {profile.role}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
