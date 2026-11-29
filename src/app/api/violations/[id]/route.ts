import { NextRequest, NextResponse } from 'next/server';
import { store, addAuditRecord } from '@/lib/data/store';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const index = store.violations.findIndex((v) => v.id === id);

    if (index === -1) {
      return NextResponse.json({ error: 'Violation not found' }, { status: 404 });
    }

    const violation = store.violations[index];
    if (body.status) {
      violation.status = body.status;
      if (body.status === 'Waiver Approved' || body.status === 'Resolved') {
        violation.resolvedAt = new Date().toISOString();
        violation.resolvedBy = body.resolvedBy || 'TPO Dr. Meena Iyer';
      }
    }

    store.violations[index] = violation;

    addAuditRecord({
      action: `VIOLATION_${String(violation.status).toUpperCase().replace(/\s+/g, '_')}`,
      entityType: 'PolicyViolation',
      entityId: violation.id,
      performedBy: body.resolvedBy || 'TPO Dr. Meena Iyer',
      performedByRole: 'STAFF_TPO',
      details: `Policy violation ${violation.id} (${violation.studentName}) updated to ${violation.status}.`,
    });

    return NextResponse.json({ violation });
  } catch (error) {
    console.error('[API] PUT /api/violations/[id] error:', error);
    return NextResponse.json({ error: 'Failed to update violation' }, { status: 500 });
  }
}
