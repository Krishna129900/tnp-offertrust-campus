import { NextRequest, NextResponse } from 'next/server';
import { store, addAuditRecord } from '@/lib/data/store';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const idx = store.appeals.findIndex((a) => a.id === id);

    if (idx === -1) {
      return NextResponse.json({ error: 'Appeal not found' }, { status: 404 });
    }

    if (!['Upheld', 'Reinstated'].includes(body.status)) {
      return NextResponse.json({ error: 'Status must be Upheld or Reinstated' }, { status: 400 });
    }

    if (!String(body.decisionReason || '').trim()) {
      return NextResponse.json({ error: 'Decision reason is required' }, { status: 400 });
    }

    const appeal = store.appeals[idx];
    appeal.status = body.status;
    appeal.decisionReason = body.decisionReason;
    appeal.resolvedAt = new Date().toISOString();

    if (body.status === 'Reinstated') {
      const student = store.students.find((s) => s.id === appeal.entityId || s.name === appeal.entityName);
      if (student) student.nocEligible = true;
    }

    addAuditRecord({
      action: `APPEAL_${body.status.toUpperCase()}`,
      entityType: 'BlacklistAppeal',
      entityId: appeal.id,
      performedBy: body.performedBy || 'Campus Integrity Admin',
      performedByRole: 'ADMIN',
      details: `Appeal ${appeal.id} (${appeal.entityName}) ${body.status}. Decision: ${body.decisionReason}`,
    });

    return NextResponse.json({ appeal });
  } catch (error) {
    console.error('[API] PUT /api/appeals/[id] error:', error);
    return NextResponse.json({ error: 'Failed to resolve appeal' }, { status: 500 });
  }
}
