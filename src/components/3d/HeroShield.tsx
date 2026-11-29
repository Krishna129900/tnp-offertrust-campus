'use client';

import React, { Component, ReactNode, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { ShieldCheck, ShieldAlert, Lock, Building2, CheckCircle2, Cpu } from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';

const ThreeShieldScene = dynamic(() => import('./ThreeShieldScene'), {
  ssr: false,
  loading: () => <CSSFallbackShield chainValid={true} />,
});

class WebGLErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode; fallback: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function CSSFallbackShield({ chainValid }: { chainValid: boolean }) {
  return (
    <div className="relative w-44 h-44 flex items-center justify-center">
      {/* Outer orbit */}
      <div
        className={`absolute inset-1 rounded-full border-2 border-dashed animate-orbit ${
          chainValid ? 'border-cyan-400/50' : 'border-red-500/60'
        }`}
      >
        <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-cyan-400 shadow-[0_0_12px_#06B6D4]" />
        <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-emerald-400 shadow-[0_0_12px_#10B981]" />
      </div>

      {/* Inner reverse orbit */}
      <div
        className={`absolute inset-6 rounded-full border animate-orbit-reverse ${
          chainValid ? 'border-emerald-400/40' : 'border-amber-500/50'
        }`}
      >
        <span className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-emerald-400" />
      </div>

      {/* Center 3D Shield */}
      <div
        className={`relative z-10 w-24 h-24 rounded-2xl rotate-6 flex items-center justify-center animate-float shadow-2xl border ${
          chainValid
            ? 'bg-gradient-to-br from-cyan-500/30 to-emerald-500/30 border-cyan-400/50 glow-cyan'
            : 'bg-gradient-to-br from-red-500/30 to-amber-500/30 border-red-400/60 glow-crimson'
        }`}
      >
        {chainValid ? (
          <ShieldCheck className="w-12 h-12 text-cyan-300" />
        ) : (
          <ShieldAlert className="w-12 h-12 text-red-400" />
        )}
      </div>
    </div>
  );
}

interface HeroStats {
  verifiedCount: number;
  trustScore: number;
  verifiedCompanies: number;
  chainValid: boolean;
  totalOffers: number;
}

export default function HeroShield() {
  const { currentRole, refreshKey, isDarkMode } = useApp();
  const [webglSupported, setWebglSupported] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [stats, setStats] = useState<HeroStats>({
    verifiedCount: 4,
    trustScore: 98.2,
    verifiedCompanies: 5,
    chainValid: true,
    totalOffers: 7,
  });

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      try {
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
        setWebglSupported(Boolean(gl));
      } catch {
        setWebglSupported(false);
      }
    });
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/stats')
      .then((r) => r.json())
      .then((data) => {
        if (active && data?.summary) {
          setStats({
            verifiedCount: data.summary.verifiedCount ?? 4,
            trustScore: data.summary.trustScore ?? 98.2,
            verifiedCompanies: data.summary.verifiedCompanies ?? 5,
            chainValid: data.summary.chainValid ?? true,
            totalOffers: data.summary.totalOffers ?? 7,
          });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const roleSubtitle: Record<string, string> = {
    STUDENT: 'Student Offer Vault • Forensic Scanner • Consent & ZK Proofs',
    TEACHER: 'Faculty Coordinator Portal • Branch Progress & NOC Controls',
    STAFF_TPO: 'Campus TPO Placement Command Center • Policy & Analytics',
    HR_COMPANY: 'Corporate Recruiter Portal • Signed Offers & Consent Lookup',
    ADMIN: 'Integrity Tribunal • Blacklist Appeals & Cryptographic Audit Chain',
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - rect.left) / rect.width - 0.5;
    const dy = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: dy * -8, y: dx * 10 });
  };

  return (
    <section
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setTilt({ x: 0, y: 0 })}
      className="glass-card p-5 sm:p-7 mb-6 relative overflow-hidden"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left: Copy + Live Campus Trust Metrics */}
        <div className="lg:col-span-8 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
            <Cpu className="w-3.5 h-3.5" />
            <span>3D Holographic Trust Protocol • Live Campus Ledger</span>
          </div>

          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
              Zero-Fraud Campus Recruitment{' '}
              <span className="gradient-text">Verified End-to-End</span>
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] mt-1.5">
              {roleSubtitle[currentRole] || roleSubtitle.STUDENT}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div
              className={`rounded-xl px-3.5 py-2.5 border ${
                isDarkMode ? 'bg-slate-900/60 border-emerald-500/25' : 'bg-emerald-50/80 border-emerald-200'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <span>Verified Offers</span>
              </div>
              <p className="text-lg font-bold text-emerald-500 mt-0.5">{stats.verifiedCount}</p>
            </div>

            <div
              className={`rounded-xl px-3.5 py-2.5 border ${
                isDarkMode ? 'bg-slate-900/60 border-cyan-500/25' : 'bg-cyan-50/80 border-cyan-200'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-500" />
                <span>Trust Score</span>
              </div>
              <p className="text-lg font-bold text-cyan-500 mt-0.5">{stats.trustScore}%</p>
            </div>

            <div
              className={`rounded-xl px-3.5 py-2.5 border ${
                isDarkMode ? 'bg-slate-900/60 border-amber-500/25' : 'bg-amber-50/80 border-amber-200'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <Building2 className="w-3.5 h-3.5 text-amber-500" />
                <span>Verified Orgs</span>
              </div>
              <p className="text-lg font-bold text-amber-500 mt-0.5">{stats.verifiedCompanies}</p>
            </div>

            <div
              className={`rounded-xl px-3.5 py-2.5 border ${
                stats.chainValid
                  ? isDarkMode
                    ? 'bg-slate-900/60 border-emerald-500/25'
                    : 'bg-emerald-50/80 border-emerald-200'
                  : 'bg-red-500/15 border-red-500/50 animate-pulse'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <Lock className="w-3.5 h-3.5 text-emerald-500" />
                <span>Audit Chain</span>
              </div>
              <p
                className={`text-sm font-bold mt-1 ${
                  stats.chainValid ? 'text-emerald-500' : 'text-red-500'
                }`}
              >
                {stats.chainValid ? 'SHA-256 Sealed' : 'TAMPER ALERT!'}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Interactive 3D Trust Shield */}
        <div
          className="lg:col-span-4 flex flex-col items-center justify-center min-h-[190px] sm:min-h-[210px] relative"
          style={{
            transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
            transition: 'transform 0.2s ease-out',
          }}
        >
          <div className="w-full h-48 sm:h-52 flex items-center justify-center">
            {webglSupported ? (
              <WebGLErrorBoundary fallback={<CSSFallbackShield chainValid={stats.chainValid} />}>
                <ThreeShieldScene chainValid={stats.chainValid} />
              </WebGLErrorBoundary>
            ) : (
              <CSSFallbackShield chainValid={stats.chainValid} />
            )}
          </div>
          <span className="text-[11px] font-mono text-[var(--text-secondary)] tracking-wider uppercase">
            {stats.chainValid ? '● Cryptographic Vault Active' : '▲ Ledger Integrity Compromised'}
          </span>
        </div>
      </div>
    </section>
  );
}
