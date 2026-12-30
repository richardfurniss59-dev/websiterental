// Server-side monthly preview quota engine for WebsiteRental
// Enforces 5 free previews per calendar month in New Zealand time (Pacific/Auckland),
// prevents concurrent last-slot overbooking via SQLite PRIMARY KEY + CHECK constraints,
// excludes spam/tests/repeat requests from the same business, and supports private slot release.

export const MONTHLY_PREVIEW_LIMIT = 5;

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
];

const TEST_EMAIL_DOMAINS = new Set([
  "example.com",
  "example.org",
  "example.net",
  "test.com",
  "test.co.nz",
  "invalid"
]);

const OWNER_TEST_EMAILS = new Set([
  "richard@systemshire.com",
  "richard@websiterental.co.nz",
  "richardfurniss59@gmail.com"
]);

const SPAM_PATTERNS = [
  /\b(viagra|cialis|casino|porn|escort|crypto\s*giveaway|buy\s*followers|seo\s*backlinks|link\s*building\s*service|adult\s*dating|whatsapp\s*group\s*invest)\b/i,
  /telegram\s*@/i
];

const TEST_BUSINESS_PATTERNS = [
  /^(?:\[?test\]?|test\s+business|test\s+co|test\s+company|test\s+client|smoke\s*test|dummy|asdf+|qwerty+)\b/i,
  /\b(test\s+only|test\s+submission|test\s+request|test\s+lead|test\s+preview)\b/i
];

const LEGAL_SUFFIX_RE =
  /\b(limited|ltd|pty|inc|incorporated|llc|co|company|group|holdings|nz|au|uk|services|solutions)\b/g;

export function getNzMonthInfo(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-NZ", {
    timeZone: "Pacific/Auckland",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(now);

  const map = {};
  for (const p of parts) {
    if (p.type !== "literal") map[p.type] = p.value;
  }

  const year = Number(map.year);
  const month = Number(map.month); // 1..12
  const day = Number(map.day); // 1..31

  const monthKey = `${year}-${String(month).padStart(2, "0")}`;
  const dayKey = `${monthKey}-${String(day).padStart(2, "0")}`;
  const monthName = MONTH_NAMES[month - 1];

  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextMonthKey = `${nextYear}-${String(nextMonth).padStart(2, "0")}`;
  const nextMonthName = MONTH_NAMES[nextMonth - 1];

  return {
    year,
    month,
    day,
    dayKey,
    monthKey,
    monthName,
    nextYear,
    nextMonth,
    nextMonthKey,
    nextMonthName,
    timeZone: "Pacific/Auckland"
  };
}

export function formatQuotaOffer(remaining, monthName, nextMonthName) {
  if (remaining > 0) {
    return `Five free previews each month. ${remaining} left in ${monthName}.`;
  }
  return `This month's free previews are taken. Join the list for ${nextMonthName}.`;
}

export function normalizeBusinessKey(name) {
  const raw = String(name || "")
    .toLowerCase()
    .replace(/&/g, " and ");
  const stripped = raw
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(LEGAL_SUFFIX_RE, " ")
    .replace(/\s+/g, "");
  if (stripped.length >= 2) return stripped.slice(0, 80);
  return raw.replace(/[^a-z0-9]/g, "").slice(0, 80);
}

export function normalizePhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length < 7) return "";
  return digits.length > 8 ? digits.slice(-8) : digits;
}

export function detectSpam({ company_fax, business_name, contact_name, notes, current_tools }) {
  if (String(company_fax || "").trim()) {
    return { isSpam: true, reason: "honeypot" };
  }
  const combined = `${business_name || ""} ${contact_name || ""} ${notes || ""} ${current_tools || ""}`;
  const urlMatches = combined.match(/https?:\/\/|www\./gi);
  if (urlMatches && urlMatches.length >= 3) {
    return { isSpam: true, reason: "link_flood" };
  }
  for (const re of SPAM_PATTERNS) {
    if (re.test(combined)) {
      return { isSpam: true, reason: "spam_keyword" };
    }
  }
  return { isSpam: false, reason: "" };
}

export function detectTestSubmission({ is_test, business_name, contact_name, email, notes }, request) {
  if (is_test === true || is_test === "true" || is_test === 1 || is_test === "1") {
    return { isTest: true, reason: "explicit_flag" };
  }
  if (request) {
    const headerTest = request.headers.get("x-test-mode");
    if (headerTest === "1" || headerTest === "true") {
      return { isTest: true, reason: "test_header" };
    }
    try {
      const u = new URL(request.url);
      if (u.searchParams.get("test") === "1" || u.searchParams.get("test") === "true") {
        return { isTest: true, reason: "test_query" };
      }
    } catch {
      // ignore invalid URL
    }
  }

  const normEmail = String(email || "").trim().toLowerCase();
  if (normEmail) {
    if (OWNER_TEST_EMAILS.has(normEmail)) {
      return { isTest: true, reason: "owner_email" };
    }
    const domain = normEmail.split("@")[1] || "";
    if (
      TEST_EMAIL_DOMAINS.has(domain) ||
      domain.endsWith(".example") ||
      domain.endsWith(".test") ||
      domain.endsWith(".invalid")
    ) {
      return { isTest: true, reason: "test_email_domain" };
    }
  }

  const biz = String(business_name || "").trim();
  for (const re of TEST_BUSINESS_PATTERNS) {
    if (re.test(biz)) {
      return { isTest: true, reason: "test_business_name" };
    }
  }

  const contact = String(contact_name || "").trim();
  if (/^test(\s+user|\s+only)?$/i.test(contact)) {
    return { isTest: true, reason: "test_contact_name" };
  }

  if (/^\[?test\]?\b/i.test(String(notes || "").trim())) {
    return { isTest: true, reason: "test_notes" };
  }

  return { isTest: false, reason: "" };
}

export function isPreviewSlotInterest(interest) {
  const norm = String(interest || "website_preview").trim().toLowerCase();
  if (norm === "systemshire_early_access" || norm === "systemshire_interest" || norm === "dashboard_demo") {
    return false;
  }
  return true;
}

export async function getQuotaStatus(db, now = new Date()) {
  const info = getNzMonthInfo(now);
  let used = 0;
  if (db) {
    try {
      const row = await db
        .prepare("SELECT COUNT(*) AS used FROM preview_slots WHERE month_key = ?")
        .bind(info.monthKey)
        .first();
      used = Math.max(0, Math.min(MONTHLY_PREVIEW_LIMIT, Number(row?.used || 0)));
    } catch {
      used = 0;
    }
  }
  const remaining = Math.max(0, MONTHLY_PREVIEW_LIMIT - used);
  const full = remaining === 0;
  return {
    limit: MONTHLY_PREVIEW_LIMIT,
    used,
    remaining,
    full,
    month_key: info.monthKey,
    month_name: info.monthName,
    next_month_key: info.nextMonthKey,
    next_month_name: info.nextMonthName,
    timezone: info.timeZone,
    offer_text: formatQuotaOffer(remaining, info.monthName, info.nextMonthName)
  };
}

export async function findExistingBusinessClaim(db, monthKey, { businessKey, email, phone }) {
  const normEmail = String(email || "").trim().toLowerCase();
  const normPhone = normalizePhone(phone);

  const { results } = await db
    .prepare(
      `SELECT ps.slot_number, ps.ref_code, ps.business_key, l.business_name, l.email, l.phone
       FROM preview_slots ps
       JOIN leads l ON l.id = ps.lead_id
       WHERE ps.month_key = ?`
    )
    .bind(monthKey)
    .all();

  for (const row of results || []) {
    if (businessKey && row.business_key === businessKey) return row;
    if (normEmail && row.email && String(row.email).toLowerCase() === normEmail) return row;
    if (normPhone && row.phone && normalizePhone(row.phone) === normPhone) return row;
  }
  return null;
}

export async function findExistingWaitlistEntry(db, nextMonthKey, { businessKey, email, phone }) {
  const normEmail = String(email || "").trim().toLowerCase();
  const normPhone = normalizePhone(phone);

  const { results } = await db
    .prepare(
      `SELECT ref_code, business_key, business_name, email, phone
       FROM leads
       WHERE quota_month = ? AND slot_status = 'waitlist'`
    )
    .bind(nextMonthKey)
    .all();

  for (const row of results || []) {
    if (businessKey && row.business_key === businessKey) return row;
    if (normEmail && row.email && String(row.email).toLowerCase() === normEmail) return row;
    if (normPhone && row.phone && normalizePhone(row.phone) === normPhone) return row;
  }
  return null;
}

// Atomically attempts to claim one of the 5 slots (1..5) for monthKey.
// Relies on SQLite's PRIMARY KEY (month_key, slot_number), CHECK (slot_number BETWEEN 1 AND 5),
// and UNIQUE (month_key, business_key) so two concurrent requests can never both claim slot 5.
export async function tryClaimPreviewSlot(db, { monthKey, leadId, refCode, businessKey, createdAt }) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await db
      .prepare(
        `INSERT OR IGNORE INTO preview_slots (month_key, slot_number, lead_id, ref_code, business_key, created_at)
         SELECT ?, s.n, ?, ?, ?, ?
         FROM (
           SELECT 1 AS n
           UNION ALL SELECT 2
           UNION ALL SELECT 3
           UNION ALL SELECT 4
           UNION ALL SELECT 5
         ) s
         WHERE NOT EXISTS (
           SELECT 1 FROM preview_slots ps WHERE ps.month_key = ? AND ps.slot_number = s.n
         )
         AND NOT EXISTS (
           SELECT 1 FROM preview_slots ps WHERE ps.month_key = ? AND ps.business_key = ?
         )
         ORDER BY s.n ASC
         LIMIT 1`
      )
      .bind(monthKey, leadId, refCode, businessKey, createdAt, monthKey, monthKey, businessKey)
      .run();

    const changes = Number(res?.meta?.changes || 0);
    if (changes === 1) {
      const slot = await db
        .prepare("SELECT slot_number FROM preview_slots WHERE lead_id = ?")
        .bind(leadId)
        .first();
      return { claimed: true, duplicate: false, slotNumber: Number(slot?.slot_number || 0) };
    }

    // Check why no row was inserted: duplicate business or month full or race on a specific slot number.
    const dup = await db
      .prepare("SELECT ref_code, slot_number FROM preview_slots WHERE month_key = ? AND business_key = ?")
      .bind(monthKey, businessKey)
      .first();
    if (dup) {
      return { claimed: false, duplicate: true, existingRefCode: dup.ref_code, slotNumber: Number(dup.slot_number) };
    }

    const countRow = await db
      .prepare("SELECT COUNT(*) AS used FROM preview_slots WHERE month_key = ?")
      .bind(monthKey)
      .first();
    if (Number(countRow?.used || 0) >= MONTHLY_PREVIEW_LIMIT) {
      return { claimed: false, duplicate: false, slotNumber: null };
    }
    // Otherwise another concurrent request took the candidate slot_number while another slot is still free; retry.
  }

  return { claimed: false, duplicate: false, slotNumber: null };
}

export async function releaseSlotByRef(db, refCode, reason = "released") {
  const allowedReasons = new Set(["released", "spam", "test"]);
  const nextStatus = allowedReasons.has(reason) ? reason : "released";

  const slot = await db
    .prepare("SELECT month_key, slot_number, lead_id, ref_code FROM preview_slots WHERE ref_code = ?")
    .bind(refCode)
    .first();

  if (!slot) {
    return { released: false, reason: "not_found" };
  }

  await db.batch([
    db.prepare("DELETE FROM preview_slots WHERE ref_code = ?").bind(refCode),
    db
      .prepare("UPDATE leads SET slot_status = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(nextStatus, slot.lead_id)
  ]);

  return {
    released: true,
    month_key: slot.month_key,
    slot_number: Number(slot.slot_number),
    lead_id: Number(slot.lead_id),
    ref_code: slot.ref_code,
    new_status: nextStatus
  };
}

export async function releaseSlotByLeadId(db, leadId, reason = "released") {
  const allowedReasons = new Set(["released", "spam", "test"]);
  const nextStatus = allowedReasons.has(reason) ? reason : "released";

  const slot = await db
    .prepare("SELECT month_key, slot_number, lead_id, ref_code FROM preview_slots WHERE lead_id = ?")
    .bind(leadId)
    .first();

  if (!slot) {
    return { released: false, reason: "not_found" };
  }

  await db.batch([
    db.prepare("DELETE FROM preview_slots WHERE lead_id = ?").bind(leadId),
    db
      .prepare("UPDATE leads SET slot_status = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(nextStatus, leadId)
  ]);

  return {
    released: true,
    month_key: slot.month_key,
    slot_number: Number(slot.slot_number),
    lead_id: Number(slot.lead_id),
    ref_code: slot.ref_code,
    new_status: nextStatus
  };
}

export function getReleaseSecret(env) {
  return String(env?.RELEASE_SECRET || env?.ADMIN_TOKEN || env?.ADMIN_PASSCODE || "").trim();
}

export async function signReleaseToken(secret, refCode, monthKey) {
  if (!secret) return "";
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`wr-release-v1:${refCode}:${monthKey}`)
  );
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function verifyReleaseToken(secret, refCode, monthKey, providedSig) {
  if (!secret || !refCode || !monthKey || !providedSig) return false;
  const expected = await signReleaseToken(secret, refCode, monthKey);
  if (expected.length !== providedSig.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ providedSig.charCodeAt(i);
  }
  return diff === 0;
}
