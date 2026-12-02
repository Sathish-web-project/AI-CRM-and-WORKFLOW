import React, { useState, useRef, useEffect, useMemo } from 'react';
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
    ShieldCheck
} from 'lucide-react';
import api from '../utils/api';
import { useUser } from '../UserContext';

interface ProposedAction {
    actionType: string;
    moduleName: string;
    requiredAction: string;
    title: string;
    summary: string;
    payload: Record<string, any>;
}

type Message = {
    id?: string;
    role: 'user' | 'assistant';
    content: string;
    time: string;
    proposedAction?: ProposedAction | null;
    actionStatus?: 'pending' | 'executed' | 'cancelled';
    mode?: 'openai' | 'crm-engine';
};

const QUICK_PROMPTS = [
    'Give me a complete business performance report',
    'How many active projects do we have?',
    'Show my pending tasks',
    'Which projects are delayed?',
    'How many invoices are overdue?',
    'What is our total revenue this month?'
];

const CAPABILITIES = [
    { icon: <BarChart3 className="w-3.5 h-3.5 text-[var(--color-primary)]" />, label: 'Business Performance Report', prompt: 'Give me a complete business performance report' },
    { icon: <Target className="w-3.5 h-3.5 text-[var(--color-primary)]" />, label: 'Lead Prioritization', prompt: 'How many leads did we receive this month and which should I prioritize?' },
    { icon: <FolderKanban className="w-3.5 h-3.5 text-sky-400" />, label: 'Project & Delay Alerts', prompt: 'Which projects are delayed and how many active projects do we have?' },
    { icon: <CheckSquare className="w-3.5 h-3.5 text-amber-400" />, label: 'Task Priorities', prompt: 'Show my pending tasks and overdue items' },
    { icon: <Calendar className="w-3.5 h-3.5 text-cyan-400" />, label: "Today's Meetings", prompt: 'What meetings are scheduled today?' },
    { icon: <FileText className="w-3.5 h-3.5 text-rose-400" />, label: 'Invoice & Overdue Audit', prompt: 'How many invoices are overdue and what is our pending payment balance?' },
    { icon: <Briefcase className="w-3.5 h-3.5 text-[var(--color-primary)]" />, label: 'Service Recommendations', prompt: 'Show available services and recommend offerings for a web application client' },
    { icon: <Users className="w-3.5 h-3.5 text-[var(--color-primary)]" />, label: 'Employee Workload', prompt: 'Which employees have the highest task workload?' }
];

function formatMarkdownToHtml(raw: string): string {
    const escaped = raw
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    const lines = escaped.split('\n');
    const out: string[] = [];
    let inTable = false;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line.startsWith('|') && line.endsWith('|')) {
            if (/^\|[\s:-]+\|/.test(line.replace(/\|/g, '|').replace(/[^|\s:-]/g, ''))) {
                continue;
            }
            const cells = line.slice(1, -1).split('|').map((c) => c.trim());
            if (!inTable) {
                out.push('<table style="width:100%;border-collapse:collapse;margin:8px 0;font-size:12px;">');
                out.push(
                    '<thead><tr>' +
                        cells.map((c) => `<th style="text-align:left;padding:6px 8px;border-bottom:1px solid rgba(255,255,255,0.15);color:#a5b4fc;">${c}</th>`).join('') +
                        '</tr></thead><tbody>'
                );
                inTable = true;
            } else {
                out.push(
                    '<tr>' +
                        cells.map((c) => `<td style="padding:6px 8px;border-bottom:1px solid rgba(255,255,255,0.06);">${c}</td>`).join('') +
                        '</tr>'
                );
            }
            continue;
        } else if (inTable) {
            out.push('</tbody></table>');
            inTable = false;
        }

        let formatted = line
            .replace(/\*\*(.*?)\*\*/g, '<strong style="color:#ffffff;font-weight:600;">$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>');

        if (formatted.startsWith('### ')) {
            out.push(`<div style="font-size:13px;font-weight:700;color:#c7d2fe;margin:10px 0 4px;">${formatted.slice(4)}</div>`);
        } else if (formatted.startsWith('- ')) {
            out.push(`<div style="padding-left:10px;margin:2px 0;">• ${formatted.slice(2)}</div>`);
        } else if (/^\d+\.\s/.test(formatted)) {
            out.push(`<div style="padding-left:10px;margin:2px 0;">${formatted}</div>`);
        } else if (formatted === '') {
            out.push('<div style="height:6px;"></div>');
        } else {
            out.push(`<div style="margin:2px 0;">${formatted}</div>`);
        }
    }
    if (inTable) out.push('</tbody></table>');
    return out.join('');
}

export default function AIAssistant() {
    const { profile } = useUser();
    const userFirstName = profile.firstName || 'Admin';
    const userInitials = `${(profile.firstName || 'N').charAt(0)}${(profile.lastName || 'A').charAt(0)}`.toUpperCase();

    const welcomeMessage: Message = useMemo(
        () => ({
            id: 'welcome',
            role: 'assistant',
            content:
                `Hello **${userFirstName}**! I am **NEXORA AI**, your official intelligent BMS business assistant for **SR WEBWORKS**.\n\n` +
                `I am connected to your authorized NEXORA BMS data (respecting your **${profile.role || 'ADMIN'}** permissions). Ask me about leads, clients, projects, tasks, meetings, invoices, payments, expenses, team workloads, or request a BMS operation with confirmation.`,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }),
        [userFirstName, profile.role]
    );

    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [typing, setTyping] = useState(false);
    const [executingId, setExecutingId] = useState<string | null>(null);
    const [activeEngineLabel, setActiveEngineLabel] = useState('BMS Live Intelligence');
    const endRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const loadHistory = async () => {
            try {
                const res = await api.get('/ai/chats');
                const rows = Array.isArray(res.data?.data) ? res.data.data : [];
                if (rows.length > 0) {
                    setMessages(rows.map((r: any, idx: number) => ({ id: r.id || `hist-${idx}`, ...r })));
                } else {
                    setMessages([welcomeMessage]);
                }
            } catch {
                setMessages([welcomeMessage]);
            }
        };
        loadHistory();
    }, [welcomeMessage]);

    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, typing]);

    const saveMsg = async (msg: Message) => {
        try {
            await api.post('/ai/chats', { role: msg.role, content: msg.content, time: msg.time });
        } catch {
            // non-fatal if chat log persistence fails
        }
    };

    const send = async (text: string) => {
        const trimmed = text.trim();
        if (!trimmed || typing) return;

        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const userMsg: Message = { id: `u-${Date.now()}`, role: 'user', content: trimmed, time: now };
        const nextHistory = [...messages, userMsg].map((m) => ({ role: m.role, content: m.content }));

        setMessages((prev) => [...prev, userMsg]);
        setInput('');
        setTyping(true);
        saveMsg(userMsg);

        try {
            const res = await api.post('/ai/chat', { message: trimmed, history: nextHistory });
            const payload = res.data?.data;
            const aiMsg: Message = {
                id: `a-${Date.now()}`,
                role: 'assistant',
                content: payload?.reply || 'Unable to retrieve response from NEXORA AI.',
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                proposedAction: payload?.proposedAction || null,
                actionStatus: payload?.proposedAction ? 'pending' : undefined,
                mode: payload?.mode || 'crm-engine'
            };
            if (payload?.mode === 'openai') setActiveEngineLabel('OpenAI + Live BMS');
            else setActiveEngineLabel('BMS Live Intelligence');
            setMessages((prev) => [...prev, aiMsg]);
            saveMsg(aiMsg);
        } catch (err: any) {
            const errMsg: Message = {
                id: `err-${Date.now()}`,
                role: 'assistant',
                content: err?.response?.data?.message || 'Could not retrieve BMS information at the moment. Please try again.',
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            };
            setMessages((prev) => [...prev, errMsg]);
        } finally {
            setTyping(false);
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
        } finally {
            setExecutingId(null);
        }
    };

    return (
        <div className="flex flex-col lg:flex-row gap-5 h-[calc(100vh-120px)] min-h-[600px] animate-slide-up">
            {/* Left Capabilities Rail */}
            <div className="w-full lg:w-64 shrink-0 flex flex-col gap-3">
                <button
                    onClick={() => setMessages([welcomeMessage])}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/35 text-[var(--color-primary)] text-xs font-semibold hover:bg-[var(--color-primary-soft)] transition-all"
                >
                    <Plus className="w-4 h-4" /> New Conversation
                </button>

                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden flex-1 overflow-y-auto">
                    <div className="px-4 py-2.5 border-b border-[var(--border-color)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        NEXORA AI Capabilities
                    </div>
                    <div className="divide-y divide-[var(--border-color)]">
                        {CAPABILITIES.map((cap) => (
                            <button
                                key={cap.label}
                                onClick={() => send(cap.prompt)}
                                className="w-full text-left px-3.5 py-2.5 text-xs text-[var(--text-primary)] hover:bg-[var(--hover-bg)] flex items-center gap-2.5 transition-colors"
                            >
                                {cap.icon}
                                <span>{cap.label}</span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Main Chat Container */}
            <div className="flex-1 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] flex flex-col overflow-hidden">
                {/* Chat Header */}
                <div className="px-5 py-3.5 border-b border-[var(--border-color)] bg-[var(--bg-elevated)] flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] flex items-center justify-center shadow-lg">
                            <Sparkles className="w-4 h-4 text-[var(--text-primary)]" />
                        </div>
                        <div>
                            <div className="text-sm font-bold text-[var(--text-primary)]">NEXORA AI</div>
                            <div className="text-[11px] text-[var(--color-primary)] flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-[var(--color-primary)] animate-pulse" />
                                Online • {activeEngineLabel}
                            </div>
                        </div>
                    </div>

                    <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[11px] text-[var(--text-secondary)]">
                        <ShieldCheck className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                        RBAC Active ({profile.role || 'ADMIN'})
                    </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-5 space-y-4">
                    {messages.map((msg, idx) => {
                        const isUser = msg.role === 'user';
                        const msgKey = msg.id || `m-${idx}`;
                        return (
                            <div key={msgKey} className={`flex ${isUser ? 'justify-end' : 'justify-start'} gap-2.5`}>
                                {!isUser && (
                                    <div className="w-8 h-8 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] flex items-center justify-center shrink-0 mt-1">
                                        <Sparkles className="w-4 h-4 text-[var(--text-primary)]" />
                                    </div>
                                )}

                                <div className={`max-w-[78%] space-y-2`}>
                                    <div
                                        className={`px-4 py-3 text-xs leading-relaxed ${ isUser ? 'rounded-2xl rounded-tr-sm bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)]' : 'rounded-2xl rounded-tl-sm bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]' }`}
                                    >
                                        {isUser ? (
                                            <div className="whitespace-pre-wrap">{msg.content}</div>
                                        ) : (
                                            <div dangerouslySetInnerHTML={{ __html: formatMarkdownToHtml(msg.content) }} />
                                        )}
                                        <div className={`text-[10px] mt-1.5 text-right ${isUser ? 'text-[var(--color-primary)]/70' : 'text-[var(--text-tertiary)]'}`}>
                                            {msg.time}
                                        </div>
                                    </div>

                                    {/* 8-Step Write Confirmation Card */}
                                    {msg.proposedAction && msg.actionStatus === 'pending' && (
                                        <div className="rounded-xl border border-[var(--color-primary)]/35 bg-[var(--color-primary-soft)] p-3.5 space-y-2.5 text-xs">
                                            <div className="flex items-center justify-between">
                                                <span className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                                                    <CheckCircle2 className="w-4 h-4 text-[var(--color-primary)]" />
                                                    Authorization Required: {msg.proposedAction.title}
                                                </span>
                                                <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[10px] text-[var(--color-primary)]">
                                                    {msg.proposedAction.moduleName}
                                                </span>
                                            </div>
                                            <div className="text-[var(--text-secondary)]">{msg.proposedAction.summary}</div>
                                            <div className="flex gap-2">
                                                <button
                                                    disabled={executingId === msgKey}
                                                    onClick={() => handleConfirmAction(msgKey, msg.proposedAction!)}
                                                    className="px-3.5 py-1.5 rounded-lg bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold hover:bg-[var(--color-primary)] disabled:opacity-50"
                                                >
                                                    {executingId === msgKey ? 'Executing...' : 'Confirm & Execute'}
                                                </button>
                                                <button
                                                    onClick={() =>
                                                        setMessages((prev) =>
                                                            prev.map((m) => (m.id === msgKey ? { ...m, actionStatus: 'cancelled' } : m))
                                                        )
                                                    }
                                                    className="px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--hover-bg)] flex items-center gap-1"
                                                >
                                                    <X className="w-3.5 h-3.5" /> Cancel
                                                </button>
                                            </div>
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
                    })}

                    {typing && (
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] flex items-center justify-center">
                                <Sparkles className="w-4 h-4 text-[var(--text-primary)] animate-pulse" />
                            </div>
                            <div className="px-4 py-2.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-secondary)]">
                                Analyzing live BMS data...
                            </div>
                        </div>
                    )}
                    <div ref={endRef} />
                </div>

                {/* Quick Prompts + Input */}
                <div className="p-4 border-t border-[var(--border-color)] bg-[var(--bg-elevated)] space-y-3">
                    <div className="flex flex-wrap gap-1.5">
                        {QUICK_PROMPTS.map((q) => (
                            <button
                                key={q}
                                onClick={() => send(q)}
                                className="px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[11px] text-[var(--text-secondary)] hover:border-[var(--color-primary)]/35 hover:text-[var(--text-primary)] transition-all"
                            >
                                {q}
                            </button>
                        ))}
                    </div>

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            send(input);
                        }}
                        className="flex gap-2"
                    >
                        <input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Ask NEXORA AI about leads, projects, invoices, revenue, workload, or request an action..."
                            className="flex-1 px-4 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                        />
                        <button
                            type="submit"
                            disabled={!input.trim() || typing}
                            className="px-4 py-2.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
                        >
                            <Send className="w-3.5 h-3.5" /> Send
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
