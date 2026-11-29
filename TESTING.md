# 🧪 TNP OfferTrust on Campus — Testing & Verification Report

**Live Deployed App:** https://tnp-offertrust-campus.vercel.app/  
**GitHub Repository:** https://github.com/Krishna129900/tnp-offertrust-campus

---

## Test Suite Architecture

| Suite | Tool | Location | Purpose |
| :--- | :--- | :--- | :--- |
| **Unit & Store Invariants** | Vitest | `src/__tests__/crypto-and-store.test.ts` | SHA-256 hashing, `TNP-OT-2026-XXXX` code generation, Regular/Dream/Super Dream tiers, SHA-256 chain tamper detection & restoration, and stateless HMAC-signed Zero-Knowledge Salary Proofs |
| **App Router API Routes** | Vitest | `src/__tests__/api-routes.test.ts` | Direct integration verification of `/api/stats`, `/api/verify/[code]` (Zero-PII), `/api/offers/analyze`, `/api/zk-proof`, `/api/companies`, `/api/lookup` + `/api/consent/[id]`, `/api/audit`, and `/api/helpdesk/chat` across all 5 roles |
| **End-to-End Browser Suite** | Playwright | `e2e/offertrust.spec.ts` | Desktop (`1440×900`) & Mobile (`390×844`) layout checks (zero header overlap, zero horizontal overflow), Light/Dark mode toggle, 3D Flip + QR Certificate (`/verify/TNP-OT-2026-0001`), AI X-Ray Forensic Scanner, ZK Proof Verifier, all 5 Demo Roles, Admin Tamper Attack Simulator, and Tri-Mode AI Helpdesk |
| **CI Pipeline** | GitHub Actions | `.github/workflows/ci.yml` | Runs ESLint, `tsc --noEmit`, Vitest suite, `next build`, and headless Chromium Playwright suite on every push/PR to `main` |

---

## How to Run Tests

```bash
# 1. Lint & Typecheck
npm run lint
npm run typecheck

# 2. Unit & API Integration Tests (Vitest)
npm test

# 3. End-to-End Browser Tests (Local production server)
npm run build
npm run test:e2e

# 4. End-to-End Browser Tests (Live Vercel deployment)
npm run test:e2e:prod
```

---

## Verified Execution Summary

- **`npm run lint` (`eslint`):** Passed (`0` errors, `0` warnings).
- **`npm run typecheck` (`tsc --noEmit`):** Passed (`0` TypeScript errors).
- **`npm test` (`vitest run`):** `2` test files, `13 / 13` tests passed (`5` crypto/store unit tests + `8` API route integration tests).
- **`npm run test:e2e` (Local `http://127.0.0.1:3000`):** `3 / 3` Playwright E2E specs passed (`16.4s`).
- **`npm run test:e2e:prod` (Live `https://tnp-offertrust-campus.vercel.app/`):** `3 / 3` Playwright E2E specs passed (`23.2s`).
