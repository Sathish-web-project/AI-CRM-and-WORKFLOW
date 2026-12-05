import React, { useState } from 'react';
import {
  Sparkles,
  Send,
  RefreshCw,
  AlertTriangle,
  Plus,
  Save,
  Copy,
  Check,
} from 'lucide-react';
import api from '../../utils/api';
import { PortfolioItem } from './portfolioTypes';

const SUGGESTED_PROMPTS = [
  { label: 'Generate a professional project description', mode: 'description' },
  { label: 'Create a case study for this project', mode: 'case_study' },
  { label: 'Summarize this project for my company website', mode: 'summary' },
  { label: 'Suggest the best portfolio category', mode: 'category' },
  { label: 'Generate SEO content', mode: 'seo' },
  { label: 'Identify key project features', mode: 'highlights' },
  { label: 'Create project highlights', mode: 'highlights' },
  { label: 'Rewrite this description professionally', mode: 'improve' },
  { label: 'Prepare a client-friendly project overview', mode: 'client_friendly' },
];

export default function PortfolioAIAssistantView({
  projects,
  onInsertToPortfolio,
  onSaveDraftProject,
}: {
  projects: PortfolioItem[];
  onInsertToPortfolio: (aiData: any, sourceProject?: PortfolioItem | null) => void;
  onSaveDraftProject: (aiData: any, sourceProject?: PortfolioItem | null) => Promise<void>;
}) {
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [promptInput, setPromptInput] = useState('');
  const [manualTitle, setManualTitle] = useState('');
  const [manualTechs, setManualTechs] = useState('');
  const [manualChallenge, setManualChallenge] = useState('');
  const [manualSolution, setManualSolution] = useState('');
  const [busy, setBusy] = useState(false);
  const [lastMode, setLastMode] = useState('full');
  const [generatedOutput, setGeneratedOutput] = useState('');
  const [structuredResult, setStructuredResult] = useState<any>(null);
  const [missingInfo, setMissingInfo] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    {
      role: 'assistant',
      text: 'Welcome to SR WEBWORKS AI Portfolio Assistant. Select an existing portfolio project (or enter verified project notes), then choose a prompt. I never invent clients, tech stacks, or results — missing info is flagged cleanly for human review.',
    },
  ]);

  const selectedProject = projects.find((p) => p.id === selectedProjectId) || null;

  const runPrompt = async (promptText: string, mode: string) => {
    setBusy(true);
    setLastMode(mode);
    setMessages((prev) => [...prev, { role: 'user', text: promptText }]);
    try {
      const payload = {
        mode,
        customPrompt: promptText,
        portfolioId: selectedProject?.id,
        title: selectedProject?.title || manualTitle,
        clientName: selectedProject?.clientName,
        showClientName: selectedProject?.showClientName,
        category: selectedProject?.category,
        technologies:
          selectedProject?.technologies ||
          manualTechs.split(',').map((s) => s.trim()).filter(Boolean),
        problemStatement: selectedProject?.challenges || selectedProject?.problemStatement || manualChallenge,
        solution: selectedProject?.solutionsProvided || selectedProject?.solution || manualSolution,
        deliverables: selectedProject?.deliverables || [],
        outcomes: selectedProject?.outcomes || selectedProject?.businessImpact || '',
      };

      const res = await api.post('/modules/portfolio/ai-assist', payload);
      const d = res.data?.data;
      if (d) {
        setStructuredResult(d);
        setGeneratedOutput(d.assistantReply || d.description || '');
        setMissingInfo(Array.isArray(d.missingInformation) ? d.missingInformation : []);
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', text: d.assistantReply || d.description || 'Draft prepared.' },
        ]);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left: Project Context & Suggested Prompts */}
      <div className="lg:col-span-5 space-y-4">
        <div className="crm-card p-5 space-y-3 text-xs">
          <h3 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[var(--color-primary)]" /> Verified Project Source Input
          </h3>
          <div>
            <label className="block font-semibold text-[var(--text-secondary)] mb-1">Select Existing Portfolio Record</label>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]"
            >
              <option value="">Select existing portfolio record</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.portfolioCode} — {p.title} ({p.status})</option>
              ))}
            </select>
          </div>

          {!selectedProject && (
            <div className="space-y-2 pt-1">
              <input value={manualTitle} onChange={(e) => setManualTitle(e.target.value)} placeholder="Enter project title" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
              <input value={manualTechs} onChange={(e) => setManualTechs(e.target.value)} placeholder="Enter confirmed technologies" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
              <textarea rows={2} value={manualChallenge} onChange={(e) => setManualChallenge(e.target.value)} placeholder="Enter verified client problem / challenge" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
              <textarea rows={2} value={manualSolution} onChange={(e) => setManualSolution(e.target.value)} placeholder="Enter solution implemented" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
            </div>
          )}

          <div className="pt-2 border-t border-[var(--border-color)]">
            <div className="font-semibold text-[var(--text-secondary)] mb-2">Suggested AI Prompts</div>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_PROMPTS.map((sp) => (
                <button
                  key={sp.label}
                  type="button"
                  disabled={busy}
                  onClick={() => runPrompt(sp.label, sp.mode)}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)] text-[11px] text-left text-[var(--text-primary)] cursor-pointer transition-all"
                >
                  {sp.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Missing Data Accuracy Notice */}
        {missingInfo.length > 0 && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-[var(--color-warning)] space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" /> Missing Factual Information Detected
            </div>
            <p className="m-0">To prevent fabricated content, please supply: {missingInfo.join(', ')}</p>
          </div>
        )}
      </div>

      {/* Right: Conversational Chat + Editable AI Draft Workspace */}
      <div className="lg:col-span-7 space-y-4">
        <div className="crm-card p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">AI Portfolio Studio (Draft Mode • Review Required)</h3>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold">Zero-Fabrication Guard</span>
          </div>

          <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-xl text-xs whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-[var(--color-primary-soft)] text-[var(--text-primary)] ml-8 border border-[var(--color-primary)]/25'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] mr-6 border border-[var(--border-color)]'
                }`}
              >
                <div className="text-[10px] font-bold uppercase mb-0.5 text-[var(--color-primary)]">
                  {m.role === 'user' ? 'You' : 'SR WEBWORKS AI'}
                </div>
                {m.text}
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!promptInput.trim() || busy) return;
              const txt = promptInput.trim();
              setPromptInput('');
              runPrompt(txt, 'full');
            }}
            className="flex gap-2"
          >
            <input
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              placeholder="Ask AI to rewrite, summarize, extract SEO, or prepare a case study..."
              className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
            />
            <button type="submit" disabled={busy} className="crm-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5">
              <Send className="w-3.5 h-3.5" /> {busy ? 'Thinking...' : 'Ask AI'}
            </button>
          </form>
        </div>

        {/* Editable Output Preview + Actions */}
        <div className="crm-card p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-bold text-[var(--text-primary)] m-0 uppercase tracking-wider">Editable AI Draft Preview</h4>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => runPrompt('Regenerate professional draft cleanly', lastMode)}
                className="crm-btn-secondary px-2.5 py-1 text-xs inline-flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" /> Regenerate
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(generatedOutput);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="crm-btn-secondary px-2.5 py-1 text-xs inline-flex items-center gap-1"
              >
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />} {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <textarea
            rows={8}
            value={generatedOutput}
            onChange={(e) => setGeneratedOutput(e.target.value)}
            placeholder="Enter AI generated draft content appears here for your review & editing"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] leading-relaxed"
          />

          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              disabled={!structuredResult}
              onClick={() =>
                onSaveDraftProject(
                  { ...structuredResult, customEditedText: generatedOutput },
                  selectedProject
                )
              }
              className="crm-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <Save className="w-3.5 h-3.5" /> Save as Draft Entry
            </button>
            <button
              type="button"
              disabled={!structuredResult}
              onClick={() =>
                onInsertToPortfolio(
                  { ...structuredResult, customEditedText: generatedOutput },
                  selectedProject
                )
              }
              className="crm-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" /> Insert into Portfolio Form
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
