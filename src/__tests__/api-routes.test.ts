import { describe, it, expect, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { GET as getStats } from '@/app/api/stats/route';
import { GET as verifyOffer } from '@/app/api/verify/[code]/route';
import { POST as analyzeOffer } from '@/app/api/offers/analyze/route';
import { POST as zkProofRoute } from '@/app/api/zk-proof/route';
import { POST as verifyCompany } from '@/app/api/companies/route';
import { GET as lookupCandidate } from '@/app/api/lookup/route';
import { PUT as updateConsent } from '@/app/api/consent/[id]/route';
import { GET as getAudit, POST as postAudit } from '@/app/api/audit/route';
import { POST as helpdeskChat } from '@/app/api/helpdesk/chat/route';
import { restoreVerifiedChain, store } from '@/lib/data/store';

function jsonReq(url: string, method = 'GET', body?: unknown): NextRequest {
  return new NextRequest(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
}

describe('Next.js App Router API Route Handlers', () => {
  beforeEach(() => {
    restoreVerifiedChain();
    const c1 = store.consentRequests.find((c) => c.id === 'consent-001');
    if (c1) {
      c1.status = 'Pending';
      c1.fieldsApproved = [];
    }
  });

  it('GET /api/stats returns seeded branch & summary counts', async () => {
    const res = await getStats();
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.summary.verifiedCount).toBeGreaterThanOrEqual(4);
    expect(data.summary.chainValid).toBe(true);
    expect(data.branchStats.map((b: { branch: string }) => b.branch)).toEqual([
      'CSE',
      'CSE-DS',
      'IT',
      'ECE',
    ]);
  });

  it('GET /api/verify/[code] enforces zero student PII', async () => {
    const res = await verifyOffer(new NextRequest('http://localhost/api/verify/TNP-OT-2026-0001'), {
      params: Promise.resolve({ code: 'TNP-OT-2026-0001' }),
    });
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.verificationStatus).toBe('Verified');
    expect(data.companyName).toBe('TCS Digital');
    expect(data.studentName).toBeUndefined();
    expect(data.studentEmail).toBeUndefined();
    expect(data.qrDataURL).toContain('data:image/png;base64,');
  });

  it('POST /api/offers/analyze detects tampered 88/100 offer', async () => {
    const res = await analyzeOffer(
      jsonReq('http://localhost/api/offers/analyze', 'POST', { mode: 'tampered' })
    );
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.fraudScore).toBe(88);
    expect(data.duplicateHashFound).toBe(true);
    expect(data.stages).toHaveLength(5);
  });

  it('POST /api/zk-proof generates and verifies threshold proof', async () => {
    const genRes = await zkProofRoute(
      jsonReq('http://localhost/api/zk-proof', 'POST', { offerId: 'offer-002', threshold: 10 })
    );
    const genData = await genRes.json();
    expect(genData.verified).toBe(true);

    const verRes = await zkProofRoute(
      jsonReq('http://localhost/api/zk-proof', 'POST', { action: 'verify', token: genData.token })
    );
    const verData = await verRes.json();
    expect(verData.valid).toBe(true);
  });

  it('POST /api/companies blocks gmail.com and verifies corporate domains', async () => {
    const blocked = await verifyCompany(
      jsonReq('http://localhost/api/companies', 'POST', { domain: 'hr@gmail.com' })
    );
    expect((await blocked.json()).verified).toBe(false);

    const ok = await verifyCompany(
      jsonReq('http://localhost/api/companies', 'POST', { domain: 'hr@razorpay.com' })
    );
    expect((await ok.json()).verified).toBe(true);
  });

  it('GET /api/lookup respects granular student consent toggles', async () => {
    const before = await lookupCandidate(
      new NextRequest('http://localhost/api/lookup?query=2023BCSE001&company=Deloitte')
    );
    const beforeData = await before.json();
    expect(beforeData.consentGranted).toBe(false);

    await updateConsent(
      jsonReq('http://localhost/api/consent/consent-001', 'PUT', {
        status: 'Approved',
        fieldsApproved: ['Active Offer Status', 'Verified CTC'],
        expiryHours: 24,
      }),
      { params: Promise.resolve({ id: 'consent-001' }) }
    );

    const after = await lookupCandidate(
      new NextRequest('http://localhost/api/lookup?query=2023BCSE001&company=Deloitte')
    );
    const afterData = await after.json();
    expect(afterData.consentGranted).toBe(true);
    expect(afterData.disclosedOffers[0].companyName).toBe('Restricted by Candidate');
  });

  it('POST /api/audit simulates tamper attack and restores verified chain', async () => {
    const tamp = await postAudit(
      jsonReq('http://localhost/api/audit', 'POST', {
        action: 'tamper',
        offerId: 'offer-001',
        newCTC: 99,
      })
    );
    expect((await tamp.json()).verification.valid).toBe(false);

    await postAudit(jsonReq('http://localhost/api/audit', 'POST', { action: 'restore' }));
    const check = await getAudit();
    expect((await check.json()).verification.valid).toBe(true);
  });

  it('POST /api/helpdesk/chat handles all 5 RBAC modes', async () => {
    for (const role of ['STUDENT', 'TEACHER', 'STAFF_TPO', 'HR_COMPANY', 'ADMIN']) {
      const res = await helpdeskChat(
        jsonReq('http://localhost/api/helpdesk/chat', 'POST', {
          role,
          branch: 'CSE',
          studentId: 'stu-001',
          messages: [{ role: 'user', content: 'Summarize status concisely.' }],
        })
      );
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.reply.length).toBeGreaterThan(20);
    }
  });
});
