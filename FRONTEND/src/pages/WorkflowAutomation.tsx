import { useState, useEffect } from 'react'
import { backdropCloseProps } from '../components/ModalPortal'

type NodeType = 'trigger' | 'condition' | 'action' | 'delay' | 'email' | 'webhook'

interface WorkflowNode {
  id: string
  type: NodeType
  label: string
  detail: string
  x: number
  y: number
}

const defaultNodes: WorkflowNode[] = [
  { id: '1', type: 'trigger', label: 'New Lead Created', detail: 'Sales/Marketing Reviews', x: 320, y: 40 },
  { id: '2', type: 'action', label: 'Contact Lead', detail: 'Request Requirement Document', x: 320, y: 140 },
  { id: '3', type: 'condition', label: 'Has Document?', detail: 'Yes / No', x: 320, y: 240 },
  { id: '4', type: 'email', label: 'Send Reminder', detail: 'Wait for Upload', x: 120, y: 340 },
  { id: '5', type: 'action', label: 'AI Document Analysis', detail: 'Extracts Req, Stack, Budget, Score', x: 320, y: 340 },
  { id: '6', type: 'condition', label: 'Lead Qualified?', detail: 'Yes / No', x: 320, y: 440 },
  { id: '7', type: 'action', label: 'AI Recommends Manager', detail: 'Auto Schedule Meeting', x: 520, y: 540 },
  { id: '8', type: 'action', label: 'Lead + Manager Discussion', detail: 'Prepare Proposal', x: 520, y: 640 },
  { id: '9', type: 'condition', label: 'Client Accept?', detail: 'Negotiate / Yes', x: 520, y: 740 },
  { id: '10', type: 'action', label: 'Convert to Client Project', detail: 'AI Assigns Team', x: 520, y: 840 },
]

const nodeConfig: Record<NodeType, { color: string; bg: string; icon: string }> = {
  trigger: { color: '#22C55E', bg: 'var(--hover-bg)', icon: '⚡' },
  condition: { color: '#F59E0B', bg: 'var(--hover-bg)', icon: '◇' },
  action: { color: 'var(--color-primary)', bg: 'var(--hover-bg)', icon: '▶' },
  delay: { color: 'var(--text-secondary)', bg: 'var(--bg-main)', icon: '⏱' },
  email: { color: '#06B6D4', bg: 'var(--hover-bg)', icon: '✉' },
  webhook: { color: 'var(--color-secondary)', bg: 'var(--hover-bg)', icon: '🔗' },
}

const initialWorkflows = [
  { name: 'Main BMS Workflow', status: 'Active', runs: 1045, success: 98, description: 'End-to-End AI BMS Lead to Project Lifecycle' },
  { name: 'Lead Nurture', status: 'Active', runs: 284, success: 97, description: 'Auto-onboard new leads with emails and assignment' },
  { name: 'Deal Stale Alert', status: 'Active', runs: 67, success: 99, description: 'Alert if deal inactive for 7+ days' },
  { name: 'Meeting Reminder', status: 'Paused', runs: 0, success: 98, description: 'Send reminder 24h and 1h before meetings' },
]

import api from '../utils/api'

export default function WorkflowAutomation() {
  const [workflows, setWorkflows] = useState<any[]>(initialWorkflows)
  const [activeWorkflow, setActiveWorkflow] = useState(0)
  const [nodes] = useState<WorkflowNode[]>(defaultNodes)
  const [isCreating, setIsCreating] = useState(false)
  const [newWorkflowName, setNewWorkflowName] = useState('')
  const [newWorkflowDesc, setNewWorkflowDesc] = useState('')

  useEffect(() => {
    fetchAutomations();
  }, []);

  const fetchAutomations = async () => {
    try {
      const res = await api.get('/work/automations');
      if (res.data.data && res.data.data.length > 0) {
        setWorkflows(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch automations', err);
    }
  };

  const handleCreateWorkflow = async () => {
    if (!newWorkflowName) return;
    try {
      const payload = {
        name: newWorkflowName,
        description: newWorkflowDesc,
        status: 'Active',
        runs: 0,
        success: 100,
      };
      await api.post('/work/automations', payload);
      setIsCreating(false);
      setNewWorkflowName('');
      setNewWorkflowDesc('');
      fetchAutomations();
    } catch (err) {
      console.error('Failed to create automation', err);
      alert('Failed to create workflow');
    }
  };

  const connections = [
    { from: '1', to: '2' },
    { from: '2', to: '3' },
    { from: '3', to: '4' }, // No document -> Reminder
    { from: '3', to: '5' }, // Yes document -> AI
    { from: '5', to: '6' }, // AI -> Score Check
    { from: '6', to: '7' }, // Qualified -> Recommend
    { from: '7', to: '8' }, // Recommend -> Meeting
    { from: '8', to: '9' }, // Meeting -> Client Accept?
    { from: '9', to: '10' }, // Yes -> Convert
  ]

  return (
    <>
      <div style={{ display: 'flex', gap: 20, height: 'calc(100vh - 120px)', minHeight: 600 }}>
      {/* Sidebar - workflow list */}
      <div
        style={{
          width: 280,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          flexShrink: 0,
        }}
      >
        <button
          onClick={() => setIsCreating(true)}
          style={{
            padding: '9px 14px',
            borderRadius: 10,
            border: 'none',
            background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))',
            color: 'var(--bg-card)',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontFamily: 'Inter, sans-serif',
            boxShadow: '0 2px 8px rgba(79,70,229,0.3)',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--bg-card)" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Create Workflow
        </button>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {workflows.map((w, i) => (
            <div
              key={i}
              onClick={() => setActiveWorkflow(i)}
              style={{
                padding: '12px 14px',
                borderRadius: 12,
                border: `1px solid ${activeWorkflow === i ? 'var(--color-primary)' : 'var(--border-color)'}`,
                background: activeWorkflow === i ? 'var(--hover-bg)' : 'var(--bg-card)',
                cursor: 'pointer',
                transition: 'all 0.15s',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{w.name}</div>
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    padding: '2px 6px',
                    borderRadius: 5,
                    background:
                      w.status === 'Active' ? 'var(--hover-bg)' :
                      w.status === 'Paused' ? 'var(--hover-bg)' : 'var(--hover-bg)',
                    color:
                      w.status === 'Active' ? '#16A34A' :
                      w.status === 'Paused' ? '#D97706' : 'var(--text-secondary)',
                  }}
                >
                  {w.status}
                </div>
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginBottom: 8 }}>{w.description}</div>
              <div style={{ display: 'flex', gap: 12 }}>
                <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                  <strong style={{ color: 'var(--text-primary)', fontFamily: 'Manrope, sans-serif' }}>{w.runs}</strong> runs
                </span>
                {w.success > 0 && (
                  <span style={{ fontSize: 11, color: '#22C55E', fontWeight: 600 }}>{w.success}% success</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Visual Builder */}
      <div
        style={{
          flex: 1,
          background: 'var(--bg-card)',
          borderRadius: 16,
          border: '1px solid var(--border-color)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        }}
      >
        {/* Toolbar */}
        <div
          style={{
            padding: '12px 16px',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            background: 'var(--bg-main)',
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', flex: 1 }}>
            {workflows[activeWorkflow]?.name || 'Loading Workflow...'}
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {['Trigger', 'Condition', 'Action', 'Delay', 'Email', 'Webhook'].map((type) => {
              const cfg = nodeConfig[type.toLowerCase() as NodeType]
              return (
                <div
                  key={type}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 7,
                    background: cfg.bg,
                    color: cfg.color,
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: `1px solid ${cfg.color}30`,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <span style={{ fontSize: 12 }}>{cfg.icon}</span>
                  {type}
                </div>
              )
            })}
          </div>
          <button
            style={{
              padding: '6px 14px',
              borderRadius: 8,
              border: 'none',
              background: '#22C55E',
              color: 'var(--bg-card)',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              fontFamily: 'Inter, sans-serif',
            }}
          >
            ▶ Deploy
          </button>
        </div>

        {/* Canvas */}
        <div
          style={{
            flex: 1,
            position: 'relative',
            overflow: 'auto',
            backgroundImage: `
              radial-gradient(circle, var(--border-color) 1px, transparent 1px)
            `,
            backgroundSize: '24px 24px',
            backgroundPosition: 'center',
          }}
        >
          <div style={{ position: 'relative', minWidth: 820, minHeight: 960 }}>
          <svg
            style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
          >
            <defs>
              <marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                <path d="M0,0 L0,6 L8,3 z" fill="var(--text-tertiary)" />
              </marker>
            </defs>
            {connections.map((conn) => {
              const from = nodes.find((n) => n.id === conn.from)
              const to = nodes.find((n) => n.id === conn.to)
              if (!from || !to) return null
              const x1 = from.x + 110
              const y1 = from.y + 72
              const x2 = to.x + 110
              const y2 = to.y
              const my = (y1 + y2) / 2
              return (
                <path
                  key={`${conn.from}-${conn.to}`}
                  d={`M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}`}
                  stroke="var(--text-tertiary)"
                  strokeWidth="1.5"
                  fill="none"
                  strokeDasharray="4 3"
                  markerEnd="url(#arrow)"
                />
              )
            })}
          </svg>

          {nodes.map((node) => {
            const cfg = nodeConfig[node.type]
            return (
              <div
                key={node.id}
                style={{
                  position: 'absolute',
                  left: node.x,
                  top: node.y,
                  width: 220,
                  background: 'var(--bg-card)',
                  borderRadius: 12,
                  border: `2px solid ${cfg.color}40`,
                  padding: '12px 14px',
                  boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
                  cursor: 'move',
                  transition: 'box-shadow 0.15s',
                  userSelect: 'none',
                }}
                onMouseEnter={(e) => {
                  ;(e.currentTarget as HTMLElement).style.boxShadow = `0 8px 24px ${cfg.color}30`
                }}
                onMouseLeave={(e) => {
                  ;(e.currentTarget as HTMLElement).style.boxShadow = '0 4px 16px rgba(0,0,0,0.08)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 8,
                      background: cfg.bg,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 14,
                      flexShrink: 0,
                    }}
                  >
                    {cfg.icon}
                  </div>
                  <div>
                    <div style={{ fontSize: 9, fontWeight: 600, color: cfg.color, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      {node.type}
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{node.label}</div>
                  </div>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', padding: '6px 8px', background: 'var(--bg-main)', borderRadius: 6 }}>
                  {node.detail}
                </div>
              </div>
            )
          })}
          </div>
        </div>
      </div>
    </div>
      {isCreating && (
        <div {...backdropCloseProps(() => setIsCreating(false))} style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', zIndex: 100,
          display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)'
        }}>
          <div style={{
            background: 'var(--bg-card)', padding: 24, borderRadius: 16, width: 400,
            border: '1px solid var(--border-color)', boxShadow: '0 20px 40px rgba(0,0,0,0.2)'
          }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: 18, color: 'var(--text-primary)' }}>Create New Workflow</h3>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 13, marginBottom: 6, color: 'var(--text-secondary)' }}>Workflow Name</label>
              <input
                value={newWorkflowName}
                onChange={e => setNewWorkflowName(e.target.value)}
                placeholder="e.g. Onboarding Sequence"
                style={{
                  width: '100%', padding: '8px 12px', borderRadius: 8,
                  border: '1px solid var(--border-color)', background: 'var(--bg-main)',
                  color: 'var(--text-primary)', outline: 'none'
                }}
              />
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 13, marginBottom: 6, color: 'var(--text-secondary)' }}>Description</label>
              <textarea
                value={newWorkflowDesc}
                onChange={e => setNewWorkflowDesc(e.target.value)}
                placeholder="What does this workflow do?"
                rows={3}
                style={{
                  width: '100%', padding: '8px 12px', borderRadius: 8,
                  border: '1px solid var(--border-color)', background: 'var(--bg-main)',
                  color: 'var(--text-primary)', outline: 'none', resize: 'none'
                }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
              <button
                onClick={() => setIsCreating(false)}
                style={{
                  padding: '8px 16px', borderRadius: 8, border: '1px solid var(--border-color)',
                  background: 'transparent', color: 'var(--text-primary)', cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleCreateWorkflow}
                style={{
                  padding: '8px 16px', borderRadius: 8, border: 'none',
                  background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))', color: 'var(--bg-card)', cursor: 'pointer', fontWeight: 600
                }}
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
