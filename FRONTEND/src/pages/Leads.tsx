import { useState, useEffect } from 'react'
import { Page } from '../App'
import api from '../utils/api'
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal'

interface LeadsProps {
  type?: 'leads' | 'meetings' | 'tasks' | 'projects' | 'notifications'
  onNavigate?: (page: Page) => void
}

// initialLeads removed, fetching dynamically
// kanbanData is now dynamically computed inside the component
const statusColors: Record<string, { bg: string; color: string }> = {
  Requirements: { bg: '#F0F9FF', color: '#0284C7' },
  Scoring: { bg: '#F5F3FF', color: 'var(--color-secondary)' },
  Meetings: { bg: '#FFF7ED', color: '#EA580C' },
  Negotiation: { bg: 'var(--hover-bg)', color: '#0891B2' },
  Proposal: { bg: '#FEF9C3', color: '#CA8A04' },
  Won: { bg: 'var(--hover-bg)', color: '#16A34A' },
  Planning: { bg: '#ECFDF5', color: '#059669' },
  Execution: { bg: '#EFF6FF', color: '#2563EB' },
  Deployment: { bg: '#FDF2F8', color: '#DB2777' },
  Maintenance: { bg: '#F8FAFC', color: '#475569' },
  New: { bg: '#F0F9FF', color: '#0284C7' },
  Qualified: { bg: 'var(--hover-bg)', color: 'var(--color-primary)' },
  Lost: { bg: '#FEF2F2', color: '#DC2626' },
}

function ScoreBadge({ score }: { score: number }) {
  const color = score >= 85 ? '#22C55E' : score >= 60 ? '#F59E0B' : '#EF4444'
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: '50%',
          background: `conic-gradient(${color} ${score * 3.6}deg, var(--border-color) 0deg)`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
        }}
      >
        <div
          style={{
            width: 24,
            height: 24,
            borderRadius: '50%',
            background: 'var(--bg-card)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 9,
            fontWeight: 700,
            color,
            fontFamily: 'Manrope, sans-serif',
          }}
        >
          {score}
        </div>
      </div>
    </div>
  )
}

const PROJECT_TYPE_LABELS: Record<string, string> = {
  static: 'Static Websites',
  dynamic: 'Dynamic Websites',
  ecommerce: 'E-Commerce Websites',
  social: 'Social Media Websites',
  booking: 'Booking & Reservation Websites',
  educational: 'Educational / E-Learning Websites',
  financial: 'Financial Websites',
  healthcare: 'Healthcare Websites',
  government: 'Government / Public-Service Websites',
  saas: 'SaaS Websites',
  ai: 'AI-Powered Websites',
  realtime: 'Real-Time Web Applications',
  marketplace: 'Marketplace Websites',
  management: 'Management System Websites',
  content: 'Content-Based Websites',
};

function mapLeadFromApi(data: any) {
  const computedScore = (() => {
    if (data.score > 0) return data.score;
    let s = 50;
    const b = String(data.budget || data.value || "");
    const m = String(data.message || data.description || "");
    if (b.includes("50") || b.includes("1,00,000") || b.includes("50k")) s += 20;
    if (b.includes("5,00,000") || b.includes("above") || b.includes("Above") || b.includes("1lakh")) s += 35;
    if (m.length > 20) s += 10;
    if (m.length > 50) s += 15;
    return Math.min(99, s);
  })();

  const budgetVal =
    data.budget ||
    (typeof data.value === "string" && data.value.trim()
      ? data.value
      : data.expected_value
      ? `₹${Number(data.expected_value).toLocaleString('en-IN')}`
      : data.value
      ? `₹${data.value}`
      : '—');
  const budgetDict: Record<string, string> = {
    "under_10k": "Under ₹10,000",
    "10k_25k": "₹10,000 – ₹25,000",
    "25k_50k": "₹25,000 – ₹50,000",
    "50k_1lakh": "₹50,000 – ₹1,00,000",
    "1lakh_2.5lakh": "₹1,00,000 – ₹2,50,000",
    "2.5lakh_5lakh": "₹2,50,000 – ₹5,00,000",
    "above_5lakh": "Above ₹5,00,000",
    "discuss": "Let's discuss"
  };

  const rawType = String(data.projectType || data.type || '').trim();
  const normalizedProjectType = PROJECT_TYPE_LABELS[rawType.toLowerCase()] || rawType;

  return {
    id: data.id,
    name: data.name || `${data.firstName || data.first_name || ''} ${data.lastName || data.last_name || ''}`.trim() || 'Unknown',
    company: data.company || 'Unknown',
    email: data.email || '',
    phone: data.phone || data.mobile || '',
    status: data.status ? (data.status.charAt(0).toUpperCase() + data.status.slice(1).toLowerCase()) : 'New',
    score: computedScore,
    priority: data.priority || (computedScore >= 80 ? "High" : computedScore >= 60 ? "Medium" : "Low"),
    value: budgetDict[budgetVal] || budgetVal,
    source: data.source || 'Manual',
    assigned: data.assigned || 'Unassigned',
    date: new Date(data.createdAt || data.created_at || Date.now()).toLocaleDateString(),
    projectType: normalizedProjectType,
    message: data.message || data.description || '',
    documentAvailable: data.documentAvailable || false,
    documentUrl: data.documentUrl ? (data.documentUrl.startsWith('http') ? data.documentUrl : `http://localhost:5001${data.documentUrl}`) : '',
    documentName: data.documentName || '',
    aiAnalysis: data.aiAnalysis || null,
    tags: []
  };
}

export default function Leads({ type = 'leads', onNavigate }: LeadsProps) {
  const [view, setView] = useState<'table' | 'kanban'>('table')
  const [filter, setFilter] = useState('All')
  const [leadsData, setLeadsData] = useState<any[]>([])
  const [tasksData, setTasksData] = useState<any[]>([])
  const [meetingsData, setMeetingsData] = useState<any[]>([])
  const [projectsData, setProjectsData] = useState<any[]>([])

  useEffect(() => {
    if (type === 'leads') {
      fetchLeads();
      const onFocus = () => fetchLeads();
      const onVis = () => {
        if (document.visibilityState === 'visible') fetchLeads();
      };
      window.addEventListener('focus', onFocus);
      document.addEventListener('visibilitychange', onVis);
      const timer = window.setInterval(fetchLeads, 15000);
      return () => {
        window.removeEventListener('focus', onFocus);
        document.removeEventListener('visibilitychange', onVis);
        window.clearInterval(timer);
      };
    }
    if (type === 'tasks') fetchTasks();
    if (type === 'meetings') fetchMeetings();
    if (type === 'projects') fetchProjects();
  }, [type]);

  useEffect(() => {
    if (type === 'leads' && sessionStorage.getItem('bms_quick_action') === 'leads') {
      sessionStorage.removeItem('bms_quick_action');
      setEditingLeadId(null);
      setNewLead({ name: '', company: '', email: '', phone: '', value: '', status: 'New', projectType: '', message: '', document: null });
      setShowModal(true);
    }
  }, [type]);

  const fetchTasks = async () => {
    try {
      const res = await api.get('/work/tasks');
      setTasksData(res.data.data.map((t: any) => ({
        ...t,
        text: t.title || 'Untitled Task',
        company: t.company || 'Internal',
        due: new Date(t.dueDate?._seconds ? t.dueDate._seconds * 1000 : (t.dueDate || t.createdAt || Date.now())).toLocaleDateString(),
        priority: t.priority || 'Medium',
        done: t.status === 'completed',
        assigned: 'JD'
      })));
    } catch (err) { console.error(err); }
  };

  const fetchMeetings = async () => {
    try {
      const res = await api.get('/work/meetings');
      setMeetingsData(res.data.data.map((m: any) => ({
        ...m,
        title: m.title || 'Meeting',
        company: m.company || 'Unknown',
        date: new Date(m.date?._seconds ? m.date._seconds * 1000 : (m.date || m.createdAt || Date.now())).toLocaleDateString(),
        time: m.time || '10:00 AM',
        duration: m.duration || '30 min',
        attendees: ['JD'],
        type: m.type || 'Call',
        status: m.status || 'Upcoming'
      })));
    } catch (err) { console.error(err); }
  };

  const fetchProjects = async () => {
    try {
      const res = await api.get('/work/projects');
      setProjectsData(res.data.data.map((p: any) => ({
        ...p,
        name: p.name || 'Project',
        client: p.client || 'Unknown Client',
        progress: p.progress || 0,
        status: p.status || 'On Track',
        budget: p.budget ? `₹${p.budget}` : '₹0',
        due: new Date(p.dueDate?._seconds ? p.dueDate._seconds * 1000 : (p.dueDate || p.createdAt || Date.now())).toLocaleDateString(),
        members: ['JD'],
        risk: p.risk || 'Low'
      })));
    } catch (err) { console.error(err); }
  };

  const fetchLeads = async () => {
    try {
      const response = await api.get('/crm/leads');
      setLeadsData(response.data.data.map(mapLeadFromApi));
    } catch (err) {
      console.error('Failed to fetch leads from Backend', err);
    }
  };

  const confirmDelete = async (id: string) => {
    try {
      await api.delete(`/crm/leads/${id}`);
      fetchLeads();
      setDeleteConfirmId(null);
    } catch (err) {
      console.error("Failed to delete lead", err);
      alert("Failed to delete lead.");
    }
  };

  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [selectedLead, setSelectedLead] = useState<any>(null)
  const [newLead, setNewLead] = useState<{ name: string; company: string; email: string; phone: string; value: string; status: string; projectType: string; message: string; document: File | null }>({ name: '', company: '', email: '', phone: '', value: '', status: 'New', projectType: '', message: '', document: null })
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [activeMenu, setActiveMenu] = useState<string | null>(null)
  const [editingLeadId, setEditingLeadId] = useState<string | null>(null)
  const [viewDocument, setViewDocument] = useState<{ url: string; name: string } | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisStep, setAnalysisStep] = useState<string>('')
  const [analysisError, setAnalysisError] = useState<string | null>(null)
  const [notifications, setNotifications] = useState([
    { id: 1, title: 'New lead assigned to you', desc: 'Sarah Chen from TechCorp Inc. was assigned to your pipeline.', time: '2 min ago', dot: 'var(--color-primary)', read: false, page: 'leads' },
    { id: 2, title: 'Deal status updated', desc: 'Nexus Systems deal moved to Negotiation stage by Robert Kim.', time: '14 min ago', dot: '#F59E0B', read: false, page: 'pipeline' },
    { id: 3, title: 'Meeting reminder', desc: 'Product demo with Acme Corp starts in 30 minutes.', time: '30 min ago', dot: '#06B6D4', read: false, page: 'meetings' },
    { id: 4, title: 'AI Insight available', desc: '3 leads are showing high buying intent. Review recommendations.', time: '1 hr ago', dot: 'var(--color-secondary)', read: true, page: 'ai' },
    { id: 5, title: 'Invoice paid', desc: 'Quantum Dynamics paid ₹210,000. Deal marked as Won.', time: '3 hr ago', dot: '#22C55E', read: true, page: 'pipeline' },
    { id: 6, title: 'Task overdue', desc: '"Follow up with Nexus" was due yesterday.', time: '5 hr ago', dot: '#EF4444', read: true, page: 'tasks' },
  ])

  const kanbanData = {
    Requirements: leadsData.filter((l) => l.status === 'Requirements' || l.status === 'New'),
    Scoring: leadsData.filter((l) => l.status === 'Scoring'),
    Meetings: leadsData.filter((l) => l.status === 'Meetings'),
    Negotiation: leadsData.filter((l) => l.status === 'Negotiation'),
    Proposal: leadsData.filter((l) => l.status === 'Proposal'),
    Won: leadsData.filter((l) => l.status === 'Won'),
    Planning: leadsData.filter((l) => l.status === 'Planning'),
    Execution: leadsData.filter((l) => l.status === 'Execution'),
    Deployment: leadsData.filter((l) => l.status === 'Deployment'),
    Maintenance: leadsData.filter((l) => l.status === 'Maintenance'),
  }

  const handleAddLead = async () => {
    const errors: Record<string, string> = {};
    if (!newLead.name || /\d/.test(newLead.name)) errors.name = 'Required. No numbers allowed.';
    if (!newLead.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newLead.email)) errors.email = 'Valid email is required.';
    if (!newLead.phone || !/^\d{1,10}$/.test(newLead.phone)) errors.phone = 'Required. Max 10 digits.';
    if (!newLead.projectType) errors.projectType = 'Required.';
    if (!newLead.value) errors.value = 'Required.';
    if (!editingLeadId && !newLead.document) errors.document = 'Required (PDF/DOC/DOCX).';

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setFormErrors({});
    try {
      const formData = new FormData();
      const parts = newLead.name.trim().split(' ');
      formData.append('firstName', parts[0] || '');
      formData.append('lastName', parts.slice(1).join(' '));
      formData.append('email', newLead.email);
      formData.append('phone', newLead.phone);
      if (newLead.company) formData.append('company', newLead.company);
      formData.append('budget', String(newLead.value));
      const numericValue = Number(String(newLead.value).replace(/[^0-9.-]+/g, ''));
      if (!Number.isNaN(numericValue) && numericValue > 0) {
        formData.append('value', String(numericValue));
      }
      formData.append('status', newLead.status?.toUpperCase() || 'NEW');
      formData.append('source', 'Manual');
      formData.append('projectType', newLead.projectType);
      if (newLead.message) formData.append('message', newLead.message);
      if (newLead.document) {
        formData.append('document', newLead.document);
      }

      const config = { headers: { 'Content-Type': 'multipart/form-data' } };
      if (editingLeadId) {
        await api.put(`/crm/leads/${editingLeadId}`, formData, config);
      } else {
        await api.post('/crm/leads', formData, config);
      }
      fetchLeads();
      setShowModal(false);
      setEditingLeadId(null);
      setNewLead({ name: '', company: '', email: '', phone: '', value: '', status: 'New', projectType: '', message: '', document: null });
      setActiveMenu(null);
    } catch (err: any) {
      console.error('Failed to save lead', err);
      const msg = err.response?.data?.message || err.message || 'Failed to save lead';
      alert('Error: ' + msg);
    }
  }

  const handleUploadLeadDocument = async (leadId: string, file: File) => {
    try {
      const formData = new FormData();
      formData.append('document', file);
      setAnalysisError(null);
      const res = await api.post(`/crm/leads/${leadId}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const updated = mapLeadFromApi(res.data.data);
      setSelectedLead(updated);
      setLeadsData((prev) => prev.map((l) => (l.id === leadId ? updated : l)));
    } catch (err: any) {
      console.error('Failed to upload document', err);
      alert(err.response?.data?.message || 'Failed to upload document');
    }
  }

  const handleRunAnalysis = async () => {
    if (!selectedLead?.id) return;
    setIsAnalyzing(true);
    setAnalysisError(null);
    setAnalysisStep('Extracting requirements...');

    const steps = [
      'Understanding project scope...',
      'Identifying technologies...',
      'Estimating budget...',
      'Predicting timeline...',
      'Analyzing lead intent...'
    ];
    let stepIndex = 0;
    const interval = setInterval(() => {
      if (stepIndex < steps.length) {
        setAnalysisStep(steps[stepIndex]);
        stepIndex++;
      }
    }, 1200);

    try {
      const res = await api.post(`/crm/leads/${selectedLead.id}/analyze`);
      clearInterval(interval);
      const updated = mapLeadFromApi(res.data.data);
      setSelectedLead(updated);
      setLeadsData((prev) => prev.map(l => l.id === selectedLead.id ? updated : l));
    } catch (err: any) {
      clearInterval(interval);
      console.error(err);
      setAnalysisError(err.response?.data?.message || 'Unable to analyze this document. Please upload a readable project requirement document.');
    } finally {
      setIsAnalyzing(false);
      setAnalysisStep('');
    }
  }

  if (type === 'notifications') {
    return (
      <div style={{ maxWidth: 680 }}>
        <div
          style={{
            background: 'var(--bg-card)',
            borderRadius: 16,
            border: '1px solid var(--border-color)',
            overflow: 'hidden',
          }}
        >
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', fontWeight: 600, fontSize: 15, color: 'var(--text-primary)' }}>
            All Notifications
          </div>
          {notifications.length === 0 ? (
            <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 14 }}>
              No new notifications
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => {
                  if (onNavigate && n.page) {
                    onNavigate(n.page as Page);
                  }
                  setNotifications(prev => prev.filter(notif => notif.id !== n.id));
                }}
                style={{
                  padding: '16px 20px',
                  borderBottom: '1px solid var(--border-color)',
                  display: 'flex',
                  gap: 14,
                  background: n.read ? 'transparent' : 'var(--bg-main)',
                  cursor: 'pointer',
                  transition: 'background 0.1s',
                }}
              >
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: n.dot, marginTop: 5, flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: n.read ? 400 : 600, color: 'var(--text-primary)' }}>{n.title}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 3 }}>{n.desc}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 6 }}>{n.time}</div>
                </div>
                {!n.read && (
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--color-primary)', marginTop: 6, flexShrink: 0 }} />
                )}
              </div>
            ))
          )}
        </div>
      </div>
    )
  }

  if (type === 'meetings') {
    return (
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
          <h2 style={{ fontSize: 18, margin: 0, fontWeight: 600 }}>Meetings</h2>
          <button onClick={async () => {
            const title = prompt("Enter meeting title:");
            if (title) {
              await api.post('/work/meetings', { title, type: 'Call', status: 'Upcoming' });
              fetchMeetings();
            }
          }} style={{ padding: '6px 12px', background: 'var(--color-primary)', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}>+ Add Meeting</button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {meetingsData.map((m, i) => (
            <div
              key={i}
              className="card-hover"
              style={{
                background: 'var(--bg-card)',
                borderRadius: 14,
                border: '1px solid var(--border-color)',
                padding: 20,
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: 6,
                    background: m.status === 'Upcoming' ? 'var(--hover-bg)' : 'var(--hover-bg)',
                    color: m.status === 'Upcoming' ? 'var(--color-primary)' : '#16A34A',
                  }}
                >
                  {m.status}
                </div>
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: 6,
                    background: 'var(--bg-main)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {m.type}
                </div>
              </div>
              <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>{m.title}</div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>{m.company}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
                </svg>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{m.date} · {m.time} · {m.duration}</span>
              </div>
              <div style={{ display: 'flex', gap: -4 }}>
                {m.attendees.map((a: string, j: number) => (
                  <div
                    key={j}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      background: `linear-gradient(135deg, ${['var(--color-primary)', 'var(--color-secondary)', '#06B6D4', '#22C55E'][j % 4]}, ${['var(--color-secondary)', '#06B6D4', '#22C55E', 'var(--color-primary)'][j % 4]})`,
                      color: 'var(--bg-card)',
                      fontSize: 10,
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '2px solid white',
                      marginLeft: j > 0 ? -8 : 0,
                    }}
                  >
                    {a}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (type === 'tasks') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
          <h2 style={{ fontSize: 18, margin: 0, fontWeight: 600 }}>Tasks</h2>
          <button onClick={async () => {
            const title = prompt("Enter task title:");
            if (title) {
              await api.post('/work/tasks', { title, priority: 'Medium', status: 'pending' });
              fetchTasks();
            }
          }} style={{ padding: '6px 12px', background: 'var(--color-primary)', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}>+ Add Task</button>
        </div>
        {tasksData.map((task, i) => (
          <div
            key={i}
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              borderRadius: 12,
              padding: '14px 18px',
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            }}
          >
            <div
              style={{
                width: 20,
                height: 20,
                borderRadius: 6,
                border: task.done ? 'none' : '1.5px solid var(--text-tertiary)',
                background: task.done ? 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))' : 'transparent',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                cursor: 'pointer',
              }}
            >
              {task.done && (
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--bg-card)" strokeWidth="3">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 500, color: task.done ? 'var(--text-tertiary)' : 'var(--text-primary)', textDecoration: task.done ? 'line-through' : 'none' }}>
                {task.text}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 2 }}>{task.company}</div>
            </div>
            <div
              style={{
                fontSize: 11,
                fontWeight: 600,
                padding: '3px 8px',
                borderRadius: 6,
                background: task.priority === 'High' ? '#FEF2F2' : task.priority === 'Medium' ? 'var(--hover-bg)' : 'var(--hover-bg)',
                color: task.priority === 'High' ? '#DC2626' : task.priority === 'Medium' ? '#D97706' : '#16A34A',
                flexShrink: 0,
              }}
            >
              {task.priority}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', flexShrink: 0 }}>{task.due}</div>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))',
                color: 'var(--bg-card)',
                fontSize: 10,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {task.assigned}
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (type === 'projects') {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
        <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
          <h2 style={{ fontSize: 18, margin: 0, fontWeight: 600 }}>Projects</h2>
          <button onClick={async () => {
            const name = prompt("Enter project name:");
            if (name) {
              await api.post('/work/projects', { name, progress: 0, status: 'Planning', risk: 'Low' });
              fetchProjects();
            }
          }} style={{ padding: '6px 12px', background: 'var(--color-primary)', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}>+ Add Project</button>
        </div>
        {projectsData.map((proj, i) => {
          const colors = ['var(--color-primary)', 'var(--color-secondary)', '#06B6D4', '#22C55E']
          const color = colors[i % colors.length]
          return (
            <div
              key={i}
              className="card-hover"
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                borderRadius: 16,
                padding: 20,
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    background: color + '18',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2">
                    <path d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                  </svg>
                </div>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    padding: '3px 8px',
                    borderRadius: 6,
                    background: proj.risk === 'High' ? '#FEF2F2' : proj.risk === 'Medium' ? 'var(--hover-bg)' : 'var(--hover-bg)',
                    color: proj.risk === 'High' ? '#DC2626' : proj.risk === 'Medium' ? '#D97706' : '#16A34A',
                    height: 'fit-content',
                  }}
                >
                  {proj.risk} Risk
                </div>
              </div>
              <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>{proj.name}</div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>{proj.client}</div>
              <div style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Progress</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color, fontFamily: 'Manrope, sans-serif' }}>{proj.progress}%</span>
                </div>
                <div style={{ height: 6, background: 'var(--hover-bg)', borderRadius: 3, overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${proj.progress}%`,
                      background: `linear-gradient(90deg, ${color}, ${color}99)`,
                      borderRadius: 3,
                    }}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-secondary)', marginBottom: 14 }}>
                <span>Budget: <strong style={{ color: 'var(--text-primary)', fontFamily: 'Manrope, sans-serif' }}>{proj.budget}</strong></span>
                <span>Due: <strong style={{ color: 'var(--text-primary)' }}>{proj.due}</strong></span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex' }}>
                  {proj.members.map((m: string, j: number) => (
                    <div
                      key={j}
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: '50%',
                        background: `linear-gradient(135deg, ${colors[j % 4]}, ${colors[(j + 1) % 4]})`,
                        color: 'var(--bg-card)',
                        fontSize: 9,
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: '2px solid white',
                        marginLeft: j > 0 ? -6 : 0,
                      }}
                    >
                      {m}
                    </div>
                  ))}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    padding: '3px 8px',
                    borderRadius: 6,
                    background: proj.status === 'On Track' ? 'var(--hover-bg)' : proj.status === 'At Risk' ? '#FEF2F2' : 'var(--hover-bg)',
                    color: proj.status === 'On Track' ? '#16A34A' : proj.status === 'At Risk' ? '#DC2626' : 'var(--color-primary)',
                  }}
                >
                  {proj.status}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  const [section, setSection] = useState<'New Leads' | 'Follow-Ups'>('New Leads')
  const [searchQuery, setSearchQuery] = useState('')

  const filtered = (filter === 'All' ? leadsData : leadsData.filter((l) => l.status === filter)).filter(l => 
    section === 'New Leads' ? l.status !== 'Follow Up' : l.status === 'Follow Up'
  ).filter(l => {
    const q = searchQuery.toLowerCase();
    return (
      (l.name || '').toLowerCase().includes(q) || 
      (l.email || '').toLowerCase().includes(q) ||
      (l.projectType || '').toLowerCase().includes(q)
    );
  })

  const themeColor = 'var(--color-primary)'

  return (
    <div className="w-full px-2 md:px-4 pt-2 pb-6 mx-auto flex flex-col gap-4 box-border">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full">
        <div className="flex flex-col">
          <h1 className="m-0 text-2xl font-bold text-[var(--text-primary)] leading-tight">
            {section}
          </h1>
          <p className="m-0 mt-1 text-xs text-[var(--text-secondary)]">
            {filtered.length} {section === "New Leads" ? "new incoming leads" : "Follow Ups in progress"}
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center bg-[var(--bg-card)] rounded-xl border border-[var(--border-color)] overflow-hidden h-[42px]">
            <button 
              onClick={() => setSection("New Leads")}
              className={`px-4 border-none font-semibold text-xs cursor-pointer flex items-center justify-center h-full transition-colors ${section === "New Leads" ? "bg-[var(--color-primary-soft)] text-[var(--color-primary)]" : "bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"}`}
            >
              New Leads
            </button>
            <button 
              onClick={() => setSection("Follow-Ups")}
              className={`px-4 border-none border-l border-[var(--border-color)] font-semibold text-xs cursor-pointer flex items-center justify-center h-full transition-colors ${section === "Follow-Ups" ? "bg-[var(--color-primary-soft)] text-[var(--color-primary)]" : "bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"}`}
            >
              Follow-Ups
            </button>
          </div>
          
          {section === 'New Leads' && (
            <button 
              onClick={() => {
                setEditingLeadId(null);
                setNewLead({ name: "", company: "", email: "", phone: "", value: "", status: "New", projectType: "", message: "", document: null });
                setShowModal(true);
              }}
              className="bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] border-none rounded-xl px-4 h-[42px] text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-all shadow-sm"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M12 5v14M5 12h14"/></svg>
              Add New Lead
            </button>
          )}
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col md:flex-row gap-3 items-center w-full">
        <div className="relative flex-1 w-full">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-tertiary)" strokeWidth="2" className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
          </svg>
          <input 
            type="text" 
            placeholder="Search by name, email or project type..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-[44px] pl-10 pr-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)] transition-colors"
          />
        </div>
        <button onClick={fetchLeads} className="h-[44px] w-full md:w-[130px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)] transition-all active:scale-95">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 2v6h-6M3 12a9 9 0 0 1 15-6.7L21 8M3 22v-6h6M21 12a9 9 0 0 1-15 6.7L3 16"/></svg>
          Refresh
        </button>
      </div>

      {/* Data Area (Medium Container Box) */}
      <div className="w-full bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] flex flex-col shadow-sm overflow-hidden">
        <div className="w-full overflow-x-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
          <table className="w-full text-left border-collapse" style={{ borderSpacing: 0 }}>
            <thead>
              <tr className="bg-[var(--color-primary)] text-[var(--text-on-primary)] text-[11px] font-bold tracking-[0.03em] uppercase border-b border-[var(--border-color)]">
                <th className="h-[48px] px-3 py-0 align-middle text-left whitespace-nowrap">NAME</th>
                <th className="h-[48px] px-3 py-0 align-middle text-left whitespace-nowrap">EMAIL</th>
                <th className="h-[48px] px-3 py-0 align-middle text-left whitespace-nowrap">MOBILE</th>
                <th className="h-[48px] px-3 py-0 align-middle text-left whitespace-nowrap">PROJECT TYPE</th>
                <th className="h-[48px] px-3 py-0 align-middle text-center whitespace-nowrap">BUDGET</th>
                <th className="h-[48px] px-3 py-0 align-middle text-left whitespace-nowrap">DOC</th>
                <th className="h-[48px] px-3 py-0 align-middle text-left whitespace-nowrap">DESCRIPTION</th>
                <th className="h-[48px] px-3 py-0 align-middle text-center whitespace-nowrap">SCORE</th>
                <th className="h-[48px] px-3 py-0 align-middle text-center whitespace-nowrap">PRIORITY</th>
                <th className="h-[48px] px-3 py-0 align-middle text-left whitespace-nowrap">DATE</th>
                <th className="h-[48px] px-3 py-0 align-middle text-center whitespace-nowrap">DETAILS</th>
                <th className="h-[48px] px-3 py-0 align-middle text-center whitespace-nowrap">ACTIONS</th>
              </tr>
            </thead>
            {filtered.length > 0 && (
              <tbody>
                {filtered.map((lead) => {
                  const priorityColors: Record<string, string> = { High: '#EF4444', Medium: '#F59E0B', Low: '#10B981' };
                  const priorityBg: Record<string, string> = { High: 'rgba(239, 68, 68, 0.1)', Medium: 'rgba(245, 158, 11, 0.1)', Low: 'rgba(16, 185, 129, 0.1)' };
                  return (
                    <tr 
                      key={lead.id}
                      onClick={() => { setAnalysisError(null); setSelectedLead(lead); }}
                      className="border-b border-[var(--border-color)] hover:bg-[var(--hover-bg)] cursor-pointer transition-colors duration-200"
                    >
                      <td className="px-3 py-3 align-middle text-xs text-[var(--text-primary)] font-semibold whitespace-nowrap max-w-[140px] truncate" title={lead.name}>
                        {lead.name}
                      </td>
                      <td className="px-3 py-3 align-middle text-xs text-[var(--text-secondary)] whitespace-nowrap max-w-[160px] truncate" title={lead.email}>
                        {lead.email}
                      </td>
                      <td className="px-3 py-3 align-middle text-xs text-[var(--text-secondary)] whitespace-nowrap">
                        {lead.phone || "-"}
                      </td>
                      <td className="px-3 py-3 align-middle text-xs text-[var(--text-primary)] max-w-[130px] truncate">
                        {lead.projectType || lead.tags?.[0] || "Unknown"}
                      </td>
                      <td className="px-3 py-3 align-middle text-xs text-center text-[var(--text-primary)] font-semibold whitespace-nowrap">
                        {lead.value}
                      </td>
                      <td className="px-3 py-3 align-middle">
                        {lead.documentAvailable ? (
                          <div 
                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setViewDocument({ url: lead.documentUrl, name: lead.documentName }); }} 
                            className="inline-flex items-center max-w-[120px] bg-[var(--color-primary-soft)] text-[var(--color-primary)] px-2 py-1 rounded-md cursor-pointer hover:bg-[var(--color-primary-soft)] transition-colors"
                            title={lead.documentName}
                          >
                            <span className="mr-1.5 shrink-0">📄</span>
                            <span className="text-[11px] font-semibold whitespace-nowrap overflow-hidden text-ellipsis block">
                              {lead.documentName || 'Doc'}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-[var(--text-tertiary)]">-</span>
                        )}
                      </td>
                      <td className="px-3 py-3 align-middle text-xs text-[var(--text-secondary)] max-w-[160px]" title={lead.message}>
                        <div className="line-clamp-2">
                          {lead.message || "-"}
                        </div>
                      </td>
                      <td className="px-3 py-3 align-middle text-center text-xs font-bold" style={{ color: (lead.score && lead.score > 75) ? 'var(--color-primary)' : 'var(--text-secondary)' }}>
                        {lead.score || 0}
                      </td>
                      <td className="px-3 py-3 align-middle text-center">
                        <span 
                          className="inline-flex items-center justify-center min-w-[60px] h-[24px] px-2 rounded-md text-[11px] font-semibold"
                          style={{ color: priorityColors[lead.priority || 'Medium'], background: priorityBg[lead.priority || 'Medium'] }}
                        >
                          {lead.priority || 'Medium'}
                        </span>
                      </td>
                      <td className="px-3 py-3 align-middle text-xs text-[var(--text-secondary)] whitespace-nowrap">
                        {lead.date}
                      </td>
                      <td className="px-3 py-3 align-middle text-center">
                        <button 
                          onClick={(e) => { e.stopPropagation(); setAnalysisError(null); setSelectedLead(lead); }} 
                          className="border-none bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold text-[11px] px-2.5 py-1 rounded-md cursor-pointer hover:bg-[var(--color-primary-soft)] transition-all"
                        >
                          Details
                        </button>
                      </td>
                      <td className="px-3 py-3 align-middle">
                        <div className="flex items-center justify-center gap-1.5">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingLeadId(lead.id);
                              setNewLead({ 
                                name: lead.name, company: lead.company, email: lead.email, phone: lead.phone, 
                                value: typeof lead.value === 'string' ? lead.value.replace('₹', '') : lead.value, 
                                status: lead.status, projectType: lead.projectType, message: lead.message, document: null 
                              });
                              setShowModal(true);
                            }} 
                            className="border-none bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold text-[11px] px-2 py-1 rounded cursor-pointer hover:bg-[var(--color-primary-soft)] transition-all"
                          >
                            Edit
                          </button>
                          <button 
                            onClick={(e) => { e.stopPropagation(); setDeleteConfirmId(lead.id); }} 
                            className="border-none bg-[#EF4444]/10 text-[#EF4444] font-semibold text-[11px] px-2 py-1 rounded cursor-pointer hover:bg-[#EF4444]/20 transition-all"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            )}
          </table>
        </div>

        {filtered.length === 0 && (
          <div className="w-full py-12 px-6 flex flex-col items-center justify-center text-center">
            <div className="w-12 h-12 rounded-xl bg-[var(--color-primary-soft)] flex items-center justify-center mb-3">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 8v13H3V8M1 3h22v5H1zM10 12h4"/>
              </svg>
            </div>
            <h3 className="m-0 text-base font-bold text-[var(--text-primary)]">
              {section === 'New Leads' ? 'No Leads Found' : 'No Follow Ups Found'}
            </h3>
            <p className="m-0 mt-1.5 text-xs text-[var(--text-secondary)] max-w-[300px] leading-relaxed">
              {section === 'New Leads' ? 'There are currently no leads matching your criteria.' : 'There are currently no Follow Ups matching your criteria.'}
            </p>
          </div>
        )}
      </div>

      <style>{`
        .hover-row:hover { background: var(--hover-bg) !important; }
        .hover-lift { transition: transform 0.2s; }
        .hover-lift:hover { transform: translateY(-2px); }
        .hover-lift:active { transform: translateY(0); }
        .hover-lift-slight { transition: transform 0.2s, box-shadow 0.2s; }
        .hover-lift-slight:hover { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
        .hover-bg-card:hover { background: var(--bg-main) !important; }
        @keyframes slide-up {
          from { opacity: 0; transform: translateY(12px) scale(0.98); }
          to { opacity: 1; transform: none; }
        }
        .animate-slide-up { animation: slide-up 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      `}</style>

      {showModal && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setShowModal(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6">
            <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)]">
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                {editingLeadId ? "Edit Lead" : "Add Leads"}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)]"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">NAME *</label>
                  <input placeholder="Enter your name" value={newLead.name} onChange={(e) => setNewLead({ ...newLead, name: e.target.value })} className={`w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border ${formErrors.name ? 'border-red-500' : 'border-[var(--border-color)]'} text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]`} />
                  {formErrors.name && <div className="text-red-400 text-[11px] mt-1">{formErrors.name}</div>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">EMAIL *</label>
                  <input placeholder="Enter your email" value={newLead.email} onChange={(e) => setNewLead({ ...newLead, email: e.target.value })} className={`w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border ${formErrors.email ? 'border-red-500' : 'border-[var(--border-color)]'} text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]`} />
                  {formErrors.email && <div className="text-red-400 text-[11px] mt-1">{formErrors.email}</div>}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">PHONE NUMBER *</label>
                <input placeholder="Enter your phone number" value={newLead.phone} onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })} className={`w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border ${formErrors.phone ? 'border-red-500' : 'border-[var(--border-color)]'} text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]`} />
                {formErrors.phone && <div className="text-red-400 text-[11px] mt-1">{formErrors.phone}</div>}
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">PROJECT TYPE *</label>
                <select value={newLead.projectType} onChange={(e) => setNewLead({ ...newLead, projectType: e.target.value })} className={`w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border ${formErrors.projectType ? 'border-red-500' : 'border-[var(--border-color)]'} text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]`}>
                  <option value="">Select a service...</option>
                  <option value="Static Websites">Static Websites</option>
                  <option value="Dynamic Websites">Dynamic Websites</option>
                  <option value="E-Commerce Websites">E-Commerce Websites</option>
                  <option value="Social Media Websites">Social Media Websites</option>
                  <option value="Booking & Reservation Websites">Booking & Reservation Websites</option>
                  <option value="Educational / E-Learning Websites">Educational / E-Learning Websites</option>
                  <option value="Financial Websites">Financial Websites</option>
                  <option value="Healthcare Websites">Healthcare Websites</option>
                  <option value="Government / Public-Service Websites">Government / Public-Service Websites</option>
                  <option value="SaaS Websites">SaaS Websites</option>
                  <option value="AI-Powered Websites">AI-Powered Websites</option>
                  <option value="Real-Time Web Applications">Real-Time Web Applications</option>
                  <option value="Marketplace Websites">Marketplace Websites</option>
                  <option value="Management System Websites">Management System Websites</option>
                  <option value="Content-Based Websites">Content-Based Websites</option>
                </select>
                {formErrors.projectType && <div className="text-red-400 text-[11px] mt-1">{formErrors.projectType}</div>}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">BUDGET (INR) *</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] text-sm">₹</span>
                    <select value={newLead.value} onChange={(e) => setNewLead({ ...newLead, value: e.target.value })} className={`w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border ${formErrors.value ? 'border-red-500' : 'border-[var(--border-color)]'} text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]`}>
                      <option value="">Select your budget...</option>
                      <option value="Under ₹10,000">Under ₹10,000</option>
                      <option value="₹10,000 – ₹25,000">₹10,000 – ₹25,000</option>
                      <option value="₹25,000 – ₹50,000">₹25,000 – ₹50,000</option>
                      <option value="₹50,000 – ₹1,00,000">₹50,000 – ₹1,00,000</option>
                      <option value="₹1,00,000 – ₹2,50,000">₹1,00,000 – ₹2,50,000</option>
                      <option value="₹2,50,000 – ₹5,00,000">₹2,50,000 – ₹5,00,000</option>
                      <option value="Above ₹5,00,000">Above ₹5,00,000</option>
                      <option value="Let's discuss">Let's discuss</option>
                    </select>
                  </div>
                  {formErrors.value && <div className="text-red-400 text-[11px] mt-1">{formErrors.value}</div>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">REQUIREMENT DOCUMENT</label>
                  <div className="relative">
                    <div className={`w-full px-3.5 py-2.5 rounded-xl border border-dashed ${formErrors.document ? 'border-red-500' : 'border-[var(--border-color)]'} bg-[var(--bg-elevated)] text-[var(--text-secondary)] text-sm flex items-center justify-between gap-2`}>
                      <div className="flex items-center gap-2 relative flex-1 overflow-hidden">
                        <input key={newLead.document ? (newLead.document as File).name : 'empty'} type="file" accept=".pdf,.doc,.docx" onChange={(e) => setNewLead({ ...newLead, document: e.target.files?.[0] || null })} style={{ position: 'absolute', opacity: 0, width: '100%', height: '100%', cursor: 'pointer', left: 0, top: 0, zIndex: 1 }} />
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0"><path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"/></svg>
                        <span className="pointer-events-none whitespace-nowrap text-ellipsis overflow-hidden">{newLead.document ? (newLead.document as File).name : 'Upload PDF / DOC / DOCX'}</span>
                      </div>
                      {newLead.document && (
                        <button type="button" onClick={(e) => { e.preventDefault(); setNewLead({ ...newLead, document: null }); }} className="bg-transparent border-none cursor-pointer text-red-400 p-1 flex z-[2] shrink-0">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                        </button>
                      )}
                    </div>
                  </div>
                  {formErrors.document && <div className="text-red-400 text-[11px] mt-1">{formErrors.document}</div>}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">MESSAGE</label>
                <textarea rows={4} placeholder="Tell me about your project, timeline, and budget..." value={newLead.message} onChange={(e) => setNewLead({ ...newLead, message: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)] resize-y" />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-[var(--border-color)]">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--hover-bg)] text-sm font-medium text-[var(--text-secondary)] cursor-pointer border-none">Cancel</button>
                <button type="button" onClick={handleAddLead} className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary)] text-sm font-semibold text-[var(--text-on-primary)] cursor-pointer border-none">{editingLeadId ? "Update Lead" : "Save Lead"}</button>
              </div>
            </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {selectedLead && (
        <div {...backdropCloseProps(() => setSelectedLead(null))} style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(8px)" }}>
          <div className="animate-slide-up" style={{ 
            background: "var(--bg-card)", 
            borderRadius: 20, 
            width: "100%", 
            maxWidth: 1000, 
            maxHeight: "calc(100vh - 48px)", 
            overflowY: "auto", 
            display: "flex", 
            flexDirection: "column", 
            boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
            border: "1px solid var(--border-color)",
            margin: "24px",
          }}>
            {/* Header */}
            <div style={{ padding: "24px 28px", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--bg-main)", position: "sticky", top: 0, zIndex: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{ width: 48, height: 48, borderRadius: "50%", background: "linear-gradient(135deg, var(--color-primary), var(--color-secondary))", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: 18 }}>
                  {selectedLead.name ? selectedLead.name.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase() : 'L'}
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 4 }}>
                    <h2 style={{ margin: 0, fontSize: 22, color: "var(--text-primary)", fontWeight: 700 }}>{selectedLead.name}</h2>
                    <span style={{ height: 28, padding: "0 10px", borderRadius: 999, background: "var(--color-primary-soft)", color: "var(--color-primary)", fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center" }}>
                      <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--color-primary)", marginRight: 6 }}></span>
                      {selectedLead.status || 'New'}
                    </span>
                  </div>
                  <div style={{ fontSize: 14, color: "var(--text-tertiary)" }}>
                    {selectedLead.priority || 'Medium'} Priority • Incoming Lead
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <button onClick={(e) => {
                  e.stopPropagation();
                  setEditingLeadId(selectedLead.id);
                  setNewLead({ 
                    name: selectedLead.name, company: selectedLead.company, email: selectedLead.email, phone: selectedLead.phone, 
                    value: typeof selectedLead.value === 'string' ? selectedLead.value.replace('₹', '') : selectedLead.value, 
                    status: selectedLead.status, projectType: selectedLead.projectType, message: selectedLead.message, document: null 
                  });
                  setSelectedLead(null);
                  setShowModal(true);
                }} style={{ background: "var(--color-primary-soft)", border: "1px solid var(--color-primary)", color: "var(--color-primary)", height: 36, padding: "0 16px", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }} className="hover-lift">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                  Edit
                </button>
                <button onClick={() => setSelectedLead(null)} style={{ background: "transparent", border: "none", cursor: "pointer", width: 36, height: 36, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-secondary)", transition: "all 0.2s" }} className="hover-bg-card">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
              </div>
            </div>

            {/* Body */}
            <div style={{ padding: "28px", display: "flex", flexDirection: "column", gap: 32 }}>
              
              {/* Summary 4-card grid */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
                {[
                  { label: 'NAME', value: selectedLead.name },
                  { label: 'EMAIL', value: selectedLead.email },
                  { label: 'MOBILE', value: selectedLead.phone || '-' },
                  { label: 'DEAL VALUE', value: selectedLead.value ? (selectedLead.value.toString().startsWith('₹') ? selectedLead.value : `₹${selectedLead.value}`) : '-' }
                ].map((item, i) => (
                  <div key={i} style={{ padding: 16, background: "var(--bg-main)", borderRadius: 14, border: "1px solid var(--border-color)", minHeight: 78, display: "flex", flexDirection: "column", justifyContent: "center", transition: "transform 0.2s, box-shadow 0.2s" }} className="hover-lift-slight">
                    <div style={{ fontSize: 11, color: "var(--text-tertiary)", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.5px" }}>{item.label}</div>
                    <div style={{ fontSize: 16, fontWeight: 600, color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.value}</div>
                  </div>
                ))}
              </div>

              {/* Contact Information */}
              <div>
                <h3 style={{ fontSize: 13, color: "var(--text-tertiary)", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 16, margin: 0 }}>Contact Information</h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "16px", background: "var(--bg-main)", borderRadius: 12, border: "1px solid var(--border-color)" }}>
                    <div style={{ color: "var(--text-secondary)" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg></div>
                    <div>
                      <div style={{ fontSize: 12, color: "var(--text-tertiary)" }}>Email Address</div>
                      <div style={{ fontSize: 15, color: "var(--text-primary)", fontWeight: 500 }}>{selectedLead.email}</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "16px", background: "var(--bg-main)", borderRadius: 12, border: "1px solid var(--border-color)" }}>
                    <div style={{ color: "var(--text-secondary)" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect><line x1="12" y1="18" x2="12.01" y2="18"></line></svg></div>
                    <div>
                      <div style={{ fontSize: 12, color: "var(--text-tertiary)" }}>Mobile Number</div>
                      <div style={{ fontSize: 15, color: "var(--text-primary)", fontWeight: 500 }}>{selectedLead.phone || '-'}</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "16px", background: "var(--bg-main)", borderRadius: 12, border: "1px solid var(--border-color)" }}>
                    <div style={{ color: "var(--text-secondary)" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg></div>
                    <div>
                      <div style={{ fontSize: 12, color: "var(--text-tertiary)" }}>Lead Date</div>
                      <div style={{ fontSize: 15, color: "var(--text-primary)", fontWeight: 500 }}>{selectedLead.date}</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "16px", background: "var(--bg-main)", borderRadius: 12, border: "1px solid var(--border-color)" }}>
                    <div style={{ color: "var(--text-secondary)" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg></div>
                    <div>
                      <div style={{ fontSize: 12, color: "var(--text-tertiary)" }}>Priority</div>
                      <div style={{ fontSize: 15, color: "var(--text-primary)", fontWeight: 500 }}>{selectedLead.priority || 'Medium'}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Project Information */}
              <div style={{ padding: "24px", border: "1px solid var(--border-color)", borderRadius: 16, background: "var(--bg-card)" }}>
                <h3 style={{ fontSize: 13, color: "var(--text-tertiary)", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 20, margin: "0 0 20px 0" }}>Project Information</h3>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
                  <div>
                    <div style={{ fontSize: 12, color: "var(--text-tertiary)", marginBottom: 6 }}>Project Type</div>
                    <div style={{ fontSize: 15, color: "var(--text-primary)", fontWeight: 500 }}>{selectedLead.projectType || selectedLead.tags?.[0] || 'Unknown'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 12, color: "var(--text-tertiary)", marginBottom: 6 }}>Budget</div>
                    <div style={{ fontSize: 15, color: "var(--text-primary)", fontWeight: 500 }}>{selectedLead.value ? (selectedLead.value.toString().startsWith('₹') ? selectedLead.value : `₹${selectedLead.value}`) : '-'}</div>
                  </div>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <div style={{ fontSize: 12, color: "var(--text-tertiary)", marginBottom: 6 }}>Description</div>
                    <div style={{ fontSize: 15, color: "var(--text-primary)", lineHeight: 1.5 }}>{selectedLead.message || '-'}</div>
                  </div>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 24 }}>
                {/* Requirement Document */}
                <div>
                  <h3 style={{ fontSize: 13, color: "var(--text-tertiary)", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 16, margin: "0 0 16px 0" }}>Requirement Document</h3>
                  {selectedLead.documentUrl ? (
                    <div style={{ border: "1px solid var(--border-color)", borderRadius: 14, background: "var(--bg-main)", padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{ width: 40, height: 40, borderRadius: 10, background: "#EF444415", color: "#EF4444", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                        </div>
                        <div style={{ overflow: "hidden" }}>
                          <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{selectedLead.documentName || 'Document.pdf'}</div>
                          <div style={{ fontSize: 12, color: "var(--text-tertiary)" }}>PDF • Uploaded document</div>
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 10 }}>
                        <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); setViewDocument({ url: selectedLead.documentUrl, name: selectedLead.documentName }); }} style={{ flex: 1, padding: "8px 0", background: "var(--bg-card)", border: "1px solid var(--border-color)", borderRadius: 8, color: "var(--text-primary)", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Preview</button>
                        <a href={selectedLead.documentUrl} download={selectedLead.documentName || 'Requirement Document'} style={{ flex: 1, padding: "8px 0", background: "var(--bg-card)", border: "1px solid var(--border-color)", borderRadius: 8, color: "var(--text-primary)", fontSize: 12, fontWeight: 600, cursor: "pointer", textDecoration: "none", textAlign: "center" }}>Download</a>
                        <label style={{ flex: 1, padding: "8px 0", background: "var(--bg-card)", border: "1px solid var(--border-color)", borderRadius: 8, color: "var(--text-primary)", fontSize: 12, fontWeight: 600, cursor: "pointer", textAlign: "center" }}>
                          Replace
                          <input type="file" accept=".pdf,.doc,.docx" style={{ display: "none" }} onChange={(e) => { const file = e.target.files?.[0]; if (file && selectedLead?.id) handleUploadLeadDocument(selectedLead.id, file); }} />
                        </label>
                      </div>
                    </div>
                  ) : (
                    <div style={{ height: 160, border: "2px dashed var(--border-color)", borderRadius: 14, textAlign: "center", background: "var(--bg-main)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", transition: "border-color 0.2s" }}>
                      <div style={{ fontSize: 24, marginBottom: 8 }}>📄</div>
                      <div style={{ fontSize: 14, fontWeight: 500, color: "var(--text-primary)", marginBottom: 4 }}>Upload Requirement Document</div>
                      <div style={{ fontSize: 12, color: "var(--text-tertiary)", marginBottom: 16 }}>PDF, DOC, DOCX up to 10MB</div>
                      <label style={{ padding: "8px 20px", background: "var(--color-primary)", color: "var(--text-on-primary)", border: "none", borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 600 }}>
                        Upload Document
                        <input type="file" accept=".pdf,.doc,.docx" style={{ display: "none" }} onChange={(e) => { const file = e.target.files?.[0]; if (file && selectedLead?.id) handleUploadLeadDocument(selectedLead.id, file); }} />
                      </label>
                    </div>
                  )}
                </div>

                {/* AI Document Analysis & Insights */}
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                    <h3 style={{ fontSize: 13, margin: 0, color: "var(--text-tertiary)", textTransform: "uppercase", letterSpacing: "0.5px", display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ color: "var(--color-highlight)" }}>✨</span> AI Document Analysis
                    </h3>
                    <button onClick={handleRunAnalysis} disabled={isAnalyzing || !selectedLead.documentUrl} style={{ padding: "6px 14px", background: "var(--color-primary-soft)", border: "none", borderRadius: 6, color: "var(--color-primary)", fontSize: 12, fontWeight: 600, cursor: (isAnalyzing || !selectedLead.documentUrl) ? "not-allowed" : "pointer", opacity: (isAnalyzing || !selectedLead.documentUrl) ? 0.5 : 1, display: "flex", alignItems: "center", gap: 6 }}>
                      {isAnalyzing ? "Analyzing..." : "Run Analysis"} <span style={{ fontSize: 10 }}>▶</span>
                    </button>
                  </div>
                  
                  {analysisError && (
                    <div style={{ padding: 16, background: "#EF444415", border: "1px solid #EF444450", borderRadius: 12, marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div style={{ color: "#EF4444", fontSize: 13, fontWeight: 500 }}>{analysisError}</div>
                      <button onClick={handleRunAnalysis} style={{ background: "transparent", border: "1px solid #EF4444", color: "#EF4444", borderRadius: 6, padding: "4px 10px", fontSize: 12, cursor: "pointer" }}>Retry</button>
                    </div>
                  )}

                  {isAnalyzing && (
                    <div style={{ padding: 32, border: "1px solid var(--border-color)", borderRadius: 14, background: "var(--bg-main)", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, minHeight: 250 }}>
                      <div className="animate-spin" style={{ width: 40, height: 40, border: "3px solid var(--border-color)", borderTopColor: "var(--color-primary)", borderRadius: "50%" }}></div>
                      <div>
                        <div style={{ fontSize: 15, fontWeight: 600, color: "var(--text-primary)", marginBottom: 8 }}>✨ Analyzing Project...</div>
                        <div style={{ fontSize: 13, color: "var(--text-tertiary)", transition: "opacity 0.3s" }}>{analysisStep}</div>
                      </div>
                    </div>
                  )}

                  {!isAnalyzing && (
                  <div className="animate-slide-up" style={{ border: "1px solid var(--border-color)", borderRadius: 14, overflow: "hidden", background: "var(--bg-main)" }}>
                    <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border-color)" }}>
                      <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)", display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ color: "var(--color-highlight)" }}>✨</span> Extracted Insights
                      </span>
                    </div>
                    <div style={{ padding: 20, display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px 24px" }}>
                      <div>
                        <div style={{ fontSize: 12, color: "var(--text-tertiary)", marginBottom: 6 }}>Project Type</div>
                        <div style={{ fontSize: 14, color: "var(--text-primary)", fontWeight: 500 }}>
                          {selectedLead.aiAnalysis?.projectType?.value || selectedLead.aiAnalysis?.projectType || "-"}
                        </div>
                        {selectedLead.aiAnalysis?.projectType?.confidence && (
                          <div style={{ fontSize: 11, color: "var(--text-tertiary)", marginTop: 4 }}>
                            {selectedLead.aiAnalysis.projectType.confidence}% confidence
                          </div>
                        )}
                      </div>
                      <div>
                        <div style={{ fontSize: 12, color: "var(--text-tertiary)", marginBottom: 6 }}>Estimated Budget</div>
                        <div style={{ fontSize: 14, color: "var(--text-primary)", fontWeight: 500 }}>
                          {selectedLead.aiAnalysis?.estimatedBudget?.value || "-"}
                        </div>
                        {selectedLead.aiAnalysis?.estimatedBudget?.source === 'ai-estimate' && (
                          <span style={{ display: "inline-block", padding: "2px 6px", background: "#3b82f620", color: "#3985B9", borderRadius: 4, fontSize: 10, fontWeight: 600, marginTop: 6 }}>AI Estimate</span>
                        )}
                        {selectedLead.aiAnalysis?.estimatedBudget?.source === 'client-mentioned' && (
                          <span style={{ display: "inline-block", padding: "2px 6px", background: "#22c55e20", color: "#25865D", borderRadius: 4, fontSize: 10, fontWeight: 600, marginTop: 6 }}>Client Mentioned</span>
                        )}
                      </div>
                      <div>
                        <div style={{ fontSize: 12, color: "var(--text-tertiary)", marginBottom: 6 }}>Technologies</div>
                        <div style={{ fontSize: 14, color: "var(--text-primary)", fontWeight: 500, lineHeight: 1.5 }}>
                          {(selectedLead.aiAnalysis?.technologies?.value || selectedLead.aiAnalysis?.technologies || []).length > 0 ? (
                            (selectedLead.aiAnalysis?.technologies?.value || selectedLead.aiAnalysis?.technologies || []).join(" · ")
                          ) : "-"}
                        </div>
                        {selectedLead.aiAnalysis?.technologies?.source === 'ai-recommended' && (
                          <span style={{ display: "inline-block", padding: "2px 6px", background: "#3b82f620", color: "#3985B9", borderRadius: 4, fontSize: 10, fontWeight: 600, marginTop: 6 }}>AI Recommended</span>
                        )}
                        {selectedLead.aiAnalysis?.technologies?.source === 'client-requested' && (
                          <span style={{ display: "inline-block", padding: "2px 6px", background: "#22c55e20", color: "#25865D", borderRadius: 4, fontSize: 10, fontWeight: 600, marginTop: 6 }}>Client Requested</span>
                        )}
                      </div>
                      <div>
                        <div style={{ fontSize: 12, color: "var(--text-tertiary)", marginBottom: 6 }}>Estimated Duration</div>
                        <div style={{ fontSize: 14, color: "var(--text-primary)", fontWeight: 500 }}>
                          {selectedLead.aiAnalysis?.estimatedDuration?.value || "-"}
                        </div>
                        {selectedLead.aiAnalysis?.estimatedDuration?.source === 'ai-estimate' && (
                          <span style={{ display: "inline-block", padding: "2px 6px", background: "#3b82f620", color: "#3985B9", borderRadius: 4, fontSize: 10, fontWeight: 600, marginTop: 6 }}>AI Estimate</span>
                        )}
                      </div>
                      <div style={{ gridColumn: "1 / -1" }}>
                        <div style={{ fontSize: 12, color: "var(--text-tertiary)", marginBottom: 6 }}>Key Features</div>
                        <div style={{ fontSize: 14, color: "var(--text-primary)", fontWeight: 500, lineHeight: 1.5 }}>
                          {(selectedLead.aiAnalysis?.keyFeatures || selectedLead.aiAnalysis?.features || []).length > 0 ? (
                            <ul style={{ margin: 0, paddingLeft: 16 }}>
                              {(selectedLead.aiAnalysis?.keyFeatures || selectedLead.aiAnalysis?.features || []).map((feature: string, idx: number) => (
                                <li key={idx} style={{ marginBottom: 4 }}>{feature}</li>
                              ))}
                            </ul>
                          ) : "-"}
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: 12, color: "var(--text-tertiary)", marginBottom: 6 }}>Lead Intent</div>
                        <div style={{ fontSize: 15, fontWeight: 600, display: "flex", alignItems: "center", gap: 6, color: 
                          (selectedLead.aiAnalysis?.leadIntent?.value || selectedLead.priority) === 'High' ? '#25865D' : 
                          (selectedLead.aiAnalysis?.leadIntent?.value || selectedLead.priority) === 'Medium' ? '#D69A35' : 
                          (selectedLead.aiAnalysis?.leadIntent?.value || selectedLead.priority) === 'Low' ? '#D95757' : 'var(--text-primary)' 
                        }}>
                          {selectedLead.aiAnalysis?.leadIntent?.value || selectedLead.priority || "-"}
                        </div>
                        {selectedLead.aiAnalysis?.leadIntent?.score && (
                          <div style={{ fontSize: 11, color: "var(--text-tertiary)", marginTop: 4 }}>
                            {selectedLead.aiAnalysis.leadIntent.score}% project readiness
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  )}
                </div>
              </div>

              {/* AI Score & Next Action */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 32 }}>
                
                {/* AI Score */}
                <div style={{ padding: "24px", border: "1px solid var(--border-color)", borderRadius: 16, background: "var(--bg-main)", display: "flex", alignItems: "center", justifyItems: "center", justifyContent: "space-between" }}>
                  <div>
                    <h3 style={{ fontSize: 13, color: "var(--text-tertiary)", textTransform: "uppercase", letterSpacing: "0.5px", margin: "0 0 8px 0" }}>AI Lead Score</h3>
                    <div style={{ fontSize: 16, color: "#10B981", fontWeight: 600 }}>Qualified Lead</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div style={{ width: 64, height: 64, borderRadius: "50%", background: `conic-gradient(#10B981 ${(selectedLead.score || 82) * 3.6}deg, var(--border-color) 0deg)`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <div style={{ width: 52, height: 52, borderRadius: "50%", background: "var(--bg-main)", display: "flex", alignItems: "center", justifyContent: "center", color: "#10B981", fontWeight: 700, fontSize: 18 }}>
                        {selectedLead.score || 82}
                      </div>
                    </div>
                    <div style={{ color: "var(--text-tertiary)", fontSize: 14, fontWeight: 500 }}>/ 100</div>
                  </div>
                </div>

                {/* Follow-up Section */}
                <div style={{ padding: "24px", border: "1px solid var(--border-color)", borderRadius: 16, background: "var(--bg-main)", display: "flex", flexDirection: "column", justifyContent: "center" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                    <h3 style={{ fontSize: 13, color: "var(--text-tertiary)", textTransform: "uppercase", letterSpacing: "0.5px", margin: 0 }}>Next Action</h3>
                    <button style={{ padding: "6px 12px", background: "var(--hover-bg)", border: "none", borderRadius: 6, color: "var(--text-primary)", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Schedule Follow-Up</button>
                  </div>
                  <div style={{ display: "flex", gap: 24 }}>
                    <div>
                      <div style={{ fontSize: 12, color: "var(--text-tertiary)", marginBottom: 4 }}>Next follow-up</div>
                      <div style={{ fontSize: 14, color: "var(--text-primary)", fontWeight: 500 }}>15 Aug 2026</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 12, color: "var(--text-tertiary)", marginBottom: 4 }}>Assigned to</div>
                      <div style={{ fontSize: 14, color: "var(--text-primary)", fontWeight: 500 }}>{selectedLead.assigned || 'Sathishkumar A'}</div>
                    </div>
                  </div>
                </div>

              </div>

            </div>

            {/* Footer Actions */}
            <div style={{ padding: "20px 28px", borderTop: "1px solid var(--border-color)", background: "var(--bg-main)", position: "sticky", bottom: 0, zIndex: 10, display: "flex", justifyContent: "space-between", alignItems: "center", borderRadius: "0 0 20px 20px" }}>
              <button onClick={() => setDeleteConfirmId(selectedLead.id)} style={{ padding: "10px 16px", background: "#EF444415", border: "none", color: "#EF4444", borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: "pointer" }} className="hover-lift">
                Delete Lead
              </button>
              <div style={{ display: "flex", gap: 12 }}>
                <button onClick={() => setSelectedLead(null)} style={{ padding: "10px 20px", background: "transparent", border: "1px solid var(--border-color)", color: "var(--text-secondary)", borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
                  Close
                </button>
                <button style={{ padding: "10px 24px", background: "var(--color-primary)", border: "none", color: "var(--text-on-primary)", borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: "pointer" }} className="hover-lift">
                  Save Changes
                </button>
              </div>
            </div>

          </div>
        </div>
      )}
      {deleteConfirmId && (
        <div {...backdropCloseProps(() => setDeleteConfirmId(null))} style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200 }}>
          <div className="animate-slide-up" style={{ background: "var(--bg-card)", padding: "32px", borderRadius: "16px", width: "100%", maxWidth: "400px", border: "1px solid var(--border-color)", boxShadow: "var(--shadow-lg)", textAlign: "center", color: "var(--text-primary)" }}>
            <div style={{ width: 64, height: 64, borderRadius: "50%", background: "rgba(217, 87, 87, 0.14)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 24px" }}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--color-danger)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                <line x1="12" y1="9" x2="12" y2="13"></line>
                <line x1="12" y1="17" x2="12.01" y2="17"></line>
              </svg>
            </div>
            <h3 style={{ margin: "0 0 8px 0", fontSize: 22, fontWeight: 700, color: "var(--text-primary)" }}>Delete this lead?</h3>
            <p style={{ margin: "0 0 28px 0", fontSize: 14, color: "var(--text-secondary)" }}>This action cannot be undone.</p>
            <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
              <button onClick={() => setDeleteConfirmId(null)} style={{ padding: "10px 20px", background: "var(--bg-elevated)", border: "1px solid var(--border-color)", color: "var(--text-primary)", borderRadius: 12, cursor: "pointer", fontSize: 14, fontWeight: 600, flex: 1 }}>
                Cancel
              </button>
              <button onClick={() => confirmDelete(deleteConfirmId as string)} style={{ padding: "10px 20px", background: "var(--color-danger)", color: "#fff", border: "none", borderRadius: 12, cursor: "pointer", fontSize: 14, fontWeight: 600, flex: 1 }}>
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Document Viewer Modal */}
      {viewDocument && (
        <div {...backdropCloseProps(() => setViewDocument(null))} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: 12, width: '80%', height: '90%', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 24px', borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg-surface)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ padding: 8, backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#10B981', borderRadius: 8 }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                </div>
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 15 }}>{viewDocument?.name || 'Requirement Document'}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Requirement Document</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <a href={viewDocument?.url} download={viewDocument?.name || 'Requirement Document'} style={{ padding: '6px 12px', backgroundColor: '#10B981', color: 'white', borderRadius: 6, textDecoration: 'none', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                  Download
                </a>
                <button onClick={() => setViewDocument(null)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: 4, display: 'flex', alignItems: 'center' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
              </div>
            </div>
            {/* Body */}
            <div style={{ flex: 1, backgroundColor: '#f3f4f6', padding: 16 }}>
              <iframe src={viewDocument?.url} style={{ width: '100%', height: '100%', border: 'none', borderRadius: 8, backgroundColor: 'white' }} title="Document Viewer" />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
