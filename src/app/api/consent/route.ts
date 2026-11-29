import { NextRequest, NextResponse } from 'next/server';
import { store, addAuditRecord } from '@/lib/data/store';
import type { ConsentRequest } from '@/lib/types';

export async function GET(request: NextRequest) {
  const studentId = request.nextUrl.searchParams.get('studentId');
  const requesterId = request.nextUrl.searchParams.get('requesterId');

  // Auto-mark expired consents
  const now = Date.now();
  store.consentRequests.forEach((c) => {
    if (c.status === 'Approved' && new Date(c.expiresAt).getTime() < now) {
      c.status = 'Expired';
    }
  });

  let results = store.consentRequests;
  if (studentId) results = results.filter((c) => c.studentId === studentId);
  if (requesterId) results = results.filter((c) => c.requesterId === requesterId);

  return NextResponse.json(results);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const student =
      store.students.find((s) => s.id === body.studentId) ||
      store.students.find(
        (s) =>
          s.email.toLowerCase() === String(body.studentEmail || '').toLowerCase() ||
          s.enrollmentId.toLowerCase() === String(body.enrollmentId || '').toLowerCase()
      );

    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    const existingPending = store.consentRequests.find(
      (c) =>
        c.studentId === student.id &&
        c.requesterCompany.toLowerCase() === String(body.requesterCompany || '').toLowerCase() &&
        c.status === 'Pending'
    );
    if (existingPending) {
      return NextResponse.json({ consentRequest: existingPending, alreadyExists: true });
    }

    const newConsent: ConsentRequest = {
      id: `consent-${String(store.consentRequests.length + 1).padStart(3, '0')}`,
      studentId: student.id,
      studentName: student.name,
      studentEmail: student.email,
      enrollmentId: student.enrollmentId,
      requesterId: body.requesterId || 'hr-001',
      requesterName: body.requesterName || 'HR Talent Team',
      requesterCompany: body.requesterCompany || 'Deloitte',
      requesterEmail: body.requesterEmail || 'talent@deloitte.com',
      status: 'Pending',
      fieldsRequested: body.fieldsRequested || ['Active Offer Status', 'Verified CTC', 'Company Name'],
      fieldsApproved: [],
      expiresAt: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
      createdAt: new Date().toISOString(),
    };

    store.consentRequests.unshift(newConsent);

    addAuditRecord({
      action: 'CONSENT_REQUESTED',
      entityType: 'ConsentRequest',
      entityId: newConsent.id,
      performedBy: newConsent.requesterName,
      performedByRole: 'HR_COMPANY',
      details: `${newConsent.requesterCompany} requested granular offer disclosure from ${student.name} (${student.enrollmentId}).`,
    });

    return NextResponse.json({ consentRequest: newConsent }, { status: 201 });
  } catch (error) {
    console.error('[API] POST /api/consent error:', error);
    return NextResponse.json({ error: 'Failed to create consent request' }, { status: 500 });
  }
}
