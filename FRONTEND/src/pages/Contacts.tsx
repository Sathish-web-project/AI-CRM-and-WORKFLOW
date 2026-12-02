import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import api from '../utils/api';
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal';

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
  const [editingContactId, setEditingContactId] = useState<string | null>(null);
  const [deleteConfirmContact, setDeleteConfirmContact] = useState<any | null>(null);
  const [selectedContact, setSelectedContact] = useState<any | null>(null);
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
      setContactsData((res.data.data || []).map((c: any) => {
        const firstName = c.firstName || c.first_name || '';
        const lastName = c.lastName || c.last_name || '';
        const fullName = c.name || `${firstName} ${lastName}`.trim() || c.email || 'Unknown';
        const rawDate = c.scheduledDate || c.createdAt || c.created_at;
        const formattedDate = rawDate ? new Date(rawDate).toLocaleDateString() : '-';
        return {
          id: c.id,
          name: fullName,
          serviceDomain: c.serviceDomain || c.job_title || c.company || '-',
          message: c.message || c.title || '-',
          email: c.email || '-',
          phone: c.phone || '-',
          status: c.status || 'Active',
          scheduledDate: formattedDate,
          budget: c.budget || '',
          source: c.source || 'BMS',
          documentName: c.documentName || '',
          documentUrl: c.documentUrl ? (c.documentUrl.startsWith('http') ? c.documentUrl : `http://localhost:5001${c.documentUrl}`) : '',
          color: 'var(--color-primary)'
        };
      }));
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
        color: 'var(--color-secondary)'
      })));
    } catch (err) {
      console.error(err);
    }
  };

  const openAddModal = () => {
    setEditingContactId(null);
    setNewContact({ name: '', title: '', company: '', email: '', phone: '', location: '' });
    setShowModal(true);
  };

  const openEditModal = (c: any) => {
    setEditingContactId(c.id);
    setNewContact({
      name: c.name || '',
      title: c.serviceDomain === '-' ? '' : (c.serviceDomain || ''),
      company: '',
      email: c.email === '-' ? '' : (c.email || ''),
      phone: c.phone === '-' ? '' : (c.phone || ''),
      location: ''
    });
    setShowModal(true);
  };

  const handleSaveContact = async () => {
    if (!newContact.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newContact.email)) {
      alert('Please provide a valid name and email address.');
      return;
    }
    try {
      const parts = newContact.name.trim().split(/\s+/);
      const payload = {
        firstName: parts[0],
        lastName: parts.slice(1).join(' '),
        email: newContact.email.trim(),
        phone: newContact.phone.trim() || undefined,
        serviceDomain: newContact.title.trim() || undefined,
      };
      if (editingContactId) {
        await api.put(`/crm/contacts/${editingContactId}`, payload);
      } else {
        await api.post('/crm/contacts', payload);
      }
      fetchContacts();
      setShowModal(false);
      setEditingContactId(null);
      setNewContact({ name: '', title: '', company: '', email: '', phone: '', location: '' });
    } catch (err: any) {
      console.error('Failed to save contact', err);
      alert(err.response?.data?.message || 'Failed to save contact');
    }
  };

  const confirmDeleteContact = async (id: string) => {
    try {
      await api.delete(`/crm/contacts/${id}`);
      setDeleteConfirmContact(null);
      if (selectedContact?.id === id) setSelectedContact(null);
      fetchContacts();
    } catch (err: any) {
      console.error('Failed to delete contact', err);
      alert(err.response?.data?.message || 'Failed to delete contact');
    }
  };

  const filteredContacts = contactsData.filter((c) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (c.name || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.serviceDomain || '').toLowerCase().includes(q) ||
      (c.message || '').toLowerCase().includes(q)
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
                    co.status === 'Churned' ? '#DC2626' : 'var(--color-primary)',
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
    <div className="w-full px-2 md:px-4 pt-2 pb-6 mx-auto flex flex-col gap-4 box-border">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full">
        <div className="flex flex-col">
          <h1 className="m-0 text-2xl font-bold text-[var(--text-primary)] leading-tight">
            Contact Submissions
          </h1>
          <p className="m-0 mt-1 text-xs text-[var(--text-secondary)]">
            {contactsData.length} total entries recorded
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            onClick={openAddModal}
            className="bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] border-none rounded-xl px-4 h-[42px] text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-all shadow-sm"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M12 5v14M5 12h14"/></svg>
            Add New Contact
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col md:flex-row gap-3 items-center w-full">
        <div className="relative flex-1 w-full">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-tertiary)" strokeWidth="2" className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
          </svg>
          <input 
            placeholder="Search contacts by name, email, domain..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-[44px] pl-10 pr-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)] transition-colors"
          />
        </div>
        <button onClick={fetchContacts} className="h-[44px] w-full md:w-[130px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)] transition-all active:scale-95">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 2v6h-6M3 12a9 9 0 0 1 15-6.7L21 8M3 22v-6h6M21 12a9 9 0 0 1-15 6.7L3 16"/></svg>
          Refresh
        </button>
      </div>

      {/* Table Area (Medium Container Box) */}
      <div className="w-full bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] flex flex-col shadow-sm overflow-hidden">
        <div className="w-full overflow-x-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
          <table className="w-full text-left border-collapse" style={{ borderSpacing: 0 }}>
            <thead>
              <tr className="bg-[var(--color-primary)] text-[var(--text-on-primary)] text-[11px] font-bold tracking-[0.03em] uppercase border-b border-[var(--border-color)]">
                <th className="h-[48px] px-3 py-0 align-middle text-left whitespace-nowrap">NAME</th>
                <th className="h-[48px] px-3 py-0 align-middle text-left whitespace-nowrap">EMAIL</th>
                <th className="h-[48px] px-3 py-0 align-middle text-left whitespace-nowrap">MOBILE</th>
                <th className="h-[48px] px-3 py-0 align-middle text-left whitespace-nowrap">SERVICE / DOMAIN</th>
                <th className="h-[48px] px-3 py-0 align-middle text-left whitespace-nowrap">MESSAGE</th>
                <th className="h-[48px] px-3 py-0 align-middle text-left whitespace-nowrap">SCHEDULED DATE</th>
                <th className="h-[48px] px-3 py-0 align-middle text-center whitespace-nowrap">STATUS</th>
                <th className="h-[48px] px-3 py-0 align-middle text-center whitespace-nowrap">ACTIONS</th>
              </tr>
            </thead>
            {filteredContacts.length > 0 && (
              <tbody>
                {filteredContacts.map((c, i) => (
                  <tr 
                    key={c.id || i}
                    onClick={() => setSelectedContact(c)}
                    className="border-b border-[var(--border-color)] hover:bg-[var(--hover-bg)] cursor-pointer transition-colors duration-200"
                  >
                    <td className="px-3 py-3 align-middle text-xs text-[var(--text-primary)] font-semibold whitespace-nowrap max-w-[140px] truncate" title={c.name}>
                      {c.name}
                    </td>
                    <td className="px-3 py-3 align-middle text-xs text-[var(--text-secondary)] whitespace-nowrap max-w-[160px] truncate" title={c.email}>
                      {c.email}
                    </td>
                    <td className="px-3 py-3 align-middle text-xs text-[var(--text-secondary)] whitespace-nowrap">
                      {c.phone || "-"}
                    </td>
                    <td className="px-3 py-3 align-middle text-xs text-[var(--text-primary)] max-w-[160px] truncate" title={c.serviceDomain}>
                      {c.serviceDomain || "-"}
                    </td>
                    <td className="px-3 py-3 align-middle text-xs text-[var(--text-secondary)] max-w-[200px]" title={c.message}>
                      <div className="line-clamp-2">
                        {c.message || "-"}
                      </div>
                    </td>
                    <td className="px-3 py-3 align-middle text-xs text-[var(--text-secondary)] whitespace-nowrap">
                      {c.scheduledDate || "-"}
                    </td>
                    <td className="px-3 py-3 align-middle text-center">
                      <span className="inline-flex items-center justify-center min-w-[60px] h-[24px] px-2 rounded-md text-[11px] font-semibold bg-[var(--hover-bg)] text-[var(--color-primary)]">
                        {c.status}
                      </span>
                    </td>
                    <td className="px-3 py-3 align-middle text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditModal(c);
                          }}
                          className="border-none bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold text-[11px] px-2.5 py-1 rounded cursor-pointer hover:bg-[var(--color-primary-soft)] transition-all"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteConfirmContact(c);
                          }}
                          className="border-none bg-[#EF4444]/10 text-[#EF4444] font-semibold text-[11px] px-2.5 py-1 rounded cursor-pointer hover:bg-[#EF4444]/20 transition-all"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>

        {filteredContacts.length === 0 && (
          <div className="w-full py-12 px-6 flex flex-col items-center justify-center text-center">
            <div className="w-12 h-12 rounded-xl bg-[var(--color-primary-soft)] flex items-center justify-center mb-3 shadow-[inset_0_0_0_2px_rgba(79,70,229,0.12)]">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6366F1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline>
              </svg>
            </div>
            <h3 className="m-0 text-base font-bold text-[var(--text-primary)]">
              No Contact Submissions Found
            </h3>
            <p className="m-0 mt-1.5 text-xs text-[var(--text-secondary)] max-w-[300px] leading-relaxed">
              There are currently no contact submissions matching your criteria.
            </p>
          </div>
        )}
      </div>

      {/* VIEW CONTACT DETAILS MODAL */}
      {selectedContact && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setSelectedContact(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6">
            <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
              <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)]">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] flex items-center justify-center text-sm font-bold">
                    {(selectedContact.name || 'C').charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[var(--text-primary)] m-0">{selectedContact.name}</h2>
                    <p className="text-xs text-[var(--text-secondary)] m-0">{selectedContact.source || 'Contact Submission'} • {selectedContact.status}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedContact(null)}
                  className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)] bg-transparent border-none cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                    <div className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-1">Email</div>
                    <div className="text-sm text-[var(--text-primary)] font-medium break-all">{selectedContact.email || '-'}</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                    <div className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-1">Mobile</div>
                    <div className="text-sm text-[var(--text-primary)] font-medium">{selectedContact.phone || '-'}</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                    <div className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-1">Service / Domain</div>
                    <div className="text-sm text-[var(--color-primary)] font-semibold">{selectedContact.serviceDomain || '-'}</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                    <div className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-1">Scheduled Date</div>
                    <div className="text-sm text-[var(--text-primary)] font-medium">{selectedContact.scheduledDate || '-'}</div>
                  </div>
                </div>

                {selectedContact.budget && (
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                    <div className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-1">Budget</div>
                    <div className="text-sm text-[var(--text-primary)] font-semibold">{selectedContact.budget}</div>
                  </div>
                )}

                <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                  <div className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">Message / Lead Description</div>
                  <div className="text-sm text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap">{selectedContact.message || '-'}</div>
                </div>

                {selectedContact.documentUrl && (
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">Requirement Document</div>
                      <div className="text-xs text-[var(--text-primary)] font-medium mt-0.5">{selectedContact.documentName || 'Attachment'}</div>
                    </div>
                    <a
                      href={selectedContact.documentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold no-underline"
                    >
                      Open Document
                    </a>
                  </div>
                )}

                <div className="flex justify-end pt-3 border-t border-[var(--border-color)]">
                  <button
                    type="button"
                    onClick={() => setSelectedContact(null)}
                    className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--hover-bg)] text-xs font-semibold text-[var(--text-primary)] border-none cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {deleteConfirmContact && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setDeleteConfirmContact(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4">
              <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Delete Contact?</h3>
              <p className="text-xs text-[var(--text-secondary)] m-0 leading-relaxed">
                Are you sure you want to delete <strong>{deleteConfirmContact.name}</strong>? This action cannot be undone.
              </p>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmContact(null)}
                  className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-secondary)] border-none cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => confirmDeleteContact(deleteConfirmContact.id)}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white border-none cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {showModal && (
        <ModalPortal>
          <div {...backdropCloseProps(() => { setShowModal(false); setEditingContactId(null); })} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6">
            <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
              <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)]">
                <h2 className="text-lg font-bold text-[var(--text-primary)] m-0">{editingContactId ? 'Edit Contact' : 'Add Contact'}</h2>
                <button
                  type="button"
                  onClick={() => { setShowModal(false); setEditingContactId(null); }}
                  className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)] bg-transparent border-none cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">NAME *</label>
                  <input placeholder="Enter name" value={newContact.name} onChange={(e) => setNewContact({...newContact, name: e.target.value})} className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)]" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">EMAIL *</label>
                  <input placeholder="Enter email" value={newContact.email} onChange={(e) => setNewContact({...newContact, email: e.target.value})} className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)]" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">PHONE NUMBER</label>
                  <input placeholder="Enter phone" value={newContact.phone} onChange={(e) => setNewContact({...newContact, phone: e.target.value})} className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)]" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">SERVICE / DOMAIN</label>
                  <input placeholder="e.g. Healthcare Websites" value={newContact.title} onChange={(e) => setNewContact({...newContact, title: e.target.value})} className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)]" />
                </div>
                <div className="flex justify-end gap-3 pt-3 border-t border-[var(--border-color)]">
                  <button type="button" onClick={() => { setShowModal(false); setEditingContactId(null); }} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-sm text-[var(--text-secondary)] border-none cursor-pointer">Cancel</button>
                  <button type="button" onClick={handleSaveContact} className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-sm font-semibold border-none cursor-pointer">{editingContactId ? 'Update Contact' : 'Save Contact'}</button>
                </div>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  )
}
