import { NextRequest, NextResponse } from 'next/server';
import { store, addAuditRecord } from '@/lib/data/store';
import type { PolicyViolation } from '@/lib/types';

export async function GET() {
  return NextResponse.json({ violations: store.violations, total: store.violations.length });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { studentId, studentName, branch, type, description, relatedOfferIds, reportedBy, reportedByRole } = body;

    if (!studentId || !type || !description) {
      return NextResponse.json(
        { error: 'Missing required fields: studentId, type, description' },
        { status: 400 }
      );
    }

    const newViolation: PolicyViolation = {
      id: `viol-${String(store.violations.length + 1).padStart(3, '0')}`,
      studentId,
      studentName: studentName || 'Student',
      branch: branch || 'CSE',
      type,
      description,
      status: 'Active',
      relatedOfferIds: relatedOfferIds || [],
      createdAt: new Date().toISOString(),
    };

    store.violations.unshift(newViolation);

    addAuditRecord({
      action: 'DISCREPANCY_FLAGGED',
      entityType: 'PolicyViolation',
      entityId: newViolation.id,
      performedBy: reportedBy || 'Faculty Placement Coordinator',
      performedByRole: reportedByRole || 'TEACHER',
      details: `${type} flagged for ${newViolation.studentName} (${newViolation.branch}): ${description}`,
    });

    return NextResponse.json({ violation: newViolation }, { status: 201 });
  } catch (error) {
    console.error('[API] POST /api/violations error:', error);
    return NextResponse.json({ error: 'Failed to create violation' }, { status: 500 });
  }
}
