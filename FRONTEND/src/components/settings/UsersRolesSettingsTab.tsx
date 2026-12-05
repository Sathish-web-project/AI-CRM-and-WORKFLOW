import React, { useEffect, useMemo, useState } from 'react';
import { Users, Shield, Plus, Search, Edit3, Trash2, Check, X, UserCheck, UserX } from 'lucide-react';
import api from '../../utils/api';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';

const PERM_ACTIONS = ['view', 'create', 'edit', 'delete', 'export', 'approve'] as const;
type PermAction = (typeof PERM_ACTIONS)[number];

const MODULES = [
  'Leads', 'Contacts', 'Meetings', 'Tasks', 'Projects',
  'Expenses', 'Invoice', 'Payment', 'Team Management', 'Designation',
  'Roles & Permission', 'Users', 'Settings'
];

export default function UsersRolesSettingsTab() {
  const [subTab, setSubTab] = useState<'users' | 'roles' | 'permissions'>('users');
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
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

  // Role modal
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<any | null>(null);
  const [rName, setRName] = useState('');
  const [rDesc, setRDesc] = useState('');
  const [rPerms, setRPerms] = useState<Record<string, Record<PermAction, boolean>>>({});
  const [selectedRoleId, setSelectedRoleId] = useState<string>('');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [uRes, rRes] = await Promise.all([api.get('/admin/users'), api.get('/settings/roles')]);
      const uList = uRes.data?.data || [];
      const rList = rRes.data?.data || [];
      setUsers(uList);
      setRoles(rList);
      if (rList.length > 0 && !selectedRoleId) {
        setSelectedRoleId(rList[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    setURole('');
    setUDept('Development');
    setUStatus('');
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
          isActive: uStatus === 'Active'
        });
        notify(`Updated ${uEmail}`);
      } else {
        await api.post('/admin/users', {
          fullName: uName.trim() || uEmail.split('@')[0],
          email: uEmail.trim(),
          password: uPassword || 'Nexora@123',
          role: uRole,
          department: uDept,
          status: uStatus
        });
        notify(`Added user ${uEmail}`);
      }
      setUserModalOpen(false);
      loadData();
    } catch (err: any) {
      notify(err?.response?.data?.message || 'Unable to save user');
    }
  };

  const toggleUserActive = async (u: any) => {
    const currentlyActive = (u.status || (u.isActive ? 'Active' : 'Inactive')) === 'Active';
    const nextStatus = currentlyActive ? 'Inactive' : 'Active';
    try {
      await api.put(`/admin/users/${u.id}`, { status: nextStatus, isActive: nextStatus === 'Active' });
      notify(`${u.email} marked ${nextStatus}`);
      loadData();
    } catch (err: any) {
      notify(err?.response?.data?.message || 'Failed to update status');
    }
  };

  const handleDeleteUser = async (u: any) => {
    try {
      await api.delete(`/admin/users/${u.id}`);
      notify(`Deleted ${u.email}`);
      loadData();
    } catch (err: any) {
      notify(err?.response?.data?.message || 'Cannot delete user');
    }
  };

  const openCreateRole = () => {
    setEditingRole(null);
    setRName('');
    setRDesc('');
    const init: Record<string, Record<PermAction, boolean>> = {};
    MODULES.forEach((m) => {
      init[m] = { view: true, create: false, edit: false, delete: false, export: false, approve: false };
    });
    setRPerms(init);
    setRoleModalOpen(true);
  };

  const openEditRoleModal = (role: any) => {
    setEditingRole(role);
    setRName(role.name);
    setRDesc(role.description || '');
    const cloned: Record<string, Record<PermAction, boolean>> = {};
    MODULES.forEach((m) => {
      const p = role.permissions?.[m] || {};
      cloned[m] = {
        view: Boolean(p.view),
        create: Boolean(p.create),
        edit: Boolean(p.edit),
        delete: Boolean(p.delete),
        export: Boolean(p.export),
        approve: Boolean(p.approve)
      };
    });
    setRPerms(cloned);
    setRoleModalOpen(true);
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingRole) {
        await api.put(`/admin/roles/${editingRole.id}`, { name: rName, description: rDesc, permissions: rPerms });
        notify(`Role "${rName}" updated`);
      } else {
        await api.post('/admin/roles', { name: rName, description: rDesc, roleType: 'Custom', permissions: rPerms });
        notify(`Role "${rName}" created`);
      }
      setRoleModalOpen(false);
      loadData();
    } catch (err: any) {
      notify(err?.response?.data?.message || 'Failed to save role');
    }
  };

  const togglePermissionCell = async (role: any, mod: string, act: PermAction) => {
    const prev = role.permissions || {};
    const modPrev = prev[mod] || { view: false, create: false, edit: false, delete: false, export: false, approve: false };
    const updatedPerms = { ...prev, [mod]: { ...modPrev, [act]: !modPrev[act] } };
    setRoles((list) => list.map((r) => (r.id === role.id ? { ...r, permissions: updatedPerms } : r)));
    try {
      await api.put(`/admin/roles/${role.id}`, { permissions: updatedPerms });
    } catch {
      loadData();
    }
  };

  return (
    <div className="space-y-5">
      {toast && (
        <div className="px-4 py-2.5 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/35 text-xs font-medium text-[var(--color-primary)]">
          {toast}
        </div>
      )}

      {/* Sub-navigation */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'users', label: 'Manage Users & Access Control' },
              { id: 'roles', label: 'Manage Roles & Assign' },
              { id: 'permissions', label: 'Role Permissions Matrix' }
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setSubTab(t.id as any)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-all ${ subTab === t.id ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35' : 'bg-[var(--bg-main)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]' }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={openCreateRole}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--color-primary)] text-[var(--color-primary)] text-xs font-semibold bg-transparent hover:bg-[var(--color-primary-soft)] cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" /> Add Role
            </button>
            <button
              onClick={openAddUser}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-semibold border-none cursor-pointer shadow-lg shadow-black/15"
            >
              <Plus className="w-3.5 h-3.5" /> Add New User
            </button>
          </div>
        </div>
      </div>

      {/* MANAGE USERS */}
      {subTab === 'users' && (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search users by name or email..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)]"
              />
            </div>
            <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]">
              <option value="All">All Roles</option>
              {roles.map((r) => <option key={r.id} value={r.name}>{r.name}</option>)}
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]">
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[var(--border-color)]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--bg-main)] text-[var(--text-secondary)] border-b border-[var(--border-color)] uppercase text-[11px]">
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Access Control</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {loading ? (
                  <tr><td colSpan={5} className="py-8 text-center text-[var(--text-secondary)]">Loading users...</td></tr>
                ) : filteredUsers.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-[var(--text-secondary)]">No matching users found.</td></tr>
                ) : filteredUsers.map((u) => {
                  const effStatus = u.status || (u.isActive ? 'Active' : 'Inactive');
                  const isActive = effStatus === 'Active';
                  return (
                    <tr key={u.id} className="hover:bg-[var(--bg-elevated)]/40">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[var(--text-primary)]">{`${u.firstName || ''} ${u.lastName || ''}`.trim() || u.username}</div>
                        <div className="text-[11px] text-[var(--text-tertiary)]">{u.email}</div>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={u.role || 'Employee'}
                          onChange={async (e) => {
                            await api.put(`/admin/users/${u.id}`, { role: e.target.value });
                            notify(`Assigned ${e.target.value} to ${u.email}`);
                            loadData();
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[var(--bg-main)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                        >
                          {roles.map((r) => <option key={r.id} value={r.name}>{r.name}</option>)}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-[var(--text-secondary)]">{u.department || 'General'}</td>
                      <td className="py-3 px-4">
                        <button
                          onClick={() => toggleUserActive(u)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${ isActive ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' : 'bg-rose-500/15 text-rose-300 border-rose-500/30' }`}
                        >
                          {isActive ? <UserCheck className="w-3 h-3" /> : <UserX className="w-3 h-3" />}
                          {effStatus}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button onClick={() => openEditUser(u)} className="p-1.5 rounded-lg text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] bg-transparent border-none cursor-pointer" title="Edit User"><Edit3 className="w-3.5 h-3.5" /></button>
                          <button onClick={() => handleDeleteUser(u)} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-rose-400 bg-transparent border-none cursor-pointer" title="Delete User"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MANAGE ROLES */}
      {subTab === 'roles' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {roles.map((role) => {
            const assignedCount = users.filter((u) => String(u.role || '').toLowerCase() === String(role.name || '').toLowerCase()).length;
            return (
              <div key={role.id} className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="px-2 py-0.5 rounded bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[10px] font-bold uppercase">{role.roleType || 'Role'}</span>
                    <h3 className="text-sm font-bold text-[var(--text-primary)] mt-1.5">{role.name}</h3>
                    <p className="text-xs text-[var(--text-tertiary)] mt-1">{role.description}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => openEditRoleModal(role)} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-transparent border-none cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                    {role.roleType !== 'System' && (
                      <button
                        onClick={async () => {
                          await api.delete(`/admin/roles/${role.id}`);
                          notify(`Deleted role ${role.name}`);
                          loadData();
                        }}
                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-rose-400 bg-transparent border-none cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-[var(--border-color)] text-xs">
                  <span className="text-[var(--text-secondary)] flex items-center gap-1.5"><Users className="w-3.5 h-3.5" /> {assignedCount} Assigned User(s)</span>
                  <button
                    onClick={() => { setSelectedRoleId(role.id); setSubTab('permissions'); }}
                    className="text-[var(--color-primary)] font-semibold bg-transparent border-none cursor-pointer hover:underline"
                  >
                    Configure Permissions →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* PERMISSIONS MATRIX */}
      {subTab === 'permissions' && (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-[var(--text-primary)]">Role Permission Matrix</div>
              <div className="text-xs text-[var(--text-tertiary)]">Click any cell to toggle View, Create, Edit, Delete, Export or Approve access.</div>
            </div>
            <select
              value={selectedRoleId}
              onChange={(e) => setSelectedRoleId(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)]"
            >
              {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </div>

          {activeRoleObj && (
            <div className="overflow-x-auto rounded-xl border border-[var(--border-color)]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[var(--bg-main)] text-[var(--text-secondary)] border-b border-[var(--border-color)] uppercase text-[11px]">
                    <th className="py-3 px-4">Module</th>
                    {PERM_ACTIONS.map((a) => <th key={a} className="py-3 px-3 text-center">{a}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)]">
                  {MODULES.map((mod) => {
                    const mp = activeRoleObj.permissions?.[mod] || {};
                    return (
                      <tr key={mod} className="hover:bg-[var(--bg-elevated)]/40">
                        <td className="py-2.5 px-4 font-semibold text-[var(--text-primary)]">{mod}</td>
                        {PERM_ACTIONS.map((act) => {
                          const enabled = Boolean(mp[act]);
                          return (
                            <td key={act} className="py-2.5 px-3 text-center">
                              <button
                                onClick={() => togglePermissionCell(activeRoleObj, mod, act)}
                                className={`w-7 h-7 rounded-lg inline-flex items-center justify-center border cursor-pointer transition-all ${ enabled ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' : 'bg-[var(--bg-main)] border-[var(--border-color)] text-[var(--text-tertiary)]' }`}
                              >
                                {enabled ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5 opacity-40" />}
                              </button>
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
      )}

      {/* ADD / EDIT USER MODAL */}
      {userModalOpen && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setUserModalOpen(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6">
            <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
              <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)]">
                <h2 className="text-lg font-bold text-[var(--text-primary)]">{editingUser ? 'Edit User' : 'Add New User'}</h2>
                <button onClick={() => setUserModalOpen(false)} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-transparent border-none cursor-pointer"><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleSaveUser} className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Full Name *</label>
                    <input placeholder="Enter full name" required value={uName} onChange={(e) => setUName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Email *</label>
                    <input placeholder="Enter email address" required disabled={Boolean(editingUser)} type="email" value={uEmail} onChange={(e) => setUEmail(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] disabled:opacity-60" />
                  </div>
                </div>
                {!editingUser && (
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Initial Password</label>
                    <input type="password" value={uPassword} onChange={(e) => setUPassword(e.target.value)} placeholder="Enter initial password" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Assign Role</label>
                    <select value={uRole} onChange={(e) => setURole(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                      <option value="">Select role</option>
                      {roles.map((r) => <option key={r.id} value={r.name}>{r.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Department</label>
                    <input placeholder="Enter department" value={uDept} onChange={(e) => setUDept(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Status</label>
                    <select value={uStatus} onChange={(e) => setUStatus(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                      <option value="">Select status</option>
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>
                <div className="flex justify-end gap-3 pt-3 border-t border-[var(--border-color)]">
                  <button type="button" onClick={() => setUserModalOpen(false)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-sm text-[var(--text-secondary)] border-none cursor-pointer">Cancel</button>
                  <button type="submit" className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-sm font-semibold border-none cursor-pointer">Save User</button>
                </div>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* ADD / EDIT ROLE MODAL */}
      {roleModalOpen && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setRoleModalOpen(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6">
            <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
              <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)]">
                <h2 className="text-lg font-bold text-[var(--text-primary)]">{editingRole ? `Edit Role: ${editingRole.name}` : 'Add Custom Role'}</h2>
                <button onClick={() => setRoleModalOpen(false)} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-transparent border-none cursor-pointer"><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleSaveRole} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Role Name *</label>
                  <input placeholder="Enter role name" required value={rName} onChange={(e) => setRName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Description</label>
                  <textarea placeholder="Enter description" rows={2} value={rDesc} onChange={(e) => setRDesc(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                </div>
                <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-4 max-h-64 overflow-y-auto space-y-1.5 text-xs">
                  {MODULES.map((m) => (
                    <div key={m} className="grid grid-cols-7 items-center py-1.5 border-b border-[var(--border-color)] last:border-0">
                      <span className="col-span-1 font-medium text-[var(--text-primary)] truncate pr-2">{m}</span>
                      {PERM_ACTIONS.map((a) => (
                        <label key={a} className="flex items-center justify-center gap-1 cursor-pointer text-[var(--text-secondary)]">
                          <input
                            type="checkbox"
                            checked={Boolean(rPerms[m]?.[a])}
                            onChange={() =>
                              setRPerms((p) => ({
                                ...p,
                                [m]: { ...p[m], [a]: !p[m]?.[a] }
                              }))
                            }
                          />
                          <span className="capitalize text-[10px]">{a}</span>
                        </label>
                      ))}
                    </div>
                  ))}
                </div>
                <div className="flex justify-end gap-3 pt-3 border-t border-[var(--border-color)]">
                  <button type="button" onClick={() => setRoleModalOpen(false)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-sm text-[var(--text-secondary)] border-none cursor-pointer">Cancel</button>
                  <button type="submit" className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-sm font-semibold border-none cursor-pointer">Save Role</button>
                </div>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
