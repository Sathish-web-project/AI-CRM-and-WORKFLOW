import React, { useState, useEffect, useMemo } from 'react';
import ModalPortal from '../components/ModalPortal';
import { Award, Plus, Search, Edit3, Trash2, X, GitBranch, Info } from 'lucide-react';
import api from '../utils/api';

type DesignationTab = 'all' | 'active' | 'inactive';
type LevelOption = 'Junior' | 'Mid-Level' | 'Senior' | 'Lead' | 'Head';

interface DesignationItem {
    id: string;
    designationCode: string;
    name: string;
    department: string;
    description: string;
    reportingTo: string;
    level: LevelOption;
    status: 'Active' | 'Inactive';
    history?: Array<{ action: string; details: string; timestamp: string }>;
}

const DEPARTMENTS = ['Development', 'Design', 'Marketing', 'Sales', 'Finance', 'HR', 'Management', 'Operations'];
const LEVELS: LevelOption[] = ['Junior', 'Mid-Level', 'Senior', 'Lead', 'Head'];

export default function Designations() {
    const [designations, setDesignations] = useState<DesignationItem[]>([]);
    const [employees, setEmployees] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<DesignationTab>('all');
    const [deptFilter, setDeptFilter] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');

    // Form Modal
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editing, setEditing] = useState<DesignationItem | null>(null);
    const [formCode, setFormCode] = useState('');
    const [formName, setFormName] = useState('');
    const [formDept, setFormDept] = useState('Development');
    const [formDesc, setFormDesc] = useState('');
    const [formReportingTo, setFormReportingTo] = useState('Project Manager');
    const [formLevel, setFormLevel] = useState<LevelOption>('Mid-Level');
    const [formStatus, setFormStatus] = useState<'Active' | 'Inactive'>('Active');
    const [toast, setToast] = useState<string | null>(null);

    const showToast = (m: string) => {
        setToast(m);
        setTimeout(() => setToast(null), 3500);
    };

    const loadAll = async () => {
        setLoading(true);
        try {
            const [dRes, eRes] = await Promise.allSettled([api.get('/admin/designations'), api.get('/admin/employees')]);
            if (dRes.status === 'fulfilled' && dRes.value.data?.success) setDesignations(dRes.value.data.data || []);
            if (eRes.status === 'fulfilled' && eRes.value.data?.success) setEmployees(eRes.value.data.data || []);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAll();
    }, []);

    const filtered = useMemo(() => {
        return designations.filter((d) => {
            if (activeTab === 'active' && d.status !== 'Active') return false;
            if (activeTab === 'inactive' && d.status !== 'Inactive') return false;
            if (deptFilter !== 'All' && d.department !== deptFilter) return false;
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                if (!`${d.designationCode} ${d.name} ${d.department} ${d.description}`.toLowerCase().includes(q)) return false;
            }
            return true;
        });
    }, [designations, activeTab, deptFilter, searchQuery]);

    const openCreate = () => {
        setEditing(null);
        setFormCode(`DES-${Math.floor(100 + Math.random() * 900)}`);
        setFormName('');
        setFormDept('Development');
        setFormDesc('');
        setFormReportingTo('Project Manager');
        setFormLevel('Mid-Level');
        setFormStatus('Active');
        setIsFormOpen(true);
    };

    const openEdit = (d: DesignationItem) => {
        setEditing(d);
        setFormCode(d.designationCode);
        setFormName(d.name);
        setFormDept(d.department);
        setFormDesc(d.description);
        setFormReportingTo(d.reportingTo || 'Admin');
        setFormLevel(d.level || 'Mid-Level');
        setFormStatus(d.status);
        setIsFormOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formName.trim()) return;
        const payload = {
            designationCode: formCode,
            name: formName.trim(),
            department: formDept,
            description: formDesc.trim(),
            reportingTo: formReportingTo,
            level: formLevel,
            status: formStatus
        };
        if (editing) {
            await api.put(`/admin/designations/${editing.id}`, payload);
            showToast(`Updated designation "${formName}".`);
        } else {
            await api.post('/admin/designations', payload);
            showToast(`Created designation "${formName}".`);
        }
        setIsFormOpen(false);
        loadAll();
    };

    return (
        <div className="space-y-6 animate-slide-up pb-12">
            {toast && <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-indigo-950/95 border border-indigo-500/40 text-indigo-100 text-xs font-semibold shadow-2xl">{toast}</div>}

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
                        <Award className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-white tracking-tight">Designations & Job Hierarchy</h1>
                        <p className="text-sm text-slate-400">
                            Define organizational job titles, reporting lines, and department levels
                        </p>
                    </div>
                </div>
                <button onClick={openCreate} className="self-start lg:self-auto flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-semibold">
                    <Plus className="w-4 h-4" /> Add Designation
                </button>
            </div>

            <div className="rounded-2xl border border-indigo-500/25 bg-indigo-500/10 p-4 flex items-start gap-3 text-xs text-slate-200">
                <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                <div>
                    <strong>Designation vs Role:</strong> Designation defines an employee&apos;s job title (e.g., <em>Senior Software Developer</em>), whereas <strong>Roles & Permission</strong> defines what CRM modules & actions they can access (e.g., <em>Employee</em> or <em>Manager</em>).
                </div>
            </div>

            <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
                {[
                    { id: 'all' as DesignationTab, label: 'All Designations', count: designations.length },
                    { id: 'active' as DesignationTab, label: 'Active Designations', count: designations.filter((d) => d.status === 'Active').length },
                    { id: 'inactive' as DesignationTab, label: 'Inactive Designations', count: designations.filter((d) => d.status === 'Inactive').length }
                ].map((t) => (
                    <button
                        key={t.id}
                        onClick={() => setActiveTab(t.id)}
                        className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border ${
                            activeTab === t.id ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/40' : 'bg-[#0D1117] text-slate-400 border-white/5 hover:text-white'
                        }`}
                    >
                        <span>{t.label}</span>
                        <span className="px-1.5 py-0.5 rounded bg-white/5 text-[11px]">{t.count}</span>
                    </button>
                ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search designation, ID or department..." className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-xs text-white" />
                </div>
                <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-xs text-slate-200">
                    <option value="All">Department: All</option>
                    {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
            </div>

            {loading ? (
                <div className="rounded-2xl border border-white/10 bg-[#11161F] p-12 text-center text-slate-400">Loading designations...</div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {filtered.map((des) => {
                        const holderCount = employees.filter((e) => e.designation === des.name).length;
                        return (
                            <div key={des.id} className="rounded-2xl border border-white/10 bg-[#11161F] p-5 space-y-3">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <span className="font-mono text-[11px] text-indigo-300">{des.designationCode}</span>
                                        <h3 className="text-base font-bold text-white mt-0.5">{des.name}</h3>
                                        <div className="text-xs text-slate-400">{des.department} • {des.level}</div>
                                    </div>
                                    <span className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${des.status === 'Active' ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' : 'bg-rose-500/15 text-rose-400 border-rose-500/30'}`}>
                                        {des.status}
                                    </span>
                                </div>

                                <p className="text-xs text-slate-300 line-clamp-2">{des.description}</p>

                                <div className="flex items-center justify-between pt-3 border-t border-white/5 text-xs text-slate-400">
                                    <span className="flex items-center gap-1"><GitBranch className="w-3.5 h-3.5 text-purple-400" /> Reports to: <strong className="text-slate-200">{des.reportingTo}</strong></span>
                                    <span>{holderCount} employee(s)</span>
                                </div>

                                <div className="flex justify-end gap-2 pt-1">
                                    <button onClick={() => openEdit(des)} className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-300"><Edit3 className="w-4 h-4" /></button>
                                    <button onClick={async () => { await api.delete(`/admin/designations/${des.id}`); loadAll(); }} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400"><Trash2 className="w-4 h-4" /></button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {isFormOpen && (
                <ModalPortal>
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6">
                        <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#11161F] border border-white/10 shadow-2xl">
                        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[#11161F]/95 backdrop-blur border-b border-white/10">
                            <h2 className="text-lg font-bold text-white">{editing ? 'Edit Designation' : 'Add Designation'}</h2>
                            <button
                                onClick={() => setIsFormOpen(false)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div className="grid grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Designation ID</label>
                                    <input readOnly value={formCode} className="w-full px-3 py-2 rounded-xl bg-[#07090D] border border-white/10 text-sm font-mono text-indigo-300" />
                                </div>
                                <div className="col-span-2">
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Designation Name *</label>
                                    <input required value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="e.g. Technical Lead" className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white" />
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Department</label>
                                    <select value={formDept} onChange={(e) => setFormDept(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white">
                                        {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Level</label>
                                    <select value={formLevel} onChange={(e) => setFormLevel(e.target.value as LevelOption)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white">
                                        {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Status</label>
                                    <select value={formStatus} onChange={(e) => setFormStatus(e.target.value as 'Active' | 'Inactive')} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white">
                                        <option value="Active">Active</option>
                                        <option value="Inactive">Inactive</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-300 mb-1">Reporting To</label>
                                <input value={formReportingTo} onChange={(e) => setFormReportingTo(e.target.value)} placeholder="e.g. Project Manager" className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white" />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-300 mb-1">Description / Responsibilities</label>
                                <textarea rows={3} value={formDesc} onChange={(e) => setFormDesc(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white" />
                            </div>

                            <div className="flex justify-end gap-3 pt-2 border-t border-white/10">
                                <button type="button" onClick={() => setIsFormOpen(false)} className="px-4 py-2 rounded-xl bg-white/5 text-sm text-slate-300">Cancel</button>
                                <button type="submit" className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-sm font-semibold text-white">Save Designation</button>
                            </div>
                        </form>
                        </div>
                    </div>
                </ModalPortal>
            )}
        </div>
    );
}
