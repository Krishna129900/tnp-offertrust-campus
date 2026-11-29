'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  ShieldCheck,
  GraduationCap,
  BookOpen,
  Briefcase,
  Building2,
  ShieldAlert,
  Sun,
  Moon,
  Sparkles,
} from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';
import type { UserRole } from '@/lib/types';

const roleTabs: { role: UserRole; label: string; icon: React.ReactNode }[] = [
  { role: 'STUDENT', label: 'Student', icon: <GraduationCap className="w-4 h-4" /> },
  { role: 'TEACHER', label: 'Teacher', icon: <BookOpen className="w-4 h-4" /> },
  { role: 'STAFF_TPO', label: 'TPO Staff', icon: <Briefcase className="w-4 h-4" /> },
  { role: 'HR_COMPANY', label: 'HR / Company', icon: <Building2 className="w-4 h-4" /> },
  { role: 'ADMIN', label: 'Admin', icon: <ShieldAlert className="w-4 h-4" /> },
];

export default function Header() {
  const { currentRole, setCurrentRole, isDarkMode, toggleDarkMode } = useApp();

  return (
    <header
      className={`sticky top-0 z-50 backdrop-blur-2xl border-b transition-colors ${
        isDarkMode
          ? 'bg-[#060913]/92 border-cyan-500/20 shadow-[0_8px_32px_rgba(2,6,23,0.65)]'
          : 'bg-slate-50/95 border-slate-200 shadow-sm'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top row: Brand + Status Pill + Dark mode toggle */}
        <div className="flex items-center justify-between py-3 gap-3">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500/20 to-emerald-500/20 border border-cyan-500/40">
              <ShieldCheck className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h1 className="text-base sm:text-xl font-bold tracking-tight text-[var(--text-primary)] leading-tight">
                <span className="gradient-text">TNP OfferTrust</span>{' '}
                <span className="text-[var(--text-primary)] font-semibold">on Campus</span>
              </h1>
              <p className="text-[11px] text-[var(--text-secondary)] hidden sm:block">
                Verified Placement Ledger &amp; TPO Command Center
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <div
              className={`hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border ${
                isDarkMode
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>Gemma 4 AI Ready</span>
            </div>

            <button
              onClick={toggleDarkMode}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                isDarkMode
                  ? 'border-slate-700 bg-slate-800/70 hover:bg-slate-700 text-slate-200'
                  : 'border-slate-300 bg-white hover:bg-slate-100 text-slate-800'
              }`}
              aria-label="Toggle light or dark theme"
            >
              {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-cyan-600" />}
              <span className="hidden sm:inline">{isDarkMode ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>

        {/* Bottom row: Demo Role Switcher */}
        <div className="flex items-center gap-1.5 pb-3 overflow-x-auto">
          <span className="text-xs font-semibold mr-1.5 shrink-0 text-[var(--text-secondary)]">
            Demo Role Switcher:
          </span>
          {roleTabs.map(({ role, label, icon }) => {
            const isActive = currentRole === role;
            return (
              <button
                key={role}
                onClick={() => setCurrentRole(role)}
                className={`relative flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-white shadow-md'
                    : isDarkMode
                      ? 'text-slate-300 hover:text-white hover:bg-white/10'
                      : 'text-slate-700 hover:text-slate-950 hover:bg-slate-200/70'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeRoleTab"
                    className="absolute inset-0 rounded-lg bg-gradient-to-r from-cyan-600 to-emerald-600"
                    transition={{ type: 'spring', bounce: 0.2, duration: 0.45 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  {icon}
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
