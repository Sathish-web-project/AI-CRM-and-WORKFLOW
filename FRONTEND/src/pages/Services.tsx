import React, { useState, useEffect, useMemo, useRef } from 'react';
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal';
import {
    Briefcase,
    Plus,
    Search,
    Sparkles,
    Star,
    Clock,
    Check,
    X,
    Edit3,
    Trash2,
    Upload,
    GitCompare,
    Send
} from 'lucide-react';
import api from '../utils/api';
import { formatINR, resolveMediaUrl } from '../utils/rbac';

type ServiceTab = 'all' | 'active' | 'inactive' | 'featured' | 'categories' | 'pricing';
type PricingModel = 'Fixed' | 'Hourly' | 'Custom Quote';

interface ServiceItem {
    id: string;
    serviceCode: string;
    name: string;
    category: string;
    image?: string;
    shortDescription: string;
    detailedDescription: string;
    technologies: string[];
    pricingModel: PricingModel;
    startingPrice: number;
    estimatedDuration: string;
    features: string[];
    status: 'Active' | 'Inactive';
    featured: boolean;
}

const SERVICE_CATEGORIES = [
    'Website Development',
    'Full-Stack Applications',
    'UI/UX Design',
    'E-Commerce',
    'AI Web Applications',
    'Business Solutions',
    'App Development',
    'Digital Marketing',
    'AI Solutions'
];
const PRICING_MODELS: PricingModel[] = ['Fixed', 'Hourly', 'Custom Quote'];
const TECH_PRESETS = ['React', 'Node.js', 'Java', 'Python', 'TypeScript', 'Next.js', 'Flutter', 'PostgreSQL', 'OpenAI'];

export default function Services() {
    const [services, setServices] = useState<ServiceItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<ServiceTab>('all');
    const [categoryFilter, setCategoryFilter] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [compareIds, setCompareIds] = useState<string[]>([]);
    const [showCompare, setShowCompare] = useState(false);

    // AI Assistant Drawer/Modal
    const [aiRequirement, setAiRequirement] = useState('');
    const [aiOutput, setAiOutput] = useState('');
    const [aiLoading, setAiLoading] = useState(false);

    // Service Enquiry Modal
    const [enquiryService, setEnquiryService] = useState<ServiceItem | null>(null);
    const [enqClientName, setEnqClientName] = useState('');
    const [enqEmail, setEnqEmail] = useState('');
    const [enqNotes, setEnqNotes] = useState('');

    // Form Modal
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editing, setEditing] = useState<ServiceItem | null>(null);
    const [formCode, setFormCode] = useState('');
    const [formName, setFormName] = useState('');
    const [formCategory, setFormCategory] = useState(SERVICE_CATEGORIES[0]);
    const [formShortDesc, setFormShortDesc] = useState('');
    const [formDetailDesc, setFormDetailDesc] = useState('');
    const [formTech, setFormTech] = useState<string[]>(['React', 'Node.js']);
    const [formPricingModel, setFormPricingModel] = useState<PricingModel>('Fixed');
    const [formPrice, setFormPrice] = useState('35000');
    const [formDuration, setFormDuration] = useState('4 Weeks');
    const [formFeaturesText, setFormFeaturesText] = useState('Responsive Design\nREST API Integration\nAdmin Dashboard');
    const [formStatus, setFormStatus] = useState<'Active' | 'Inactive'>('Active');
    const [formFeatured, setFormFeatured] = useState(false);
    const [pendingImg, setPendingImg] = useState<File | null>(null);
    const imgRef = useRef<HTMLInputElement | null>(null);

    const [toast, setToast] = useState<string | null>(null);
    const showToast = (msg: string) => {
        setToast(msg);
        setTimeout(() => setToast(null), 4000);
    };

    const loadServices = async () => {
        setLoading(true);
        try {
            const res = await api.get('/modules/services');
            setServices(res.data?.data || []);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadServices();
    }, []);

    const filtered = useMemo(() => {
        return services.filter((s) => {
            if (activeTab === 'active' && s.status !== 'Active') return false;
            if (activeTab === 'inactive' && s.status !== 'Inactive') return false;
            if (activeTab === 'featured' && !s.featured) return false;
            if (categoryFilter !== 'All' && s.category !== categoryFilter) return false;
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                if (!`${s.serviceCode} ${s.name} ${s.category} ${s.shortDescription} ${(s.technologies || []).join(' ')}`.toLowerCase().includes(q)) return false;
            }
            return true;
        });
    }, [services, activeTab, categoryFilter, searchQuery]);

    const openCreate = () => {
        setEditing(null);
        setFormCode(`SRV-${Math.floor(100 + Math.random() * 900)}`);
        setFormName('');
        setFormCategory('Web Development');
        setFormShortDesc('');
        setFormDetailDesc('');
        setFormTech(['React', 'Node.js']);
        setFormPricingModel('Fixed');
        setFormPrice('35000');
        setFormDuration('4 Weeks');
        setFormFeaturesText('Responsive UI\nAPI Integration\nCloud Deployment');
        setFormStatus('Active');
        setFormFeatured(false);
        setPendingImg(null);
        setIsFormOpen(true);
    };

    const openEdit = (s: ServiceItem) => {
        setEditing(s);
        setFormCode(s.serviceCode);
        setFormName(s.name);
        setFormCategory(s.category);
        setFormShortDesc(s.shortDescription || '');
        setFormDetailDesc(s.detailedDescription || '');
        setFormTech(s.technologies || []);
        setFormPricingModel(s.pricingModel || 'Fixed');
        setFormPrice(String(s.startingPrice || 0));
        setFormDuration(s.estimatedDuration || '4 Weeks');
        setFormFeaturesText((s.features || []).join('\n'));
        setFormStatus(s.status || 'Active');
        setFormFeatured(Boolean(s.featured));
        setPendingImg(null);
        setIsFormOpen(true);
    };

    const handleAIDescInForm = async () => {
        setAiLoading(true);
        try {
            const res = await api.post('/modules/services/ai-assist', {
                mode: 'description',
                serviceName: formName || 'Custom Service',
                category: formCategory,
                technologies: formTech
            });
            const d = res.data?.data;
            if (d) {
                setFormShortDesc(d.shortDescription || formShortDesc);
                setFormDetailDesc(d.detailedDescription || formDetailDesc);
                showToast('AI generated short and detailed service descriptions.');
            }
        } finally {
            setAiLoading(false);
        }
    };

    const handleAIRecommend = async (mode: 'recommend' | 'proposal') => {
        setAiLoading(true);
        try {
            const res = await api.post('/modules/services/ai-assist', {
                mode,
                requirement: aiRequirement || 'E-Commerce Website with payment integration'
            });
            setAiOutput(res.data?.data?.recommendation || res.data?.data?.proposal || '');
        } finally {
            setAiLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formName.trim()) return;
        const payload = {
            serviceCode: formCode,
            name: formName.trim(),
            category: formCategory,
            shortDescription: formShortDesc.trim(),
            detailedDescription: formDetailDesc.trim(),
            technologies: formTech,
            pricingModel: formPricingModel,
            startingPrice: Number(formPrice) || 0,
            estimatedDuration: formDuration.trim(),
            features: formFeaturesText.split('\n').map((f) => f.trim()).filter(Boolean),
            status: formStatus,
            featured: formFeatured
        };
        let saved: any;
        if (editing) {
            const res = await api.put(`/modules/services/${editing.id}`, payload);
            saved = res.data?.data;
            showToast(`Updated "${formName}".`);
        } else {
            const res = await api.post('/modules/services', payload);
            saved = res.data?.data;
            showToast(`Created service "${formName}".`);
        }
        if (pendingImg && saved?.id) {
            const fd = new FormData();
            fd.append('image', pendingImg);
            await api.post(`/modules/services/${saved.id}/image`, fd, { headers: { 'Content-Type': undefined } });
        }
        setIsFormOpen(false);
        loadServices();
    };

    const handleSubmitEnquiry = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!enquiryService || !enqClientName.trim()) return;
        await api.post('/crm/leads', {
            title: `${enquiryService.name} Inquiry`,
            name: enqClientName.trim(),
            email: enqEmail.trim(),
            company: enqClientName.trim(),
            projectType: enquiryService.category,
            notes: `Service: ${enquiryService.name} (${enquiryService.serviceCode})\n${enqNotes}`,
            status: 'New',
            source: 'Service Catalog'
        });
        setEnquiryService(null);
        setEnqClientName('');
        setEnqEmail('');
        setEnqNotes('');
        showToast('Service inquiry submitted & linked as a new Lead!');
    };

    const tabs: Array<{ id: ServiceTab; label: string }> = [
        { id: 'all', label: `All Services (${services.length})` },
        { id: 'active', label: `Active Services (${services.filter((s) => s.status === 'Active').length})` },
        { id: 'inactive', label: `Inactive Services (${services.filter((s) => s.status === 'Inactive').length})` },
        { id: 'featured', label: `Featured Services (${services.filter((s) => s.featured).length})` },
        { id: 'categories', label: 'Service Categories' },
        { id: 'pricing', label: 'Service Pricing' }
    ];

    return (
        <div className="space-y-6 animate-slide-up pb-12">
            {toast && <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--color-primary)]/35 text-[var(--color-primary)] text-xs font-semibold shadow-2xl">{toast}</div>}

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] flex items-center justify-center shadow-lg">
                        <Briefcase className="w-5 h-5 text-[var(--text-primary)]" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">Services Catalog & Pricing</h1>
                        <p className="text-sm text-[var(--text-secondary)]">
                            Manage offerings, comparison tables, client inquiries, AI service recommendations & proposals
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap gap-2">
                    {compareIds.length >= 2 && (
                        <button onClick={() => setShowCompare(true)} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--color-primary)]/35 text-xs font-semibold text-[var(--color-primary)]">
                            <GitCompare className="w-4 h-4" /> Compare ({compareIds.length})
                        </button>
                    )}
                    <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-sm font-semibold">
                        <Plus className="w-4 h-4" /> Add Service
                    </button>
                </div>
            </div>

            {/* AI Service Recommendation & Proposal Banner */}
            <div className="rounded-2xl border border-[var(--color-primary)]/35 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] p-4 space-y-3">
                <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] shrink-0">
                        <Sparkles className="w-4 h-4 text-[var(--color-primary)]" /> AI Service Assistant:
                    </div>
                    <input
                        value={aiRequirement}
                        onChange={(e) => setAiRequirement(e.target.value)}
                        placeholder="Describe client need (e.g. 'Client needs an e-commerce website with Stripe checkout')..."
                        className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                    />
                    <button onClick={() => handleAIRecommend('recommend')} disabled={aiLoading} className="px-3.5 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold">
                        Recommend Service
                    </button>
                    <button onClick={() => handleAIRecommend('proposal')} disabled={aiLoading} className="px-3.5 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold">
                        Generate Proposal
                    </button>
                </div>
                {aiOutput && (
                    <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] whitespace-pre-wrap">
                        {aiOutput}
                    </div>
                )}
            </div>

            <div className="flex flex-wrap gap-2 border-b border-[var(--border-color)] pb-3">
                {tabs.map((t) => (
                    <button
                        key={t.id}
                        onClick={() => setActiveTab(t.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${ activeTab === t.id ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]' }`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search services or technologies..." className="w-full pl-10 pr-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                </div>
                <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]">
                    <option value="All">Category: All</option>
                    {SERVICE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
            </div>

            {loading ? (
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-12 text-center text-[var(--text-secondary)]">Loading services...</div>
            ) : activeTab === 'categories' ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {SERVICE_CATEGORIES.map((cat) => {
                        const list = services.filter((s) => s.category === cat);
                        return (
                            <div key={cat} className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-2">
                                <div className="flex justify-between">
                                    <h3 className="text-sm font-bold text-[var(--text-primary)]">{cat}</h3>
                                    <span className="text-xs font-semibold text-[var(--color-primary)]">{list.length} services</span>
                                </div>
                                <div className="text-xs text-[var(--text-secondary)] space-y-1">
                                    {list.length === 0 ? 'No services yet' : list.map((s) => <div key={s.id}>{s.name} — {formatINR(s.startingPrice)}</div>)}
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : activeTab === 'pricing' ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {services.map((s) => (
                        <div key={s.id} className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
                            <div className="flex justify-between items-start">
                                <div>
                                    <span className="text-xs text-[var(--color-primary)] font-semibold">{s.pricingModel}</span>
                                    <h3 className="text-lg font-bold text-[var(--text-primary)] mt-0.5">{s.name}</h3>
                                </div>
                                {s.featured && <Star className="w-4 h-4 text-amber-400 fill-amber-400" />}
                            </div>
                            <div className="text-2xl font-bold text-[var(--text-primary)]">{formatINR(s.startingPrice)} <span className="text-xs font-normal text-[var(--text-secondary)]">/ {s.estimatedDuration}</span></div>
                            <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
                                {(s.features || []).map((f, idx) => (
                                    <li key={idx} className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-[var(--color-primary)]" /> {f}</li>
                                ))}
                            </ul>
                            <button onClick={() => setEnquiryService(s)} className="w-full py-2 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/35 text-[var(--color-primary)] text-xs font-semibold">
                                Request / Enquire Service
                            </button>
                        </div>
                    ))}
                </div>
            ) : filtered.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border-color)] bg-[var(--bg-card)]/60 p-12 text-center text-[var(--text-secondary)] text-sm">
                    No services found. Click "Add Service" to create your catalog.
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {filtered.map((srv) => {
                        const compared = compareIds.includes(srv.id);
                        return (
                            <div key={srv.id} className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden flex flex-col justify-between">
                                {srv.image && <img src={resolveMediaUrl(srv.image)} alt={srv.name} className="h-36 w-full object-cover border-b border-[var(--border-color)]" />}
                                <div className="p-5 space-y-3 flex-1">
                                    <div className="flex justify-between items-center">
                                        <span className="font-mono text-[11px] text-[var(--color-primary)]">{srv.serviceCode}</span>
                                        <div className="flex items-center gap-1.5">
                                            {srv.featured && <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />}
                                            <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${srv.status === 'Active' ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35' : 'bg-rose-500/15 text-rose-400 border-rose-500/30'}`}>
                                                {srv.status}
                                            </span>
                                        </div>
                                    </div>
                                    <div>
                                        <h3 className="text-base font-bold text-[var(--text-primary)]">{srv.name}</h3>
                                        <div className="text-xs text-[var(--text-secondary)]">{srv.category} • {srv.pricingModel}</div>
                                    </div>
                                    <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{srv.shortDescription || srv.detailedDescription}</p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {(srv.technologies || []).slice(0, 4).map((t) => (
                                            <span key={t} className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[10px] text-[var(--text-secondary)] border border-[var(--border-color)]">{t}</span>
                                        ))}
                                    </div>
                                </div>
                                <div className="px-5 py-3 border-t border-[var(--border-color)] flex items-center justify-between text-xs">
                                    <div>
                                        <span className="font-bold text-[var(--text-primary)]">{formatINR(srv.startingPrice)}</span>
                                        <span className="text-[var(--text-secondary)] ml-1.5">• {srv.estimatedDuration}</span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <button
                                            onClick={() => setCompareIds((prev) => (compared ? prev.filter((x) => x !== srv.id) : [...prev, srv.id]))}
                                            className={`px-2 py-1 rounded text-[11px] border ${compared ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary)]' : 'border-[var(--border-color)] text-[var(--text-secondary)]'}`}
                                        >
                                            {compared ? 'Comparing' : 'Compare'}
                                        </button>
                                        <button onClick={() => setEnquiryService(srv)} className="p-1.5 text-sky-400" title="Enquiry"><Send className="w-3.5 h-3.5" /></button>
                                        <button onClick={() => openEdit(srv)} className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"><Edit3 className="w-3.5 h-3.5" /></button>
                                        <button onClick={async () => { await api.delete(`/modules/services/${srv.id}`); loadServices(); }} className="p-1.5 text-[var(--text-secondary)] hover:text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* ADD / EDIT SERVICE MODAL */}
            {isFormOpen && (
                <ModalPortal>
                    <div {...backdropCloseProps(() => setIsFormOpen(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6">
                        <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
                        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)]">
                            <h2 className="text-lg font-bold text-[var(--text-primary)]">{editing ? 'Edit Service' : 'Add Service'}</h2>
                            <button
                                onClick={() => setIsFormOpen(false)}
                                className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)]"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Service ID</label>
                                    <input readOnly value={formCode} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-sm font-mono text-[var(--color-primary)]" />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Service Name *</label>
                                    <input required value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="e.g. E-Commerce Website Development" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Service Category</label>
                                    <select value={formCategory} onChange={(e) => setFormCategory(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                        {SERVICE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Pricing Model</label>
                                    <select value={formPricingModel} onChange={(e) => setFormPricingModel(e.target.value as PricingModel)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                        {PRICING_MODELS.map((m) => <option key={m} value={m}>{m}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Service Image</label>
                                    <button type="button" onClick={() => imgRef.current?.click()} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-secondary)] text-left truncate">
                                        {pendingImg ? pendingImg.name : 'Upload image...'}
                                    </button>
                                    <input ref={imgRef} type="file" accept="image/*" className="hidden" onChange={(e) => setPendingImg(e.target.files?.[0] || null)} />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Starting Price (INR)</label>
                                    <input type="number" min="0" value={formPrice} onChange={(e) => setFormPrice(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Estimated Duration</label>
                                    <input value={formDuration} onChange={(e) => setFormDuration(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Status</label>
                                    <select value={formStatus} onChange={(e) => setFormStatus(e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                        <option value="Active">Active</option>
                                        <option value="Inactive">Inactive</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Featured</label>
                                    <select value={formFeatured ? 'Yes' : 'No'} onChange={(e) => setFormFeatured(e.target.value === 'Yes')} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                        <option value="No">No</option>
                                        <option value="Yes">Yes</option>
                                    </select>
                                </div>
                            </div>

                            <div className="flex justify-between items-center pt-1">
                                <span className="text-xs font-semibold text-[var(--text-secondary)]">Descriptions</span>
                                <button type="button" onClick={handleAIDescInForm} disabled={aiLoading} className="flex items-center gap-1 px-3 py-1 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/35 text-xs font-semibold">
                                    <Sparkles className="w-3.5 h-3.5" /> AI Description Generator
                                </button>
                            </div>
                            <input value={formShortDesc} onChange={(e) => setFormShortDesc(e.target.value)} placeholder="Short Description..." className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                            <textarea rows={3} value={formDetailDesc} onChange={(e) => setFormDetailDesc(e.target.value)} placeholder="Detailed Description..." className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />

                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">Technologies</label>
                                <div className="flex flex-wrap gap-2">
                                    {TECH_PRESETS.map((t) => {
                                        const active = formTech.includes(t);
                                        return (
                                            <button type="button" key={t} onClick={() => setFormTech((p) => (active ? p.filter((x) => x !== t) : [...p, t]))} className={`px-2.5 py-1 rounded-lg text-xs border ${active ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary)]' : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)]'}`}>
                                                {t}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Features (one per line)</label>
                                <textarea rows={3} value={formFeaturesText} onChange={(e) => setFormFeaturesText(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                            </div>

                            <div className="flex justify-end gap-3 pt-2 border-t border-[var(--border-color)]">
                                <button type="button" onClick={() => setIsFormOpen(false)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-sm text-[var(--text-secondary)]">Cancel</button>
                                <button type="submit" className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-sm font-semibold">Save Service</button>
                            </div>
                        </form>
                        </div>
                    </div>
                </ModalPortal>
            )}

            {/* COMPARE SERVICES MODAL */}
            {showCompare && (
                <div {...backdropCloseProps(() => setShowCompare(false))} className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
                    <div className="w-full max-w-3xl rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-4">
                        <div className="flex justify-between items-center">
                            <h3 className="text-lg font-bold text-[var(--text-primary)]">Service Comparison</h3>
                            <button onClick={() => setShowCompare(false)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"><X className="w-5 h-5" /></button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                            {services.filter((s) => compareIds.includes(s.id)).map((s) => (
                                <div key={s.id} className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2">
                                    <div className="text-sm font-bold text-[var(--text-primary)]">{s.name}</div>
                                    <div className="text-[var(--color-primary)] font-bold">{formatINR(s.startingPrice)} ({s.pricingModel})</div>
                                    <div className="text-[var(--text-secondary)]">Duration: {s.estimatedDuration}</div>
                                    <div className="text-[var(--text-secondary)] pt-2 border-t border-[var(--border-color)]">{(s.features || []).join(' • ')}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* ENQUIRY MODAL */}
            {enquiryService && (
                <div {...backdropCloseProps(() => setEnquiryService(null))} className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-4">
                        <div className="flex justify-between items-center">
                            <h3 className="text-base font-bold text-[var(--text-primary)]">Service Inquiry: {enquiryService.name}</h3>
                            <button onClick={() => setEnquiryService(null)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"><X className="w-5 h-5" /></button>
                        </div>
                        <form onSubmit={handleSubmitEnquiry} className="space-y-3">
                            <input required value={enqClientName} onChange={(e) => setEnqClientName(e.target.value)} placeholder="Client / Company Name" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                            <input required type="email" value={enqEmail} onChange={(e) => setEnqEmail(e.target.value)} placeholder="Client Email" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                            <textarea rows={3} value={enqNotes} onChange={(e) => setEnqNotes(e.target.value)} placeholder="Requirements..." className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                            <button type="submit" className="w-full py-2.5 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold">Create Linked Lead Inquiry</button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
