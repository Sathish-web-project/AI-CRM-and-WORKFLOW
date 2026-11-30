import { useState } from 'react'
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
import WorkflowAutomation from './pages/WorkflowAutomation'
import Login from './pages/Login'

import { UserProvider } from './UserContext'

export type Page =
  | 'dashboard'
  | 'leads'
  | 'contacts'
  | 'companies'
  | 'pipeline'
  | 'meetings'
  | 'tasks'
  | 'projects'
  | 'workflow'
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

  const pageComponents: Record<Page, React.ReactElement> = {
    dashboard: <Dashboard onNavigate={setActivePage} />,
    leads: <Leads onNavigate={setActivePage} />,
    contacts: <Contacts />,
    companies: <Contacts type="companies" />,
    pipeline: <Pipeline />,
    meetings: <Leads type="meetings" onNavigate={setActivePage} />,
    tasks: <Leads type="tasks" onNavigate={setActivePage} />,
    projects: <ProjectManagement />,
    workflow: <WorkflowAutomation />,
    ai: <AIAssistant />,
    notifications: <Leads type="notifications" onNavigate={setActivePage} />,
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
    'clients': <Dashboard onNavigate={setActivePage} />,
    'projects-all': <ProjectManagement />,
    'projects-active': <ProjectManagement />,
    'projects-completed': <ProjectManagement />,
    'expenses': <Dashboard onNavigate={setActivePage} />,
    'invoice': <Dashboard onNavigate={setActivePage} />,
    'payment': <Dashboard onNavigate={setActivePage} />,
    'team-management': <Dashboard onNavigate={setActivePage} />,
    'designation': <Dashboard onNavigate={setActivePage} />,
    'roles-permissions': <Dashboard onNavigate={setActivePage} />,
    'users': <Dashboard onNavigate={setActivePage} />,
    'services': <Dashboard onNavigate={setActivePage} />,
    'portfolio': <Dashboard onNavigate={setActivePage} />,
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
              {pageComponents[activePage]}
            </div>
          </main>
        </div>
      </div>
    </UserProvider>
  )
}

