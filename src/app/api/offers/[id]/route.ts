import { NextRequest, NextResponse } from 'next/server';
import { store, addAuditRecord } from '@/lib/data/store';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const offer = store.offers.find((o) => o.id === id);
    if (!offer) {
      return NextResponse.json({ error: 'Offer not found' }, { status: 404 });
    }
    return NextResponse.json({ offer });
  } catch (error) {
    console.error('[API] GET /api/offers/[id] error:', error);
    return NextResponse.json({ error: 'Failed to fetch offer' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const offerIndex = store.offers.findIndex((o) => o.id === id);

    if (offerIndex === -1) {
      return NextResponse.json({ error: 'Offer not found' }, { status: 404 });
    }

    const offer = store.offers[offerIndex];
    let policyWarning: string | undefined;

    if (body.verificationStatus) {
      offer.verificationStatus = body.verificationStatus;
      if (body.verificationStatus === 'Verified') {
        offer.verifiedAt = new Date().toISOString();
        offer.verifiedBy = body.verifiedBy || 'TPO Dr. Meena Iyer';
      }
    }

    if (body.lifecycleStatus) {
      const prevLifecycle = offer.lifecycleStatus;
      offer.lifecycleStatus = body.lifecycleStatus;

      // Real-time campus policy check
      if (body.lifecycleStatus === 'Accepted' && store.policyConfig.oneStudentOneDream) {
        const otherAcceptedDream = store.offers.find(
          (o) =>
            o.id !== offer.id &&
            o.studentId === offer.studentId &&
            (o.lifecycleStatus === 'Accepted' || o.lifecycleStatus === 'Joined') &&
            (o.offerTier === 'Dream' || o.offerTier === 'Super Dream')
        );
        if (otherAcceptedDream) {
          policyWarning = `One-Student-One-Dream Policy Alert: You already accepted ${otherAcceptedDream.companyName} (${otherAcceptedDream.totalCTC} LPA). A conflict alert was sent to TPO Staff for waiver review.`;
          const exists = store.violations.some(
            (v) =>
              v.studentId === offer.studentId &&
              v.status === 'Active' &&
              v.relatedOfferIds.includes(offer.id)
          );
          if (!exists) {
            store.violations.unshift({
              id: `viol-${String(store.violations.length + 1).padStart(3, '0')}`,
              studentId: offer.studentId,
              studentName: offer.studentName,
              branch: offer.branch,
              type: 'Multi-Offer Conflict',
              description: `${offer.studentName} accepted ${offer.companyName} (${offer.totalCTC} LPA) while already holding Accepted offer from ${otherAcceptedDream.companyName} (${otherAcceptedDream.totalCTC} LPA).`,
              status: 'Active',
              relatedOfferIds: [otherAcceptedDream.id, offer.id],
              createdAt: new Date().toISOString(),
            });
          }
        }
      }

      if (body.lifecycleStatus === 'Declined' && prevLifecycle === 'Accepted') {
        policyWarning =
          'Unauthorized Decline logged: Declining an already Accepted campus offer requires TPO Staff review.';
        store.violations.unshift({
          id: `viol-${String(store.violations.length + 1).padStart(3, '0')}`,
          studentId: offer.studentId,
          studentName: offer.studentName,
          branch: offer.branch,
          type: 'Unauthorized Decline',
          description: `${offer.studentName} declined previously Accepted offer ${offer.offerCode} (${offer.companyName}).`,
          status: 'Active',
          relatedOfferIds: [offer.id],
          createdAt: new Date().toISOString(),
        });
      }
    }

    if (body.fraudScore !== undefined) offer.fraudScore = body.fraudScore;
    if (body.fraudFlags) offer.fraudFlags = body.fraudFlags;

    store.offers[offerIndex] = offer;

    const action = body.verificationStatus
      ? `OFFER_${body.verificationStatus.toUpperCase()}`
      : body.lifecycleStatus
        ? `OFFER_STATUS_${body.lifecycleStatus.toUpperCase()}`
        : 'OFFER_UPDATED';

    addAuditRecord({
      action,
      entityType: 'Offer',
      entityId: offer.id,
      performedBy: body.performedBy || offer.studentName,
      performedByRole: body.performedByRole || 'STAFF_TPO',
      details:
        body.details ||
        `Offer ${offer.offerCode} (${offer.companyName}) updated -> Verification: ${offer.verificationStatus}, Lifecycle: ${offer.lifecycleStatus}.`,
    });

    return NextResponse.json({ offer, policyWarning });
  } catch (error) {
    console.error('[API] PUT /api/offers/[id] error:', error);
    return NextResponse.json({ error: 'Failed to update offer' }, { status: 500 });
  }
}
