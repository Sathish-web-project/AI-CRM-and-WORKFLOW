import { useState, useEffect } from 'react'
import api from '../utils/api'

const phases = ['DESIGN', 'DEVELOPMENT', 'TESTING', 'DEPLOYMENT', 'MAINTENANCE']

export default function ProjectManagement() {
  const [projectsData, setProjectsData] = useState<any[]>([])
  const [selectedProject, setSelectedProject] = useState<any>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newProject, setNewProject] = useState({ name: '', client: '', budget: '', phase: 'DESIGN', risk: 'Low' })

  useEffect(() => {
    fetchProjects()
  }, [])

  const fetchProjects = async () => {
    try {
      const res = await api.get('/work/projects')
      setProjectsData(res.data.data.map((p: any) => ({
        ...p,
        name: p.name || 'Project',
        client: p.client || 'Unknown Client',
        progress: typeof p.progress === 'number' ? p.progress : 0,
        status: p.status || 'On Track',
        phase: p.phase || 'DESIGN',
        budget: p.budget ? `₹${p.budget}` : '₹0',
        due: new Date(p.dueDate?._seconds ? p.dueDate._seconds * 1000 : (p.dueDate || p.createdAt || Date.now())).toLocaleDateString(),
        members: ['JD', 'AS', 'TC'],
        risk: p.risk || 'Low',
        tasks: [
          { title: 'UI Design Mockups', status: 'completed' },
          { title: 'API Integration', status: 'in-progress' },
          { title: 'Database Setup', status: 'completed' },
          { title: 'User Testing', status: 'pending' }
        ],
        issues: [
          { title: 'Payment gateway timeout', severity: 'High' },
          { title: 'CSS misaligned on mobile', severity: 'Low' }
        ]
      })))
    } catch (err) { console.error(err) }
  }

  const handleCreateProject = async () => {
    if (!newProject.name.trim()) return;
    try {
      await api.post('/work/projects', {
        name: newProject.name.trim(),
        client: newProject.client.trim() || 'Internal',
        budget: Number(newProject.budget) || 0,
        phase: newProject.phase,
        risk: newProject.risk,
        progress: 0,
        status: 'On Track'
      });
      setShowCreateModal(false);
      setNewProject({ name: '', client: '', budget: '', phase: 'DESIGN', risk: 'Low' });
      fetchProjects();
    } catch (err) {
      console.error('Failed to create project', err);
      alert('Failed to create project');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2 style={{ fontSize: 18, margin: 0, fontWeight: 600 }}>Active Projects</h2>
        <button onClick={() => setShowCreateModal(true)} style={{ padding: '6px 12px', background: '#4F46E5', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}>+ Add Project</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
        {projectsData.map((proj, i) => {
          const colors = ['#4F46E5', '#7C3AED', '#06B6D4', '#22C55E']
          const color = colors[i % colors.length]
          return (
            <div
              key={i}
              onClick={() => setSelectedProject(proj)}
              className="card-hover"
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                borderRadius: 16,
                padding: 20,
                cursor: 'pointer',
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                <div style={{ fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 6, background: color + '18', color }}>
                  {proj.phase}
                </div>
                <div style={{ fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 6, background: proj.risk === 'High' ? '#FEF2F2' : 'var(--hover-bg)', color: proj.risk === 'High' ? '#DC2626' : '#16A34A' }}>
                  {proj.risk} Risk
                </div>
              </div>
              <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>{proj.name}</div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>Client: {proj.client}</div>
              
              <div style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Overall Progress</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color, fontFamily: 'Manrope, sans-serif' }}>{proj.progress}%</span>
                </div>
                <div style={{ height: 6, background: 'var(--hover-bg)', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${proj.progress}%`, background: color, borderRadius: 3 }} />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {selectedProject && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, backdropFilter: 'blur(4px)' }}>
          <div style={{ background: 'var(--bg-card)', borderRadius: 16, width: '90%', maxWidth: 900, maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-main)', position: 'sticky', top: 0, zIndex: 10 }}>
              <h2 style={{ margin: 0, fontSize: 18, color: 'var(--text-primary)' }}>Project Dashboard: {selectedProject.name}</h2>
              <button onClick={() => setSelectedProject(null)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 20, color: 'var(--text-secondary)' }}>&times;</button>
            </div>
            
            <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 24 }}>
              
              {/* Lifecycle Tracker */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', padding: '0 20px' }}>
                <div style={{ position: 'absolute', top: 20, left: 40, right: 40, height: 2, background: 'var(--border-color)', zIndex: 1 }} />
                {phases.map((p, index) => {
                  const isActive = selectedProject.phase === p
                  const isPast = phases.indexOf(selectedProject.phase) > index
                  return (
                    <div key={p} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, zIndex: 2 }}>
                      <div style={{ width: 40, height: 40, borderRadius: '50%', background: isActive ? '#4F46E5' : isPast ? '#22C55E' : 'var(--bg-card)', border: `2px solid ${isActive || isPast ? 'transparent' : 'var(--border-color)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 16 }}>
                        {isPast ? '✓' : index + 1}
                      </div>
                      <div style={{ fontSize: 12, fontWeight: isActive ? 700 : 500, color: isActive ? '#4F46E5' : 'var(--text-secondary)' }}>{p}</div>
                    </div>
                  )
                })}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  {/* Tasks */}
                  <div style={{ border: '1px solid var(--border-color)', borderRadius: 12, padding: 20 }}>
                    <h3 style={{ margin: '0 0 16px 0', fontSize: 16 }}>Tasks & Employee Status</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {selectedProject.tasks.map((t: any, i: number) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 12, background: 'var(--bg-main)', borderRadius: 8 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <input type="checkbox" checked={t.status === 'completed'} readOnly style={{ width: 16, height: 16 }} />
                            <span style={{ fontSize: 14, color: t.status === 'completed' ? 'var(--text-tertiary)' : 'var(--text-primary)', textDecoration: t.status === 'completed' ? 'line-through' : 'none' }}>{t.title}</span>
                          </div>
                          <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 4, background: t.status === 'in-progress' ? '#FEF9C3' : 'var(--hover-bg)', color: t.status === 'in-progress' ? '#CA8A04' : 'var(--text-secondary)' }}>
                            {t.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  {/* Final Review */}
                  <div style={{ border: '1px solid var(--border-color)', borderRadius: 12, padding: 20, background: '#F0FDF4' }}>
                    <h3 style={{ margin: '0 0 12px 0', fontSize: 16, color: '#166534' }}>Client Review & Acceptance</h3>
                    <p style={{ fontSize: 14, color: '#14532D', marginBottom: 16 }}>Project is 100% complete and awaiting final client sign-off.</p>
                    <div style={{ display: 'flex', gap: 12 }}>
                      <button style={{ padding: '8px 16px', background: '#22C55E', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}>Accept & Close</button>
                      <button style={{ padding: '8px 16px', background: '#fff', color: '#DC2626', border: '1px solid #FECACA', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}>Request Changes</button>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  {/* Bugs/Issues */}
                  <div style={{ border: '1px solid var(--border-color)', borderRadius: 12, padding: 20 }}>
                    <h3 style={{ margin: '0 0 16px 0', fontSize: 16, color: '#DC2626' }}>Issues / Bugs</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {selectedProject.issues.map((issue: any, i: number) => (
                        <div key={i} style={{ padding: 12, borderLeft: `3px solid ${issue.severity === 'High' ? '#DC2626' : '#F59E0B'}`, background: 'var(--bg-main)', borderRadius: '0 8px 8px 0' }}>
                          <div style={{ fontSize: 13, fontWeight: 500 }}>{issue.title}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 4 }}>Severity: {issue.severity}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
              
            </div>
          </div>
        </div>
      )}

      {showCreateModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, backdropFilter: 'blur(4px)' }}>
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 16, width: 420, padding: 24, boxShadow: '0 20px 40px rgba(0,0,0,0.3)' }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: 18, color: 'var(--text-primary)' }}>Create New Project</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input placeholder="Project Name" value={newProject.name} onChange={(e) => setNewProject({ ...newProject, name: e.target.value })} style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-main)', color: 'var(--text-primary)', outline: 'none' }} />
              <input placeholder="Client Name" value={newProject.client} onChange={(e) => setNewProject({ ...newProject, client: e.target.value })} style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-main)', color: 'var(--text-primary)', outline: 'none' }} />
              <input placeholder="Budget (INR)" type="number" value={newProject.budget} onChange={(e) => setNewProject({ ...newProject, budget: e.target.value })} style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-main)', color: 'var(--text-primary)', outline: 'none' }} />
              <select value={newProject.phase} onChange={(e) => setNewProject({ ...newProject, phase: e.target.value })} style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-main)', color: 'var(--text-primary)', outline: 'none' }}>
                {phases.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
              <button onClick={() => setShowCreateModal(false)} style={{ padding: '8px 16px', background: 'transparent', border: '1px solid var(--border-color)', borderRadius: 8, color: 'var(--text-secondary)', cursor: 'pointer' }}>Cancel</button>
              <button onClick={handleCreateProject} style={{ padding: '8px 16px', background: '#4F46E5', border: 'none', color: '#fff', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}>Create</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
