import { NextRequest, NextResponse } from 'next/server';
import { store, addAuditRecord, determineOfferTier } from '@/lib/data/store';
import { computeSHA256, generateOfferCode } from '@/lib/crypto';
import { generateQRCodeDataURL } from '@/lib/qr';
import type { Offer } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      companyName,
      companyDomain,
      role,
      candidateEmail,
      enrollmentId,
      totalCTC,
      fixedCTC,
      variableCTC,
      joiningBonus,
    } = body;

    if (!companyName || !role || (!candidateEmail && !enrollmentId) || !totalCTC) {
      return NextResponse.json(
        { error: 'Company, role, candidate email/enrollment ID, and Total CTC are required.' },
        { status: 400 }
      );
    }

    const student =
      store.students.find(
        (s) =>
          (candidateEmail && s.email.toLowerCase() === String(candidateEmail).toLowerCase()) ||
          (enrollmentId && s.enrollmentId.toLowerCase() === String(enrollmentId).toLowerCase())
      ) || store.students[0];

    const ctc = Number(totalCTC);
    const fixed = Number(fixedCTC) || Number((ctc * 0.78).toFixed(1));
    const variable = Number(variableCTC) || Number((ctc * 0.14).toFixed(1));
    const bonus = Number(joiningBonus) || Number(Math.max(0, ctc - fixed - variable).toFixed(1));

    const offerCode = generateOfferCode();
    const issuedAt = new Date().toISOString();
    const domain =
      companyDomain || `${String(companyName).toLowerCase().replace(/[^a-z0-9]/g, '')}.com`;

    const documentHash = computeSHA256(`${student.id}|${companyName}|${role}|${ctc}|${issuedAt}`);
    const issuerSignature = `SIG-${String(companyName).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10)}-2026-${documentHash.slice(0, 8)}`;

    const newOffer: Offer = {
      id: `offer-${String(store.offers.length + 1).padStart(3, '0')}`,
      offerCode,
      studentId: student.id,
      studentName: student.name,
      studentEmail: candidateEmail || student.email,
      enrollmentId: enrollmentId || student.enrollmentId,
      branch: student.branch,
      companyName,
      companyDomain: domain,
      role,
      totalCTC: ctc,
      fixedCTC: fixed,
      variableCTC: variable,
      joiningBonus: bonus,
      verificationStatus: 'Verified',
      lifecycleStatus: 'Offered',
      offerTier: determineOfferTier(ctc),
      fraudScore: 2,
      fraudFlags: [],
      documentHash,
      issuerSignature,
      issuedAt,
      uploadedAt: issuedAt,
      verifiedAt: issuedAt,
      verifiedBy: `${companyName} Official HR Signer`,
      qrCodeData: `/verify/${offerCode}`,
    };

    store.offers.unshift(newOffer);

    // Ensure company exists in verified registry
    if (!store.companies.some((c) => c.name.toLowerCase() === companyName.toLowerCase())) {
      store.companies.push({
        id: `comp-${String(store.companies.length + 1).padStart(3, '0')}`,
        name: companyName,
        domain,
        verified: true,
        verifiedAt: issuedAt,
      });
    }

    addAuditRecord({
      action: 'HR_SIGNED_OFFER_ISSUED',
      entityType: 'Offer',
      entityId: newOffer.id,
      performedBy: `${companyName} HR`,
      performedByRole: 'HR_COMPANY',
      details: `Digitally signed verified offer ${newOffer.offerCode} issued to ${newOffer.studentName} (${newOffer.enrollmentId}) for ₹${ctc} LPA.`,
    });

    const qrDataURL = await generateQRCodeDataURL(newOffer.offerCode);

    return NextResponse.json({ offer: newOffer, qrDataURL }, { status: 201 });
  } catch (error) {
    console.error('[API] POST /api/companies/issue-offer error:', error);
    return NextResponse.json({ error: 'Failed to issue signed offer' }, { status: 500 });
  }
}
