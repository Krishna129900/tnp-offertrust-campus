import { NextRequest, NextResponse } from 'next/server';
import { store, addAuditRecord, determineOfferTier } from '@/lib/data/store';
import { computeSHA256, generateOfferCode } from '@/lib/crypto';
import type { Offer } from '@/lib/types';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const studentId = searchParams.get('studentId');
  const branch = searchParams.get('branch');
  const verificationStatus = searchParams.get('verificationStatus');
  const lifecycleStatus = searchParams.get('lifecycleStatus');
  const companyName = searchParams.get('companyName');

  let results = store.offers;
  if (studentId) results = results.filter((o) => o.studentId === studentId);
  if (branch && branch !== 'ALL') results = results.filter((o) => o.branch === branch);
  if (verificationStatus) results = results.filter((o) => o.verificationStatus === verificationStatus);
  if (lifecycleStatus) results = results.filter((o) => o.lifecycleStatus === lifecycleStatus);
  if (companyName) {
    results = results.filter((o) => o.companyName.toLowerCase().includes(companyName.toLowerCase()));
  }

  return NextResponse.json(results);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const student =
      store.students.find((s) => s.id === body.studentId) ||
      store.students.find((s) => s.email.toLowerCase() === String(body.studentEmail || '').toLowerCase()) ||
      store.students[0];

    const totalCTC = Number(body.totalCTC) || 0;
    const fixedCTC = Number(body.fixedCTC) || Number((totalCTC * 0.78).toFixed(1));
    const variableCTC = Number(body.variableCTC) || Number((totalCTC * 0.15).toFixed(1));
    const joiningBonus = Number(body.joiningBonus) || Number(Math.max(0, totalCTC - fixedCTC - variableCTC).toFixed(1));

    const offerCode = generateOfferCode();
    const issuedAt = body.issuedAt || new Date().toISOString();
    const docHash =
      body.documentHash ||
      computeSHA256(`${student.id}|${body.companyName}|${body.role}|${totalCTC}|${issuedAt}`);

    const duplicate = store.offers.some((o) => o.documentHash === docHash);
    const fraudFlags: string[] = Array.isArray(body.fraudFlags) ? [...body.fraudFlags] : [];
    let fraudScore = typeof body.fraudScore === 'number' ? body.fraudScore : 6;
    if (duplicate && !fraudFlags.some((f) => f.toLowerCase().includes('duplicate'))) {
      fraudFlags.push('Duplicate SHA-256 document hash detected in campus registry');
      fraudScore = Math.max(fraudScore, 75);
    }

    const verificationStatus =
      fraudScore >= 60 ? 'Flagged' : body.verificationStatus || 'Pending';

    const offerTier = determineOfferTier(totalCTC);

    const newOffer: Offer = {
      id: `offer-${String(store.offers.length + 1).padStart(3, '0')}`,
      offerCode,
      studentId: student.id,
      studentName: body.studentName || student.name,
      studentEmail: body.studentEmail || student.email,
      enrollmentId: body.enrollmentId || student.enrollmentId,
      branch: body.branch || student.branch,
      companyName: body.companyName || 'Verified Recruiter',
      companyDomain: body.companyDomain || `${String(body.companyName || 'company').toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
      role: body.role || 'Software Engineer',
      totalCTC,
      fixedCTC,
      variableCTC,
      joiningBonus,
      verificationStatus,
      lifecycleStatus: body.lifecycleStatus || 'Offered',
      offerTier,
      fraudScore,
      fraudFlags,
      documentHash: docHash,
      issuerSignature: `SIG-${String(body.companyName || 'CAMPUS').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10)}-2026-${docHash.slice(0, 6)}`,
      issuedAt,
      uploadedAt: new Date().toISOString(),
      verifiedAt: verificationStatus === 'Verified' ? new Date().toISOString() : undefined,
      verifiedBy: verificationStatus === 'Verified' ? body.verifiedBy || 'AI + TPO Auto-Verifier' : undefined,
      qrCodeData: `/verify/${offerCode}`,
    };

    store.offers.unshift(newOffer);

    // Check multi-offer conflict under policy
    if (store.policyConfig.oneStudentOneDream) {
      const existingOffers = store.offers.filter(
        (o) =>
          o.id !== newOffer.id &&
          o.studentId === newOffer.studentId &&
          o.verificationStatus !== 'Rejected' &&
          (o.offerTier === 'Dream' || o.offerTier === 'Super Dream')
      );
      if (existingOffers.length > 0 && (offerTier === 'Dream' || offerTier === 'Super Dream')) {
        store.violations.unshift({
          id: `viol-${String(store.violations.length + 1).padStart(3, '0')}`,
          studentId: newOffer.studentId,
          studentName: newOffer.studentName,
          branch: newOffer.branch,
          type: 'Multi-Offer Conflict',
          description: `${newOffer.studentName} received ${newOffer.companyName} (${newOffer.totalCTC} LPA, ${offerTier}) while holding existing Dream/Super Dream offer(s).`,
          status: 'Active',
          relatedOfferIds: [existingOffers[0].id, newOffer.id],
          createdAt: new Date().toISOString(),
        });
      }
    }

    if (fraudScore >= 60) {
      store.fraudReports.unshift({
        id: `fraud-${String(store.fraudReports.length + 1).padStart(3, '0')}`,
        reportedBy: 'AI Forensic X-Ray Scanner',
        reportedByRole: 'STAFF_TPO',
        targetOfferId: newOffer.id,
        targetStudentName: newOffer.studentName,
        evidence: fraudFlags.join('; ') || 'High forensic risk detected during upload.',
        aiForensicSummary: `Auto-escalated upload (${fraudScore}/100) for ${newOffer.companyName} (${newOffer.totalCTC} LPA).`,
        status: 'Reported',
        createdAt: new Date().toISOString(),
      });
    }

    addAuditRecord({
      action: fraudScore >= 60 ? 'OFFER_FLAGGED_ON_UPLOAD' : 'OFFER_UPLOADED',
      entityType: 'Offer',
      entityId: newOffer.id,
      performedBy: newOffer.studentName,
      performedByRole: 'STUDENT',
      details: `Offer ${newOffer.offerCode} uploaded (${newOffer.companyName}, ₹${newOffer.totalCTC} LPA, Status: ${newOffer.verificationStatus}).`,
    });

    return NextResponse.json({ offer: newOffer }, { status: 201 });
  } catch (error) {
    console.error('[API] POST /api/offers error:', error);
    return NextResponse.json({ error: 'Failed to create offer' }, { status: 500 });
  }
}
