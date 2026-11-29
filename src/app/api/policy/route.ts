import { NextRequest, NextResponse } from 'next/server';
import { store, addAuditRecord } from '@/lib/data/store';

export async function GET() {
  return NextResponse.json(store.policyConfig);
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    store.policyConfig = {
      regularMinCTC: Number(body.regularMinCTC ?? store.policyConfig.regularMinCTC),
      regularMaxCTC: Number(body.regularMaxCTC ?? store.policyConfig.regularMaxCTC),
      dreamMinCTC: Number(body.dreamMinCTC ?? store.policyConfig.dreamMinCTC),
      dreamMaxCTC: Number(body.dreamMaxCTC ?? store.policyConfig.dreamMaxCTC),
      superDreamMinCTC: Number(body.superDreamMinCTC ?? store.policyConfig.superDreamMinCTC),
      oneStudentOneDream: Boolean(
        body.oneStudentOneDream !== undefined
          ? body.oneStudentOneDream
          : store.policyConfig.oneStudentOneDream
      ),
    };

    addAuditRecord({
      action: 'POLICY_CONFIG_UPDATED',
      entityType: 'PolicyConfig',
      entityId: 'campus-policy',
      performedBy: 'TPO Dr. Meena Iyer',
      performedByRole: 'STAFF_TPO',
      details: `Updated CTC tiers (Dream ≥${store.policyConfig.dreamMinCTC}L, Super Dream ≥${store.policyConfig.superDreamMinCTC}L) & One-Student-One-Dream=${store.policyConfig.oneStudentOneDream}.`,
    });

    return NextResponse.json(store.policyConfig);
  } catch (error) {
    console.error('[API] PUT /api/policy error:', error);
    return NextResponse.json({ error: 'Failed to update policy' }, { status: 500 });
  }
}
