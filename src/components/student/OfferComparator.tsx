'use client';

import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { Scale, Award } from 'lucide-react';
import type { Offer } from '@/lib/types';
import { useApp } from '@/lib/context/AppContext';

function estimateMonthlyInHand(fixedLPA: number): number {
  const annualFixed = fixedLPA * 100000;
  // Approximate Indian PF (12% on 50% basic = 6% of fixed) + simplified new-regime tax estimate
  const pf = annualFixed * 0.06;
  let tax = 0;
  if (annualFixed > 1200000) {
    tax = (annualFixed - 750000) * 0.12;
  }
  return Math.round((annualFixed - pf - tax) / 12);
}

export default function OfferComparator({ offers }: { offers: Offer[] }) {
  const { isDarkMode } = useApp();
  const eligible = useMemo(
    () => offers.filter((o) => o.verificationStatus !== 'Rejected' && o.verificationStatus !== 'Flagged'),
    [offers]
  );

  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    eligible.slice(0, 3).map((o) => o.id)
  );

  const toggleOffer = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const compared = eligible.filter((o) => selectedIds.includes(o.id));
  const bestCTC = compared.length ? Math.max(...compared.map((o) => o.totalCTC)) : 0;
  const bestFixed = compared.length ? Math.max(...compared.map((o) => o.fixedCTC)) : 0;

  const chartData = compared.map((o) => ({
    name: o.companyName,
    Fixed: o.fixedCTC,
    Variable: o.variableCTC,
    Bonus: o.joiningBonus,
  }));

  return (
    <div className="space-y-6">
      <div className="glass-card p-5 space-y-4">
        <div className="flex items-center gap-3">
          <Scale className="w-5 h-5 text-cyan-400" />
          <div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Side-by-Side Verified Offer Comparator
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Compare Fixed vs. Variable vs. Estimated Monthly In-Hand Pay (after PF &amp; tax deduction).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {eligible.map((offer) => {
            const active = selectedIds.includes(offer.id);
            return (
              <button
                key={offer.id}
                onClick={() => toggleOffer(offer.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  active
                    ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-400'
                    : isDarkMode
                      ? 'bg-slate-900/50 border-slate-700 text-slate-400'
                      : 'bg-slate-100 border-slate-300 text-slate-600'
                }`}
              >
                {offer.companyName} (₹{offer.totalCTC}L)
              </button>
            );
          })}
        </div>
      </div>

      {compared.length < 2 ? (
        <div className="glass-card p-8 text-center text-sm text-[var(--text-secondary)]">
          Select at least 2 offers above to compare take-home pay and compensation breakdowns side-by-side.
        </div>
      ) : (
        <>
          <div className="glass-card p-5 overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-500/20 text-[var(--text-secondary)]">
                  <th className="py-3 pr-4 font-semibold">Metric</th>
                  {compared.map((o) => (
                    <th key={o.id} className="py-3 px-4 font-bold text-[var(--text-primary)]">
                      <div className="flex items-center gap-1.5">
                        {o.companyName}
                        {o.totalCTC === bestCTC && (
                          <Award className="w-4 h-4 text-emerald-400" />
                        )}
                      </div>
                      <span className="text-[11px] font-normal text-[var(--text-secondary)]">
                        {o.role}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-500/15">
                <tr>
                  <td className="py-3 pr-4 text-[var(--text-secondary)]">Total CTC</td>
                  {compared.map((o) => (
                    <td
                      key={o.id}
                      className={`py-3 px-4 font-bold ${
                        o.totalCTC === bestCTC ? 'text-emerald-400' : 'text-[var(--text-primary)]'
                      }`}
                    >
                      ₹{o.totalCTC} LPA
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-[var(--text-secondary)]">Fixed Base</td>
                  {compared.map((o) => (
                    <td
                      key={o.id}
                      className={`py-3 px-4 font-semibold ${
                        o.fixedCTC === bestFixed ? 'text-cyan-400' : 'text-[var(--text-primary)]'
                      }`}
                    >
                      ₹{o.fixedCTC} LPA
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-[var(--text-secondary)]">Variable + Bonus</td>
                  {compared.map((o) => (
                    <td key={o.id} className="py-3 px-4 text-[var(--text-primary)]">
                      ₹{o.variableCTC}L + ₹{o.joiningBonus}L
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-[var(--text-secondary)] font-semibold">
                    Est. Monthly In-Hand
                  </td>
                  {compared.map((o) => (
                    <td key={o.id} className="py-3 px-4 font-extrabold text-emerald-400">
                      ₹{estimateMonthlyInHand(o.fixedCTC).toLocaleString('en-IN')}/mo
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-[var(--text-secondary)]">Tier &amp; Verification</td>
                  {compared.map((o) => (
                    <td key={o.id} className="py-3 px-4 text-[var(--text-primary)]">
                      {o.offerTier} • {o.verificationStatus}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          <div className="glass-card p-5">
            <h4 className="text-sm font-bold text-[var(--text-primary)] mb-4">
              Compensation Stack Comparison (₹ LPA)
            </h4>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: 'rgba(6,182,212,0.4)',
                      borderRadius: '0.75rem',
                      color: '#f8fafc',
                    }}
                  />
                  <Legend />
                  <Bar dataKey="Fixed" stackId="a" fill="#06B6D4" radius={[0, 0, 4, 4]} />
                  <Bar dataKey="Variable" stackId="a" fill="#10B981" />
                  <Bar dataKey="Bonus" stackId="a" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
