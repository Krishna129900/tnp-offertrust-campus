'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ShieldCheck,
  ShieldAlert,
  Clock,
  CheckCircle2,
  ArrowLeft,
  Lock,
  Building2,
  Fingerprint,
} from 'lucide-react';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

interface VerifyPayload {
  offerCode: string;
  verificationStatus: 'Verified' | 'Pending' | 'Rejected' | 'Flagged';
  lifecycleStatus: string;
  companyName: string;
  companyDomain: string;
  companyVerified: boolean;
  role: string;
  offerTier: string;
  issuedAt: string;
  verifiedAt?: string;
  verifiedBy: string;
  documentHash: string;
  issuerSignature: string;
  fraudScore: number;
  chainIntegrityValid: boolean;
  qrDataURL: string;
  error?: string;
}

export default function VerifyOfferPage() {
  const params = useParams<{ offerCode: string }>();
  const offerCode = params?.offerCode || '';
  const [data, setData] = useState<VerifyPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!offerCode) return;
    fetch(`/api/verify/${encodeURIComponent(offerCode)}`)
      .then((r) => r.json())
      .then((payload) => setData(payload))
      .catch(() => setData({ error: 'Unable to load certificate' } as VerifyPayload))
      .finally(() => setLoading(false));
  }, [offerCode]);

  if (loading) {
    return (
      <div className="py-24">
        <LoadingSpinner size="lg" label="Verifying cryptographic offer certificate..." />
      </div>
    );
  }

  if (!data || data.error) {
    return (
      <div className="max-w-xl mx-auto glass-card p-8 text-center space-y-4">
        <ShieldAlert className="w-12 h-12 text-red-400 mx-auto" />
        <h2 className="text-xl font-bold text-[var(--text-primary)]">Certificate Not Found</h2>
        <p className="text-sm text-[var(--text-secondary)]">
          Offer code <span className="font-mono">{offerCode}</span> does not exist on the TNP OfferTrust ledger.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-cyan-600 text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Campus Portal
        </Link>
      </div>
    );
  }

  const isVerified = data.verificationStatus === 'Verified';
  const isFlagged = data.verificationStatus === 'Flagged' || data.verificationStatus === 'Rejected';

  const sealStyles = isVerified
    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400 glow-emerald'
    : isFlagged
      ? 'border-red-500/50 bg-red-500/15 text-red-400 glow-crimson'
      : 'border-amber-500/50 bg-amber-500/15 text-amber-400 glow-amber';

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:underline"
      >
        <ArrowLeft className="w-4 h-4" />
        Return to TNP OfferTrust Portal
      </Link>

      <div className="glass-card p-6 sm:p-8 space-y-6">
        {/* Seal Banner */}
        <div className={`p-5 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-4 ${sealStyles}`}>
          <div className="flex items-center gap-4">
            {isVerified ? (
              <ShieldCheck className="w-12 h-12 shrink-0" />
            ) : isFlagged ? (
              <ShieldAlert className="w-12 h-12 shrink-0" />
            ) : (
              <Clock className="w-12 h-12 shrink-0" />
            )}
            <div>
              <p className="text-xs uppercase tracking-widest font-bold opacity-80">
                Public Offer Verification Seal
              </p>
              <h2 className="text-2xl font-extrabold">
                {isVerified
                  ? 'VERIFIED AUTHENTIC OFFER'
                  : isFlagged
                    ? `${data.verificationStatus.toUpperCase()} — HIGH RISK`
                    : 'PENDING VERIFICATION'}
              </h2>
            </div>
          </div>

          <div className="p-2 bg-white rounded-xl shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={data.qrDataURL} alt={`QR ${data.offerCode}`} className="w-20 h-20" />
          </div>
        </div>

        {/* Certificate Details (Strictly Zero Student PII) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-700/40">
            <span className="text-xs text-[var(--text-secondary)]">Unique Offer ID</span>
            <p className="font-mono font-bold text-cyan-400 mt-0.5">{data.offerCode}</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-700/40">
            <span className="text-xs text-[var(--text-secondary)]">Issuing Organization</span>
            <p className="font-bold text-[var(--text-primary)] mt-0.5 flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-cyan-400" />
              {data.companyName}
              {data.companyVerified && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/20 text-emerald-400">
                  <CheckCircle2 className="w-3 h-3" /> Verified Org
                </span>
              )}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-700/40">
            <span className="text-xs text-[var(--text-secondary)]">Role &amp; Tier</span>
            <p className="font-bold text-[var(--text-primary)] mt-0.5">
              {data.role} ({data.offerTier})
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-700/40">
            <span className="text-xs text-[var(--text-secondary)]">Issued Timestamp</span>
            <p className="font-semibold text-[var(--text-primary)] mt-0.5">
              {new Date(data.issuedAt).toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {/* Cryptographic Hash Verification */}
        <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-700/50 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
              <Fingerprint className="w-4 h-4 text-cyan-400" />
              SHA-256 Document Hash
            </span>
            <span
              className={`font-bold ${
                data.chainIntegrityValid ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {data.chainIntegrityValid ? '✓ Chain Integrity Valid' : '✗ Integrity Compromised'}
            </span>
          </div>
          <p className="font-mono text-cyan-400 break-all">{data.documentHash}</p>
          <p className="font-mono text-[var(--text-secondary)]">
            Issuer Signature: {data.issuerSignature}
          </p>
        </div>

        {/* Zero-PII Privacy Guarantee Footer */}
        <div className="flex items-center justify-between flex-wrap gap-2 pt-3 border-t border-slate-500/20 text-xs text-[var(--text-secondary)]">
          <span className="flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-emerald-400" />
            Zero-PII Certificate: Candidate personal details &amp; salary are redacted publicly.
          </span>
          <span className="font-semibold text-cyan-400">Verified by TNP OfferTrust on Campus</span>
        </div>
      </div>
    </div>
  );
}
