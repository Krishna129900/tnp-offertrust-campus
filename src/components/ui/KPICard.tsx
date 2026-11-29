'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { useApp } from '@/lib/context/AppContext';

interface KPICardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: string;
  accentColor?: 'cyan' | 'emerald' | 'amber' | 'crimson';
}

const accentMap: Record<string, { darkBg: string; lightBg: string; textDark: string; textLight: string }> = {
  cyan: {
    darkBg: 'bg-cyan-500/15 border border-cyan-500/30',
    lightBg: 'bg-cyan-50 border border-cyan-200',
    textDark: 'text-cyan-400',
    textLight: 'text-cyan-700',
  },
  emerald: {
    darkBg: 'bg-emerald-500/15 border border-emerald-500/30',
    lightBg: 'bg-emerald-50 border border-emerald-200',
    textDark: 'text-emerald-400',
    textLight: 'text-emerald-700',
  },
  amber: {
    darkBg: 'bg-amber-500/15 border border-amber-500/30',
    lightBg: 'bg-amber-50 border border-amber-200',
    textDark: 'text-amber-400',
    textLight: 'text-amber-700',
  },
  crimson: {
    darkBg: 'bg-red-500/15 border border-red-500/30',
    lightBg: 'bg-red-50 border border-red-200',
    textDark: 'text-red-400',
    textLight: 'text-red-700',
  },
};

export default function KPICard({ title, value, icon, trend, accentColor = 'cyan' }: KPICardProps) {
  const { isDarkMode } = useApp();
  const accent = accentMap[accentColor] || accentMap.cyan;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="glass-card p-5 flex items-start gap-4 hover:scale-[1.015] transition-transform"
    >
      <div className={`p-3 rounded-xl shrink-0 ${isDarkMode ? accent.darkBg : accent.lightBg}`}>
        <div className={isDarkMode ? accent.textDark : accent.textLight}>{icon}</div>
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-xs sm:text-sm font-medium text-[var(--text-secondary)] truncate">{title}</p>
        <p className="text-2xl font-bold text-[var(--text-primary)] mt-1">{value}</p>
        {trend && <p className="text-xs font-medium mt-1 text-[var(--text-secondary)]">{trend}</p>}
      </div>
    </motion.div>
  );
}
