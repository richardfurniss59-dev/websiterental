// WebsiteRental — by SystemsHire (websiterental-site HTTP handler)
// Serves static assets with live server-counted quota injection, clean routes, SEO files,
// D1-backed /api/preview-quota, race-safe /api/enquiry capture, private /api/release,
// and instant Cloudflare Email Routing alerts to richardfurniss59@gmail.com.

import {
  MONTHLY_PREVIEW_LIMIT,
  detectSpam,
  detectTestSubmission,
  findExistingBusinessClaim,
  findExistingWaitlistEntry,
  getNzMonthInfo,
  getQuotaStatus,
  getReleaseSecret,
  isPreviewSlotInterest,
  normalizeBusinessKey,
  releaseSlotByRef,
  signReleaseToken,
  tryClaimPreviewSlot,
  verifyReleaseToken
} from "./quota.js";

export const ALERT_FROM = "alerts@websiterental.co.nz";
export const ALERT_RECIPIENTS = ["richard@systemshire.com", "richardfurniss59@gmail.com"];
export const ALERT_TO = "richard@systemshire.com";

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "SAMEORIGIN",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()"
};

const ROBOTS = `User-agent: *
Allow: /
Sitemap: https://websiterental.co.nz/sitemap.xml
`;

const SITEMAP = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://websiterental.co.nz/</loc></url>
  <url><loc>https://websiterental.co.nz/industries</loc></url>
  <url><loc>https://websiterental.co.nz/dashboard</loc></url>
  <url><loc>https://websiterental.co.nz/plans</loc></url>
  <url><loc>https://websiterental.co.nz/contact</loc></url>
  <url><loc>https://websiterental.co.nz/privacy</loc></url>
</urlset>`;

const CLEAN_ROUTES = {
  "/": "/index.html",
  "/industries": "/industries.html",
  "/dashboard": "/dashboard.html",
  "/plans": "/plans.html",
  "/contact": "/contact.html",
  "/privacy": "/privacy.html"
};

const LEGACY_REDIRECTS = {
  "/examples": "/industries",
  "/examples.html": "/industries",
  "/why-local": "/industries",
  "/why-local.html": "/industries",
  "/business-intelligence": "/dashboard",
  "/business-intelligence.html": "/dashboard",
  "/index.html": "/"
};

function escHtml(v) {
  return String(v ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function cleanStr(v, max = 200) {
  return String(v ?? "").trim().replace(/\s+/g, " ").slice(0, max);
}

export function cleanHeader(v) {
  return String(v ?? "").replace(/[\r\n]+/g, " ").trim();
}

function makeRefCode(now = new Date()) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  let suffix = "";
  for (let i = 0; i < 4; i++) suffix += chars[bytes[i] % chars.length];
  const yr = now.getUTCFullYear();
  return `WR-${yr}-${suffix}`;
}

function jsonReply(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...SECURITY_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

function privateHtmlPage(title, bodyHtml, status = 200) {
  const doc = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <title>${escHtml(title)} | WebsiteRental</title>
  <style>
    body{margin:0;background:#0E221B;color:#F5F2EB;font:15px/1.6 system-ui,-apple-system,sans-serif;padding:36px 18px}
    .card{max-width:540px;margin:0 auto;background:#153127;border:1px solid rgba(245,242,235,.16);border-radius:16px;padding:28px}
    h1{font-family:Georgia,serif;margin:0 0 10px;font-size:26px}
    p{color:#B8C7BF;margin:0 0 16px}
    .meta{background:#0E221B;border:1px solid rgba(245,242,235,.12);border-radius:10px;padding:14px;margin:16px 0;font-size:14px}
    label{display:block;font-size:13px;color:#B8C7BF;margin-bottom:6px}
    select{width:100%;padding:10px 12px;border-radius:8px;border:1px solid rgba(245,242,235,.22);background:#0E221B;color:#F5F2EB;font:inherit;margin-bottom:16px}
    .btn{display:inline-block;background:#C99335;color:#0B1914;border:0;border-radius:999px;padding:11px 20px;font-weight:700;font-size:14px;cursor:pointer;text-decoration:none}
    .btn-ghost{background:transparent;color:#F5F2EB;border:1px solid rgba(245,242,235,.25);margin-left:8px}
  </style>
</head>
<body><div class="card">${bodyHtml}</div></body>
</html>`;
  return new Response(doc, {
    status,
    headers: {
      ...SECURITY_HEADERS,
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow"
    }
  });
}

async function handlePrivateRelease(request, env, url, now) {
  const secret = getReleaseSecret(env);
  if (!secret) {
    return privateHtmlPage(
      "Release Link Unavailable",
      `<h1>Direct release link not configured</h1>
       <p>To release a preview place privately, sign in to the Admin Command Centre.</p>
       <a class="btn" href="https://portal.websiterental.co.nz/admin">Open Admin Command Centre →</a>`,
      503
    );
  }

  if (request.method === "GET") {
    const ref = cleanStr(url.searchParams.get("ref"), 40);
    const monthKey = cleanStr(url.searchParams.get("m"), 20);
    const sig = cleanStr(url.searchParams.get("sig"), 128);

    const valid = await verifyReleaseToken(secret, ref, monthKey, sig);
    if (!valid) {
      return privateHtmlPage(
        "Invalid Release Link",
        `<h1>Invalid or expired release link</h1>
         <p>This private release link could not be verified. You can manage preview places directly in your Admin Command Centre.</p>
         <a class="btn" href="https://portal.websiterental.co.nz/admin">Open Admin Command Centre →</a>`,
        403
      );
    }

    const row = await env.DB
      .prepare(
        `SELECT ps.slot_number, ps.month_key, l.business_name, l.contact_name, l.email, l.ref_code
         FROM preview_slots ps
         JOIN leads l ON l.id = ps.lead_id
         WHERE ps.ref_code = ?`
      )
      .bind(ref)
      .first();

    const quota = await getQuotaStatus(env.DB, now);
    if (!row) {
      return privateHtmlPage(
        "Place Already Released",
        `<h1>This place is no longer held</h1>
         <p>Reference <strong>${escHtml(ref)}</strong> is not currently holding a monthly preview place.</p>
         <div class="meta"><strong>Current live status:</strong> ${escHtml(quota.offer_text)}</div>
         <a class="btn" href="https://portal.websiterental.co.nz/admin">Open Admin Command Centre →</a>`
      );
    }

    return privateHtmlPage(
      "Release Preview Place",
      `<h1>Release preview place?</h1>
       <p>Confirm below to free this monthly preview place immediately so another business can claim it.</p>
       <div class="meta">
         <div><strong>Ref:</strong> ${escHtml(row.ref_code)}</div>
         <div><strong>Business:</strong> ${escHtml(row.business_name)}</div>
         <div><strong>Contact:</strong> ${escHtml(row.contact_name || "(not provided)")} ${row.email ? `· ${escHtml(row.email)}` : ""}</div>
         <div><strong>Holding:</strong> Place ${escHtml(row.slot_number)} of ${MONTHLY_PREVIEW_LIMIT} (${escHtml(row.month_key)})</div>
       </div>
       <form method="post" action="/api/release">
         <input type="hidden" name="ref" value="${escHtml(ref)}">
         <input type="hidden" name="m" value="${escHtml(monthKey)}">
         <input type="hidden" name="sig" value="${escHtml(sig)}">
         <label for="reason">Reason for releasing</label>
         <select id="reason" name="reason">
           <option value="released">Cancelled / not proceeding (free up place)</option>
           <option value="test">Test submission (do not count)</option>
           <option value="spam">Spam (do not count)</option>
         </select>
         <button class="btn" type="submit">Confirm — Release This Place</button>
         <a class="btn btn-ghost" href="https://portal.websiterental.co.nz/admin">Admin Portal</a>
       </form>`
    );
  }

  if (request.method === "POST") {
    const fd = await request.formData();
    const ref = cleanStr(fd.get("ref"), 40);
    const monthKey = cleanStr(fd.get("m"), 20);
    const sig = cleanStr(fd.get("sig"), 128);
    const reason = cleanStr(fd.get("reason") || "released", 20).toLowerCase();

    const valid = await verifyReleaseToken(secret, ref, monthKey, sig);
    if (!valid) {
      return privateHtmlPage(
        "Invalid Release Link",
        `<h1>Verification failed</h1><p>This release link is invalid.</p>`,
        403
      );
    }

    const result = await releaseSlotByRef(env.DB, ref, reason);
    const quota = await getQuotaStatus(env.DB, now);
    if (!result.released) {
      return privateHtmlPage(
        "Place Already Released",
        `<h1>Already released</h1>
         <p>Reference <strong>${escHtml(ref)}</strong> was already free.</p>
         <div class="meta"><strong>Current live status:</strong> ${escHtml(quota.offer_text)}</div>
         <a class="btn" href="https://portal.websiterental.co.nz/admin">Open Admin Command Centre →</a>`
      );
    }

    return privateHtmlPage(
      "Place Released",
      `<h1>Preview place released</h1>
       <p>Reference <strong>${escHtml(ref)}</strong> has been marked <strong>${escHtml(result.new_status)}</strong> and its place is now open again.</p>
       <div class="meta"><strong>Updated live status:</strong> ${escHtml(quota.offer_text)}</div>
       <a class="btn" href="https://portal.websiterental.co.nz/admin">Open Admin Command Centre →</a>`
    );
  }

  return jsonReply({ ok: false, error: "Method not allowed" }, 405);
}

async function handleEnquiry(request, env, url, { sendEmail, now }) {
  if (request.method === "GET") {
    const quota = await getQuotaStatus(env.DB, now);
    return jsonReply({
      ok: true,
      endpoint: "/api/enquiry",
      accepts: "POST",
      service: "websiterental-site",
      quota
    });
  }
  if (request.method !== "POST") {
    return jsonReply({ ok: false, error: "Method not allowed" }, 405);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonReply({ ok: false, error: "Invalid JSON payload" }, 400);
  }

  const monthInfo = getNzMonthInfo(now);
  const nowIso = now.toISOString();

  // 1. Spam filter (honeypot + link flood / spam keywords) — never consumes a place
  const spamCheck = detectSpam({
    company_fax: body?.company_fax,
    business_name: body?.business_name,
    contact_name: body?.contact_name,
    notes: body?.notes,
    current_tools: body?.current_tools
  });
  if (spamCheck.isSpam) {
    const fakeRef = makeRefCode(now);
    const quota = await getQuotaStatus(env.DB, now);
    if (spamCheck.reason !== "honeypot" && env.DB) {
      try {
        await env.DB.prepare(
          `INSERT INTO leads (
            ref_code, site_id, business_name, contact_name, vertical, country,
            currency, phone, email, plan, current_url, interest, notes, current_tools,
            quota_month, slot_status, business_key, status, created_at, updated_at
          ) VALUES (?, 'websiterental', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'spam', ?, 'archived', ?, ?)`
        )
          .bind(
            fakeRef,
            cleanStr(body?.business_name || "(spam)", 140),
            cleanStr(body?.contact_name, 120),
            cleanStr(body?.vertical || "trades", 40).toLowerCase(),
            cleanStr(body?.country || "NZ", 60),
            cleanStr(body?.currency || "NZD", 10).toUpperCase(),
            cleanStr(body?.phone, 50),
            cleanStr(body?.email, 160).toLowerCase(),
            cleanStr(body?.plan || "silver", 40).toLowerCase(),
            cleanStr(body?.current_url, 240),
            cleanStr(body?.interest || "website_preview", 60),
            cleanStr(body?.notes, 1500),
            cleanStr(body?.current_tools, 400),
            monthInfo.monthKey,
            normalizeBusinessKey(body?.business_name || ""),
            nowIso,
            nowIso
          )
          .run();
      } catch {
        // Ignore spam insert error
      }
    }
    return jsonReply(
      {
        ok: true,
        ref_code: fakeRef,
        slot_status: "spam",
        quota,
        message: "Preview request received."
      },
      201
    );
  }

  const business_name = cleanStr(body?.business_name, 140);
  const contact_name = cleanStr(body?.contact_name, 120);
  const vertical = cleanStr(body?.vertical || "trades", 40).toLowerCase();
  const country = cleanStr(body?.country || "NZ", 60);
  const currency = cleanStr(body?.currency || "NZD", 10).toUpperCase();
  const phone = cleanStr(body?.phone, 50);
  const email = cleanStr(body?.email, 160).toLowerCase();
  const plan = cleanStr(body?.plan || "silver", 40).toLowerCase();
  const current_url = cleanStr(body?.current_url, 240);
  const interest = cleanStr(body?.interest || "website_preview", 60).toLowerCase();
  const notes = cleanStr(body?.notes, 1500);
  const current_tools = cleanStr(body?.current_tools, 400);

  if (!business_name) {
    return jsonReply({ ok: false, error: "Please enter your business name." }, 400);
  }
  if (!email && !phone) {
    return jsonReply(
      { ok: false, error: "Please enter an email address or phone number so we can send your private preview link." },
      400
    );
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonReply({ ok: false, error: "Please enter a valid email address." }, 400);
  }

  const ref_code = makeRefCode(now);
  const business_key = normalizeBusinessKey(business_name);

  // 2. Test submissions — logged for inspection, never consume a monthly preview place
  const testCheck = detectTestSubmission(
    { is_test: body?.is_test, business_name, contact_name, email, notes },
    request
  );
  if (testCheck.isTest) {
    try {
      await env.DB.prepare(
        `INSERT INTO leads (
          ref_code, site_id, business_name, contact_name, vertical, country,
          currency, phone, email, plan, current_url, interest, notes, current_tools,
          quota_month, slot_status, business_key, status, created_at, updated_at
        ) VALUES (?, 'websiterental', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'test', ?, 'archived', ?, ?)`
      )
        .bind(
          ref_code,
          business_name,
          contact_name,
          vertical,
          country,
          currency,
          phone,
          email,
          plan,
          current_url,
          interest,
          notes,
          current_tools,
          monthInfo.monthKey,
          business_key,
          nowIso,
          nowIso
        )
        .run();
    } catch {
      return jsonReply(
        { ok: false, error: "Could not save enquiry right now. Please email richard@systemshire.com." },
        500
      );
    }

    const quota = await getQuotaStatus(env.DB, now);
    return jsonReply(
      {
        ok: true,
        ref_code,
        business_name,
        plan,
        vertical,
        slot_status: "test",
        test_reason: testCheck.reason,
        quota,
        alert_emailed: false,
        message: `Test submission logged (Ref ${ref_code}). No monthly preview place was used.`
      },
      201
    );
  }

  const wantsPreviewSlot = isPreviewSlotInterest(interest);

  // 3. Non-preview enquiries (e.g. SystemsHire "Be first in line" / Dashboard walkthrough)
  if (!wantsPreviewSlot) {
    try {
      await env.DB.batch([
        env.DB.prepare(
          `INSERT INTO leads (
            ref_code, site_id, business_name, contact_name, vertical, country,
            currency, phone, email, plan, current_url, interest, notes, current_tools,
            quota_month, slot_status, business_key, status, created_at, updated_at
          ) VALUES (?, 'websiterental', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'none', ?, 'new', ?, ?)`
        ).bind(
          ref_code,
          business_name,
          contact_name,
          vertical,
          country,
          currency,
          phone,
          email,
          plan,
          current_url,
          interest,
          notes,
          current_tools,
          monthInfo.monthKey,
          business_key,
          nowIso,
          nowIso
        ),
        env.DB.prepare(
          `INSERT INTO counts (site, day, kind, key, n)
           VALUES ('websiterental', ?, 'form', '', 1)
           ON CONFLICT(site, day, kind, key) DO UPDATE SET n = n + 1`
        ).bind(monthInfo.dayKey)
      ]);
    } catch {
      return jsonReply(
        { ok: false, error: "Could not save enquiry right now. Please email richard@systemshire.com." },
        500
      );
    }

    const quota = await getQuotaStatus(env.DB, now);
    const label = interest === "dashboard_demo" ? "Dashboard Walkthrough" : "SystemsHire Early Access";
    const mailResult = await sendEmail(env, {
      subject: `[WebsiteRental · ${label} ${ref_code}] ${business_name} (${vertical} · ${country})`,
      replyTo: email,
      text: buildEmailText({
        heading: `New ${label} Enquiry on websiterental.co.nz`,
        slotSummary: `Did not use a free preview place (${quota.remaining} of ${quota.limit} left in ${quota.month_name}).`,
        ref_code,
        business_name,
        contact_name,
        email,
        phone,
        vertical,
        country,
        currency,
        plan,
        interest,
        current_url,
        current_tools,
        notes
      })
    });

    return jsonReply(
      {
        ok: true,
        ref_code,
        business_name,
        plan,
        vertical,
        slot_status: "none",
        quota,
        alert_emailed: mailResult.sent,
        message:
          interest === "dashboard_demo"
            ? `Your dashboard walkthrough request is logged (Ref ${ref_code}). We'll be in touch shortly.`
            : `You're on the SystemsHire early-access list (Ref ${ref_code}). We'll keep you first in line as tools open up.`
      },
      201
    );
  }

  // 4. Repeat request check for the same business in the current month (already holds a place)
  const existingClaim = await findExistingBusinessClaim(env.DB, monthInfo.monthKey, {
    businessKey: business_key,
    email,
    phone
  });
  if (existingClaim) {
    try {
      await env.DB.prepare(
        `INSERT INTO leads (
          ref_code, site_id, business_name, contact_name, vertical, country,
          currency, phone, email, plan, current_url, interest, notes, current_tools,
          quota_month, slot_status, business_key, status, created_at, updated_at
        ) VALUES (?, 'websiterental', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'duplicate', ?, 'new', ?, ?)`
      )
        .bind(
          ref_code,
          business_name,
          contact_name,
          vertical,
          country,
          currency,
          phone,
          email,
          plan,
          current_url,
          interest,
          notes,
          current_tools,
          monthInfo.monthKey,
          business_key,
          nowIso,
          nowIso
        )
        .run();
    } catch {
      return jsonReply(
        { ok: false, error: "Could not save enquiry right now. Please email richard@systemshire.com." },
        500
      );
    }

    const quota = await getQuotaStatus(env.DB, now);
    const mailResult = await sendEmail(env, {
      subject: `[WebsiteRental Repeat Request · No New Place Used] ${business_name} (${ref_code})`,
      replyTo: email,
      text: buildEmailText({
        heading: `Repeat Preview Request (Already Holds Place ${existingClaim.slot_number}/5 in ${monthInfo.monthName})`,
        slotSummary: `Existing place ${existingClaim.slot_number} of ${MONTHLY_PREVIEW_LIMIT} (${existingClaim.ref_code}) kept. No extra place used (${quota.remaining} left in ${quota.month_name}).`,
        ref_code,
        business_name,
        contact_name,
        email,
        phone,
        vertical,
        country,
        currency,
        plan,
        interest,
        current_url,
        current_tools,
        notes
      })
    });

    return jsonReply(
      {
        ok: true,
        ref_code,
        existing_ref_code: existingClaim.ref_code,
        business_name,
        plan,
        vertical,
        slot_status: "duplicate",
        quota,
        alert_emailed: mailResult.sent,
        message: `We already have a free preview place held for ${business_name} in ${monthInfo.monthName} (Ref ${existingClaim.ref_code}). We've added your latest details without using another place.`
      },
      201
    );
  }

  // 5. Insert lead row and atomically claim one of the 5 slots for monthInfo.monthKey
  let leadId;
  try {
    const insertRes = await env.DB.prepare(
      `INSERT INTO leads (
        ref_code, site_id, business_name, contact_name, vertical, country,
        currency, phone, email, plan, current_url, interest, notes, current_tools,
        quota_month, slot_status, business_key, status, created_at, updated_at
      ) VALUES (?, 'websiterental', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, 'new', ?, ?)`
    )
      .bind(
        ref_code,
        business_name,
        contact_name,
        vertical,
        country,
        currency,
        phone,
        email,
        plan,
        current_url,
        interest,
        notes,
        current_tools,
        monthInfo.monthKey,
        business_key,
        nowIso,
        nowIso
      )
      .run();
    leadId = Number(insertRes?.meta?.last_row_id);

    await env.DB.prepare(
      `INSERT INTO counts (site, day, kind, key, n)
       VALUES ('websiterental', ?, 'form', '', 1)
       ON CONFLICT(site, day, kind, key) DO UPDATE SET n = n + 1`
    )
      .bind(monthInfo.dayKey)
      .run();
  } catch {
    return jsonReply(
      { ok: false, error: "Could not save enquiry right now. Please email richard@systemshire.com." },
      500
    );
  }

  const claim = await tryClaimPreviewSlot(env.DB, {
    monthKey: monthInfo.monthKey,
    leadId,
    refCode: ref_code,
    businessKey: business_key,
    createdAt: nowIso
  });

  if (claim.claimed) {
    await env.DB.prepare("UPDATE leads SET slot_status = 'claimed', quota_month = ?, updated_at = ? WHERE id = ?")
      .bind(monthInfo.monthKey, nowIso, leadId)
      .run();

    const quota = await getQuotaStatus(env.DB, now);
    const secret = getReleaseSecret(env);
    let releaseUrl = "";
    if (secret) {
      const sig = await signReleaseToken(secret, ref_code, monthInfo.monthKey);
      releaseUrl = `${url.origin}/api/release?ref=${encodeURIComponent(ref_code)}&m=${encodeURIComponent(monthInfo.monthKey)}&sig=${sig}`;
    }

    const slotSummary =
      quota.remaining === 0
        ? `Place ${claim.slotNumber} of ${MONTHLY_PREVIEW_LIMIT} taken in ${monthInfo.monthName}. All 5 places are now taken — the site has switched automatically to the ${monthInfo.nextMonthName} list.`
        : `Place ${claim.slotNumber} of ${MONTHLY_PREVIEW_LIMIT} taken in ${monthInfo.monthName} (${quota.remaining} left in ${monthInfo.monthName}).`;

    const mailResult = await sendEmail(env, {
      subject: `[WebsiteRental Preview Place ${claim.slotNumber}/${MONTHLY_PREVIEW_LIMIT} · ${monthInfo.monthName}] ${business_name} (${ref_code})`,
      replyTo: email,
      text: buildEmailText({
        heading: `Free Preview Place ${claim.slotNumber} of ${MONTHLY_PREVIEW_LIMIT} Taken (${monthInfo.monthName})`,
        slotSummary,
        ref_code,
        business_name,
        contact_name,
        email,
        phone,
        vertical,
        country,
        currency,
        plan,
        interest,
        current_url,
        current_tools,
        notes,
        releaseUrl
      })
    });

    return jsonReply(
      {
        ok: true,
        ref_code,
        business_name,
        plan,
        vertical,
        slot_status: "claimed",
        slot_number: claim.slotNumber,
        quota,
        alert_emailed: mailResult.sent,
        message: `Your free preview place in ${monthInfo.monthName} is logged (Ref ${ref_code}). We'll prepare your live concept and send your private link.`
      },
      201
    );
  }

  if (claim.duplicate) {
    await env.DB.prepare("UPDATE leads SET slot_status = 'duplicate', quota_month = ?, updated_at = ? WHERE id = ?")
      .bind(monthInfo.monthKey, nowIso, leadId)
      .run();
    const quota = await getQuotaStatus(env.DB, now);
    return jsonReply(
      {
        ok: true,
        ref_code,
        existing_ref_code: claim.existingRefCode,
        business_name,
        plan,
        vertical,
        slot_status: "duplicate",
        quota,
        alert_emailed: false,
        message: `We already have a free preview place held for ${business_name} in ${monthInfo.monthName} (Ref ${claim.existingRefCode}). We've added your latest details without using another place.`
      },
      201
    );
  }

  // Month is FULL -> place on next month's list (checking for duplicate waitlist entry first)
  const existingWait = await findExistingWaitlistEntry(env.DB, monthInfo.nextMonthKey, {
    businessKey: business_key,
    email,
    phone
  });
  const finalStatus = existingWait ? "duplicate" : "waitlist";
  await env.DB.prepare("UPDATE leads SET slot_status = ?, quota_month = ?, updated_at = ? WHERE id = ?")
    .bind(finalStatus, monthInfo.nextMonthKey, nowIso, leadId)
    .run();

  const quota = await getQuotaStatus(env.DB, now);
  const mailResult = await sendEmail(env, {
    subject: `[WebsiteRental ${monthInfo.nextMonthName} Waitlist ${ref_code}] ${business_name} (${vertical} · ${country})`,
    replyTo: email,
    text: buildEmailText({
      heading: `New ${monthInfo.nextMonthName} Preview Waitlist Request`,
      slotSummary: `All ${MONTHLY_PREVIEW_LIMIT} places in ${monthInfo.monthName} are taken. Added to the ${monthInfo.nextMonthName} list (${finalStatus === "duplicate" ? `repeat of ${existingWait.ref_code}` : "new waitlist entry"}).`,
      ref_code,
      business_name,
      contact_name,
      email,
      phone,
      vertical,
      country,
      currency,
      plan,
      interest,
      current_url,
      current_tools,
      notes
    })
  });

  return jsonReply(
    {
      ok: true,
      ref_code,
      business_name,
      plan,
      vertical,
      slot_status: finalStatus,
      waitlist_month: monthInfo.nextMonthName,
      quota,
      alert_emailed: mailResult.sent,
      message: existingWait
        ? `${business_name} is already on the ${monthInfo.nextMonthName} preview list (Ref ${existingWait.ref_code}). We've added your latest note.`
        : `This month's free previews are taken, so we've added ${business_name} to the list for ${monthInfo.nextMonthName} (Ref ${ref_code}).`
    },
    201
  );
}

function buildEmailText({
  heading,
  slotSummary,
  ref_code,
  business_name,
  contact_name,
  email,
  phone,
  vertical,
  country,
  currency,
  plan,
  interest,
  current_url,
  current_tools,
  notes,
  releaseUrl = ""
}) {
  const lines = [
    heading,
    `================================================`,
    `Quota Status:   ${slotSummary}`,
    `Ref Code:       ${ref_code}`,
    `Business:       ${business_name}`,
    `Contact Name:   ${contact_name || "(not provided)"}`,
    `Email:          ${email || "(not provided)"}`,
    `Phone:          ${phone || "(not provided)"}`,
    `Vertical:       ${vertical}`,
    `Country:        ${country} (viewed in ${currency})`,
    `Preferred Plan: ${plan}`,
    `Primary Goal:   ${interest.replace(/_/g, " ")}`,
    `Current URL:    ${current_url || "(none)"}`,
    `Current Tools:  ${current_tools || "(not provided)"}`,
    ``,
    `Notes:`,
    notes || "(none)",
    ``,
    `Hit Reply in Gmail to email ${contact_name || business_name} directly,`,
    `or manage leads & release preview places in your Admin Command Centre:`,
    `https://portal.websiterental.co.nz/admin`
  ];
  if (releaseUrl) {
    lines.push(``, `Private 1-click release link (if spam, test, or cancelled):`, releaseUrl);
  }
  return lines.join("\n");
}

function injectQuotaIntoHtml(htmlText, quota) {
  const safeOffer = escHtml(quota.offer_text);
  let out = htmlText.replace(
    /(<[a-z0-9]+[^>]*\bdata-quota-text\b[^>]*>)([\s\S]*?)(<\/[a-z0-9]+>)/gi,
    `$1${safeOffer}$3`
  );
  const inlineScript = `<script>window.__WR_QUOTA__=${JSON.stringify(quota).replace(/</g, "\\u003c")};</script>`;
  if (out.includes("<!--WR_QUOTA_SCRIPT-->")) {
    out = out.replace("<!--WR_QUOTA_SCRIPT-->", inlineScript);
  } else if (out.includes("</body>")) {
    out = out.replace("</body>", `${inlineScript}\n</body>`);
  }
  return out;
}

export async function handleFetch(request, env, options = {}) {
  const now = typeof options.now === "function" ? options.now() : options.now || new Date();
  const sendEmail = options.sendEmail || (async () => ({ sent: false, reason: "no_sender" }));

  const url = new URL(request.url);
  const path = url.pathname;

  if (path === "/api/health") {
    return jsonReply({
      ok: true,
      service: "websiterental-site",
      parent: "https://systemshire.com",
      version: "2.1.0"
    });
  }

  if (path === "/api/preview-quota") {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return jsonReply({ ok: false, error: "Method not allowed" }, 405);
    }
    const quota = await getQuotaStatus(env.DB, now);
    return jsonReply({ ok: true, ...quota });
  }

  if (path === "/api/enquiry") {
    return handleEnquiry(request, env, url, { sendEmail, now });
  }

  if (path === "/api/release") {
    return handlePrivateRelease(request, env, url, now);
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed", {
      status: 405,
      headers: { ...SECURITY_HEADERS, Allow: "GET, HEAD" }
    });
  }

  if (path === "/robots.txt") {
    return new Response(request.method === "HEAD" ? null : ROBOTS, {
      headers: {
        ...SECURITY_HEADERS,
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=3600"
      }
    });
  }

  if (path === "/sitemap.xml") {
    return new Response(request.method === "HEAD" ? null : SITEMAP, {
      headers: {
        ...SECURITY_HEADERS,
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600"
      }
    });
  }

  if (LEGACY_REDIRECTS[path]) {
    return Response.redirect(new URL(LEGACY_REDIRECTS[path], url.origin).toString(), 301);
  }

  if (path === "/favicon.ico") {
    const iconReq = new Request(new URL("/favicon.svg", url.origin), request);
    const iconRes = await env.ASSETS.fetch(iconReq);
    const headers = new Headers(iconRes.headers);
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) headers.set(k, v);
    headers.set("Content-Type", "image/svg+xml");
    headers.set("Cache-Control", "public, max-age=86400");
    return new Response(request.method === "HEAD" ? null : iconRes.body, { status: iconRes.status, headers });
  }

  const normalized = path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
  const mapped = CLEAN_ROUTES[normalized];
  const assetRequest = mapped ? new Request(new URL(mapped, url.origin), request) : request;

  let asset = await env.ASSETS.fetch(assetRequest);
  if (asset.status === 404 && !normalized.includes(".")) {
    asset = await env.ASSETS.fetch(new Request(new URL("/index.html", url.origin), request));
  }

  const headers = new Headers(asset.headers);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) headers.set(k, v);
  const isHtml = (headers.get("content-type") || "").includes("text/html");
  headers.set("Cache-Control", isHtml ? "no-store" : "public, max-age=86400");

  if (isHtml) {
    if (request.method === "HEAD") {
      return new Response(null, { status: asset.status, headers });
    }
    const quota = await getQuotaStatus(env.DB, now);
    const rawHtml = await asset.text();
    const rendered = injectQuotaIntoHtml(rawHtml, quota);
    headers.delete("content-length");
    return new Response(rendered, { status: asset.status, headers });
  }

  return new Response(request.method === "HEAD" ? null : asset.body, {
    status: asset.status,
    headers
  });
}
