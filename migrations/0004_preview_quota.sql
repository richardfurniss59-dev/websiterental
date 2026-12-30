-- 0004_preview_quota.sql
-- Adds server-enforced monthly 5-slot free preview quota, duplicate/test/spam tracking,
-- private slot release support, and the optional current tools question on leads.

ALTER TABLE leads ADD COLUMN current_tools TEXT NOT NULL DEFAULT '';
ALTER TABLE leads ADD COLUMN quota_month TEXT NOT NULL DEFAULT '';
ALTER TABLE leads ADD COLUMN slot_status TEXT NOT NULL DEFAULT 'none';
ALTER TABLE leads ADD COLUMN business_key TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS preview_slots (
  month_key TEXT NOT NULL,
  slot_number INTEGER NOT NULL CHECK (slot_number >= 1 AND slot_number <= 5),
  lead_id INTEGER NOT NULL UNIQUE,
  ref_code TEXT NOT NULL UNIQUE,
  business_key TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (month_key, slot_number),
  UNIQUE (month_key, business_key)
);

CREATE INDEX IF NOT EXISTS idx_preview_slots_month ON preview_slots (month_key);
CREATE INDEX IF NOT EXISTS idx_leads_quota_month ON leads (quota_month, slot_status);
CREATE INDEX IF NOT EXISTS idx_leads_business_key ON leads (business_key);
