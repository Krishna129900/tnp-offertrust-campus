'use client';

import React, { useEffect, useState } from 'react';
import { Lock, CheckCircle2, XCircle, Clock, Shield } from 'lucide-react';
import type { ConsentRequest } from '@/lib/types';
import { useApp } from '@/lib/context/AppContext';
import { useToast } from '@/components/ui/Toast';
import StatusBadge from '@/components/ui/StatusBadge';

const CONSENT_FIELDS = ['Active Offer Status', 'Verified CTC', 'Company Name'];

function LiveCountdown({ expiresAt }: { expiresAt: string }) {
  const [remaining, setRemaining] = useState('');

  useEffect(() => {
    const update = () => {
      const diff = new Date(expiresAt).getTime() - Date.now();
      if (diff <= 0) {
        setRemaining('Expired');
        return;
      }
      const hrs = Math.floor(diff / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setRemaining(
        `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`
      );
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  return (
    <span className="inline-flex items-center gap-1 font-mono text-xs text-emerald-400">
      <Clock className="w-3.5 h-3.5" />
      {remaining}
    </span>
  );
}

export default function ConsentVault({
  consents,
  onUpdated,
}: {
  consents: ConsentRequest[];
  onUpdated: () => void;
}) {
  const { isDarkMode, triggerRefresh } = useApp();
  const { showToast } = useToast();
  const [fieldSelections, setFieldSelections] = useState<Record<string, string[]>>({});
  const [expiryHours, setExpiryHours] = useState<Record<string, number>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const getSelectedFields = (reqItem: ConsentRequest) =>
    fieldSelections[reqItem.id] ??
    (reqItem.fieldsApproved.length > 0 ? reqItem.fieldsApproved : CONSENT_FIELDS);

  const toggleField = (reqItem: ConsentRequest, field: string) => {
    const cur = getSelectedFields(reqItem);
    setFieldSelections((prev) => ({
      ...prev,
      [reqItem.id]: cur.includes(field) ? cur.filter((f) => f !== field) : [...cur, field],
    }));
  };

  const handleAction = async (reqItem: ConsentRequest, status: 'Approved' | 'Revoked') => {
    const id = reqItem.id;
    setBusyId(id);
    try {
      const res = await fetch(`/api/consent/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          fieldsApproved: status === 'Approved' ? getSelectedFields(reqItem) : [],
          expiryHours: expiryHours[id] || 24,
        }),
      });
      if (!res.ok) throw new Error('Update failed');
      showToast(
        status === 'Approved'
          ? 'Granular consent granted! Switch to HR / Company Lookup to verify.'
          : 'Consent immediately revoked.',
        status === 'Approved' ? 'success' : 'warning'
      );
      triggerRefresh();
      onUpdated();
    } catch {
      showToast('Failed to update consent request', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="glass-card p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30">
            <Lock className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Granular HR Consent Vault
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Zero-leakage privacy control: HRs cannot view your offer status or CTC without explicit field-level consent.
            </p>
          </div>
        </div>
      </div>

      {consents.length === 0 ? (
        <div className="glass-card p-10 text-center">
          <Shield className="w-10 h-10 text-cyan-400 mx-auto mb-2 opacity-70" />
          <p className="text-sm text-[var(--text-secondary)]">
            No pending or active HR disclosure requests.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {consents.map((reqItem) => {
            const selected = getSelectedFields(reqItem);
            const hrs = expiryHours[reqItem.id] || 24;

            return (
              <div key={reqItem.id} className="glass-card p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-base font-bold text-[var(--text-primary)]">
                        {reqItem.requesterCompany}
                      </h4>
                      <StatusBadge status={reqItem.status} size="sm" />
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      Requested by {reqItem.requesterName} ({reqItem.requesterEmail})
                    </p>
                  </div>

                  {reqItem.status === 'Approved' && (
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
                      <span className="text-xs text-[var(--text-secondary)]">Expires in:</span>
                      <LiveCountdown expiresAt={reqItem.expiresAt} />
                    </div>
                  )}
                </div>

                {/* Field Toggles */}
                <div>
                  <p className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                    Select Fields to Disclose:
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {CONSENT_FIELDS.map((field) => {
                      const checked = selected.includes(field);
                      return (
                        <button
                          key={field}
                          type="button"
                          onClick={() => toggleField(reqItem, field)}
                          className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                            checked
                              ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-400'
                              : isDarkMode
                                ? 'bg-slate-900/50 border-slate-700 text-slate-400'
                                : 'bg-slate-100 border-slate-300 text-slate-600'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            readOnly
                            className="accent-cyan-500"
                          />
                          {field}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Expiry & Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-500/20">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[var(--text-secondary)]">Access Timer:</span>
                    <select
                      value={hrs}
                      onChange={(e) =>
                        setExpiryHours((p) => ({ ...p, [reqItem.id]: Number(e.target.value) }))
                      }
                      className={`text-xs font-semibold rounded-lg px-2.5 py-1.5 border ${
                        isDarkMode
                          ? 'bg-slate-900 border-slate-700 text-slate-100'
                          : 'bg-white border-slate-300 text-slate-900'
                      }`}
                    >
                      <option value={24}>24 Hours</option>
                      <option value={48}>48 Hours</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      disabled={busyId === reqItem.id || selected.length === 0}
                      onClick={() => handleAction(reqItem, 'Approved')}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Approve Access
                    </button>
                    <button
                      disabled={busyId === reqItem.id}
                      onClick={() => handleAction(reqItem, 'Revoked')}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-red-600/90 hover:bg-red-500 text-white transition cursor-pointer disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4" />
                      Revoke
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
