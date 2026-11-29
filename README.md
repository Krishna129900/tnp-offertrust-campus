# 🛡️ TNP OfferTrust on Campus

> **Transparent & Verified Campus Recruitment Portal • TPO Placement Command Center • Interactive 3D Holographic UI • Tri-Mode AI Helpdesk (Gemma 4 via OpenRouter)**  
> Built for **PromptWars 2026 (OfferTrust Track)**  
> **Live Production App:** https://tnp-offertrust-campus.vercel.app/

---

## 🚨 Problem Statement

Campus Training & Placement (TNP) cells face four critical trust breakdowns every placement season:
1. **Fake or Tampered Offer Letters:** Altered PDFs (edited CTC numbers, spoofed fonts/metadata, coercive hidden bonds) circulating among peers and recruiters.
2. **Double-Accepts & Policy Conflicts:** Candidates holding multiple Dream/Super Dream offers simultaneously without transparent TPO enforcement.
3. **Zero Privacy vs. Zero Verification:** HRs demanding raw offer PDFs from candidates, leaking sensitive salary & personal info when only eligibility/active offer verification is needed.
4. **Fragmented Stakeholder Tooling:** Students, Faculty Coordinators, TPO Staff, Corporate HRs, and Integrity Admins operate in disconnected spreadsheets with mutable logs.

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    UI["Next.js 16 Cyber-Campus Glassmorphism UI\n(3D Three.js Shield + Tilt/Flip Cards + X-Ray Scanner)"]
    Roles["5 Role Views (Instant Demo Switcher)\nStudent | Teacher | TPO Staff | HR | Admin"]
    API["Next.js App Router REST APIs (/api/*)"]
    Store["Reactive Seeded Store + SHA-256 Hash Chain\n(Optional /supabase/schema.sql)"]
    AI["Server-Side Gemma 4 via OpenRouter\n(/api/helpdesk/chat & /api/offers/analyze)"]
    ZKP["QR Certificate (/verify/[offerCode]) & ZKP Engine"]

    UI --> Roles
    Roles --> API
    API --> Store
    API --> AI
    API --> ZKP
```

---

## ✨ Key Features Across All 5 Roles

### 1. 🎓 Student (Candidate Portal)
- **3D Holographic Tilt & Flip-to-Verify Offer Cards:** Mouse-tracked specular sheen cards that flip `180°` in 3D to expose a scannable QR code, Unique Offer ID (`TNP-OT-2026-XXXX`), Issuer Digital Signature, and SHA-256 hash.
- **AI Forensic X-Ray Scanner:** Drag-and-drop any PDF/image or run one-click **Test Genuine** / **Test Tampered** scans with sweeping laser animation across 5 forensic stages (`PDF Parse → OCR CTC Breakdown → Metadata & Duplicate Hash Check → Bond Clause Analysis → Fraud Risk Score`).
- **Granular HR Consent Vault:** Toggle field-level visibility (`Active Offer Status`, `Verified CTC`, `Company Name`), set `24h / 48h` expiry countdowns, and Approve or Revoke HR disclosure requests in real time.
- **Side-by-Side Offer Comparator:** Compare 2+ verified offers with Fixed vs. Variable vs. Estimated Monthly In-Hand Pay (after PF & tax estimates) and stacked Recharts bar charts.
- **Zero-Knowledge (ZK) Salary Proof Generator:** Mint and verify stateless cryptographic badges proving *"Verified Active Offer ≥ ₹10 LPA"* without exposing company name or raw offer letter.

### 2. 👨‍🏫 Teacher (Faculty Placement Coordinator)
- **Branch-Scoped Oversight (`CSE`, `CSE-DS`, `IT`, `ECE`):** Monitor student placement progress, verified vs. pending offers, CGPA, and NOC/drive eligibility.
- **Flag Discrepancy to TPO:** Report branch or offer discrepancies directly into the TPO Staff Violation Queue.

### 3. 🏛️ TPO Staff (Campus Placement Command Center)
- **Configurable Policy Rule Engine:** Adjust Regular, Dream, and Super Dream CTC tiers and toggle **One Student, One Dream Offer** enforcement live.
- **Automated Violation Queue & 1-Click AI Circular Drafter:** Approve Waivers, send Official Warnings, and generate formal campus placement circulars using **Gemma 4**.
- **Offer Verification Queue:** Approve (`Verified`) or reject (`Rejected`) pending offers, automatically minting QR certificates and sealing blocks to the audit trail.
- **Transparency & Analytics Dashboard:** Recharts branch-wise placement rates, offer status donut chart, median/average/highest verified CTC, strict **Zero-PII Public Mode** toggle, and **Export CSV Report**.
- **Escalated Helpdesk Tickets:** Inspect AI-summarized tickets escalated from Student/Teacher AI chats and mark them resolved.

### 4. 🏢 HR / Company Portal
- **Corporate Domain Identity Verification:** Rejects personal webmail domains (`gmail.com`, `yahoo.com`, etc.) and awards a **Verified Org** badge to corporate domains.
- **Issue Digitally Signed Offer:** Mint official offers with auto-generated Offer Code, SHA-256 hash, digital signature, and QR code pushed straight to the candidate's portal as `Verified`.
- **Consent-Based Cross-Offer & CTC Lookup:** Masks candidate offer details until the student grants field-level consent; then displays strictly authorized fields with a live expiry countdown.

### 5. ⚖️ Admin Portal (Fraud Tribunal & Audit Integrity)
- **Fraud Tribunal Pipeline:** Inspect AI forensic evidence (including the pre-seeded `88/100` tampered fake offer) and transition cases (`Reported → Under Investigation → Blacklisted / Dismissed`) with mandatory documented justification.
- **Blacklist Appeals Portal:** Review counter-evidence and **Reinstate** or **Uphold** decisions transparently.
- **SHA-256 Hash-Chained Audit Trail + Simulate Tamper Attack:** Every action is chained via `prevHash → recordHash`. Click **Simulate Tamper Attack** to silently alter an offer CTC in memory and watch the cryptographic chain break in glowing red (`TAMPER DETECTED AT BLOCK #X`), then click **Restore Verified Chain** to recover.

### 🤖 Tri-Mode AI Helpdesk Chatbot (Gemma 4 via OpenRouter)
- Animated 3D floating orb (`bottom-right`) supporting **English & Hinglish**.
- Strictly role-aware server-side RBAC context injection (`STUDENT`, `TEACHER`, `STAFF_TPO`, `HR_COMPANY`, `ADMIN`), dynamic starter chips, Student inline quick actions (`[Upload Offer]`, `[Manage Consent]`, `[Report Fake]`), and 1-click **Escalate to TPO Staff**.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 16 (App Router), React 19, TypeScript |
| **Styling & Motion** | Tailwind CSS v4, Framer Motion, Lucide Icons |
| **3D Graphics** | React Three Fiber (`three`, `@react-three/fiber`, `@react-three/drei`) + CSS 3D fallback |
| **Charts & QR** | Recharts, `qrcode` |
| **AI Inference** | OpenRouter API (`google/gemma-4-31b-it:free` with multi-model & local fallback) |
| **Persistence** | Zero-config Reactive In-Memory Seeded Store + optional `/supabase/schema.sql` |

---

## ⚙️ Environment Setup

1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and add your OpenRouter API key:
   ```env
   OPENROUTER_API_KEY=your_openrouter_api_key_here
   OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
   OPENROUTER_MODEL=google/gemma-4-31b-it:free
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## 🧪 Automated Testing & CI

Full details are documented in [TESTING.md](./TESTING.md):

```bash
npm run lint          # ESLint check
npm run typecheck     # TypeScript check
npm test              # Vitest unit & API integration tests (13 tests)
npm run test:e2e      # Playwright E2E tests against local production build
npm run test:e2e:prod # Playwright E2E tests against https://tnp-offertrust-campus.vercel.app/
```

---

## ⏱️ 2-Minute Judge Demo Script

1. **Student Role (0:00–0:40):**
   - Hover over the 3D Holographic Shield Hero & Aarav's 3D-tilting **TCS Digital** / **Razorpay** cards; click **Flip for Proof** -> **Inspect QR Certificate** (`/verify/TNP-OT-2026-0001`) showing Zero-PII seal.
   - Open **Upload & Scan** -> click **Test Tampered Fake Offer PDF** -> watch the sweeping X-Ray laser detect `88/100` fraud score & duplicate hash.
   - Open **ZK Proof** -> generate `"Verified Active Offer ≥ ₹10 LPA"` token & verify in the modal.
2. **HR ↔ Student Consent Flow (0:40–1:10):**
   - Switch to **HR / Company** -> search `2023BCSE001` -> see CTC masked (`Consent Required`).
   - Switch to **Student** -> **Consent Vault** -> toggle `Verified CTC` & `Company Name` -> **Approve Access**.
   - Switch back to **HR / Company** -> see live countdown & ONLY approved fields!
3. **Teacher → TPO → AI Helpdesk (1:10–1:40):**
   - Switch to **Teacher** (`CSE`) -> click **Flag Discrepancy to TPO**.
   - Switch to **TPO Staff** -> inspect **Violation Queue** -> click **1-Click AI Circular Drafter** -> check **Transparency & Analytics** + **Export CSV Report**.
   - Open the bottom-right **Gemma 4 AI Helpdesk** orb and ask in Hinglish (`"Mera CTC break down karo"`), then test **Escalate to TPO Staff**.
4. **Admin Cryptographic Tamper Attack (1:40–2:00):**
   - Switch to **Admin** -> **Hash-Chained Audit Trail** -> click **Simulate Tamper Attack** -> see **TAMPER DETECTED AT BLOCK #1** light up in red -> click **Restore Verified Chain**.
