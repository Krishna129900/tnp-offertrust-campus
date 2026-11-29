'use client';

import React, { useState } from 'react';
import {
  ScanLine,
  Upload,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShieldCheck,
  Sparkles,
  FileWarning,
  PlusCircle,
} from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';
import { useToast } from '@/components/ui/Toast';
import type { StudentProfile } from '@/lib/types';

interface ScanStage {
  name: string;
  status: 'pending' | 'scanning' | 'complete' | 'flagged';
  detail?: string;
}

interface AnalysisOutput {
  fraudScore: number;
  riskLevel: string;
  company: string;
  role: string;
  totalCTC: number;
  fixedCTC: number;
  variableCTC: number;
  joiningBonus: number;
  bondClause: string;
  flags: string[];
  documentHash: string;
  duplicateHashFound: boolean;
  aiPowered: boolean;
  modelUsed: string;
  stages: { name: string; status: 'complete' | 'flagged'; detail: string }[];
}

const INITIAL_STAGE_NAMES = [
  'PDF Parse',
  'OCR CTC Breakdown',
  'Metadata & Duplicate Hash Check',
  'Bond Clause Analysis',
  'Fraud Risk Score Calculation',
];

export default function OfferUploadScanner({
  student,
  onOfferCreated,
}: {
  student?: StudentProfile;
  onOfferCreated: () => void;
}) {
  const { isDarkMode, triggerRefresh, setStudentTab } = useApp();
  const { showToast } = useToast();
  const [scanning, setScanning] = useState(false);
  const [stages, setStages] = useState<ScanStage[]>([]);
  const [result, setResult] = useState<AnalysisOutput | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState<string>('');

  const runForensicScan = async (
    mode: 'genuine' | 'tampered' | 'custom',
    fileName?: string,
    textContent?: string
  ) => {
    setScanning(true);
    setResult(null);
    setStages(INITIAL_STAGE_NAMES.map((name) => ({ name, status: 'pending' })));

    try {
      const apiPromise = fetch('/api/offers/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, fileName, textContent }),
      }).then((r) => r.json() as Promise<AnalysisOutput>);

      // Animate sweeping X-Ray stages sequentially while API resolves
      for (let i = 0; i < INITIAL_STAGE_NAMES.length; i++) {
        setStages((prev) =>
          prev.map((s, idx) => (idx === i ? { ...s, status: 'scanning' } : s))
        );
        await new Promise((r) => setTimeout(r, 380));
        setStages((prev) =>
          prev.map((s, idx) => (idx === i ? { ...s, status: 'complete' } : s))
        );
      }

      const data = await apiPromise;
      setStages(
        (data.stages || []).map((st) => ({
          name: st.name,
          status: st.status,
          detail: st.detail,
        }))
      );
      setResult(data);
      showToast(
        data.fraudScore >= 60
          ? `Alert: High Fraud Risk (${data.fraudScore}/100) detected!`
          : `Forensic X-Ray complete: Low Risk (${data.fraudScore}/100)`,
        data.fraudScore >= 60 ? 'warning' : 'success'
      );
    } catch {
      showToast('Forensic scanner failed to complete', 'error');
    } finally {
      setScanning(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFileName(file.name);
    let snippet = '';
    try {
      const text = await file.text();
      snippet = text.slice(0, 2500);
    } catch {
      snippet = `Binary file ${file.name} (${file.size} bytes)`;
    }
    runForensicScan('custom', file.name, snippet);
  };

  const handleSubmitOffer = async () => {
    if (!result) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/offers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: student?.id || 'stu-001',
          studentName: student?.name,
          studentEmail: student?.email,
          enrollmentId: student?.enrollmentId,
          branch: student?.branch,
          companyName: result.company,
          role: result.role,
          totalCTC: result.totalCTC,
          fixedCTC: result.fixedCTC,
          variableCTC: result.variableCTC,
          joiningBonus: result.joiningBonus,
          fraudScore: result.fraudScore,
          fraudFlags: result.flags,
          documentHash: result.documentHash,
          verificationStatus: result.fraudScore >= 60 ? 'Flagged' : 'Pending',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      showToast(
        result.fraudScore >= 60
          ? `Offer ${data.offer.offerCode} auto-flagged and escalated to Admin Fraud Tribunal!`
          : `Offer ${data.offer.offerCode} submitted to TPO Verification Queue!`,
        result.fraudScore >= 60 ? 'warning' : 'success'
      );
      triggerRefresh();
      onOfferCreated();
      setStudentTab('offers');
    } catch {
      showToast('Failed to submit offer', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Control Card */}
      <div className="glass-card p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
              <ScanLine className="w-5 h-5 text-cyan-400" />
              AI Forensic X-Ray Offer Scanner
            </h3>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
              Upload an offer PDF/image or trigger one-click forensic simulations powered by Gemma 4.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              disabled={scanning}
              onClick={() => runForensicScan('genuine', 'Infosys_SP_Genuine_2026.pdf')}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              Test Genuine Offer PDF
            </button>
            <button
              disabled={scanning}
              onClick={() => runForensicScan('tampered', 'TCS_Digital_Tampered_22LPA.pdf')}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-red-600 hover:bg-red-500 text-white transition cursor-pointer disabled:opacity-50"
            >
              <XCircle className="w-4 h-4" />
              Test Tampered Fake Offer PDF
            </button>
          </div>
        </div>

        {/* Upload Drop Zone */}
        <label
          className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-8 cursor-pointer transition ${
            isDarkMode
              ? 'border-cyan-500/30 hover:border-cyan-400 bg-slate-900/40'
              : 'border-cyan-500/40 hover:border-cyan-600 bg-cyan-50/40'
          }`}
        >
          <Upload className="w-8 h-8 text-cyan-400 mb-2" />
          <span className="text-sm font-semibold text-[var(--text-primary)]">
            {selectedFileName ? `Selected: ${selectedFileName}` : 'Drop Offer PDF / Image / TXT here or click to browse'}
          </span>
          <span className="text-xs text-[var(--text-secondary)] mt-1">
            Runs PDF Parse → OCR CTC Extraction → SHA-256 Duplicate Check → Bond Clause Analysis
          </span>
          <input type="file" accept=".pdf,.png,.jpg,.jpeg,.txt" className="hidden" onChange={handleFileChange} />
        </label>
      </div>

      {/* Laser X-Ray Scanner Overlay & Live Pipeline */}
      {(scanning || stages.length > 0) && (
        <div className="glass-card p-6 relative overflow-hidden border-cyan-500/40">
          {scanning && (
            <div className="pointer-events-none absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_20px_#06B6D4] laser-scan z-20" />
          )}

          <div className="flex items-center justify-between mb-4">
            <h4 className="text-sm font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              {scanning ? 'X-Ray Forensic Scan in Progress...' : 'Forensic Pipeline Diagnostics'}
            </h4>
            {result && (
              <span className="text-xs font-mono text-[var(--text-secondary)]">
                Engine: {result.modelUsed}
              </span>
            )}
          </div>

          <div className="space-y-2.5">
            {stages.map((stage, idx) => (
              <div
                key={idx}
                className={`flex items-start justify-between gap-3 p-3 rounded-xl border ${
                  stage.status === 'flagged'
                    ? 'bg-red-500/10 border-red-500/40'
                    : stage.status === 'complete'
                      ? 'bg-emerald-500/10 border-emerald-500/30'
                      : stage.status === 'scanning'
                        ? 'bg-cyan-500/15 border-cyan-400/50 animate-pulse'
                        : isDarkMode
                          ? 'bg-slate-900/50 border-slate-800'
                          : 'bg-slate-100 border-slate-200'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {stage.status === 'flagged' ? (
                    <AlertTriangle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" />
                  ) : stage.status === 'complete' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                  ) : (
                    <ScanLine className="w-4 h-4 text-cyan-400 mt-0.5 shrink-0" />
                  )}
                  <div>
                    <p className="text-xs sm:text-sm font-semibold text-[var(--text-primary)]">{stage.name}</p>
                    {stage.detail && <p className="text-xs text-[var(--text-secondary)] mt-0.5">{stage.detail}</p>}
                  </div>
                </div>
                <span className="text-[11px] font-mono uppercase text-[var(--text-secondary)] shrink-0">
                  {stage.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results Panel */}
      {result && (
        <div
          className={`glass-card p-6 border ${
            result.fraudScore >= 60 ? 'border-red-500/50 glow-crimson' : 'border-emerald-500/40 glow-emerald'
          }`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Risk Score Gauge */}
            <div className="lg:col-span-4 flex flex-col items-center justify-center text-center p-4 rounded-2xl bg-slate-900/40 border border-slate-700/40">
              <div
                className={`w-28 h-28 rounded-full border-8 flex flex-col items-center justify-center ${
                  result.fraudScore >= 60
                    ? 'border-red-500 text-red-400'
                    : result.fraudScore >= 30
                      ? 'border-amber-500 text-amber-400'
                      : 'border-emerald-500 text-emerald-400'
                }`}
              >
                <span className="text-3xl font-extrabold">{result.fraudScore}</span>
                <span className="text-[10px] uppercase tracking-wider">/ 100</span>
              </div>
              <p className="text-sm font-bold mt-3 text-[var(--text-primary)]">{result.riskLevel}</p>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Duplicate Hash: {result.duplicateHashFound ? 'DETECTED' : 'None'}
              </p>
            </div>

            {/* Extracted Fields + Flags */}
            <div className="lg:col-span-8 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-slate-900/35 border border-slate-700/40">
                  <span className="text-[11px] text-[var(--text-secondary)]">Company</span>
                  <p className="text-sm font-bold text-[var(--text-primary)]">{result.company}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/35 border border-slate-700/40">
                  <span className="text-[11px] text-[var(--text-secondary)]">Role</span>
                  <p className="text-sm font-bold text-[var(--text-primary)]">{result.role}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/35 border border-slate-700/40">
                  <span className="text-[11px] text-[var(--text-secondary)]">Total CTC</span>
                  <p className="text-sm font-bold text-cyan-400">₹{result.totalCTC} LPA</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/35 border border-slate-700/40">
                  <span className="text-[11px] text-[var(--text-secondary)]">Fixed / Var / JB</span>
                  <p className="text-xs font-bold text-[var(--text-primary)] mt-0.5">
                    {result.fixedCTC} / {result.variableCTC} / {result.joiningBonus}
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/35 border border-slate-700/40">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Bond &amp; Clawback Analysis
                </span>
                <p className="text-xs text-[var(--text-primary)] mt-1">{result.bondClause}</p>
              </div>

              {result.flags.length > 0 ? (
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-red-400 flex items-center gap-1.5">
                    <FileWarning className="w-4 h-4" />
                    Detected Anomalies ({result.flags.length})
                  </p>
                  <ul className="space-y-1">
                    {result.flags.map((flag, i) => (
                      <li key={i} className="text-xs text-red-300 flex items-start gap-2">
                        <span>•</span>
                        <span>{flag}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="text-xs text-emerald-400 flex items-center gap-1.5 font-medium">
                  <ShieldCheck className="w-4 h-4" />
                  Zero tampering anomalies or coercive bond clauses detected.
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <span className="text-[11px] font-mono text-[var(--text-secondary)] truncate max-w-xs">
                  SHA-256: {result.documentHash.slice(0, 24)}...
                </span>
                <button
                  disabled={submitting}
                  onClick={handleSubmitOffer}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer transition ${
                    result.fraudScore >= 60
                      ? 'bg-amber-600 hover:bg-amber-500'
                      : 'bg-gradient-to-r from-cyan-600 to-emerald-600 hover:opacity-90'
                  }`}
                >
                  <PlusCircle className="w-4 h-4" />
                  {result.fraudScore >= 60
                    ? 'Log Flagged Offer to Tribunal'
                    : 'Submit to TPO Verification Queue'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
