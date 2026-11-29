'use client';

import React from 'react';
import { useApp } from '@/lib/context/AppContext';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md' | 'lg';
}

const darkColorMap: Record<string, { bg: string; text: string; dot: string }> = {
  verified: { bg: 'bg-emerald-500/15 border border-emerald-500/30', text: 'text-emerald-300', dot: 'bg-emerald-400' },
  joined: { bg: 'bg-emerald-500/15 border border-emerald-500/30', text: 'text-emerald-300', dot: 'bg-emerald-400' },
  accepted: { bg: 'bg-emerald-500/15 border border-emerald-500/30', text: 'text-emerald-300', dot: 'bg-emerald-400' },
  reinstated: { bg: 'bg-emerald-500/15 border border-emerald-500/30', text: 'text-emerald-300', dot: 'bg-emerald-400' },
  resolved: { bg: 'bg-emerald-500/15 border border-emerald-500/30', text: 'text-emerald-300', dot: 'bg-emerald-400' },
  'waiver approved': { bg: 'bg-emerald-500/15 border border-emerald-500/30', text: 'text-emerald-300', dot: 'bg-emerald-400' },
  approved: { bg: 'bg-emerald-500/15 border border-emerald-500/30', text: 'text-emerald-300', dot: 'bg-emerald-400' },
  active: { bg: 'bg-amber-500/15 border border-amber-500/30', text: 'text-amber-300', dot: 'bg-amber-400' },
  pending: { bg: 'bg-amber-500/15 border border-amber-500/30', text: 'text-amber-300', dot: 'bg-amber-400' },
  open: { bg: 'bg-amber-500/15 border border-amber-500/30', text: 'text-amber-300', dot: 'bg-amber-400' },
  'in progress': { bg: 'bg-cyan-500/15 border border-cyan-500/30', text: 'text-cyan-300', dot: 'bg-cyan-400' },
  'under review': { bg: 'bg-amber-500/15 border border-amber-500/30', text: 'text-amber-300', dot: 'bg-amber-400' },
  'under investigation': { bg: 'bg-amber-500/15 border border-amber-500/30', text: 'text-amber-300', dot: 'bg-amber-400' },
  'warning sent': { bg: 'bg-amber-500/15 border border-amber-500/30', text: 'text-amber-300', dot: 'bg-amber-400' },
  rejected: { bg: 'bg-red-500/15 border border-red-500/30', text: 'text-red-300', dot: 'bg-red-400' },
  flagged: { bg: 'bg-red-500/15 border border-red-500/30', text: 'text-red-300', dot: 'bg-red-400' },
  blacklisted: { bg: 'bg-red-500/15 border border-red-500/30', text: 'text-red-300', dot: 'bg-red-400' },
  upheld: { bg: 'bg-red-500/15 border border-red-500/30', text: 'text-red-300', dot: 'bg-red-400' },
  expired: { bg: 'bg-red-500/15 border border-red-500/30', text: 'text-red-300', dot: 'bg-red-400' },
  revoked: { bg: 'bg-red-500/15 border border-red-500/30', text: 'text-red-300', dot: 'bg-red-400' },
  declined: { bg: 'bg-slate-500/15 border border-slate-500/30', text: 'text-slate-300', dot: 'bg-slate-400' },
  withdrawn: { bg: 'bg-slate-500/15 border border-slate-500/30', text: 'text-slate-300', dot: 'bg-slate-400' },
  dismissed: { bg: 'bg-slate-500/15 border border-slate-500/30', text: 'text-slate-300', dot: 'bg-slate-400' },
};

const lightColorMap: Record<string, { bg: string; text: string; dot: string }> = {
  verified: { bg: 'bg-emerald-50 border border-emerald-200', text: 'text-emerald-800', dot: 'bg-emerald-600' },
  joined: { bg: 'bg-emerald-50 border border-emerald-200', text: 'text-emerald-800', dot: 'bg-emerald-600' },
  accepted: { bg: 'bg-emerald-50 border border-emerald-200', text: 'text-emerald-800', dot: 'bg-emerald-600' },
  reinstated: { bg: 'bg-emerald-50 border border-emerald-200', text: 'text-emerald-800', dot: 'bg-emerald-600' },
  resolved: { bg: 'bg-emerald-50 border border-emerald-200', text: 'text-emerald-800', dot: 'bg-emerald-600' },
  'waiver approved': { bg: 'bg-emerald-50 border border-emerald-200', text: 'text-emerald-800', dot: 'bg-emerald-600' },
  approved: { bg: 'bg-emerald-50 border border-emerald-200', text: 'text-emerald-800', dot: 'bg-emerald-600' },
  active: { bg: 'bg-amber-50 border border-amber-200', text: 'text-amber-800', dot: 'bg-amber-600' },
  pending: { bg: 'bg-amber-50 border border-amber-200', text: 'text-amber-800', dot: 'bg-amber-600' },
  open: { bg: 'bg-amber-50 border border-amber-200', text: 'text-amber-800', dot: 'bg-amber-600' },
  'in progress': { bg: 'bg-cyan-50 border border-cyan-200', text: 'text-cyan-800', dot: 'bg-cyan-600' },
  'under review': { bg: 'bg-amber-50 border border-amber-200', text: 'text-amber-800', dot: 'bg-amber-600' },
  'under investigation': { bg: 'bg-amber-50 border border-amber-200', text: 'text-amber-800', dot: 'bg-amber-600' },
  'warning sent': { bg: 'bg-amber-50 border border-amber-200', text: 'text-amber-800', dot: 'bg-amber-600' },
  rejected: { bg: 'bg-red-50 border border-red-200', text: 'text-red-800', dot: 'bg-red-600' },
  flagged: { bg: 'bg-red-50 border border-red-200', text: 'text-red-800', dot: 'bg-red-600' },
  blacklisted: { bg: 'bg-red-50 border border-red-200', text: 'text-red-800', dot: 'bg-red-600' },
  upheld: { bg: 'bg-red-50 border border-red-200', text: 'text-red-800', dot: 'bg-red-600' },
  expired: { bg: 'bg-red-50 border border-red-200', text: 'text-red-800', dot: 'bg-red-600' },
  revoked: { bg: 'bg-red-50 border border-red-200', text: 'text-red-800', dot: 'bg-red-600' },
  declined: { bg: 'bg-slate-100 border border-slate-300', text: 'text-slate-700', dot: 'bg-slate-500' },
  withdrawn: { bg: 'bg-slate-100 border border-slate-300', text: 'text-slate-700', dot: 'bg-slate-500' },
  dismissed: { bg: 'bg-slate-100 border border-slate-300', text: 'text-slate-700', dot: 'bg-slate-500' },
};

const sizeClasses: Record<string, { wrapper: string; dot: string; text: string }> = {
  sm: { wrapper: 'px-2 py-0.5 gap-1', dot: 'w-1.5 h-1.5', text: 'text-[11px]' },
  md: { wrapper: 'px-2.5 py-1 gap-1.5', dot: 'w-2 h-2', text: 'text-xs' },
  lg: { wrapper: 'px-3 py-1.5 gap-2', dot: 'w-2.5 h-2.5', text: 'text-sm' },
};

export default function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const { isDarkMode } = useApp();
  const key = status.toLowerCase();
  const palette = isDarkMode ? darkColorMap : lightColorMap;
  const fallback = isDarkMode
    ? { bg: 'bg-cyan-500/15 border border-cyan-500/30', text: 'text-cyan-300', dot: 'bg-cyan-400' }
    : { bg: 'bg-cyan-50 border border-cyan-200', text: 'text-cyan-800', dot: 'bg-cyan-600' };
  const colors = palette[key] || fallback;
  const sizeClass = sizeClasses[size];

  return (
    <span className={`inline-flex items-center rounded-full font-semibold ${colors.bg} ${colors.text} ${sizeClass.wrapper}`}>
      <span className={`rounded-full shrink-0 ${colors.dot} ${sizeClass.dot}`} />
      <span className={sizeClass.text}>{status}</span>
    </span>
  );
}
