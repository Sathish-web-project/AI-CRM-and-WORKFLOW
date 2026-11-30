import { useState, useEffect } from 'react';
import api from '../utils/api';

interface ContactsProps {
  type?: 'contacts' | 'companies'
}

// initialContacts removed, fetching dynamically
// companies removed, fetching dynamically

export default function Contacts({ type = 'contacts' }: ContactsProps) {
  const [contactsData, setContactsData] = useState<any[]>([]);
  const [companiesData, setCompaniesData] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [newContact, setNewContact] = useState({
    name: '',
    title: '',
    company: '',
    email: '',
    phone: '',
    location: ''
  });

  useEffect(() => {
    if (type === 'contacts') fetchContacts();
    if (type === 'companies') fetchCompanies();
  }, [type]);

  const fetchContacts = async () => {
    try {
      const res = await api.get('/crm/contacts');
      setContactsData(res.data.data.map((c: any) => ({
        id: c.id,
        name: `${c.firstName} ${c.lastName || ''}`.trim(),
        title: c.title || 'N/A',
        company: 'Unknown', // we'd join with company table in a real app
        email: c.email || '',
        phone: c.phone || '',
        status: 'Active',
        deals: 0,
        location: 'Remote',
        color: '#4F46E5'
      })));
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCompanies = async () => {
    try {
      const res = await api.get('/crm/companies');
      setCompaniesData(res.data.data.map((c: any) => ({
        id: c.id,
        name: c.name,
        industry: c.industry || 'N/A',
        employees: 0,
        revenue: c.revenue ? `₹${c.revenue}` : 'N/A',
        contacts: 0,
        deals: 0,
        location: c.website || 'N/A',
        status: 'Customer',
        color: '#7C3AED'
      })));
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddContact = async () => {
    if (!newContact.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newContact.email)) {
      alert('Please provide a valid name and email address.');
      return;
    }
    try {
      const payload = {
        firstName: newContact.name.trim().split(' ')[0],
        lastName: newContact.name.trim().split(' ').slice(1).join(' '),
        email: newContact.email.trim(),
        phone: newContact.phone.trim() || undefined,
      };
      await api.post('/crm/contacts', payload);
      fetchContacts();
      setShowModal(false);
      setNewContact({ name: '', title: '', company: '', email: '', phone: '', location: '' });
    } catch (err: any) {
      console.error('Failed to add contact', err);
      alert(err.response?.data?.message || 'Failed to add contact');
    }
  };

  const filteredContacts = contactsData.filter((c) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (c.name || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.company || '').toLowerCase().includes(q)
    );
  });
  if (type === 'companies') {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
        {companiesData.map((co, i) => (
          <div
            key={i}
            className="card-hover"
            style={{
              background: 'var(--bg-card)',
              borderRadius: 16,
              border: '1px solid var(--border-color)',
              padding: 20,
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, marginBottom: 16 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  background: `linear-gradient(135deg, ${co.color}, ${co.color}88)`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--bg-card)',
                  fontSize: 16,
                  fontWeight: 800,
                  flexShrink: 0,
                }}
              >
                {co.name.charAt(0)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>{co.name}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{co.industry}</div>
              </div>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  padding: '3px 8px',
                  borderRadius: 6,
                  background:
                    co.status === 'Customer' ? 'var(--hover-bg)' :
                    co.status === 'Negotiation' ? 'var(--hover-bg)' :
                    co.status === 'Churned' ? '#FEF2F2' : 'var(--hover-bg)',
                  color:
                    co.status === 'Customer' ? '#16A34A' :
                    co.status === 'Negotiation' ? '#0891B2' :
                    co.status === 'Churned' ? '#DC2626' : '#4F46E5',
                  flexShrink: 0,
                }}
              >
                {co.status}
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
              {[
                { label: 'Employees', value: co.employees.toLocaleString() },
                { label: 'Revenue', value: co.revenue },
                { label: 'Contacts', value: co.contacts.toString() },
                { label: 'Active Deals', value: co.deals.toString() },
              ].map((m) => (
                <div
                  key={m.label}
                  style={{
                    background: 'var(--bg-main)',
                    borderRadius: 8,
                    padding: '8px 12px',
                  }}
                >
                  <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginBottom: 2 }}>{m.label}</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'Manrope, sans-serif' }}>{m.value}</div>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-tertiary)', fontSize: 12 }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" /><circle cx="12" cy="10" r="3" />
              </svg>
              {co.location}
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="w-full px-[40px] pt-[24px] md:pt-[32px] pb-[32px] mx-auto flex flex-col h-full gap-[24px] box-border">
      {/* Header Section */}
      <div className="flex items-center justify-between w-full">
        <div className="flex flex-col">
          <h1 className="m-0 text-[36px] font-bold text-[var(--text-primary)] leading-[1.1]">
            Contact Submissions
          </h1>
          <p className="m-0 mt-[8px] text-[15px] text-[var(--text-secondary)] leading-[1.4]">
            {contactsData.length} total entries recorded
          </p>
        </div>
        
        <div className="flex items-center gap-6">
          <button 
            onClick={() => setShowModal(true)}
            className="bg-[#4F46E5] text-white border-none rounded-xl px-[20px] h-[52px] text-[14px] font-semibold flex items-center justify-center gap-[10px] cursor-pointer transition-transform hover:-translate-y-0.5 shadow-sm"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
            Add New Contact
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col md:flex-row gap-[16px] items-center w-full">
        <div className="relative flex-1 w-full">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--text-tertiary)" strokeWidth="2" className="absolute left-[24px] top-1/2 -translate-y-1/2 pointer-events-none">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
          </svg>
          <input 
            placeholder="Search contacts by name, email, domain." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-[64px] pl-[60px] pr-[24px] rounded-[16px] border border-[var(--border-color)] bg-[var(--bg-card)] text-[15px] text-[var(--text-primary)] outline-none focus:border-[#4F46E5] transition-colors"
          />
        </div>
        <button onClick={fetchContacts} className="h-[64px] w-full md:w-[200px] rounded-[16px] border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] text-[15px] font-semibold flex items-center justify-center gap-[10px] cursor-pointer hover:bg-[var(--hover-bg)] hover:text-white transition-all active:scale-95">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 2v6h-6M3 12a9 9 0 0 1 15-6.7L21 8M3 22v-6h6M21 12a9 9 0 0 1-15 6.7L3 16"/></svg>
          Refresh
        </button>
      </div>

      {/* Table Area */}
      <div className="w-full bg-[var(--bg-card)] rounded-[24px] border border-[var(--border-color)] flex flex-col flex-1 shadow-sm relative" style={{ overflow: "hidden" }}>
        <div className="w-full flex-1 overflow-x-auto overflow-y-hidden" style={{ WebkitOverflowScrolling: 'touch', minHeight: 400 }}>
          <table className="min-w-[1450px] w-full table-fixed text-left border-collapse" style={{ borderSpacing: 0 }}>
            <thead>
              <tr className="bg-[#4F46E5] text-white text-[14px] font-bold tracking-[0.02em] leading-[1.25] uppercase border-b border-[var(--border-color)]">
                <th className="h-[80px] px-[16px] py-0 align-middle text-left whitespace-nowrap" style={{ width: 200 }}>NAME</th>
                <th className="h-[80px] px-[16px] py-0 align-middle text-left whitespace-nowrap" style={{ width: 210 }}>EMAIL</th>
                <th className="h-[80px] px-[16px] py-0 align-middle text-left whitespace-nowrap" style={{ width: 150 }}>MOBILE</th>
                <th className="h-[80px] px-[16px] py-0 align-middle text-left whitespace-pre-wrap" style={{ width: 180 }}>SERVICE /<br/>DOMAIN</th>
                <th className="h-[80px] px-[16px] py-0 align-middle text-left whitespace-nowrap" style={{ width: 230 }}>MESSAGE</th>
                <th className="h-[80px] px-[16px] py-0 align-middle text-left whitespace-pre-wrap" style={{ width: 150 }}>SCHEDULED<br/>DATE</th>
                <th className="h-[80px] px-[16px] py-0 align-middle text-center whitespace-nowrap" style={{ width: 120 }}>STATUS</th>
                <th className="h-[80px] px-[16px] py-0 align-middle text-center whitespace-nowrap" style={{ width: 120 }}>NOTES</th>
                <th className="h-[80px] px-[16px] py-0 align-middle text-center whitespace-nowrap" style={{ width: 130 }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filteredContacts.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center align-middle" style={{ paddingTop: 60, paddingBottom: 80 }}>
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-[64px] h-[64px] rounded-[16px] bg-[#4F46E5]/10 flex items-center justify-center mb-[20px] shadow-[inset_0_0_0_4px_rgba(79,70,229,0.05)]">
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#4F46E5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline>
                        </svg>
                      </div>
                      <h3 className="m-0 text-[20px] font-bold text-[var(--text-primary)]">
                        No Contact Submissions Found
                      </h3>
                      <p className="m-0 mt-[8px] text-[15px] text-[var(--text-secondary)] text-center max-w-[300px] leading-relaxed">
                        There are currently no contact submissions matching your criteria.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredContacts.map((c, i) => (
                  <tr 
                    key={c.id || i}
                    className="border-b border-[var(--border-color)] hover:bg-[var(--hover-bg)] cursor-pointer transition-colors duration-200"
                  >
                    <td className="px-[16px] py-[16px] align-middle min-h-[64px] text-[14px] text-[var(--text-primary)] font-semibold whitespace-nowrap overflow-hidden text-ellipsis" title={c.name}>
                      {c.name}
                    </td>
                    <td className="px-[16px] py-[16px] align-middle min-h-[64px] text-[14px] text-[var(--text-secondary)] whitespace-nowrap overflow-hidden text-ellipsis" title={c.email}>
                      {c.email}
                    </td>
                    <td className="px-[16px] py-[16px] align-middle min-h-[64px] text-[14px] text-[var(--text-secondary)] whitespace-nowrap">
                      {c.phone || "-"}
                    </td>
                    <td className="px-[16px] py-[16px] align-middle min-h-[64px] text-[14px] text-[var(--text-primary)] whitespace-normal">
                      {c.company || "-"}
                    </td>
                    <td className="px-[16px] py-[16px] align-middle min-h-[64px] text-[14px] text-[var(--text-secondary)] whitespace-normal overflow-hidden" title={c.title}>
                      <div style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                        {c.title || "No message provided."}
                      </div>
                    </td>
                    <td className="px-[16px] py-[16px] align-middle min-h-[64px] text-[14px] text-[var(--text-secondary)] whitespace-nowrap">
                      {c.location || "-"}
                    </td>
                    <td className="px-[16px] py-[16px] align-middle min-h-[64px] text-center">
                      <span className="inline-flex items-center justify-center min-w-[72px] h-[28px] px-2 rounded-lg text-[13px] font-semibold bg-[var(--hover-bg)] text-[#4F46E5]">
                        {c.status}
                      </span>
                    </td>
                    <td className="px-[16px] py-[16px] align-middle min-h-[64px] text-[14px] text-center text-[var(--text-secondary)] font-bold">
                      -
                    </td>
                    <td className="px-[16px] py-[16px] align-middle min-h-[64px] text-center">
                      <button className="border-none bg-[#4F46E5]/10 text-[#4F46E5] font-semibold text-[13px] px-2 py-1.5 rounded cursor-pointer hover:bg-[#4F46E5]/20 transition-all">
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, backdropFilter: "blur(4px)" }}>
          <div className="animate-slide-up" style={{ background: 'var(--bg-card)', padding: 32, borderRadius: 16, width: 400, boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <h3 style={{ margin: '0 0 24px 0', fontSize: 20, fontWeight: 700, color: 'var(--text-primary)' }}>Add New Contact</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "var(--text-tertiary)", marginBottom: 8, letterSpacing: "0.5px" }}>NAME</label>
                <input placeholder="Enter name" value={newContact.name} onChange={(e) => setNewContact({...newContact, name: e.target.value})} style={{ width: "100%", padding: "12px 16px", borderRadius: 8, border: '1px solid var(--border-color)', outline: 'none', background: 'var(--bg-main)', color: 'var(--text-primary)' }} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "var(--text-tertiary)", marginBottom: 8, letterSpacing: "0.5px" }}>EMAIL</label>
                <input placeholder="Enter email" value={newContact.email} onChange={(e) => setNewContact({...newContact, email: e.target.value})} style={{ width: "100%", padding: "12px 16px", borderRadius: 8, border: '1px solid var(--border-color)', outline: 'none', background: 'var(--bg-main)', color: 'var(--text-primary)' }} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "var(--text-tertiary)", marginBottom: 8, letterSpacing: "0.5px" }}>PHONE NUMBER</label>
                <input placeholder="Enter phone" value={newContact.phone} onChange={(e) => setNewContact({...newContact, phone: e.target.value})} style={{ width: "100%", padding: "12px 16px", borderRadius: 8, border: '1px solid var(--border-color)', outline: 'none', background: 'var(--bg-main)', color: 'var(--text-primary)' }} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 32 }}>
              <button onClick={() => setShowModal(false)} style={{ padding: '10px 20px', background: 'transparent', border: '1px solid var(--border-color)', borderRadius: 8, color: 'var(--text-secondary)', cursor: 'pointer', fontWeight: 600 }}>Cancel</button>
              <button onClick={handleAddContact} className="hover-lift" style={{ padding: '10px 20px', background: '#4F46E5', border: 'none', color: '#fff', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}>Save Contact</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
