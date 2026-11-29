import { NextRequest, NextResponse } from 'next/server';
import { store, addAuditRecord } from '@/lib/data/store';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const idx = store.consentRequests.findIndex((c) => c.id === id);

    if (idx === -1) {
      return NextResponse.json({ error: 'Consent request not found' }, { status: 404 });
    }

    const reqItem = store.consentRequests[idx];
    if (body.status) reqItem.status = body.status;
    if (Array.isArray(body.fieldsApproved)) reqItem.fieldsApproved = body.fieldsApproved;

    if (body.expiryHours) {
      reqItem.expiresAt = new Date(Date.now() + Number(body.expiryHours) * 3600 * 1000).toISOString();
    } else if (body.expiresAt) {
      reqItem.expiresAt = body.expiresAt;
    }

    if (body.status === 'Approved') {
      reqItem.approvedAt = new Date().toISOString();
    }
    if (body.status === 'Revoked') {
      reqItem.fieldsApproved = [];
    }

    addAuditRecord({
      action: `CONSENT_${String(reqItem.status).toUpperCase()}`,
      entityType: 'ConsentRequest',
      entityId: reqItem.id,
      performedBy: reqItem.studentName,
      performedByRole: 'STUDENT',
      details: `${reqItem.studentName} ${reqItem.status.toLowerCase()} consent for ${reqItem.requesterCompany}. Shared fields: ${reqItem.fieldsApproved.join(', ') || 'None'}.`,
    });

    return NextResponse.json(reqItem);
  } catch (error) {
    console.error('[API] PUT /api/consent/[id] error:', error);
    return NextResponse.json({ error: 'Failed to update consent request' }, { status: 500 });
  }
}
