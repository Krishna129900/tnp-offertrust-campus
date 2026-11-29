'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  FileText,
  Clock,
  AlertTriangle,
  ShieldAlert,
  Settings2,
  CheckCircle2,
  XCircle,
  Sparkles,
  Download,
  EyeOff,
  Eye,
  Ticket,
  Copy,
} from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';
import { useToast } from '@/components/ui/Toast';
import type {
  Offer,
  PolicyConfig,
  PolicyViolation,
  HelpdeskTicket,
} from '@/lib/types';
import KPICard from '@/components/ui/KPICard';
import StatusBadge from '@/components/ui/StatusBadge';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Modal from '@/components/ui/Modal';

type TPOTab = 'verification' | 'violations' | 'policy' | 'analytics' | 'tickets';

interface StatsPayload {
  summary: {
    totalOffers: number;
    pendingCount: number;
    activeViolations: number;
    flaggedCount: number;
    medianCTC: number;
    avgCTC: number;
    highestCTC: number;
  };
  branchStats: { branch: string; placementPct: number; verifiedOffers: number }[];
  topRecruiters: { company: string; offers: number; ctcRange: string; roles: string }[];
  statusDistribution: { name: string; value: number; color: string }[];
}

export default function TPODashboard() {
  const { isDarkMode, refreshKey, triggerRefresh } = useApp();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<TPOTab>('verification');
  const [offers, setOffers] = useState<Offer[]>([]);
  const [violations, setViolations] = useState<PolicyViolation[]>([]);
  const [tickets, setTickets] = useState<HelpdeskTicket[]>([]);
  const [policy, setPolicy] = useState<PolicyConfig>({
    regularMinCTC: 0,
    regularMaxCTC: 6,
    dreamMinCTC: 6,
    dreamMaxCTC: 12,
    superDreamMinCTC: 12,
    oneStudentOneDream: true,
  });
  const [stats, setStats] = useState<StatsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [zeroPII, setZeroPII] = useState(false);

  const [circularModalOpen, setCircularModalOpen] = useState(false);
  const [circularDraft, setCircularDraft] = useState('');
  const [draftingCircular, setDraftingCircular] = useState(false);

  const fetchAll = useCallback(async () => {
    try {
      const [offersR, violR, polR, tickR, statsR] = await Promise.all([
        fetch('/api/offers'),
        fetch('/api/violations'),
        fetch('/api/policy'),
        fetch('/api/tickets'),
        fetch('/api/stats'),
      ]);
      const [offersD, violD, polD, tickD, statsD] = await Promise.all([
        offersR.json(),
        violR.json(),
        polR.json(),
        tickR.json(),
        statsR.json(),
      ]);
      setOffers(Array.isArray(offersD) ? offersD : []);
      setViolations(Array.isArray(violD?.violations) ? violD.violations : []);
      if (polD?.superDreamMinCTC !== undefined) setPolicy(polD);
      setTickets(Array.isArray(tickD?.tickets) ? tickD.tickets : []);
      setStats(statsD);
    } catch {
      showToast('Failed to load TPO Command Center data', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/offers').then((r) => r.json()),
      fetch('/api/violations').then((r) => r.json()),
      fetch('/api/policy').then((r) => r.json()),
      fetch('/api/tickets').then((r) => r.json()),
      fetch('/api/stats').then((r) => r.json()),
    ])
      .then(([offersD, violD, polD, tickD, statsD]) => {
        if (!active) return;
        setOffers(Array.isArray(offersD) ? offersD : []);
        setViolations(Array.isArray(violD?.violations) ? violD.violations : []);
        if (polD?.superDreamMinCTC !== undefined) setPolicy(polD);
        setTickets(Array.isArray(tickD?.tickets) ? tickD.tickets : []);
        setStats(statsD);
      })
      .catch(() => {
        if (active) showToast('Failed to load TPO Command Center data', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshKey, showToast]);

  const handleVerifyOffer = async (id: string, verificationStatus: 'Verified' | 'Rejected') => {
    try {
      const res = await fetch(`/api/offers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          verificationStatus,
          verifiedBy: 'TPO Dr. Meena Iyer',
          performedBy: 'TPO Dr. Meena Iyer',
          performedByRole: 'STAFF_TPO',
        }),
      });
      if (!res.ok) throw new Error();
      showToast(`Offer ${verificationStatus}! QR Certificate & Audit Block updated.`, 'success');
      triggerRefresh();
      fetchAll();
    } catch {
      showToast('Failed to update offer verification', 'error');
    }
  };

  const handleViolationAction = async (
    id: string,
    status: 'Waiver Approved' | 'Warning Sent' | 'Resolved'
  ) => {
    try {
      const res = await fetch(`/api/violations/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, resolvedBy: 'TPO Dr. Meena Iyer' }),
      });
      if (!res.ok) throw new Error();
      showToast(`Violation updated: ${status}`, 'success');
      triggerRefresh();
      fetchAll();
    } catch {
      showToast('Failed to update violation', 'error');
    }
  };

  const handleDraftCircular = async (violation?: PolicyViolation) => {
    setDraftingCircular(true);
    setCircularModalOpen(true);
    setCircularDraft('Drafting official campus placement circular using Gemma 4...');
    try {
      const prompt = violation
        ? `Draft an official university Training & Placement Office circular addressing a ${violation.type} policy case (${violation.description}). Include rules on Regular/Dream/Super Dream tiers, One-Student-One-Dream enforcement, and verification deadline.`
        : `Draft an official campus placement circular summarizing current verification deadlines, Dream/Super Dream rules, and anti-fraud offer verification penalties.`;

      const res = await fetch('/api/helpdesk/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'STAFF_TPO',
          messages: [{ role: 'user', content: prompt }],
        }),
      });
      const data = await res.json();
      setCircularDraft(data.reply || 'Unable to generate circular.');
    } catch {
      setCircularDraft('Failed to contact Gemma 4 AI circular drafter.');
    } finally {
      setDraftingCircular(false);
    }
  };

  const handleSavePolicy = async () => {
    try {
      const res = await fetch('/api/policy', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(policy),
      });
      if (!res.ok) throw new Error();
      showToast('Campus Placement Policy saved & sealed to audit trail!', 'success');
      triggerRefresh();
    } catch {
      showToast('Failed to save policy config', 'error');
    }
  };

  const handleResolveTicket = async (id: string) => {
    try {
      const res = await fetch(`/api/tickets/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Resolved' }),
      });
      if (!res.ok) throw new Error();
      showToast('Helpdesk ticket marked Resolved', 'success');
      triggerRefresh();
      fetchAll();
    } catch {
      showToast('Failed to resolve ticket', 'error');
    }
  };

  const handleExportCSV = () => {
    const rows = [
      ['Offer Code', 'Company', 'Role', 'Tier', 'Total CTC (LPA)', 'Verification', 'Lifecycle', ...(zeroPII ? [] : ['Student', 'Branch'])],
      ...offers.map((o) => [
        o.offerCode,
        o.companyName,
        o.role,
        o.offerTier,
        String(o.totalCTC),
        o.verificationStatus,
        o.lifecycleStatus,
        ...(zeroPII ? [] : [o.studentName, o.branch]),
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tnp-offertrust-report-${zeroPII ? 'anonymized' : 'full'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Placement CSV report downloaded!', 'success');
  };

  const pendingOffers = offers.filter((o) => o.verificationStatus === 'Pending');
  const highRiskCount = offers.filter((o) => o.fraudScore > 60).length;

  const tabs: { id: TPOTab; label: string; badge?: number }[] = [
    { id: 'verification', label: 'Verification Queue', badge: pendingOffers.length },
    { id: 'violations', label: 'Violation Queue', badge: violations.filter((v) => v.status === 'Active').length },
    { id: 'policy', label: 'Policy Rule Engine' },
    { id: 'analytics', label: 'Transparency & Analytics' },
    { id: 'tickets', label: 'Escalated Tickets', badge: tickets.filter((t) => t.status !== 'Resolved').length },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Total Offers" value={offers.length} icon={<FileText className="w-5 h-5" />} accentColor="cyan" />
        <KPICard title="Verification Pending" value={pendingOffers.length} icon={<Clock className="w-5 h-5" />} accentColor="amber" />
        <KPICard title="Active Violations" value={violations.filter((v) => v.status === 'Active').length} icon={<AlertTriangle className="w-5 h-5" />} accentColor="amber" />
        <KPICard title="High-Risk Offers (>60)" value={highRiskCount} icon={<ShieldAlert className="w-5 h-5" />} accentColor="crimson" />
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition shrink-0 cursor-pointer ${
              activeTab === tab.id
                ? 'bg-gradient-to-r from-cyan-600 to-emerald-600 text-white'
                : isDarkMode
                  ? 'glass-card text-slate-300 hover:text-white'
                  : 'glass-card text-slate-700 hover:text-slate-950'
            }`}
          >
            {tab.label}
            {tab.badge !== undefined && tab.badge > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-amber-400 text-slate-950 font-bold">
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12">
          <LoadingSpinner label="Syncing TPO Command Center..." />
        </div>
      ) : (
        <>
          {activeTab === 'verification' && (
            <div className="space-y-4">
              {pendingOffers.length === 0 ? (
                <div className="glass-card p-10 text-center text-sm text-[var(--text-secondary)]">
                  All uploaded offers have been processed!
                </div>
              ) : (
                pendingOffers.map((offer) => (
                  <div
                    key={offer.id}
                    className="glass-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs text-cyan-400 font-bold">{offer.offerCode}</span>
                        <h4 className="text-base font-bold text-[var(--text-primary)]">
                          {offer.studentName} ({offer.enrollmentId} • {offer.branch})
                        </h4>
                        <StatusBadge status={offer.verificationStatus} size="sm" />
                      </div>
                      <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                        {offer.companyName} — {offer.role} •{' '}
                        <strong className="text-[var(--text-primary)]">₹{offer.totalCTC} LPA</strong> ({offer.offerTier}) • AI Fraud Score: {offer.fraudScore}/100
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleVerifyOffer(offer.id, 'Verified')}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Approve &amp; Mint QR
                      </button>
                      <button
                        onClick={() => handleVerifyOffer(offer.id, 'Rejected')}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-red-600/90 hover:bg-red-500 text-white cursor-pointer"
                      >
                        <XCircle className="w-4 h-4" />
                        Reject
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'violations' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  onClick={() => handleDraftCircular(violations[0])}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-cyan-600 to-emerald-600 text-white cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  1-Click AI Circular Drafter (Gemma 4)
                </button>
              </div>

              {violations.map((v) => (
                <div key={v.id} className="glass-card p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-base font-bold text-[var(--text-primary)]">{v.studentName}</h4>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400 font-semibold">
                        {v.type}
                      </span>
                      <StatusBadge status={v.status} size="sm" />
                    </div>
                    <span className="text-xs font-mono text-[var(--text-secondary)]">
                      {new Date(v.createdAt).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)]">{v.description}</p>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      onClick={() => handleViolationAction(v.id, 'Waiver Approved')}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                    >
                      Approve Waiver
                    </button>
                    <button
                      onClick={() => handleViolationAction(v.id, 'Warning Sent')}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white cursor-pointer"
                    >
                      Send Official Warning
                    </button>
                    <button
                      onClick={() => handleDraftCircular(v)}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/10 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Draft Notice for Case
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'policy' && (
            <div className="glass-card p-6 space-y-5 max-w-3xl">
              <div className="flex items-center gap-2.5">
                <Settings2 className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  Configurable Campus Placement Policy Engine
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-700/40 space-y-2">
                  <label className="text-xs font-bold text-[var(--text-primary)]">Regular Max CTC (₹ LPA)</label>
                  <input
                    type="number"
                    value={policy.regularMaxCTC}
                    onChange={(e) => setPolicy({ ...policy, regularMaxCTC: Number(e.target.value) })}
                    className={`w-full rounded-lg px-3 py-2 text-sm border ${
                      isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  />
                  <p className="text-[11px] text-[var(--text-secondary)]">Tier: &lt; ₹{policy.regularMaxCTC} LPA</p>
                </div>

                <div className="p-4 rounded-xl bg-slate-900/40 border border-cyan-500/30 space-y-2">
                  <label className="text-xs font-bold text-cyan-400">Dream Range (₹ LPA)</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={policy.dreamMinCTC}
                      onChange={(e) => setPolicy({ ...policy, dreamMinCTC: Number(e.target.value) })}
                      className={`w-full rounded-lg px-2.5 py-2 text-sm border ${
                        isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                      }`}
                    />
                    <span>–</span>
                    <input
                      type="number"
                      value={policy.dreamMaxCTC}
                      onChange={(e) => setPolicy({ ...policy, dreamMaxCTC: Number(e.target.value) })}
                      className={`w-full rounded-lg px-2.5 py-2 text-sm border ${
                        isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-900/40 border border-emerald-500/30 space-y-2">
                  <label className="text-xs font-bold text-emerald-400">Super Dream Min (₹ LPA)</label>
                  <input
                    type="number"
                    value={policy.superDreamMinCTC}
                    onChange={(e) => setPolicy({ ...policy, superDreamMinCTC: Number(e.target.value) })}
                    className={`w-full rounded-lg px-3 py-2 text-sm border ${
                      isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  />
                  <p className="text-[11px] text-[var(--text-secondary)]">Tier: ≥ ₹{policy.superDreamMinCTC} LPA</p>
                </div>
              </div>

              <label className="flex items-center justify-between p-4 rounded-xl border border-cyan-500/30 bg-cyan-500/5 cursor-pointer">
                <div>
                  <p className="text-sm font-bold text-[var(--text-primary)]">
                    Enforce &ldquo;One Student, One Dream Offer&rdquo; Rule
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Automatically flags multi-offer conflicts in real time when students accept another Dream/Super Dream offer.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={policy.oneStudentOneDream}
                  onChange={(e) => setPolicy({ ...policy, oneStudentOneDream: e.target.checked })}
                  className="w-5 h-5 accent-emerald-500"
                />
              </label>

              <button
                onClick={handleSavePolicy}
                className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-gradient-to-r from-cyan-600 to-emerald-600 text-white cursor-pointer"
              >
                Save Policy Configuration
              </button>
            </div>
          )}

          {activeTab === 'analytics' && stats && (
            <div className="space-y-6">
              <div className="glass-card p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap gap-6">
                  <div>
                    <span className="text-xs text-[var(--text-secondary)]">Median Verified CTC</span>
                    <p className="text-xl font-extrabold text-cyan-400">₹{stats.summary.medianCTC} LPA</p>
                  </div>
                  <div>
                    <span className="text-xs text-[var(--text-secondary)]">Average Verified CTC</span>
                    <p className="text-xl font-extrabold text-emerald-400">₹{stats.summary.avgCTC} LPA</p>
                  </div>
                  <div>
                    <span className="text-xs text-[var(--text-secondary)]">Highest Verified CTC</span>
                    <p className="text-xl font-extrabold text-amber-400">₹{stats.summary.highestCTC} LPA</p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  <button
                    onClick={() => setZeroPII((p) => !p)}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                      zeroPII
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                        : 'border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/10'
                    }`}
                  >
                    {zeroPII ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    {zeroPII ? 'Zero-PII Public Mode: ON' : 'Zero-PII Public Mode: OFF'}
                  </button>

                  <button
                    onClick={handleExportCSV}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-cyan-600 to-emerald-600 text-white cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Export CSV Report
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="glass-card p-5">
                  <h4 className="text-sm font-bold text-[var(--text-primary)] mb-4">
                    Branch-Wise Placement Rate (%)
                  </h4>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.branchStats}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                        <XAxis dataKey="branch" stroke="#94a3b8" fontSize={12} />
                        <YAxis stroke="#94a3b8" fontSize={12} unit="%" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            borderColor: 'rgba(6,182,212,0.4)',
                            borderRadius: '0.75rem',
                            color: '#f8fafc',
                          }}
                        />
                        <Bar
                          dataKey="placementPct"
                          name="Placed %"
                          fill="#06B6D4"
                          radius={[6, 6, 0, 0]}
                          animationDuration={350}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="glass-card p-5">
                  <h4 className="text-sm font-bold text-[var(--text-primary)] mb-4">
                    Offer Verification Status Distribution
                  </h4>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={stats.statusDistribution}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={85}
                          paddingAngle={4}
                          animationDuration={350}
                        >
                          {stats.statusDistribution.map((entry, idx) => (
                            <Cell key={idx} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            borderColor: 'rgba(6,182,212,0.4)',
                            borderRadius: '0.75rem',
                            color: '#f8fafc',
                          }}
                        />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="glass-card p-5 overflow-x-auto">
                <h4 className="text-sm font-bold text-[var(--text-primary)] mb-3">
                  Top Recruiters &amp; Verified CTC Bands ({zeroPII ? 'Strict Zero-PII Public Ledger' : 'Verified Recruiter Summary'})
                </h4>
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-500/20 text-[var(--text-secondary)]">
                      <th className="py-2.5 pr-4">Recruiter</th>
                      <th className="py-2.5 px-3">Verified Roles</th>
                      <th className="py-2.5 px-3">Verified Offers</th>
                      <th className="py-2.5 pl-3">Verified CTC Range</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-500/15">
                    {stats.topRecruiters.map((r) => (
                      <tr key={r.company}>
                        <td className="py-3 pr-4 font-bold text-[var(--text-primary)]">{r.company}</td>
                        <td className="py-3 px-3 text-[var(--text-secondary)]">{r.roles}</td>
                        <td className="py-3 px-3 font-semibold text-cyan-400">{r.offers}</td>
                        <td className="py-3 pl-3 font-bold text-emerald-400">{r.ctcRange}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'tickets' && (
            <div className="space-y-4">
              {tickets.map((t) => (
                <div key={t.id} className="glass-card p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Ticket className="w-4 h-4 text-cyan-400" />
                      <h4 className="text-base font-bold text-[var(--text-primary)]">{t.subject}</h4>
                      <StatusBadge status={t.status} size="sm" />
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300">
                        {t.priority} Priority
                      </span>
                    </div>
                    <span className="text-xs text-[var(--text-secondary)]">
                      By {t.createdBy} ({t.createdByRole})
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] bg-slate-900/40 p-3 rounded-xl border border-slate-700/40">
                    <strong className="text-cyan-400">AI Summary:</strong> {t.aiSummary}
                  </p>
                  {t.status !== 'Resolved' && (
                    <button
                      onClick={() => handleResolveTicket(t.id)}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Mark Resolved
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <Modal
        isOpen={circularModalOpen}
        onClose={() => setCircularModalOpen(false)}
        title="AI-Drafted Official Campus Placement Circular"
        size="lg"
      >
        <div className="space-y-4">
          <pre className="whitespace-pre-wrap text-xs sm:text-sm font-sans leading-relaxed p-4 rounded-xl bg-slate-900/60 border border-slate-700/60 text-slate-100 max-h-80 overflow-y-auto">
            {circularDraft}
          </pre>
          <button
            disabled={draftingCircular}
            onClick={() => {
              navigator.clipboard.writeText(circularDraft);
              showToast('Official circular copied to clipboard!', 'success');
            }}
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-cyan-600 to-emerald-600 text-white cursor-pointer"
          >
            <Copy className="w-4 h-4" />
            Copy Official Notice
          </button>
        </div>
      </Modal>
    </div>
  );
}
