import { NextRequest, NextResponse } from 'next/server';
import { store, addAuditRecord } from '@/lib/data/store';

const BLOCKED_FREE_DOMAINS = new Set([
  'gmail.com',
  'yahoo.com',
  'yahoo.co.in',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'icloud.com',
  'protonmail.com',
  'proton.me',
  'aol.com',
  'rediffmail.com',
]);

export async function GET() {
  return NextResponse.json({ companies: store.companies });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const rawInput = String(body.domain || body.email || '').trim().toLowerCase();
    const companyName = String(body.name || '').trim();

    if (!rawInput) {
      return NextResponse.json({ error: 'Please enter a corporate email or domain' }, { status: 400 });
    }

    const domain = rawInput.includes('@') ? rawInput.split('@')[1] : rawInput.replace(/^https?:\/\//, '').split('/')[0];

    if (!domain || !domain.includes('.')) {
      return NextResponse.json({
        verified: false,
        domain,
        reason: 'Invalid domain format. Expected corporate domain like company.com',
      });
    }

    if (BLOCKED_FREE_DOMAINS.has(domain)) {
      addAuditRecord({
        action: 'ORG_DOMAIN_REJECTED',
        entityType: 'Company',
        entityId: domain,
        performedBy: 'HR Portal Gatekeeper',
        performedByRole: 'HR_COMPANY',
        details: `Blocked free/unverified email domain "${domain}" during organization verification.`,
      });
      return NextResponse.json({
        verified: false,
        domain,
        reason: `Blocked public webmail domain (${domain}). Corporate HR must authenticate with an official company domain.`,
      });
    }

    let existing = store.companies.find((c) => c.domain.toLowerCase() === domain);
    if (!existing) {
      const derivedName =
        companyName ||
        domain
          .split('.')[0]
          .replace(/(^\w|\s\w)/g, (m) => m.toUpperCase());
      existing = {
        id: `comp-${String(store.companies.length + 1).padStart(3, '0')}`,
        name: derivedName,
        domain,
        verified: true,
        verifiedAt: new Date().toISOString(),
      };
      store.companies.unshift(existing);
    } else {
      existing.verified = true;
      existing.verifiedAt = existing.verifiedAt || new Date().toISOString();
    }

    addAuditRecord({
      action: 'ORG_DOMAIN_VERIFIED',
      entityType: 'Company',
      entityId: existing.id,
      performedBy: existing.name,
      performedByRole: 'HR_COMPANY',
      details: `Corporate domain "${domain}" verified and awarded Verified Organization Badge.`,
    });

    return NextResponse.json({
      verified: true,
      company: existing,
      message: `${existing.name} (${domain}) verified! Official issuer badge granted.`,
    });
  } catch (error) {
    console.error('[API] POST /api/companies error:', error);
    return NextResponse.json({ error: 'Domain verification failed' }, { status: 500 });
  }
}
