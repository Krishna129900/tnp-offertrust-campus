// ============================================================
// TNP OfferTrust on Campus — Reactive Server-Side Singleton Store
// ============================================================
// Persists across all Next.js App Router API routes via globalThis
// and maintains a real SHA-256 cryptographic hash chain.
// ============================================================

import type {
  Offer,
  ConsentRequest,
  PolicyViolation,
  FraudReport,
  BlacklistAppeal,
  HelpdeskTicket,
  AuditRecord,
  PolicyConfig,
  Company,
  StudentProfile,
  OfferTier,
  UserRole,
} from '@/lib/types';
import {
  seedStudents,
  seedCompanies,
  seedOffers,
  seedConsentRequests,
  seedPolicyViolations,
  seedFraudReports,
  seedBlacklistAppeals,
  seedHelpdeskTickets,
  seedPolicyConfig,
  seedAuditPayloads,
} from './seed-data';
import { computeAuditRecordHash } from '@/lib/crypto';

export interface OfferTrustStore {
  students: StudentProfile[];
  offers: Offer[];
  consentRequests: ConsentRequest[];
  violations: PolicyViolation[];
  fraudReports: FraudReport[];
  appeals: BlacklistAppeal[];
  tickets: HelpdeskTicket[];
  auditTrail: AuditRecord[];
  auditTrailBackup: AuditRecord[];
  offersBackup: Offer[];
  isTampered: boolean;
  tamperMessage?: string;
  policyConfig: PolicyConfig;
  companies: Company[];
}

function buildValidAuditChain(): AuditRecord[] {
  const records: AuditRecord[] = [];
  for (let i = 0; i < seedAuditPayloads.length; i++) {
    const payload = seedAuditPayloads[i];
    const prevHash = i === 0 ? '0'.repeat(64) : records[i - 1].recordHash;
    const base = { ...payload, prevHash };
    const recordHash = computeAuditRecordHash(base);
    records.push({ ...base, recordHash });
  }
  return records;
}

function createInitialStore(): OfferTrustStore {
  const auditTrail = buildValidAuditChain();
  return {
    students: structuredClone(seedStudents),
    offers: structuredClone(seedOffers),
    consentRequests: structuredClone(seedConsentRequests),
    violations: structuredClone(seedPolicyViolations),
    fraudReports: structuredClone(seedFraudReports),
    appeals: structuredClone(seedBlacklistAppeals),
    tickets: structuredClone(seedHelpdeskTickets),
    auditTrail,
    auditTrailBackup: structuredClone(auditTrail),
    offersBackup: structuredClone(seedOffers),
    isTampered: false,
    policyConfig: structuredClone(seedPolicyConfig),
    companies: structuredClone(seedCompanies),
  };
}

const globalForStore = globalThis as unknown as {
  __offerTrustStore?: OfferTrustStore;
};

export const store: OfferTrustStore =
  globalForStore.__offerTrustStore ?? (globalForStore.__offerTrustStore = createInitialStore());

export function determineOfferTier(ctc: number): OfferTier {
  const { dreamMinCTC, superDreamMinCTC } = store.policyConfig;
  if (ctc >= superDreamMinCTC) return 'Super Dream';
  if (ctc >= dreamMinCTC) return 'Dream';
  return 'Regular';
}

export function addAuditRecord(params: {
  action: string;
  entityType: string;
  entityId: string;
  performedBy: string;
  performedByRole: UserRole;
  details: string;
}): AuditRecord {
  const prevRecord = store.auditTrail[store.auditTrail.length - 1];
  const prevHash = prevRecord ? prevRecord.recordHash : '0'.repeat(64);
  const blockIndex = prevRecord ? prevRecord.blockIndex + 1 : 0;

  const base = {
    id: `audit-${String(store.auditTrail.length + 1).padStart(3, '0')}`,
    blockIndex,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId,
    performedBy: params.performedBy,
    performedByRole: params.performedByRole,
    details: params.details,
    timestamp: new Date().toISOString(),
    prevHash,
  };

  const recordHash = computeAuditRecordHash(base);
  const record: AuditRecord = { ...base, recordHash };
  store.auditTrail.push(record);
  if (!store.isTampered) {
    store.auditTrailBackup = structuredClone(store.auditTrail);
  }
  return record;
}

export function simulateTamperAttack(offerId = 'offer-001', newCTC = 99): {
  tamperedOfferId: string;
  brokenAtBlock: number;
} {
  if (!store.isTampered) {
    store.auditTrailBackup = structuredClone(store.auditTrail);
    store.offersBackup = structuredClone(store.offers);
  }

  const targetOffer = store.offers.find((o) => o.id === offerId) || store.offers[0];
  if (targetOffer) {
    targetOffer.totalCTC = newCTC;
  }

  // Tamper block #1 (or matching offer audit block) WITHOUT updating its sealed SHA-256 recordHash
  const targetBlock =
    store.auditTrail.find((b) => b.entityId === (targetOffer?.id || offerId)) ||
    store.auditTrail[1] ||
    store.auditTrail[0];

  if (targetBlock) {
    targetBlock.details = `[TAMPERED PAYLOAD] Unauthorized CTC edit to ₹${newCTC} LPA on ${targetOffer?.offerCode || offerId} — original cryptographic signature violated.`;
  }

  store.isTampered = true;
  store.tamperMessage = `TAMPER DETECTED AT BLOCK #${targetBlock?.blockIndex ?? 1}: Offer CTC silently modified to ₹${newCTC} LPA without cryptographic re-signing.`;

  return {
    tamperedOfferId: targetOffer?.id || offerId,
    brokenAtBlock: targetBlock?.blockIndex ?? 1,
  };
}

export function restoreVerifiedChain(): void {
  if (store.auditTrailBackup.length > 0) {
    store.auditTrail = structuredClone(store.auditTrailBackup);
  } else {
    store.auditTrail = buildValidAuditChain();
  }
  if (store.offersBackup.length > 0) {
    // Restore original CTCs of backed-up offers while preserving any newly created offers
    const backupMap = new Map(store.offersBackup.map((o) => [o.id, o]));
    store.offers = store.offers.map((o) => backupMap.get(o.id) ?? o);
  }
  store.isTampered = false;
  store.tamperMessage = undefined;
}
