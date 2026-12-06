import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Shield,
  Plus,
  Search,
  Edit3,
  Trash2,
  Check,
  X,
  UserCheck,
  UserX,
  Lock,
  Unlock,
  History,
  Globe,
} from 'lucide-react';
import api from '../../utils/api';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import PasswordInput from '../PasswordInput';
import { BMS_MODULE_DEFS, PermissionAction } from '../../utils/rbac';

const PERM_ACTIONS: PermissionAction[] = ['view', 'create', 'edit', 'delete', 'approve', 'export'];

export default function UsersRolesSettingsTab() {
  const [subTab, setSubTab] = useState<'users' | 'roles' | 'permissions' | 'portal' | 'history'>('users');
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [portalConfig, setPortalConfig] = useState<any>({
    portalEnabled: true,
    isolateClientRecordsStrict: true,
    allowCompanyProfile: true,
    allowProjects: true,
    allowAssignedTasks: true,
    allowInvoices: true,
    allowPaymentHistory: true,
    allowDocuments: true,
    allowSupportRequests: true,
    require2FAForClients: false,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [toast, setToast] = useState<string | null>(null);

  // Add / Edit User modal
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [uName, setUName] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uPassword, setUPassword] = useState('');
  const [uRole, setURole] = useState('Employee');
  const [uDept, setUDept] = useState('Development');
  const [uStatus, setUStatus] = useState('Active');
  const [uSendInvite, setUSendInvite] = useState(true);

  // Role modal
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<any | null>(null);
  const [rName, setRName] = useState('');
  const [rDesc, setRDesc] = useState('');
  const [rPerms, setRPerms] = useState<Record<string, Record<string, boolean>>>({});
  const [selectedRoleId, setSelectedRoleId] = useState<string>('');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [uRes, rRes, lRes, cpRes] = await Promise.allSettled([
        api.get('/admin/users'),
        api.get('/settings/roles'),
        api.get('/admin/access-logs?limit=40'),
        api.get('/settings/client-portal'),
      ]);
      const uList = uRes.status === 'fulfilled' ? (uRes.value.data?.data || []) : [];
      const rList = rRes.status === 'fulfilled' ? (rRes.value.data?.data || []) : [];
      setUsers(uList);
      setRoles(rList);
      if (lRes.status === 'fulfilled') setAuditLogs(lRes.value.data?.data || []);
      if (cpRes.status === 'fulfilled' && cpRes.value.data?.data) setPortalConfig(cpRes.value.data.data);
      if (rList.length > 0 && !selectedRoleId) setSelectedRoleId(rList[0].id);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const userSummary = useMemo(() => {
    let active = 0, inactive = 0, pending = 0, suspended = 0;
    for (const u of users) {
      const eff = u.status || (u.isActive ? 'Active' : 'Inactive');
      if (eff === 'Active') active += 1;
      else if (eff === 'Inactive') inactive += 1;
      else if (eff === 'Suspended' || eff === 'Locked') suspended += 1;
      if (eff === 'Pending' || u.invitationSent) pending += 1;
    }
    return { total: users.length, active, inactive, pending, suspended };
  }, [users]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const fullName = `${u.firstName || ''} ${u.lastName || ''} ${u.username || ''}`.toLowerCase();
      if (search.trim() && !`${fullName} ${u.email || ''}`.toLowerCase().includes(search.toLowerCase())) return false;
      if (roleFilter !== 'All' && String(u.role || '').toLowerCase() !== roleFilter.toLowerCase()) return false;
      const effStatus = u.status || (u.isActive ? 'Active' : 'Inactive');
      if (statusFilter !== 'All' && effStatus !== statusFilter) return false;
      return true;
    });
  }, [users, search, roleFilter, statusFilter]);

  const activeRoleObj = useMemo(
    () => roles.find((r) => r.id === selectedRoleId) || roles[0] || null,
    [roles, selectedRoleId]
  );

  const openAddUser = () => {
    setEditingUser(null);
    setUName('');
    setUEmail('');
    setUPassword('');
    setURole('Employee');
    setUDept('Development');
    setUStatus('Active');
    setUSendInvite(true);
    setUserModalOpen(true);
  };

  const openEditUser = (u: any) => {
    setEditingUser(u);
    setUName(`${u.firstName || ''} ${u.lastName || ''}`.trim() || u.username || '');
    setUEmail(u.email || '');
    setUPassword('');
    setURole(u.role || 'Employee');
    setUDept(u.department || 'Development');
    setUStatus(u.status || (u.isActive ? 'Active' : 'Inactive'));
    setUserModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const parts = uName.trim().split(/\s+/);
      if (editingUser) {
        await api.put(`/admin/users/${editingUser.id}`, {
          firstName: parts[0] || 'User',
          lastName: parts.slice(1).join(' '),
          role: uRole,
          department: uDept,
          status: uStatus,
          isActive: uStatus === 'Active',
        });
        notify(`Updated user "${uEmail}".`);
      } else {
        await api.post('/admin/users', {
          fullName: uName.trim() || uEmail.split('@')[0],
          email: uEmail.trim(),
          password: uPassword || 'Nexora@2026',
          role: uRole || 'Employee',
          department: uDept,
          status: uSendInvite ? 'Pending' : uStatus || 'Active',
          sendInvitation: uSendInvite,
        });
        notify(uSendInvite ? `Invited user "${uEmail}".` : `Created user "${uEmail}".`);
      }
      window.dispatchEvent(new Event('rbac:updated'));
      setUserModalOpen(false);
      await loadData();
    } catch (err: any) {
      notify(err?.response?.data?.message || 'Unable to save user.');
    }
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rName.trim()) return;
    try {
      if (editingRole) {
        await api.put(`/admin/roles/${editingRole.id}`, { name: rName.trim(), description: rDesc.trim(), permissions: rPerms });
        notify(`Updated role "${rName}".`);
      } else {
        await api.post('/admin/roles', { name: rName.trim(), description: rDesc.trim(), roleType: 'Custom', status: 'Active', permissions: rPerms });
        notify(`Created custom role "${rName}".`);
      }
      window.dispatchEvent(new Event('rbac:updated'));
      setRoleModalOpen(false);
      await loadData();
    } catch (err: any) {
      notify(err?.response?.data?.message || 'Unable to save role.');
    }
  };

  const toggleMatrixCell = async (role: any, mod: string, act: PermissionAction) => {
    const prevMod = role.permissions?.[mod] || {};
    const nextPerms = { ...role.permissions, [mod]: { ...prevMod, [act]: !prevMod[act] } };
    setRoles((prev) => prev.map((r) => (r.id === role.id ? { ...r, permissions: nextPerms } : r)));
    try {
      await api.put(`/admin/roles/${role.id}`, { permissions: nextPerms });
      window.dispatchEvent(new Event('rbac:updated'));
      notify(`Updated "${role.name}" permission: ${mod} → ${act.toUpperCase()}`);
    } catch (err: any) {
      notify(err?.response?.data?.message || 'Permission update rejected.');
      loadData();
    }
  };

  const savePortalConfig = async () => {
    try {
      const res = await api.put('/settings/client-portal', portalConfig);
      setPortalConfig(res.data?.data || portalConfig);
      notify('Client Portal access scopes saved.');
    } catch (err: any) {
      notify(err?.response?.data?.message || 'Failed to update client portal scopes.');
    }
  };

  return (
    <div className="space-y-5 text-xs">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--color-primary)]/40 text-[var(--color-primary)] font-semibold shadow-2xl">
          {toast}
        </div>
      )}

      {/* 5 Live User Summary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Total Users', val: userSummary.total, cls: 'text-[var(--text-primary)]' },
          { label: 'Active Users', val: userSummary.active, cls: 'text-emerald-400' },
          { label: 'Inactive Users', val: userSummary.inactive, cls: 'text-[var(--text-secondary)]' },
          { label: 'Pending Invitations', val: userSummary.pending, cls: 'text-amber-300' },
          { label: 'Suspended / Locked', val: userSummary.suspended, cls: 'text-rose-300' },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-3">
            <div className="text-[11px] text-[var(--text-secondary)]">{s.label}</div>
            <div className={`text-xl font-bold mt-1 ${s.cls}`}>{loading ? '—' : s.val}</div>
          </div>
        ))}
      </div>

      {/* Sub-navigation bar */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'users', label: `Users (${users.length})` },
            { id: 'roles', label: `Roles (${roles.length})` },
            { id: 'permissions', label: 'Permission Matrix' },
            { id: 'portal', label: 'Client Portal Access' },
            { id: 'history', label: 'Access History' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as any)}
              className={`px-3.5 py-2 rounded-xl font-semibold border cursor-pointer transition-all ${subTab === t.id ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/40' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={openAddUser} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] font-semibold cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Add / Invite User
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingRole(null);
              setRName('');
              setRDesc('');
              setRPerms({});
              setRoleModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--color-primary)] font-semibold cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5" /> New Custom Role
          </button>
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-10 text-center text-[var(--text-secondary)]">
          Loading synchronized directory &amp; RBAC configuration...
        </div>
      ) : subTab === 'users' ? (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[var(--text-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or email..." className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
            </div>
            <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
              <option value="All">All Roles</option>
              {roles.map((r) => <option key={r.id} value={r.name}>{r.name}</option>)}
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Pending">Pending</option>
              <option value="Inactive">Inactive</option>
              <option value="Suspended">Suspended</option>
              <option value="Locked">Locked</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-[11px] uppercase text-[var(--text-secondary)] bg-[var(--bg-elevated)]">
                  <th className="py-3 px-3">User</th>
                  <th className="py-3 px-3">Role</th>
                  <th className="py-3 px-3">Last Login</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {filteredUsers.map((u) => {
                  const eff = u.status || (u.isActive ? 'Active' : 'Inactive');
                  return (
                    <tr key={u.id} className="hover:bg-[var(--bg-elevated)]/40">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-[var(--text-primary)]">{`${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email}</div>
                        <div className="text-[11px] text-[var(--text-tertiary)]">{u.email}</div>
                      </td>
                      <td className="py-3 px-3">
                        <select
                          value={roles.find((r) => r.name.toLowerCase() === String(u.role || '').toLowerCase())?.name || u.role}
                          onChange={async (e) => {
                            try {
                              await api.put(`/admin/users/${u.id}`, { role: e.target.value });
                              window.dispatchEvent(new Event('rbac:updated'));
                              notify(`Assigned ${e.target.value} to ${u.email}`);
                              loadData();
                            } catch (err: any) {
                              notify(err?.response?.data?.message || 'Role change blocked.');
                            }
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--color-primary)] font-semibold"
                        >
                          {roles.map((r) => <option key={r.id} value={r.name}>{r.name}</option>)}
                        </select>
                      </td>
                      <td className="py-3 px-3 text-[var(--text-tertiary)]">{u.lastLogin ? new Date(u.lastLogin).toLocaleString() : 'Never'}</td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded font-semibold ${eff === 'Active' ? 'bg-emerald-500/15 text-emerald-400' : eff === 'Suspended' || eff === 'Locked' ? 'bg-rose-500/15 text-rose-300' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'}`}>
                          {eff}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button type="button" onClick={() => openEditUser(u)} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer" title="Edit"><Edit3 className="w-3.5 h-3.5" /></button>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await api.put(`/admin/users/${u.id}`, { status: eff === 'Active' ? 'Inactive' : 'Active', isActive: eff !== 'Active' });
                                loadData();
                              } catch (err: any) {
                                notify(err?.response?.data?.message || 'Status change rejected.');
                              }
                            }}
                            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--color-primary)] cursor-pointer"
                            title={eff === 'Active' ? 'Deactivate' : 'Activate'}
                          >
                            {eff === 'Active' ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                          </button>
                          {eff === 'Locked' ? (
                            <button type="button" onClick={async () => { await api.post(`/admin/users/${u.id}/unlock`, {}); notify('Unlocked user.'); loadData(); }} className="p-1.5 rounded-lg text-emerald-400 cursor-pointer" title="Unlock"><Unlock className="w-3.5 h-3.5" /></button>
                          ) : eff !== 'Suspended' && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await api.put(`/admin/users/${u.id}`, { status: 'Suspended', isActive: false });
                                  notify(`Suspended ${u.email}`);
                                  loadData();
                                } catch (err: any) {
                                  notify(err?.response?.data?.message || 'Cannot suspend account.');
                                }
                              }}
                              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-amber-300 cursor-pointer"
                              title="Suspend"
                            >
                              <Lock className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await api.delete(`/admin/users/${u.id}`);
                                loadData();
                              } catch (err: any) {
                                notify(err?.response?.data?.message || 'Cannot delete user.');
                              }
                            }}
                            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-rose-400 cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : subTab === 'roles' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {roles.map((r) => (
            <div key={r.id} className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[10px] font-bold uppercase">{r.roleType}</span>
                  <span className="text-[11px] text-[var(--text-tertiary)]">{r.userCount ?? 0} users</span>
                </div>
                <div className="text-sm font-bold text-[var(--text-primary)] mt-2">{r.name}</div>
                <p className="text-[11px] text-[var(--text-secondary)] mt-1">{r.description}</p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-[var(--border-color)]">
                <button type="button" onClick={() => { setSelectedRoleId(r.id); setSubTab('permissions'); }} className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--color-primary)] font-semibold cursor-pointer">
                  Matrix
                </button>
                <div className="flex gap-1">
                  <button type="button" onClick={() => { setEditingRole(r); setRName(r.name); setRDesc(r.description || ''); setRPerms(r.permissions || {}); setRoleModalOpen(true); }} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                  {r.roleType !== 'System' && (
                    <button type="button" onClick={async () => { await api.delete(`/admin/roles/${r.id}`); loadData(); }} className="p-1.5 rounded-lg text-rose-400 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : subTab === 'permissions' ? (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
          <div className="p-4 border-b border-[var(--border-color)] bg-[var(--bg-elevated)] flex flex-wrap gap-1.5">
            {roles.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedRoleId(r.id)}
                className={`px-3 py-1.5 rounded-xl font-semibold border cursor-pointer ${activeRoleObj?.id === r.id ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] border-[var(--color-primary)]' : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-color)]'}`}
              >
                {r.name}
              </button>
            ))}
          </div>
          {activeRoleObj && (
            <div className="overflow-x-auto max-h-[480px]">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-[var(--bg-elevated)] border-b border-[var(--border-color)] text-[11px] uppercase text-[var(--text-secondary)]">
                  <tr>
                    <th className="py-3 px-4">BMS Module</th>
                    {PERM_ACTIONS.map((a) => <th key={a} className="py-3 px-3 text-center capitalize">{a}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)]">
                  {BMS_MODULE_DEFS.map((mod) => {
                    const row = activeRoleObj.permissions?.[mod.id] || {};
                    return (
                      <tr key={mod.id} className="hover:bg-[var(--bg-elevated)]/40">
                        <td className="py-2.5 px-4 font-semibold text-[var(--text-primary)]">{mod.id}</td>
                        {PERM_ACTIONS.map((act) => {
                          const applicable = mod.applicableActions.includes(act);
                          const on = Boolean(row[act]);
                          return (
                            <td key={act} className="py-2.5 px-3 text-center">
                              {applicable ? (
                                <button
                                  type="button"
                                  onClick={() => toggleMatrixCell(activeRoleObj, mod.id, act)}
                                  className={`w-6 h-6 rounded-md inline-flex items-center justify-center border cursor-pointer ${on ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-tertiary)]'}`}
                                >
                                  {on ? <Check className="w-3.5 h-3.5" /> : '—'}
                                </button>
                              ) : (
                                <span className="text-[var(--text-tertiary)]/40">·</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : subTab === 'portal' ? (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-color)]">
            <div className="flex items-start gap-3">
              <Globe className="w-5 h-5 text-[var(--color-primary)] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)]">Client Portal Access Controls</h3>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  Strict multi-tenant isolation ensures authenticated Client users only view records belonging to their own company.
                </p>
              </div>
            </div>
            <button type="button" onClick={savePortalConfig} className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer">
              Save Portal Policy
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[
              { key: 'portalEnabled', label: 'Enable Client Portal Access', sub: 'Allow authorized client contacts to sign into scoped portal' },
              { key: 'allowCompanyProfile', label: 'Own Company Profile', sub: 'Read their organization details & billing address' },
              { key: 'allowProjects', label: 'Client Projects', sub: 'View milestones & delivery progress on their projects' },
              { key: 'allowAssignedTasks', label: 'Assigned Review Tasks', sub: 'Inspect client-visible deliverable tasks & sign-offs' },
              { key: 'allowInvoices', label: 'Client Invoices', sub: 'Download GST invoices addressed to their account' },
              { key: 'allowPaymentHistory', label: 'Payment History', sub: 'View receipts & settlements for their invoices' },
              { key: 'allowDocuments', label: 'Shared Documents', sub: 'Download deliverables & project documentation' },
              { key: 'allowSupportRequests', label: 'Support Requests', sub: 'Submit & track ticket/support requests' },
            ].map((item) => {
              const checked = Boolean(portalConfig[item.key]);
              return (
                <label key={item.key} className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer ${checked ? 'bg-emerald-500/10 border-emerald-500/35' : 'bg-[var(--bg-elevated)] border-[var(--border-color)]'}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => setPortalConfig((p: any) => ({ ...p, [item.key]: e.target.checked }))}
                    className="mt-0.5 accent-[var(--color-primary)]"
                  />
                  <div>
                    <div className="font-semibold text-[var(--text-primary)]">{item.label}</div>
                    <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">{item.sub}</div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-2.5">
          <div className="font-bold text-sm text-[var(--text-primary)] flex items-center gap-2"><History className="w-4 h-4 text-[var(--color-primary)]" /> Recent Access &amp; Account History</div>
          {auditLogs.map((l) => (
            <div key={l.id} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between gap-2">
              <div>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold mr-2 ${l.status === 'Denied' ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'}`}>{l.status || 'Allowed'}</span>
                <span className="font-semibold text-[var(--text-primary)]">{l.module} • {l.actionType || l.action}</span>
                <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">{l.details}</div>
              </div>
              <div className="text-right text-[10px] text-[var(--text-tertiary)] shrink-0">
                <div>{l.role}</div>
                <div>{new Date(l.createdAt).toLocaleString()}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit User Modal */}
      {userModalOpen && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setUserModalOpen(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[var(--border-color)] flex items-center justify-between">
                <h2 className="text-sm font-bold text-[var(--text-primary)]">{editingUser ? 'Edit User Account' : 'Add / Invite BMS User'}</h2>
                <button type="button" onClick={() => setUserModalOpen(false)} className="text-[var(--text-secondary)] cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form onSubmit={handleSaveUser} className="p-6 space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Full Name *</label>
                    <input required value={uName} onChange={(e) => setUName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Email *</label>
                    <input required type="email" disabled={Boolean(editingUser)} value={uEmail} onChange={(e) => setUEmail(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] disabled:opacity-65" />
                  </div>
                  {!editingUser && (
                    <div>
                      <label className="block font-semibold text-[var(--text-secondary)] mb-1">Initial Password</label>
                      <PasswordInput value={uPassword} onChange={(e) => setUPassword(e.target.value)} placeholder="Min 8 chars (optional if invited)" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
                    </div>
                  )}
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Assigned Role</label>
                    <select value={uRole} onChange={(e) => setURole(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                      {roles.map((r) => <option key={r.id} value={r.name}>{r.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Department</label>
                    <input value={uDept} onChange={(e) => setUDept(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Status</label>
                    <select value={uStatus} onChange={(e) => setUStatus(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                      <option value="Active">Active</option>
                      <option value="Pending">Pending</option>
                      <option value="Inactive">Inactive</option>
                      <option value="Suspended">Suspended</option>
                    </select>
                  </div>
                </div>
                {!editingUser && (
                  <label className="flex items-center gap-2 cursor-pointer text-[var(--text-secondary)]">
                    <input type="checkbox" checked={uSendInvite} onChange={(e) => setUSendInvite(e.target.checked)} className="accent-[var(--color-primary)]" />
                    Send onboarding invitation link
                  </label>
                )}
                <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
                  <button type="button" onClick={() => setUserModalOpen(false)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer">Cancel</button>
                  <button type="submit" className="px-5 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer">Save User</button>
                </div>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Custom Role Modal */}
      {roleModalOpen && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setRoleModalOpen(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[var(--border-color)] flex items-center justify-between">
                <h2 className="text-sm font-bold text-[var(--text-primary)]">{editingRole ? `Edit Role: ${editingRole.name}` : 'Create Custom Role'}</h2>
                <button type="button" onClick={() => setRoleModalOpen(false)} className="text-[var(--text-secondary)] cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form onSubmit={handleSaveRole} className="p-6 space-y-4">
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Role Name *</label>
                  <input required disabled={editingRole?.roleType === 'System'} value={rName} onChange={(e) => setRName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] disabled:opacity-65" />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Description</label>
                  <textarea rows={2} value={rDesc} onChange={(e) => setRDesc(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
                  <button type="button" onClick={() => setRoleModalOpen(false)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer">Cancel</button>
                  <button type="submit" className="px-5 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer">Save Role</button>
                </div>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
