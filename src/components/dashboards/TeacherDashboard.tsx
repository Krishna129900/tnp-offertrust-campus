'use client';

import React, { useEffect, useState } from 'react';
import {
  Users,
  Award,
  ShieldCheck,
  Clock,
  Flag,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';
import { useToast } from '@/components/ui/Toast';
import type { Offer, StudentProfile } from '@/lib/types';
import KPICard from '@/components/ui/KPICard';
import StatusBadge from '@/components/ui/StatusBadge';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Modal from '@/components/ui/Modal';

export default function TeacherDashboard() {
  const { selectedBranch, setSelectedBranch, refreshKey, triggerRefresh, isDarkMode } = useApp();
  const { showToast } = useToast();

  const [offers, setOffers] = useState<Offer[]>([]);
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const [flagModalOpen, setFlagModalOpen] = useState(false);
  const [flagTarget, setFlagTarget] = useState<{
    studentId: string;
    studentName: string;
    branch: string;
    offerId?: string;
  } | null>(null);
  const [flagType, setFlagType] = useState('Branch Discrepancy');
  const [flagReason, setFlagReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`/api/offers?branch=${selectedBranch}`).then((r) => r.json()),
      fetch('/api/stats').then((r) => r.json()),
    ])
      .then(([offersData, statsData]) => {
        if (!active) return;
        setOffers(Array.isArray(offersData) ? offersData : []);
        const allStudents: StudentProfile[] = Array.isArray(statsData?.students) ? statsData.students : [];
        setStudents(
          selectedBranch === 'ALL'
            ? allStudents
            : allStudents.filter((s) => s.branch === selectedBranch)
        );
      })
      .catch(() => {
        if (active) showToast('Failed to load department metrics', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedBranch, refreshKey, showToast]);

  const placedIds = new Set(
    offers.filter((o) => o.verificationStatus === 'Verified').map((o) => o.studentId)
  );
  const verifiedCount = offers.filter((o) => o.verificationStatus === 'Verified').length;
  const pendingCount = offers.filter((o) => o.verificationStatus === 'Pending').length;

  const openFlagModal = (student: StudentProfile, offerId?: string) => {
    setFlagTarget({
      studentId: student.id,
      studentName: student.name,
      branch: student.branch,
      offerId,
    });
    setFlagReason('');
    setFlagModalOpen(true);
  };

  const handleFlagSubmit = async () => {
    if (!flagTarget || !flagReason.trim()) {
      showToast('Please enter discrepancy details', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/violations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: flagTarget.studentId,
          studentName: flagTarget.studentName,
          branch: flagTarget.branch,
          type: flagType,
          description: flagReason,
          relatedOfferIds: flagTarget.offerId ? [flagTarget.offerId] : [],
          reportedBy: `Prof. Coordinator (${selectedBranch})`,
          reportedByRole: 'TEACHER',
        }),
      });
      if (!res.ok) throw new Error('Failed');
      showToast(
        `Discrepancy flagged for ${flagTarget.studentName} — added to TPO Violation Queue!`,
        'success'
      );
      setFlagModalOpen(false);
      triggerRefresh();
    } catch {
      showToast('Failed to submit flag', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            Faculty Placement Coordinator View
          </span>
          <h3 className="text-base font-bold text-[var(--text-primary)]">
            Department Scope: {selectedBranch === 'ALL' ? 'All Branches' : selectedBranch}
          </h3>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {(['CSE', 'CSE-DS', 'IT', 'ECE', 'ALL'] as const).map((br) => (
            <button
              key={br}
              onClick={() => setSelectedBranch(br)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                selectedBranch === br
                  ? 'bg-gradient-to-r from-cyan-600 to-emerald-600 text-white'
                  : isDarkMode
                    ? 'bg-slate-800/70 text-slate-300 hover:bg-slate-700'
                    : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
              }`}
            >
              {br === 'ALL' ? 'All Branches' : br}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Department Students" value={students.length} icon={<Users className="w-5 h-5" />} accentColor="cyan" />
        <KPICard title="Placed Students" value={placedIds.size} icon={<Award className="w-5 h-5" />} accentColor="emerald" />
        <KPICard title="Verified Offers" value={verifiedCount} icon={<ShieldCheck className="w-5 h-5" />} accentColor="emerald" />
        <KPICard title="Pending Verification" value={pendingCount} icon={<Clock className="w-5 h-5" />} accentColor="amber" />
      </div>

      <div className="glass-card p-5 overflow-x-auto">
        <h4 className="text-base font-bold text-[var(--text-primary)] mb-4">
          Student Placement Progress &amp; NOC Eligibility
        </h4>

        {loading ? (
          <div className="py-12">
            <LoadingSpinner label="Loading branch roster..." />
          </div>
        ) : (
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-500/20 text-[var(--text-secondary)]">
                <th className="py-3 pr-4 font-semibold">Student</th>
                <th className="py-3 px-3 font-semibold">Enrollment</th>
                <th className="py-3 px-3 font-semibold">CGPA</th>
                <th className="py-3 px-3 font-semibold">NOC / Drive Eligibility</th>
                <th className="py-3 px-3 font-semibold">Offers &amp; Verification</th>
                <th className="py-3 pl-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-500/15">
              {students.map((student) => {
                const studentOffers = offers.filter((o) => o.studentId === student.id);
                const topOffer = studentOffers[0];
                return (
                  <tr key={student.id} className="hover:bg-cyan-500/5 transition-colors">
                    <td className="py-3.5 pr-4">
                      <p className="font-bold text-[var(--text-primary)]">{student.name}</p>
                      <p className="text-[11px] text-[var(--text-secondary)]">{student.branch}</p>
                    </td>
                    <td className="py-3.5 px-3 font-mono text-xs text-[var(--text-primary)]">
                      {student.enrollmentId}
                    </td>
                    <td className="py-3.5 px-3 font-semibold text-[var(--text-primary)]">
                      {student.cgpa.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-3">
                      {student.nocEligible ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Eligible
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-400">
                          <AlertCircle className="w-3.5 h-3.5" /> On Hold
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3">
                      {studentOffers.length === 0 ? (
                        <span className="text-xs text-[var(--text-secondary)]">No offers yet</span>
                      ) : (
                        <div className="space-y-1">
                          {studentOffers.map((o) => (
                            <div key={o.id} className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-[var(--text-primary)]">
                                {o.companyName} (₹{o.totalCTC}L)
                              </span>
                              <StatusBadge status={o.verificationStatus} size="sm" />
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 pl-3 text-right">
                      <button
                        onClick={() => openFlagModal(student, topOffer?.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/15 border border-amber-500/40 text-amber-400 hover:bg-amber-500/25 cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        Flag Discrepancy to TPO
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <Modal
        isOpen={flagModalOpen}
        onClose={() => setFlagModalOpen(false)}
        title={`Flag Discrepancy — ${flagTarget?.studentName || ''}`}
      >
        <div className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-[var(--text-secondary)] block mb-1">
              Discrepancy Type
            </label>
            <select
              value={flagType}
              onChange={(e) => setFlagType(e.target.value)}
              className={`w-full rounded-xl px-3 py-2 text-xs border ${
                isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
              }`}
            >
              <option value="Branch Discrepancy">Branch / CGPA Eligibility Discrepancy</option>
              <option value="Multi-Offer Conflict">Multi-Offer Conflict</option>
              <option value="Tier Violation">CTC Tier Mismatch</option>
              <option value="Unauthorized Decline">Unauthorized Decline</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-[var(--text-secondary)] block mb-1">
              Observation / Reason for TPO Review
            </label>
            <textarea
              rows={3}
              value={flagReason}
              onChange={(e) => setFlagReason(e.target.value)}
              placeholder="Explain branch attendance, NOC mismatch, or suspicious offer details..."
              className={`w-full rounded-xl p-3 text-xs border ${
                isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
              }`}
            />
          </div>
          <button
            disabled={submitting}
            onClick={handleFlagSubmit}
            className="w-full py-2.5 rounded-xl text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Escalating to TPO...' : 'Submit Flag to TPO Queue'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
