// WebsiteRental — by SystemsHire (websiterental-site Worker)
// Serves static assets, clean routes, SEO files, and D1-backed /api/enquiry capture.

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

const nzDay = (d = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Auckland" }).format(d);

function cleanStr(v, max = 200) {
  return String(v ?? "").trim().replace(/\s+/g, " ").slice(0, max);
}

function makeRefCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  let suffix = "";
  for (let i = 0; i < 4; i++) suffix += chars[bytes[i] % chars.length];
  const yr = new Date().getUTCFullYear();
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

async function handleEnquiry(request, env) {
  if (request.method === "GET") {
    return jsonReply({
      ok: true,
      endpoint: "/api/enquiry",
      accepts: "POST",
      service: "websiterental-site"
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

  // Honeypot anti-spam field (quietly succeed without storing)
  if (body?.company_fax) {
    return jsonReply({ ok: true, ref_code: makeRefCode(), message: "Preview request received." }, 201);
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
  const interest = cleanStr(body?.interest || "website_preview", 60);
  const notes = cleanStr(body?.notes, 1500);

  if (!business_name) {
    return jsonReply({ ok: false, error: "Please enter your business name." }, 400);
  }
  if (!email && !phone) {
    return jsonReply({ ok: false, error: "Please enter an email address or phone number so we can send your private preview link." }, 400);
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonReply({ ok: false, error: "Please enter a valid email address." }, 400);
  }

  const ref_code = makeRefCode();
  const now = new Date().toISOString();
  const day = nzDay();

  try {
    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO leads (
          ref_code, site_id, business_name, contact_name, vertical, country,
          currency, phone, email, plan, current_url, interest, notes, status, created_at, updated_at
        ) VALUES (?, 'websiterental', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?)`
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
        now,
        now
      ),
      env.DB.prepare(
        `INSERT INTO counts (site, day, kind, key, n)
         VALUES ('websiterental', ?, 'form', '', 1)
         ON CONFLICT(site, day, kind, key) DO UPDATE SET n = n + 1`
      ).bind(day)
    ]);
  } catch (err) {
    return jsonReply({ ok: false, error: "Could not save enquiry right now. Please email richard@websiterental.co.nz." }, 500);
  }

  return jsonReply(
    {
      ok: true,
      ref_code,
      business_name,
      plan,
      vertical,
      message: "Your private preview brief is logged. We'll prepare your live concept and send your private link."
    },
    201
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/api/health") {
      return jsonReply({
        ok: true,
        service: "websiterental-site",
        parent: "https://systemshire.com",
        version: "2.0.0"
      });
    }

    if (path === "/api/enquiry") {
      return handleEnquiry(request, env);
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method not allowed", {
        status: 405,
        headers: { ...SECURITY_HEADERS, Allow: "GET, HEAD" }
      });
    }

    if (path === "/robots.txt") {
      return new Response(request.method === "HEAD" ? null : ROBOTS, {
        headers: { ...SECURITY_HEADERS, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" }
      });
    }

    if (path === "/sitemap.xml") {
      return new Response(request.method === "HEAD" ? null : SITEMAP, {
        headers: { ...SECURITY_HEADERS, "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" }
      });
    }

    // Legacy path redirects
    if (LEGACY_REDIRECTS[path]) {
      return Response.redirect(new URL(LEGACY_REDIRECTS[path], url.origin).toString(), 301);
    }

    // Serve SVG favicon for /favicon.ico to prevent 404 console noise
    if (path === "/favicon.ico") {
      const iconReq = new Request(new URL("/favicon.svg", url.origin), request);
      const iconRes = await env.ASSETS.fetch(iconReq);
      const headers = new Headers(iconRes.headers);
      for (const [k, v] of Object.entries(SECURITY_HEADERS)) headers.set(k, v);
      headers.set("Content-Type", "image/svg+xml");
      headers.set("Cache-Control", "public, max-age=86400");
      return new Response(request.method === "HEAD" ? null : iconRes.body, { status: iconRes.status, headers });
    }

    // Clean extensionless page routes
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
    headers.set("Cache-Control", isHtml ? "no-cache" : "public, max-age=86400");

    return new Response(request.method === "HEAD" ? null : asset.body, {
      status: asset.status,
      headers
    });
  }
};
