import { useState, useEffect } from 'react'
import api from '../utils/api'

const baseStages = [
  { id: 'new', label: 'New Lead', color: 'var(--text-secondary)' },
  { id: 'qualified', label: 'Qualified', color: '#4F46E5' },
  { id: 'proposal', label: 'Proposal', color: '#7C3AED' },
  { id: 'negotiation', label: 'Negotiation', color: '#06B6D4' },
  { id: 'won', label: 'Won', color: '#22C55E' },
  { id: 'lost', label: 'Lost', color: '#EF4444' },
]

const avatarColors = ['#4F46E5', '#7C3AED', '#06B6D4', '#22C55E', '#F59E0B', '#EF4444']

function ProbBar({ value }: { value: number }) {
  const color = value >= 80 ? '#22C55E' : value >= 60 ? '#06B6D4' : value >= 40 ? '#F59E0B' : '#EF4444'
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ flex: 1, height: 4, background: 'var(--hover-bg)', borderRadius: 2, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${value}%`, background: color, borderRadius: 2, transition: 'width 0.4s' }} />
      </div>
      <span style={{ fontSize: 11, fontWeight: 600, color, fontFamily: 'Manrope, sans-serif', minWidth: 28, textAlign: 'right' }}>
        {value}%
      </span>
    </div>
  )
}

export default function Pipeline() {
  const [dragOver, setDragOver] = useState<string | null>(null)
  const [draggedDeal, setDraggedDeal] = useState<{ id: string; fromStage: string } | null>(null)
  const [dealsData, setDealsData] = useState<Record<string, any[]>>({ new: [], qualified: [], proposal: [], negotiation: [], won: [], lost: [] });
  const [showModal, setShowModal] = useState(false);
  const [selectedDeal, setSelectedDeal] = useState<any>(null);
  const [newDealStage, setNewDealStage] = useState('NEW');
  const [newDeal, setNewDeal] = useState({
    name: '',
    company: '',
    value: '',
    prob: '',
    assignee: '',
    operation: 'New Business'
  });

  useEffect(() => {
    fetchDeals();
  }, []);

  const fetchDeals = async () => {
    try {
      const res = await api.get('/crm/deals');
      const grouped: Record<string, any[]> = { new: [], qualified: [], proposal: [], negotiation: [], won: [], lost: [] };
      res.data.data.forEach((d: any) => {
        const s = (d.stage || 'new').toLowerCase();
        if (grouped[s]) {
          grouped[s].push({
            id: d.id,
            name: d.title,
            company: 'Unknown',
            value: d.value || 0,
            prob: d.probability || 0,
            assignee: 'Unknown',
            date: new Date().toLocaleDateString(),
            operation: 'New Business'
          });
        }
      });
      setDealsData(grouped);
    } catch (err) {
      console.error(err);
    }
  };

  const stages = baseStages.map(s => {
    const sectionDeals = dealsData[s.id] || [];
    return {
      ...s,
      count: sectionDeals.length,
      value: sectionDeals.reduce((sum, d) => sum + (d.value || 0), 0)
    };
  });

  const totalValue = Object.values(dealsData).flat().reduce((s, d) => s + d.value, 0)

  const handleMoveDealStage = async (dealId: string, fromStage: string, toStage: string) => {
    if (fromStage === toStage) return;
    const sourceList = dealsData[fromStage] || [];
    const dealToMove = sourceList.find((d) => d.id === dealId);
    if (!dealToMove) return;

    setDealsData((prev) => ({
      ...prev,
      [fromStage]: prev[fromStage].filter((d) => d.id !== dealId),
      [toStage]: [...(prev[toStage] || []), { ...dealToMove, stage: toStage.toUpperCase() }],
    }));

    try {
      await api.put(`/crm/deals/${dealId}`, { stage: toStage.toUpperCase() });
    } catch (err) {
      console.error('Failed to update deal stage', err);
      fetchDeals();
    }
  };

  const handleAddDeal = async () => {
    if (!newDeal.name || !newDeal.company) return;
    try {
      const payload = {
        title: newDeal.name,
        value: parseInt(newDeal.value) || 0,
        probability: parseInt(newDeal.prob) || 0,
        stage: newDealStage.toUpperCase()
      };
      await api.post('/crm/deals', payload);
      fetchDeals();
      setShowModal(false);
      setNewDeal({ name: '', company: '', value: '', prob: '', assignee: '', operation: 'New Business' });
    } catch (err) {
      console.error('Failed to add deal', err);
      alert('Failed to add deal');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Summary bar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 12 }}>
        {stages.map((s) => (
          <div
            key={s.id}
            style={{
              background: 'var(--bg-card)',
              borderRadius: 12,
              border: `1px solid var(--border-color)`,
              borderTop: `3px solid ${s.color}`,
              padding: '12px 14px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            }}
          >
            <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 500, marginBottom: 4 }}>{s.label}</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.5px' }}>
              {s.count}
            </div>
            <div style={{ fontSize: 11, color: s.color, fontWeight: 600, fontFamily: 'Manrope, sans-serif', marginTop: 2 }}>
              ₹{(s.value / 1000).toFixed(0)}k
            </div>
          </div>
        ))}
      </div>

      {/* Total pipeline value */}
      <div
        style={{
          background: 'var(--bg-card)',
          borderRadius: 14,
          border: '1px solid var(--border-color)',
          padding: '16px 20px',
          display: 'flex',
          alignItems: 'center',
          gap: 24,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 2 }}>Total Pipeline Value</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.5px' }}>
            ₹{(totalValue / 1000000).toFixed(2)}M
          </div>
        </div>
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 8 }}>Stage Distribution</div>
          <div style={{ display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden', gap: 1 }}>
            {stages.map((s) => (
              <div
                key={s.id}
                style={{
                  flex: totalValue > 0 ? s.value : 1,
                  background: s.color,
                  transition: 'flex 0.4s',
                }}
              />
            ))}
          </div>
          <div style={{ display: 'flex', gap: 12, marginTop: 8, flexWrap: 'wrap' }}>
            {stages.map((s) => (
              <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <div style={{ width: 8, height: 8, borderRadius: 2, background: s.color }} />
                <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{s.label}</span>
              </div>
            ))}
          </div>
        </div>
        <button
          onClick={() => {
            setNewDealStage('new');
            setShowModal(true);
          }}
          style={{
            padding: '8px 16px',
            borderRadius: 10,
            border: 'none',
            background: 'linear-gradient(135deg, #4F46E5, #7C3AED)',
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
          New Deal
        </button>
      </div>

      {/* Kanban board */}
      <div style={{ display: 'flex', gap: 14, overflowX: 'auto', paddingBottom: 8 }}>
        {stages.map((stage) => {
          const cards = dealsData[stage.id as keyof typeof dealsData] || []
          const isDragTarget = dragOver === stage.id
          return (
            <div
              key={stage.id}
              onDragOver={(e) => { e.preventDefault(); setDragOver(stage.id) }}
              onDragLeave={() => setDragOver(null)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(null);
                if (draggedDeal) {
                  handleMoveDealStage(draggedDeal.id, draggedDeal.fromStage, stage.id);
                  setDraggedDeal(null);
                }
              }}
              style={{
                minWidth: 270,
                background: isDragTarget ? stage.color + '08' : 'var(--bg-main)',
                borderRadius: 14,
                border: `1px solid ${isDragTarget ? stage.color + '40' : 'var(--border-color)'}`,
                padding: '12px 10px',
                transition: 'all 0.15s',
              }}
            >
              {/* Column header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 12,
                  padding: '0 4px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 10, height: 10, borderRadius: 3, background: stage.color }} />
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{stage.label}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: stage.color,
                      background: stage.color + '18',
                      padding: '2px 7px',
                      borderRadius: 5,
                      fontFamily: 'Manrope, sans-serif',
                    }}
                  >
                    {cards.length}
                  </span>
                </div>
              </div>

              {/* Total value for stage */}
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  padding: '0 4px',
                  marginBottom: 10,
                  fontFamily: 'Manrope, sans-serif',
                }}
              >
                ₹{cards.reduce((s, c) => s + c.value, 0).toLocaleString()}
              </div>

              {/* Cards */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {cards.map((card, ci) => (
                  <div
                    key={card.id}
                    draggable
                    onDragStart={() => setDraggedDeal({ id: card.id, fromStage: stage.id })}
                    onDragEnd={() => setDraggedDeal(null)}
                    onClick={() => setSelectedDeal({ ...card, stageId: stage.id })}
                    className="kanban-card"
                    style={{
                      background: 'var(--bg-card)',
                      borderRadius: 10,
                      border: '1px solid var(--border-color)',
                      padding: '14px',
                      cursor: 'pointer',
                      boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 2 }}>{card.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{card.company}</div>
                      </div>
                      <div
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: '50%',
                          background: `linear-gradient(135deg, ${avatarColors[ci % 6]}, ${avatarColors[(ci + 2) % 6]})`,
                          color: 'var(--bg-card)',
                          fontSize: 10,
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {card.assignee}
                      </div>
                    </div>
                    <div style={{ marginBottom: 10 }}>
                      <ProbBar value={card.prob} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span
                        style={{
                          fontSize: 15,
                          fontWeight: 700,
                          color: 'var(--text-primary)',
                          fontFamily: 'Manrope, sans-serif',
                        }}
                      >
                        ₹{card.value.toLocaleString()}
                      </span>
                      <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{card.date}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add card */}
              <button
                onClick={() => {
                  setNewDealStage(stage.id);
                  setShowModal(true);
                }}
                style={{
                  width: '100%',
                  marginTop: 8,
                  padding: '8px',
                  borderRadius: 8,
                  border: '1.5px dashed var(--text-tertiary)',
                  background: 'transparent',
                  color: 'var(--text-tertiary)',
                  fontSize: 12,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  fontFamily: 'Inter, sans-serif',
                  transition: 'all 0.15s',
                }}
                onMouseEnter={(e) => {
                  ;(e.currentTarget as HTMLElement).style.borderColor = stage.color
                  ;(e.currentTarget as HTMLElement).style.color = stage.color
                }}
                onMouseLeave={(e) => {
                  ;(e.currentTarget as HTMLElement).style.borderColor = 'var(--border-color)'
                  ;(e.currentTarget as HTMLElement).style.color = 'var(--text-tertiary)'
                }}
              >
                Add new deal +
              </button>
            </div>
          )
        })}
      </div>
      {showModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div style={{ background: 'var(--bg-card)', padding: 24, borderRadius: 16, width: 400, boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: 18, color: 'var(--text-primary)' }}>Add New Deal</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input placeholder="Contact Name" value={newDeal.name} onChange={(e) => setNewDeal({...newDeal, name: e.target.value})} style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-main)', color: 'var(--text-primary)', outline: 'none' }} />
              <input placeholder="Company" value={newDeal.company} onChange={(e) => setNewDeal({...newDeal, company: e.target.value})} style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-main)', color: 'var(--text-primary)', outline: 'none' }} />
              <input placeholder="Value (e.g. 50000)" value={newDeal.value} onChange={(e) => setNewDeal({...newDeal, value: e.target.value})} style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-main)', color: 'var(--text-primary)', outline: 'none' }} />
              <input placeholder="Probability (%)" value={newDeal.prob} onChange={(e) => setNewDeal({...newDeal, prob: e.target.value})} style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-main)', color: 'var(--text-primary)', outline: 'none' }} />
              <input placeholder="Assignee (Initials e.g. JD)" value={newDeal.assignee} onChange={(e) => setNewDeal({...newDeal, assignee: e.target.value})} style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-main)', color: 'var(--text-primary)', outline: 'none' }} />
              <select value={newDeal.operation} onChange={(e) => setNewDeal({...newDeal, operation: e.target.value})} style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border-color)', outline: 'none', background: 'var(--bg-main)', color: 'var(--text-primary)' }}>
                <option value="New Business">New Business</option>
                <option value="Upsell">Upsell</option>
                <option value="Renewal">Renewal</option>
              </select>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
              <button onClick={() => setShowModal(false)} style={{ padding: '8px 16px', background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontWeight: 500 }}>Cancel</button>
              <button onClick={handleAddDeal} style={{ padding: '8px 16px', background: '#4F46E5', border: 'none', color: 'var(--bg-card)', borderRadius: 8, cursor: 'pointer', fontWeight: 500 }}>Save Deal</button>
            </div>
          </div>
        </div>
      )}

      {selectedDeal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, backdropFilter: 'blur(4px)' }}>
          <div style={{ background: 'var(--bg-card)', borderRadius: 16, width: '90%', maxWidth: 800, maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-main)', position: 'sticky', top: 0, zIndex: 10 }}>
              <h2 style={{ margin: 0, fontSize: 18, color: 'var(--text-primary)' }}>Deal Management: {selectedDeal.name}</h2>
              <button onClick={() => setSelectedDeal(null)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 20, color: 'var(--text-secondary)' }}>&times;</button>
            </div>
            
            <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 24 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
                <div style={{ padding: 16, background: 'var(--bg-main)', borderRadius: 12, border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 4 }}>Value</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>₹{selectedDeal.value.toLocaleString()}</div>
                </div>
                <div style={{ padding: 16, background: 'var(--bg-main)', borderRadius: 12, border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 4 }}>Probability</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>{selectedDeal.prob}%</div>
                </div>
                <div style={{ padding: 16, background: 'var(--bg-main)', borderRadius: 12, border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 4 }}>Company</div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{selectedDeal.company}</div>
                </div>
                <div style={{ padding: 16, background: 'var(--bg-main)', borderRadius: 12, border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 4 }}>Stage</div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#4F46E5' }}>{selectedDeal.stage || 'Proposal / Negotiation'}</div>
                </div>
              </div>

              {/* Proposal Generation Module */}
              <div style={{ border: '1px solid var(--border-color)', borderRadius: 12, overflow: 'hidden' }}>
                <div style={{ padding: '16px 20px', background: 'var(--bg-main)', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ margin: 0, fontSize: 15, color: 'var(--text-primary)' }}>📄 Proposal & Quotation</h3>
                  <span style={{ fontSize: 12, color: '#059669', background: '#D1FAE5', padding: '4px 8px', borderRadius: 4, fontWeight: 600 }}>Draft Ready</span>
                </div>
                <div style={{ padding: 20 }}>
                  <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 16 }}>
                    Generate a formal proposal based on the AI Document Analysis and initial manager discussion.
                  </div>
                  <div style={{ display: 'flex', gap: 12 }}>
                    <button style={{ padding: '10px 16px', background: 'linear-gradient(135deg, #4F46E5, #7C3AED)', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>
                      Generate PDF Proposal
                    </button>
                    <button style={{ padding: '10px 16px', background: 'var(--bg-main)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>
                      Send to Client
                    </button>
                  </div>
                </div>
              </div>

              {/* Negotiation & Client Decision */}
              <div style={{ border: '1px solid var(--border-color)', borderRadius: 12, overflow: 'hidden' }}>
                <div style={{ padding: '16px 20px', background: 'var(--bg-main)', borderBottom: '1px solid var(--border-color)' }}>
                  <h3 style={{ margin: 0, fontSize: 15, color: 'var(--text-primary)' }}>🤝 Client Decision & Negotiation</h3>
                </div>
                <div style={{ padding: 20 }}>
                  <div style={{ background: '#FFFBEB', border: '1px solid #FCD34D', padding: 16, borderRadius: 8, marginBottom: 20 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                      <span style={{ color: '#D97706', fontWeight: 600, fontSize: 14 }}>Latest Feedback</span>
                    </div>
                    <div style={{ fontSize: 13, color: '#92400E', lineHeight: 1.5 }}>
                      "The proposal looks good, but can we reduce the budget by 10% by removing the admin analytics feature for Phase 1?"
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', gap: 16, borderTop: '1px solid var(--border-color)', paddingTop: 20 }}>
                    <button
                      onClick={() => {
                        if (selectedDeal?.stageId) handleMoveDealStage(selectedDeal.id, selectedDeal.stageId, 'proposal');
                        setSelectedDeal(null);
                      }}
                      style={{ flex: 1, padding: '12px', background: '#F0F9FF', border: '1px solid #BAE6FD', color: '#0369A1', borderRadius: 8, cursor: 'pointer', fontSize: 14, fontWeight: 600 }}
                    >
                      Revise Proposal
                    </button>
                    <button
                      onClick={() => {
                        if (selectedDeal?.stageId) handleMoveDealStage(selectedDeal.id, selectedDeal.stageId, 'won');
                        setSelectedDeal(null);
                      }}
                      style={{ flex: 1, padding: '12px', background: '#ECFDF5', border: '1px solid #A7F3D0', color: '#059669', borderRadius: 8, cursor: 'pointer', fontSize: 14, fontWeight: 600 }}
                    >
                      Client Accepted (Won)
                    </button>
                    <button
                      onClick={() => {
                        if (selectedDeal?.stageId) handleMoveDealStage(selectedDeal.id, selectedDeal.stageId, 'lost');
                        setSelectedDeal(null);
                      }}
                      style={{ flex: 1, padding: '12px', background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', borderRadius: 8, cursor: 'pointer', fontSize: 14, fontWeight: 600 }}
                    >
                      Client Rejected (Lost)
                    </button>
                  </div>
                  <div style={{ marginTop: 24, display: 'flex', justifyContent: 'center' }}>
                    <button style={{ padding: '12px 24px', background: 'linear-gradient(135deg, #10B981, #059669)', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 14, fontWeight: 700, width: '100%', boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)' }}>
                      Convert to Client Project
                    </button>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  )
}
