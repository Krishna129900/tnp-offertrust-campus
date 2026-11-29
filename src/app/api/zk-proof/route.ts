// ============================================================
// POST /api/zk-proof   — Generate ZK proof
// POST /api/zk-proof   — Verify ZK proof (body.action = 'verify')
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/data/store';
import { generateZKProof, verifyZKProof } from '@/lib/crypto';

export async function POST(request: NextRequest) {
  const body = await request.json();

  if (body.action === 'verify') {
    const result = verifyZKProof(body.token);
    return NextResponse.json(result);
  }

  // Generate proof
  const { offerId, threshold } = body;
  const offer = store.offers.find((o) => o.id === offerId);
  if (!offer) {
    return NextResponse.json({ error: 'Offer not found' }, { status: 404 });
  }

  const result = generateZKProof(offer, threshold);
  return NextResponse.json(result);
}
