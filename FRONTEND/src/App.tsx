import { useState, useEffect } from 'react'
import Sidebar from './components/Sidebar'
import TopNav from './components/TopNav'
import Dashboard from './pages/Dashboard'
import Leads from './pages/Leads'
import Pipeline from './pages/Pipeline'
import Contacts from './pages/Contacts'
import ProjectManagement from './pages/ProjectManagement'
import AIAssistant from './pages/AIAssistant'
import Reports from './pages/Reports'
import Settings from './pages/Settings'
import Meetings from './pages/Meetings'
import Tasks from './pages/Tasks'
import Expenses from './pages/Expenses'
import Invoices from './pages/Invoices'
import Payments from './pages/Payments'
import TeamManagement from './pages/TeamManagement'
import Designations from './pages/Designations'
import RolesPermissions from './pages/RolesPermissions'
import UsersManagement from './pages/UsersManagement'
import Services from './pages/Services'
import Portfolio from './pages/Portfolio'
import Clients from './pages/Clients'
import Notifications from './pages/Notifications'
import Login from './pages/Login'

import api, { clearAuthStorage, getStoredToken } from './utils/api'
import { hasModulePermission, isAdminRole, RolePermissionMatrix } from './utils/rbac'
import { UserProvider } from './UserContext'

export type ThemeMode = 'light' | 'dark' | 'system'

export type Page =
  | 'dashboard'
  | 'leads'
  | 'contacts'
  | 'pipeline'
  | 'meetings'
  | 'tasks'
  | 'projects'
  | 'ai'
  | 'notifications'
  | 'reports'
  | 'settings'
  | 'agent-requirements'
  | 'agent-scoring'
  | 'agent-meetings'
  | 'agent-negotiation'
  | 'agent-proposals'
  | 'agent-planning'
  | 'agent-tasks'
  | 'agent-team'
  | 'agent-progress'
  | 'agent-deployment'
  | 'agent-maintenance'
  | 'clients'
  | 'projects-all'
  | 'projects-active'
  | 'projects-completed'
  | 'expenses'
  | 'invoice'
  | 'payment'
  | 'team-management'
  | 'designation'
  | 'roles-permissions'
  | 'users'
  | 'services'
  | 'portfolio'
export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(getStoredToken('accessToken')))
  const [activePage, setActivePage] = useState<Page>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= 1024 : true))
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('nexora_theme_preference')
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved
    } catch { /* ignore */ }
    return 'light'
  })
  const [systemPrefersDark, setSystemPrefersDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)').matches : false
  )
  const darkMode = themeMode === 'system' ? systemPrefersDark : themeMode === 'dark'
  const [rbacPermissions, setRbacPermissions] = useState<RolePermissionMatrix | null>(null)
  const [userRole, setUserRole] = useState<string>('ADMIN')
  const [unreadNotifications, setUnreadNotifications] = useState<number>(0)
  const isAdmin = isAdminRole(userRole)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem('nexora_theme_preference', themeMode)
    } catch { /* ignore */ }
    const resolved = darkMode ? 'dark' : 'light'
    document.documentElement.dataset.theme = resolved
    if (darkMode) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [themeMode, darkMode])

  const handleToggleDark = () => {
    setThemeMode((prev) => {
      const currentlyDark = prev === 'system' ? systemPrefersDark : prev === 'dark'
      return currentlyDark ? 'light' : 'dark'
    })
  }

  const handleLogout = () => {
    api.post('/auth/logout', { refreshToken: getStoredToken('refreshToken') }).catch(() => {})
    clearAuthStorage()
    window.dispatchEvent(new Event('auth:logout'))
    setRbacPermissions(null)
    setIsAuthenticated(false)
    setActivePage('dashboard')
  }

  const refreshUnreadNotifications = () => {
    if (!isAuthenticated) return;
    api.get('/modules/notifications')
      .then((res) => {
        const raw: any[] = res.data?.data || [];
        const seen = new Set<string>();
        let unread = 0;
        for (const n of raw) {
          const key = `${n.title}-${n.message || ''}`;
          if (seen.has(key)) continue;
          seen.add(key);
          if (!n.read) unread += 1;
        }
        setUnreadNotifications(unread);
      })
      .catch(() => { /* ignore */ });
  };

  useEffect(() => {
    if (!isAuthenticated) return;
    const fetchMyPerms = () => {
      api.get('/admin/roles/my-permissions')
        .then((res) => {
          if (res.data?.success && res.data?.data) {
            setRbacPermissions(res.data.data.permissions || null);
            const resolvedRole = res.data.data.rawRole || res.data.data.role || 'ADMIN';
            setUserRole(resolvedRole);
            if (!isAdminRole(resolvedRole) && activePage === 'dashboard') {
              setActivePage('tasks');
            }
          }
        })
        .catch(() => { /* fallback to open defaults */ });
    };
    fetchMyPerms();
    refreshUnreadNotifications();
    window.addEventListener('rbac:updated', fetchMyPerms);
    return () => window.removeEventListener('rbac:updated', fetchMyPerms);
  }, [isAuthenticated, activePage]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const onUpdated = () => refreshUnreadNotifications();
    window.addEventListener('notifications:updated', onUpdated);
    window.addEventListener('focus', onUpdated);
    const timer = window.setInterval(onUpdated, 15000);
    return () => {
      window.removeEventListener('notifications:updated', onUpdated);
      window.removeEventListener('focus', onUpdated);
      window.clearInterval(timer);
    };
  }, [isAuthenticated]);

  const pageModuleMap: Partial<Record<Page, string>> = {
    leads: 'Leads',
    contacts: 'Contacts',
    clients: 'Client Management',
    meetings: 'Meetings',
    tasks: 'Tasks',
    projects: 'Projects',
    'projects-all': 'Projects',
    'projects-active': 'Projects',
    'projects-completed': 'Projects',
    expenses: 'Expenses',
    invoice: 'Invoice',
    payment: 'Payment',
    ai: 'AI Assistant',
    notifications: 'Notifications',
    reports: 'Analytics Dashboard',
    services: 'Services',
    portfolio: 'Portfolio',
    'team-management': 'Team Management',
    designation: 'Designation',
    'roles-permissions': 'Roles & Permission',
    users: 'Users',
    settings: 'Settings',
  };

  const pageComponents: Record<Page, React.ReactElement> = {
    dashboard: <Dashboard onNavigate={setActivePage} userRole={userRole} />,
    leads: <Leads onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} />,
    contacts: <Contacts onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} />,
    pipeline: <Pipeline />,
    meetings: <Meetings onNavigate={setActivePage} />,
    tasks: <Tasks onNavigate={setActivePage} />,
    projects: <ProjectManagement defaultCategory="all" onNavigate={setActivePage} />,
    ai: <AIAssistant onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} />,
    notifications: <Notifications onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} />,
    reports: <Reports onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} />,
    settings: <Settings onLogout={handleLogout} themeMode={themeMode} onSetThemeMode={setThemeMode} />,
    'agent-requirements': <AIAssistant onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} initialCategory="CRM Intelligence" />,
    'agent-scoring': <AIAssistant onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} initialCategory="CRM Intelligence" />,
    'agent-meetings': <AIAssistant onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} initialCategory="Meeting Intelligence" />,
    'agent-negotiation': <AIAssistant onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} initialCategory="Business Recommendations" />,
    'agent-proposals': <AIAssistant onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} initialCategory="Business Recommendations" />,
    'agent-planning': <AIAssistant onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} initialCategory="Project Intelligence" />,
    'agent-tasks': <AIAssistant onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} initialCategory="Project Intelligence" />,
    'agent-team': <AIAssistant onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} initialCategory="Project Intelligence" />,
    'agent-progress': <AIAssistant onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} initialCategory="Business Intelligence" />,
    'agent-deployment': <AIAssistant onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} initialCategory="Project Intelligence" />,
    'agent-maintenance': <AIAssistant onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} initialCategory="Business Recommendations" />,
    'clients': <Clients onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} />,
    'projects-all': <ProjectManagement defaultCategory="all" onNavigate={setActivePage} />,
    'projects-active': <ProjectManagement defaultCategory="active" onNavigate={setActivePage} />,
    'projects-completed': <ProjectManagement defaultCategory="completed" onNavigate={setActivePage} />,
    'expenses': <Expenses />,
    'invoice': <Invoices />,
    'payment': <Payments />,
    'team-management': <TeamManagement rbacPermissions={rbacPermissions} userRole={userRole} />,
    'designation': <Designations rbacPermissions={rbacPermissions} userRole={userRole} onNavigate={setActivePage} />,
    'roles-permissions': <RolesPermissions />,
    'users': <UsersManagement rbacPermissions={rbacPermissions} userRole={userRole} />,
    'services': <Services onNavigate={setActivePage} />,
    'portfolio': <Portfolio />,
  }

  if (!isAuthenticated) {
    return (
      <Login
        onLogin={() => setIsAuthenticated(true)}
        darkMode={darkMode}
        onToggleDark={handleToggleDark}
      />
    )
  }

  return (
    <UserProvider>
      <div className={`min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)] font-sans flex overflow-x-hidden ${darkMode ? 'dark' : ''}`}>
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px] z-40 md:hidden"
            aria-hidden="true"
          />
        )}
        <Sidebar
          activePage={activePage}
          onNavigate={(p) => {
            setActivePage(p)
            if (typeof window !== 'undefined' && window.innerWidth < 768) {
              setSidebarOpen(false)
            }
          }}
          open={sidebarOpen}
          onToggle={() => setSidebarOpen((p) => !p)}
          darkMode={darkMode}
          unreadNotifications={unreadNotifications}
          isAdmin={isAdmin}
          onLogout={handleLogout}
        />
        <div
          className={`flex-1 flex flex-col min-w-0 transition-[margin] duration-300 ease-out ${sidebarOpen ? 'md:ml-[260px] ml-0' : 'md:ml-[74px] ml-0'}`}
        >
          <TopNav
            activePage={activePage}
            darkMode={darkMode}
            themeMode={themeMode}
            onSetThemeMode={setThemeMode}
            onToggleDark={handleToggleDark}
            onMenuToggle={() => setSidebarOpen((p) => !p)}
            onNavigate={setActivePage}
            onLogout={handleLogout}
          />
          <main className="flex-1 p-4 sm:p-6 overflow-y-auto min-h-0">
            <div className="page-enter max-w-[1600px] mx-auto" key={activePage}>
              {pageModuleMap[activePage] && !hasModulePermission(rbacPermissions, userRole, pageModuleMap[activePage]!, 'view') ? (
                <div className="rounded-2xl border border-[var(--color-danger)]/30 bg-[var(--bg-card)] p-10 text-center max-w-xl mx-auto mt-12 shadow-[var(--shadow-md)]">
                  <h2 className="text-lg font-bold text-[var(--color-danger)]">Access Restricted by Role Policy</h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-2">
                    Your assigned role ({userRole}) does not have permission to view <strong>{pageModuleMap[activePage]}</strong>. Contact an Admin to update Roles &amp; Permissions.
                  </p>
                </div>
              ) : (
                pageComponents[activePage]
              )}
            </div>
          </main>
        </div>
      </div>
    </UserProvider>
  )
}

