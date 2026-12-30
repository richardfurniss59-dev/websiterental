/* WebsiteRental — by SystemsHire | Interactive Platform, Live Quota & Sample Dashboard Engine */
(function () {
  "use strict";

  function escapeHtml(v) {
    return String(v ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }

  // ---------- 1. Mobile Navigation ----------
  const header = document.querySelector(".site-header");
  const toggle = document.getElementById("nav-toggle");
  if (header && toggle) {
    toggle.addEventListener("click", () => {
      const open = header.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  }

  // ---------- 2. Hero Interactive 3-Vertical Sample Preview ----------
  const VERTICAL_PREVIEWS = {
    trades: {
      url: "https://apexelectrical-hvac.example (sample)",
      tag: "SAMPLE · FIELD TRADES",
      brand: "Apex Electrical & HVAC",
      navRight: "Services · Commercial · 24/7 Callout",
      img: "/assets/vertical-trades.jpg",
      alt: "Master commercial electrician and HVAC specialist inspecting copper pipework and switchgear",
      headline: "Commercial electrical & climate systems, done right the first time.",
      sub: "Certified fault response, switchboard upgrades, and preventative HVAC maintenance across metro and regional sites.",
      cta: "Request Same-Day Quote",
      pills: ["24/7 Fault Callout", "Licensed Technicians", "Sample preview"],
      bridgeTitle: "Sample layout for Field Trades",
      bridgeSub: "We build a private live preview tailored to your actual business name, services, and service area.",
      verticalKey: "trades"
    },
    workshops: {
      url: "https://harbourmarine-diesel.example (sample)",
      tag: "SAMPLE · WORKSHOPS",
      brand: "Harbour Marine & Diesel",
      navRight: "Bay Bookings · Diagnostics · Fleet Care",
      img: "/assets/hero-operations.jpg",
      alt: "Workshop owner reviewing live bay schedules and job cards on a tablet in a sunlit workshop",
      headline: "Precision diesel, marine & heavy workshop care without the guesswork.",
      sub: "Book bay slots online, view transparent inspection scopes, and get fast turnaround for commercial fleets and vessels.",
      cta: "Book a Workshop Bay",
      pills: ["Diagnostic Bays", "Fleet Servicing", "Sample preview"],
      bridgeTitle: "Sample layout for Workshops",
      bridgeSub: "We build a private live preview tailored to your actual workshop capabilities, bays, and local area.",
      verticalKey: "workshops"
    },
    hire: {
      url: "https://southernaccess-hire.example (sample)",
      tag: "SAMPLE · EQUIPMENT HIRE",
      brand: "Southern Access & Hire",
      navRight: "Fleet Catalogue · Site Delivery · Account Hire",
      img: "/assets/hero-operations.jpg",
      alt: "Operations manager reviewing equipment hire fleet availability and dispatch schedules",
      headline: "Earthmoving, access & site equipment delivered on schedule.",
      sub: "Browse fleet categories, request day or project-rate quotes in 60 seconds, and keep every site moving.",
      cta: "Check Fleet Availability",
      pills: ["Excavators & Scissor Lifts", "Same-Day Dispatch", "Sample preview"],
      bridgeTitle: "Sample layout for Equipment Hire",
      bridgeSub: "We build a private live preview tailored to your actual fleet categories, delivery zones, and quote flow.",
      verticalKey: "hire"
    }
  };

  const tabButtons = document.querySelectorAll("[data-preview-tab]");
  function renderHeroPreview(key) {
    const d = VERTICAL_PREVIEWS[key];
    if (!d) return;
    tabButtons.forEach((btn) => {
      btn.setAttribute("aria-selected", String(btn.dataset.previewTab === key));
    });
    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    set("pv-url", d.url);
    set("pv-tag", d.tag);
    set("pv-brand", d.brand);
    set("pv-nav-right", d.navRight);
    set("pv-headline", d.headline);
    set("pv-sub", d.sub);
    set("pv-bridge-title", d.bridgeTitle);
    set("pv-bridge-sub", d.bridgeSub);

    const img = document.getElementById("pv-img");
    if (img) {
      img.src = d.img;
      img.alt = d.alt;
    }
    const pillsEl = document.getElementById("pv-pills");
    if (pillsEl) {
      pillsEl.innerHTML =
        `<span class="mini-cta">${escapeHtml(d.cta)}</span>` +
        d.pills.map((p) => `<span class="mini-pill">${escapeHtml(p)}</span>`).join("");
    }
    const actionLink = document.getElementById("pv-action-link");
    if (actionLink) {
      actionLink.href = "#preview";
      actionLink.dataset.selectVertical = d.verticalKey;
    }
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => renderHeroPreview(btn.dataset.previewTab));
  });

  // ---------- 3. Live Server-Counted Monthly Preview Quota ----------
  let currentQuota = window.__WR_QUOTA__ || null;

  function updateSubmitButtonLabel() {
    const submitBtn = document.querySelector("[data-quota-submit]");
    if (!submitBtn) return;
    const interestEl = document.getElementById("enquiry-interest");
    const interest = interestEl ? interestEl.value : "website_preview";

    if (interest === "systemshire_early_access") {
      submitBtn.textContent = "Be First in Line for SystemsHire →";
      return;
    }
    if (interest === "dashboard_demo") {
      submitBtn.textContent = "Request Dashboard Walkthrough →";
      return;
    }
    if (currentQuota && currentQuota.full) {
      submitBtn.textContent = `Join the list for ${currentQuota.next_month_name} →`;
    } else {
      submitBtn.textContent = "Claim My Free Live Preview →";
    }
  }

  function applyQuota(q) {
    if (!q || typeof q.remaining !== "number") return;
    currentQuota = q;
    const isFull = Boolean(q.full || q.remaining <= 0);
    const offerText =
      q.offer_text ||
      (isFull
        ? `This month's free previews are taken. Join the list for ${q.next_month_name}.`
        : `Five free previews each month. ${q.remaining} left in ${q.month_name}.`);

    document.querySelectorAll("[data-quota-text]").forEach((el) => {
      el.textContent = offerText;
    });

    document.querySelectorAll("[data-quota-pill]").forEach((el) => {
      el.classList.toggle("is-full", isFull);
    });

    document.querySelectorAll("[data-quota-cta]").forEach((el) => {
      const kind = el.dataset.quotaCta;
      if (isFull) {
        if (kind === "nav") {
          el.textContent = `Join ${q.next_month_name} List →`;
        } else if (kind === "hero") {
          el.textContent = `Join the list for ${q.next_month_name} →`;
        } else if (kind === "compact") {
          el.textContent = `Join ${q.next_month_name} list →`;
        } else if (kind === "vertical") {
          const lbl = el.dataset.verticalLabel || "";
          el.textContent = lbl ? `Join ${q.next_month_name} List (${lbl}) →` : `Join ${q.next_month_name} List →`;
        } else if (kind === "plan") {
          const lbl = el.dataset.planLabel || "";
          el.textContent = lbl ? `Join ${q.next_month_name} List (${lbl})` : `Join ${q.next_month_name} List`;
        }
      } else {
        if (kind === "nav") {
          el.textContent = "Claim Free Preview →";
        } else if (kind === "hero") {
          el.textContent = "Claim Your Free Live Preview →";
        } else if (kind === "compact") {
          el.textContent = "Build mine →";
        } else if (kind === "vertical") {
          const lbl = el.dataset.verticalLabel || "Website";
          const prefix = lbl === "Equipment Hire" ? "Preview an" : "Preview a";
          el.textContent = `${prefix} ${lbl} Site →`;
        } else if (kind === "plan") {
          const lbl = el.dataset.planLabel || "";
          el.textContent = lbl === "Silver" ? "Claim Free Silver Preview →" : `Claim Free ${lbl} Preview`;
        }
      }
    });

    const eyebrowEl = document.querySelector("[data-quota-eyebrow]");
    const headingEl = document.querySelector("[data-quota-form-heading]");
    const leadEl = document.querySelector("[data-quota-form-lead]");
    const previewOpt = document.querySelector("[data-quota-interest-preview]");

    if (isFull) {
      if (eyebrowEl) eyebrowEl.textContent = `${q.month_name} Free Previews Taken · ${q.next_month_name} List Open`;
      if (headingEl) headingEl.textContent = `This month's free previews are taken. Join the list for ${q.next_month_name}.`;
      if (leadEl) {
        leadEl.textContent = `Our five free previews for ${q.month_name} are taken, and the form stays open for ${q.next_month_name}. Send your brief below to hold your place on next month's list (resets 1st of the month, New Zealand time).`;
      }
      if (previewOpt) previewOpt.textContent = `Join the list for ${q.next_month_name} (Free Preview)`;
    } else {
      if (eyebrowEl) eyebrowEl.textContent = "Free Private Website Preview";
      if (headingEl) headingEl.textContent = "See your business looking unmistakably confident online.";
      if (leadEl) {
        leadEl.textContent =
          "Submit your details below. Your request goes straight into our build desk (no clunky email app popups) with an instant reference number.";
      }
      if (previewOpt) previewOpt.textContent = "Free Live Website Preview";
    }

    updateSubmitButtonLabel();
  }

  async function refreshQuotaFromServer() {
    try {
      const res = await fetch("/api/preview-quota", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.ok) applyQuota(data);
    } catch {
      // Keep SSR quota if offline
    }
  }

  if (currentQuota) applyQuota(currentQuota);
  refreshQuotaFromServer();

  // ---------- 4. International Currency Guide Switcher ----------
  const CURRENCIES = {
    NZD: { symbol: "$", rate: 1, suffix: "NZD", taxNote: "+ GST (NZ) · Base billing currency", approx: false },
    USD: { symbol: "$", rate: 0.59, suffix: "USD", taxNote: "Approx. guide · Billed in NZD (no NZ GST for overseas clients)", approx: true },
    AUD: { symbol: "$", rate: 0.91, suffix: "AUD", taxNote: "Approx. guide · Billed in NZD (zero-rated export outside NZ)", approx: true },
    GBP: { symbol: "£", rate: 0.47, suffix: "GBP", taxNote: "Approx. guide · Billed in NZD (zero-rated export outside NZ)", approx: true }
  };

  let activeCurrency = "NZD";
  const currencyBtns = document.querySelectorAll("[data-currency]");

  function updateCurrency(code) {
    const cfg = CURRENCIES[code] || CURRENCIES.NZD;
    activeCurrency = code;
    currencyBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.currency === code)));

    const noteEl = document.getElementById("currency-tax-note");
    if (noteEl) noteEl.textContent = cfg.taxNote;

    document.querySelectorAll("[data-nzd-monthly]").forEach((el) => {
      const nzd = Number(el.dataset.nzdMonthly);
      const val = cfg.approx ? Math.round(nzd * cfg.rate) : nzd;
      el.textContent = `${cfg.approx ? "~" : ""}${cfg.symbol}${val}`;
    });

    document.querySelectorAll("[data-nzd-unit]").forEach((el) => {
      el.textContent = cfg.approx ? `${cfg.suffix} / mo` : `/ mo + GST`;
    });

    document.querySelectorAll("[data-nzd-six]").forEach((el) => {
      const nzd = Number(el.dataset.nzdSix);
      const sixNzd = nzd * 6;
      const sixVal = cfg.approx ? Math.round(sixNzd * cfg.rate) : sixNzd;
      if (cfg.approx) {
        el.textContent = `~${cfg.symbol}${sixVal.toLocaleString()} ${cfg.suffix} / 6 mos (NZD $${sixNzd.toLocaleString()} base)`;
      } else {
        el.textContent = `NZD $${sixNzd.toLocaleString()} + GST every 6 months · 24-mo term`;
      }
    });

    const formCurr = document.getElementById("enquiry-currency");
    if (formCurr) formCurr.value = code;
  }

  currencyBtns.forEach((btn) => {
    btn.addEventListener("click", () => updateCurrency(btn.dataset.currency));
  });

  // ---------- 5. Pre-fill Form from Vertical / Plan / SystemsHire CTAs & URL Params ----------
  function prefillForm({ vertical, plan, interest }) {
    const vEl = document.getElementById("enquiry-vertical");
    const pEl = document.getElementById("enquiry-plan");
    const iEl = document.getElementById("enquiry-interest");
    if (vertical && vEl) vEl.value = vertical;
    if (plan && pEl) pEl.value = plan;
    if (interest && iEl) {
      iEl.value = interest;
      updateSubmitButtonLabel();
    }
  }

  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-select-vertical], [data-select-plan], [data-select-interest]");
    if (!trigger) return;
    prefillForm({
      vertical: trigger.dataset.selectVertical,
      plan: trigger.dataset.selectPlan,
      interest: trigger.dataset.selectInterest
    });
    const bizInput = document.getElementById("enquiry-business");
    if (bizInput && trigger.getAttribute("href") === "#preview") {
      setTimeout(() => bizInput.focus({ preventScroll: true }), 350);
    }
  });

  const interestSelect = document.getElementById("enquiry-interest");
  if (interestSelect) {
    interestSelect.addEventListener("change", updateSubmitButtonLabel);
  }

  const params = new URLSearchParams(window.location.search);
  if (params.get("vertical") || params.get("plan") || params.get("interest")) {
    prefillForm({
      vertical: params.get("vertical"),
      plan: params.get("plan"),
      interest: params.get("interest")
    });
  }

  // ---------- 6. Real Server-Side Enquiry Form (POST /api/enquiry) ----------
  const enquiryForm = document.getElementById("preview-enquiry-form");
  if (enquiryForm) {
    enquiryForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const statusEl = document.getElementById("enquiry-status");
      const submitBtn = enquiryForm.querySelector('button[type="submit"]');

      const fd = new FormData(enquiryForm);
      const payload = {
        business_name: fd.get("business_name"),
        contact_name: fd.get("contact_name"),
        vertical: fd.get("vertical"),
        country: fd.get("country"),
        currency: fd.get("currency") || activeCurrency,
        phone: fd.get("phone"),
        email: fd.get("email"),
        plan: fd.get("plan"),
        current_url: fd.get("current_url"),
        current_tools: fd.get("current_tools"),
        interest: fd.get("interest"),
        notes: fd.get("notes"),
        company_fax: fd.get("company_fax")
      };

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Submitting your request...";
      }
      if (statusEl) {
        statusEl.className = "form-status";
        statusEl.textContent = "";
      }

      try {
        const res = await fetch("/api/enquiry", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error(data.error || "Could not submit your request. Please try again.");
        }

        if (data.quota) {
          applyQuota(data.quota);
        } else {
          refreshQuotaFromServer();
        }

        if (statusEl) {
          statusEl.className = "form-status is-success";
          let title = `Request received — Ref ${escapeHtml(data.ref_code)}.`;
          if (data.slot_status === "claimed") {
            title = `Free preview place confirmed — Ref ${escapeHtml(data.ref_code)}.`;
          } else if (data.slot_status === "waitlist") {
            title = `Added to the ${escapeHtml(data.waitlist_month || "next month")} list — Ref ${escapeHtml(data.ref_code)}.`;
          } else if (data.slot_status === "duplicate") {
            title = `Details added to your existing place — Ref ${escapeHtml(data.existing_ref_code || data.ref_code)}.`;
          } else if (data.slot_status === "test") {
            title = `Test submission logged — Ref ${escapeHtml(data.ref_code)} (no place used).`;
          }
          statusEl.innerHTML =
            `<strong>${title}</strong><br>${escapeHtml(data.message || "")}`;
        }
        enquiryForm.reset();
        updateCurrency(activeCurrency);
      } catch (err) {
        if (statusEl) {
          statusEl.className = "form-status is-error";
          statusEl.textContent = err.message || "Something went wrong. Please email richard@systemshire.com directly.";
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          updateSubmitButtonLabel();
        }
      }
    });
  }

  // ---------- 7. Interactive Sample Dashboard Engine (All Data Clearly Labelled) ----------
  const DEMO_WORKSPACES = {
    trades: {
      name: "Apex Electrical & HVAC",
      domain: "apexelectrical-hvac.example",
      region: "New Zealand / Australia",
      plan: "Silver · $109 NZD/mo",
      updatesLimit: 3,
      updatesUsed: 1,
      visitsWeek: 418,
      visitsDelta: "+19% vs last week",
      enquiriesWeek: 27,
      enquiriesDelta: "+24% vs last week",
      convRate: "6.5%",
      uptime: "99.98%",
      breakdown: { call: 14, sms: 6, email: 3, form: 4 },
      weeks: [
        { label: "13 Oct", visits: 240, enquiries: 12 },
        { label: "20 Oct", visits: 265, enquiries: 14 },
        { label: "27 Oct", visits: 290, enquiries: 16 },
        { label: "3 Nov", visits: 282, enquiries: 15 },
        { label: "10 Nov", visits: 318, enquiries: 19 },
        { label: "17 Nov", visits: 344, enquiries: 21 },
        { label: "24 Nov", visits: 330, enquiries: 18 },
        { label: "1 Dec", visits: 372, enquiries: 22 },
        { label: "8 Dec", visits: 391, enquiries: 24 },
        { label: "15 Dec", visits: 385, enquiries: 23 },
        { label: "22 Dec", visits: 352, enquiries: 22 },
        { label: "29 Dec", visits: 418, enquiries: 27 }
      ],
      topPages: [
        { page: "/commercial-switchboards", views: 412 },
        { page: "/24-7-fault-callout", views: 348 },
        { page: "/hvac-maintenance", views: 294 },
        { page: "/request-quote", views: 219 }
      ],
      topRefs: [
        { source: "google.com (organic & maps)", views: 792 },
        { source: "Direct / saved link", views: 264 },
        { source: "nocowboys / trade directory", views: 118 },
        { source: "linkedin.com", views: 61 }
      ],
      leads: [
        { id: "LD-41", from: "Kerr Commercial Group", channel: "Web Form", summary: "3-phase switchboard compliance quote — 4 units", status: "New", time: "2h ago" },
        { id: "LD-40", from: "M. Patel (Facilities)", channel: "Phone Call", summary: "Quarterly HVAC preventative service contract quote", status: "Quoted", time: "Yesterday" },
        { id: "LD-39", from: "Northport Logistics", channel: "SMS Tap", summary: "Urgent warehouse lighting circuit fault", status: "Booked", time: "2 days ago" }
      ],
      requests: [
        { title: "Add thermal imaging inspection photos to Commercial page", category: "Photos", status: "Completed", date: "19 Dec" }
      ],
      demoUrl: "https://systemshire.com/modules/intelligence",
      demoLabel: "Try Management Intelligence demo ↗"
    },
    workshops: {
      name: "Harbour Marine & Diesel",
      domain: "harbourmarine-diesel.example",
      region: "United Kingdom / NZ",
      plan: "Gold · $189 NZD/mo",
      updatesLimit: 5,
      updatesUsed: 2,
      visitsWeek: 564,
      visitsDelta: "+28% vs last week",
      enquiriesWeek: 34,
      enquiriesDelta: "+31% vs last week",
      convRate: "6.0%",
      uptime: "99.99%",
      breakdown: { call: 16, sms: 4, email: 5, form: 9 },
      weeks: [
        { label: "13 Oct", visits: 310, enquiries: 16 },
        { label: "20 Oct", visits: 335, enquiries: 18 },
        { label: "27 Oct", visits: 360, enquiries: 20 },
        { label: "3 Nov", visits: 390, enquiries: 22 },
        { label: "10 Nov", visits: 412, enquiries: 24 },
        { label: "17 Nov", visits: 438, enquiries: 25 },
        { label: "24 Nov", visits: 465, enquiries: 27 },
        { label: "1 Dec", visits: 492, enquiries: 29 },
        { label: "8 Dec", visits: 510, enquiries: 30 },
        { label: "15 Dec", visits: 528, enquiries: 31 },
        { label: "22 Dec", visits: 498, enquiries: 26 },
        { label: "29 Dec", visits: 564, enquiries: 34 }
      ],
      topPages: [
        { page: "/book-diagnostic-bay", views: 522 },
        { page: "/marine-diesel-overhaul", views: 419 },
        { page: "/commercial-fleet-care", views: 341 },
        { page: "/injector-testing", views: 215 }
      ],
      topRefs: [
        { source: "google.com (organic & maps)", views: 980 },
        { source: "Direct / repeat fleet clients", views: 382 },
        { source: "marina-directory.co.uk", views: 144 },
        { source: "youtube.com (engine rebuilds)", views: 89 }
      ],
      leads: [
        { id: "LD-88", from: "Solent Charter Vessels", channel: "Web Form", summary: "Twin Volvo Penta 600hr service + cooling flush", status: "New", time: "45m ago" },
        { id: "LD-87", from: "B. Henderson Haulage", channel: "Phone Call", summary: "Fleet of 6 tippers — quarterly brake & diagnostic schedule", status: "Quoted", time: "Yesterday" },
        { id: "LD-86", from: "Coastal Ferry Ops", channel: "Email", summary: "Emergency alternator & injector diagnostic slot", status: "Booked", time: "3 days ago" }
      ],
      requests: [
        { title: "Update January bay lead-time banner to 48-hour turnaround", category: "Content", status: "In Progress", date: "28 Dec" },
        { title: "Publish new marine generator servicing rate table", category: "Pricing", status: "Completed", date: "14 Dec" }
      ],
      demoUrl: "https://systemshire.com/modules/workshop",
      demoLabel: "Try Workshop & Jobs demo ↗"
    },
    hire: {
      name: "Southern Access & Hire",
      domain: "southernaccess-hire.example",
      region: "Australia / North America",
      plan: "Gold · $189 NZD/mo",
      updatesLimit: 5,
      updatesUsed: 1,
      visitsWeek: 692,
      visitsDelta: "+22% vs last week",
      enquiriesWeek: 46,
      enquiriesDelta: "+18% vs last week",
      convRate: "6.6%",
      uptime: "99.99%",
      breakdown: { call: 19, sms: 8, email: 6, form: 13 },
      weeks: [
        { label: "13 Oct", visits: 420, enquiries: 24 },
        { label: "20 Oct", visits: 455, enquiries: 28 },
        { label: "27 Oct", visits: 488, enquiries: 30 },
        { label: "3 Nov", visits: 512, enquiries: 33 },
        { label: "10 Nov", visits: 540, enquiries: 35 },
        { label: "17 Nov", visits: 565, enquiries: 36 },
        { label: "24 Nov", visits: 590, enquiries: 39 },
        { label: "1 Dec", visits: 618, enquiries: 41 },
        { label: "8 Dec", visits: 642, enquiries: 42 },
        { label: "15 Dec", visits: 655, enquiries: 44 },
        { label: "22 Dec", visits: 610, enquiries: 39 },
        { label: "29 Dec", visits: 692, enquiries: 46 }
      ],
      topPages: [
        { page: "/fleet/scissor-lifts", views: 640 },
        { page: "/fleet/mini-excavators", views: 582 },
        { page: "/trade-account-rates", views: 418 },
        { page: "/delivery-calculator", views: 312 }
      ],
      topRefs: [
        { source: "google.com (local & commercial)", views: 1210 },
        { source: "Direct / trade accounts", views: 495 },
        { source: "builders-network.com.au", views: 186 },
        { source: "bing.com", views: 94 }
      ],
      leads: [
        { id: "LD-112", from: "Vanguard Civil Pty", channel: "Web Form", summary: "2x 5T excavators + 19ft scissor lift — 3-week project hire", status: "New", time: "1h ago" },
        { id: "LD-111", from: "T. Kowalski Builders", channel: "Phone Call", summary: "Weekend knuckle boom delivery to industrial park", status: "Booked", time: "5h ago" },
        { id: "LD-110", from: "Metro Fitouts", channel: "SMS Tap", summary: "Extend scaffold tower hire by 7 days", status: "Quoted", time: "Yesterday" }
      ],
      requests: [
        { title: "Add 3 new electric 26ft scissor lifts to Fleet Catalogue", category: "Services", status: "Completed", date: "21 Dec" }
      ],
      demoUrl: "https://systemshire.com/modules/hire",
      demoLabel: "Try Booking & Hire demo ↗"
    }
  };

  function buildChartSvg(weeks) {
    const W = 640, H = 220, L = 42, R = 16, T = 18, B = 32;
    const maxV = Math.max(20, ...weeks.map((w) => w.visits));
    const nice = Math.ceil(maxV / 50) * 50;
    const x = (i) => L + (i * (W - L - R)) / (weeks.length - 1);
    const y = (v) => T + (H - T - B) * (1 - v / nice);
    const maxE = Math.max(10, ...weeks.map((w) => w.enquiries));
    const yE = (v) => T + (H - T - B) * (1 - (v / (maxE * 1.45)));

    let grid = "";
    for (let k = 0; k <= 4; k++) {
      const v = (nice * k) / 4;
      grid += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="rgba(245,242,235,0.1)"/>`;
      grid += `<text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#9BB0A5" font-family="JetBrains Mono, monospace">${Math.round(v)}</text>`;
    }
    weeks.forEach((w, i) => {
      if (i % 2 === 0 || i === weeks.length - 1) {
        grid += `<text x="${x(i)}" y="${H - 10}" text-anchor="middle" font-size="11" fill="#9BB0A5" font-family="JetBrains Mono, monospace">${escapeHtml(w.label)}</text>`;
      }
    });

    const vPts = weeks.map((w, i) => `${x(i).toFixed(1)},${y(w.visits).toFixed(1)}`).join(" ");
    const vArea = `${L},${H - B} ${vPts} ${W - R},${H - B}`;
    const ePts = weeks.map((w, i) => `${x(i).toFixed(1)},${yE(w.enquiries).toFixed(1)}`).join(" ");

    const vDots = weeks.map((w, i) =>
      `<circle cx="${x(i).toFixed(1)}" cy="${y(w.visits).toFixed(1)}" r="3.6" fill="#C99335"><title>${escapeHtml(w.label)} (sample): ${w.visits} visits</title></circle>`
    ).join("");
    const eDots = weeks.map((w, i) =>
      `<circle cx="${x(i).toFixed(1)}" cy="${yE(w.enquiries).toFixed(1)}" r="3.4" fill="#6EE7B7"><title>${escapeHtml(w.label)} (sample): ${w.enquiries} enquiries</title></circle>`
    ).join("");

    return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block" role="img" aria-label="Sample 12-week website visits and enquiries chart">
      <defs>
        <linearGradient id="wrArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#C99335" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="#C99335" stop-opacity="0.0"/>
        </linearGradient>
      </defs>
      ${grid}
      <polygon points="${vArea}" fill="url(#wrArea)"/>
      <polyline fill="none" stroke="#C99335" stroke-width="2.6" stroke-linejoin="round" points="${vPts}"/>
      <polyline fill="none" stroke="#6EE7B7" stroke-width="2.2" stroke-dasharray="5 3" stroke-linejoin="round" points="${ePts}"/>
      ${vDots}${eDots}
    </svg>`;
  }

  let activeDemoKey = "trades";
  const demoBtns = document.querySelectorAll("[data-demo-ws]");

  function renderDemoWorkspace(key) {
    const ws = DEMO_WORKSPACES[key];
    if (!ws) return;
    activeDemoKey = key;
    demoBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.demoWs === key)));

    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    set("dm-name", ws.name);
    set("dm-meta", `${ws.domain} (sample) · ${ws.region} · ${ws.plan}`);
    set("dm-visits", ws.visitsWeek.toLocaleString());
    set("dm-visits-delta", `${ws.visitsDelta} (sample)`);
    set("dm-enquiries", ws.enquiriesWeek.toLocaleString());
    set("dm-enquiries-delta", `${ws.enquiriesDelta} (sample)`);
    set("dm-conv", ws.convRate);
    set("dm-updates", `${Math.max(0, ws.updatesLimit - ws.updatesUsed)} / ${ws.updatesLimit}`);
    set("dm-updates-sub", `${ws.updatesUsed} used this month · ${ws.uptime} uptime (sample)`);
    set("dm-breakdown", `${ws.breakdown.call} calls · ${ws.breakdown.sms} texts · ${ws.breakdown.email} emails · ${ws.breakdown.form} forms (sample)`);

    const toolLink = document.getElementById("dm-tool-link");
    if (toolLink) {
      toolLink.href = ws.demoUrl;
      toolLink.textContent = ws.demoLabel;
    }

    const chartEl = document.getElementById("dm-chart");
    if (chartEl) chartEl.innerHTML = buildChartSvg(ws.weeks);

    const pagesEl = document.getElementById("dm-pages");
    if (pagesEl) {
      pagesEl.innerHTML = ws.topPages
        .map((p) => `<tr><td>${escapeHtml(p.page)} <span class="sample-tag" style="font-size:9px;margin-left:4px">Sample</span></td><td class="num">${p.views}</td></tr>`)
        .join("");
    }

    const refsEl = document.getElementById("dm-refs");
    if (refsEl) {
      refsEl.innerHTML = ws.topRefs
        .map((r) => `<tr><td>${escapeHtml(r.source)} <span class="sample-tag" style="font-size:9px;margin-left:4px">Sample</span></td><td class="num">${r.views}</td></tr>`)
        .join("");
    }

    const leadsEl = document.getElementById("dm-leads");
    if (leadsEl) {
      leadsEl.innerHTML = ws.leads.map((l, idx) => {
        const cls = l.status === "Booked" ? "status-done" : l.status === "Quoted" ? "status-progress" : "status-open";
        return `<tr>
          <td>
            <strong style="color:#F5F2EB">${escapeHtml(l.from)}</strong>
            <span class="sample-tag" style="font-size:9px;margin-left:6px">Sample lead</span>
            <br><span style="font-size:12px;color:#9BB0A5">${escapeHtml(l.summary)}</span>
          </td>
          <td>${escapeHtml(l.channel)}<br><span style="font-size:11.5px;color:#9BB0A5">${escapeHtml(l.time)}</span></td>
          <td class="num"><button type="button" class="status-chip ${cls}" data-cycle-lead="${idx}" style="border:0;cursor:pointer" title="Click to advance sample status">${escapeHtml(l.status)}</button></td>
        </tr>`;
      }).join("");
    }

    const reqEl = document.getElementById("dm-requests");
    if (reqEl) {
      reqEl.innerHTML = ws.requests.map((r) => {
        const cls = r.status === "Completed" ? "status-done" : r.status === "In Progress" ? "status-progress" : "status-open";
        return `<tr>
          <td>
            <strong style="color:#F5F2EB">${escapeHtml(r.title)}</strong>
            <span class="sample-tag" style="font-size:9px;margin-left:6px">Sample</span>
            <br><span style="font-size:12px;color:#9BB0A5">${escapeHtml(r.category)} · ${escapeHtml(r.date)}</span>
          </td>
          <td class="num"><span class="status-chip ${cls}">${escapeHtml(r.status)}</span></td>
        </tr>`;
      }).join("");
    }
  }

  if (demoBtns.length) {
    demoBtns.forEach((btn) => btn.addEventListener("click", () => renderDemoWorkspace(btn.dataset.demoWs)));
    renderDemoWorkspace("trades");
  }

  // Interactive lead status cycler inside sample dashboard
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cycle-lead]");
    if (!btn) return;
    const idx = Number(btn.dataset.cycleLead);
    const ws = DEMO_WORKSPACES[activeDemoKey];
    if (!ws || !ws.leads[idx]) return;
    const order = ["New", "Quoted", "Booked"];
    const next = order[(order.indexOf(ws.leads[idx].status) + 1) % order.length];
    ws.leads[idx].status = next;
    renderDemoWorkspace(activeDemoKey);
  });

  // Interactive sample Change Request submission
  const demoReqForm = document.getElementById("demo-request-form");
  if (demoReqForm) {
    demoReqForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const titleInput = document.getElementById("demo-req-title");
      const catInput = document.getElementById("demo-req-cat");
      const noteEl = document.getElementById("demo-req-feedback");
      const title = (titleInput?.value || "").trim();
      if (!title) return;

      const ws = DEMO_WORKSPACES[activeDemoKey];
      ws.requests.unshift({
        title,
        category: catInput?.value || "Content",
        status: "Open",
        date: "Just now"
      });
      ws.updatesUsed = Math.min(ws.updatesLimit, ws.updatesUsed + 1);
      renderDemoWorkspace(activeDemoKey);
      demoReqForm.reset();
      if (noteEl) {
        noteEl.textContent = "Queued in interactive sample! In your real client portal, this saves to D1 and notifies our build desk.";
      }
    });
  }

  // Direct Client Portal Token Launcher on /dashboard
  const portalLaunchForm = document.getElementById("portal-launch-form");
  if (portalLaunchForm) {
    portalLaunchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("portal-token-input");
      const err = document.getElementById("portal-launch-err");
      const raw = (input?.value || "").trim();
      if (!raw) return;

      const match = raw.match(/\/p\/([\w-]{20,64})/) || raw.match(/^([\w-]{20,64})$/);
      if (!match) {
        if (err) err.textContent = "Paste your full private portal link or 32-character client token.";
        return;
      }
      if (err) err.textContent = "";
      window.location.href = `https://portal.websiterental.co.nz/p/${match[1]}`;
    });
  }
})();
