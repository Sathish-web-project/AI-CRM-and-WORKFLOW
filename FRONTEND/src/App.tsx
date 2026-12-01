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

import api from './utils/api'
import { hasModulePermission, isAdminRole, RolePermissionMatrix } from './utils/rbac'
import { UserProvider } from './UserContext'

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
  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(localStorage.getItem('accessToken')))
  const [activePage, setActivePage] = useState<Page>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [darkMode, setDarkMode] = useState(false)
  const [rbacPermissions, setRbacPermissions] = useState<RolePermissionMatrix | null>(null)
  const [userRole, setUserRole] = useState<string>('ADMIN')
  const [unreadNotifications, setUnreadNotifications] = useState<number>(0)
  const isAdmin = isAdminRole(userRole)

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
    refreshUnreadNotifications();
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
    clients: 'Contacts',
    meetings: 'Meetings',
    tasks: 'Tasks',
    projects: 'Projects',
    'projects-all': 'Projects',
    'projects-active': 'Projects',
    'projects-completed': 'Projects',
    expenses: 'Expenses',
    invoice: 'Invoice',
    payment: 'Payment',
    'team-management': 'Team Management',
    designation: 'Designation',
    'roles-permissions': 'Roles & Permission',
    users: 'Users',
    settings: 'Settings',
  };

  const pageComponents: Record<Page, React.ReactElement> = {
    dashboard: <Dashboard onNavigate={setActivePage} userRole={userRole} />,
    leads: <Leads onNavigate={setActivePage} />,
    contacts: <Contacts />,
    pipeline: <Pipeline />,
    meetings: <Meetings onNavigate={setActivePage} />,
    tasks: <Tasks onNavigate={setActivePage} />,
    projects: <ProjectManagement defaultCategory="all" onNavigate={setActivePage} />,
    ai: <AIAssistant />,
    notifications: <Notifications onNavigate={setActivePage} />,
    reports: <Reports />,
    settings: <Settings />,
    'agent-requirements': <AIAssistant />,
    'agent-scoring': <AIAssistant />,
    'agent-meetings': <AIAssistant />,
    'agent-negotiation': <AIAssistant />,
    'agent-proposals': <AIAssistant />,
    'agent-planning': <AIAssistant />,
    'agent-tasks': <AIAssistant />,
    'agent-team': <AIAssistant />,
    'agent-progress': <AIAssistant />,
    'agent-deployment': <AIAssistant />,
    'agent-maintenance': <AIAssistant />,
    'clients': <Clients />,
    'projects-all': <ProjectManagement defaultCategory="all" onNavigate={setActivePage} />,
    'projects-active': <ProjectManagement defaultCategory="active" onNavigate={setActivePage} />,
    'projects-completed': <ProjectManagement defaultCategory="completed" onNavigate={setActivePage} />,
    'expenses': <Expenses />,
    'invoice': <Invoices />,
    'payment': <Payments />,
    'team-management': <TeamManagement />,
    'designation': <Designations />,
    'roles-permissions': <RolesPermissions />,
    'users': <UsersManagement />,
    'services': <Services />,
    'portfolio': <Portfolio />,
  }

  if (!isAuthenticated) {
    return (
      <Login 
        onLogin={() => setIsAuthenticated(true)} 
        darkMode={darkMode} 
        onToggleDark={() => setDarkMode((p) => !p)} 
      />
    )
  }

  return (
    <UserProvider>
      <div className={`min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)] font-sans flex ${darkMode ? 'dark' : ''}`}>
        <Sidebar
          activePage={activePage}
          onNavigate={setActivePage}
          open={sidebarOpen}
          onToggle={() => setSidebarOpen((p) => !p)}
          darkMode={darkMode}
          unreadNotifications={unreadNotifications}
          isAdmin={isAdmin}
        />
        <div
          className={`flex-1 flex flex-col min-w-0 transition-[margin] duration-300 ease-out ${sidebarOpen ? 'md:ml-[260px] ml-0' : 'md:ml-[72px] ml-0'}`}
        >
          <TopNav
            activePage={activePage}
            darkMode={darkMode}
            onToggleDark={() => setDarkMode((p) => !p)}
            onMenuToggle={() => setSidebarOpen((p) => !p)}
            onNavigate={setActivePage}
          />
          <main className="flex-1 p-6 overflow-y-auto min-h-0">
            <div className="page-enter" key={activePage}>
              {pageModuleMap[activePage] && !hasModulePermission(rbacPermissions, userRole, pageModuleMap[activePage]!, 'view') ? (
                <div className="rounded-2xl border border-rose-500/30 bg-rose-950/20 p-10 text-center max-w-xl mx-auto mt-12">
                  <h2 className="text-lg font-bold text-rose-300">Access Restricted by Role Policy</h2>
                  <p className="text-xs text-slate-300 mt-2">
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

