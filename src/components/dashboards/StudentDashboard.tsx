'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  FileText,
  ShieldCheck,
  Clock,
  AlertTriangle,
  ScanLine,
  Lock,
  Scale,
  KeyRound,
  Flag,
} from 'lucide-react';
import { useApp, type StudentTab } from '@/lib/context/AppContext';
import { useToast } from '@/components/ui/Toast';
import type { Offer, ConsentRequest, StudentProfile } from '@/lib/types';
import KPICard from '@/components/ui/KPICard';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Modal from '@/components/ui/Modal';
import OfferCards from '@/components/student/OfferCards';
import OfferUploadScanner from '@/components/student/OfferUploadScanner';
import ConsentVault from '@/components/student/ConsentVault';
import OfferComparator from '@/components/student/OfferComparator';
import ZKProofGenerator from '@/components/student/ZKProofGenerator';

const TABS: { id: StudentTab; label: string; icon: React.ReactNode }[] = [
  { id: 'offers', label: 'My Offers', icon: <FileText className="w-4 h-4" /> },
  { id: 'scanner', label: 'Upload & Scan', icon: <ScanLine className="w-4 h-4" /> },
  { id: 'consent', label: 'Consent Vault', icon: <Lock className="w-4 h-4" /> },
  { id: 'compare', label: 'Compare Offers', icon: <Scale className="w-4 h-4" /> },
  { id: 'zkproof', label: 'ZK Proof', icon: <KeyRound className="w-4 h-4" /> },
];

export default function StudentDashboard() {
  const {
    selectedStudentId,
    setSelectedStudentId,
    studentTab,
    setStudentTab,
    refreshKey,
    triggerRefresh,
    isDarkMode,
    reportFakeOpen,
    setReportFakeOpen,
  } = useApp();
  const { showToast } = useToast();

  const [offers, setOffers] = useState<Offer[]>([]);
  const [consents, setConsents] = useState<ConsentRequest[]>([]);
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const [reportOfferId, setReportOfferId] = useState('offer-007');
  const [reportEvidence, setReportEvidence] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const [offersRes, consentsRes, statsRes] = await Promise.all([
        fetch(`/api/offers?studentId=${selectedStudentId}`),
        fetch(`/api/consent?studentId=${selectedStudentId}`),
        fetch('/api/stats'),
      ]);
      const [offersData, consentsData, statsData] = await Promise.all([
        offersRes.json(),
        consentsRes.json(),
        statsRes.json(),
      ]);
      setOffers(Array.isArray(offersData) ? offersData : []);
      setConsents(Array.isArray(consentsData) ? consentsData : []);
      setStudents(Array.isArray(statsData?.students) ? statsData.students : []);
    } catch {
      showToast('Failed to load student data', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedStudentId, showToast]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`/api/offers?studentId=${selectedStudentId}`).then((r) => r.json()),
      fetch(`/api/consent?studentId=${selectedStudentId}`).then((r) => r.json()),
      fetch('/api/stats').then((r) => r.json()),
    ])
      .then(([offersData, consentsData, statsData]) => {
        if (!active) return;
        setOffers(Array.isArray(offersData) ? offersData : []);
        setConsents(Array.isArray(consentsData) ? consentsData : []);
        setStudents(Array.isArray(statsData?.students) ? statsData.students : []);
      })
      .catch(() => {
        if (active) showToast('Failed to load student data', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedStudentId, refreshKey, showToast]);

  const currentStudent = students.find((s) => s.id === selectedStudentId);
  const verifiedCount = offers.filter((o) => o.verificationStatus === 'Verified').length;
  const pendingCount = offers.filter((o) => o.verificationStatus === 'Pending').length;
  const fraudAlerts = offers.filter((o) => o.fraudScore > 60 || o.verificationStatus === 'Flagged').length;

  const handleSubmitFraudReport = async () => {
    if (!reportEvidence.trim()) {
      showToast('Please enter evidence details', 'warning');
      return;
    }
    try {
      const res = await fetch('/api/fraud', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportedBy: currentStudent?.name || 'Aarav Sharma',
          reportedByRole: 'STUDENT',
          targetOfferId: reportOfferId || 'offer-007',
          targetStudentName: currentStudent?.name || 'Aarav Sharma',
          evidence: reportEvidence,
        }),
      });
      if (!res.ok) throw new Error('Failed');
      showToast('Fraud report submitted directly to Admin Fraud Tribunal', 'success');
      setReportFakeOpen(false);
      setReportEvidence('');
      triggerRefresh();
    } catch {
      showToast('Unable to file fraud report', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Student Profile Bar */}
      <div className="glass-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-xs uppercase tracking-wider text-cyan-400 font-semibold">
            Candidate Identity
          </span>
          <p className="text-sm font-bold text-[var(--text-primary)]">
            {currentStudent
              ? `${currentStudent.name} (${currentStudent.enrollmentId}) • ${currentStudent.branch}`
              : 'Aarav Sharma (2023BCSE001) • CSE'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            className={`text-xs font-semibold rounded-xl px-3 py-2 border cursor-pointer ${
              isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
            }`}
          >
            {students.slice(0, 7).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.branch})
              </option>
            ))}
          </select>

          <button
            onClick={() => setReportFakeOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-red-500/15 border border-red-500/40 text-red-400 hover:bg-red-500/25 cursor-pointer"
          >
            <Flag className="w-3.5 h-3.5" />
            Report Fake Offer
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Total Offers" value={offers.length} icon={<FileText className="w-5 h-5" />} accentColor="cyan" />
        <KPICard title="Verified Offers" value={verifiedCount} icon={<ShieldCheck className="w-5 h-5" />} accentColor="emerald" />
        <KPICard title="Pending Verification" value={pendingCount} icon={<Clock className="w-5 h-5" />} accentColor="amber" />
        <KPICard title="Fraud Alerts" value={fraudAlerts} icon={<AlertTriangle className="w-5 h-5" />} accentColor="crimson" />
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {TABS.map((tab) => {
          const active = studentTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setStudentTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition shrink-0 cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-cyan-600 to-emerald-600 text-white shadow-md'
                  : isDarkMode
                    ? 'glass-card text-slate-300 hover:text-white'
                    : 'glass-card text-slate-700 hover:text-slate-950'
              }`}
            >
              {tab.icon}
              {tab.label}
              {tab.id === 'consent' && consents.some((c) => c.status === 'Pending') && (
                <span className="ml-1 px-1.5 py-0.5 text-[10px] rounded-full bg-amber-500 text-slate-950 font-bold">
                  {consents.filter((c) => c.status === 'Pending').length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {loading ? (
        <div className="py-16">
          <LoadingSpinner label="Syncing encrypted student vault..." />
        </div>
      ) : (
        <>
          {studentTab === 'offers' && <OfferCards offers={offers} onStatusUpdated={fetchData} />}
          {studentTab === 'scanner' && (
            <OfferUploadScanner student={currentStudent} onOfferCreated={fetchData} />
          )}
          {studentTab === 'consent' && <ConsentVault consents={consents} onUpdated={fetchData} />}
          {studentTab === 'compare' && <OfferComparator offers={offers} />}
          {studentTab === 'zkproof' && <ZKProofGenerator offers={offers} />}
        </>
      )}

      {/* Report Fake Offer Modal */}
      <Modal
        isOpen={reportFakeOpen}
        onClose={() => setReportFakeOpen(false)}
        title="Report Suspicious / Fake Offer to Admin Tribunal"
      >
        <div className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-[var(--text-secondary)] block mb-1">
              Target Offer Code / ID
            </label>
            <input
              type="text"
              value={reportOfferId}
              onChange={(e) => setReportOfferId(e.target.value)}
              placeholder="e.g. offer-007 or TNP-OT-2026-0007"
              className={`w-full rounded-xl px-3 py-2 text-xs border ${
                isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
              }`}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[var(--text-secondary)] block mb-1">
              Forensic Evidence / Observation
            </label>
            <textarea
              rows={3}
              value={reportEvidence}
              onChange={(e) => setReportEvidence(e.target.value)}
              placeholder="Describe spoofed HR email domain, altered CTC PDF, or demand for money..."
              className={`w-full rounded-xl p-3 text-xs border ${
                isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
              }`}
            />
          </div>
          <button
            onClick={handleSubmitFraudReport}
            className="w-full py-2.5 rounded-xl text-xs font-semibold bg-red-600 hover:bg-red-500 text-white cursor-pointer"
          >
            Submit Fraud Report
          </button>
        </div>
      </Modal>
    </div>
  );
}
