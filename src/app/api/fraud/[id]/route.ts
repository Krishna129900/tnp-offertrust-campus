import { NextRequest, NextResponse } from 'next/server';
import { store, addAuditRecord } from '@/lib/data/store';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const index = store.fraudReports.findIndex((f) => f.id === id);

    if (index === -1) {
      return NextResponse.json({ error: 'Fraud report not found' }, { status: 404 });
    }

    const report = store.fraudReports[index];
    const validStatuses = ['Under Investigation', 'Blacklisted', 'Dismissed'];

    if (!body.status || !validStatuses.includes(body.status)) {
      return NextResponse.json(
        { error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` },
        { status: 400 }
      );
    }

    if (['Blacklisted', 'Dismissed'].includes(body.status) && !String(body.resolution || '').trim()) {
      return NextResponse.json(
        { error: 'Mandatory documented reason is required for Blacklisted or Dismissed decisions.' },
        { status: 400 }
      );
    }

    report.status = body.status;
    if (body.resolution) report.resolution = body.resolution;
    if (['Blacklisted', 'Dismissed'].includes(body.status)) {
      report.resolvedAt = new Date().toISOString();
    }

    // Sync target offer status
    const targetOffer = store.offers.find((o) => o.id === report.targetOfferId);
    if (targetOffer) {
      if (body.status === 'Blacklisted') {
        targetOffer.verificationStatus = 'Rejected';
        targetOffer.lifecycleStatus = 'Withdrawn';
      } else if (body.status === 'Dismissed') {
        targetOffer.verificationStatus = 'Verified';
        targetOffer.fraudScore = Math.min(targetOffer.fraudScore, 15);
      } else if (body.status === 'Under Investigation') {
        targetOffer.verificationStatus = 'Flagged';
      }
    }

    store.fraudReports[index] = report;

    addAuditRecord({
      action: `FRAUD_${String(body.status).toUpperCase().replace(/\s+/g, '_')}`,
      entityType: 'FraudReport',
      entityId: id,
      performedBy: body.performedBy || 'Campus Integrity Admin',
      performedByRole: 'ADMIN',
      details: `Tribunal transitioned ${id} (${report.targetStudentName}) -> ${body.status}. Reason: ${body.resolution || 'Investigation initiated'}`,
    });

    return NextResponse.json({ fraudReport: report });
  } catch (error) {
    console.error('[API] PUT /api/fraud/[id] error:', error);
    return NextResponse.json({ error: 'Failed to update fraud report' }, { status: 500 });
  }
}
