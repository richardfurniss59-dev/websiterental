// Server-rendered WebsiteRental Portal (Client Dashboard & Admin Command Centre)
// Brand-matched to WebsiteRental · by SystemsHire (Deep Forest, Warm Stone, Burnished Brass).

const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const n0 = (n) => Number(n || 0).toLocaleString("en-NZ");
const fmt = (iso, o) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-NZ", { timeZone: "UTC", ...o });

const VERTICAL_DEMO = {
  trades: {
    module: "Management Intelligence",
    demoUrl: "https://systemshire.com/modules/intelligence"
  },
  workshops: {
    module: "Workshop & Jobs",
    demoUrl: "https://systemshire.com/modules/workshop"
  },
  hire: {
    module: "Booking & Hire",
    demoUrl: "https://systemshire.com/modules/hire"
  },
  general: {
    module: "Management Intelligence",
    demoUrl: "https://systemshire.com/modules/intelligence"
  }
};

const CSS = `
:root{--bg:#0B1B15;--surface:#122920;--surface2:#173429;--border:rgba(245,242,235,.13);--text:#F5F2EB;--muted:#A7B9B0;--brass:#C99335;--brass-h:#B58127;--ok:#6EE7B7;--info:#7DD3FC;--danger:#FCA5A5}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:15px/1.55 "Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
a{color:var(--brass);text-decoration:none}a:hover{text-decoration:underline}
.wrap{max-width:1120px;margin:0 auto;padding:24px 18px 72px}
.topbar{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;padding-bottom:16px;margin-bottom:22px;border-bottom:1px solid var(--border)}
.brand{display:inline-flex;align-items:center;gap:10px;color:var(--text);text-decoration:none}
.mark{width:34px;height:34px;border-radius:9px;background:var(--surface2);border:1px solid rgba(201,147,53,.45);display:inline-flex;align-items:center;justify-content:center;font-family:Georgia,serif;font-weight:700;font-size:17px;line-height:1}
.mark span{color:var(--brass)}
.brand-t strong{display:block;font-size:16px;line-height:1.1}.brand-t strong em{font-style:normal;color:var(--brass)}
.brand-t small{display:block;font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
.muted{color:var(--muted);font-size:13.5px}
h1{font-family:Georgia,serif;font-size:clamp(26px,4vw,38px);line-height:1.12;margin:4px 0 6px;letter-spacing:-.02em}
h2{font-size:17px;margin:0 0 12px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.banner{background:rgba(110,231,183,.13);border:1px solid rgba(110,231,183,.35);color:#D1FAE5;padding:12px 16px;border-radius:12px;margin:0 0 18px;font-size:14px}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin:18px 0 22px}
.tile,.box{background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:18px}
.tile small{display:block;color:var(--muted);font-size:12.5px;margin-bottom:4px}
.tile b{display:block;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:30px;font-weight:700;line-height:1.1}
.up{color:var(--ok)}.down{color:var(--danger)}.flat{color:var(--muted)}
.grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:16px;margin-top:16px}
.chart{width:100%;height:auto;display:block}
table{width:100%;border-collapse:collapse;font-size:14px}
td,th{padding:9px 6px;border-bottom:1px solid var(--border);text-align:left;vertical-align:top}
th{color:var(--muted);font-weight:600;font-size:12px;text-transform:uppercase;letter-spacing:.04em}
td.n,th.n{text-align:right;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;background:var(--brass);color:#091510;border:0;border-radius:999px;padding:9px 16px;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer;text-decoration:none}
.btn:hover{background:var(--brass-h);text-decoration:none}
.btn-ghost{background:transparent;color:var(--text);border:1px solid var(--border)}
.btn-ghost:hover{border-color:var(--brass);color:var(--brass);background:transparent}
.btn-xs{padding:5px 11px;font-size:12px}
.tag{display:inline-block;font-size:11px;font-weight:700;border-radius:999px;padding:2px 9px;background:rgba(201,147,53,.16);color:#F3CA7A;letter-spacing:.03em;text-transform:uppercase}
.tag-ok{background:rgba(110,231,183,.16);color:var(--ok)}
.tag-info{background:rgba(125,211,252,.16);color:var(--info)}
.tag-muted{background:rgba(245,242,235,.09);color:var(--muted)}
.linkbox{word-break:break-all;background:#08140F;border:1px dashed var(--brass);border-radius:12px;padding:14px;font-family:ui-monospace,monospace;font-size:14px;color:var(--brass)}
input,select,textarea{width:100%;padding:9px 12px;border-radius:10px;border:1px solid rgba(245,242,235,.2);background:#091611;color:var(--text);font:inherit;font-size:14px}
input:focus,select:focus,textarea:focus{outline:none;border-color:var(--brass)}
.form-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:10px}
.upgrade-card{margin-top:18px;background:linear-gradient(135deg,rgba(201,147,53,.14),rgba(23,52,41,.9));border:1px solid rgba(201,147,53,.42);border-radius:16px;padding:20px 22px;display:flex;justify-content:space-between;align-items:center;gap:18px;flex-wrap:wrap}
.note{font-size:13px;color:var(--muted);margin-top:18px;line-height:1.55}
details.box summary{cursor:pointer;font-weight:700;color:var(--brass)}
`;

function shell(title, body) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>${esc(title)}</title>
<style>${CSS}</style>
</head>
<body><div class="wrap">${body}</div></body>
</html>`;
}

function header(subtitle, rightHtml = "") {
  return `<div class="topbar">
    <a class="brand" href="https://websiterental.co.nz/">
      <span class="mark">W<span>.</span></span>
      <span class="brand-t"><strong>Website<em>Rental</em> · ${esc(subtitle)}</strong><small>A SystemsHire Company</small></span>
    </a>
    <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">${rightHtml}</div>
  </div>`;
}

function change(now, before) {
  if (!before && !now) return `<small class="flat">no visits yet</small>`;
  if (!before) return `<small class="up">▲ new this week</small>`;
  const pct = Math.round(((now - before) / before) * 100);
  const cls = pct > 0 ? "up" : pct < 0 ? "down" : "flat";
  const sym = pct > 0 ? "▲" : pct < 0 ? "▼" : "■";
  return `<small class="${cls}">${sym} ${Math.abs(pct)}% vs same days last week</small>`;
}

function statusTag(status) {
  const s = String(status || "").toLowerCase();
  if (["completed", "active_client", "live", "active_systemshire"].includes(s)) return `<span class="tag tag-ok">${esc(s.replace(/_/g, " "))}</span>`;
  if (["in_progress", "preview_building", "preview_sent", "ready_for_pillar_3"].includes(s)) return `<span class="tag tag-info">${esc(s.replace(/_/g, " "))}</span>`;
  if (["archived", "cancelled", "paused"].includes(s)) return `<span class="tag tag-muted">${esc(s.replace(/_/g, " "))}</span>`;
  return `<span class="tag">${esc(s.replace(/_/g, " "))}</span>`;
}

function chart(weeks) {
  const W = 680, H = 230, L = 42, R = 14, T = 16, B = 30;
  const max = Math.max(10, ...weeks.map((w) => Math.max(w.visits, w.enquiries)));
  const nice = Math.ceil(max / 5) * 5;
  const x = (i) => L + (i * (W - L - R)) / (weeks.length - 1);
  const y = (v) => T + (H - T - B) * (1 - v / nice);

  let g = "";
  for (let k = 0; k <= 4; k++) {
    const v = (nice * k) / 4;
    g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="rgba(245,242,235,0.1)"/><text x="${L - 7}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#A7B9B0">${Math.round(v)}</text>`;
  }
  weeks.forEach((w, i) => {
    if (i % 2 === 0 || i === weeks.length - 1) {
      g += `<text x="${x(i)}" y="${H - 9}" text-anchor="middle" font-size="11" fill="#A7B9B0">${esc(fmt(w.start, { day: "numeric", month: "short" }))}</text>`;
    }
  });

  const vPts = weeks.map((w, i) => `${x(i).toFixed(1)},${y(w.visits).toFixed(1)}`).join(" ");
  const vArea = `${L},${H - B} ${vPts} ${W - R},${H - B}`;
  const line = (k, col) =>
    `<polyline fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round" points="${weeks.map((w, i) => `${x(i).toFixed(1)},${y(w[k]).toFixed(1)}`).join(" ")}"/>` +
    weeks.map((w, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(w[k]).toFixed(1)}" r="3.5" fill="${col}"><title>Week of ${esc(fmt(w.start, { day: "numeric", month: "short" }))}: ${w[k]} ${k === "visits" ? "visits" : "calls & enquiries"}</title></circle>`).join("");

  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Visits and enquiries each week for the last 12 weeks">
    <defs><linearGradient id="gBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#C99335" stop-opacity="0.28"/><stop offset="100%" stop-color="#C99335" stop-opacity="0"/></linearGradient></defs>
    ${g}
    <polygon points="${vArea}" fill="url(#gBrass)"/>
    ${line("visits", "#C99335")}
    ${line("enquiries", "#6EE7B7")}
  </svg>
  <p class="muted" style="margin:8px 0 0"><span style="color:#C99335">●</span> Visits &nbsp;&nbsp; <span style="color:#6EE7B7">●</span> Calls &amp; enquiries (Call, SMS, Email taps &amp; form submissions)</p>`;
}

function statsTable(rows, head) {
  if (!rows.length) return `<p class="muted">No activity recorded in the last 4 weeks yet.</p>`;
  return `<table><thead><tr><th>${head}</th><th class="n">Visits</th></tr></thead><tbody>${rows
    .map((r) => `<tr><td>${esc(r.key)}</td><td class="n">${n0(r.n)}</td></tr>`)
    .join("")}</tbody></table>`;
}

function leadActionButtons(ld) {
  const btns = [];
  const subj = `Re: Your Free Website Preview — ${ld.business_name} (${ld.ref_code})`;
  const body = `Hi ${ld.contact_name || "there"},\n\nThanks for requesting a free live website preview for ${ld.business_name} (Ref ${ld.ref_code}).\n\nI've reviewed your brief and would love to confirm a couple of quick details before sending your private preview link:\n\nBest regards,\nRichard Furniss\nWebsiteRental · A SystemsHire Company\nhttps://websiterental.co.nz`;
  if (ld.email) {
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(ld.email)}&su=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
    const mailtoUrl = `mailto:${encodeURIComponent(ld.email)}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
    btns.push(`<a class="btn btn-xs" href="${esc(gmailUrl)}" target="_blank" rel="noopener">Reply in Gmail ↗</a>`);
    btns.push(`<a class="btn btn-ghost btn-xs" href="${esc(mailtoUrl)}">Email App</a>`);
  }
  if (ld.phone) {
    const cleanPhone = String(ld.phone).replace(/[^\d+]/g, "");
    if (cleanPhone) {
      btns.push(`<a class="btn btn-ghost btn-xs" href="tel:${esc(cleanPhone)}">Call</a>`);
      btns.push(`<a class="btn btn-ghost btn-xs" href="sms:${esc(cleanPhone)}">Text</a>`);
    }
  }
  return btns.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${btns.join("")}</div>` : "";
}

export function sitePage(site, s, { profile, requests = [], leads = [], postBase, adminBase, flash } = {}) {
  const t = s.sum.thisWeek;
  const l = s.sum.lastWeek;
  const enq = t.call + t.sms + t.email + t.form;
  const enqL = l.call + l.sms + l.email + l.form;
  const conv = t.visits > 0 ? ((enq / t.visits) * 100).toFixed(1) + "%" : "—";

  const planTier = profile?.plan_tier || "Silver";
  const vertical = profile?.vertical || "general";
  const limit = Number(profile?.monthly_updates_limit ?? 3);
  const monthPrefix = s.today.slice(0, 7);
  const usedThisMonth = requests.filter((r) => String(r.created_at || "").startsWith(monthPrefix) && r.status !== "cancelled").length;
  const remaining = Math.max(0, limit - usedThisMonth);
  const demoTool = VERTICAL_DEMO[vertical] || VERTICAL_DEMO.general;

  const rightNav = [
    adminBase ? `<a class="btn btn-ghost btn-xs" href="${esc(adminBase)}">← Admin Command Centre</a>` : "",
    `<a class="btn btn-ghost btn-xs" href="https://systemshire.com" target="_blank" rel="noopener">SystemsHire ↗</a>`
  ].join("");

  const flashHtml = flash ? `<div class="banner">${esc(flash)}</div>` : "";

  const reqRows = requests.length
    ? `<table><thead><tr><th>Request</th><th>Category</th><th class="n">Status</th></tr></thead><tbody>${requests
        .map(
          (r) => `<tr>
          <td><strong>${esc(r.title)}</strong>${r.details ? `<br><span class="muted">${esc(r.details)}</span>` : ""}${
            r.admin_note ? `<br><span style="color:#6EE7B7;font-size:12.5px">Team note: ${esc(r.admin_note)}</span>` : ""
          }</td>
          <td>${esc(r.category)}<br><span class="muted">${esc(String(r.created_at || "").slice(0, 10))}</span></td>
          <td class="n">${statusTag(r.status)}</td>
        </tr>`
        )
        .join("")}</tbody></table>`
    : `<p class="muted">No website update requests yet. Use the form above whenever you want text, photos, or services updated.</p>`;

  const leadsBlock = leads.length
    ? `<div class="box" style="margin-top:16px;overflow-x:auto">
        <h2>Recent Website Enquiries <span class="tag">${leads.length} logged</span></h2>
        <table><thead><tr><th>Business &amp; Quick Reply</th><th>Vertical &amp; Market</th><th>Plan &amp; Goal</th><th class="n">Status</th></tr></thead><tbody>${leads
          .map(
            (ld) => `<tr>
            <td>
              <strong>${esc(ld.business_name)}</strong> <span class="muted">(${esc(ld.ref_code)})</span>
              ${ld.slot_status && ld.slot_status !== "none" ? ` <span class="tag tag-info">${esc(ld.slot_status)}${ld.quota_month ? ` · ${esc(ld.quota_month)}` : ""}</span>` : ""}
              <br><span class="muted">${esc(ld.contact_name || "")}${ld.email ? ` · ${esc(ld.email)}` : ""}${ld.phone ? ` · ${esc(ld.phone)}` : ""}</span>
              ${ld.current_tools ? `<br><span style="font-size:12.5px;color:#F3CA7A">Uses now: ${esc(ld.current_tools)}</span>` : ""}
              ${ld.notes ? `<br><span style="font-size:12.5px;color:#D5E0DA">${esc(ld.notes)}</span>` : ""}
              ${leadActionButtons(ld)}
            </td>
            <td>${esc(ld.vertical)}<br><span class="muted">${esc(ld.country)} (${esc(ld.currency)})</span></td>
            <td>${esc(ld.plan)}<br><span class="muted">${esc(ld.interest.replace(/_/g, " "))}</span></td>
            <td class="n">${
              adminBase
                ? `<form method="post" action="${esc(adminBase)}/leads/${ld.id}" style="display:flex;gap:6px;justify-content:flex-end;align-items:center"><select name="status" style="width:auto;padding:5px 8px;font-size:12.5px">${["new", "preview_building", "preview_sent", "active_client", "systemshire_qualified", "archived"]
                    .map((st) => `<option value="${st}"${ld.status === st ? " selected" : ""}>${st.replace(/_/g, " ")}</option>`)
                    .join("")}</select><button class="btn btn-xs" type="submit">Save</button></form>`
                : statusTag(ld.status)
            }</td>
          </tr>`
          )
          .join("")}</tbody></table>
      </div>`
    : "";

  const adminProfileEditor = adminBase
    ? `<details class="box" style="margin-top:16px">
        <summary>Admin: Edit Site Plan, Vertical &amp; SystemsHire Stage</summary>
        <form method="post" action="${esc(adminBase)}/${esc(site.id)}/profile" style="margin-top:14px">
          <div class="form-row">
            <div><label class="muted">Plan Tier</label><select name="plan_tier">${["Bronze", "Silver", "Gold", "Platform"]
              .map((v) => `<option value="${v}"${planTier === v ? " selected" : ""}>${v}</option>`)
              .join("")}</select></div>
            <div><label class="muted">Vertical</label><select name="vertical">${["trades", "workshops", "hire", "general"]
              .map((v) => `<option value="${v}"${vertical === v ? " selected" : ""}>${v}</option>`)
              .join("")}</select></div>
            <div><label class="muted">Country</label><input name="country" value="${esc(profile?.country || "NZ")}"></div>
            <div><label class="muted">Monthly Updates</label><input name="monthly_updates_limit" type="number" min="0" max="50" value="${limit}"></div>
            <div><label class="muted">SystemsHire Stage</label><select name="systemshire_stage">${["pillar_1", "pillar_2", "ready_for_pillar_3", "active_systemshire"]
              .map((v) => `<option value="${v}"${(profile?.systemshire_stage || "pillar_2") === v ? " selected" : ""}>${v.replace(/_/g, " ")}</option>`)
              .join("")}</select></div>
          </div>
          <button class="btn btn-xs" type="submit">Save Site Profile</button>
        </form>
      </details>`
    : "";

  return shell(
    `${site.name} · WebsiteRental Client Portal`,
    `${header("Client Portal", rightNav)}
    ${flashHtml}
    <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;margin-bottom:6px">
      <div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px">
          <span class="tag">${esc(planTier)} Plan</span>
          <span class="tag tag-ok">${esc(profile?.status || "live")}</span>
          <span class="tag tag-muted">${esc(profile?.country || "NZ")}</span>
        </div>
        <h1>${esc(site.name)}</h1>
        <p class="muted" style="margin:0">${esc(site.domain)} · week starting ${esc(fmt(s.thisWeek, { weekday: "long", day: "numeric", month: "long" }))} · ${
      s.lastDay ? `last visit ${esc(fmt(s.lastDay, { day: "numeric", month: "short" }))}` : "awaiting first visit"
    }</p>
      </div>
      <a class="btn btn-ghost btn-xs" href="https://${esc(site.domain)}" target="_blank" rel="noopener">Visit Live Site ↗</a>
    </div>

    <div class="tiles">
      <div class="tile"><small>Visits This Week</small><b>${n0(t.visits)}</b>${change(t.visits, l.visits)}</div>
      <div class="tile"><small>Calls &amp; Enquiries</small><b>${n0(enq)}</b>${change(enq, enqL)}</div>
      <div class="tile"><small>Enquiry Rate &amp; Mix</small><b style="font-size:22px">${esc(conv)}</b><small class="muted">${t.call} call${t.call === 1 ? "" : "s"} · ${t.sms} text${t.sms === 1 ? "" : "s"} · ${t.email} email · ${t.form} form</small></div>
      <div class="tile"><small>Monthly Updates Left</small><b>${remaining} / ${limit}</b><small class="muted">${usedThisMonth} queued this month</small></div>
    </div>

    <div class="box"><h2>Last 12 Weeks Telemetry <span class="tag tag-muted">Zero Cookies · Privacy First</span></h2>${chart(s.weeks)}</div>

    <div class="grid2">
      <div class="box"><h2>Most Visited Pages <span class="tag tag-muted">4 weeks</span></h2>${statsTable(s.topPages, "Page")}</div>
      <div class="box"><h2>Where Visitors Came From <span class="tag tag-muted">4 weeks</span></h2>${statsTable(
        s.topRefs.map((r) => ({ ...r, key: r.key === "direct" ? "Direct / saved link" : r.key })),
        "Source"
      )}</div>
    </div>

    <div class="box" style="margin-top:16px">
      <h2>Website Change Request Queue <span class="tag">${remaining} updates left this month</span></h2>
      <form method="post" action="${esc(postBase)}/requests" style="margin-bottom:16px">
        <div class="form-row">
          <div style="grid-column:span 2"><input name="title" required placeholder="What would you like updated? e.g. Add new winter service pricing or upload 3 project photos"></div>
          <div><select name="category">
            <option value="content">Content / Copy</option>
            <option value="photos">Photos / Visuals</option>
            <option value="services">Services / Fleet</option>
            <option value="pricing">Pricing / Offers</option>
            <option value="contact">Hours / Contact</option>
          </select></div>
        </div>
        <div class="form-row">
          <div style="grid-column:span 2"><textarea name="details" rows="2" placeholder="Optional details, exact wording, or page link..."></textarea></div>
          <div style="display:flex;align-items:flex-end"><button class="btn" type="submit" style="width:100%">Submit Update Request</button></div>
        </div>
      </form>
      <div style="overflow-x:auto">${reqRows}</div>
    </div>

    ${leadsBlock}
    ${adminProfileEditor}

    <div class="upgrade-card">
      <div style="max-width:650px">
        <span class="tag" style="margin-bottom:6px">Try the demo · ${esc(demoTool.module)}</span>
        <h2 style="margin:4px 0 6px">Your website brings the work in. What would help you run it?</h2>
        <p class="muted" style="margin:0;color:#DCE7E1">Bookings, jobs, timesheets, safety records. Discover the tools we're building for owner-led businesses, and try them for yourself.</p>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <a class="btn" href="${esc(demoTool.demoUrl)}" target="_blank" rel="noopener">Discover the tools ↗</a>
        <a class="btn btn-ghost" href="https://websiterental.co.nz/?interest=systemshire_early_access#preview">Be first in line →</a>
      </div>
    </div>

    <p class="note">How we count: each page opened counts as one visit; Call, Text, Email and Form events are recorded anonymously with zero cookies, IP addresses, or personal tracking. Questions? <a href="mailto:richard@systemshire.com">richard@systemshire.com</a></p>`
  );
}

export function adminPage(rows, leads, requests, base, flash = "", monthSlots = { monthKey: "", limit: 5, slots: [] }) {
  const totalVisits = rows.reduce((a, r) => a + r.stats.sum.thisWeek.visits, 0);
  const totalEnq = rows.reduce(
    (a, r) => a + r.stats.sum.thisWeek.call + r.stats.sum.thisWeek.sms + r.stats.sum.thisWeek.email + r.stats.sum.thisWeek.form,
    0
  );
  const openReqs = requests.filter((r) => r.status === "open" || r.status === "in_progress").length;
  const newLeads = leads.filter((l) => l.status === "new" || l.status === "preview_building").length;
  const activeSlots = monthSlots?.slots || [];
  const slotLimit = Number(monthSlots?.limit || 5);
  const slotsLeft = Math.max(0, slotLimit - activeSlots.length);

  const slotRows = activeSlots.length
    ? activeSlots
        .map(
          (sl) => `<tr>
          <td><span class="tag">#${esc(sl.slot_number)} of ${slotLimit}</span></td>
          <td>
            <strong>${esc(sl.business_name)}</strong> <span class="muted">${esc(sl.ref_code)}</span>
            <br><span class="muted">${esc(sl.contact_name || "")}${sl.email ? ` · ${esc(sl.email)}` : ""}${sl.phone ? ` · ${esc(sl.phone)}` : ""}</span>
          </td>
          <td>${esc(sl.vertical)}<br><span class="muted">${esc(sl.country)}</span></td>
          <td class="n">
            <form method="post" action="${esc(base)}/leads/${sl.lead_id}/release" style="display:flex;gap:6px;justify-content:flex-end;align-items:center;flex-wrap:wrap" onsubmit="return confirm('Release preview place #${esc(sl.slot_number)} (${esc(sl.business_name)}) so another business can take it?')">
              <select name="reason" style="width:auto;padding:5px 8px;font-size:12px">
                <option value="released">Release place</option>
                <option value="test">Mark test &amp; release</option>
                <option value="spam">Mark spam &amp; release</option>
              </select>
              <button class="btn btn-xs" type="submit">Release</button>
            </form>
          </td>
        </tr>`
        )
        .join("")
    : `<tr><td colspan="4" class="muted">No preview places taken yet in ${esc(monthSlots?.monthKey || "this month")} (${slotLimit} of ${slotLimit} open).</td></tr>`;

  const siteRows = rows
    .map(({ site, stats, profile }) => {
      const t = stats.sum.thisWeek;
      const l = stats.sum.lastWeek;
      const enq = t.call + t.sms + t.email + t.form;
      return `<tr>
        <td>
          <a href="${esc(base)}/${esc(site.id)}" style="font-weight:700">${esc(site.name)}</a>
          ${site.hidden ? '<span class="tag tag-muted">hidden</span>' : ""}
          <br><span class="muted">${esc(site.domain)} · ${esc(profile?.plan_tier || "Silver")} · ${esc(profile?.vertical || "general")}</span>
        </td>
        <td class="n">${n0(t.visits)}<br>${change(t.visits, l.visits)}</td>
        <td class="n">${n0(enq)}</td>
        <td>${statusTag(profile?.systemshire_stage || "pillar_2")}</td>
        <td>${stats.lastDay ? esc(fmt(stats.lastDay, { day: "numeric", month: "short" })) : '<span class="muted">not connected</span>'}</td>
        <td class="n">
          <form method="post" action="${esc(base)}/${esc(site.id)}/link" onsubmit="return confirm('Generate a new private client link for ${esc(site.name)}? Any older link will stop working.')">
            <button class="btn btn-xs" type="submit">${site.token_hash ? "Rotate Link" : "Make Link"}</button>
          </form>
        </td>
      </tr>`;
    })
    .join("");

  const leadRows = leads.length
    ? leads
        .map(
          (ld) => `<tr>
          <td>
            <strong>${esc(ld.business_name)}</strong> <span class="muted">${esc(ld.ref_code)}</span>
            ${ld.slot_status && ld.slot_status !== "none" ? ` <span class="tag ${ld.slot_status === "claimed" ? "tag-ok" : ld.slot_status === "waitlist" ? "tag-info" : "tag-muted"}">${esc(ld.slot_status)}${ld.quota_month ? ` · ${esc(ld.quota_month)}` : ""}</span>` : ""}
            <br><span class="muted">${esc(ld.contact_name || "")}${ld.email ? ` · ${esc(ld.email)}` : ""}${ld.phone ? ` · ${esc(ld.phone)}` : ""}</span>
            ${ld.current_tools ? `<br><span style="font-size:12.5px;color:#F3CA7A">Uses now: ${esc(ld.current_tools)}</span>` : ""}
            ${ld.notes ? `<br><span style="font-size:12.5px;color:#D5E0DA">${esc(ld.notes)}</span>` : ""}
            ${leadActionButtons(ld)}
          </td>
          <td>${esc(ld.vertical)}<br><span class="muted">${esc(ld.country)} (${esc(ld.currency)})</span></td>
          <td>${esc(ld.plan)}<br><span class="muted">${esc(ld.interest.replace(/_/g, " "))}</span></td>
          <td>
            <form method="post" action="${esc(base)}/leads/${ld.id}" style="display:flex;gap:6px;align-items:center;margin-bottom:6px">
              <select name="status" style="width:auto;padding:5px 8px;font-size:12.5px">${["new", "preview_building", "preview_sent", "active_client", "systemshire_qualified", "archived"]
                .map((st) => `<option value="${st}"${ld.status === st ? " selected" : ""}>${st.replace(/_/g, " ")}</option>`)
                .join("")}</select>
              <button class="btn btn-xs" type="submit">Save</button>
            </form>
            ${
              ld.slot_status === "claimed"
                ? `<form method="post" action="${esc(base)}/leads/${ld.id}/release" style="display:flex;gap:6px;align-items:center" onsubmit="return confirm('Release this monthly preview place?')">
                    <input type="hidden" name="reason" value="released">
                    <button class="btn btn-ghost btn-xs" type="submit">Release Place</button>
                  </form>`
                : ""
            }
          </td>
        </tr>`
        )
        .join("")
    : `<tr><td colspan="4" class="muted">No website preview enquiries logged yet. Submissions from websiterental.co.nz appear here immediately.</td></tr>`;

  const reqRows = requests.length
    ? requests
        .map(
          (r) => `<tr>
          <td><strong>${esc(r.site_id)}</strong><br><span class="muted">${esc(r.category)} · ${esc(String(r.created_at || "").slice(0, 10))}</span></td>
          <td><strong>${esc(r.title)}</strong>${r.details ? `<br><span class="muted">${esc(r.details)}</span>` : ""}</td>
          <td>
            <form method="post" action="${esc(base)}/requests/${r.id}" style="display:grid;grid-template-columns:1fr auto;gap:6px">
              <select name="status" style="padding:5px 8px;font-size:12.5px">${["open", "in_progress", "completed", "cancelled"]
                .map((st) => `<option value="${st}"${r.status === st ? " selected" : ""}>${st.replace(/_/g, " ")}</option>`)
                .join("")}</select>
              <button class="btn btn-xs" type="submit">Update</button>
              <input name="admin_note" value="${esc(r.admin_note || "")}" placeholder="Optional client-visible note..." style="grid-column:1/-1;padding:5px 8px;font-size:12.5px">
            </form>
          </td>
        </tr>`
        )
        .join("")
    : `<tr><td colspan="3" class="muted">No client change requests yet.</td></tr>`;

  const logoutBtn =
    base === "/admin"
      ? `<form method="post" action="/admin/logout" style="margin:0"><button class="btn btn-ghost btn-xs" type="submit">Sign Out</button></form>`
      : "";

  return shell(
    "Admin Command Centre · WebsiteRental by SystemsHire",
    `${header(
      "Admin Command Centre",
      `<a class="btn btn-ghost btn-xs" href="https://websiterental.co.nz/" target="_blank" rel="noopener">Live Site ↗</a><a class="btn btn-ghost btn-xs" href="https://systemshire.com/" target="_blank" rel="noopener">SystemsHire ↗</a>${logoutBtn}`
    )}
    ${flash ? `<div class="banner">${esc(flash)}</div>` : ""}
    <h1>Portfolio &amp; Funnel Command Centre</h1>
    <p class="muted" style="margin:0 0 14px">Private operator dashboard for WebsiteRental &amp; SystemsHire.</p>

    <div class="tiles">
      <div class="tile"><small>Rented Sites</small><b>${rows.length}</b><small class="muted">Tracked via D1 beacon</small></div>
      <div class="tile"><small>Portfolio Visits (Week)</small><b>${n0(totalVisits)}</b><small class="muted">${n0(totalEnq)} total enquiries this week</small></div>
      <div class="tile"><small>Free Previews (${esc(monthSlots?.monthKey || "NZ")})</small><b>${slotsLeft} / ${slotLimit} left</b><small class="muted">${activeSlots.length} taken this month</small></div>
      <div class="tile"><small>Open Preview Leads</small><b>${newLeads}</b><small class="muted">${openReqs} open change requests</small></div>
    </div>

    <div class="box" style="overflow-x:auto;margin-bottom:16px">
      <h2>Monthly Free Preview Places (${esc(monthSlots?.monthKey || "NZ time")}) <span class="tag ${slotsLeft > 0 ? "tag-ok" : ""}">${slotsLeft} of ${slotLimit} left</span></h2>
      <p class="muted" style="margin:-6px 0 12px">Resets automatically on the 1st of each month (New Zealand time). Release any place below if a request is spam, a test, or not proceeding.</p>
      <table>
        <thead><tr><th>Place</th><th>Business &amp; Contact</th><th>Vertical</th><th class="n">Release Place</th></tr></thead>
        <tbody>${slotRows}</tbody>
      </table>
    </div>

    <div class="box" style="overflow-x:auto;margin-bottom:16px">
      <h2>All Managed Sites <span class="tag">${rows.length} sites</span></h2>
      <table>
        <thead><tr><th>Site &amp; Plan</th><th class="n">Visits</th><th class="n">Enquiries</th><th>SystemsHire Stage</th><th>Last Visit</th><th class="n">Client Link</th></tr></thead>
        <tbody>${siteRows}</tbody>
      </table>
    </div>

    <details class="box" style="margin-bottom:16px">
      <summary>+ Onboard New Client Site to Portal</summary>
      <form method="post" action="${esc(base)}/sites" style="margin-top:14px">
        <div class="form-row">
          <div><label class="muted">Short Site ID *</label><input name="id" required placeholder="e.g. smith-electrical" pattern="[a-z0-9-]{2,32}"></div>
          <div><label class="muted">Business Name *</label><input name="name" required placeholder="e.g. Smith Electrical Ltd"></div>
          <div><label class="muted">Domain *</label><input name="domain" required placeholder="e.g. smithelectrical.co.nz"></div>
        </div>
        <div class="form-row">
          <div><label class="muted">Plan Tier</label><select name="plan_tier"><option>Bronze</option><option selected>Silver</option><option>Gold</option></select></div>
          <div><label class="muted">Vertical</label><select name="vertical"><option value="trades">Trades &amp; Field</option><option value="workshops">Workshops</option><option value="hire">Equipment Hire</option><option value="general">General</option></select></div>
          <div><label class="muted">Country</label><input name="country" value="NZ"></div>
        </div>
        <button class="btn btn-xs" type="submit">Create Site &amp; Enable Beacon</button>
      </form>
    </details>

    <div class="box" style="overflow-x:auto;margin-bottom:16px">
      <h2>WebsiteRental Preview Leads Inbox <span class="tag">${leads.length} leads</span></h2>
      <table>
        <thead><tr><th>Business &amp; Contact</th><th>Vertical &amp; Market</th><th>Plan &amp; Goal</th><th>Pipeline Stage</th></tr></thead>
        <tbody>${leadRows}</tbody>
      </table>
    </div>

    <div class="box" style="overflow-x:auto">
      <h2>Client Change Requests <span class="tag">${openReqs} active</span></h2>
      <table>
        <thead><tr><th>Site</th><th>Request</th><th>Status &amp; Client Note</th></tr></thead>
        <tbody>${reqRows}</tbody>
      </table>
    </div>`
  );
}

export function adminLoginPage(error = "", emailPrefill = "richard@systemshire.com") {
  const errHtml = error
    ? `<div style="background:rgba(252,165,165,.14);border:1px solid rgba(252,165,165,.4);color:#FECACA;padding:10px 14px;border-radius:10px;margin:0 0 14px;font-size:13.5px">${esc(error)}</div>`
    : "";
  return shell(
    "Admin Sign In · WebsiteRental by SystemsHire",
    `${header("Admin Sign In", `<a class="btn btn-ghost btn-xs" href="https://websiterental.co.nz/">← Back to Site</a>`)}
    <div class="box" style="max-width:460px;margin:48px auto;padding:28px">
      <span class="tag" style="margin-bottom:10px">Operator Access</span>
      <h1 style="font-size:30px;margin-bottom:6px">Admin Command Centre</h1>
      <p class="muted" style="margin:0 0 20px">Sign in with your operator email and Cloudflare admin passcode. Your browser stays signed in securely for 30 days.</p>
      ${errHtml}
      <form method="post" action="/admin/login" style="display:flex;flex-direction:column;gap:14px">
        <div>
          <label class="muted" for="admin-email" style="display:block;margin-bottom:5px">Operator Email</label>
          <input id="admin-email" name="email" type="email" required autocomplete="username" value="${esc(emailPrefill)}">
        </div>
        <div>
          <label class="muted" for="admin-passcode" style="display:block;margin-bottom:5px">Admin Passcode</label>
          <input id="admin-passcode" name="passcode" type="password" required autocomplete="current-password" placeholder="Enter your admin passcode">
        </div>
        <button class="btn" type="submit" style="width:100%;padding:12px 18px">Sign In to Command Centre →</button>
      </form>
      <p class="note" style="margin-top:16px">Need to change your passcode? Update the <code>ADMIN_PASSCODE</code> secret in Cloudflare Dashboard → Workers &amp; Pages → <code>websiterental-portal</code> → Settings → Variables and Secrets.</p>
    </div>`
  );
}

export function linkPage(site, link, base) {
  return shell(
    "New Private Client Link · WebsiteRental",
    `${header("Client Link Generated", `<a class="btn btn-ghost btn-xs" href="${esc(base)}">← Admin Command Centre</a>`)}
    <h1>Private Dashboard Link for ${esc(site.name)}</h1>
    <p class="muted">Copy and send this link directly to the business owner. For security, it is shown only once — generating a new link automatically invalidates any previous link.</p>
    <div class="linkbox">${esc(link)}</div>
    <p class="note">Beacon snippet for <strong>${esc(site.domain)}</strong>:<br><code>&lt;script defer src="https://portal.websiterental.co.nz/b.js" data-site="${esc(site.id)}"&gt;&lt;/script&gt;</code></p>`
  );
}

export function landingPage(msg) {
  return shell(
    "WebsiteRental Client Portal · by SystemsHire",
    `${header("Client Portal", `<a class="btn btn-ghost btn-xs" href="https://websiterental.co.nz/dashboard">Try Interactive Demo →</a><a class="btn btn-ghost btn-xs" href="/admin">Admin Sign In</a>`)}
    <div class="box" style="max-width:620px;margin:40px auto">
      <span class="tag" style="margin-bottom:10px">Pillar 2 · Digital Intelligence</span>
      <h1>${esc(msg)}</h1>
      <p class="muted">Paste your private WebsiteRental client token below, or explore our interactive public demo on websiterental.co.nz.</p>
      <form onsubmit="event.preventDefault();var v=document.getElementById('tok').value.trim();var m=v.match(/\\/p\\/([\\w-]{20,64})/)||v.match(/^([\\w-]{20,64})$/);if(m){location.href='/p/'+m[1];}else{alert('Please paste your private portal link or client token.');}" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px">
        <input id="tok" placeholder="Paste your private /p/... link or token" style="flex:1;min-width:220px">
        <button class="btn" type="submit">Open Dashboard →</button>
      </form>
      <p class="note">Not a client yet? <a href="https://websiterental.co.nz/dashboard">Try the interactive WebsiteRental dashboard demo</a> or <a href="https://systemshire.com" target="_blank" rel="noopener">explore SystemsHire ↗</a>.</p>
    </div>`
  );
}
