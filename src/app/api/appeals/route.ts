import { NextRequest, NextResponse } from 'next/server';
import { store, addAuditRecord } from '@/lib/data/store';
import type { BlacklistAppeal } from '@/lib/types';

export async function GET() {
  return NextResponse.json({ appeals: store.appeals, total: store.appeals.length });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { entityId, entityName, entityType, reason, counterEvidence } = body;

    if (!entityName || !reason || !counterEvidence) {
      return NextResponse.json(
        { error: 'Entity name, appeal explanation, and counter-evidence are required.' },
        { status: 400 }
      );
    }

    const newAppeal: BlacklistAppeal = {
      id: `appeal-${String(store.appeals.length + 1).padStart(3, '0')}`,
      entityId: entityId || `ent-${Date.now()}`,
      entityName,
      entityType: entityType || 'Student',
      reason,
      counterEvidence,
      status: 'Under Review',
      createdAt: new Date().toISOString(),
    };

    store.appeals.unshift(newAppeal);

    addAuditRecord({
      action: 'BLACKLIST_APPEAL_SUBMITTED',
      entityType: 'BlacklistAppeal',
      entityId: newAppeal.id,
      performedBy: entityName,
      performedByRole: 'STUDENT',
      details: `${entityType || 'Student'} appeal filed by ${entityName}: ${reason.slice(0, 120)}`,
    });

    return NextResponse.json({ appeal: newAppeal }, { status: 201 });
  } catch (error) {
    console.error('[API] POST /api/appeals error:', error);
    return NextResponse.json({ error: 'Failed to submit appeal' }, { status: 500 });
  }
}
