-- 0003_dashboard_and_leads.sql
-- Non-destructive upgrade adding server-side leads capture, client change requests,
-- and site profiles while preserving 100% of existing sites and counts analytics.

CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ref_code TEXT NOT NULL UNIQUE,
  site_id TEXT NOT NULL DEFAULT 'websiterental',
  business_name TEXT NOT NULL,
  contact_name TEXT NOT NULL DEFAULT '',
  vertical TEXT NOT NULL DEFAULT 'trades',
  country TEXT NOT NULL DEFAULT 'NZ',
  currency TEXT NOT NULL DEFAULT 'NZD',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  plan TEXT NOT NULL DEFAULT 'silver',
  current_url TEXT NOT NULL DEFAULT '',
  interest TEXT NOT NULL DEFAULT 'website_preview',
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_leads_site_status ON leads (site_id, status);
CREATE INDEX IF NOT EXISTS idx_leads_created ON leads (created_at DESC);

CREATE TABLE IF NOT EXISTS change_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  site_id TEXT NOT NULL,
  requester_name TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'content',
  title TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  priority TEXT NOT NULL DEFAULT 'normal',
  status TEXT NOT NULL DEFAULT 'open',
  admin_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_change_requests_site_status ON change_requests (site_id, status);

CREATE TABLE IF NOT EXISTS site_profiles (
  site_id TEXT PRIMARY KEY,
  plan_tier TEXT NOT NULL DEFAULT 'Silver',
  vertical TEXT NOT NULL DEFAULT 'trades',
  country TEXT NOT NULL DEFAULT 'NZ',
  monthly_updates_limit INTEGER NOT NULL DEFAULT 3,
  status TEXT NOT NULL DEFAULT 'live',
  systemshire_stage TEXT NOT NULL DEFAULT 'pillar_2',
  notes TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO site_profiles (site_id, plan_tier, vertical, country, monthly_updates_limit, status, systemshire_stage)
VALUES
  ('websiterental', 'Platform', 'general', 'NZ', 10, 'live', 'active_systemshire'),
  ('soccerballs', 'Silver', 'general', 'NZ', 3, 'live', 'pillar_2'),
  ('specialproperty', 'Silver', 'general', 'NZ', 3, 'live', 'pillar_2'),
  ('wwwwhw', 'Silver', 'general', 'INTL', 3, 'live', 'pillar_2'),
  ('courtney', 'Bronze', 'general', 'INTL', 1, 'live', 'pillar_1'),
  ('verdant', 'Silver', 'trades', 'NZ', 3, 'live', 'ready_for_pillar_3'),
  ('verra', 'Silver', 'workshops', 'NZ', 3, 'live', 'ready_for_pillar_3');
