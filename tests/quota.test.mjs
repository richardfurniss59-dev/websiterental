import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { handleFetch } from "../site/src/handler.js";
import { getNzMonthInfo } from "../site/src/quota.js";

const REPO_ROOT = path.resolve(import.meta.dirname, "..");
const PUBLIC_DIR = path.join(REPO_ROOT, "site", "public");

// Minimal Cloudflare D1 adapter backed by real SQLite (node:sqlite)
function createSqliteD1() {
  const sqlite = new DatabaseSync(":memory:");
  // Create base counts table (from initial portal schema) + migrations 0003 & 0004
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS counts (
      site TEXT NOT NULL,
      day TEXT NOT NULL,
      kind TEXT NOT NULL,
      key TEXT NOT NULL DEFAULT '',
      n INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (site, day, kind, key)
    );
  `);
  sqlite.exec(fs.readFileSync(path.join(REPO_ROOT, "migrations", "0003_dashboard_and_leads.sql"), "utf8"));
  sqlite.exec(fs.readFileSync(path.join(REPO_ROOT, "migrations", "0004_preview_quota.sql"), "utf8"));

  function makeStatement(sql, params = []) {
    return {
      _sql: sql,
      _params: params,
      bind(...args) {
        return makeStatement(sql, args);
      },
      async first() {
        const stmt = sqlite.prepare(sql);
        const row = stmt.get(...params);
        return row === undefined ? null : row;
      },
      async all() {
        const stmt = sqlite.prepare(sql);
        return { results: stmt.all(...params) };
      },
      async run() {
        const stmt = sqlite.prepare(sql);
        const info = stmt.run(...params);
        return {
          success: true,
          meta: {
            changes: Number(info.changes || 0),
            last_row_id: Number(info.lastInsertRowid || 0)
          }
        };
      }
    };
  }

  return {
    sqlite,
    prepare(sql) {
      return makeStatement(sql);
    },
    async batch(statements) {
      sqlite.exec("BEGIN");
      try {
        const out = [];
        for (const st of statements) {
          out.push(await st.run());
        }
        sqlite.exec("COMMIT");
        return out;
      } catch (err) {
        sqlite.exec("ROLLBACK");
        throw err;
      }
    }
  };
}

function createAssetsFetcher() {
  return {
    async fetch(req) {
      const u = new URL(req.url);
      let filePath = path.join(PUBLIC_DIR, decodeURIComponent(u.pathname));
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        return new Response("Not Found", { status: 404 });
      }
      const ext = path.extname(filePath).toLowerCase();
      const ct =
        ext === ".html"
          ? "text/html; charset=utf-8"
          : ext === ".js"
          ? "text/javascript; charset=utf-8"
          : ext === ".css"
          ? "text/css; charset=utf-8"
          : ext === ".svg"
          ? "image/svg+xml"
          : "application/octet-stream";
      return new Response(fs.readFileSync(filePath), {
        status: 200,
        headers: { "Content-Type": ct }
      });
    }
  };
}

function makeHarness(initialDateIso = "2026-12-29T12:00:00Z") {
  const db = createSqliteD1();
  const sentEmails = [];
  let currentNow = new Date(initialDateIso);
  const env = {
    DB: db,
    ASSETS: createAssetsFetcher(),
    RELEASE_SECRET: "test-private-release-secret-2026"
  };

  async function request(pathname, { method = "GET", body, headers = {} } = {}) {
    const reqInit = { method, headers: { ...headers } };
    if (body !== undefined) {
      if (typeof body === "string" || body instanceof FormData || body instanceof URLSearchParams) {
        reqInit.body = body;
      } else {
        reqInit.headers["Content-Type"] = "application/json";
        reqInit.body = JSON.stringify(body);
      }
    }
    const req = new Request(`https://websiterental.co.nz${pathname}`, reqInit);
    return handleFetch(req, env, {
      now: () => currentNow,
      sendEmail: async (_env, msg) => {
        sentEmails.push(msg);
        return { sent: true };
      }
    });
  }

  return {
    db,
    sentEmails,
    request,
    setNow(iso) {
      currentNow = new Date(iso);
    }
  };
}

test("1. Initial quota + SSR HTML + 1..4 real requests + spam/test/duplicate exclusion", async () => {
  const h = makeHarness("2026-12-20T00:00:00Z"); // 20 Dec 2026 NZDT

  // Check initial quota endpoint
  const q0 = await (await h.request("/api/preview-quota")).json();
  assert.equal(q0.remaining, 5);
  assert.equal(q0.month_name, "December");
  assert.equal(q0.offer_text, "Five free previews each month. 5 left in December.");

  // Check SSR HTML reflects true server-counted text
  const homeHtml = await (await h.request("/")).text();
  assert.match(homeHtml, /Five free previews each month\. 5 left in December\./);
  assert.doesNotMatch(homeHtml, /Transparent Loss-Leader Pricing/i);
  assert.match(homeHtml, /Simple, clear pricing/);

  // Claim places 1..4 from 4 distinct businesses (with optional current_tools answer)
  const businesses = [
    { business_name: "Waikato Plumbing Ltd", email: "dave@waikatoplumbing.co.nz", phone: "+64 21 111 2222", current_tools: "Paper job cards and Xero" },
    { business_name: "Bay Auto Diesel", email: "sarah@bayautodiesel.co.nz", phone: "+64 21 333 4444", current_tools: "Google Calendar & spreadsheets" },
    { business_name: "Taranaki Plant Hire", email: "mike@taranakiplanthire.co.nz", phone: "+64 21 555 6666", current_tools: "Whiteboard in the depot" },
    { business_name: "Otago Electrical", email: "kate@otagoelectrical.co.nz", phone: "+64 21 777 8888", current_tools: "Tradify" }
  ];

  for (let i = 0; i < businesses.length; i++) {
    const res = await h.request("/api/enquiry", {
      method: "POST",
      body: { ...businesses[i], vertical: "trades", country: "New Zealand", interest: "website_preview" }
    });
    assert.equal(res.status, 201);
    const data = await res.json();
    assert.equal(data.slot_status, "claimed");
    assert.equal(data.slot_number, i + 1);
    assert.equal(data.quota.remaining, 5 - (i + 1));
    assert.equal(data.alert_emailed, true);
  }
  assert.equal(h.sentEmails.length, 4);
  assert.match(h.sentEmails[0].text, /Current Tools:\s+Paper job cards and Xero/);

  // Verify spam (honeypot) does NOT use up the last place
  const honeypotRes = await (
    await h.request("/api/enquiry", {
      method: "POST",
      body: { business_name: "Bot Co", email: "bot@spamsite.org", company_fax: "555-SPAM" }
    })
  ).json();
  assert.equal(honeypotRes.slot_status, "spam");
  assert.equal(honeypotRes.quota.remaining, 1);
  assert.equal(h.sentEmails.length, 4); // no alert email for spam

  // Verify spam (keyword/link flood) does NOT use up a place
  const linkSpamRes = await (
    await h.request("/api/enquiry", {
      method: "POST",
      body: {
        business_name: "SEO Agency",
        email: "seo@promo.biz",
        notes: "Buy SEO backlinks at https://a.co https://b.co https://c.co"
      }
    })
  ).json();
  assert.equal(linkSpamRes.slot_status, "spam");
  assert.equal(linkSpamRes.quota.remaining, 1);
  assert.equal(h.sentEmails.length, 4);

  // Verify test submissions do NOT use up a place
  for (const testPayload of [
    { business_name: "Test Plumbing Ltd", email: "real@plumbing.co.nz" },
    { business_name: "Canterbury Roofing", email: "hello@example.com" },
    { business_name: "Nelson Marine", email: "richard@systemshire.com" },
    { business_name: "Marlborough Hire", email: "richard@websiterental.co.nz" },
    { business_name: "Southland Cranes", email: "ops@southlandcranes.co.nz", is_test: true }
  ]) {
    const tRes = await (await h.request("/api/enquiry", { method: "POST", body: testPayload })).json();
    assert.equal(tRes.slot_status, "test");
    assert.equal(tRes.quota.remaining, 1);
  }

  // Verify repeat requests from the same business (legal suffix variant, same email, or local phone format) do NOT use up a place
  const dupName = await (
    await h.request("/api/enquiry", {
      method: "POST",
      body: { business_name: "Waikato Plumbing", email: "office@waikatoplumbing.co.nz" }
    })
  ).json();
  assert.equal(dupName.slot_status, "duplicate");
  assert.equal(dupName.quota.remaining, 1);

  const dupPhone = await (
    await h.request("/api/enquiry", {
      method: "POST",
      body: { business_name: "Totally Different Label", email: "alt@other.co.nz", phone: "021 111 2222" }
    })
  ).json();
  assert.equal(dupPhone.slot_status, "duplicate");
  assert.equal(dupPhone.quota.remaining, 1);

  // Verify SystemsHire "Be first in line" enquiry does NOT consume a free website preview place
  const shRes = await (
    await h.request("/api/enquiry", {
      method: "POST",
      body: {
        business_name: "Hawkes Bay Civil",
        email: "ops@hbcivil.co.nz",
        interest: "systemshire_early_access",
        current_tools: "Excel timesheets"
      }
    })
  ).json();
  assert.equal(shRes.slot_status, "none");
  assert.equal(shRes.quota.remaining, 1);
});

test("2. Concurrent 5th and 6th requests: strictly one wins slot 5, other joins next-month list, site switches everywhere", async () => {
  const h = makeHarness("2026-12-28T01:00:00Z"); // 28 Dec 2026 NZDT

  // Fill first 4 places
  for (let i = 1; i <= 4; i++) {
    const r = await (
      await h.request("/api/enquiry", {
        method: "POST",
        body: { business_name: `Operator ${i} Trades`, email: `owner${i}@operator${i}.co.nz` }
      })
    ).json();
    assert.equal(r.slot_status, "claimed");
    assert.equal(r.slot_number, i);
  }

  // Fire 5th and 6th requests simultaneously!
  const [resA, resB] = await Promise.all([
    h.request("/api/enquiry", {
      method: "POST",
      body: { business_name: "Fifth Business Electrical", email: "fifth@biz5.co.nz", current_tools: "ServiceM8" }
    }),
    h.request("/api/enquiry", {
      method: "POST",
      body: { business_name: "Sixth Business Hire", email: "sixth@biz6.co.nz", current_tools: "Spreadsheets" }
    })
  ]);

  const dataA = await resA.json();
  const dataB = await resB.json();
  const statuses = [dataA.slot_status, dataB.slot_status].sort();
  assert.deepEqual(statuses, ["claimed", "waitlist"]);

  const winner = dataA.slot_status === "claimed" ? dataA : dataB;
  const waiter = dataA.slot_status === "waitlist" ? dataA : dataB;

  assert.equal(winner.slot_number, 5);
  assert.equal(winner.quota.remaining, 0);
  assert.equal(winner.quota.full, true);
  assert.equal(winner.quota.offer_text, "This month's free previews are taken. Join the list for January.");

  assert.equal(waiter.waitlist_month, "January");
  assert.equal(waiter.quota.remaining, 0);
  assert.equal(waiter.quota.offer_text, "This month's free previews are taken. Join the list for January.");

  // Confirm DB strictly holds 5 slots for 2026-12
  const slotCount = await h.db.prepare("SELECT COUNT(*) AS n FROM preview_slots WHERE month_key = '2026-12'").first();
  assert.equal(slotCount.n, 5);

  // Confirm SSR HTML across ALL pages automatically displays the full waitlist text
  for (const pagePath of ["/", "/industries", "/dashboard", "/plans", "/contact", "/privacy"]) {
    const html = await (await h.request(pagePath)).text();
    assert.match(
      html,
      /This month&#39;s free previews are taken\. Join the list for January\./,
      `Expected full waitlist text on ${pagePath}`
    );
  }

  // Confirm 7th sequential request still works and lands on January waitlist
  const res7 = await (
    await h.request("/api/enquiry", {
      method: "POST",
      body: { business_name: "Seventh Marine Workshop", email: "seven@marine7.co.nz" }
    })
  ).json();
  assert.equal(res7.slot_status, "waitlist");
  assert.equal(res7.waitlist_month, "January");
  assert.equal(res7.quota.remaining, 0);
});

test("3. Private release flow frees the place immediately and protects against GET prefetch / invalid sig", async () => {
  const h = makeHarness("2026-12-28T01:00:00Z");

  // Fill all 5 places
  for (let i = 1; i <= 5; i++) {
    await h.request("/api/enquiry", {
      method: "POST",
      body: { business_name: `Kiwi Trade ${i}`, email: `owner${i}@kiwitrade${i}.co.nz` }
    });
  }

  const qFull = await (await h.request("/api/preview-quota")).json();
  assert.equal(qFull.remaining, 0);

  // Extract signed release URL from the 5th alert email
  const fifthEmail = h.sentEmails[4].text;
  const urlMatch = fifthEmail.match(/https:\/\/websiterental\.co\.nz(\/api\/release\?[^\s]+)/);
  assert.ok(urlMatch, "Expected signed private release link in alert email");
  const releasePath = urlMatch[1];

  // Tampered signature must be rejected (403)
  const badRes = await h.request(releasePath.replace(/sig=[a-f0-9]+/, "sig=" + "0".repeat(64)));
  assert.equal(badRes.status, 403);

  // GET shows confirmation page without releasing (safe against email prefetchers)
  const getRes = await h.request(releasePath);
  assert.equal(getRes.status, 200);
  const getHtml = await getRes.text();
  assert.match(getHtml, /Confirm — Release This Place/);
  const qStillFull = await (await h.request("/api/preview-quota")).json();
  assert.equal(qStillFull.remaining, 0);

  // POST releases the slot
  const parsed = new URL(`https://websiterental.co.nz${releasePath}`);
  const fd = new URLSearchParams({
    ref: parsed.searchParams.get("ref"),
    m: parsed.searchParams.get("m"),
    sig: parsed.searchParams.get("sig"),
    reason: "released"
  });
  const postRes = await h.request("/api/release", {
    method: "POST",
    body: fd,
    headers: { "Content-Type": "application/x-www-form-urlencoded" }
  });
  assert.equal(postRes.status, 200);
  const postHtml = await postRes.text();
  assert.match(postHtml, /Five free previews each month\. 1 left in December\./);

  const qAfterRelease = await (await h.request("/api/preview-quota")).json();
  assert.equal(qAfterRelease.remaining, 1);
  assert.equal(qAfterRelease.full, false);

  // New real request can now claim the released 5th place
  const reclaim = await (
    await h.request("/api/enquiry", {
      method: "POST",
      body: { business_name: "Replacement Builders", email: "build@replacement.co.nz" }
    })
  ).json();
  assert.equal(reclaim.slot_status, "claimed");
  assert.equal(reclaim.slot_number, 5);
  assert.equal(reclaim.quota.remaining, 0);
});

test("4. Automatic monthly reset on the 1st of each month in New Zealand time (NZDT + NZST boundaries)", async () => {
  const h = makeHarness("2026-12-31T10:59:59Z"); // 2026-12-31 23:59:59 NZDT (1 second before Jan 1 NZ!)

  // Fill all 5 places in December
  for (let i = 1; i <= 5; i++) {
    await h.request("/api/enquiry", {
      method: "POST",
      body: { business_name: `Dec Biz ${i}`, email: `dec${i}@biz${i}.co.nz` }
    });
  }

  // Still 23:59:59 NZDT on Dec 31 -> full in December, waitlist for January
  const beforeMidnight = await (await h.request("/api/preview-quota")).json();
  assert.equal(beforeMidnight.month_key, "2026-12");
  assert.equal(beforeMidnight.remaining, 0);
  assert.equal(beforeMidnight.offer_text, "This month's free previews are taken. Join the list for January.");

  // Advance 1 second to 2026-12-31T11:00:00Z = 2027-01-01 00:00:00 NZDT!
  h.setNow("2026-12-31T11:00:00Z");
  const atMidnight = await (await h.request("/api/preview-quota")).json();
  assert.equal(atMidnight.month_key, "2027-01");
  assert.equal(atMidnight.month_name, "January");
  assert.equal(atMidnight.next_month_name, "February");
  assert.equal(atMidnight.remaining, 5);
  assert.equal(atMidnight.full, false);
  assert.equal(atMidnight.offer_text, "Five free previews each month. 5 left in January.");

  // Verify SSR HTML on / also reset automatically
  const janHtml = await (await h.request("/")).text();
  assert.match(janHtml, /Five free previews each month\. 5 left in January\./);

  // First request in January claims slot 1 of 2027-01 -> 4 left in January
  const janReq = await (
    await h.request("/api/enquiry", {
      method: "POST",
      body: { business_name: "New Year Hire Co", email: "hi@newyearhire.co.nz" }
    })
  ).json();
  assert.equal(janReq.slot_status, "claimed");
  assert.equal(janReq.slot_number, 1);
  assert.equal(janReq.quota.remaining, 4);
  assert.equal(janReq.quota.offer_text, "Five free previews each month. 4 left in January.");

  // Also verify winter NZST (UTC+12) boundary: June 30 23:59:59 NZST vs July 1 00:00:00 NZST
  const juneEnd = getNzMonthInfo(new Date("2026-06-30T11:59:59Z"));
  const julyStart = getNzMonthInfo(new Date("2026-06-30T12:00:00Z"));
  assert.equal(juneEnd.monthKey, "2026-06");
  assert.equal(juneEnd.monthName, "June");
  assert.equal(julyStart.monthKey, "2026-07");
  assert.equal(julyStart.monthName, "July");
});
