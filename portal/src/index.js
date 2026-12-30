// WebsiteRental Portal Worker — Pillar 2 Digital Intelligence + Admin Command Centre
// Supports:
//   - /b.js & /hit (privacy-first zero-cookie analytics beacon)
//   - /p/<token> (one-tap private Client Portal + Change Requests + SystemsHire upgrade)
//   - /admin (operator Email + Passcode sign-in with HMAC-SHA256 HttpOnly 30-day session cookie)
//   - /a/<ADMIN_TOKEN> (legacy secret-URL admin backup)

import { EmailMessage } from "cloudflare:email";
import { BEACON } from "./beacon.js";
import { adminPage, adminLoginPage, sitePage, linkPage, landingPage } from "./pages.js";

const ALERT_FROM = "alerts@websiterental.co.nz";
const ALERT_RECIPIENTS = ["richard@systemshire.com", "richardfurniss59@gmail.com"];
const KINDS = new Set(["view", "call", "sms", "email", "form"]);
const BOT = /bot|crawl|spider|slurp|preview|monitor|headless|lighthouse|pingdom|uptime|curl|wget|python|node-fetch/i;
const DAY = 86_400_000;
const SESSION_COOKIE = "wr_admin_session";
const SESSION_TTL_SEC = 60 * 60 * 24 * 30; // 30 days
const DEFAULT_ADMIN_EMAILS = new Set(["richard@systemshire.com", "richard@websiterental.co.nz", "richardfurniss59@gmail.com"]);

async function sendPortalAlert(env, { subject, text }) {
  if (!env.EMAIL) return;
  const cleanSub = String(subject || "").replace(/[\r\n]+/g, " ").trim();
  for (const recipient of ALERT_RECIPIENTS) {
    try {
      const raw = [
        `From: WebsiteRental Portal <${ALERT_FROM}>`,
        `To: <${recipient}>`,
        `Subject: ${cleanSub}`,
        `Date: ${new Date().toUTCString()}`,
        `Message-ID: <${crypto.randomUUID()}@websiterental.co.nz>`,
        `MIME-Version: 1.0`,
        `Content-Type: text/plain; charset="utf-8"`,
        ``,
        text,
        ``
      ].join("\r\n");
      await env.EMAIL.send(new EmailMessage(ALERT_FROM, recipient, raw));
    } catch {
      // Non-blocking: D1 write already succeeded and other recipients still deliver
    }
  }
}

export const nzDay = (d = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Auckland" }).format(d);

export async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hmacHex(secret, message) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function newToken() {
  const b = new Uint8Array(24);
  crypto.getRandomValues(b);
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

function getCookie(request, name) {
  const raw = request.headers.get("cookie") || "";
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) return decodeURIComponent(part.slice(idx + 1).trim());
  }
  return "";
}

function adminSecretPass(env) {
  return env.ADMIN_PASSCODE || env.ADMIN_PASSWORD || "";
}

function sessionSigningKey(env) {
  return `wr-portal-session-v1:${adminSecretPass(env)}:${env.ADMIN_TOKEN || ""}`;
}

async function makeSessionValue(env, email) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC;
  const payload = `${email}|${exp}`;
  const sig = await hmacHex(sessionSigningKey(env), payload);
  return `${payload}|${sig}`;
}

async function hasValidAdminSession(request, env) {
  if (!adminSecretPass(env) && !env.ADMIN_TOKEN) return false;
  const raw = getCookie(request, SESSION_COOKIE);
  if (!raw) return false;
  const parts = raw.split("|");
  if (parts.length !== 3) return false;
  const [email, expStr, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
  const expected = await hmacHex(sessionSigningKey(env), `${email}|${expStr}`);
  return safeEqual(sig, expected);
}

function isAllowedAdminEmail(env, email) {
  const norm = String(email || "").trim().toLowerCase();
  if (!norm) return false;
  if (env.ADMIN_EMAIL && norm === String(env.ADMIN_EMAIL).trim().toLowerCase()) return true;
  return DEFAULT_ADMIN_EMAILS.has(norm);
}

function isAdminPasscodeValid(env, passcode) {
  const p = String(passcode || "");
  if (!p) return false;
  const pass = adminSecretPass(env);
  const okPass = Boolean(pass && pass.length >= 6 && safeEqual(p, pass));
  const okTok = Boolean(env.ADMIN_TOKEN && env.ADMIN_TOKEN.length >= 20 && safeEqual(p, env.ADMIN_TOKEN));
  return okPass || okTok;
}

const html = (body, status = 200, extraHeaders = {}) =>
  new Response(body, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow",
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff",
      "x-frame-options": "DENY",
      ...extraHeaders
    }
  });

const redirect = (location, extraHeaders = {}) =>
  new Response(null, {
    status: 303,
    headers: { location, "cache-control": "no-store", ...extraHeaders }
  });

export function cleanPath(p) {
  let s = String(p ?? "/").split(/[?#]/)[0].slice(0, 120);
  if (!s.startsWith("/")) s = "/" + s;
  s = s.replace(/\/index\.html$/, "/").replace(/\.html$/, "");
  return s.replace(/[^\w\-./~%]/g, "") || "/";
}

export function refHost(r, siteOrigins) {
  try {
    if (!r) return "direct";
    const u = new URL(r);
    if (siteOrigins.includes(u.origin)) return null;
    return u.hostname.replace(/^www\./, "").slice(0, 60);
  } catch {
    return "direct";
  }
}

async function getSite(db, id) {
  const row = await db.prepare("SELECT * FROM sites WHERE id = ?").bind(id).first();
  if (!row) return null;
  return { ...row, origins: JSON.parse(row.origins || "[]") };
}

async function getProfile(db, id) {
  return (
    (await db.prepare("SELECT * FROM site_profiles WHERE site_id = ?").bind(id).first()) || {
      site_id: id,
      plan_tier: "Silver",
      vertical: "general",
      country: "NZ",
      monthly_updates_limit: 3,
      status: "live",
      systemshire_stage: "pillar_2"
    }
  );
}

async function getSiteRequests(db, id) {
  const { results } = await db
    .prepare("SELECT * FROM change_requests WHERE site_id = ? ORDER BY id DESC LIMIT 30")
    .bind(id)
    .all();
  return results || [];
}

async function getSiteLeads(db, id) {
  const { results } = await db
    .prepare("SELECT * FROM leads WHERE site_id = ? ORDER BY id DESC LIMIT 25")
    .bind(id)
    .all();
  return results || [];
}

async function record(env, request) {
  const ua = request.headers.get("user-agent") || "";
  if (BOT.test(ua)) return new Response(null, { status: 204 });
  let body;
  try {
    body = JSON.parse(await request.text());
  } catch {
    return new Response(null, { status: 400 });
  }
  const site = await getSite(env.DB, String(body?.s || "").slice(0, 40));
  const kind = String(body?.t || "");
  if (!site || !KINDS.has(kind)) return new Response(null, { status: 400 });
  const origin = request.headers.get("origin");
  if (!origin || !site.origins.includes(origin)) return new Response(null, { status: 403 });

  const day = nzDay();
  const up = (k, key = "") =>
    env.DB.prepare(
      "INSERT INTO counts (site, day, kind, key, n) VALUES (?, ?, ?, ?, 1) ON CONFLICT(site, day, kind, key) DO UPDATE SET n = n + 1"
    ).bind(site.id, day, k, key);

  const ops = [up(kind)];
  if (kind === "view") {
    ops.push(up("page", cleanPath(body.p)));
    const ref = refHost(body.r, site.origins);
    if (ref) ops.push(up("ref", ref));
  }
  await env.DB.batch(ops);
  return new Response(null, { status: 204, headers: { "access-control-allow-origin": origin } });
}

export function weekStart(day) {
  const d = new Date(day + "T00:00:00Z");
  return new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * DAY).toISOString().slice(0, 10);
}

export async function siteStats(db, siteId, today = nzDay()) {
  const thisWeek = weekStart(today);
  const from = new Date(Date.parse(thisWeek) - 11 * 7 * DAY).toISOString().slice(0, 10);
  const lastWeek = new Date(Date.parse(thisWeek) - 7 * DAY).toISOString().slice(0, 10);
  const { results } = await db
    .prepare("SELECT day, kind, key, n FROM counts WHERE site = ? AND day >= ? AND day <= ?")
    .bind(siteId, from, today)
    .all();

  const weeks = [];
  for (let i = 0; i < 12; i++) {
    const start = new Date(Date.parse(from) + i * 7 * DAY).toISOString().slice(0, 10);
    weeks.push({ start, visits: 0, enquiries: 0 });
  }
  const idx = new Map(weeks.map((w, i) => [w.start, i]));
  const sum = {
    thisWeek: { visits: 0, call: 0, sms: 0, email: 0, form: 0 },
    lastWeek: { visits: 0, call: 0, sms: 0, email: 0, form: 0 }
  };
  const pages = new Map();
  const refs = new Map();
  const since28 = new Date(Date.parse(today) - 27 * DAY).toISOString().slice(0, 10);
  const sameDayLastWeek = new Date(Date.parse(today) - 7 * DAY).toISOString().slice(0, 10);

  for (const r of results) {
    const w = idx.get(weekStart(r.day));
    if (w === undefined) continue;
    if (r.kind === "view") weeks[w].visits += r.n;
    if (["call", "sms", "email", "form"].includes(r.kind)) weeks[w].enquiries += r.n;

    for (const [label, start] of [
      ["thisWeek", thisWeek],
      ["lastWeek", lastWeek]
    ]) {
      if (weekStart(r.day) !== start) continue;
      if (label === "lastWeek" && r.day > sameDayLastWeek) continue;
      if (r.kind === "view") sum[label].visits += r.n;
      if (r.kind in sum[label]) sum[label][r.kind] += r.n;
    }
    if (r.day >= since28 && r.kind === "page") pages.set(r.key, (pages.get(r.key) || 0) + r.n);
    if (r.day >= since28 && r.kind === "ref") refs.set(r.key, (refs.get(r.key) || 0) + r.n);
  }

  const top = (m) =>
    [...m.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8)
      .map(([key, n]) => ({ key, n }));
  const last = await db.prepare("SELECT MAX(day) AS d FROM counts WHERE site = ?").bind(siteId).first();
  return { today, thisWeek, weeks, sum, topPages: top(pages), topRefs: top(refs), lastDay: last?.d || null };
}

async function siteByToken(db, token) {
  if (!token || token.length < 20) return null;
  const row = await db.prepare("SELECT * FROM sites WHERE token_hash = ?").bind(await sha256(token)).first();
  return row ? { ...row, origins: JSON.parse(row.origins || "[]") } : null;
}

function isAdmin(env, token) {
  return Boolean(env.ADMIN_TOKEN && env.ADMIN_TOKEN.length >= 20 && safeEqual(token, env.ADMIN_TOKEN));
}

async function handleClientPost(env, site, action, request, redirectTo) {
  const db = env.DB;
  const now = new Date().toISOString();
  if (action === "/requests") {
    const fd = await request.formData();
    const title = String(fd.get("title") || "").trim().slice(0, 180);
    const category = String(fd.get("category") || "content").trim().slice(0, 40);
    const details = String(fd.get("details") || "").trim().slice(0, 1200);
    if (title) {
      await db
        .prepare(
          "INSERT INTO change_requests (site_id, category, title, details, priority, status, created_at, updated_at) VALUES (?, ?, ?, ?, 'normal', 'open', ?, ?)"
        )
        .bind(site.id, category, title, details, now, now)
        .run();
      await sendPortalAlert(env, {
        subject: `[WebsiteRental Change Request] ${site.name}: ${title}`,
        text: [
          `New Website Change Request submitted in Client Portal`,
          `====================================================`,
          `Site:     ${site.name} (${site.domain})`,
          `Category: ${category}`,
          `Request:  ${title}`,
          ``,
          `Details:`,
          details || "(none)",
          ``,
          `Manage & reply with a client-visible note:`,
          `https://portal.websiterental.co.nz/admin`
        ].join("\n")
      });
    }
    return redirect(`${redirectTo}?ok=req`);
  }

  if (action === "/upgrade") {
    await db.batch([
      db
        .prepare(
          "INSERT INTO change_requests (site_id, category, title, details, priority, status, created_at, updated_at) VALUES (?, 'systemshire_upgrade', 'Requested SystemsHire Pillar 3-5 Migration Call', 'Triggered directly from Client Portal upgrade card.', 'urgent', 'open', ?, ?)"
        )
        .bind(site.id, now, now),
      db
        .prepare(
          "INSERT INTO site_profiles (site_id, systemshire_stage, updated_at) VALUES (?, 'ready_for_pillar_3', ?) ON CONFLICT(site_id) DO UPDATE SET systemshire_stage = 'ready_for_pillar_3', updated_at = excluded.updated_at"
        )
        .bind(site.id, now)
    ]);
    await sendPortalAlert(env, {
      subject: `[URGENT · SystemsHire Upgrade Signal] ${site.name} requested Pillar 3-5 migration`,
      text: [
        `A WebsiteRental client clicked "Request SystemsHire Migration" inside their portal!`,
        `===================================================================================`,
        `Site:   ${site.name} (${site.domain})`,
        `Stage:  Updated automatically to ready_for_pillar_3`,
        ``,
        `Open Admin Command Centre:`,
        `https://portal.websiterental.co.nz/admin/${site.id}`
      ].join("\n")
    });
    return redirect(`${redirectTo}?ok=upgrade`);
  }
  return html(landingPage("Not found."), 404);
}

async function handleAdminRoute(request, env, url, base, rest) {
  const method = request.method;

  // Portfolio Command Centre
  if (!rest && method === "GET") {
    const todayNz = nzDay();
    const monthKey = todayNz.slice(0, 7);
    const [{ results: sites }, { results: profiles }, { results: leads }, { results: requests }, slotsRes] = await Promise.all([
      env.DB.prepare("SELECT * FROM sites ORDER BY hidden, name").all(),
      env.DB.prepare("SELECT * FROM site_profiles").all(),
      env.DB.prepare("SELECT * FROM leads ORDER BY id DESC LIMIT 40").all(),
      env.DB.prepare("SELECT * FROM change_requests ORDER BY id DESC LIMIT 40").all(),
      env.DB.prepare(
        `SELECT ps.slot_number, ps.month_key, ps.lead_id, ps.ref_code, ps.created_at,
                l.business_name, l.contact_name, l.email, l.phone, l.vertical, l.country
         FROM preview_slots ps
         JOIN leads l ON l.id = ps.lead_id
         WHERE ps.month_key = ?
         ORDER BY ps.slot_number ASC`
      )
        .bind(monthKey)
        .all()
        .catch(() => ({ results: [] }))
    ]);
    const pMap = new Map((profiles || []).map((p) => [p.site_id, p]));
    const rows = [];
    for (const s of sites || []) {
      rows.push({ site: s, stats: await siteStats(env.DB, s.id), profile: pMap.get(s.id) || null });
    }
    const ok = url.searchParams.get("ok");
    const flash =
      ok === "site"
        ? "New client site added and beacon enabled."
        : ok === "lead"
        ? "Lead status updated."
        : ok === "released"
        ? "Preview place released — that spot is open again."
        : ok === "req"
        ? "Change request updated."
        : "";
    const monthSlots = { monthKey, limit: 5, slots: slotsRes?.results || [] };
    return html(adminPage(rows, leads || [], requests || [], base, flash, monthSlots));
  }

  // Onboard new client site
  if (rest === "sites" && method === "POST") {
    const fd = await request.formData();
    const id = String(fd.get("id") || "").trim().toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 32);
    const name = String(fd.get("name") || "").trim().slice(0, 100);
    const domain = String(fd.get("domain") || "").trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "").slice(0, 120);
    const plan_tier = String(fd.get("plan_tier") || "Silver").trim();
    const vertical = String(fd.get("vertical") || "trades").trim();
    const country = String(fd.get("country") || "NZ").trim();
    const limit = plan_tier === "Gold" ? 5 : plan_tier === "Bronze" ? 0 : 3;

    if (id && name && domain) {
      const origins = JSON.stringify([`https://${domain}`, `https://www.${domain}`]);
      const today = nzDay();
      await env.DB.batch([
        env.DB.prepare(
          "INSERT OR IGNORE INTO sites (id, name, domain, origins, hidden, created_at) VALUES (?, ?, ?, ?, 0, ?)"
        ).bind(id, name, domain, origins, today),
        env.DB.prepare(
          "INSERT OR REPLACE INTO site_profiles (site_id, plan_tier, vertical, country, monthly_updates_limit, status, systemshire_stage, updated_at) VALUES (?, ?, ?, ?, ?, 'live', 'pillar_2', datetime('now'))"
        ).bind(id, plan_tier, vertical, country, limit)
      ]);
    }
    return redirect(`${base}?ok=site`);
  }

  // Release a monthly free preview place (private admin control)
  const releaseMatch = rest.match(/^leads\/(\d+)\/release$/);
  if (releaseMatch && method === "POST") {
    const fd = await request.formData();
    const rawReason = String(fd.get("reason") || "released").toLowerCase();
    const reason = ["released", "spam", "test"].includes(rawReason) ? rawReason : "released";
    const leadId = Number(releaseMatch[1]);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM preview_slots WHERE lead_id = ?").bind(leadId),
      env.DB.prepare("UPDATE leads SET slot_status = ?, updated_at = datetime('now') WHERE id = ?").bind(reason, leadId)
    ]);
    return redirect(`${base}?ok=released`);
  }

  // Update lead pipeline status
  const leadMatch = rest.match(/^leads\/(\d+)$/);
  if (leadMatch && method === "POST") {
    const fd = await request.formData();
    const status = String(fd.get("status") || "new").slice(0, 40);
    await env.DB.prepare("UPDATE leads SET status = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(status, Number(leadMatch[1]))
      .run();
    return redirect(`${base}?ok=lead`);
  }

  // Update change request status & note
  const reqMatch = rest.match(/^requests\/(\d+)$/);
  if (reqMatch && method === "POST") {
    const fd = await request.formData();
    const status = String(fd.get("status") || "open").slice(0, 40);
    const note = String(fd.get("admin_note") || "").trim().slice(0, 500);
    await env.DB.prepare("UPDATE change_requests SET status = ?, admin_note = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(status, note, Number(reqMatch[1]))
      .run();
    return redirect(`${base}?ok=req`);
  }

  // Per-site admin routes
  const siteMatch = rest.match(/^([\w-]{1,40})(\/link|\/requests|\/upgrade|\/profile)?$/);
  if (siteMatch) {
    const site = await getSite(env.DB, siteMatch[1]);
    if (!site) return html(landingPage("No such site."), 404);
    const sub = siteMatch[2] || "";
    const siteBase = `${base}/${site.id}`;

    if (!sub && method === "GET") {
      const ok = url.searchParams.get("ok");
      const flash =
        ok === "profile"
          ? "Site profile saved."
          : ok === "req"
          ? "Change request logged."
          : ok === "upgrade"
          ? "SystemsHire upgrade signal logged."
          : "";
      const [stats, profile, requests, leads] = await Promise.all([
        siteStats(env.DB, site.id),
        getProfile(env.DB, site.id),
        getSiteRequests(env.DB, site.id),
        getSiteLeads(env.DB, site.id)
      ]);
      return html(sitePage(site, stats, { profile, requests, leads, postBase: siteBase, adminBase: base, flash }));
    }

    if (sub === "/link" && method === "POST") {
      const token = newToken();
      await env.DB.prepare("UPDATE sites SET token_hash = ? WHERE id = ?")
        .bind(await sha256(token), site.id)
        .run();
      return html(linkPage(site, `${url.origin}/p/${token}`, base));
    }

    if (sub === "/profile" && method === "POST") {
      const fd = await request.formData();
      const plan_tier = String(fd.get("plan_tier") || "Silver").slice(0, 30);
      const vertical = String(fd.get("vertical") || "general").slice(0, 30);
      const country = String(fd.get("country") || "NZ").slice(0, 40);
      const rawLimit = fd.get("monthly_updates_limit");
      const limit = Math.max(0, Math.min(50, rawLimit === null || rawLimit === "" ? 3 : Number(rawLimit)));
      const stage = String(fd.get("systemshire_stage") || "pillar_2").slice(0, 40);
      await env.DB.prepare(
        "INSERT INTO site_profiles (site_id, plan_tier, vertical, country, monthly_updates_limit, status, systemshire_stage, updated_at) VALUES (?, ?, ?, ?, ?, 'live', ?, datetime('now')) ON CONFLICT(site_id) DO UPDATE SET plan_tier=excluded.plan_tier, vertical=excluded.vertical, country=excluded.country, monthly_updates_limit=excluded.monthly_updates_limit, systemshire_stage=excluded.systemshire_stage, updated_at=datetime('now')"
      )
        .bind(site.id, plan_tier, vertical, country, limit, stage)
        .run();
      return redirect(`${siteBase}?ok=profile`);
    }

    if ((sub === "/requests" || sub === "/upgrade") && method === "POST") {
      return handleClientPost(env, site, sub, request, siteBase);
    }
  }

  return html(landingPage("Not found."), 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    if (path === "/b.js") {
      return new Response(BEACON, {
        headers: {
          "content-type": "text/javascript; charset=utf-8",
          "cache-control": "public, max-age=3600",
          "access-control-allow-origin": "*"
        }
      });
    }
    if (path === "/hit") {
      if (method === "OPTIONS") return new Response(null, { status: 204 });
      if (method !== "POST") return new Response(null, { status: 405 });
      return record(env, request);
    }
    if (path === "/robots.txt") {
      return new Response("User-agent: *\nDisallow: /\n", { headers: { "content-type": "text/plain" } });
    }
    if (path === "/favicon.ico" || path === "/favicon.svg") {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0F241D"/><rect x="4" y="4" width="56" height="56" rx="11" fill="none" stroke="#C99335" stroke-opacity="0.45" stroke-width="1.5"/><path d="M16 20h6.2l4.8 16.8L32 20h5.4l4.8 16.8L47 20h5.6l-7.8 25h-5.4l-4.7-16.2L30 45h-5.4L16 20z" fill="#F5F2EB"/><circle cx="51" cy="43" r="3.5" fill="#C99335"/></svg>`;
      return new Response(svg, {
        headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=86400" }
      });
    }
    if (path === "/api/health") {
      return new Response(JSON.stringify({ ok: true, service: "websiterental-portal", version: "2.1.0" }), {
        headers: { "content-type": "application/json; charset=utf-8" }
      });
    }
    if (path === "/") {
      return html(landingPage("Private Client Dashboard"));
    }

    // ---------- Client Portal: /p/<token> (+ /requests, /upgrade) ----------
    let m = path.match(/^\/p\/([\w-]{20,64})(\/requests|\/upgrade)?\/?$/);
    if (m) {
      const token = m[1];
      const action = m[2] || "";
      const site = await siteByToken(env.DB, token);
      if (!site) return html(landingPage("That link isn't valid or has been rotated. Ask Richard for a fresh link."), 404);

      const postBase = `/p/${token}`;
      if (action && method === "POST") {
        return handleClientPost(env, site, action, request, postBase);
      }
      if (!action && method === "GET") {
        const ok = url.searchParams.get("ok");
        const flash =
          ok === "req"
            ? "Update request logged! Our team will action it and post a note here."
            : ok === "upgrade"
            ? "SystemsHire migration request logged! Richard will reach out to map your Pillar 3 setup."
            : "";
        const [stats, profile, requests, leads] = await Promise.all([
          siteStats(env.DB, site.id),
          getProfile(env.DB, site.id),
          getSiteRequests(env.DB, site.id),
          getSiteLeads(env.DB, site.id)
        ]);
        return html(sitePage(site, stats, { profile, requests, leads, postBase, flash }));
      }
    }

    // ---------- Clean Admin Sign-In & Cookie Session: /admin ----------
    if (path === "/admin/login" && method === "GET") {
      if (await hasValidAdminSession(request, env)) return redirect("/admin");
      return html(adminLoginPage());
    }

    if (path === "/admin/login" && method === "POST") {
      const fd = await request.formData();
      const email = String(fd.get("email") || "").trim().toLowerCase();
      const passcode = String(fd.get("passcode") || "");
      if (!isAllowedAdminEmail(env, email) || !isAdminPasscodeValid(env, passcode)) {
        await new Promise((r) => setTimeout(r, 450));
        return html(adminLoginPage("Invalid email or admin passcode. Check your Cloudflare ADMIN_PASSCODE secret and try again.", email), 401);
      }
      const val = await makeSessionValue(env, email);
      const cookie = `${SESSION_COOKIE}=${encodeURIComponent(val)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_TTL_SEC}`;
      return redirect("/admin", { "set-cookie": cookie });
    }

    if (path === "/admin/logout" && method === "POST") {
      const clear = `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
      return redirect("/admin", { "set-cookie": clear });
    }

    m = path.match(/^\/admin(?:\/(.*))?$/);
    if (m) {
      if (!(await hasValidAdminSession(request, env))) {
        if (method === "GET" || method === "HEAD") return html(adminLoginPage(), 200);
        return redirect("/admin");
      }
      const rest = (m[1] || "").replace(/\/$/, "");
      return handleAdminRoute(request, env, url, "/admin", rest);
    }

    // ---------- Legacy Token Admin URL Backup: /a/<ADMIN_TOKEN> ----------
    m = path.match(/^\/a\/([\w-]{20,128})(?:\/(.*))?$/);
    if (m) {
      if (!isAdmin(env, m[1])) return html(landingPage("Not found."), 404);
      const base = `/a/${m[1]}`;
      const rest = (m[2] || "").replace(/\/$/, "");
      return handleAdminRoute(request, env, url, base, rest);
    }

    return html(landingPage("Not found."), 404);
  }
};
