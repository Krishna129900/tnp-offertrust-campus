'use client';

import React, { useState } from 'react';
import QRCode from 'qrcode';
import { ShieldCheck, Copy, CheckCircle2, SearchCheck, KeyRound, XCircle } from 'lucide-react';
import type { Offer } from '@/lib/types';
import { useApp } from '@/lib/context/AppContext';
import { useToast } from '@/components/ui/Toast';
import Modal from '@/components/ui/Modal';

export default function ZKProofGenerator({ offers }: { offers: Offer[] }) {
  const { isDarkMode } = useApp();
  const { showToast } = useToast();
  const verifiedOffers = offers
    .filter((o) => o.verificationStatus === 'Verified')
    .sort((a, b) => b.totalCTC - a.totalCTC);

  const [selectedOfferId, setSelectedOfferId] = useState(verifiedOffers[0]?.id || offers[0]?.id || '');
  const [threshold, setThreshold] = useState(10);
  const [generating, setGenerating] = useState(false);
  const [proofData, setProofData] = useState<{
    token: string;
    proof: string;
    claim: string;
    verified: boolean;
    qrUrl: string;
  } | null>(null);

  const [verifierOpen, setVerifierOpen] = useState(false);
  const [verifyInput, setVerifyInput] = useState('');
  const [verifyResult, setVerifyResult] = useState<{
    valid: boolean;
    claim: string;
    tampered?: boolean;
  } | null>(null);

  const handleGenerate = async () => {
    if (!selectedOfferId) return;
    setGenerating(true);
    try {
      const res = await fetch('/api/zk-proof', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ offerId: selectedOfferId, threshold }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      const qrUrl = await QRCode.toDataURL(data.token, { width: 180, margin: 1 });
      setProofData({ ...data, qrUrl });
      setVerifyInput(data.token);
      showToast('Zero-Knowledge Salary Proof generated!', 'success');
    } catch {
      showToast('Failed to generate ZK proof', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleVerify = async () => {
    try {
      const res = await fetch('/api/zk-proof', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify', token: verifyInput }),
      });
      const data = await res.json();
      setVerifyResult(data);
    } catch {
      showToast('Verification failed', 'error');
    }
  };

  const handleCopy = () => {
    if (!proofData) return;
    navigator.clipboard.writeText(proofData.token);
    showToast('ZK Proof token copied to clipboard', 'info');
  };

  return (
    <div className="space-y-6">
      <div className="glass-card p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30">
              <KeyRound className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                Zero-Knowledge (ZK) Salary Proof Generator
              </h3>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Prove <em>&ldquo;Verified Active Offer ≥ ₹X LPA&rdquo;</em> to landlords, banks, or recruiters without exposing company name or raw offer PDF.
              </p>
            </div>
          </div>

          <button
            onClick={() => setVerifierOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/10 cursor-pointer shrink-0"
          >
            <SearchCheck className="w-4 h-4" />
            Open ZK Proof Verifier
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label className="text-xs font-semibold text-[var(--text-secondary)] block mb-1.5">
              Source Verified Offer
            </label>
            <select
              value={selectedOfferId}
              onChange={(e) => setSelectedOfferId(e.target.value)}
              className={`w-full text-xs sm:text-sm rounded-xl px-3 py-2.5 border ${
                isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
              }`}
            >
              {offers.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.companyName} — ₹{o.totalCTC} LPA ({o.verificationStatus})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-[var(--text-secondary)] block mb-1.5">
              Threshold Claim (₹ LPA)
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className={`w-full text-xs sm:text-sm rounded-xl px-3 py-2.5 border ${
                isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
              }`}
            />
          </div>

          <button
            disabled={generating || !selectedOfferId}
            onClick={handleGenerate}
            className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold bg-gradient-to-r from-cyan-600 to-emerald-600 text-white hover:opacity-90 cursor-pointer disabled:opacity-50"
          >
            {generating ? 'Minting ZK Proof...' : 'Generate ZK Salary Proof'}
          </button>
        </div>
      </div>

      {proofData && (
        <div
          className={`glass-card p-6 border ${
            proofData.verified ? 'border-emerald-500/40 glow-emerald' : 'border-amber-500/40'
          }`}
        >
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="p-2.5 bg-white rounded-xl shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={proofData.qrUrl} alt="ZK Proof QR" className="w-32 h-32" />
            </div>

            <div className="flex-1 space-y-3 min-w-0 w-full">
              <div className="flex items-center gap-2">
                {proofData.verified ? (
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                ) : (
                  <XCircle className="w-5 h-5 text-amber-400" />
                )}
                <span className="text-sm font-bold text-[var(--text-primary)]">{proofData.claim}</span>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/50 border border-slate-700/50">
                <span className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)] block">
                  Signed Zero-Knowledge Token (Company &amp; Exact CTC Hidden)
                </span>
                <p className="text-xs font-mono text-cyan-400 break-all mt-1">{proofData.token}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-500/15 border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/25 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy Proof Token
                </button>
                <button
                  onClick={() => {
                    setVerifyInput(proofData.token);
                    setVerifierOpen(true);
                    setVerifyResult(null);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/25 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Test in ZK Verifier
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Modal
        isOpen={verifierOpen}
        onClose={() => setVerifierOpen(false)}
        title="Zero-Knowledge Proof Verifier"
        size="lg"
      >
        <div className="space-y-4">
          <p className="text-xs text-[var(--text-secondary)]">
            Paste any TNP OfferTrust ZK token below to verify its cryptographic salary claim without revealing confidential company or PDF data.
          </p>
          <textarea
            rows={3}
            value={verifyInput}
            onChange={(e) => setVerifyInput(e.target.value)}
            placeholder="Paste ZKP-OT26-... token here"
            className={`w-full rounded-xl p-3 text-xs font-mono border ${
              isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
            }`}
          />
          <button
            onClick={handleVerify}
            className="w-full py-2.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-cyan-600 to-emerald-600 text-white cursor-pointer"
          >
            Verify Cryptographic Claim
          </button>

          {verifyResult && (
            <div
              className={`p-4 rounded-xl border ${
                verifyResult.valid
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-red-500/15 border-red-500/40 text-red-300'
              }`}
            >
              <p className="text-xs font-bold uppercase tracking-wider">
                {verifyResult.valid ? '✓ Cryptographic Proof Valid' : '✗ Verification Failed'}
              </p>
              <p className="text-sm font-medium mt-1">{verifyResult.claim}</p>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
