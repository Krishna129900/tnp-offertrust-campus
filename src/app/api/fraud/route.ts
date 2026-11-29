import { NextRequest, NextResponse } from 'next/server';
import { store, addAuditRecord } from '@/lib/data/store';
import type { FraudReport } from '@/lib/types';

export async function GET() {
  return NextResponse.json({ fraudReports: store.fraudReports, total: store.fraudReports.length });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { reportedBy, reportedByRole, targetOfferId, targetStudentName, evidence, aiForensicSummary } = body;

    if (!reportedBy || !targetOfferId || !evidence) {
      return NextResponse.json(
        { error: 'Missing required fields: reportedBy, targetOfferId, evidence' },
        { status: 400 }
      );
    }

    const matchedOffer = store.offers.find(
      (o) => o.id === targetOfferId || o.offerCode === targetOfferId
    );
    if (matchedOffer && matchedOffer.verificationStatus !== 'Flagged') {
      matchedOffer.verificationStatus = 'Flagged';
    }

    const newReport: FraudReport = {
      id: `fraud-${String(store.fraudReports.length + 1).padStart(3, '0')}`,
      reportedBy,
      reportedByRole: reportedByRole || 'STUDENT',
      targetOfferId: matchedOffer?.id || targetOfferId,
      targetStudentName: targetStudentName || matchedOffer?.studentName || 'Unknown Student',
      evidence,
      aiForensicSummary:
        aiForensicSummary ||
        `Submitted for Admin Tribunal forensic review. Target: ${matchedOffer?.offerCode || targetOfferId}.`,
      status: 'Reported',
      createdAt: new Date().toISOString(),
    };

    store.fraudReports.unshift(newReport);

    addAuditRecord({
      action: 'FRAUD_REPORT_FILED',
      entityType: 'FraudReport',
      entityId: newReport.id,
      performedBy: reportedBy,
      performedByRole: reportedByRole || 'STUDENT',
      details: `Fraud report filed against ${newReport.targetStudentName} (${newReport.targetOfferId}).`,
    });

    return NextResponse.json({ fraudReport: newReport }, { status: 201 });
  } catch (error) {
    console.error('[API] POST /api/fraud error:', error);
    return NextResponse.json({ error: 'Failed to create fraud report' }, { status: 500 });
  }
}
