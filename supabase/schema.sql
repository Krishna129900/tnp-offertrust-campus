-- ============================================================
-- TNP OfferTrust on Campus — Supabase PostgreSQL Schema
-- Optional production persistence layer for scaling beyond
-- the hackathon zero-config seeded backend.
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  enrollment_id TEXT UNIQUE NOT NULL,
  branch TEXT NOT NULL CHECK (branch IN ('CSE', 'CSE-DS', 'IT', 'ECE')),
  cgpa NUMERIC(4,2) DEFAULT 8.00,
  noc_eligible BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS companies (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  domain TEXT UNIQUE NOT NULL,
  verified BOOLEAN DEFAULT FALSE,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS offers (
  id TEXT PRIMARY KEY,
  offer_code TEXT UNIQUE NOT NULL,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  student_email TEXT NOT NULL,
  enrollment_id TEXT NOT NULL,
  branch TEXT NOT NULL,
  company_name TEXT NOT NULL,
  company_domain TEXT NOT NULL,
  role TEXT NOT NULL,
  total_ctc NUMERIC(8,2) NOT NULL,
  fixed_ctc NUMERIC(8,2) NOT NULL,
  variable_ctc NUMERIC(8,2) NOT NULL,
  joining_bonus NUMERIC(8,2) DEFAULT 0,
  verification_status TEXT NOT NULL CHECK (verification_status IN ('Verified', 'Pending', 'Rejected', 'Flagged')),
  lifecycle_status TEXT NOT NULL CHECK (lifecycle_status IN ('Offered', 'Accepted', 'Declined', 'Withdrawn', 'Joined')),
  offer_tier TEXT NOT NULL CHECK (offer_tier IN ('Regular', 'Dream', 'Super Dream')),
  fraud_score INTEGER DEFAULT 0 CHECK (fraud_score >= 0 AND fraud_score <= 100),
  fraud_flags JSONB DEFAULT '[]'::jsonb,
  document_hash TEXT NOT NULL,
  issuer_signature TEXT NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL,
  uploaded_at TIMESTAMPTZ NOT NULL,
  verified_at TIMESTAMPTZ,
  verified_by TEXT,
  qr_code_data TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS consent_requests (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  requester_id TEXT NOT NULL,
  requester_name TEXT NOT NULL,
  requester_company TEXT NOT NULL,
  requester_email TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Pending', 'Approved', 'Revoked', 'Expired')),
  fields_requested JSONB NOT NULL DEFAULT '[]'::jsonb,
  fields_approved JSONB NOT NULL DEFAULT '[]'::jsonb,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  approved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS policy_config (
  id INTEGER PRIMARY KEY DEFAULT 1,
  regular_min_ctc NUMERIC(8,2) DEFAULT 0,
  regular_max_ctc NUMERIC(8,2) DEFAULT 6,
  dream_min_ctc NUMERIC(8,2) DEFAULT 6,
  dream_max_ctc NUMERIC(8,2) DEFAULT 12,
  super_dream_min_ctc NUMERIC(8,2) DEFAULT 12,
  one_student_one_dream BOOLEAN DEFAULT TRUE,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS policy_violations (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  student_name TEXT NOT NULL,
  branch TEXT,
  type TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Active', 'Waiver Approved', 'Warning Sent', 'Resolved')),
  related_offer_ids JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ,
  resolved_by TEXT
);

CREATE TABLE IF NOT EXISTS fraud_reports (
  id TEXT PRIMARY KEY,
  reported_by TEXT NOT NULL,
  reported_by_role TEXT NOT NULL,
  target_offer_id TEXT NOT NULL,
  target_student_name TEXT NOT NULL,
  evidence TEXT NOT NULL,
  ai_forensic_summary TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Reported', 'Under Investigation', 'Blacklisted', 'Dismissed')),
  resolution TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS blacklist_appeals (
  id TEXT PRIMARY KEY,
  entity_id TEXT NOT NULL,
  entity_name TEXT NOT NULL,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('Student', 'HR', 'Company')),
  reason TEXT NOT NULL,
  counter_evidence TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Under Review', 'Upheld', 'Reinstated')),
  decision_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS helpdesk_tickets (
  id TEXT PRIMARY KEY,
  created_by TEXT NOT NULL,
  created_by_role TEXT NOT NULL,
  subject TEXT NOT NULL,
  ai_summary TEXT NOT NULL,
  chat_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL CHECK (status IN ('Open', 'In Progress', 'Resolved')),
  priority TEXT NOT NULL CHECK (priority IN ('Low', 'Medium', 'High')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS audit_trail (
  id TEXT PRIMARY KEY,
  block_index INTEGER UNIQUE NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  performed_by TEXT NOT NULL,
  performed_by_role TEXT NOT NULL,
  details TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL,
  record_hash TEXT NOT NULL,
  prev_hash TEXT NOT NULL
);
