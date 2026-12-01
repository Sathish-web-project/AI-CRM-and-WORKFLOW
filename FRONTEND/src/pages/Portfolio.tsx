import React, { useState, useEffect, useMemo, useRef } from 'react';
import ModalPortal from '../components/ModalPortal';
import {
    FolderKanban,
    Plus,
    Search,
    Sparkles,
    Star,
    ExternalLink,
    Code2,
    X,
    Edit3,
    Trash2,
    Upload,
    Info,
    Globe
} from 'lucide-react';
import api from '../utils/api';
import { resolveMediaUrl } from '../utils/rbac';

type PortfolioTab = 'all' | 'published' | 'draft' | 'featured' | 'archived' | 'categories';
type PortfolioCategory = 'Web' | 'Mobile App' | 'AI' | 'IoT' | 'Design';
type PortfolioStatus = 'Draft' | 'Published' | 'Archived';

interface PortfolioItem {
    id: string;
    portfolioCode: string;
    title: string;
    clientName: string;
    category: PortfolioCategory;
    thumbnail?: string;
    gallery?: string[];
    description: string;
    problemStatement: string;
    solution: string;
    technologies: string[];
    projectUrl?: string;
    githubUrl?: string;
    completionDate: string;
    featured: boolean;
    status: PortfolioStatus;
    seoTitle?: string;
    seoDescription?: string;
    caseStudy?: string;
}

const CATEGORIES: PortfolioCategory[] = ['Web', 'Mobile App', 'AI', 'IoT', 'Design'];
const TECH_PRESETS = ['React', 'Node.js', 'Next.js', 'Python', 'TypeScript', 'Flutter', 'PostgreSQL', 'OpenAI'];

const toDateInput = (d = new Date()) => d.toISOString().slice(0, 10);

export default function Portfolio() {
    const [items, setItems] = useState<PortfolioItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<PortfolioTab>('all');
    const [catFilter, setCatFilter] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [detailItem, setDetailItem] = useState<PortfolioItem | null>(null);

    // Form Modal
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editing, setEditing] = useState<PortfolioItem | null>(null);
    const [formCode, setFormCode] = useState('');
    const [formTitle, setFormTitle] = useState('');
    const [formClient, setFormClient] = useState('');
    const [formCategory, setFormCategory] = useState<PortfolioCategory>('Web');
    const [formDesc, setFormDesc] = useState('');
    const [formProblem, setFormProblem] = useState('');
    const [formSolution, setFormSolution] = useState('');
    const [formTech, setFormTech] = useState<string[]>(['React', 'Node.js']);
    const [formProjectUrl, setFormProjectUrl] = useState('');
    const [formGithubUrl, setFormGithubUrl] = useState('');
    const [formCompletionDate, setFormCompletionDate] = useState(toDateInput());
    const [formFeatured, setFormFeatured] = useState(false);
    const [formStatus, setFormStatus] = useState<PortfolioStatus>('Published');
    const [formSeoTitle, setFormSeoTitle] = useState('');
    const [formSeoDesc, setFormSeoDesc] = useState('');
    const [formCaseStudy, setFormCaseStudy] = useState('');
    const [pendingFiles, setPendingFiles] = useState<File[]>([]);
    const [aiBusy, setAiBusy] = useState(false);
    const fileRef = useRef<HTMLInputElement | null>(null);

    const [toast, setToast] = useState<string | null>(null);
    const showToast = (m: string) => {
        setToast(m);
        setTimeout(() => setToast(null), 3500);
    };

    const loadAll = async () => {
        setLoading(true);
        try {
            const res = await api.get('/modules/portfolio');
            setItems(res.data?.data || []);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAll();
    }, []);

    const filtered = useMemo(() => {
        return items.filter((it) => {
            if (activeTab === 'published' && it.status !== 'Published') return false;
            if (activeTab === 'draft' && it.status !== 'Draft') return false;
            if (activeTab === 'featured' && !it.featured) return false;
            if (activeTab === 'archived' && it.status !== 'Archived') return false;
            if (catFilter !== 'All' && it.category !== catFilter) return false;
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                if (!`${it.portfolioCode} ${it.title} ${it.clientName} ${it.description} ${(it.technologies || []).join(' ')}`.toLowerCase().includes(q)) return false;
            }
            return true;
        });
    }, [items, activeTab, catFilter, searchQuery]);

    const openCreate = () => {
        setEditing(null);
        setFormCode(`PTF-${Math.floor(100 + Math.random() * 900)}`);
        setFormTitle('');
        setFormClient('');
        setFormCategory('Web');
        setFormDesc('');
        setFormProblem('');
        setFormSolution('');
        setFormTech(['React', 'Node.js']);
        setFormProjectUrl('');
        setFormGithubUrl('');
        setFormCompletionDate(toDateInput());
        setFormFeatured(false);
        setFormStatus('Published');
        setFormSeoTitle('');
        setFormSeoDesc('');
        setFormCaseStudy('');
        setPendingFiles([]);
        setIsFormOpen(true);
    };

    const openEdit = (it: PortfolioItem) => {
        setEditing(it);
        setFormCode(it.portfolioCode);
        setFormTitle(it.title);
        setFormClient(it.clientName);
        setFormCategory(it.category);
        setFormDesc(it.description || '');
        setFormProblem(it.problemStatement || '');
        setFormSolution(it.solution || '');
        setFormTech(it.technologies || []);
        setFormProjectUrl(it.projectUrl || '');
        setFormGithubUrl(it.githubUrl || '');
        setFormCompletionDate(it.completionDate || toDateInput());
        setFormFeatured(Boolean(it.featured));
        setFormStatus(it.status);
        setFormSeoTitle(it.seoTitle || '');
        setFormSeoDesc(it.seoDescription || '');
        setFormCaseStudy(it.caseStudy || '');
        setPendingFiles([]);
        setIsFormOpen(true);
    };

    const handleAIGenerate = async () => {
        setAiBusy(true);
        try {
            const res = await api.post('/modules/portfolio/ai-assist', {
                title: formTitle || 'Enterprise Portal',
                clientName: formClient || 'Partner Client',
                technologies: formTech,
                problemStatement: formProblem
            });
            const d = res.data?.data;
            if (d) {
                if (d.category && CATEGORIES.includes(d.category)) setFormCategory(d.category);
                setFormDesc(d.description || formDesc);
                setFormSolution(d.solution || formSolution);
                setFormCaseStudy(d.caseStudy || formCaseStudy);
                if (!formSeoTitle) setFormSeoTitle(`${formTitle || 'Case Study'} | NEXORA Portfolio`);
                if (!formSeoDesc) setFormSeoDesc(d.description || '');
                showToast('AI generated description, categorization, solution & case study!');
            }
        } finally {
            setAiBusy(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formTitle.trim()) return;
        const payload = {
            portfolioCode: formCode,
            title: formTitle.trim(),
            clientName: formClient.trim(),
            category: formCategory,
            description: formDesc.trim(),
            problemStatement: formProblem.trim(),
            solution: formSolution.trim(),
            technologies: formTech,
            projectUrl: formProjectUrl.trim(),
            githubUrl: formGithubUrl.trim(),
            completionDate: formCompletionDate,
            featured: formFeatured,
            status: formStatus,
            seoTitle: formSeoTitle.trim(),
            seoDescription: formSeoDesc.trim(),
            caseStudy: formCaseStudy.trim()
        };
        let saved: any;
        if (editing) {
            const res = await api.put(`/modules/portfolio/${editing.id}`, payload);
            saved = res.data?.data;
            showToast(`Updated showcase "${formTitle}".`);
        } else {
            const res = await api.post('/modules/portfolio', payload);
            saved = res.data?.data;
            showToast(`Added "${formTitle}" to Portfolio.`);
        }
        if (pendingFiles.length > 0 && saved?.id) {
            const fd = new FormData();
            pendingFiles.forEach((f) => fd.append('files', f));
            await api.post(`/modules/portfolio/${saved.id}/media`, fd, { headers: { 'Content-Type': undefined } });
        }
        setIsFormOpen(false);
        loadAll();
    };

    const tabs: Array<{ id: PortfolioTab; label: string }> = [
        { id: 'all', label: `All Portfolio (${items.length})` },
        { id: 'published', label: `Published (${items.filter((i) => i.status === 'Published').length})` },
        { id: 'draft', label: `Drafts (${items.filter((i) => i.status === 'Draft').length})` },
        { id: 'featured', label: `Featured (${items.filter((i) => i.featured).length})` },
        { id: 'archived', label: `Archived (${items.filter((i) => i.status === 'Archived').length})` },
        { id: 'categories', label: 'Portfolio Categories' }
    ];

    return (
        <div className="space-y-6 animate-slide-up pb-12">
            {toast && <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-indigo-950/95 border border-indigo-500/40 text-indigo-100 text-xs font-semibold shadow-2xl">{toast}</div>}

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
                        <FolderKanban className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-white tracking-tight">Company Portfolio Showcase</h1>
                        <p className="text-sm text-slate-400">
                            External showcase of delivered work, case studies, live URLs & AI summaries
                        </p>
                    </div>
                </div>
                <button onClick={openCreate} className="self-start lg:self-auto flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-semibold">
                    <Plus className="w-4 h-4" /> Add Portfolio Project
                </button>
            </div>

            <div className="rounded-2xl border border-indigo-500/25 bg-indigo-500/10 p-4 flex items-start gap-3 text-xs text-slate-200">
                <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                <div>
                    <strong>Projects vs Portfolio:</strong> <em>Projects</em> manages internal teams, tasks, deadlines & budgets; <em>Portfolio</em> showcases completed, approved achievements externally with live demos and case studies.
                </div>
            </div>

            <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
                {tabs.map((t) => (
                    <button key={t.id} onClick={() => setActiveTab(t.id)} className={`px-3.5 py-2 rounded-xl text-xs font-semibold border ${activeTab === t.id ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/40' : 'bg-[#0D1117] text-slate-400 border-white/5 hover:text-white'}`}>
                        {t.label}
                    </button>
                ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search portfolio title, client, technologies..." className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-xs text-white" />
                </div>
                <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-xs text-slate-200">
                    <option value="All">Category: All</option>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
            </div>

            {loading ? (
                <div className="rounded-2xl border border-white/10 bg-[#11161F] p-12 text-center text-slate-400">Loading portfolio...</div>
            ) : activeTab === 'categories' ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {CATEGORIES.map((c) => (
                        <div key={c} className="rounded-2xl border border-white/10 bg-[#11161F] p-5">
                            <h3 className="text-sm font-bold text-white">{c}</h3>
                            <p className="text-xs text-indigo-300 mt-1">{items.filter((i) => i.category === c).length} showcased projects</p>
                        </div>
                    ))}
                </div>
            ) : filtered.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-[#11161F]/60 p-12 text-center text-slate-400 text-sm">
                    No portfolio showcases yet. Click "Add Portfolio Project" to publish completed client work.
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {filtered.map((item) => (
                        <div key={item.id} onClick={() => setDetailItem(item)} className="cursor-pointer rounded-2xl border border-white/10 bg-[#11161F] overflow-hidden hover:border-indigo-500/45 transition-all flex flex-col justify-between">
                            {item.thumbnail && <img src={resolveMediaUrl(item.thumbnail)} alt={item.title} className="h-40 w-full object-cover border-b border-white/10" />}
                            <div className="p-5 space-y-3 flex-1">
                                <div className="flex justify-between items-center">
                                    <span className="font-mono text-[11px] text-indigo-300">{item.portfolioCode} • {item.category}</span>
                                    <div className="flex items-center gap-1.5">
                                        {item.featured && <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />}
                                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${item.status === 'Published' ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30' : 'bg-slate-500/15 text-slate-300 border-slate-500/30'}`}>
                                            {item.status}
                                        </span>
                                    </div>
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-white">{item.title}</h3>
                                    <p className="text-xs text-slate-400">Client: {item.clientName || 'Enterprise'}</p>
                                </div>
                                <p className="text-xs text-slate-300 line-clamp-2">{item.description}</p>
                                <div className="flex flex-wrap gap-1.5">
                                    {(item.technologies || []).slice(0, 4).map((t) => (
                                        <span key={t} className="px-2 py-0.5 rounded bg-[#0D1117] text-[10px] text-slate-300">{t}</span>
                                    ))}
                                </div>
                            </div>
                            <div className="px-5 py-3 border-t border-white/5 flex justify-between items-center text-xs" onClick={(e) => e.stopPropagation()}>
                                <button
                                    onClick={async () => {
                                        const nextStatus = item.status === 'Published' ? 'Draft' : 'Published';
                                        await api.put(`/modules/portfolio/${item.id}`, { status: nextStatus });
                                        loadAll();
                                    }}
                                    className="px-2.5 py-1 rounded bg-white/5 text-indigo-300 hover:bg-white/10"
                                >
                                    {item.status === 'Published' ? 'Unpublish' : 'Publish'}
                                </button>
                                <div className="flex gap-1.5">
                                    {item.projectUrl && <a href={item.projectUrl} target="_blank" rel="noreferrer" className="p-1.5 text-sky-400"><ExternalLink className="w-4 h-4" /></a>}
                                    {item.githubUrl && <a href={item.githubUrl} target="_blank" rel="noreferrer" className="p-1.5 text-slate-300"><Code2 className="w-4 h-4" /></a>}
                                    <button onClick={() => openEdit(item)} className="p-1.5 text-slate-400 hover:text-white"><Edit3 className="w-4 h-4" /></button>
                                    <button onClick={async () => { await api.delete(`/modules/portfolio/${item.id}`); loadAll(); }} className="p-1.5 text-slate-400 hover:text-rose-400"><Trash2 className="w-4 h-4" /></button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* ADD / EDIT MODAL */}
            {isFormOpen && (
                <ModalPortal>
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6">
                        <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#11161F] border border-white/10 shadow-2xl">
                        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[#11161F]/95 backdrop-blur border-b border-white/10">
                            <h2 className="text-lg font-bold text-white">{editing ? 'Edit Portfolio' : 'Add Portfolio'}</h2>
                            <button
                                onClick={() => setIsFormOpen(false)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Portfolio ID</label>
                                    <input readOnly value={formCode} className="w-full px-3 py-2 rounded-xl bg-[#07090D] border border-white/10 text-sm font-mono text-indigo-300" />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Project Title *</label>
                                    <input required value={formTitle} onChange={(e) => setFormTitle(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white" />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Client Name</label>
                                    <input value={formClient} onChange={(e) => setFormClient(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Category</label>
                                    <select value={formCategory} onChange={(e) => setFormCategory(e.target.value as PortfolioCategory)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white">
                                        {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Status</label>
                                    <select value={formStatus} onChange={(e) => setFormStatus(e.target.value as PortfolioStatus)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white">
                                        <option value="Published">Published</option>
                                        <option value="Draft">Draft</option>
                                        <option value="Archived">Archived</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Completion Date</label>
                                    <input type="date" value={formCompletionDate} onChange={(e) => setFormCompletionDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white" />
                                </div>
                            </div>

                            <div className="flex justify-between items-center">
                                <span className="text-xs font-semibold text-slate-300">Project Narrative & AI Case Study</span>
                                <button type="button" onClick={handleAIGenerate} disabled={aiBusy} className="flex items-center gap-1 px-3 py-1 rounded-lg bg-purple-600/20 text-purple-300 border border-purple-500/30 text-xs font-semibold">
                                    <Sparkles className="w-3.5 h-3.5" /> {aiBusy ? 'Generating...' : 'AI Generate Description & Case Study'}
                                </button>
                            </div>
                            <textarea rows={2} value={formDesc} onChange={(e) => setFormDesc(e.target.value)} placeholder="Project Description..." className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-xs text-white" />
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <textarea rows={2} value={formProblem} onChange={(e) => setFormProblem(e.target.value)} placeholder="Problem Statement (Client challenge)..." className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-xs text-white" />
                                <textarea rows={2} value={formSolution} onChange={(e) => setFormSolution(e.target.value)} placeholder="Solution & Architecture..." className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-xs text-white" />
                            </div>
                            <textarea rows={3} value={formCaseStudy} onChange={(e) => setFormCaseStudy(e.target.value)} placeholder="Detailed Case Study / Outcomes..." className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-xs text-white" />

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <input value={formProjectUrl} onChange={(e) => setFormProjectUrl(e.target.value)} placeholder="Live Project URL (https://...)" className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-xs text-white" />
                                <input value={formGithubUrl} onChange={(e) => setFormGithubUrl(e.target.value)} placeholder="GitHub Repository URL (optional)" className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-xs text-white" />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <input value={formSeoTitle} onChange={(e) => setFormSeoTitle(e.target.value)} placeholder="SEO Meta Title" className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-xs text-white" />
                                <input value={formSeoDesc} onChange={(e) => setFormSeoDesc(e.target.value)} placeholder="SEO Meta Description" className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-xs text-white" />
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {TECH_PRESETS.map((t) => {
                                    const active = formTech.includes(t);
                                    return (
                                        <button type="button" key={t} onClick={() => setFormTech((p) => (active ? p.filter((x) => x !== t) : [...p, t]))} className={`px-2.5 py-1 rounded-lg text-xs border ${active ? 'bg-indigo-600/25 border-indigo-500 text-indigo-200' : 'bg-[#0D1117] border-white/10 text-slate-400'}`}>
                                            {t}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="flex items-center justify-between p-3 rounded-xl bg-[#0D1117] border border-white/10">
                                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                                    <input type="checkbox" checked={formFeatured} onChange={(e) => setFormFeatured(e.target.checked)} />
                                    Featured Project
                                </label>
                                <button type="button" onClick={() => fileRef.current?.click()} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 text-xs text-slate-200 border border-white/10">
                                    <Upload className="w-3.5 h-3.5" /> Thumbnail & Gallery ({pendingFiles.length} queued)
                                </button>
                                <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => e.target.files && setPendingFiles(Array.from(e.target.files))} />
                            </div>

                            <div className="flex justify-end gap-3 pt-2 border-t border-white/10">
                                <button type="button" onClick={() => setIsFormOpen(false)} className="px-4 py-2 rounded-xl bg-white/5 text-sm text-slate-300">Cancel</button>
                                <button type="submit" className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-sm font-semibold text-white">Save Portfolio</button>
                            </div>
                        </form>
                        </div>
                    </div>
                </ModalPortal>
            )}

            {/* DETAIL SHOWCASE MODAL */}
            {detailItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                    <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#11161F] border border-white/10 p-6 space-y-4">
                        <div className="flex justify-between items-start">
                            <div>
                                <span className="font-mono text-xs text-indigo-400">{detailItem.portfolioCode} • {detailItem.category}</span>
                                <h2 className="text-xl font-bold text-white">{detailItem.title}</h2>
                                <p className="text-xs text-slate-400">Client: {detailItem.clientName} • Completed: {detailItem.completionDate}</p>
                            </div>
                            <button onClick={() => setDetailItem(null)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
                        </div>
                        {(detailItem.gallery || []).length > 0 && (
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                {(detailItem.gallery || []).map((url, idx) => (
                                    <img key={idx} src={resolveMediaUrl(url)} alt="" className="h-28 w-full object-cover rounded-xl border border-white/10" />
                                ))}
                            </div>
                        )}
                        <div className="space-y-3 text-xs text-slate-300">
                            <div><strong className="text-white block">Problem Statement</strong>{detailItem.problemStatement || '—'}</div>
                            <div><strong className="text-white block">Solution</strong>{detailItem.solution || '—'}</div>
                            {detailItem.caseStudy && <div className="p-3 rounded-xl bg-[#0D1117] border border-white/10 whitespace-pre-wrap">{detailItem.caseStudy}</div>}
                            {detailItem.seoTitle && (
                                <div className="flex items-center gap-1.5 text-slate-400"><Globe className="w-3.5 h-3.5" /> SEO: {detailItem.seoTitle}</div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
