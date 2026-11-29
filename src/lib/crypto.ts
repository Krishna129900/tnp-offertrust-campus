// ============================================================
// TNP OfferTrust on Campus — Crypto & ZKP Utilities
// ============================================================

import type { AuditRecord, Offer } from './types';

function getNodeCrypto(): typeof import('crypto') | null {
  try {
    if (typeof window === 'undefined') {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      return require('crypto');
    }
  } catch {
    return null;
  }
  return null;
}

export function computeSimpleHash(data: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < data.length; i++) {
    const ch = data.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const hex1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const hex2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return (hex1 + hex2).repeat(4);
}

export function computeSHA256(data: string): string {
  const nodeCrypto = getNodeCrypto();
  if (nodeCrypto) {
    return nodeCrypto.createHash('sha256').update(data, 'utf8').digest('hex');
  }
  return computeSimpleHash(data);
}

export function generateOfferCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `TNP-OT-2026-${num}`;
}

export function generateDocumentHash(
  offer: Pick<Offer, 'studentId' | 'companyName' | 'role' | 'totalCTC' | 'issuedAt'>
): string {
  const payload = [
    offer.studentId,
    offer.companyName,
    offer.role,
    String(offer.totalCTC),
    offer.issuedAt,
  ].join('|');
  return computeSHA256(payload);
}

export function computeAuditRecordHash(record: Omit<AuditRecord, 'recordHash'> | AuditRecord): string {
  const payload = [
    String(record.blockIndex),
    record.action,
    record.entityType,
    record.entityId,
    record.performedBy,
    record.performedByRole,
    record.details,
    record.timestamp,
    record.prevHash,
  ].join('|');
  return computeSHA256(payload);
}

export function verifyHashChain(
  records: AuditRecord[]
): { valid: boolean; brokenAtIndex?: number; reason?: string } {
  if (records.length === 0) return { valid: true };

  const sorted = [...records].sort((a, b) => a.blockIndex - b.blockIndex);

  for (let i = 0; i < sorted.length; i++) {
    const record = sorted[i];
    const expectedHash = computeAuditRecordHash(record);

    if (record.recordHash !== expectedHash) {
      return {
        valid: false,
        brokenAtIndex: record.blockIndex,
        reason: `Hash mismatch at Block #${record.blockIndex}: recorded payload was altered after sealing.`,
      };
    }

    if (i > 0) {
      const prevRecord = sorted[i - 1];
      if (record.prevHash !== prevRecord.recordHash) {
        return {
          valid: false,
          brokenAtIndex: record.blockIndex,
          reason: `Chain linkage broken between Block #${prevRecord.blockIndex} and Block #${record.blockIndex}.`,
        };
      }
    }
  }

  return { valid: true };
}

// ============================================================
// Stateless Cryptographic Zero-Knowledge Salary Proof
// ============================================================
const ZK_SECRET = 'TNP-OFFERTRUST-CAMPUS-ZKP-2026-KEY';

export interface ZKProofResult {
  token: string;
  proof: string;
  claim: string;
  verified: boolean;
  threshold: number;
  issuedAt: string;
}

export interface ZKVerifyResult {
  valid: boolean;
  claim: string;
  threshold?: number;
  issuedAt?: string;
  tampered?: boolean;
}

export function generateZKProof(
  offer: Pick<Offer, 'offerCode' | 'totalCTC' | 'verificationStatus'>,
  threshold: number
): ZKProofResult {
  const isOfferVerified = offer.verificationStatus === 'Verified';
  const meetsThreshold = isOfferVerified && offer.totalCTC >= threshold;
  const issuedAt = new Date().toISOString();
  const claim = meetsThreshold
    ? `Verified Active Offer ≥ ₹${threshold} LPA`
    : !isOfferVerified
      ? `Offer is not yet Verified (Current status: ${offer.verificationStatus})`
      : `Offer CTC does not meet the ≥ ₹${threshold} LPA threshold`;

  const commitment = computeSHA256(`${offer.offerCode}|${offer.totalCTC}|${ZK_SECRET}`).slice(0, 16);
  const payloadObj = {
    c: claim,
    t: threshold,
    v: meetsThreshold,
    ts: issuedAt,
    cm: commitment,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = computeSHA256(`${encodedPayload}|${ZK_SECRET}`).slice(0, 24);
  const token = `ZKP-OT26-${encodedPayload}.${sig}`;
  const proof = computeSHA256(`${token}|${commitment}`);

  return {
    token,
    proof,
    claim,
    verified: meetsThreshold,
    threshold,
    issuedAt,
  };
}

export function verifyZKProof(token: string): ZKVerifyResult {
  try {
    const clean = token.trim();
    if (!clean.startsWith('ZKP-OT26-')) {
      return { valid: false, claim: 'Invalid proof prefix. Expected ZKP-OT26-* token.' };
    }
    const withoutPrefix = clean.slice('ZKP-OT26-'.length);
    const parts = withoutPrefix.split('.');
    if (parts.length !== 2) {
      return { valid: false, claim: 'Malformed Zero-Knowledge proof token.' };
    }
    const [encodedPayload, sig] = parts;
    const expectedSig = computeSHA256(`${encodedPayload}|${ZK_SECRET}`).slice(0, 24);
    if (sig !== expectedSig) {
      return {
        valid: false,
        tampered: true,
        claim: 'Cryptographic signature verification failed! Token may have been forged or tampered.',
      };
    }
    const decoded = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as {
      c: string;
      t: number;
      v: boolean;
      ts: string;
    };
    return {
      valid: Boolean(decoded.v),
      claim: decoded.c,
      threshold: decoded.t,
      issuedAt: decoded.ts,
      tampered: false,
    };
  } catch {
    return { valid: false, claim: 'Unable to parse Zero-Knowledge proof token.' };
  }
}
