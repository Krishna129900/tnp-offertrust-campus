import { describe, it, expect, beforeEach } from 'vitest';
import {
  computeSHA256,
  generateOfferCode,
  verifyHashChain,
  generateZKProof,
  verifyZKProof,
} from '@/lib/crypto';
import {
  store,
  determineOfferTier,
  simulateTamperAttack,
  restoreVerifiedChain,
} from '@/lib/data/store';

describe('Cryptographic & Store Invariants', () => {
  beforeEach(() => {
    restoreVerifiedChain();
  });

  it('computes deterministic 64-char SHA-256 hashes', () => {
    const h1 = computeSHA256('offer-trust-2026');
    const h2 = computeSHA256('offer-trust-2026');
    const h3 = computeSHA256('offer-trust-tampered');
    expect(h1).toHaveLength(64);
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
  });

  it('generates offer codes matching TNP-OT-2026-XXXX format', () => {
    const code = generateOfferCode();
    expect(code).toMatch(/^TNP-OT-2026-\d{4}$/);
  });

  it('classifies Regular, Dream, and Super Dream CTC tiers accurately', () => {
    expect(determineOfferTier(4.5)).toBe('Regular');
    expect(determineOfferTier(7.5)).toBe('Dream');
    expect(determineOfferTier(18.0)).toBe('Super Dream');
  });

  it('verifies valid SHA-256 audit chain and detects tamper attacks', () => {
    const initialCheck = verifyHashChain(store.auditTrail);
    expect(initialCheck.valid).toBe(true);

    simulateTamperAttack('offer-001', 99);
    const brokenCheck = verifyHashChain(store.auditTrail);
    expect(brokenCheck.valid).toBe(false);
    expect(brokenCheck.brokenAtIndex).toBe(1);

    restoreVerifiedChain();
    const restoredCheck = verifyHashChain(store.auditTrail);
    expect(restoredCheck.valid).toBe(true);
    expect(store.isTampered).toBe(false);
  });

  it('generates and verifies stateless Zero-Knowledge Salary Proofs without leaking company', () => {
    const verifiedOffer = store.offers.find((o) => o.id === 'offer-002')!; // Razorpay 18 LPA
    const proof = generateZKProof(verifiedOffer, 10);
    expect(proof.verified).toBe(true);
    expect(proof.token.startsWith('ZKP-OT26-')).toBe(true);
    expect(proof.claim).not.toContain('Razorpay');

    const checkValid = verifyZKProof(proof.token);
    expect(checkValid.valid).toBe(true);
    expect(checkValid.tampered).toBe(false);

    const checkForged = verifyZKProof(`${proof.token}tamper`);
    expect(checkForged.valid).toBe(false);
    expect(checkForged.tampered).toBe(true);
  });
});
