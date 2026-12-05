import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Calendar,
  Check,
  Clock,
  Eye,
  Mail,
  Phone,
  Plus,
  TrendingUp,
} from 'lucide-react';
import {
  FollowUpFilterMode,
  LeadRecord,
  LeadStageKey,
  PIPELINE_STAGES,
  formatShortDate,
  getFollowUpBucket,
  getInitials,
  priorityBadgeClasses,
  scoreMeta,
} from './leadTypes';

interface LeadFollowUpsPanelProps {
  leads: LeadRecord[];
  onSelectLead: (lead: LeadRecord) => void;
  onCompleteFollowUp: (lead: LeadRecord) => Promise<void>;
  onReschedule: (lead: LeadRecord) => void;
}

export const LeadFollowUpsPanel: React.FC<LeadFollowUpsPanelProps> = ({
  leads,
  onSelectLead,
  onCompleteFollowUp,
  onReschedule,
}) => {
  const [filter, setFilter] = useState<FollowUpFilterMode>('all');

  const followUpLeads = useMemo(() => {
    return leads.filter(
      (l) => l.status === 'Follow Up' || Boolean(l.followUpDate) || (l.followUpHistory || []).length > 0
    );
  }, [leads]);

  const counts = useMemo(() => {
    const today = followUpLeads.filter((l) => getFollowUpBucket(l) === 'today').length;
    const upcoming = followUpLeads.filter((l) => getFollowUpBucket(l) === 'upcoming').length;
    const overdue = followUpLeads.filter((l) => getFollowUpBucket(l) === 'overdue').length;
    const completed = followUpLeads.filter((l) => getFollowUpBucket(l) === 'completed').length;
    return { all: followUpLeads.length, today, upcoming, overdue, completed };
  }, [followUpLeads]);

  const displayed = useMemo(() => {
    if (filter === 'all') return followUpLeads;
    return followUpLeads.filter((l) => getFollowUpBucket(l) === filter);
  }, [followUpLeads, filter]);

  const pills: Array<{ id: FollowUpFilterMode; label: string; count: number }> = [
    { id: 'all', label: 'All Follow-Ups', count: counts.all },
    { id: 'today', label: 'Today', count: counts.today },
    { id: 'upcoming', label: 'Upcoming', count: counts.upcoming },
    { id: 'overdue', label: 'Overdue', count: counts.overdue },
    { id: 'completed', label: 'Completed', count: counts.completed },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {pills.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setFilter(p.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition ${
              filter === p.id
                ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/40'
                : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span>{p.label}</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[var(--bg-elevated)] text-[var(--text-primary)]">
              {p.count}
            </span>
          </button>
        ))}
      </div>

      {displayed.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-color)] bg-[var(--bg-card)]/70 p-12 text-center space-y-2">
          <Clock className="w-8 h-8 text-[var(--color-primary)] mx-auto opacity-80" />
          <div className="text-sm font-bold text-[var(--text-primary)]">
            Your upcoming follow-ups will appear here.
          </div>
          <div className="text-xs text-[var(--text-secondary)]">
            Schedule follow-up reminders from any lead profile to keep outreach on track.
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {displayed.map((lead) => {
            const bucket = getFollowUpBucket(lead);
            return (
              <div
                key={lead.id}
                onClick={() => onSelectLead(lead)}
                className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[var(--color-primary)]/45 p-4 space-y-3 cursor-pointer transition"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-bold text-xs flex items-center justify-center shrink-0">
                      {getInitials(lead.name)}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-[var(--text-primary)] truncate">{lead.name}</div>
                      <div className="text-[11px] text-[var(--text-secondary)] truncate">
                        {lead.projectType || 'Inquiry'} • {lead.assigned}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${priorityBadgeClasses(lead.priority)}`}
                  >
                    {lead.priority}
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                    <Calendar className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                    {lead.followUpDate ? formatShortDate(lead.followUpDate) : 'Due Follow-Up'}
                    {lead.followUpTime ? ` • ${lead.followUpTime}` : ''}
                  </span>
                  {bucket === 'overdue' && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--color-danger)]">
                      <AlertTriangle className="w-3 h-3" /> Overdue
                    </span>
                  )}
                  {bucket === 'completed' && (
                    <span className="text-[10px] font-bold text-[var(--color-success)]">Completed</span>
                  )}
                </div>

                <div className="text-[11px] text-[var(--text-secondary)] space-y-1">
                  <div className="flex items-center gap-1.5 truncate">
                    <Mail className="w-3 h-3" /> {lead.email || '—'}
                  </div>
                  <div className="flex items-center gap-1.5 truncate">
                    <Phone className="w-3 h-3" /> {lead.phone || '—'}
                  </div>
                  {lead.followUpNotes && (
                    <p className="text-[var(--text-primary)] line-clamp-2 pt-1">{lead.followUpNotes}</p>
                  )}
                </div>

                <div
                  className="pt-2.5 border-t border-[var(--border-color)] flex items-center justify-between gap-2 text-xs"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onSelectLead(lead)}
                    className="inline-flex items-center gap-1 text-[var(--color-primary)] font-semibold hover:underline cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" /> View Lead
                  </button>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onReschedule(lead)}
                      className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] font-semibold cursor-pointer"
                    >
                      Reschedule
                    </button>
                    {bucket !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => onCompleteFollowUp(lead)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-[var(--color-success)] font-semibold cursor-pointer"
                      >
                        <Check className="w-3 h-3" /> Done
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface LeadPipelineBoardProps {
  leads: LeadRecord[];
  onSelectLead: (lead: LeadRecord) => void;
  onAddLeadInStage: (apiStatus: string) => void;
  onMoveStage: (lead: LeadRecord, nextStage: LeadStageKey) => Promise<void>;
}

export const LeadPipelineBoard: React.FC<LeadPipelineBoardProps> = ({
  leads,
  onSelectLead,
  onAddLeadInStage,
  onMoveStage,
}) => {
  const [draggedLeadId, setDraggedLeadId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<LeadStageKey | null>(null);

  return (
    <div className="flex gap-4 overflow-x-auto pb-3 items-start">
      {PIPELINE_STAGES.map((stage) => {
        const colLeads = leads.filter((l) => l.stageKey === stage.key);
        const isOver = dragOverStage === stage.key;

        return (
          <div
            key={stage.key}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              if (dragOverStage !== stage.key) setDragOverStage(stage.key);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                setDragOverStage(null);
              }
            }}
            onDrop={async (e) => {
              e.preventDefault();
              const id = draggedLeadId || e.dataTransfer.getData('text/plain');
              setDragOverStage(null);
              setDraggedLeadId(null);
              if (!id) return;
              const targetLead = leads.find((l) => l.id === id);
              if (!targetLead || targetLead.stageKey === stage.key) return;
              await onMoveStage(targetLead, stage.key);
            }}
            className={`w-[270px] min-w-[270px] rounded-2xl border flex flex-col shrink-0 transition ${
              isOver
                ? 'bg-[var(--color-primary-soft)]/50 border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/25'
                : 'bg-[var(--bg-card)] border-[var(--border-color)]'
            }`}
          >
            <div className="h-1 rounded-t-2xl" style={{ backgroundColor: stage.accent }} />
            <div className="px-3.5 py-3 border-b border-[var(--border-color)] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: stage.accent }} />
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] truncate">
                  {stage.key}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-color)]">
                  {colLeads.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onAddLeadInStage(stage.apiStatus)}
                className="p-1 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--color-primary)] cursor-pointer"
                title={`Add lead in ${stage.key}`}
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="p-2.5 space-y-2.5 min-h-[240px]">
              {colLeads.length === 0 ? (
                <div className="h-36 rounded-xl border border-dashed border-[var(--border-color)] bg-[var(--bg-elevated)]/25 flex flex-col items-center justify-center text-center p-3 text-[11px] text-[var(--text-secondary)]">
                  No leads in {stage.key}
                </div>
              ) : (
                colLeads.map((lead) => {
                  const sMeta = scoreMeta(lead.score);
                  return (
                    <div
                      key={lead.id}
                      draggable
                      onDragStart={(e) => {
                        setDraggedLeadId(lead.id);
                        e.dataTransfer.setData('text/plain', lead.id);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onDragEnd={() => {
                        setDraggedLeadId(null);
                        setDragOverStage(null);
                      }}
                      onClick={() => onSelectLead(lead)}
                      className="p-3 rounded-xl bg-[var(--bg-elevated)]/70 hover:bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/45 space-y-2 cursor-pointer transition"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold text-[var(--color-primary)]">
                          {lead.leadCode}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${priorityBadgeClasses(lead.priority)}`}
                        >
                          {lead.priority}
                        </span>
                      </div>
                      <div>
                        <div className="font-bold text-sm text-[var(--text-primary)] truncate">{lead.name}</div>
                        <div className="text-[11px] text-[var(--text-secondary)] truncate">
                          {lead.projectType || 'Project Inquiry'}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] text-[var(--text-secondary)]">
                          <span>Score</span>
                          <span className={`font-bold ${sMeta.textClass}`}>{lead.score}/100</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[var(--bg-card)] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${lead.score}%`, backgroundColor: sMeta.barColor }}
                          />
                        </div>
                      </div>
                      <div className="pt-2 border-t border-[var(--border-color)] flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                        <span className="font-semibold text-[var(--text-primary)] truncate">{lead.value}</span>
                        <span>{lead.followUpDate ? formatShortDate(lead.followUpDate) : lead.date}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

const CHART_PALETTE = ['#269B76', '#D6A85F', '#3985B9', '#55B58D', '#D95757', '#83C9A7'];

export const LeadAnalyticsPanel: React.FC<{ leads: LeadRecord[] }> = ({ leads }) => {
  const [range, setRange] = useState<'all' | '30d' | '90d' | 'month'>('all');

  const scopedLeads = useMemo(() => {
    const now = Date.now();
    if (range === 'all') return leads;
    if (range === 'month') {
      const ym = new Date().toISOString().slice(0, 7);
      return leads.filter((l) => l.createdAtIso.startsWith(ym));
    }
    const days = range === '30d' ? 30 : 90;
    const cutoff = now - days * 86400000;
    return leads.filter((l) => new Date(l.createdAtIso).getTime() >= cutoff);
  }, [leads, range]);

  const kpis = useMemo(() => {
    const total = scopedLeads.length;
    const qualified = scopedLeads.filter((l) => l.stageKey === 'Qualified').length;
    const converted = scopedLeads.filter((l) => l.stageKey === 'Converted').length;
    const avgScore =
      total > 0 ? Math.round(scopedLeads.reduce((s, l) => s + l.score, 0) / total) : 0;
    const convRate = total > 0 ? Math.round((converted / total) * 100) : 0;
    const fuTotal = scopedLeads.filter((l) => Boolean(l.followUpDate)).length;
    const fuDone = scopedLeads.filter((l) => l.followUpStatus === 'Completed').length;
    const fuRate = fuTotal > 0 ? Math.round((fuDone / fuTotal) * 100) : 0;
    return { total, qualified, converted, avgScore, convRate, fuRate };
  }, [scopedLeads]);

  const byProjectType = useMemo(() => {
    const map = new Map<string, number>();
    scopedLeads.forEach((l) => {
      const k = l.projectType || 'Unspecified';
      map.set(k, (map.get(k) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([name, count]) => ({ name: name.length > 18 ? `${name.slice(0, 16)}…` : name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [scopedLeads]);

  const byPriority = useMemo(() => {
    return ['High', 'Medium', 'Low'].map((p) => ({
      name: p,
      value: scopedLeads.filter((l) => l.priority === p).length,
    }));
  }, [scopedLeads]);

  const bySource = useMemo(() => {
    const map = new Map<string, number>();
    scopedLeads.forEach((l) => {
      const k = l.source || 'Manual';
      map.set(k, (map.get(k) || 0) + 1);
    });
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [scopedLeads]);

  const monthlyTrend = useMemo(() => {
    const map = new Map<string, number>();
    scopedLeads.forEach((l) => {
      const ym = l.createdAtIso.slice(0, 7);
      map.set(ym, (map.get(ym) || 0) + 1);
    });
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, leadsCount]) => ({ month, leadsCount }));
  }, [scopedLeads]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
          <TrendingUp className="w-4 h-4 text-[var(--color-primary)]" />
          <span>Lead Acquisition &amp; Conversion Analytics</span>
        </div>
        <div className="flex items-center gap-1.5">
          {[
            { id: 'all', label: 'All Time' },
            { id: '30d', label: 'Last 30 Days' },
            { id: '90d', label: 'Last 90 Days' },
            { id: 'month', label: 'This Month' },
          ].map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                range === r.id
                  ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/40'
                  : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-color)]'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Real KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
        <div className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
          <div className="text-[var(--text-secondary)]">Total Leads</div>
          <div className="text-2xl font-bold text-[var(--text-primary)] mt-1">{kpis.total}</div>
        </div>
        <div className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
          <div className="text-[var(--text-secondary)]">Qualified</div>
          <div className="text-2xl font-bold text-[var(--color-primary)] mt-1">{kpis.qualified}</div>
        </div>
        <div className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
          <div className="text-[var(--text-secondary)]">Converted</div>
          <div className="text-2xl font-bold text-[var(--color-success)] mt-1">{kpis.converted}</div>
        </div>
        <div className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
          <div className="text-[var(--text-secondary)]">Conversion Rate</div>
          <div className="text-2xl font-bold text-[var(--color-highlight)] mt-1">{kpis.convRate}%</div>
        </div>
        <div className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
          <div className="text-[var(--text-secondary)]">Avg Lead Score</div>
          <div className="text-2xl font-bold text-[var(--text-primary)] mt-1">{kpis.avgScore}</div>
        </div>
        <div className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
          <div className="text-[var(--text-secondary)]">Follow-Up Completion</div>
          <div className="text-2xl font-bold text-[var(--text-primary)] mt-1">{kpis.fuRate}%</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Leads by Project Type
          </h4>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byProjectType}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-color)',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" fill="#269B76" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Leads by Priority &amp; Source
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={byPriority} dataKey="value" nameKey="name" innerRadius={42} outerRadius={72} paddingAngle={4}>
                  {byPriority.map((_, i) => (
                    <Cell key={i} fill={CHART_PALETTE[i % CHART_PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-color)',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bySource}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-color)',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" fill="#D6A85F" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-2 p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Lead Acquisition Trend
          </h4>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                <XAxis dataKey="month" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-color)',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Line type="monotone" dataKey="leadsCount" stroke="#269B76" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
