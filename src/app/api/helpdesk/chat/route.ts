import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/data/store';
import { callGemmaViaOpenRouter } from '@/lib/openrouter';
import type { ChatMessage, UserRole } from '@/lib/types';

function buildRoleContext(role: UserRole, branch = 'CSE', studentId = 'stu-001'): string {
  const p = store.policyConfig;
  const policyText = `Campus Tiers: Regular (${p.regularMinCTC}-${p.regularMaxCTC} LPA), Dream (${p.dreamMinCTC}-${p.dreamMaxCTC} LPA), Super Dream (>=${p.superDreamMinCTC} LPA). One-Student-One-Dream rule: ${p.oneStudentOneDream ? 'ENABLED' : 'DISABLED'}.`;

  if (role === 'STUDENT') {
    const myOffers = store.offers.filter((o) => o.studentId === studentId);
    const myConsents = store.consentRequests.filter((c) => c.studentId === studentId);
    const student = store.students.find((s) => s.id === studentId);
    return [
      `ACTIVE ROLE: STUDENT (${student?.name || 'Aarav Sharma'}, ${student?.enrollmentId || '2023BCSE001'}, Branch: ${student?.branch || 'CSE'}).`,
      `STRICT RBAC: Only share this student's own data below; never reveal other students' private offers.`,
      policyText,
      `MY OFFERS:\n${myOffers
        .map(
          (o) =>
            `- ${o.offerCode}: ${o.companyName} | ${o.role} | Total ₹${o.totalCTC} LPA (Fixed ₹${o.fixedCTC}L, Var ₹${o.variableCTC}L, Bonus ₹${o.joiningBonus}L) | Verification: ${o.verificationStatus} | Lifecycle: ${o.lifecycleStatus} | Tier: ${o.offerTier}`
        )
        .join('\n')}`,
      `MY CONSENT REQUESTS:\n${myConsents
        .map((c) => `- ${c.id}: ${c.requesterCompany} (${c.requesterName}) -> Status: ${c.status}, Fields: [${c.fieldsRequested.join(', ')}]`)
        .join('\n')}`,
    ].join('\n\n');
  }

  if (role === 'TEACHER') {
    const branchStudents = store.students.filter((s) => (branch === 'ALL' ? true : s.branch === branch));
    const branchOffers = store.offers.filter((o) => (branch === 'ALL' ? true : o.branch === branch));
    return [
      `ACTIVE ROLE: TEACHER (Faculty Placement Coordinator, Branch scope: ${branch}).`,
      `STRICT RBAC: Only summarize branch-scoped metrics for ${branch}.`,
      policyText,
      `BRANCH STUDENTS (${branchStudents.length}): ${branchStudents.map((s) => `${s.name} (${s.enrollmentId}, NOC:${s.nocEligible ? 'Eligible' : 'Hold'})`).join(', ')}`,
      `BRANCH OFFERS (${branchOffers.length}):\n${branchOffers
        .map((o) => `- ${o.studentName} (${o.enrollmentId}): ${o.companyName} ₹${o.totalCTC}L [${o.verificationStatus} / ${o.lifecycleStatus}]`)
        .join('\n')}`,
    ].join('\n\n');
  }

  if (role === 'STAFF_TPO') {
    const pending = store.offers.filter((o) => o.verificationStatus === 'Pending');
    const highRisk = store.offers.filter((o) => o.fraudScore > 60);
    const openViolations = store.violations.filter((v) => v.status === 'Active');
    const openTickets = store.tickets.filter((t) => t.status !== 'Resolved');
    const activeAppeals = store.appeals.filter((a) => a.status === 'Under Review');
    return [
      `ACTIVE ROLE: STAFF_TPO (Campus TPO Placement Command Center).`,
      policyText,
      `CAMPUS SNAPSHOT: Total Offers=${store.offers.length}, Verified=${store.offers.filter((o) => o.verificationStatus === 'Verified').length}, Pending=${pending.length}, High-Risk(Score>60)=${highRisk.length}, Active Violations=${openViolations.length}, Open Tickets=${openTickets.length}, Active Appeals=${activeAppeals.length}.`,
      `PENDING OFFERS: ${pending.map((o) => `${o.offerCode} (${o.studentName}, ${o.companyName}, ₹${o.totalCTC}L)`).join('; ')}`,
      `HIGH-RISK OFFERS: ${highRisk.map((o) => `${o.offerCode} (${o.studentName}, ${o.companyName}, FraudScore:${o.fraudScore}/100)`).join('; ')}`,
      `ACTIVE VIOLATIONS: ${openViolations.map((v) => `${v.studentName}: ${v.type} - ${v.description}`).join(' | ')}`,
      `ESCALATED TICKETS: ${openTickets.map((t) => `${t.id} [${t.priority}] ${t.subject}: ${t.aiSummary}`).join(' | ')}`,
    ].join('\n\n');
  }

  if (role === 'HR_COMPANY') {
    return [
      `ACTIVE ROLE: HR_COMPANY (Recruiter Portal).`,
      `VERIFIED COMPANIES: ${store.companies.filter((c) => c.verified).map((c) => `${c.name} (${c.domain})`).join(', ')}`,
      `CONSENT RULES: Cross-offer CTC & company disclosure requires candidate field-level consent approval. Free webmail domains (gmail.com, yahoo.com) are blocked.`,
    ].join('\n\n');
  }

  return [
    `ACTIVE ROLE: ADMIN (Fraud Tribunal & Audit Integrity).`,
    `FRAUD REPORTS: ${store.fraudReports.map((f) => `${f.id}: ${f.targetStudentName} (${f.status})`).join('; ')}`,
    `APPEALS: ${store.appeals.map((a) => `${a.id}: ${a.entityName} (${a.status})`).join('; ')}`,
    `AUDIT CHAIN STATUS: ${store.isTampered ? 'TAMPERED / BROKEN' : 'VALID SHA-256 CHAIN'} (${store.auditTrail.length} blocks).`,
  ].join('\n\n');
}

function generateLocalFallback(role: UserRole, lastUserMsg: string, branch = 'CSE', studentId = 'stu-001'): string {
  const q = lastUserMsg.toLowerCase();
  const isHinglish = /\b(kya|hai|mera|meri|kaise|batao|karo|bhai|chahiye|nahi|haan)\b/i.test(q);

  if (role === 'STUDENT') {
    const myOffers = store.offers.filter((o) => o.studentId === studentId);
    const pendingConsent = store.consentRequests.find((c) => c.studentId === studentId && c.status === 'Pending');
    if (q.includes('ctc') || q.includes('in-hand') || q.includes('break') || q.includes('salary')) {
      const top = myOffers.find((o) => o.verificationStatus === 'Verified') || myOffers[0];
      if (top) {
        const monthlyGross = ((top.fixedCTC * 100000) / 12).toFixed(0);
        const estInHand = Math.round(((top.fixedCTC * 100000) / 12) * 0.82);
        return isHinglish
          ? `Aapke **${top.companyName} (${top.totalCTC} LPA)** offer ka breakdown:\n• **Fixed:** ₹${top.fixedCTC} LPA (approx ₹${monthlyGross}/month gross)\n• **Variable:** ₹${top.variableCTC} LPA | **Joining Bonus:** ₹${top.joiningBonus} LPA\n• **Approx Monthly In-Hand** (PF & tax ke baad): **₹${estInHand.toLocaleString('en-IN')}/month**.\n\nAap **Compare Offers** tab me side-by-side comparison bhi dekh sakte hain!`
          : `Here is your CTC breakdown for **${top.companyName} (₹${top.totalCTC} LPA)**:\n• **Fixed Base:** ₹${top.fixedCTC} LPA (~₹${Number(monthlyGross).toLocaleString('en-IN')}/month gross)\n• **Variable Pay:** ₹${top.variableCTC} LPA | **Joining Bonus:** ₹${top.joiningBonus} LPA\n• **Estimated Monthly In-Hand** (after standard PF & income tax): **~₹${estInHand.toLocaleString('en-IN')}/month**.\n\nOpen the **Compare Offers** tab for a full visual breakdown.`;
      }
    }
    if (q.includes('rule') || q.includes('policy') || q.includes('dream')) {
      const p = store.policyConfig;
      return isHinglish
        ? `Campus Placement Tiers:\n• **Regular:** ₹${p.regularMinCTC}–${p.regularMaxCTC} LPA\n• **Dream:** ₹${p.dreamMinCTC}–${p.dreamMaxCTC} LPA\n• **Super Dream:** ₹${p.superDreamMinCTC}+ LPA\n\n**One-Student-One-Dream** abhi **${p.oneStudentOneDream ? 'Active' : 'Off'}** hai. Agar aapke paas multi-offer upgrade hai (jaise Dream se Super Dream), toh aap **Escalate to TPO Staff** click karke waiver request bhej sakte hain!`
        : `**Campus Placement Policy Tiers:**\n• **Regular:** ₹${p.regularMinCTC}–${p.regularMaxCTC} LPA\n• **Dream:** ₹${p.dreamMinCTC}–${p.dreamMaxCTC} LPA\n• **Super Dream:** ₹${p.superDreamMinCTC}+ LPA\n\n**One Student, One Dream Offer** is currently **${p.oneStudentOneDream ? 'Enforced' : 'Disabled'}**. You currently have **${myOffers.length} offer(s)** and **${pendingConsent ? '1 pending HR consent request from ' + pendingConsent.requesterCompany : '0 pending consent requests'}**.`;
    }
    if (q.includes('fake') || q.includes('report') || q.includes('fraud')) {
      return `To verify or report a suspicious offer letter:\n1. Open **Upload & Scan** and drop the PDF (or test the AI Forensic X-Ray Scanner).\n2. Check the **Fraud Risk Score (0–100)** for font mismatches, duplicate hashes, or bond red flags.\n3. If Fraud Score > 60, click **Escalate to TPO Staff** below or file a report for the Admin Fraud Tribunal.`;
    }
    return `Hi! You currently have **${myOffers.length} offer(s)** (${myOffers.filter((o) => o.verificationStatus === 'Verified').length} Verified). ${pendingConsent ? `**${pendingConsent.requesterCompany}** has a pending Consent Vault request awaiting your approval.` : ''} Ask me about your CTC breakdown, placement rules, or offer verification!`;
  }

  if (role === 'TEACHER') {
    const bStudents = store.students.filter((s) => (branch === 'ALL' ? true : s.branch === branch));
    const bOffers = store.offers.filter((o) => (branch === 'ALL' ? true : o.branch === branch));
    const verified = bOffers.filter((o) => o.verificationStatus === 'Verified');
    const pending = bOffers.filter((o) => o.verificationStatus === 'Pending');
    const holdStudents = bStudents.filter((s) => !s.nocEligible);
    if (q.includes('noc') || q.includes('reminder') || q.includes('draft')) {
      return `**${branch} NOC & Verification Reminder Checklist:**\n• **NOC On Hold:** ${holdStudents.map((s) => `${s.name} (${s.enrollmentId})`).join(', ') || 'None'}\n• **Pending Offer Letters:** ${pending.map((o) => `${o.studentName} — ${o.companyName}`).join(', ') || 'All verified'}\n\n**Draft Message to Students:**\n"Dear ${branch} students, please ensure your offer PDFs are uploaded to TNP OfferTrust for cryptographic verification and clear any pending NOC checks by 5:00 PM Friday."`;
    }
    return `**${branch} Branch Placement Snapshot:**\n• **Students Tracked:** ${bStudents.length} | **Verified Offers:** ${verified.length} | **Pending Verification:** ${pending.length}\n• **Verified Placements:** ${verified.map((o) => `${o.studentName} (${o.companyName} ₹${o.totalCTC}L)`).join(', ') || 'None'}\n• **Pending Offers:** ${pending.map((o) => `${o.studentName} (${o.companyName})`).join(', ') || 'None'}`;
  }

  if (role === 'STAFF_TPO') {
    const pending = store.offers.filter((o) => o.verificationStatus === 'Pending');
    const highRisk = store.offers.filter((o) => o.fraudScore > 60);
    const violations = store.violations.filter((v) => v.status === 'Active');
    const tickets = store.tickets.filter((t) => t.status !== 'Resolved');
    if (q.includes('circular') || q.includes('notice') || q.includes('draft')) {
      return `**OFFICIAL CAMPUS TNP CIRCULAR (DRAFT)**\n**Subject:** Mandatory Offer Verification & One-Student-One-Dream Enforcement (2026 Batch)\n\nAll final-year students across CSE, CSE-DS, IT, and ECE are notified that:\n1. Every offer letter must pass AI Forensic X-Ray & SHA-256 verification on TNP OfferTrust within 48 hours of issuance.\n2. Under **One Student, One Dream** (Dream ≥ ₹${store.policyConfig.dreamMinCTC}L, Super Dream ≥ ₹${store.policyConfig.superDreamMinCTC}L), holding multiple Dream/Super Dream offers without TPO waiver is a policy violation.\n3. Submitting altered PDFs triggers immediate Admin Fraud Tribunal blacklisting.\n\n— Office of Training & Placement (TPO)`;
    }
    if (q.includes('violation') || q.includes('ticket')) {
      return `**Open Policy Violations (${violations.length}):**\n${violations.map((v) => `• **${v.studentName}** [${v.type}]: ${v.description}`).join('\n') || '• None'}\n\n**Escalated Helpdesk Tickets (${tickets.length}):**\n${tickets.map((t) => `• **${t.id}** (${t.priority}): ${t.subject} — ${t.aiSummary}`).join('\n') || '• None'}`;
    }
    return `**TPO Command Center Live Summary:**\n• **Pending Offer Verifications (${pending.length}):** ${pending.map((p) => `${p.offerCode} — ${p.studentName} (${p.companyName} ₹${p.totalCTC}L)`).join('; ') || 'None'}\n• **High-Risk Fraud Alerts (${highRisk.length}):** ${highRisk.map((h) => `${h.offerCode} — ${h.studentName} (Fraud Score: ${h.fraudScore}/100)`).join('; ') || 'None'}\n• **Active Policy Violations:** ${violations.length} | **Open Escalated Tickets:** ${tickets.length}`;
  }

  if (role === 'HR_COMPANY') {
    return `**HR Portal Guide:**\n1. Verify your corporate email/domain (free webmail domains like gmail.com are automatically blocked).\n2. Issue digitally signed offers with auto-generated SHA-256 hashes & QR certificates.\n3. Use **Consent-Based Lookup** to request candidate field disclosure (Active Status, Verified CTC, Company Name).`;
  }

  return `**Admin Fraud Tribunal Summary:**\n• **Active Fraud Reports:** ${store.fraudReports.length} (including 88/100 tampered offer offer-007)\n• **Blacklist Appeals Under Review:** ${store.appeals.filter((a) => a.status === 'Under Review').length}\n• **Audit Ledger Integrity:** ${store.isTampered ? '⚠️ TAMPER DETECTED!' : `✓ Valid (${store.auditTrail.length} SHA-256 blocks)`}.`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const messages: ChatMessage[] = Array.isArray(body.messages) ? body.messages : [];
    const role: UserRole = body.role || 'STUDENT';
    const branch: string = body.branch || 'CSE';
    const studentId: string = body.studentId || 'stu-001';

    const roleContext = buildRoleContext(role, branch, studentId);
    const systemPrompt = [
      'You are the Tri-Mode AI Helpdesk Assistant for "TNP OfferTrust on Campus", a transparent university recruitment & offer verification platform.',
      'Reply naturally in English OR Hinglish matching the user\'s language/style.',
      'Keep answers crisp, structured with bullet points, accurate to the LIVE DATA provided below, and never hallucinate other students\' private data.',
      'Respect Strict Role-Based Access Control (RBAC): only expose facts authorized for the active role.',
      '',
      roleContext,
    ].join('\n');

    const llmMessages = [
      { role: 'system' as const, content: systemPrompt },
      ...messages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
    ];

    const gemmaResult = await callGemmaViaOpenRouter(llmMessages, {
      temperature: 0.4,
      maxTokens: 650,
    });

    if (gemmaResult) {
      return NextResponse.json({
        reply: gemmaResult.content,
        model: gemmaResult.model,
        fallback: false,
      });
    }

    const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user')?.content || 'help';
    const fallbackReply = generateLocalFallback(role, lastUserMessage, branch, studentId);

    return NextResponse.json({
      reply: fallbackReply,
      model: 'offertrust-local-copilot',
      fallback: true,
    });
  } catch (error) {
    console.error('[API] POST /api/helpdesk/chat error:', error);
    return NextResponse.json(
      {
        reply: 'Temporary connection hiccup — please retry or click "Escalate to TPO Staff" to log a support ticket.',
        model: 'offertrust-local-copilot',
        fallback: true,
      },
      { status: 200 }
    );
  }
}
