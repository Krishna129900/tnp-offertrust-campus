import { NextResponse } from 'next/server';
import { store } from '@/lib/data/store';
import { verifyHashChain } from '@/lib/crypto';

export async function GET() {
  const offers = store.offers;
  const students = store.students;
  const verifiedOffers = offers.filter((o) => o.verificationStatus === 'Verified');
  const pendingOffers = offers.filter((o) => o.verificationStatus === 'Pending');
  const flaggedOffers = offers.filter((o) => o.verificationStatus === 'Flagged' || o.fraudScore >= 60);
  const rejectedOffers = offers.filter((o) => o.verificationStatus === 'Rejected');

  const verifiedCTCs = verifiedOffers.map((o) => o.totalCTC).sort((a, b) => a - b);
  const highestCTC = verifiedCTCs.length ? verifiedCTCs[verifiedCTCs.length - 1] : 0;
  const avgCTC = verifiedCTCs.length
    ? Number((verifiedCTCs.reduce((sum, x) => sum + x, 0) / verifiedCTCs.length).toFixed(2))
    : 0;
  const medianCTC = verifiedCTCs.length
    ? verifiedCTCs.length % 2 === 0
      ? Number(((verifiedCTCs[verifiedCTCs.length / 2 - 1] + verifiedCTCs[verifiedCTCs.length / 2]) / 2).toFixed(2))
      : verifiedCTCs[Math.floor(verifiedCTCs.length / 2)]
    : 0;

  const branches = ['CSE', 'CSE-DS', 'IT', 'ECE'] as const;
  const branchStats = branches.map((branch) => {
    const branchStudents = students.filter((s) => s.branch === branch);
    const branchOffers = offers.filter((o) => o.branch === branch);
    const placedIds = new Set(
      branchOffers
        .filter((o) => o.verificationStatus === 'Verified')
        .map((o) => o.studentId)
    );
    const totalStudents = branchStudents.length;
    const placedStudents = placedIds.size;
    const placementPct = totalStudents > 0 ? Math.round((placedStudents / totalStudents) * 100) : 0;
    return {
      branch,
      totalStudents,
      placedStudents,
      placementPct,
      verifiedOffers: branchOffers.filter((o) => o.verificationStatus === 'Verified').length,
      pendingOffers: branchOffers.filter((o) => o.verificationStatus === 'Pending').length,
    };
  });

  // Top recruiters
  const recruiterMap = new Map<string, { company: string; count: number; minCTC: number; maxCTC: number; roles: Set<string> }>();
  verifiedOffers.forEach((o) => {
    const cur = recruiterMap.get(o.companyName) || {
      company: o.companyName,
      count: 0,
      minCTC: o.totalCTC,
      maxCTC: o.totalCTC,
      roles: new Set<string>(),
    };
    cur.count += 1;
    cur.minCTC = Math.min(cur.minCTC, o.totalCTC);
    cur.maxCTC = Math.max(cur.maxCTC, o.totalCTC);
    cur.roles.add(o.role);
    recruiterMap.set(o.companyName, cur);
  });

  const topRecruiters = Array.from(recruiterMap.values()).map((r) => ({
    company: r.company,
    offers: r.count,
    ctcRange: r.minCTC === r.maxCTC ? `₹${r.minCTC} LPA` : `₹${r.minCTC}–${r.maxCTC} LPA`,
    roles: Array.from(r.roles).join(', '),
  }));

  const statusDistribution = [
    { name: 'Verified', value: verifiedOffers.length, color: '#10B981' },
    { name: 'Pending', value: pendingOffers.length, color: '#F59E0B' },
    { name: 'Flagged', value: flaggedOffers.length, color: '#EF4444' },
    { name: 'Rejected', value: rejectedOffers.length, color: '#64748B' },
  ].filter((d) => d.value > 0);

  const chainCheck = verifyHashChain(store.auditTrail);
  const trustScore = Math.max(
    80,
    Math.min(100, Number((99.4 - flaggedOffers.length * 1.2 - (store.isTampered ? 18 : 0)).toFixed(1)))
  );

  return NextResponse.json({
    summary: {
      totalStudents: students.length,
      totalOffers: offers.length,
      verifiedCount: verifiedOffers.length,
      pendingCount: pendingOffers.length,
      flaggedCount: flaggedOffers.length,
      rejectedCount: rejectedOffers.length,
      activeViolations: store.violations.filter((v) => v.status === 'Active').length,
      openTickets: store.tickets.filter((t) => t.status !== 'Resolved').length,
      activeAppeals: store.appeals.filter((a) => a.status === 'Under Review').length,
      verifiedCompanies: store.companies.filter((c) => c.verified).length,
      medianCTC,
      avgCTC,
      highestCTC,
      trustScore,
      chainValid: chainCheck.valid && !store.isTampered,
    },
    branchStats,
    topRecruiters,
    statusDistribution,
    students,
  });
}
