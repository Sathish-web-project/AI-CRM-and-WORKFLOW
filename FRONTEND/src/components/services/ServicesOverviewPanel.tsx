import React, { useMemo } from 'react';
import {
  Briefcase,
  CheckCircle2,
  PauseCircle,
  Star,
  FolderTree,
  MessageSquare,
  FileClock,
  FileCheck2,
  Activity,
  Award,
  TrendingUp,
  ArrowUpRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { formatINR } from '../../utils/rbac';
import type {
  ServiceActivityItem,
  ServiceCategoryItem,
  ServiceItem,
  ServiceProposalItem,
} from './serviceTypes';

interface ServicesOverviewPanelProps {
  services: ServiceItem[];
  categories: ServiceCategoryItem[];
  proposals: ServiceProposalItem[];
  activities: ServiceActivityItem[];
  inquiries: any[];
  deals: any[];
  onSelectService: (srv: ServiceItem) => void;
  onJumpTab: (tab: string) => void;
}

export default function ServicesOverviewPanel({
  services,
  categories,
  proposals,
  activities,
  inquiries,
  deals,
  onSelectService,
  onJumpTab,
}: ServicesOverviewPanelProps) {
  const kpiStats = useMemo(() => {
    const active = services.filter((s) => s.status === 'Active').length;
    const inactive = services.filter((s) => s.status === 'Inactive').length;
    const featured = services.filter((s) => s.featured).length;
    const pendingProposals = proposals.filter((p) => p.status === 'Draft' || p.status === 'Sent').length;
    const acceptedProposals = proposals.filter((p) => p.status === 'Accepted').length;
    return {
      totalServices: services.length,
      activeServices: active,
      inactiveServices: inactive,
      featuredServices: featured,
      totalCategories: categories.length,
      totalInquiries: inquiries.length,
      pendingProposals,
      acceptedProposals,
    };
  }, [services, categories, proposals, inquiries]);

  // A. Service Distribution across categories
  const categoryDistribution = useMemo(() => {
    const map = new Map<string, number>();
    categories.forEach((c) => map.set(c.name, 0));
    services.forEach((s) => {
      const cat = s.category || 'Uncategorized';
      map.set(cat, (map.get(cat) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([name, count]) => ({
        name: name.length > 16 ? `${name.slice(0, 14)}..` : name,
        fullName: name,
        count,
      }))
      .sort((a, b) => b.count - a.count);
  }, [services, categories]);

  // B & F. Service Performance & Top Performing Ranking
  const rankedServices = useMemo(() => {
    return services
      .map((srv) => {
        const srvNameLower = srv.name.toLowerCase();
        const srvCodeLower = srv.serviceCode.toLowerCase();
        const inqCount = inquiries.filter((inq) => {
          const text = `${inq.title || ''} ${inq.projectType || ''} ${inq.notes || ''}`.toLowerCase();
          return text.includes(srvNameLower) || text.includes(srvCodeLower) || (srv.category && String(inq.projectType || '').toLowerCase() === srv.category.toLowerCase());
        }).length;
        const linkedProps = proposals.filter(
          (p) => p.serviceId === srv.id || String(p.serviceName || '').toLowerCase() === srvNameLower
        );
        const acceptedCount = linkedProps.filter((p) => p.status === 'Accepted').length;
        const linkedDeals = deals.filter(
          (d) => String(d.serviceName || d.service || '').toLowerCase() === srvNameLower
        );
        const totalValue = linkedProps
          .filter((p) => p.status === 'Accepted')
          .reduce((sum, p) => sum + (Number(p.totalAmount) || 0), 0);
        const score = inqCount * 2 + linkedProps.length * 3 + acceptedCount * 5 + linkedDeals.length * 4;
        return {
          service: srv,
          inquiries: inqCount,
          proposalsCount: linkedProps.length,
          acceptedCount,
          dealsCount: linkedDeals.length,
          revenueValue: totalValue,
          score,
        };
      })
      .sort((a, b) => b.score - a.score || b.inquiries - a.inquiries);
  }, [services, inquiries, proposals, deals]);

  // E. Proposal Overview
  const proposalBreakdown = useMemo(() => {
    const statuses: Array<{ status: ServiceProposalItem['status']; colorVar: string }> = [
      { status: 'Draft', colorVar: 'var(--text-secondary)' },
      { status: 'Sent', colorVar: 'var(--color-info)' },
      { status: 'Accepted', colorVar: 'var(--color-success)' },
      { status: 'Rejected', colorVar: 'var(--color-danger)' },
      { status: 'Expired', colorVar: 'var(--color-warning)' },
    ];
    return statuses.map((item) => {
      const matched = proposals.filter((p) => p.status === item.status);
      return {
        ...item,
        count: matched.length,
        value: matched.reduce((s, p) => s + (Number(p.totalAmount) || 0), 0),
      };
    });
  }, [proposals]);

  const kpiCards = [
    { label: 'Total Services', value: kpiStats.totalServices, icon: <Briefcase className="w-4 h-4" />, accent: 'var(--color-primary)', tab: 'all' },
    { label: 'Active Services', value: kpiStats.activeServices, icon: <CheckCircle2 className="w-4 h-4" />, accent: 'var(--color-success)', tab: 'all' },
    { label: 'Inactive Services', value: kpiStats.inactiveServices, icon: <PauseCircle className="w-4 h-4" />, accent: 'var(--color-warning)', tab: 'all' },
    { label: 'Featured Services', value: kpiStats.featuredServices, icon: <Star className="w-4 h-4" />, accent: 'var(--color-highlight)', tab: 'all' },
    { label: 'Total Categories', value: kpiStats.totalCategories, icon: <FolderTree className="w-4 h-4" />, accent: 'var(--color-secondary)', tab: 'categories' },
    { label: 'Client Inquiries', value: kpiStats.totalInquiries, icon: <MessageSquare className="w-4 h-4" />, accent: 'var(--color-info)', tab: 'inquiries' },
    { label: 'Pending Proposals', value: kpiStats.pendingProposals, icon: <FileClock className="w-4 h-4" />, accent: 'var(--color-warning)', tab: 'proposals' },
    { label: 'Accepted Proposals', value: kpiStats.acceptedProposals, icon: <FileCheck2 className="w-4 h-4" />, accent: 'var(--color-success)', tab: 'proposals' },
  ];

  return (
    <div className="space-y-6">
      {/* 8 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
        {kpiCards.map((k) => (
          <div
            key={k.label}
            onClick={() => onJumpTab(k.tab)}
            className="crm-card p-3.5 cursor-pointer hover:border-[var(--color-primary)]/45 transition-all flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-semibold text-[var(--text-secondary)] truncate">{k.label}</span>
              <span
                className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: `color-mix(in srgb, ${k.accent} 14%, transparent)`,
                  color: k.accent,
                }}
              >
                {k.icon}
              </span>
            </div>
            <div className="text-2xl font-extrabold font-numbers text-[var(--text-primary)] mt-2">{k.value}</div>
          </div>
        ))}
      </div>

      {/* Row 1: A. Service Distribution & E. Proposal Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 crm-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">A. Service Distribution by Category</h3>
              <p className="text-[11px] text-[var(--text-secondary)] m-0 mt-0.5">Live catalog coverage across registered categories</p>
            </div>
            <button
              type="button"
              onClick={() => onJumpTab('categories')}
              className="text-xs font-semibold text-[var(--color-primary)] hover:underline bg-transparent border-none cursor-pointer"
            >
              Manage Categories →
            </button>
          </div>
          {services.length === 0 ? (
            <div className="h-56 rounded-xl border border-dashed border-[var(--border-color)] flex items-center justify-center text-xs text-[var(--text-tertiary)]">
              Add services to visualize category distribution.
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                  <XAxis dataKey="name" stroke="var(--text-tertiary)" fontSize={10} />
                  <YAxis allowDecimals={false} stroke="var(--text-tertiary)" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--chart-tooltip-bg)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-primary)',
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" name="Services" fill="#269B76" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 crm-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">E. Proposal Overview</h3>
              <p className="text-[11px] text-[var(--text-secondary)] m-0 mt-0.5">Quotation lifecycle across Draft → Accepted</p>
            </div>
            <button
              type="button"
              onClick={() => onJumpTab('proposals')}
              className="text-xs font-semibold text-[var(--color-primary)] hover:underline bg-transparent border-none cursor-pointer"
            >
              Proposals →
            </button>
          </div>
          <div className="space-y-2">
            {proposalBreakdown.map((item) => (
              <div
                key={item.status}
                className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.colorVar }} />
                  <span className="font-semibold text-[var(--text-primary)]">{item.status}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[var(--text-secondary)]">{item.count} quotation(s)</span>
                  <span className="font-bold text-[var(--text-primary)]">{formatINR(item.value)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: B & F Service Performance / Top Performing + C Activities + D Recent Inquiries */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* B & F: Popular & Top Performing Services */}
        <div className="crm-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2 m-0">
              <Award className="w-4 h-4 text-[var(--color-highlight)]" /> B &amp; F. Top Performing Services
            </h3>
            <TrendingUp className="w-4 h-4 text-[var(--color-success)]" />
          </div>
          {rankedServices.length === 0 ? (
            <div className="p-6 rounded-xl border border-dashed border-[var(--border-color)] text-xs text-[var(--text-tertiary)] text-center">
              No catalog services recorded yet.
            </div>
          ) : (
            <div className="space-y-2 text-xs">
              {rankedServices.slice(0, 5).map((row, idx) => (
                <div
                  key={row.service.id}
                  onClick={() => onSelectService(row.service)}
                  className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/40 cursor-pointer flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-[var(--text-primary)] truncate">
                      #{idx + 1} {row.service.name}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {row.inquiries} inquiry • {row.proposalsCount} proposal • {row.acceptedCount} accepted
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-bold text-[var(--color-primary)]">
                      {row.revenueValue > 0 ? formatINR(row.revenueValue) : formatINR(row.service.startingPrice)}
                    </div>
                    <div className="text-[10px] text-[var(--text-tertiary)]">
                      {row.revenueValue > 0 ? 'Converted' : 'Base price'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* C: Recent Service Activities */}
        <div className="crm-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2 m-0">
            <Activity className="w-4 h-4 text-[var(--color-primary)]" /> C. Recent Service Activities
          </h3>
          {activities.length === 0 ? (
            <div className="p-6 rounded-xl border border-dashed border-[var(--border-color)] text-xs text-[var(--text-tertiary)] text-center">
              Service creation, activation, and proposal updates will appear here automatically.
            </div>
          ) : (
            <div className="space-y-2 text-xs max-h-64 overflow-y-auto pr-1">
              {activities.slice(0, 8).map((act) => (
                <div
                  key={act.id}
                  className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--color-primary)]">{act.action}</span>
                    <span className="text-[10px] text-[var(--text-tertiary)]">
                      {String(act.timestamp || '').slice(0, 10)}
                    </span>
                  </div>
                  <div className="font-semibold text-[var(--text-primary)] truncate">{act.serviceName}</div>
                  <div className="text-[11px] text-[var(--text-secondary)] truncate">{act.details}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* D: Recent Client Inquiries */}
        <div className="crm-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2 m-0">
              <MessageSquare className="w-4 h-4 text-[var(--color-info)]" /> D. Recent Client Inquiries
            </h3>
            <button
              type="button"
              onClick={() => onJumpTab('inquiries')}
              className="text-xs font-semibold text-[var(--color-primary)] hover:underline bg-transparent border-none cursor-pointer inline-flex items-center gap-0.5"
            >
              All <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
          {inquiries.length === 0 ? (
            <div className="p-6 rounded-xl border border-dashed border-[var(--border-color)] text-xs text-[var(--text-tertiary)] text-center">
              No client service inquiries recorded yet.
            </div>
          ) : (
            <div className="space-y-2 text-xs max-h-64 overflow-y-auto pr-1">
              {inquiries.slice(0, 6).map((inq) => (
                <div
                  key={inq.id}
                  onClick={() => onJumpTab('inquiries')}
                  className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/40 cursor-pointer space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--text-primary)] truncate">{inq.name || inq.title}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--color-primary-soft)] text-[var(--color-primary)] shrink-0">
                      {inq.status || 'New'}
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] truncate">
                    {inq.projectType || inq.title || 'Service Inquiry'} • {inq.email || 'No email'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
