import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal';
import {
    Sparkles,
    Send,
    Plus,
    Target,
    FolderKanban,
    CheckSquare,
    FileText,
    Calendar,
    Users,
    Briefcase,
    BarChart3,
    CheckCircle2,
    X,
    ShieldCheck,
    Search,
    Pin,
    PinOff,
    Trash2,
    Edit3,
    Copy,
    Check,
    RotateCcw,
    ThumbsUp,
    ThumbsDown,
    Paperclip,
    MoreVertical,
    Eraser,
    MessageSquare,
    PanelLeft,
    ArrowUpRight,
    TrendingUp,
    IndianRupee,
    AlertTriangle,
    Clock,
    Lightbulb,
    ChevronDown,
    ChevronRight
} from 'lucide-react';
import api from '../utils/api';
import { useUser } from '../UserContext';
import { RolePermissionMatrix } from '../utils/rbac';

interface ProposedAction {
    actionType: string;
    moduleName: string;
    requiredAction: string;
    title: string;
    summary: string;
    payload: Record<string, any>;
}

interface AttachmentMeta {
    name: string;
    size?: number;
    summary?: string;
}

type Message = {
    id?: string;
    conversationId?: string;
    role: 'user' | 'assistant';
    content: string;
    time: string;
    createdAt?: string;
    proposedAction?: ProposedAction | null;
    actionStatus?: 'pending' | 'executed' | 'cancelled';
    mode?: 'openai' | 'crm-engine';
    feedback?: 'helpful' | 'not_helpful' | null;
    suggestedRoute?: string;
    attachments?: AttachmentMeta[];
};

interface ConversationItem {
    id: string;
    title: string;
    category?: string;
    pinned?: boolean;
    lastMessage?: string;
    createdAt?: string;
    updatedAt?: string;
}

type CapabilityCategory =
    | 'Business Intelligence'
    | 'CRM Intelligence'
    | 'Project Intelligence'
    | 'Financial Intelligence'
    | 'Meeting Intelligence'
    | 'Business Recommendations';

interface AIAssistantProps {
    onNavigate?: (page: any) => void;
    rbacPermissions?: RolePermissionMatrix | null;
    userRole?: string;
    initialCategory?: CapabilityCategory;
}

interface CapabilityItem {
    label: string;
    prompt: string;
    icon: React.ReactNode;
}

const CAPABILITY_GROUPS: Array<{
    category: CapabilityCategory;
    shortLabel: string;
    icon: React.ReactNode;
    items: CapabilityItem[];
}> = [
    {
        category: 'Business Intelligence',
        shortLabel: 'Business Intelligence',
        icon: <BarChart3 className="w-3.5 h-3.5 text-[var(--color-primary)]" />,
        items: [
            {
                label: 'Business Performance Report',
                prompt: 'Generate my complete business performance report',
                icon: <BarChart3 className="w-3.5 h-3.5 text-[var(--color-primary)]" />
            },
            {
                label: 'Revenue Overview',
                prompt: "Show this month's revenue and collected payments",
                icon: <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            },
            {
                label: 'Business Growth Insights',
                prompt: 'Give me a business growth summary and key risks',
                icon: <Sparkles className="w-3.5 h-3.5 text-[var(--color-primary)]" />
            },
            {
                label: 'Financial Summary',
                prompt: 'Give me a complete financial summary across revenue, expenses, and receivables',
                icon: <IndianRupee className="w-3.5 h-3.5 text-emerald-400" />
            }
        ]
    },
    {
        category: 'CRM Intelligence',
        shortLabel: 'CRM',
        icon: <Target className="w-3.5 h-3.5 text-[var(--color-primary)]" />,
        items: [
            {
                label: 'Lead Prioritization',
                prompt: 'Show my highest-priority leads and score breakdown',
                icon: <Target className="w-3.5 h-3.5 text-[var(--color-primary)]" />
            },
            {
                label: 'Client Insights',
                prompt: 'Show all active clients and recently added clients',
                icon: <Users className="w-3.5 h-3.5 text-teal-400" />
            },
            {
                label: 'Client Activity Summary',
                prompt: 'Give me a client activity report and overview',
                icon: <FileText className="w-3.5 h-3.5 text-emerald-400" />
            },
            {
                label: 'Follow-up Recommendations',
                prompt: 'Which clients need follow-up?',
                icon: <Clock className="w-3.5 h-3.5 text-amber-400" />
            }
        ]
    },
    {
        category: 'Project Intelligence',
        shortLabel: 'Projects',
        icon: <FolderKanban className="w-3.5 h-3.5 text-sky-400" />,
        items: [
            {
                label: 'Project & Delay Alerts',
                prompt: 'Which projects are delayed and approaching their deadlines?',
                icon: <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
            },
            {
                label: 'Project Progress Reports',
                prompt: 'Show project completion progress across active projects',
                icon: <FolderKanban className="w-3.5 h-3.5 text-sky-400" />
            },
            {
                label: 'Task Priorities',
                prompt: 'Show my pending tasks and overdue items',
                icon: <CheckSquare className="w-3.5 h-3.5 text-amber-400" />
            },
            {
                label: 'Employee Workload',
                prompt: 'Which employees have the highest task workload?',
                icon: <Users className="w-3.5 h-3.5 text-[var(--color-primary)]" />
            }
        ]
    },
    {
        category: 'Financial Intelligence',
        shortLabel: 'Finance',
        icon: <IndianRupee className="w-3.5 h-3.5 text-emerald-400" />,
        items: [
            {
                label: 'Invoice & Overdue Audit',
                prompt: 'Which invoices are overdue?',
                icon: <FileText className="w-3.5 h-3.5 text-rose-400" />
            },
            {
                label: 'Payment & Receipt Analysis',
                prompt: "Give me a summary of this month's received payments and receipts",
                icon: <IndianRupee className="w-3.5 h-3.5 text-emerald-400" />
            },
            {
                label: 'Outstanding Receivables',
                prompt: 'Show outstanding invoices and pending receivables balance',
                icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            },
            {
                label: 'Expense Insights',
                prompt: 'Show pending reimbursements and expense insights',
                icon: <BarChart3 className="w-3.5 h-3.5 text-teal-400" />
            }
        ]
    },
    {
        category: 'Meeting Intelligence',
        shortLabel: 'Meetings',
        icon: <Calendar className="w-3.5 h-3.5 text-cyan-400" />,
        items: [
            {
                label: "Today's Meetings",
                prompt: 'What meetings are scheduled today?',
                icon: <Calendar className="w-3.5 h-3.5 text-cyan-400" />
            },
            {
                label: 'Upcoming Meetings',
                prompt: 'Show upcoming client meetings',
                icon: <Clock className="w-3.5 h-3.5 text-[var(--color-primary)]" />
            },
            {
                label: 'Meeting Preparation',
                prompt: 'Prepare a briefing for our upcoming client meetings',
                icon: <FileText className="w-3.5 h-3.5 text-emerald-400" />
            },
            {
                label: 'Follow-up Action Items',
                prompt: 'Which meetings need follow-up and action items?',
                icon: <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
            }
        ]
    },
    {
        category: 'Business Recommendations',
        shortLabel: 'Recommendations',
        icon: <Lightbulb className="w-3.5 h-3.5 text-amber-400" />,
        items: [
            {
                label: 'Service Recommendations',
                prompt: 'Show available services and recommend offerings for new clients',
                icon: <Briefcase className="w-3.5 h-3.5 text-[var(--color-primary)]" />
            },
            {
                label: 'Business Opportunities',
                prompt: 'Identify business growth opportunities from our current CRM pipeline',
                icon: <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            },
            {
                label: 'Performance Improvement',
                prompt: 'Give performance improvement suggestions across teams and delivery',
                icon: <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
            }
        ]
    }
];

const SUGGESTED_PROMPTS_BY_CATEGORY: Record<CapabilityCategory, string[]> = {
    'Business Intelligence': [
        'Generate my complete business performance report',
        "Show this month's revenue",
        'Give me a business growth summary',
        'Identify important business risks'
    ],
    'CRM Intelligence': [
        'Show my highest-priority leads',
        'Which clients need follow-up?',
        'Show recently added clients',
        'Give me a client activity report'
    ],
    'Project Intelligence': [
        'How many projects are currently active?',
        'Which projects are delayed?',
        'Show project completion progress',
        'Identify projects requiring attention'
    ],
    'Financial Intelligence': [
        'Show outstanding invoices',
        'Which invoices are overdue?',
        'Summarize received payments',
        'Show pending reimbursements'
    ],
    'Meeting Intelligence': [
        'What meetings are scheduled today?',
        'Show upcoming client meetings',
        'Which meetings need follow-up?',
        'Generate a meeting summary'
    ],
    'Business Recommendations': [
        'Show available services and recommend offerings',
        'Identify business growth opportunities',
        'Give performance improvement suggestions',
        'Create a follow-up task for overdue invoices'
    ]
};

const ROUTE_LABELS: Record<string, string> = {
    leads: 'Open Leads Module',
    clients: 'Open Clients Module',
    pipeline: 'Open Sales Pipeline',
    projects: 'Open Projects',
    'projects-all': 'Open All Projects',
    'projects-active': 'Open Active Projects',
    tasks: 'Open Tasks',
    meetings: 'Open Meetings',
    invoice: 'Open Invoices',
    payment: 'Open Payments & Receipts',
    expenses: 'Open Expenses',
    'team-management': 'Open Team Management',
    services: 'Open Services',
    reports: 'Open Analytics & Reports',
    analytics: 'Open Analytics'
};

function getDateBucket(dateStr?: string): 'Today' | 'Yesterday' | 'Previous Days' {
    if (!dateStr) return 'Today';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return 'Previous Days';
    const today = new Date();
    const startToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    const startMsg = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const diffDays = Math.round((startToday - startMsg) / 86400000);
    if (diffDays <= 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    return 'Previous Days';
}

function formatShortDate(dateStr?: string): string {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function formatMarkdownToHtml(raw: string): string {
    const escaped = raw
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    const lines = escaped.split('\n');
    const out: string[] = [];
    let inTable = false;

    const highlightInline = (s: string) =>
        s
            .replace(/\*\*(.*?)\*\*/g, '<strong style="color:var(--text-primary);font-weight:700;">$1</strong>')
            .replace(/\*(.*?)\*/g, '<em style="color:var(--text-secondary);">$1</em>')
            .replace(/`([^`]+)`/g, '<code style="background:var(--bg-card);border:1px solid var(--border-color);padding:1px 5px;border-radius:4px;font-size:11px;color:var(--color-primary);">$1</code>')
            .replace(/(₹[\d,]+(?:\.\d+)?)/g, '<span style="color:var(--color-primary);font-weight:700;">$1</span>');

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line.startsWith('|') && line.endsWith('|')) {
            const stripped = line.replace(/\|/g, '').replace(/[\s:-]/g, '');
            if (stripped === '') {
                continue;
            }
            const cells = line.slice(1, -1).split('|').map((c) => c.trim());
            if (!inTable) {
                out.push(
                    '<div style="overflow-x:auto;margin:10px 0;border:1px solid var(--border-color);border-radius:10px;background:var(--bg-card);">' +
                        '<table style="width:100%;border-collapse:collapse;font-size:12px;">'
                );
                out.push(
                    '<thead><tr style="background:var(--color-primary-soft);">' +
                        cells
                            .map(
                                (c) =>
                                    `<th style="text-align:left;padding:8px 10px;border-bottom:1px solid var(--border-color);color:var(--color-primary);font-weight:700;font-size:11px;text-transform:uppercase;letter-spacing:0.03em;">${highlightInline(c)}</th>`
                            )
                            .join('') +
                        '</tr></thead><tbody>'
                );
                inTable = true;
            } else {
                out.push(
                    '<tr>' +
                        cells
                            .map(
                                (c) =>
                                    `<td style="padding:7px 10px;border-bottom:1px solid var(--border-color);color:var(--text-primary);">${highlightInline(c)}</td>`
                            )
                            .join('') +
                        '</tr>'
                );
            }
            continue;
        } else if (inTable) {
            out.push('</tbody></table></div>');
            inTable = false;
        }

        if (line.startsWith('### ') || line.startsWith('## ')) {
            const headingText = line.replace(/^#{2,3}\s+/, '');
            out.push(
                `<div style="display:flex;align-items:center;gap:6px;font-size:13px;font-weight:700;color:var(--color-primary);margin:12px 0 6px;padding-bottom:4px;border-bottom:1px solid var(--border-color);">${highlightInline(headingText)}</div>`
            );
        } else if (line.startsWith('- ')) {
            out.push(
                `<div style="display:flex;gap:6px;padding-left:6px;margin:3px 0;color:var(--text-primary);"><span style="color:var(--color-primary);">•</span><span>${highlightInline(line.slice(2))}</span></div>`
            );
        } else if (/^\d+\.\s/.test(line)) {
            out.push(`<div style="padding-left:8px;margin:3px 0;color:var(--text-primary);">${highlightInline(line)}</div>`);
        } else if (line === '') {
            out.push('<div style="height:6px;"></div>');
        } else {
            out.push(`<div style="margin:3px 0;color:var(--text-primary);">${highlightInline(line)}</div>`);
        }
    }
    if (inTable) out.push('</tbody></table></div>');
    return out.join('');
}

export default function AIAssistant({ onNavigate, userRole, initialCategory }: AIAssistantProps) {
    const { profile } = useUser();
    const effectiveRole = userRole || profile.role || 'Staff';
    const userFirstName = profile.firstName || profile.email?.split('@')[0] || 'Workspace User';
    const userInitials = `${(profile.firstName || 'N').charAt(0)}${(profile.lastName || 'A').charAt(0)}`.toUpperCase();

    const makeWelcomeMessage = useCallback(
        (): Message => ({
            id: 'welcome',
            role: 'assistant',
            content:
                `Hello **${userFirstName}**! I am **NEXORA AI**, your enterprise CRM & BMS intelligence workspace for **SR WEBWORKS**.\n\n` +
                `Connected to live CRM records under your **${effectiveRole}** permissions. Select a capability or suggested prompt below to generate reports, audit invoices, track delayed projects, or trigger actions with confirmation.`,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }),
        [userFirstName, effectiveRole]
    );

    // Conversations & Navigation
    const [conversations, setConversations] = useState<ConversationItem[]>([]);
    const [activeConvId, setActiveConvId] = useState<string | null>(null);
    const [leftTab, setLeftTab] = useState<'capabilities' | 'history'>('capabilities');
    const [convSearch, setConvSearch] = useState('');
    const [activeCategory, setActiveCategory] = useState<CapabilityCategory>(
        initialCategory || 'Business Intelligence'
    );

    useEffect(() => {
        if (initialCategory) {
            setActiveCategory(initialCategory);
        }
    }, [initialCategory]);
    const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({
        'Business Intelligence': true,
        'CRM Intelligence': true,
        'Project Intelligence': false,
        'Financial Intelligence': false,
        'Meeting Intelligence': false,
        'Business Recommendations': false
    });
    const [drawerOpen, setDrawerOpen] = useState(false);

    // Conversation options & modals
    const [optionsOpen, setOptionsOpen] = useState(false);
    const [renamingConv, setRenamingConv] = useState<ConversationItem | null>(null);
    const [renameValue, setRenameValue] = useState('');
    const [confirmDeleteConv, setConfirmDeleteConv] = useState<ConversationItem | null>(null);
    const [confirmClearConv, setConfirmClearConv] = useState(false);

    // Messages & Composer
    const [messages, setMessages] = useState<Message[]>([]);
    const [loadingHistory, setLoadingHistory] = useState(true);
    const [input, setInput] = useState('');
    const [typing, setTyping] = useState(false);
    const [connectionStatus, setConnectionStatus] = useState<'online' | 'error'>('online');
    const [activeEngineLabel, setActiveEngineLabel] = useState('BMS Live Intelligence');
    const [executingId, setExecutingId] = useState<string | null>(null);
    const [copiedId, setCopiedId] = useState<string | null>(null);

    // Attachment state
    const [attachment, setAttachment] = useState<AttachmentMeta | null>(null);
    const [uploadingAttachment, setUploadingAttachment] = useState(false);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);
    const endRef = useRef<HTMLDivElement>(null);

    const activeConversation = useMemo(
        () => conversations.find((c) => c.id === activeConvId) || null,
        [conversations, activeConvId]
    );

    const loadConversationMessages = useCallback(
        async (convId: string) => {
            setLoadingHistory(true);
            try {
                const res = await api.get(`/ai/chats?conversationId=${encodeURIComponent(convId)}`);
                const rows = Array.isArray(res.data?.data) ? res.data.data : [];
                if (rows.length > 0) {
                    setMessages(rows.map((r: any, idx: number) => ({ id: r.id || `hist-${idx}`, ...r })));
                } else {
                    setMessages([makeWelcomeMessage()]);
                }
            } catch {
                setMessages([makeWelcomeMessage()]);
            } finally {
                setLoadingHistory(false);
            }
        },
        [makeWelcomeMessage]
    );

    const initializeWorkspace = useCallback(async () => {
        setLoadingHistory(true);
        try {
            const convRes = await api.get('/ai/conversations');
            let list: ConversationItem[] = Array.isArray(convRes.data?.data) ? convRes.data.data : [];
            if (list.length === 0) {
                const createdRes = await api.post('/ai/conversations', {
                    title: 'General CRM Workspace',
                    category: 'Business Intelligence'
                });
                if (createdRes.data?.data) {
                    list = [createdRes.data.data];
                }
            }
            setConversations(list);
            if (list[0]?.id) {
                setActiveConvId(list[0].id);
                await loadConversationMessages(list[0].id);
            } else {
                setMessages([makeWelcomeMessage()]);
            }
            setConnectionStatus('online');
        } catch {
            setConnectionStatus('error');
            setMessages([makeWelcomeMessage()]);
        } finally {
            setLoadingHistory(false);
        }
    }, [loadConversationMessages, makeWelcomeMessage]);

    useEffect(() => {
        initializeWorkspace();
    }, [initializeWorkspace]);

    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, typing]);

    const handleSelectConversation = async (conv: ConversationItem) => {
        setActiveConvId(conv.id);
        if (conv.category && SUGGESTED_PROMPTS_BY_CATEGORY[conv.category as CapabilityCategory]) {
            setActiveCategory(conv.category as CapabilityCategory);
        }
        setDrawerOpen(false);
        setOptionsOpen(false);
        await loadConversationMessages(conv.id);
    };

    const handleNewConversation = async (title = 'New Conversation', category?: CapabilityCategory) => {
        const chosenCat = category || activeCategory;
        try {
            const res = await api.post('/ai/conversations', {
                title,
                category: chosenCat
            });
            const created: ConversationItem | undefined = res.data?.data;
            if (created) {
                setConversations((prev) => [created, ...prev]);
                setActiveConvId(created.id);
            }
        } catch {
            // fallback local session
            const tempId = `local-${Date.now()}`;
            setConversations((prev) => [{ id: tempId, title, category: chosenCat, updatedAt: new Date().toISOString() }, ...prev]);
            setActiveConvId(tempId);
        }
        setMessages([makeWelcomeMessage()]);
        setOptionsOpen(false);
        setDrawerOpen(false);
        return undefined;
    };

    const handleTogglePin = async (conv: ConversationItem) => {
        const nextPinned = !conv.pinned;
        setConversations((prev) =>
            prev
                .map((c) => (c.id === conv.id ? { ...c, pinned: nextPinned } : c))
                .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)))
        );
        try {
            await api.put(`/ai/conversations/${conv.id}`, { pinned: nextPinned });
        } catch {
            // revert only if needed
        }
    };

    const handleSaveRename = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!renamingConv || !renameValue.trim()) return;
        const nextTitle = renameValue.trim();
        setConversations((prev) => prev.map((c) => (c.id === renamingConv.id ? { ...c, title: nextTitle } : c)));
        try {
            await api.put(`/ai/conversations/${renamingConv.id}`, { title: nextTitle });
        } catch {
            // non-fatal
        }
        setRenamingConv(null);
    };

    const handleConfirmDeleteConv = async () => {
        if (!confirmDeleteConv) return;
        const targetId = confirmDeleteConv.id;
        try {
            await api.delete(`/ai/conversations/${targetId}`);
        } catch {
            // non-fatal
        }
        const remaining = conversations.filter((c) => c.id !== targetId);
        setConversations(remaining);
        setConfirmDeleteConv(null);
        if (activeConvId === targetId) {
            if (remaining[0]) {
                await handleSelectConversation(remaining[0]);
            } else {
                await handleNewConversation('General CRM Workspace');
            }
        }
    };

    const handleConfirmClearConversation = async () => {
        if (!activeConvId) {
            setMessages([makeWelcomeMessage()]);
            setConfirmClearConv(false);
            return;
        }
        try {
            await api.delete(`/ai/conversations/${activeConvId}/messages`);
        } catch {
            // non-fatal
        }
        setConversations((prev) =>
            prev.map((c) => (c.id === activeConvId ? { ...c, lastMessage: '' } : c))
        );
        setMessages([makeWelcomeMessage()]);
        setConfirmClearConv(false);
        setOptionsOpen(false);
    };

    const persistMessage = async (msg: Message): Promise<Message> => {
        try {
            const res = await api.post('/ai/chats', {
                conversationId: msg.conversationId || activeConvId || undefined,
                role: msg.role,
                content: msg.content,
                time: msg.time,
                proposedAction: msg.proposedAction || null,
                actionStatus: msg.actionStatus,
                mode: msg.mode,
                attachments: msg.attachments
            });
            if (res.data?.data?.id) {
                return { ...msg, id: res.data.data.id };
            }
        } catch {
            // non-fatal fallback
        }
        return msg;
    };

    const ensureActiveConvId = async (firstPromptTitle: string): Promise<string | null> => {
        if (activeConvId) {
            // Auto-title untouched "New Conversation" from user's first prompt
            if (activeConversation?.title === 'New Conversation' && firstPromptTitle.trim()) {
                const autoTitle = firstPromptTitle.trim().slice(0, 44) + (firstPromptTitle.trim().length > 44 ? '...' : '');
                setConversations((prev) =>
                    prev.map((c) => (c.id === activeConvId ? { ...c, title: autoTitle, category: activeCategory } : c))
                );
                api.put(`/ai/conversations/${activeConvId}`, { title: autoTitle, category: activeCategory }).catch(() => {});
            }
            return activeConvId;
        }
        try {
            const autoTitle = firstPromptTitle.trim().slice(0, 44) || 'New Conversation';
            const res = await api.post('/ai/conversations', { title: autoTitle, category: activeCategory });
            const created = res.data?.data;
            if (created?.id) {
                setConversations((prev) => [created, ...prev]);
                setActiveConvId(created.id);
                return created.id;
            }
        } catch {
            // ignore
        }
        return null;
    };

    const send = async (text: string, categoryHint?: CapabilityCategory) => {
        const raw = text.trim();
        if ((!raw && !attachment) || typing) return;

        if (categoryHint) {
            setActiveCategory(categoryHint);
        }

        const effectivePrompt = attachment
            ? `${raw || `Analyze attached document "${attachment.name}"`}\n\n[Attached Document: ${attachment.name} — ${attachment.summary || 'Uploaded brief'}]`
            : raw;

        const convId = await ensureActiveConvId(raw || attachment?.name || 'CRM Inquiry');
        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const userMsg: Message = {
            id: `u-${Date.now()}`,
            conversationId: convId || undefined,
            role: 'user',
            content: raw || `Analyze uploaded document: ${attachment?.name}`,
            time: now,
            attachments: attachment ? [attachment] : undefined
        };

        const nextHistory = [...messages, userMsg].map((m) => ({ role: m.role, content: m.content }));
        setMessages((prev) => [...prev, userMsg]);
        setInput('');
        setAttachment(null);
        if (textareaRef.current) textareaRef.current.style.height = 'auto';
        setTyping(true);
        setDrawerOpen(false);

        persistMessage(userMsg);
        if (convId) {
            setConversations((prev) =>
                prev.map((c) =>
                    c.id === convId
                        ? { ...c, lastMessage: userMsg.content.slice(0, 100), updatedAt: new Date().toISOString() }
                        : c
                )
            );
        }

        try {
            const res = await api.post('/ai/chat', { message: effectivePrompt, history: nextHistory });
            const payload = res.data?.data;
            const aiMsgDraft: Message = {
                id: `a-${Date.now()}`,
                conversationId: convId || undefined,
                role: 'assistant',
                content: payload?.reply || 'Unable to retrieve response from NEXORA AI.',
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                proposedAction: payload?.proposedAction || null,
                actionStatus: payload?.proposedAction ? 'pending' : undefined,
                mode: payload?.mode || 'crm-engine',
                suggestedRoute: payload?.suggestedRoute
            };
            setConnectionStatus('online');
            setActiveEngineLabel(payload?.mode === 'openai' ? 'OpenAI + Live BMS' : 'BMS Live Intelligence');
            const savedAiMsg = await persistMessage(aiMsgDraft);
            setMessages((prev) => [...prev, savedAiMsg]);
        } catch (err: any) {
            setConnectionStatus('error');
            const errMsg: Message = {
                id: `err-${Date.now()}`,
                conversationId: convId || undefined,
                role: 'assistant',
                content:
                    err?.response?.data?.message ||
                    'Could not retrieve BMS information at the moment. Please verify backend connectivity and try again.',
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            };
            setMessages((prev) => [...prev, errMsg]);
        } finally {
            setTyping(false);
        }
    };

    const handleRegenerate = async (assistantMsgIndex: number) => {
        if (typing) return;
        for (let i = assistantMsgIndex - 1; i >= 0; i--) {
            if (messages[i].role === 'user') {
                await send(messages[i].content);
                return;
            }
        }
    };

    const handleCopy = async (msgId: string, content: string) => {
        try {
            await navigator.clipboard.writeText(content);
            setCopiedId(msgId);
            setTimeout(() => setCopiedId((prev) => (prev === msgId ? null : prev)), 2000);
        } catch {
            // clipboard unavailable
        }
    };

    const handleFeedback = async (msgId: string, value: 'helpful' | 'not_helpful') => {
        const current = messages.find((m) => m.id === msgId)?.feedback;
        const next = current === value ? null : value;
        setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, feedback: next } : m)));
        try {
            await api.put(`/ai/chats/${msgId}`, { feedback: next });
        } catch {
            // non-fatal if id wasn't persisted yet
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploadingAttachment(true);
        try {
            const fd = new FormData();
            fd.append('file', file);
            const res = await api.post('/ai/analyze-document', fd, {
                headers: { 'Content-Type': undefined }
            });
            const a = res.data?.data?.analysis || res.data?.data || {};
            const summary = [
                a.projectType?.value || a.projectType ? `Type: ${a.projectType?.value || a.projectType}` : '',
                a.estimatedBudget?.value || a.estimatedBudget ? `Budget: ${a.estimatedBudget?.value || a.estimatedBudget}` : '',
                Array.isArray(a.technologies?.value || a.technologies)
                    ? `Stack: ${(a.technologies?.value || a.technologies).slice(0, 5).join(', ')}`
                    : ''
            ]
                .filter(Boolean)
                .join(' • ');
            setAttachment({
                name: file.name,
                size: file.size,
                summary: summary || `${Math.round(file.size / 1024)} KB document attached`
            });
        } catch {
            setAttachment({
                name: file.name,
                size: file.size,
                summary: 'Attached for context analysis'
            });
        } finally {
            setUploadingAttachment(false);
            e.target.value = '';
        }
    };

    const handleConfirmAction = async (msgId: string, action: ProposedAction) => {
        setExecutingId(msgId);
        try {
            const res = await api.post('/ai/execute-action', { action });
            setMessages((prev) => [
                ...prev.map((m) => (m.id === msgId ? { ...m, actionStatus: 'executed' as const } : m)),
                {
                    id: `exec-${Date.now()}`,
                    role: 'assistant',
                    content: `✅ **Verified Execution:** ${res.data?.message || `${action.title} succeeded.`}`,
                    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                }
            ]);
            api.put(`/ai/chats/${msgId}`, { actionStatus: 'executed' }).catch(() => {});
        } catch (err: any) {
            setMessages((prev) => [
                ...prev.map((m) => (m.id === msgId ? { ...m, actionStatus: 'cancelled' as const } : m)),
                {
                    id: `exec-err-${Date.now()}`,
                    role: 'assistant',
                    content: `⚠️ **Operation Blocked / Failed:** ${err?.response?.data?.message || 'Permission denied or backend validation failed.'}`,
                    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                }
            ]);
            api.put(`/ai/chats/${msgId}`, { actionStatus: 'cancelled' }).catch(() => {});
        } finally {
            setExecutingId(null);
        }
    };

    const filteredConversations = useMemo(() => {
        const q = convSearch.trim().toLowerCase();
        if (!q) return conversations;
        return conversations.filter(
            (c) =>
                (c.title || '').toLowerCase().includes(q) ||
                (c.lastMessage || '').toLowerCase().includes(q) ||
                (c.category || '').toLowerCase().includes(q)
        );
    }, [conversations, convSearch]);

    const pinnedConvs = useMemo(() => filteredConversations.filter((c) => c.pinned), [filteredConversations]);
    const unpinnedConvs = useMemo(() => filteredConversations.filter((c) => !c.pinned), [filteredConversations]);

    const groupedHistory = useMemo(() => {
        const groups: Record<'Today' | 'Yesterday' | 'Previous Days', ConversationItem[]> = {
            Today: [],
            Yesterday: [],
            'Previous Days': []
        };
        unpinnedConvs.forEach((c) => {
            groups[getDateBucket(c.updatedAt || c.createdAt)].push(c);
        });
        return groups;
    }, [unpinnedConvs]);

    const currentPrompts = SUGGESTED_PROMPTS_BY_CATEGORY[activeCategory] || SUGGESTED_PROMPTS_BY_CATEGORY['Business Intelligence'];

    const renderConversationRow = (conv: ConversationItem) => {
        const isActive = conv.id === activeConvId;
        return (
            <div
                key={conv.id}
                onClick={() => handleSelectConversation(conv)}
                className={`group cursor-pointer rounded-xl px-3 py-2.5 border transition-all ${
                    isActive
                        ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)]/35'
                        : 'bg-transparent border-transparent hover:bg-[var(--hover-bg)] hover:border-[var(--border-color)]'
                }`}
            >
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                            {conv.pinned && <Pin className="w-3 h-3 text-[var(--color-primary)] shrink-0" />}
                            <span
                                className={`text-xs font-semibold truncate ${
                                    isActive ? 'text-[var(--color-primary)]' : 'text-[var(--text-primary)]'
                                }`}
                            >
                                {conv.title}
                            </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-1">
                            <span className="text-[11px] text-[var(--text-tertiary)] truncate">
                                {conv.lastMessage || conv.category || 'Empty session'}
                            </span>
                            <span className="text-[10px] text-[var(--text-tertiary)] shrink-0">
                                {formatShortDate(conv.updatedAt || conv.createdAt)}
                            </span>
                        </div>
                    </div>
                    <div
                        className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            onClick={() => handleTogglePin(conv)}
                            title={conv.pinned ? 'Unpin' : 'Pin'}
                            className="p-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--bg-elevated)]"
                        >
                            {conv.pinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setRenamingConv(conv);
                                setRenameValue(conv.title);
                            }}
                            title="Rename"
                            className="p-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                        >
                            <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                            type="button"
                            onClick={() => setConfirmDeleteConv(conv)}
                            title="Delete"
                            className="p-1 rounded-md text-[var(--text-secondary)] hover:text-rose-400 hover:bg-rose-500/10"
                        >
                            <Trash2 className="w-3 h-3" />
                        </button>
                    </div>
                </div>
            </div>
        );
    };

    const renderNavigationContent = () => (
        <div className="flex flex-col h-full gap-3">
            {/* Primary New Conversation Action */}
            <button
                type="button"
                onClick={() => handleNewConversation('New Conversation')}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-semibold shadow-lg shadow-black/15 transition-all shrink-0"
            >
                <Plus className="w-4 h-4" /> New Conversation
            </button>

            {/* Panel Mode Switcher: AI Capabilities / Conversations */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] shrink-0">
                <button
                    type="button"
                    onClick={() => setLeftTab('capabilities')}
                    className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all ${
                        leftTab === 'capabilities'
                            ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/30'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                >
                    <Sparkles className="w-3.5 h-3.5" /> Capabilities
                </button>
                <button
                    type="button"
                    onClick={() => setLeftTab('history')}
                    className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all ${
                        leftTab === 'history'
                            ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/30'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                >
                    <MessageSquare className="w-3.5 h-3.5" /> History ({conversations.length})
                </button>
            </div>

            {leftTab === 'capabilities' ? (
                <div className="flex-1 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-y-auto divide-y divide-[var(--border-color)]">
                    <div className="px-3.5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center justify-between">
                        <span>NEXORA AI Capabilities</span>
                        <span className="text-[10px] font-medium text-[var(--color-primary)]">6 Suites</span>
                    </div>
                    {CAPABILITY_GROUPS.map((group) => {
                        const isExpanded = expandedCats[group.category] ?? true;
                        const isSelectedCat = activeCategory === group.category;
                        return (
                            <div key={group.category}>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setActiveCategory(group.category);
                                        setExpandedCats((prev) => ({
                                            ...prev,
                                            [group.category]: !isExpanded
                                        }));
                                    }}
                                    className={`w-full px-3.5 py-2.5 flex items-center justify-between text-left transition-colors ${
                                        isSelectedCat
                                            ? 'bg-[var(--color-primary-soft)]/50 text-[var(--color-primary)]'
                                            : 'text-[var(--text-primary)] hover:bg-[var(--hover-bg)]'
                                    }`}
                                >
                                    <span className="flex items-center gap-2 text-xs font-semibold">
                                        {group.icon}
                                        {group.category}
                                    </span>
                                    {isExpanded ? (
                                        <ChevronDown className="w-3.5 h-3.5 text-[var(--text-tertiary)]" />
                                    ) : (
                                        <ChevronRight className="w-3.5 h-3.5 text-[var(--text-tertiary)]" />
                                    )}
                                </button>
                                {isExpanded && (
                                    <div className="pb-1.5 pt-0.5 space-y-0.5 px-2 bg-[var(--bg-elevated)]/30">
                                        {group.items.map((item) => (
                                            <button
                                                key={item.label}
                                                type="button"
                                                onClick={() => send(item.prompt, group.category)}
                                                className="w-full text-left px-2.5 py-2 rounded-lg text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)] flex items-center gap-2.5 transition-colors"
                                            >
                                                <span className="shrink-0">{item.icon}</span>
                                                <span className="truncate">{item.label}</span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="flex-1 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] flex flex-col overflow-hidden">
                    <div className="p-2.5 border-b border-[var(--border-color)]">
                        <div className="relative">
                            <Search className="w-3.5 h-3.5 text-[var(--text-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                value={convSearch}
                                onChange={(e) => setConvSearch(e.target.value)}
                                placeholder="Search conversations..."
                                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                            />
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-2 space-y-3">
                        {filteredConversations.length === 0 ? (
                            <div className="py-8 px-3 text-center text-xs text-[var(--text-tertiary)]">
                                {convSearch ? 'No conversations match your search.' : 'No conversation history yet.'}
                            </div>
                        ) : (
                            <>
                                {pinnedConvs.length > 0 && (
                                    <div className="space-y-1">
                                        <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                                            Pinned Conversations ({pinnedConvs.length})
                                        </div>
                                        {pinnedConvs.map(renderConversationRow)}
                                    </div>
                                )}

                                {(['Today', 'Yesterday', 'Previous Days'] as const).map((bucket) => {
                                    const items = groupedHistory[bucket];
                                    if (!items || items.length === 0) return null;
                                    return (
                                        <div key={bucket} className="space-y-1">
                                            <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-[var(--text-tertiary)]">
                                                {bucket}
                                            </div>
                                            {items.map(renderConversationRow)}
                                        </div>
                                    );
                                })}
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );

    return (
        <div className="relative flex flex-col lg:flex-row gap-4 h-[calc(100vh-115px)] min-h-[620px] animate-slide-up overflow-hidden">
            {/* Desktop Left AI Navigation Panel */}
            <aside className="hidden lg:flex w-72 xl:w-80 shrink-0 flex-col h-full overflow-hidden">
                {renderNavigationContent()}
            </aside>

            {/* Mobile / Tablet Slide-Over Drawer */}
            {drawerOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex">
                    <div
                        className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
                        onClick={() => setDrawerOpen(false)}
                    />
                    <div className="relative z-10 w-80 max-w-[85vw] h-full bg-[var(--bg-main)] border-r border-[var(--border-color)] p-4 flex flex-col shadow-2xl">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                                NEXORA Navigation
                            </span>
                            <button
                                type="button"
                                onClick={() => setDrawerOpen(false)}
                                className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)]"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="flex-1 min-h-0 overflow-hidden">{renderNavigationContent()}</div>
                    </div>
                </div>
            )}

            {/* Main AI Conversation Workspace */}
            <div className="flex-1 min-w-0 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] flex flex-col overflow-hidden">
                {/* Workspace Header */}
                <header className="px-4 sm:px-5 py-3 border-b border-[var(--border-color)] bg-[var(--bg-elevated)] flex items-center justify-between gap-3 shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                        <button
                            type="button"
                            onClick={() => setDrawerOpen(true)}
                            title="Open AI Capabilities & History"
                            className="lg:hidden p-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        >
                            <PanelLeft className="w-4 h-4" />
                        </button>
                        <div className="w-9 h-9 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/35 text-[var(--color-primary)] flex items-center justify-center shrink-0">
                            <Sparkles className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <h1 className="text-sm font-bold text-[var(--text-primary)] truncate">NEXORA AI</h1>
                                {activeConversation?.title && activeConversation.title !== 'General CRM Workspace' && (
                                    <span className="hidden md:inline-block px-2 py-0.5 rounded-md bg-[var(--bg-card)] border border-[var(--border-color)] text-[10px] text-[var(--text-secondary)] truncate max-w-[180px]">
                                        {activeConversation.title}
                                    </span>
                                )}
                            </div>
                            <div className="text-[11px] flex items-center gap-1.5">
                                <span
                                    className={`w-2 h-2 rounded-full ${
                                        connectionStatus === 'online'
                                            ? 'bg-emerald-400 animate-pulse'
                                            : 'bg-amber-400'
                                    }`}
                                />
                                <span className={connectionStatus === 'online' ? 'text-[var(--color-primary)]' : 'text-amber-400'}>
                                    {connectionStatus === 'online' ? 'Online' : 'Reconnecting'}
                                </span>
                                <span className="text-[var(--text-tertiary)]">•</span>
                                <span className="text-[var(--text-secondary)] truncate">{activeEngineLabel}</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[11px] text-[var(--text-secondary)]">
                            <ShieldCheck className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                            <span>RBAC Active ({effectiveRole})</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => handleNewConversation('New Conversation')}
                            title="New Conversation"
                            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/40 text-[11px] font-semibold text-[var(--text-primary)]"
                        >
                            <Plus className="w-3.5 h-3.5 text-[var(--color-primary)]" /> New
                        </button>

                        {/* Conversation Options Dropdown */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setOptionsOpen((v) => !v)}
                                title="Conversation options"
                                className="p-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/40 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                            >
                                <MoreVertical className="w-4 h-4" />
                            </button>
                            {optionsOpen && (
                                <div className="absolute right-0 mt-1.5 w-48 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-2xl py-1.5 z-30 text-xs">
                                    {activeConversation && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setRenamingConv(activeConversation);
                                                    setRenameValue(activeConversation.title);
                                                    setOptionsOpen(false);
                                                }}
                                                className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[var(--text-primary)] hover:bg-[var(--hover-bg)]"
                                            >
                                                <Edit3 className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Rename Conversation
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    handleTogglePin(activeConversation);
                                                    setOptionsOpen(false);
                                                }}
                                                className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[var(--text-primary)] hover:bg-[var(--hover-bg)]"
                                            >
                                                {activeConversation.pinned ? (
                                                    <><PinOff className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Unpin Conversation</>
                                                ) : (
                                                    <><Pin className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Pin Conversation</>
                                                )}
                                            </button>
                                        </>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setConfirmClearConv(true);
                                            setOptionsOpen(false);
                                        }}
                                        className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[var(--text-primary)] hover:bg-[var(--hover-bg)]"
                                    >
                                        <Eraser className="w-3.5 h-3.5 text-amber-400" /> Clear Conversation
                                    </button>
                                    {activeConversation && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setConfirmDeleteConv(activeConversation);
                                                setOptionsOpen(false);
                                            }}
                                            className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-rose-400 hover:bg-rose-500/10"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" /> Delete Conversation
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </header>

                {/* Scrollable Messages Viewport */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
                    {loadingHistory ? (
                        <div className="space-y-4">
                            {Array.from({ length: 2 }).map((_, i) => (
                                <div key={i} className="flex gap-3 animate-pulse">
                                    <div className="w-8 h-8 rounded-xl bg-[var(--bg-elevated)] shrink-0" />
                                    <div className="h-24 w-3/4 rounded-2xl bg-[var(--bg-elevated)]" />
                                </div>
                            ))}
                        </div>
                    ) : (
                        messages.map((msg, idx) => {
                            const isUser = msg.role === 'user';
                            const msgKey = msg.id || `m-${idx}`;
                            const canRegen = !isUser && msg.id !== 'welcome' && messages.slice(0, idx).some((m) => m.role === 'user');
                            return (
                                <div key={msgKey} className={`flex ${isUser ? 'justify-end' : 'justify-start'} gap-2.5 animate-slide-up`}>
                                    {!isUser && (
                                        <div className="w-8 h-8 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-[var(--color-primary)] flex items-center justify-center shrink-0 mt-1">
                                            <Sparkles className="w-4 h-4" />
                                        </div>
                                    )}

                                    <div className={`max-w-[90%] sm:max-w-[82%] space-y-2`}>
                                        <div
                                            className={`px-4 py-3 text-xs leading-relaxed ${
                                                isUser
                                                    ? 'rounded-2xl rounded-tr-sm bg-[var(--color-primary)] text-[var(--text-on-primary)] font-medium shadow-md shadow-black/15'
                                                    : 'rounded-2xl rounded-tl-sm bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]'
                                            }`}
                                        >
                                            {msg.attachments && msg.attachments.length > 0 && (
                                                <div className="mb-2 flex flex-wrap gap-1.5">
                                                    {msg.attachments.map((att, ai) => (
                                                        <span
                                                            key={ai}
                                                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                                                                isUser
                                                                    ? 'bg-black/15 text-[var(--text-on-primary)]'
                                                                    : 'bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--color-primary)]'
                                                            }`}
                                                        >
                                                            <Paperclip className="w-3 h-3" /> {att.name}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}

                                            {isUser ? (
                                                <div className="whitespace-pre-wrap">{msg.content}</div>
                                            ) : (
                                                <div
                                                    className="nexora-markdown space-y-0.5"
                                                    dangerouslySetInnerHTML={{ __html: formatMarkdownToHtml(msg.content) }}
                                                />
                                            )}

                                            <div
                                                className={`text-[10px] mt-2 flex items-center justify-end gap-2 ${
                                                    isUser ? 'text-[var(--text-on-primary)]/75' : 'text-[var(--text-tertiary)]'
                                                }`}
                                            >
                                                <span>{msg.time}</span>
                                            </div>
                                        </div>

                                        {/* AI Message Action Bar */}
                                        {!isUser && msg.id !== 'welcome' && (
                                            <div className="flex flex-wrap items-center gap-1.5 px-1">
                                                <button
                                                    type="button"
                                                    onClick={() => handleCopy(msgKey, msg.content)}
                                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[10px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--color-primary)]/35 transition-colors"
                                                >
                                                    {copiedId === msgKey ? (
                                                        <><Check className="w-3 h-3 text-emerald-400" /> Copied</>
                                                    ) : (
                                                        <><Copy className="w-3 h-3" /> Copy</>
                                                    )}
                                                </button>
                                                {canRegen && (
                                                    <button
                                                        type="button"
                                                        disabled={typing}
                                                        onClick={() => handleRegenerate(idx)}
                                                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[10px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--color-primary)]/35 transition-colors disabled:opacity-50"
                                                    >
                                                        <RotateCcw className="w-3 h-3" /> Regenerate
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => handleFeedback(msgKey, 'helpful')}
                                                    title="Helpful"
                                                    className={`p-1 rounded-lg border transition-colors ${
                                                        msg.feedback === 'helpful'
                                                            ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400'
                                                            : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-emerald-400'
                                                    }`}
                                                >
                                                    <ThumbsUp className="w-3 h-3" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleFeedback(msgKey, 'not_helpful')}
                                                    title="Not Helpful"
                                                    className={`p-1 rounded-lg border transition-colors ${
                                                        msg.feedback === 'not_helpful'
                                                            ? 'bg-rose-500/15 border-rose-500/35 text-rose-400'
                                                            : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-rose-400'
                                                    }`}
                                                >
                                                    <ThumbsDown className="w-3 h-3" />
                                                </button>
                                                {msg.suggestedRoute && onNavigate && (
                                                    <button
                                                        type="button"
                                                        onClick={() => onNavigate(msg.suggestedRoute)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-[10px] font-semibold text-[var(--color-primary)] hover:opacity-90 transition-opacity"
                                                    >
                                                        <span>{ROUTE_LABELS[msg.suggestedRoute] || 'Open Module'}</span>
                                                        <ArrowUpRight className="w-3 h-3" />
                                                    </button>
                                                )}
                                            </div>
                                        )}

                                        {/* Confirmation-Gated Write Action Card */}
                                        {msg.proposedAction && (
                                            <div className="rounded-xl border border-[var(--color-primary)]/35 bg-[var(--color-primary-soft)] p-3.5 space-y-2.5 text-xs">
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <span className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                                                        <CheckCircle2 className="w-4 h-4 text-[var(--color-primary)]" />
                                                        Authorization Required: {msg.proposedAction.title}
                                                    </span>
                                                    <span className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-color)] text-[10px] font-semibold text-[var(--color-primary)]">
                                                        {msg.proposedAction.moduleName}
                                                    </span>
                                                </div>
                                                <div className="text-[var(--text-secondary)]">{msg.proposedAction.summary}</div>

                                                {msg.actionStatus === 'pending' && (
                                                    <div className="flex flex-wrap gap-2 pt-1">
                                                        <button
                                                            type="button"
                                                            disabled={executingId === msgKey}
                                                            onClick={() => handleConfirmAction(msgKey, msg.proposedAction!)}
                                                            className="px-3.5 py-1.5 rounded-lg bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] font-semibold disabled:opacity-50"
                                                        >
                                                            {executingId === msgKey ? 'Executing...' : 'Confirm & Execute'}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setMessages((prev) =>
                                                                    prev.map((m) => (m.id === msgKey ? { ...m, actionStatus: 'cancelled' } : m))
                                                                );
                                                                api.put(`/ai/chats/${msgKey}`, { actionStatus: 'cancelled' }).catch(() => {});
                                                            }}
                                                            className="px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1"
                                                        >
                                                            <X className="w-3.5 h-3.5" /> Cancel
                                                        </button>
                                                    </div>
                                                )}
                                                {msg.actionStatus === 'executed' && (
                                                    <div className="text-[11px] font-semibold text-emerald-400">
                                                        Action approved and executed.
                                                    </div>
                                                )}
                                                {msg.actionStatus === 'cancelled' && (
                                                    <div className="text-[11px] font-semibold text-[var(--text-tertiary)]">
                                                        Action cancelled by user.
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {isUser && (
                                        <div className="w-8 h-8 rounded-full bg-[var(--color-primary)] flex items-center justify-center text-[var(--text-on-primary)] text-[11px] font-bold shrink-0 mt-1">
                                            {userInitials}
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}

                    {typing && (
                        <div className="flex items-center gap-2.5 animate-slide-up">
                            <div className="w-8 h-8 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-[var(--color-primary)] flex items-center justify-center shrink-0">
                                <Sparkles className="w-4 h-4 animate-pulse" />
                            </div>
                            <div className="px-4 py-2.5 rounded-2xl rounded-tl-sm bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-secondary)] flex items-center gap-2">
                                <span>Analyzing live CRM &amp; BMS records...</span>
                                <span className="inline-flex gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)] animate-bounce" />
                                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)] animate-bounce [animation-delay:150ms]" />
                                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)] animate-bounce [animation-delay:300ms]" />
                                </span>
                            </div>
                        </div>
                    )}
                    <div ref={endRef} />
                </div>

                {/* Fixed Smart Input & Suggested Prompts Dock */}
                <div className="p-3.5 sm:p-4 border-t border-[var(--border-color)] bg-[var(--bg-elevated)] space-y-2.5 shrink-0">
                    {/* Category Tabs + Clickable Smart Suggestions */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                        {CAPABILITY_GROUPS.map((g) => (
                            <button
                                key={g.category}
                                type="button"
                                onClick={() => setActiveCategory(g.category)}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap border transition-colors ${
                                    activeCategory === g.category
                                        ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35'
                                        : 'bg-[var(--bg-card)] text-[var(--text-tertiary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
                                }`}
                            >
                                {g.shortLabel}
                            </button>
                        ))}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                        {currentPrompts.map((q) => (
                            <button
                                key={q}
                                type="button"
                                disabled={typing}
                                onClick={() => send(q)}
                                className="px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[11px] text-[var(--text-secondary)] hover:border-[var(--color-primary)]/40 hover:text-[var(--text-primary)] transition-all disabled:opacity-50"
                            >
                                {q}
                            </button>
                        ))}
                    </div>

                    {attachment && (
                        <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--color-primary)]/35 text-xs">
                            <div className="flex items-center gap-2 min-w-0">
                                <Paperclip className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0" />
                                <span className="font-semibold text-[var(--text-primary)] truncate">{attachment.name}</span>
                                <span className="text-[11px] text-[var(--text-tertiary)] truncate">{attachment.summary}</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setAttachment(null)}
                                className="p-1 rounded-md text-[var(--text-secondary)] hover:text-rose-400"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    )}

                    {/* Message Composer */}
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            send(input);
                        }}
                        className="flex items-end gap-2 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] focus-within:border-[var(--color-primary)] p-2 transition-colors"
                    >
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".pdf,.doc,.docx,.txt,.md,.csv"
                            className="hidden"
                            onChange={handleFileUpload}
                        />
                        <button
                            type="button"
                            disabled={uploadingAttachment || typing}
                            onClick={() => fileInputRef.current?.click()}
                            title="Attach document (PDF, DOCX, TXT)"
                            className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--hover-bg)] transition-colors disabled:opacity-40 shrink-0"
                        >
                            <Paperclip className={`w-4 h-4 ${uploadingAttachment ? 'animate-spin' : ''}`} />
                        </button>

                        <textarea
                            ref={textareaRef}
                            rows={1}
                            value={input}
                            onChange={(e) => {
                                setInput(e.target.value);
                                e.target.style.height = 'auto';
                                e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
                            }}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    send(input);
                                }
                            }}
                            placeholder="Enter a question about leads, projects, invoices, revenue, meetings, or request an action (Shift + Enter for new line)..."
                            className="flex-1 bg-transparent px-1 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none resize-none max-h-[120px] leading-relaxed"
                        />

                        {input.length > 0 && (
                            <button
                                type="button"
                                onClick={() => {
                                    setInput('');
                                    if (textareaRef.current) textareaRef.current.style.height = 'auto';
                                }}
                                title="Clear input"
                                className="p-2 rounded-xl text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)] shrink-0"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        )}

                        <button
                            type="submit"
                            disabled={(!input.trim() && !attachment) || typing}
                            className="px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-semibold flex items-center gap-1.5 disabled:opacity-45 shrink-0 transition-all"
                        >
                            <Send className="w-3.5 h-3.5" />
                            <span>{typing ? 'Thinking...' : 'Send'}</span>
                        </button>
                    </form>
                </div>
            </div>

            {/* RENAME CONVERSATION MODAL */}
            {renamingConv && (
                <ModalPortal>
                    <div
                        {...backdropCloseProps(() => setRenamingConv(null))}
                        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
                    >
                        <form
                            onSubmit={handleSaveRename}
                            className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4"
                        >
                            <h3 className="text-base font-bold text-[var(--text-primary)]">Rename Conversation</h3>
                            <input
                                autoFocus
                                value={renameValue}
                                onChange={(e) => setRenameValue(e.target.value)}
                                placeholder="Enter conversation title"
                                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                            />
                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setRenamingConv(null)}
                                    className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)]"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={!renameValue.trim()}
                                    className="px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-semibold disabled:opacity-50"
                                >
                                    Save Title
                                </button>
                            </div>
                        </form>
                    </div>
                </ModalPortal>
            )}

            {/* CLEAR CONVERSATION CONFIRMATION MODAL */}
            {confirmClearConv && (
                <ModalPortal>
                    <div
                        {...backdropCloseProps(() => setConfirmClearConv(false))}
                        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
                    >
                        <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4">
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
                                    <Eraser className="w-5 h-5 text-amber-400" />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-[var(--text-primary)]">Clear Conversation Messages?</h3>
                                    <p className="text-xs text-[var(--text-secondary)] mt-1">
                                        All messages in <span className="font-semibold text-[var(--text-primary)]">{activeConversation?.title || 'this conversation'}</span> will be permanently cleared.
                                    </p>
                                </div>
                            </div>
                            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
                                <button
                                    type="button"
                                    onClick={() => setConfirmClearConv(false)}
                                    className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)]"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleConfirmClearConversation}
                                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold"
                                >
                                    Clear Messages
                                </button>
                            </div>
                        </div>
                    </div>
                </ModalPortal>
            )}

            {/* DELETE CONVERSATION CONFIRMATION MODAL */}
            {confirmDeleteConv && (
                <ModalPortal>
                    <div
                        {...backdropCloseProps(() => setConfirmDeleteConv(null))}
                        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
                    >
                        <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4">
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0">
                                    <AlertTriangle className="w-5 h-5 text-rose-400" />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-[var(--text-primary)]">Delete Conversation?</h3>
                                    <p className="text-xs text-[var(--text-secondary)] mt-1">
                                        Are you sure you want to delete <span className="font-semibold text-[var(--text-primary)]">{confirmDeleteConv.title}</span>? All messages inside this conversation will be permanently deleted.
                                    </p>
                                </div>
                            </div>
                            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
                                <button
                                    type="button"
                                    onClick={() => setConfirmDeleteConv(null)}
                                    className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)]"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleConfirmDeleteConv}
                                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
                                >
                                    Delete Conversation
                                </button>
                            </div>
                        </div>
                    </div>
                </ModalPortal>
            )}
        </div>
    );
}
