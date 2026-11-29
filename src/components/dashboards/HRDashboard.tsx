'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  XCircle,
  Send,
  Search,
  Lock,
  ShieldCheck,
  Clock,
  FileSignature,
} from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';
import { useToast } from '@/components/ui/Toast';
import type { Company, Offer } from '@/lib/types';
import KPICard from '@/components/ui/KPICard';
import StatusBadge from '@/components/ui/StatusBadge';

interface LookupResponse {
  found: boolean;
  consentGranted?: boolean;
  hasActiveOffers?: boolean;
  activeOfferCount?: number;
  maskedReason?: string;
  message?: string;
  student?: {
    id: string;
    name: string;
    email: string;
    enrollmentId: string;
    branch: string;
  };
  consent?: {
    id: string;
    fieldsApproved: string[];
    expiresAt: string;
    requesterCompany: string;
  };
  disclosedOffers?: {
    offerCode: string;
    activeOfferStatus: string;
    verifiedCTC: string;
    companyName: string;
    offerTier: string;
  }[];
}

export default function HRDashboard() {
  const { isDarkMode, refreshKey, triggerRefresh } = useApp();
  const { showToast } = useToast();

  const [companies, setCompanies] = useState<Company[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);

  // Org verification
  const [domainInput, setDomainInput] = useState('anjali.mehta@deloitte.com');
  const [domainResult, setDomainResult] = useState<{ verified: boolean; message?: string; reason?: string } | null>(null);

  // Issue Offer Form
  const [form, setForm] = useState({
    companyName: 'Razorpay',
    role: 'Software Development Engineer',
    candidateEmail: 'aarav.sharma@college.edu.in',
    enrollmentId: '2023BCSE001',
    totalCTC: 21,
    fixedCTC: 16,
    variableCTC: 3,
    joiningBonus: 2,
  });
  const [issuedResult, setIssuedResult] = useState<{ offer: Offer; qrDataURL: string } | null>(null);
  const [issuing, setIssuing] = useState(false);

  // Consent Lookup
  const [lookupQuery, setLookupQuery] = useState('2023BCSE001');
  const [lookupCompany, setLookupCompany] = useState('Deloitte');
  const [lookupData, setLookupData] = useState<LookupResponse | null>(null);
  const [countdown, setCountdown] = useState('');

  const fetchAll = useCallback(async () => {
    try {
      const [compR, offR] = await Promise.all([fetch('/api/companies'), fetch('/api/offers')]);
      const [compD, offD] = await Promise.all([compR.json(), offR.json()]);
      setCompanies(Array.isArray(compD?.companies) ? compD.companies : []);
      setOffers(Array.isArray(offD) ? offD : []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/companies').then((r) => r.json()),
      fetch('/api/offers').then((r) => r.json()),
      fetch(
        `/api/lookup?query=${encodeURIComponent(lookupQuery)}&company=${encodeURIComponent(lookupCompany)}`
      ).then((r) => r.json()),
    ])
      .then(([compD, offD, lookD]) => {
        if (!active) return;
        setCompanies(Array.isArray(compD?.companies) ? compD.companies : []);
        setOffers(Array.isArray(offD) ? offD : []);
        if (lookD) setLookupData(lookD);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [refreshKey, lookupQuery, lookupCompany]);

  const runLookup = useCallback(async (q = lookupQuery, comp = lookupCompany) => {
    if (!q.trim()) return;
    try {
      const res = await fetch(
        `/api/lookup?query=${encodeURIComponent(q)}&company=${encodeURIComponent(comp)}`
      );
      const data: LookupResponse = await res.json();
      setLookupData(data);
    } catch {
      showToast('Candidate lookup failed', 'error');
    }
  }, [lookupQuery, lookupCompany, showToast]);

  const expiresAt = lookupData?.consent?.expiresAt;
  useEffect(() => {
    if (!expiresAt) return;
    const tick = () => {
      const diff = new Date(expiresAt).getTime() - Date.now();
      if (diff <= 0) {
        setCountdown('Expired');
        return;
      }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setCountdown(`${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`);
    };
    const raf = requestAnimationFrame(tick);
    const timer = setInterval(tick, 1000);
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(timer);
    };
  }, [expiresAt]);

  const handleVerifyDomain = async () => {
    try {
      const res = await fetch('/api/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: domainInput }),
      });
      const data = await res.json();
      setDomainResult(data);
      showToast(
        data.verified ? data.message : data.reason,
        data.verified ? 'success' : 'error'
      );
      if (data.verified) {
        fetchAll();
        triggerRefresh();
      }
    } catch {
      showToast('Domain verification failed', 'error');
    }
  };

  const handleIssueOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    setIssuing(true);
    try {
      const res = await fetch('/api/companies/issue-offer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setIssuedResult(data);
      showToast(`Signed Offer ${data.offer.offerCode} pushed to Student Portal!`, 'success');
      triggerRefresh();
      fetchAll();
    } catch {
      showToast('Failed to issue offer', 'error');
    } finally {
      setIssuing(false);
    }
  };

  const handleRequestConsent = async () => {
    if (!lookupData?.student) return;
    try {
      const res = await fetch('/api/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: lookupData.student.id,
          requesterName: 'Anjali Mehta (Talent Lead)',
          requesterCompany: lookupCompany || 'Deloitte',
          requesterEmail: domainInput.includes('@') ? domainInput : 'hr@deloitte.com',
        }),
      });
      const data = await res.json();
      showToast(
        data.alreadyExists
          ? 'Consent request already pending in Student Vault!'
          : 'Consent request sent! Approve it inside Student -> Consent Vault.',
        'info'
      );
      triggerRefresh();
    } catch {
      showToast('Failed to send consent request', 'error');
    }
  };

  const handleVerifyStudentLetter = async (id: string, verificationStatus: 'Verified' | 'Flagged') => {
    try {
      const res = await fetch(`/api/offers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          verificationStatus,
          verifiedBy: 'Corporate HR Verification Desk',
          performedBy: 'HR Verifier',
          performedByRole: 'HR_COMPANY',
        }),
      });
      if (!res.ok) throw new Error();
      showToast(`Offer marked ${verificationStatus} by HR`, verificationStatus === 'Verified' ? 'success' : 'warning');
      triggerRefresh();
      fetchAll();
    } catch {
      showToast('Failed to update offer status', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Verified Orgs" value={companies.filter((c) => c.verified).length} icon={<Building2 className="w-5 h-5" />} accentColor="emerald" />
        <KPICard title="Verified Offers" value={offers.filter((o) => o.verificationStatus === 'Verified').length} icon={<ShieldCheck className="w-5 h-5" />} accentColor="cyan" />
        <KPICard title="Pending HR Confirm" value={offers.filter((o) => o.verificationStatus === 'Pending').length} icon={<Clock className="w-5 h-5" />} accentColor="amber" />
        <KPICard title="Consent Gate" value="Zero-Leakage" icon={<Lock className="w-5 h-5" />} accentColor="cyan" />
      </div>

      {/* Organization Identity Verification + Consent Lookup */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Organization Identity Verification
            </h3>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Corporate domain check automatically rejects personal webmail (gmail.com, yahoo.com) and issues a Verified Org badge.
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              placeholder="hr@razorpay.com or test gmail.com"
              className={`flex-1 rounded-xl px-3 py-2 text-xs sm:text-sm border ${
                isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
              }`}
            />
            <button
              onClick={handleVerifyDomain}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-cyan-600 to-emerald-600 text-white cursor-pointer shrink-0"
            >
              Verify Domain
            </button>
          </div>
          {domainResult && (
            <div
              className={`p-3 rounded-xl text-xs font-medium border flex items-center gap-2 ${
                domainResult.verified
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-red-500/15 border-red-500/40 text-red-300'
              }`}
            >
              {domainResult.verified ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{domainResult.message || domainResult.reason}</span>
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            {companies.map((c) => (
              <span
                key={c.id}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/15 border border-emerald-500/30 text-emerald-400"
              >
                <CheckCircle2 className="w-3 h-3" />
                {c.name} ({c.domain})
              </span>
            ))}
          </div>
        </div>

        {/* Consent-Based Cross-Offer Lookup */}
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Search className="w-5 h-5 text-cyan-400" />
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Consent-Based Cross-Offer &amp; CTC Lookup
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
              placeholder="Email or Enrollment ID"
              className={`sm:col-span-2 rounded-xl px-3 py-2 text-xs sm:text-sm border ${
                isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
              }`}
            />
            <button
              onClick={() => runLookup(lookupQuery, lookupCompany)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer"
            >
              Search Student
            </button>
          </div>
          <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <span>Checking as Company:</span>
            <input
              type="text"
              value={lookupCompany}
              onChange={(e) => setLookupCompany(e.target.value)}
              className={`rounded-lg px-2.5 py-1 text-xs border ${
                isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
              }`}
            />
          </div>

          {lookupData?.found && lookupData.student && (
            <div className="p-4 rounded-xl bg-slate-900/45 border border-slate-700/50 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <p className="text-sm font-bold text-[var(--text-primary)]">
                    {lookupData.student.name} ({lookupData.student.enrollmentId})
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {lookupData.student.email} • {lookupData.student.branch}
                  </p>
                </div>
                {lookupData.consentGranted ? (
                  <span className="text-xs font-mono font-semibold text-emerald-400">
                    Access Expires: {countdown}
                  </span>
                ) : (
                  <StatusBadge status="Consent Required" size="sm" />
                )}
              </div>

              {!lookupData.consentGranted ? (
                <div className="space-y-3">
                  <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 flex items-start gap-2">
                    <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{lookupData.maskedReason}</span>
                  </div>
                  {lookupData.hasActiveOffers && (
                    <button
                      onClick={handleRequestConsent}
                      className="w-full py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-cyan-600 to-emerald-600 text-white cursor-pointer"
                    >
                      Request Candidate Consent
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">
                    Authorized Fields: {lookupData.consent?.fieldsApproved.join(', ')}
                  </p>
                  {lookupData.disclosedOffers?.map((doff) => (
                    <div
                      key={doff.offerCode}
                      className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs space-y-1"
                    >
                      <p className="font-mono font-bold text-cyan-400">{doff.offerCode}</p>
                      <p className="text-[var(--text-primary)]">
                        <strong>Company:</strong> {doff.companyName}
                      </p>
                      <p className="text-[var(--text-primary)]">
                        <strong>Verified CTC:</strong> {doff.verifiedCTC}
                      </p>
                      <p className="text-[var(--text-primary)]">
                        <strong>Status:</strong> {doff.activeOfferStatus}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Issue Digitally Signed Offer */}
      <div className="glass-card p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <FileSignature className="w-5 h-5 text-cyan-400" />
          <h3 className="text-base font-bold text-[var(--text-primary)]">
            Issue Digitally Signed Verified Offer
          </h3>
        </div>

        <form onSubmit={handleIssueOffer} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <input
            type="text"
            placeholder="Company Name"
            value={form.companyName}
            onChange={(e) => setForm({ ...form, companyName: e.target.value })}
            className={`rounded-xl px-3 py-2 text-xs sm:text-sm border ${
              isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
            }`}
          />
          <input
            type="text"
            placeholder="Role Title"
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            className={`rounded-xl px-3 py-2 text-xs sm:text-sm border ${
              isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
            }`}
          />
          <input
            type="email"
            placeholder="Candidate Email"
            value={form.candidateEmail}
            onChange={(e) => setForm({ ...form, candidateEmail: e.target.value })}
            className={`rounded-xl px-3 py-2 text-xs sm:text-sm border ${
              isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
            }`}
          />
          <input
            type="text"
            placeholder="Enrollment ID"
            value={form.enrollmentId}
            onChange={(e) => setForm({ ...form, enrollmentId: e.target.value })}
            className={`rounded-xl px-3 py-2 text-xs sm:text-sm border ${
              isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
            }`}
          />
          <input
            type="number"
            step="0.1"
            placeholder="Total CTC (LPA)"
            value={form.totalCTC}
            onChange={(e) => setForm({ ...form, totalCTC: Number(e.target.value) })}
            className={`rounded-xl px-3 py-2 text-xs sm:text-sm border ${
              isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
            }`}
          />
          <input
            type="number"
            step="0.1"
            placeholder="Fixed CTC (LPA)"
            value={form.fixedCTC}
            onChange={(e) => setForm({ ...form, fixedCTC: Number(e.target.value) })}
            className={`rounded-xl px-3 py-2 text-xs sm:text-sm border ${
              isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
            }`}
          />
          <input
            type="number"
            step="0.1"
            placeholder="Variable (LPA)"
            value={form.variableCTC}
            onChange={(e) => setForm({ ...form, variableCTC: Number(e.target.value) })}
            className={`rounded-xl px-3 py-2 text-xs sm:text-sm border ${
              isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
            }`}
          />
          <button
            type="submit"
            disabled={issuing}
            className="flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold bg-gradient-to-r from-cyan-600 to-emerald-600 text-white cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            {issuing ? 'Signing & Minting...' : 'Issue Verified Offer'}
          </button>
        </form>

        {issuedResult && (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/40 flex flex-col sm:flex-row items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={issuedResult.qrDataURL} alt="Offer QR" className="w-20 h-20 rounded-lg bg-white p-1" />
            <div className="text-xs space-y-1">
              <p className="text-sm font-bold text-emerald-400">
                ✓ Issued &amp; Pushed to Student Vault: {issuedResult.offer.offerCode}
              </p>
              <p className="font-mono text-[var(--text-primary)]">
                Signature: {issuedResult.offer.issuerSignature}
              </p>
              <p className="font-mono text-[var(--text-secondary)] break-all">
                SHA-256: {issuedResult.offer.documentHash}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Verify Student-Uploaded Offer Letters */}
      <div className="glass-card p-6 space-y-4">
        <h3 className="text-base font-bold text-[var(--text-primary)]">
          Verify Student-Uploaded Offer Letters
        </h3>
        <div className="space-y-3">
          {offers
            .filter((o) => o.verificationStatus === 'Pending' || o.verificationStatus === 'Flagged')
            .map((o) => (
              <div
                key={o.id}
                className="p-4 rounded-xl bg-slate-900/40 border border-slate-700/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs text-cyan-400 font-bold">{o.offerCode}</span>
                    <span className="font-bold text-sm text-[var(--text-primary)]">
                      {o.companyName} — {o.studentName}
                    </span>
                    <StatusBadge status={o.verificationStatus} size="sm" />
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {o.role} • Claimed ₹{o.totalCTC} LPA • Fraud Score: {o.fraudScore}/100
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleVerifyStudentLetter(o.id, 'Verified')}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                  >
                    Confirm Genuine
                  </button>
                  <button
                    onClick={() => handleVerifyStudentLetter(o.id, 'Flagged')}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-600/90 hover:bg-red-500 text-white cursor-pointer"
                  >
                    Dispute / Flag
                  </button>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
