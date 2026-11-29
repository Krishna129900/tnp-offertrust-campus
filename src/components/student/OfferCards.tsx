'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import {
  RotateCw,
  ShieldCheck,
  ShieldAlert,
  Clock,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Fingerprint,
  FileCheck2,
} from 'lucide-react';
import type { Offer, LifecycleStatus } from '@/lib/types';
import { useApp } from '@/lib/context/AppContext';
import { useToast } from '@/components/ui/Toast';
import StatusBadge from '@/components/ui/StatusBadge';

function HolographicOfferCard({
  offer,
  onStatusUpdated,
}: {
  offer: Offer;
  onStatusUpdated: () => void;
}) {
  const { isDarkMode, triggerRefresh } = useApp();
  const { showToast } = useToast();
  const [isFlipped, setIsFlipped] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [sheen, setSheen] = useState({ x: 50, y: 50, opacity: 0 });
  const [qrUrl, setQrUrl] = useState<string>('');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const verifyUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/verify/${offer.offerCode}`
        : `/verify/${offer.offerCode}`;

    QRCode.toDataURL(verifyUrl, {
      width: 220,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then(setQrUrl)
      .catch(() => {});
  }, [offer.offerCode]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    const rotY = ((px - 50) / 50) * 8;
    const rotX = -((py - 50) / 50) * 8;
    setTilt({ x: rotX, y: rotY });
    setSheen({ x: px, y: py, opacity: 0.22 });
  };

  const handleMouseLeave = () => {
    setTilt({ x: 0, y: 0 });
    setSheen((s) => ({ ...s, opacity: 0 }));
  };

  const handleLifecycleChange = async (newStatus: LifecycleStatus) => {
    setUpdating(true);
    try {
      const res = await fetch(`/api/offers/${offer.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lifecycleStatus: newStatus,
          performedBy: offer.studentName,
          performedByRole: 'STUDENT',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed');

      if (data.policyWarning) {
        showToast(data.policyWarning, 'warning');
      } else {
        showToast(`Offer ${offer.offerCode} status updated to ${newStatus}`, 'success');
      }
      triggerRefresh();
      onStatusUpdated();
    } catch {
      showToast('Failed to update offer status', 'error');
    } finally {
      setUpdating(false);
    }
  };

  const borderAccent =
    offer.verificationStatus === 'Verified'
      ? 'border-emerald-500/40 glow-emerald'
      : offer.verificationStatus === 'Flagged' || offer.verificationStatus === 'Rejected'
        ? 'border-red-500/50 glow-crimson'
        : 'border-amber-500/40 glow-amber';

  const tierPill =
    offer.offerTier === 'Super Dream'
      ? 'bg-purple-500/20 text-purple-300 border-purple-400/40'
      : offer.offerTier === 'Dream'
        ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40'
        : 'bg-slate-500/20 text-slate-300 border-slate-400/40';

  const faceBase = isDarkMode
    ? 'bg-[#0b1222]/95 border rounded-2xl shadow-2xl'
    : 'bg-white/95 border rounded-2xl shadow-xl';

  return (
    <div
      className="perspective-1200 h-[435px] w-full"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div
        className="relative w-full h-full preserve-3d transition-transform duration-700"
        style={{
          transform: `rotateX(${isFlipped ? 0 : tilt.x}deg) rotateY(${isFlipped ? 180 : tilt.y}deg)`,
        }}
      >
        {/* FRONT FACE */}
        <div
          className={`absolute inset-0 backface-hidden p-5 flex flex-col justify-between overflow-hidden transition-opacity duration-300 ${faceBase} ${borderAccent} ${
            isFlipped ? 'pointer-events-none opacity-0' : 'pointer-events-auto opacity-100'
          }`}
        >
          {/* Specular holographic sheen */}
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-200"
            style={{
              opacity: sheen.opacity,
              background: `radial-gradient(circle at ${sheen.x}% ${sheen.y}%, rgba(6, 182, 212, 0.45), transparent 55%)`,
            }}
          />

          <div className="relative z-10 space-y-3">
            {/* Company & Verification */}
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-lg font-bold text-[var(--text-primary)] truncate">
                    {offer.companyName}
                  </h3>
                  {offer.verificationStatus === 'Verified' && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  )}
                </div>
                <p className="text-xs font-medium text-[var(--text-secondary)] truncate">{offer.role}</p>
              </div>
              <StatusBadge status={offer.verificationStatus} size="sm" />
            </div>

            {/* CTC Hero Box */}
            <div
              className={`rounded-xl p-3.5 border ${
                isDarkMode ? 'bg-slate-900/70 border-slate-700/60' : 'bg-slate-100/90 border-slate-200'
              }`}
            >
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)] font-semibold">
                    Total Verified CTC
                  </span>
                  <p className="text-2xl font-extrabold gradient-text">₹{offer.totalCTC} LPA</p>
                </div>
                <span
                  className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                    isDarkMode
                      ? tierPill
                      : 'bg-cyan-50 text-cyan-800 border-cyan-200'
                  }`}
                >
                  {offer.offerTier}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 mt-2.5 pt-2.5 border-t border-slate-500/20 text-[11px]">
                <div>
                  <span className="text-[var(--text-secondary)] block">Fixed</span>
                  <span className="font-semibold text-[var(--text-primary)]">₹{offer.fixedCTC}L</span>
                </div>
                <div>
                  <span className="text-[var(--text-secondary)] block">Variable</span>
                  <span className="font-semibold text-[var(--text-primary)]">₹{offer.variableCTC}L</span>
                </div>
                <div>
                  <span className="text-[var(--text-secondary)] block">Bonus</span>
                  <span className="font-semibold text-[var(--text-primary)]">₹{offer.joiningBonus}L</span>
                </div>
              </div>
            </div>

            {/* Fraud Risk Meter */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-[var(--text-secondary)] flex items-center gap-1">
                  {offer.fraudScore > 60 ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  )}
                  AI Forensic Score
                </span>
                <span
                  className={`font-bold ${
                    offer.fraudScore > 60
                      ? 'text-red-400'
                      : offer.fraudScore > 30
                        ? 'text-amber-400'
                        : 'text-emerald-400'
                  }`}
                >
                  {offer.fraudScore}/100
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-700/40 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    offer.fraudScore > 60
                      ? 'bg-red-500'
                      : offer.fraudScore > 30
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.max(4, offer.fraudScore)}%` }}
                />
              </div>
            </div>

            {/* Lifecycle Status Selector */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Status:</label>
              <select
                disabled={updating || offer.verificationStatus === 'Flagged'}
                value={offer.lifecycleStatus}
                onChange={(e) => handleLifecycleChange(e.target.value as LifecycleStatus)}
                className={`text-xs font-semibold rounded-lg px-2.5 py-1.5 border outline-none cursor-pointer ${
                  isDarkMode
                    ? 'bg-slate-900 border-slate-700 text-slate-100'
                    : 'bg-white border-slate-300 text-slate-900'
                }`}
              >
                <option value="Offered">Offered</option>
                <option value="Accepted">Accepted</option>
                <option value="Declined">Declined</option>
                <option value="Withdrawn">Withdrawn</option>
                <option value="Joined">Joined</option>
              </select>
            </div>
          </div>

          {/* Bottom Bar: Offer ID + Flip Button */}
          <div className="relative z-10 flex items-center justify-between pt-3 border-t border-slate-500/20">
            <span className="text-[11px] font-mono text-[var(--text-secondary)]">{offer.offerCode}</span>
            <button
              onClick={() => setIsFlipped(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-cyan-600 to-emerald-600 text-white hover:opacity-90 transition cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
              Flip for Proof
            </button>
          </div>
        </div>

        {/* BACK FACE — CRYPTOGRAPHIC PROOF + QR */}
        <div
          className={`absolute inset-0 backface-hidden rotate-y-180 p-5 flex flex-col justify-between transition-opacity duration-300 ${faceBase} ${borderAccent} ${
            isFlipped ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {offer.verificationStatus === 'Verified' ? (
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
              ) : offer.verificationStatus === 'Flagged' ? (
                <ShieldAlert className="w-5 h-5 text-red-400" />
              ) : (
                <Clock className="w-5 h-5 text-amber-400" />
              )}
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                Cryptographic Proof
              </span>
            </div>
            <button
              onClick={() => setIsFlipped(false)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 cursor-pointer"
            >
              <RotateCw className="w-3 h-3" />
              Flip Back
            </button>
          </div>

          <div className="flex flex-col items-center justify-center my-2">
            <div className="p-2.5 bg-white rounded-xl shadow-lg">
              {qrUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qrUrl} alt={`QR for ${offer.offerCode}`} className="w-28 h-28" />
              ) : (
                <div className="w-28 h-28 flex items-center justify-center text-xs text-slate-600">
                  QR Ready
                </div>
              )}
            </div>
            <p className="text-xs font-mono font-bold text-cyan-400 mt-2">{offer.offerCode}</p>
          </div>

          <div className="space-y-1.5 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--text-secondary)] flex items-center gap-1 shrink-0">
                <FileCheck2 className="w-3 h-3 text-emerald-400" />
                Issuer Sig:
              </span>
              <span className="font-mono text-[var(--text-primary)] truncate">{offer.issuerSignature}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--text-secondary)] flex items-center gap-1 shrink-0">
                <Fingerprint className="w-3 h-3 text-cyan-400" />
                SHA-256:
              </span>
              <span className="font-mono text-[var(--text-primary)] truncate">
                {offer.documentHash.slice(0, 18)}...{offer.documentHash.slice(-8)}
              </span>
            </div>
          </div>

          <Link
            href={`/verify/${offer.offerCode}`}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold bg-cyan-500/15 border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/25 transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Inspect QR Certificate
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function OfferCards({
  offers,
  onStatusUpdated,
}: {
  offers: Offer[];
  onStatusUpdated: () => void;
}) {
  if (offers.length === 0) {
    return (
      <div className="glass-card p-10 text-center">
        <p className="text-sm text-[var(--text-secondary)]">
          No offers found for this student yet. Head to <strong>Upload &amp; Scan</strong> to verify an offer letter!
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
      {offers.map((offer) => (
        <HolographicOfferCard key={offer.id} offer={offer} onStatusUpdated={onStatusUpdated} />
      ))}
    </div>
  );
}
