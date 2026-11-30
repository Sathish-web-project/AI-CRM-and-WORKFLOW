import React, { useState, useEffect, useMemo } from 'react';
import {
    GitMerge,
    Plus,
    Search,
    Sparkles,
    TrendingUp,
    Calendar,
    X,
    CheckCircle2,
    Edit3,
    Trash2
} from 'lucide-react';
import api from '../utils/api';
import { useUser } from '../UserContext';
import { formatINR } from '../utils/rbac';

type PipelineTab = 'all' | 'my' | 'open' | 'won' | 'lost' | 'forecast';
type StageName = 'New Inquiry' | 'Contacted' | 'Qualified' | 'Proposal Sent' | 'Negotiation' | 'Won' | 'Lost';

interface DealRecord {
    id: string;
    dealCode: string;
    title: string;
    leadName?: string;
    clientName?: string;
    serviceName?: string;
    value: number;
    salesOwner: string;
    stage: StageName;
    expectedClosingDate?: string;
    probability: number;
    source?: string;
    competitor?: string;
    description?: string;
    nextFollowUp?: string;
    lostReason?: string;
    timeline?: Array<{ id: string; action: string; details: string; timestamp: string }>;
}

const STAGES: StageName[] = ['New Inquiry', 'Contacted', 'Qualified', 'Proposal Sent', 'Negotiation', 'Won', 'Lost'];
const SOURCES = ['Website', 'Referral', 'Campaign', 'LinkedIn', 'Partner'];
const DEFAULT_OWNERS = ['Sathishkumar A', 'Alex Rivera', 'Maya Lin', 'Jordan Vance'];

const toDateInput = (d = new Date()) => d.toISOString().slice(0, 10);

export default function Pipeline() {
    const { profile } = useUser();
    const currentUserName = `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || 'Sathishkumar A';

    const [deals, setDeals] = useState<DealRecord[]>([]);
    const [leads, setLeads] = useState<any[]>([]);
    const [clients, setClients] = useState<any[]>([]);
    const [services, setServices] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const [activeTab, setActiveTab] = useState<PipelineTab>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [dragDealId, setDragDealId] = useState<string | null>(null);
    const [dragOverStage, setDragOverStage] = useState<StageName | null>(null);

    // Add / Edit Modal
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editing, setEditing] = useState<DealRecord | null>(null);
    const [formCode, setFormCode] = useState('');
    const [formTitle, setFormTitle] = useState('');
    const [formLead, setFormLead] = useState('');
    const [formClient, setFormClient] = useState('');
    const [formService, setFormService] = useState('');
    const [formValue, setFormValue] = useState('50000');
    const [formOwner, setFormOwner] = useState(currentUserName);
    const [formStage, setFormStage] = useState<StageName>('New Inquiry');
    const [formCloseDate, setFormCloseDate] = useState(toDateInput(new Date(Date.now() + 86400000 * 21)));
    const [formProb, setFormProb] = useState('35');
    const [formSource, setFormSource] = useState('Website');
    const [formCompetitor, setFormCompetitor] = useState('');
    const [formDesc, setFormDesc] = useState('');
    const [formFollowUp, setFormFollowUp] = useState(toDateInput(new Date(Date.now() + 86400000 * 2)));
    const [formLostReason, setFormLostReason] = useState('');

    // Won Automation Modal + Lost Reason Modal
    const [wonConfirmDeal, setWonConfirmDeal] = useState<DealRecord | null>(null);
    const [autoOpts, setAutoOpts] = useState({ createClient: true, createProject: true, createTask: true, createInvoice: true });
    const [lostPromptDeal, setLostPromptDeal] = useState<DealRecord | null>(null);
    const [lostPromptText, setLostPromptText] = useState('');

    // AI Assistant output
    const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);
    const [toast, setToast] = useState<string | null>(null);
    const showToast = (m: string) => {
        setToast(m);
        setTimeout(() => setToast(null), 4500);
    };

    const loadAll = async () => {
        setLoading(true);
        try {
            const [dR, lR, cR, sR] = await Promise.allSettled([
                api.get('/modules/deals'),
                api.get('/crm/leads'),
                api.get('/modules/clients'),
                api.get('/modules/services')
            ]);
            if (dR.status === 'fulfilled') setDeals(dR.value.data?.data || []);
            if (lR.status === 'fulfilled') setLeads(lR.value.data?.data || []);
            if (cR.status === 'fulfilled') setClients(cR.value.data?.data || []);
            if (sR.status === 'fulfilled') setServices(sR.value.data?.data || []);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAll();
    }, []);

    const filteredDeals = useMemo(() => {
        const meFirst = currentUserName.toLowerCase().split(' ')[0];
        return deals.filter((d) => {
            if (activeTab === 'my' && !(d.salesOwner || '').toLowerCase().includes(meFirst)) return false;
            if (activeTab === 'open' && (d.stage === 'Won' || d.stage === 'Lost')) return false;
            if (activeTab === 'won' && d.stage !== 'Won') return false;
            if (activeTab === 'lost' && d.stage !== 'Lost') return false;
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                if (!`${d.dealCode} ${d.title} ${d.clientName || ''} ${d.leadName || ''} ${d.salesOwner}`.toLowerCase().includes(q)) return false;
            }
            return true;
        });
    }, [deals, activeTab, searchQuery, currentUserName]);

    const openCreate = (presetStage: StageName = 'New Inquiry') => {
        setEditing(null);
        setFormCode(`DL-${Math.floor(1000 + Math.random() * 9000)}`);
        setFormTitle('');
        setFormLead('');
        setFormClient('');
        setFormService('');
        setFormValue('50000');
        setFormOwner(currentUserName);
        setFormStage(presetStage);
        setFormCloseDate(toDateInput(new Date(Date.now() + 86400000 * 21)));
        setFormProb('40');
        setFormSource('Website');
        setFormCompetitor('');
        setFormDesc('');
        setFormFollowUp(toDateInput(new Date(Date.now() + 86400000 * 2)));
        setFormLostReason('');
        setIsFormOpen(true);
    };

    const openEdit = (d: DealRecord) => {
        setEditing(d);
        setFormCode(d.dealCode);
        setFormTitle(d.title);
        setFormLead(d.leadName || '');
        setFormClient(d.clientName || '');
        setFormService(d.serviceName || '');
        setFormValue(String(d.value || 0));
        setFormOwner(d.salesOwner || currentUserName);
        setFormStage(d.stage);
        setFormCloseDate(d.expectedClosingDate || toDateInput());
        setFormProb(String(d.probability ?? 40));
        setFormSource(d.source || 'Website');
        setFormCompetitor(d.competitor || '');
        setFormDesc(d.description || '');
        setFormFollowUp(d.nextFollowUp || '');
        setFormLostReason(d.lostReason || '');
        setIsFormOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formTitle.trim()) return;
        if (formStage === 'Lost' && !formLostReason.trim()) {
            showToast('Lost Reason is required when marking a deal as Lost.');
            return;
        }
        const payload = {
            dealCode: formCode,
            title: formTitle.trim(),
            leadName: formLead,
            clientName: formClient || formLead,
            serviceName: formService,
            value: Number(formValue) || 0,
            salesOwner: formOwner,
            stage: formStage,
            expectedClosingDate: formCloseDate,
            probability: formStage === 'Won' ? 100 : formStage === 'Lost' ? 0 : Number(formProb) || 0,
            source: formSource,
            competitor: formCompetitor,
            description: formDesc,
            nextFollowUp: formFollowUp,
            lostReason: formLostReason
        };
        let saved: any;
        if (editing) {
            const res = await api.put(`/modules/deals/${editing.id}`, payload);
            saved = res.data?.data;
        } else {
            const res = await api.post('/modules/deals', payload);
            saved = res.data?.data;
        }
        setIsFormOpen(false);
        await loadAll();
        if (formStage === 'Won' && saved) {
            setWonConfirmDeal(saved);
        } else {
            showToast(`Deal "${formTitle}" saved.`);
        }
    };

    const handleMoveStage = async (deal: DealRecord, nextStage: StageName) => {
        if (deal.stage === nextStage) return;
        if (nextStage === 'Lost') {
            setLostPromptDeal(deal);
            setLostPromptText('');
            return;
        }
        if (nextStage === 'Won') {
            setWonConfirmDeal(deal);
            return;
        }
        await api.put(`/modules/deals/${deal.id}`, { stage: nextStage });
        loadAll();
    };

    const handleExecuteWonAutomation = async () => {
        if (!wonConfirmDeal) return;
        await api.post(`/modules/deals/${wonConfirmDeal.id}/win-automation`, {
            ...autoOpts,
            deal: wonConfirmDeal
        });
        setWonConfirmDeal(null);
        await loadAll();
        showToast('Deal marked Won! Automated Client, Project, Task & Draft Invoice workflows executed.');
    };

    const runAIForecast = () => {
        const open = deals.filter((d) => d.stage !== 'Won' && d.stage !== 'Lost');
        const weighted = open.reduce((sum, d) => sum + (Number(d.value) || 0) * ((Number(d.probability) || 30) / 100), 0);
        const topDeal = [...open].sort((a, b) => Number(b.value || 0) - Number(a.value || 0))[0];
        setAiSuggestion(
            `AI Forecast: Weighted expected revenue from ${open.length} open deals is ${formatINR(weighted)}. ` +
                (topDeal
                    ? `Highest priority follow-up: "${topDeal.title}" (${formatINR(topDeal.value)}, ${topDeal.probability}% prob) — recommend sending tailored SLA proposal.`
                    : 'Add deals to generate deal scoring & win probability predictions.')
        );
    };

    const totalOpenValue = deals.filter((d) => d.stage !== 'Lost').reduce((s, d) => s + Number(d.value || 0), 0);
    const weightedForecast = deals
        .filter((d) => d.stage !== 'Lost')
        .reduce((s, d) => s + Number(d.value || 0) * ((d.stage === 'Won' ? 100 : Number(d.probability || 30)) / 100), 0);

    const tabs: Array<{ id: PipelineTab; label: string }> = [
        { id: 'all', label: `All Deals (${deals.length})` },
        { id: 'my', label: 'My Deals' },
        { id: 'open', label: `Open Deals (${deals.filter((d) => d.stage !== 'Won' && d.stage !== 'Lost').length})` },
        { id: 'won', label: `Won Deals (${deals.filter((d) => d.stage === 'Won').length})` },
        { id: 'lost', label: `Lost Deals (${deals.filter((d) => d.stage === 'Lost').length})` },
        { id: 'forecast', label: 'Forecast' }
    ];

    return (
        <div className="space-y-6 animate-slide-up pb-12">
            {toast && <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-indigo-950/95 border border-indigo-500/40 text-indigo-100 text-xs font-semibold shadow-2xl">{toast}</div>}

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
                        <GitMerge className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-white tracking-tight">Sales Pipeline</h1>
                        <p className="text-sm text-slate-400">
                            7-stage Kanban deals, revenue forecasting, Won automation (Client→Project→Task→Invoice) & AI scoring
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap gap-2">
                    <button onClick={runAIForecast} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#11161F] border border-purple-500/35 text-xs font-semibold text-purple-300">
                        <Sparkles className="w-4 h-4" /> AI Sales Forecast & Advice
                    </button>
                    <button onClick={() => openCreate('New Inquiry')} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-semibold">
                        <Plus className="w-4 h-4" /> Add Deal
                    </button>
                </div>
            </div>

            {aiSuggestion && (
                <div className="rounded-2xl border border-purple-500/35 bg-purple-500/10 p-4 text-xs text-slate-200 flex justify-between items-start">
                    <span><strong className="text-white">AI Sales Assistant:</strong> {aiSuggestion}</span>
                    <button onClick={() => setAiSuggestion(null)} className="text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
                </div>
            )}

            <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
                {tabs.map((t) => (
                    <button key={t.id} onClick={() => setActiveTab(t.id)} className={`px-3.5 py-2 rounded-xl text-xs font-semibold border ${activeTab === t.id ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/40' : 'bg-[#0D1117] text-slate-400 border-white/5 hover:text-white'}`}>
                        {t.label}
                    </button>
                ))}
            </div>

            <div className="relative max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search deal, client, lead or owner..." className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-xs text-white" />
            </div>

            {loading ? (
                <div className="rounded-2xl border border-white/10 bg-[#11161F] p-12 text-center text-slate-400">Loading pipeline...</div>
            ) : activeTab === 'forecast' ? (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="rounded-2xl border border-white/10 bg-[#11161F] p-5">
                            <div className="text-xs text-slate-400">Total Pipeline Value</div>
                            <div className="text-2xl font-bold text-white mt-1">{formatINR(totalOpenValue)}</div>
                        </div>
                        <div className="rounded-2xl border border-white/10 bg-[#11161F] p-5">
                            <div className="text-xs text-slate-400">Weighted Expected Revenue</div>
                            <div className="text-2xl font-bold text-indigo-400 mt-1">{formatINR(weightedForecast)}</div>
                        </div>
                        <div className="rounded-2xl border border-white/10 bg-[#11161F] p-5">
                            <div className="text-xs text-slate-400">Win Rate</div>
                            <div className="text-2xl font-bold text-emerald-400 mt-1">
                                {deals.length ? Math.round((deals.filter((d) => d.stage === 'Won').length / deals.length) * 100) : 0}%
                            </div>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-[#11161F] p-5 space-y-3">
                        <h3 className="text-sm font-semibold text-white">Salesperson-wise Pipeline Performance</h3>
                        {Array.from(new Set(deals.map((d) => d.salesOwner || currentUserName))).map((owner) => {
                            const mine = deals.filter((d) => (d.salesOwner || currentUserName) === owner);
                            const wonVal = mine.filter((d) => d.stage === 'Won').reduce((s, d) => s + Number(d.value || 0), 0);
                            return (
                                <div key={owner} className="flex justify-between p-3.5 rounded-xl bg-[#0D1117] border border-white/10 text-xs">
                                    <span className="font-semibold text-white">{owner} ({mine.length} deals)</span>
                                    <span className="text-indigo-300 font-bold">Won: {formatINR(wonVal)}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : (
                /* KANBAN BOARD */
                <div className="flex gap-4 overflow-x-auto pb-4">
                    {STAGES.map((stage) => {
                        const stageDeals = filteredDeals.filter((d) => (d.stage || 'New Inquiry') === stage);
                        const stageSum = stageDeals.reduce((s, d) => s + Number(d.value || 0), 0);
                        return (
                            <div
                                key={stage}
                                onDragOver={(e) => { e.preventDefault(); setDragOverStage(stage); }}
                                onDragLeave={() => setDragOverStage(null)}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    setDragOverStage(null);
                                    const d = deals.find((x) => x.id === dragDealId);
                                    if (d) handleMoveStage(d, stage);
                                    setDragDealId(null);
                                }}
                                className={`min-w-[270px] w-[270px] shrink-0 rounded-2xl border bg-[#0D1117] flex flex-col min-h-[420px] ${
                                    dragOverStage === stage ? 'border-indigo-500 ring-2 ring-indigo-500/30' : 'border-white/10'
                                }`}
                            >
                                <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
                                    <div>
                                        <div className="text-xs font-bold text-white">{stage} ({stageDeals.length})</div>
                                        <div className="text-[11px] text-indigo-300">{formatINR(stageSum)}</div>
                                    </div>
                                    <button onClick={() => openCreate(stage)} className="p-1 text-slate-400 hover:text-white"><Plus className="w-4 h-4" /></button>
                                </div>

                                <div className="p-3 space-y-2.5 flex-1">
                                    {stageDeals.map((deal) => (
                                        <div
                                            key={deal.id}
                                            draggable
                                            onDragStart={() => setDragDealId(deal.id)}
                                            className="rounded-xl border border-white/10 bg-[#11161F] p-3.5 space-y-2 hover:border-indigo-500/40 cursor-grab"
                                        >
                                            <div className="flex justify-between items-center text-[10px]">
                                                <span className="font-mono text-indigo-300">{deal.dealCode}</span>
                                                <span className="text-slate-400">{deal.probability}% prob</span>
                                            </div>
                                            <h4 className="text-xs font-bold text-white">{deal.title}</h4>
                                            <div className="text-[11px] text-slate-400">{deal.clientName || deal.leadName || 'Client'}</div>
                                            <div className="flex justify-between items-center pt-1.5 border-t border-white/5 text-xs">
                                                <span className="font-bold text-indigo-300">{formatINR(deal.value)}</span>
                                                <div className="flex gap-1">
                                                    <button onClick={() => openEdit(deal)} className="p-1 text-slate-400 hover:text-white"><Edit3 className="w-3.5 h-3.5" /></button>
                                                    <button onClick={async () => { await api.delete(`/modules/deals/${deal.id}`); loadAll(); }} className="p-1 text-slate-400 hover:text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* ADD / EDIT DEAL MODAL */}
            {isFormOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                    <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#11161F] border border-white/10 shadow-2xl">
                        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[#11161F] border-b border-white/10">
                            <h2 className="text-lg font-bold text-white">{editing ? 'Edit Deal' : 'Add Sales Deal'}</h2>
                            <button onClick={() => setIsFormOpen(false)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div><label className="block text-xs font-semibold text-slate-300 mb-1">Deal ID</label><input readOnly value={formCode} className="w-full px-3 py-2 rounded-xl bg-[#07090D] border border-white/10 text-sm font-mono text-indigo-300" /></div>
                                <div className="md:col-span-2"><label className="block text-xs font-semibold text-slate-300 mb-1">Deal Title *</label><input required value={formTitle} onChange={(e) => setFormTitle(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white" /></div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Lead</label>
                                    <select value={formLead} onChange={(e) => setFormLead(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white">
                                        <option value="">Select lead...</option>
                                        {leads.map((l) => <option key={l.id} value={l.title || l.name}>{l.title || l.name}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Client</label>
                                    <select value={formClient} onChange={(e) => setFormClient(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white">
                                        <option value="">Select client...</option>
                                        {clients.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Service</label>
                                    <select value={formService} onChange={(e) => setFormService(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white">
                                        <option value="">Select service...</option>
                                        {services.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
                                    </select>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <div><label className="block text-xs font-semibold text-slate-300 mb-1">Deal Value (INR)</label><input type="number" min="0" value={formValue} onChange={(e) => setFormValue(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white" /></div>
                                <div><label className="block text-xs font-semibold text-slate-300 mb-1">Sales Owner</label><select value={formOwner} onChange={(e) => setFormOwner(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white">{Array.from(new Set([currentUserName, ...DEFAULT_OWNERS])).map((o) => <option key={o}>{o}</option>)}</select></div>
                                <div><label className="block text-xs font-semibold text-slate-300 mb-1">Pipeline Stage</label><select value={formStage} onChange={(e) => setFormStage(e.target.value as StageName)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white">{STAGES.map((s) => <option key={s}>{s}</option>)}</select></div>
                                <div><label className="block text-xs font-semibold text-slate-300 mb-1">Win Probability (%)</label><input type="number" min="0" max="100" value={formProb} onChange={(e) => setFormProb(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white" /></div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <div><label className="block text-xs font-semibold text-slate-300 mb-1">Expected Closing Date</label><input type="date" value={formCloseDate} onChange={(e) => setFormCloseDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white" /></div>
                                <div><label className="block text-xs font-semibold text-slate-300 mb-1">Next Follow-up</label><input type="date" value={formFollowUp} onChange={(e) => setFormFollowUp(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white" /></div>
                                <div><label className="block text-xs font-semibold text-slate-300 mb-1">Source</label><select value={formSource} onChange={(e) => setFormSource(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white">{SOURCES.map((s) => <option key={s}>{s}</option>)}</select></div>
                                <div><label className="block text-xs font-semibold text-slate-300 mb-1">Competitor</label><input value={formCompetitor} onChange={(e) => setFormCompetitor(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white" /></div>
                            </div>
                            {formStage === 'Lost' && (
                                <div><label className="block text-xs font-semibold text-rose-300 mb-1">Lost Reason *</label><input required value={formLostReason} onChange={(e) => setFormLostReason(e.target.value)} placeholder="Budget, competitor, timeline..." className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-rose-500/40 text-sm text-white" /></div>
                            )}
                            <textarea rows={2} value={formDesc} onChange={(e) => setFormDesc(e.target.value)} placeholder="Deal description & scope..." className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-xs text-white" />
                            <div className="flex justify-end gap-3 pt-2 border-t border-white/10">
                                <button type="button" onClick={() => setIsFormOpen(false)} className="px-4 py-2 rounded-xl bg-white/5 text-sm text-slate-300">Cancel</button>
                                <button type="submit" className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-sm font-semibold text-white">Save Deal</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* WON DEAL AUTOMATION CONFIRMATION MODAL */}
            {wonConfirmDeal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-[#11161F] border border-indigo-500/40 p-6 space-y-4">
                        <h3 className="text-lg font-bold text-white flex items-center gap-2"><CheckCircle2 className="w-5 h-5 text-indigo-400" /> Deal Won Automation</h3>
                        <p className="text-xs text-slate-300">Confirm automated actions to trigger for <strong>{wonConfirmDeal.title}</strong>:</p>
                        <div className="space-y-2 text-xs text-slate-200">
                            <label className="flex items-center gap-2"><input type="checkbox" checked={autoOpts.createClient} onChange={(e) => setAutoOpts({ ...autoOpts, createClient: e.target.checked })} /> Link / Create Client record</label>
                            <label className="flex items-center gap-2"><input type="checkbox" checked={autoOpts.createProject} onChange={(e) => setAutoOpts({ ...autoOpts, createProject: e.target.checked })} /> Create active Delivery Project</label>
                            <label className="flex items-center gap-2"><input type="checkbox" checked={autoOpts.createTask} onChange={(e) => setAutoOpts({ ...autoOpts, createTask: e.target.checked })} /> Assign Onboarding Kickoff Task</label>
                            <label className="flex items-center gap-2"><input type="checkbox" checked={autoOpts.createInvoice} onChange={(e) => setAutoOpts({ ...autoOpts, createInvoice: e.target.checked })} /> Prepare Draft Invoice (Approval required)</label>
                        </div>
                        <div className="flex justify-end gap-2">
                            <button onClick={() => setWonConfirmDeal(null)} className="px-4 py-2 rounded-xl bg-white/5 text-xs text-slate-300">Cancel</button>
                            <button onClick={handleExecuteWonAutomation} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">Confirm & Trigger Automation</button>
                        </div>
                    </div>
                </div>
            )}

            {/* LOST REASON PROMPT MODAL */}
            {lostPromptDeal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-[#11161F] border border-rose-500/40 p-6 space-y-4">
                        <h3 className="text-base font-bold text-white">Mark Deal Lost: {lostPromptDeal.title}</h3>
                        <input required value={lostPromptText} onChange={(e) => setLostPromptText(e.target.value)} placeholder="Enter required Lost Reason..." className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-xs text-white" />
                        <div className="flex justify-end gap-2">
                            <button onClick={() => setLostPromptDeal(null)} className="px-4 py-2 rounded-xl bg-white/5 text-xs text-slate-300">Cancel</button>
                            <button
                                onClick={async () => {
                                    if (!lostPromptText.trim()) return;
                                    await api.put(`/modules/deals/${lostPromptDeal.id}`, { stage: 'Lost', probability: 0, lostReason: lostPromptText.trim() });
                                    setLostPromptDeal(null);
                                    loadAll();
                                }}
                                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                            >
                                Confirm Lost
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
