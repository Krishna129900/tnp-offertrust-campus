'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ShieldAlert,
  Gavel,
  Scale,
  Link2,
  AlertOctagon,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Plus,
} from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';
import { useToast } from '@/components/ui/Toast';
import type { AuditRecord, BlacklistAppeal, FraudReport } from '@/lib/types';
import KPICard from '@/components/ui/KPICard';
import StatusBadge from '@/components/ui/StatusBadge';
import Modal from '@/components/ui/Modal';

type AdminTab = 'fraud' | 'appeals' | 'audit';

export default function AdminDashboard() {
  const { isDarkMode, refreshKey, triggerRefresh } = useApp();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<AdminTab>('fraud');
  const [fraudReports, setFraudReports] = useState<FraudReport[]>([]);
  const [appeals, setAppeals] = useState<BlacklistAppeal[]>([]);
  const [auditTrail, setAuditTrail] = useState<AuditRecord[]>([]);
  const [chainValid, setChainValid] = useState(true);
  const [brokenAt, setBrokenAt] = useState<number | undefined>();
  const [tamperMessage, setTamperMessage] = useState<string | undefined>();

  // Reason Modal for Tribunal / Appeal decisions
  const [decisionModal, setDecisionModal] = useState<{
    kind: 'fraud' | 'appeal';
    id: string;
    nextStatus: string;
    label: string;
  } | null>(null);
  const [decisionReason, setDecisionReason] = useState('');

  // New Appeal modal
  const [newAppealOpen, setNewAppealOpen] = useState(false);
  const [appealForm, setAppealForm] = useState({
    entityName: 'Vikram Rathi',
    entityType: 'Student',
    reason: '',
    counterEvidence: '',
  });

  const fetchAll = useCallback(async () => {
    try {
      const [frR, apR, auR] = await Promise.all([
        fetch('/api/fraud'),
        fetch('/api/appeals'),
        fetch('/api/audit'),
      ]);
      const [frD, apD, auD] = await Promise.all([frR.json(), apR.json(), auR.json()]);
      setFraudReports(Array.isArray(frD?.fraudReports) ? frD.fraudReports : []);
      setAppeals(Array.isArray(apD?.appeals) ? apD.appeals : []);
      setAuditTrail(Array.isArray(auD?.auditTrail) ? auD.auditTrail : []);
      setChainValid(Boolean(auD?.verification?.valid) && !auD?.isTampered);
      setBrokenAt(auD?.verification?.brokenAtIndex);
      setTamperMessage(auD?.tamperMessage || auD?.verification?.reason);
    } catch {
      showToast('Failed to load Admin Tribunal data', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/fraud').then((r) => r.json()),
      fetch('/api/appeals').then((r) => r.json()),
      fetch('/api/audit').then((r) => r.json()),
    ])
      .then(([frD, apD, auD]) => {
        if (!active) return;
        setFraudReports(Array.isArray(frD?.fraudReports) ? frD.fraudReports : []);
        setAppeals(Array.isArray(apD?.appeals) ? apD.appeals : []);
        setAuditTrail(Array.isArray(auD?.auditTrail) ? auD.auditTrail : []);
        setChainValid(Boolean(auD?.verification?.valid) && !auD?.isTampered);
        setBrokenAt(auD?.verification?.brokenAtIndex);
        setTamperMessage(auD?.tamperMessage || auD?.verification?.reason);
      })
      .catch(() => {
        if (active) showToast('Failed to load Admin Tribunal data', 'error');
      });
    return () => {
      active = false;
    };
  }, [refreshKey, showToast]);

  const handleFraudTransition = async (id: string, status: string, resolution?: string) => {
    try {
      const res = await fetch(`/api/fraud/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, resolution, performedBy: 'Integrity Admin' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showToast(`Fraud case updated to ${status}`, 'success');
      triggerRefresh();
      fetchAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handleConfirmDecision = async () => {
    if (!decisionModal) return;
    if (!decisionReason.trim()) {
      showToast('Documented reason is mandatory!', 'warning');
      return;
    }

    if (decisionModal.kind === 'fraud') {
      await handleFraudTransition(decisionModal.id, decisionModal.nextStatus, decisionReason);
    } else {
      try {
        const res = await fetch(`/api/appeals/${decisionModal.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: decisionModal.nextStatus,
            decisionReason,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        showToast(`Appeal marked ${decisionModal.nextStatus}`, 'success');
        triggerRefresh();
        fetchAll();
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Appeal update failed', 'error');
      }
    }
    setDecisionModal(null);
    setDecisionReason('');
  };

  const handleCreateAppeal = async () => {
    if (!appealForm.reason.trim() || !appealForm.counterEvidence.trim()) {
      showToast('Please provide explanation and counter-evidence', 'warning');
      return;
    }
    try {
      const res = await fetch('/api/appeals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(appealForm),
      });
      if (!res.ok) throw new Error();
      showToast('Appeal submitted to Tribunal queue', 'success');
      setNewAppealOpen(false);
      setAppealForm({ entityName: 'Vikram Rathi', entityType: 'Student', reason: '', counterEvidence: '' });
      triggerRefresh();
      fetchAll();
    } catch {
      showToast('Failed to submit appeal', 'error');
    }
  };

  const handleTamperAttack = async () => {
    try {
      const res = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'tamper', offerId: 'offer-001', newCTC: 99 }),
      });
      const data = await res.json();
      setAuditTrail(data.auditTrail || []);
      setChainValid(false);
      setBrokenAt(data.verification?.brokenAtIndex ?? data.brokenAtBlock ?? 1);
      setTamperMessage(data.tamperMessage || data.verification?.reason);
      showToast(
        `TAMPER DETECTED AT BLOCK #${data.verification?.brokenAtIndex ?? 1}! Cryptographic chain broken!`,
        'error'
      );
      triggerRefresh();
    } catch {
      showToast('Tamper simulation failed', 'error');
    }
  };

  const handleRestoreChain = async () => {
    try {
      const res = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'restore' }),
      });
      const data = await res.json();
      setAuditTrail(data.auditTrail || []);
      setChainValid(true);
      setBrokenAt(undefined);
      setTamperMessage(undefined);
      showToast('Verified SHA-256 Audit Chain restored cleanly!', 'success');
      triggerRefresh();
    } catch {
      showToast('Restore failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Fraud Reports" value={fraudReports.length} icon={<ShieldAlert className="w-5 h-5" />} accentColor="crimson" />
        <KPICard
          title="Under Investigation"
          value={fraudReports.filter((f) => f.status === 'Under Investigation').length}
          icon={<Gavel className="w-5 h-5" />}
          accentColor="amber"
        />
        <KPICard
          title="Active Appeals"
          value={appeals.filter((a) => a.status === 'Under Review').length}
          icon={<Scale className="w-5 h-5" />}
          accentColor="cyan"
        />
        <KPICard
          title="Audit Ledger Integrity"
          value={chainValid ? 'SEALED' : 'BROKEN'}
          icon={<Link2 className="w-5 h-5" />}
          accentColor={chainValid ? 'emerald' : 'crimson'}
        />
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'fraud', label: 'Fraud Tribunal Pipeline' },
            { id: 'appeals', label: 'Blacklist Appeals Portal' },
            { id: 'audit', label: 'Hash-Chained Audit Trail & Tamper Simulator' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold shrink-0 cursor-pointer transition ${
              activeTab === t.id
                ? 'bg-gradient-to-r from-cyan-600 to-emerald-600 text-white'
                : isDarkMode
                  ? 'glass-card text-slate-300 hover:text-white'
                  : 'glass-card text-slate-700 hover:text-slate-950'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: FRAUD TRIBUNAL */}
      {activeTab === 'fraud' && (
        <div className="space-y-4">
          {fraudReports.map((fr) => (
            <div key={fr.id} className="glass-card p-5 space-y-3 border-red-500/25">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-base font-bold text-[var(--text-primary)]">
                    Target: {fr.targetStudentName} ({fr.targetOfferId})
                  </h4>
                  <StatusBadge status={fr.status} size="sm" />
                </div>
                <span className="text-xs text-[var(--text-secondary)]">
                  Reported by {fr.reportedBy} ({fr.reportedByRole})
                </span>
              </div>

              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">{fr.evidence}</p>
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                <strong>AI Forensic Report:</strong> {fr.aiForensicSummary}
              </div>

              {fr.resolution && (
                <p className="text-xs text-emerald-400">
                  <strong>Tribunal Resolution:</strong> {fr.resolution}
                </p>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                {fr.status === 'Reported' && (
                  <button
                    onClick={() => handleFraudTransition(fr.id, 'Under Investigation')}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white cursor-pointer"
                  >
                    Move to Under Investigation
                  </button>
                )}
                <button
                  onClick={() =>
                    setDecisionModal({
                      kind: 'fraud',
                      id: fr.id,
                      nextStatus: 'Blacklisted',
                      label: 'Blacklist Entity',
                    })
                  }
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-red-600 hover:bg-red-500 text-white cursor-pointer"
                >
                  Blacklist (Document Reason)
                </button>
                <button
                  onClick={() =>
                    setDecisionModal({
                      kind: 'fraud',
                      id: fr.id,
                      nextStatus: 'Dismissed',
                      label: 'Dismiss Allegation',
                    })
                  }
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                >
                  Dismiss &amp; Clear
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: BLACKLIST APPEALS */}
      {activeTab === 'appeals' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setNewAppealOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-cyan-600 to-emerald-600 text-white cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Submit New Appeal
            </button>
          </div>

          {appeals.map((ap) => (
            <div key={ap.id} className="glass-card p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-base font-bold text-[var(--text-primary)]">
                    {ap.entityName} ({ap.entityType})
                  </h4>
                  <StatusBadge status={ap.status} size="sm" />
                </div>
                <span className="text-xs font-mono text-[var(--text-secondary)]">
                  {new Date(ap.createdAt).toLocaleDateString('en-IN')}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                <strong className="text-[var(--text-primary)]">Blacklist Basis:</strong> {ap.reason}
              </p>
              <p className="text-xs sm:text-sm text-cyan-400 bg-cyan-500/10 border border-cyan-500/30 p-3 rounded-xl">
                <strong>Counter-Evidence:</strong> {ap.counterEvidence}
              </p>

              {ap.decisionReason && (
                <p className="text-xs text-emerald-400">
                  <strong>Tribunal Decision:</strong> {ap.decisionReason}
                </p>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  onClick={() =>
                    setDecisionModal({
                      kind: 'appeal',
                      id: ap.id,
                      nextStatus: 'Reinstated',
                      label: 'Reinstate Entity',
                    })
                  }
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Reinstate
                </button>
                <button
                  onClick={() =>
                    setDecisionModal({
                      kind: 'appeal',
                      id: ap.id,
                      nextStatus: 'Upheld',
                      label: 'Uphold Blacklist',
                    })
                  }
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-red-600 hover:bg-red-500 text-white cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                  Uphold Blacklist
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: HASH-CHAINED AUDIT TRAIL + TAMPER SIMULATOR */}
      {activeTab === 'audit' && (
        <div className="space-y-5">
          <div
            className={`glass-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border ${
              chainValid ? 'border-emerald-500/40 glow-emerald' : 'border-red-500 glow-crimson bg-red-950/30'
            }`}
          >
            <div>
              <h3 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                {chainValid ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                ) : (
                  <AlertOctagon className="w-5 h-5 text-red-400 animate-bounce" />
                )}
                {chainValid
                  ? `Cryptographic SHA-256 Hash Chain Intact (${auditTrail.length} Blocks)`
                  : `TAMPER DETECTED AT BLOCK #${brokenAt ?? 1}`}
              </h3>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                {chainValid
                  ? 'Every placement event is linked via prevHash -> recordHash. Click "Simulate Tamper Attack" to test cryptographic detection.'
                  : tamperMessage || 'Chain signature mismatch detected!'}
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                onClick={handleTamperAttack}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-500 text-white shadow-lg cursor-pointer"
              >
                <AlertOctagon className="w-4 h-4" />
                Simulate Tamper Attack
              </button>
              <button
                onClick={handleRestoreChain}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Restore Verified Chain
              </button>
            </div>
          </div>

          {/* Chain Timeline */}
          <div className="space-y-3">
            {auditTrail.map((block) => {
              const isBroken = !chainValid && brokenAt !== undefined && block.blockIndex >= brokenAt;
              return (
                <div
                  key={block.id}
                  className={`glass-card p-4 border transition-all ${
                    isBroken
                      ? 'border-red-500 bg-red-950/35 glow-crimson'
                      : 'border-emerald-500/25'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-bold ${
                          isBroken ? 'bg-red-500 text-white' : 'bg-emerald-500/20 text-emerald-400'
                        }`}
                      >
                        Block #{block.blockIndex}
                      </span>
                      <span className="text-xs font-bold text-[var(--text-primary)]">{block.action}</span>
                    </div>
                    <span className="text-[11px] font-mono text-[var(--text-secondary)]">
                      {block.performedBy} • {new Date(block.timestamp).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-primary)] mb-2">{block.details}</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] font-mono">
                    <div className="p-2 rounded-lg bg-slate-900/50 text-[var(--text-secondary)] truncate">
                      prevHash: <span className="text-cyan-400">{block.prevHash}</span>
                    </div>
                    <div className="p-2 rounded-lg bg-slate-900/50 text-[var(--text-secondary)] truncate">
                      recordHash:{' '}
                      <span className={isBroken ? 'text-red-400 font-bold' : 'text-emerald-400'}>
                        {block.recordHash}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Mandatory Reason Modal */}
      <Modal
        isOpen={Boolean(decisionModal)}
        onClose={() => setDecisionModal(null)}
        title={decisionModal?.label || 'Tribunal Decision'}
      >
        <div className="space-y-4">
          <p className="text-xs text-[var(--text-secondary)]">
            Enter the mandatory documented justification for the cryptographic audit ledger:
          </p>
          <textarea
            rows={3}
            value={decisionReason}
            onChange={(e) => setDecisionReason(e.target.value)}
            placeholder="Document forensic findings or reinstatement verification notes..."
            className={`w-full rounded-xl p-3 text-xs border ${
              isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
            }`}
          />
          <button
            onClick={handleConfirmDecision}
            className="w-full py-2.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-cyan-600 to-emerald-600 text-white cursor-pointer"
          >
            Confirm &amp; Seal Decision
          </button>
        </div>
      </Modal>

      {/* New Appeal Modal */}
      <Modal
        isOpen={newAppealOpen}
        onClose={() => setNewAppealOpen(false)}
        title="File Blacklist Appeal"
      >
        <div className="space-y-3">
          <input
            type="text"
            placeholder="Entity Name"
            value={appealForm.entityName}
            onChange={(e) => setAppealForm({ ...appealForm, entityName: e.target.value })}
            className={`w-full rounded-xl px-3 py-2 text-xs border ${
              isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
            }`}
          />
          <textarea
            rows={2}
            placeholder="Explanation of circumstances..."
            value={appealForm.reason}
            onChange={(e) => setAppealForm({ ...appealForm, reason: e.target.value })}
            className={`w-full rounded-xl p-3 text-xs border ${
              isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
            }`}
          />
          <textarea
            rows={2}
            placeholder="Counter-evidence (e.g. HR email headers, DKIM proof)..."
            value={appealForm.counterEvidence}
            onChange={(e) => setAppealForm({ ...appealForm, counterEvidence: e.target.value })}
            className={`w-full rounded-xl p-3 text-xs border ${
              isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
            }`}
          />
          <button
            onClick={handleCreateAppeal}
            className="w-full py-2.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-cyan-600 to-emerald-600 text-white cursor-pointer"
          >
            Submit Appeal
          </button>
        </div>
      </Modal>
    </div>
  );
}
