import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/data/store';

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get('query') || '').trim().toLowerCase();
  const company = (request.nextUrl.searchParams.get('company') || '').trim().toLowerCase();

  if (!q) {
    return NextResponse.json({ error: 'Query parameter is required' }, { status: 400 });
  }

  const student = store.students.find(
    (s) =>
      s.email.toLowerCase().includes(q) ||
      s.enrollmentId.toLowerCase().includes(q) ||
      s.name.toLowerCase().includes(q)
  );

  if (!student) {
    return NextResponse.json({ found: false, message: 'No candidate matched your search.' });
  }

  const studentOffers = store.offers.filter(
    (o) => o.studentId === student.id && o.verificationStatus !== 'Rejected'
  );

  // Check active consent matching company (or latest approved consent for this student)
  const matchingConsents = store.consentRequests.filter(
    (c) =>
      c.studentId === student.id &&
      (!company || c.requesterCompany.toLowerCase().includes(company))
  );

  const now = Date.now();
  const approvedConsent = matchingConsents.find(
    (c) => c.status === 'Approved' && new Date(c.expiresAt).getTime() > now
  );
  const pendingConsent = matchingConsents.find((c) => c.status === 'Pending');

  if (!approvedConsent) {
    return NextResponse.json({
      found: true,
      consentGranted: false,
      hasActiveOffers: studentOffers.length > 0,
      activeOfferCount: studentOffers.length,
      pendingConsentId: pendingConsent?.id || null,
      student: {
        id: student.id,
        name: student.name,
        email: student.email,
        enrollmentId: student.enrollmentId,
        branch: student.branch,
      },
      maskedReason:
        studentOffers.length > 0
          ? 'Candidate holds active campus offer(s). CTC & Company details are cryptographically masked until candidate grants field-level consent.'
          : 'Candidate has no active offers recorded.',
    });
  }

  // Strictly project ONLY fields approved by the student
  const allowed = approvedConsent.fieldsApproved;
  const disclosedOffers = studentOffers.map((o) => ({
    offerCode: o.offerCode,
    activeOfferStatus: allowed.includes('Active Offer Status')
      ? `${o.verificationStatus} (${o.lifecycleStatus})`
      : 'Restricted by Candidate',
    verifiedCTC: allowed.includes('Verified CTC')
      ? `₹${o.totalCTC} LPA (Fixed: ₹${o.fixedCTC}L | Var: ₹${o.variableCTC}L)`
      : 'Restricted by Candidate',
    companyName: allowed.includes('Company Name')
      ? o.companyName
      : 'Restricted by Candidate',
    offerTier: o.offerTier,
  }));

  return NextResponse.json({
    found: true,
    consentGranted: true,
    hasActiveOffers: studentOffers.length > 0,
    activeOfferCount: studentOffers.length,
    consent: {
      id: approvedConsent.id,
      fieldsApproved: approvedConsent.fieldsApproved,
      expiresAt: approvedConsent.expiresAt,
      approvedAt: approvedConsent.approvedAt,
      requesterCompany: approvedConsent.requesterCompany,
    },
    student: {
      id: student.id,
      name: student.name,
      email: student.email,
      enrollmentId: student.enrollmentId,
      branch: student.branch,
    },
    disclosedOffers,
  });
}
