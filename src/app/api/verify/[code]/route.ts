import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/data/store';
import { verifyHashChain } from '@/lib/crypto';
import { generateQRCodeDataURL } from '@/lib/qr';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params;
    const decoded = decodeURIComponent(code).trim();
    const offer = store.offers.find(
      (o) => o.offerCode.toLowerCase() === decoded.toLowerCase() || o.id.toLowerCase() === decoded.toLowerCase()
    );

    if (!offer) {
      return NextResponse.json({ error: 'Certificate not found' }, { status: 404 });
    }

    const company = store.companies.find(
      (c) =>
        c.name.toLowerCase() === offer.companyName.toLowerCase() ||
        c.domain.toLowerCase() === offer.companyDomain.toLowerCase()
    );

    const chainCheck = verifyHashChain(store.auditTrail);
    const qrDataURL = await generateQRCodeDataURL(offer.offerCode);

    // Strictly zero student PII (no studentName, no studentEmail, no enrollmentId)
    return NextResponse.json({
      offerCode: offer.offerCode,
      verificationStatus: offer.verificationStatus,
      lifecycleStatus: offer.lifecycleStatus,
      companyName: offer.companyName,
      companyDomain: offer.companyDomain,
      companyVerified: Boolean(company?.verified),
      role: offer.role,
      offerTier: offer.offerTier,
      issuedAt: offer.issuedAt,
      verifiedAt: offer.verifiedAt,
      verifiedBy: offer.verifiedBy || 'TNP OfferTrust Authority',
      documentHash: offer.documentHash,
      issuerSignature: offer.issuerSignature,
      fraudScore: offer.fraudScore,
      chainIntegrityValid: chainCheck.valid && !store.isTampered,
      qrDataURL,
    });
  } catch (error) {
    console.error('[API] GET /api/verify/[code] error:', error);
    return NextResponse.json({ error: 'Verification failed' }, { status: 500 });
  }
}
