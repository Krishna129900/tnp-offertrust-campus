// ============================================================
// TNP OfferTrust on Campus — Core Type Definitions
// ============================================================

export type UserRole = 'STUDENT' | 'TEACHER' | 'STAFF_TPO' | 'HR_COMPANY' | 'ADMIN';

export type VerificationStatus = 'Verified' | 'Pending' | 'Rejected' | 'Flagged';

export type LifecycleStatus = 'Offered' | 'Accepted' | 'Declined' | 'Withdrawn' | 'Joined';

export type OfferTier = 'Regular' | 'Dream' | 'Super Dream';

export type ConsentStatus = 'Pending' | 'Approved' | 'Revoked' | 'Expired';

export type ViolationType = 'Multi-Offer Conflict' | 'Unauthorized Decline' | 'Tier Violation' | 'Branch Discrepancy';

export type FraudStatus = 'Reported' | 'Under Investigation' | 'Blacklisted' | 'Dismissed';

export type AppealStatus = 'Under Review' | 'Upheld' | 'Reinstated';

export type TicketStatus = 'Open' | 'In Progress' | 'Resolved';

export type Priority = 'Low' | 'Medium' | 'High';

export type BlacklistEntityType = 'Student' | 'HR' | 'Company';

export interface Offer {
  id: string;
  offerCode: string; // TNP-OT-2026-XXXX format
  studentId: string;
  studentName: string;
  studentEmail: string;
  enrollmentId: string;
  branch: 'CSE' | 'CSE-DS' | 'IT' | 'ECE' | string;
  companyName: string;
  companyDomain: string;
  role: string;
  totalCTC: number; // in LPA
  fixedCTC: number;
  variableCTC: number;
  joiningBonus: number;
  verificationStatus: VerificationStatus;
  lifecycleStatus: LifecycleStatus;
  offerTier: OfferTier;
  fraudScore: number; // 0-100
  fraudFlags: string[];
  documentHash: string; // SHA-256
  issuerSignature: string;
  issuedAt: string;
  uploadedAt: string;
  verifiedAt?: string;
  verifiedBy?: string;
  qrCodeData: string;
}

export interface ConsentRequest {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail?: string;
  enrollmentId?: string;
  requesterId: string;
  requesterName: string;
  requesterCompany: string;
  requesterEmail: string;
  status: ConsentStatus;
  fieldsRequested: string[];
  fieldsApproved: string[];
  expiresAt: string;
  createdAt: string;
  approvedAt?: string;
}

export interface PolicyViolation {
  id: string;
  studentId: string;
  studentName: string;
  branch?: string;
  type: ViolationType;
  description: string;
  status: 'Active' | 'Waiver Approved' | 'Warning Sent' | 'Resolved';
  relatedOfferIds: string[];
  createdAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

export interface FraudReport {
  id: string;
  reportedBy: string;
  reportedByRole: UserRole;
  targetOfferId: string;
  targetStudentName: string;
  evidence: string;
  aiForensicSummary: string;
  status: FraudStatus;
  resolution?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface BlacklistAppeal {
  id: string;
  entityId: string;
  entityName: string;
  entityType: BlacklistEntityType;
  reason: string;
  counterEvidence: string;
  status: AppealStatus;
  decisionReason?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface HelpdeskTicket {
  id: string;
  createdBy: string;
  createdByRole: UserRole;
  subject: string;
  aiSummary: string;
  chatHistory: ChatMessage[];
  status: TicketStatus;
  priority: Priority;
  createdAt: string;
  resolvedAt?: string;
}

export interface AuditRecord {
  id: string;
  blockIndex: number;
  action: string;
  entityType: string;
  entityId: string;
  performedBy: string;
  performedByRole: UserRole;
  details: string;
  timestamp: string;
  recordHash: string;
  prevHash: string;
}

export interface PolicyConfig {
  regularMinCTC: number;
  regularMaxCTC: number;
  dreamMinCTC: number;
  dreamMaxCTC: number;
  superDreamMinCTC: number;
  oneStudentOneDream: boolean;
}

export interface Company {
  id: string;
  name: string;
  domain: string;
  verified: boolean;
  verifiedAt?: string;
}

export interface StudentProfile {
  id: string;
  name: string;
  email: string;
  enrollmentId: string;
  branch: 'CSE' | 'CSE-DS' | 'IT' | 'ECE';
  cgpa: number;
  nocEligible: boolean;
}
