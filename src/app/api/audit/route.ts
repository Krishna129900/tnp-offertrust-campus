import { NextRequest, NextResponse } from 'next/server';
import { store, simulateTamperAttack, restoreVerifiedChain } from '@/lib/data/store';
import { verifyHashChain } from '@/lib/crypto';

export async function GET() {
  const verification = verifyHashChain(store.auditTrail);
  return NextResponse.json({
    auditTrail: store.auditTrail,
    verification,
    isTampered: store.isTampered,
    tamperMessage: store.tamperMessage,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (body.action === 'tamper') {
      const result = simulateTamperAttack(body.offerId || 'offer-001', Number(body.newCTC) || 99);
      const verification = verifyHashChain(store.auditTrail);
      return NextResponse.json({
        auditTrail: store.auditTrail,
        verification,
        isTampered: store.isTampered,
        tamperMessage: store.tamperMessage,
        ...result,
      });
    }

    if (body.action === 'restore') {
      restoreVerifiedChain();
      const verification = verifyHashChain(store.auditTrail);
      return NextResponse.json({
        auditTrail: store.auditTrail,
        verification,
        isTampered: store.isTampered,
        tamperMessage: null,
      });
    }

    return NextResponse.json({ error: 'Invalid audit action' }, { status: 400 });
  } catch (error) {
    console.error('[API] POST /api/audit error:', error);
    return NextResponse.json({ error: 'Audit operation failed' }, { status: 500 });
  }
}
