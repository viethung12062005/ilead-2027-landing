/* Page shell: tabs, hero, promotion countdown, speakers, agenda, fee policy */
(function () {
  const { $, $$, esc, vnd } = U;
  const S = window.SITE;
  const TABS = ["overview", "conference", "vietnam", "venue", "fees", "merch", "register"];
  /* Old section anchors and friendly aliases map to a page. Agenda now lives on the Conference page. */
  const ALIAS = { home: "overview", about: "conference", speakers: "conference", agenda: "conference", shop: "merch", top: "overview" };
  const SECTION_LINKS = ["speakers", "agenda"]; /* aliases that should scroll to a section instead of the top */
  function setTab(name) {
    name = ALIAS[name] || name;
    if (!TABS.includes(name)) name = "overview";
    document.body.dataset.page = name;
    $$(".tab").forEach((s) => s.classList.toggle("active", s.id === "tab-" + name));
    $$("[data-tab]").forEach((a) => a.classList.toggle("active", a.dataset.tab === name));
    $("#nav").classList.remove("open");
    $("#menuBtn").setAttribute("aria-expanded", "false");
    $("#mobileCta").hidden = name === "register";
    document.title = (name === "overview" ? "" : $("#tab-" + name + " .page-title")?.textContent + " | ") + S.event.name + " | National Conference";
    $$("#tab-" + name + " .reveal").forEach((el) => el.classList.add("in"));
  }
  function fromHash() {
    if (location.hash === "#main") return; /* skip link: stay on the current page */
    const raw = location.hash.replace(/^#/, "");
    // Handle return URLs from Stripe / payOS (#orders?paid=ILD... or #orders?cancelled=ILD...)
    if (raw.startsWith("orders?")) {
      const params = new URLSearchParams(raw.slice("orders?".length));
      if (params.get("paid")) U.toast(`Payment submitted for ${params.get("paid")}. Check your e-mail for confirmation.`);
      else if (params.get("cancelled")) U.toast(`Checkout cancelled for ${params.get("cancelled")}.`);
      history.replaceState(null, "", "#home");
      setTab("overview");
      return;
    }
    // Strip magic-link verification tokens from URL history immediately after reading.
    if (raw.startsWith("verify=")) {
      history.replaceState(null, "", "#home");
      U.toast("Sign-in link received.");
      setTab("overview");
      return;
    }
    const target = raw.split("?")[0];
    setTab(target);
    const section = SECTION_LINKS.includes(target) ? document.getElementById(target) : null;
    if (section) section.scrollIntoView({ block: "start" });
    else window.scrollTo({ top: 0 });
  }
  window.addEventListener("hashchange", fromHash);
  $("#menuBtn").addEventListener("click", () => {
    const open = $("#nav").classList.toggle("open");
    $("#menuBtn").setAttribute("aria-expanded", String(open));
  });

  /* ---------- static content ---------- */
  document.title = `${S.event.name} | National Conference`;
  $("#heroDates").textContent = S.event.dates;
  $("#heroVenue").textContent = S.event.venue;
  const subParts = S.event.subtitle.split(". ");
  $("#heroSub").innerHTML = subParts.length > 1
    ? `${esc(subParts[0])}. <em>${esc(subParts.slice(1).join(". "))}</em>`
    : esc(S.event.subtitle);
  $("#aboutText").innerHTML = S.about.map((p) => `<p>${esc(p)}</p>`).join("");
  /* About Vietnam: the first sentence becomes the lead, the rest of it the pull-quote over the photo */
  const vnSentences = S.vietnam.intro[0].split(/(?<=\.)\s+/);
  $("#vnLead").textContent = vnSentences[0];
  $("#vnQuote").textContent = vnSentences.slice(1).join(" ");
  $("#vnIntro").innerHTML = S.vietnam.intro.slice(1).map((p) => `<p>${esc(p)}</p>`).join("");
  const card = ([k, v]) => `<div class="hl"><b>${esc(k)}</b><span>${esc(v)}</span></div>`;
  $("#vnHighlights").innerHTML = S.vietnam.highlights.map(([k, v, img, alt, w, h]) => `<article class="vn-row vn-reveal">${img ? `<div class="vn-row-img"><img src="${esc(img)}" alt="${esc(alt)}" width="${w}" height="${h}" loading="lazy" decoding="async" /></div>` : ""}<div class="vn-row-txt"><h3>${esc(k)}</h3><p>${esc(v)}</p></div></article>`).join("");
  $("#vnStats").innerHTML = (S.vietnam.stats || []).map(([v, l]) => `<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join("");
  $("#venueText").innerHTML = `<h3>${esc(S.venue.name)}</h3>` + S.venue.text.map((p) => `<p>${esc(p)}</p>`).join("");
  $("#venueInfo").innerHTML = S.venue.info.map(card).join("");
  $("#teasers").innerHTML = S.teasers.map(([k, v, h]) => `<a class="teaser" href="${esc(h)}"><b>${esc(k)}</b><span>${esc(v)}</span><em>Learn more</em></a>`).join("");
  $("#whoText").textContent = S.who;
  $("#whyList").innerHTML = S.why.map(([k, t], i) => `<li><span class="why-n">0${i + 1}</span><b>${esc(k)}</b><span>${esc(t)}</span></li>`).join("");
  $("#facts").innerHTML = S.stats.map(([v, l]) => `<div class="fact"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join("");
  $("#mailOc").textContent = S.event.contactEmail;
  $("#mailOc").href = "mailto:" + S.event.contactEmail;
  $("#mailFin").textContent = S.event.contactFinance;
  $("#mailFin").href = "mailto:" + S.event.contactFinance;
  $("#ig").href = S.event.instagram;

  /* ---------- speakers ---------- */
  $("#speakerTrack").innerHTML = S.speakers.map((s) => `
    <article class="speaker">
      <div class="avatar">${esc(s.name.trim()[0] || "?")}</div>
      <h3>${esc(s.name)}</h3><p class="muted">${esc(s.role)}</p><p>${esc(s.bio)}</p>
    </article>`).join("");
  const track = $("#speakerTrack");
  $("#carPrev").onclick = () => track.scrollBy({ left: -240, behavior: "smooth" });
  $("#carNext").onclick = () => track.scrollBy({ left: 240, behavior: "smooth" });

  /* ---------- agenda ---------- */
  let day = 0;
  function renderAgenda() {
    $("#agendaDays").innerHTML = S.agenda.map((d, i) =>
      `<button class="chip ${i === day ? "active" : ""}" data-day="${i}">${esc(d.day)} · ${esc(d.date)}</button>`).join("");
    $("#agendaBody").innerHTML = `<p class="day-theme">${esc(S.agenda[day].theme)}</p>` + S.agenda[day].items.map(([title, desc], i) => `<div class="tl-item"><span class="tl-dot"></span><div><small>Session ${i + 1} · time to be announced</small><strong>${esc(title)}</strong><p>${esc(desc)}</p></div></div>`).join("");
  }
  $("#agendaDays").addEventListener("click", (e) => {
    const b = e.target.closest("[data-day]");
    if (!b) return;
    day = +b.dataset.day;
    renderAgenda();
    try { localStorage.setItem("natco_agenda_day", day); } catch {}
  });
  day = Math.min(+localStorage.getItem("natco_agenda_day") || 0, S.agenda.length - 1);
  renderAgenda();

  /* ---------- fee policy ---------- */
  const F = S.fees;
  $("#feeTimeline").innerHTML = F.timeline.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join("");
  $("#feePackages").innerHTML = S.packages.map((p) => `<tr><td>${esc(p.name)}</td><td>${vnd(p.price)}</td></tr>`).join("");
  $("#feeSteps").innerHTML = F.payment.map((s) => `<li>${esc(s)}</li>`).join("");
  $("#feeLate").textContent = F.late;
  $("#feeCancel").textContent = F.cancellation;
  $("#feeSub").textContent = F.substitution;

  /* ---------- promotion: countdown + deals ---------- */
  const start = new Date(S.promo.startsAt).getTime();
  const end = new Date(S.promo.endsAt).getTime();
  let slots = null; // {dealId: left}

  function pad(n) { return String(n).padStart(2, "0"); }
  function renderCountdown() {
    const now = Date.now();
    const el = $("#countdown");
    if (now >= end) { el.innerHTML = '<p class="muted">Promotion ended.</p>'; return; }
    const target = now < start ? start : end;
    const label = now < start ? "Starts in" : "Ends in";
    let s = Math.max(0, Math.floor((target - now) / 1000));
    const d = Math.floor(s / 86400); s %= 86400;
    const h = Math.floor(s / 3600); s %= 3600;
    const m = Math.floor(s / 60); s %= 60;
    el.innerHTML = `<span class="muted" style="align-self:center">${label}</span>` +
      [["Days", d], ["Hours", h], ["Min", m], ["Sec", s]].map(([k, v]) => `<div><b>${pad(v)}</b>${k}</div>`).join("");
  }

  function renderDeals() {
    const now = Date.now();
    const live = now >= start && now < end;
    $("#deals").innerHTML = S.promo.deals.map((d) => {
      const left = slots && d.id in slots ? slots[d.id] : d.slots;
      const out = left <= 0;
      let action = `<button class="btn primary" data-deal="${d.id}">Buy now</button>`;
      if (out) action = `<span class="badge out">SOLD OUT</span>`;
      else if (!live) action = `<button class="btn ghost" disabled>${now < start ? "Not started" : "Ended"}</button>`;
      return `<div class="deal"><strong>${esc(d.name)}</strong><span class="price">${vnd(d.price)}</span>
        <span class="muted">Free gift: ${esc(d.gift)}</span><span class="badge">${out ? "0" : esc(left)} slots</span>${action}</div>`;
    }).join("");
  }
  $("#deals").addEventListener("click", (e) => {
    const b = e.target.closest("[data-deal]");
    if (b) window.Shop.addDeal(b.dataset.deal);
  });

  renderCountdown(); renderDeals();
  setInterval(() => { renderCountdown(); }, 1000);
  setInterval(renderDeals, 30000);
  U.getSlots().then((s) => { slots = s; renderDeals(); });

  /* ---------- event countdown (hidden until event.startsAt is set) ---------- */
  const evStart = S.event.startsAt ? new Date(S.event.startsAt).getTime() : 0;
  function renderEventCount() {
    const el = $("#eventCount");
    const left = evStart - Date.now();
    if (!evStart || left <= 0) { el.hidden = true; return; }
    el.hidden = false;
    let s = Math.floor(left / 1000);
    const d = Math.floor(s / 86400); s %= 86400; const h = Math.floor(s / 3600); s %= 3600; const m = Math.floor(s / 60);
    el.innerHTML = [["Days", d], ["Hours", h], ["Min", m]].map(([k, v]) => `<div><b>${pad(v)}</b>${k}</div>`).join("");
  }
  renderEventCount(); setInterval(renderEventCount, 30000);

  /* ---------- scroll reveal (transform/opacity only, skipped for reduced motion) ---------- */
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const io = !reduce && "IntersectionObserver" in window
    ? new IntersectionObserver((entries) => entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      }), { threshold: 0.12, rootMargin: "0px 0px -6% 0px" })
    : null;
  $$(".reveal").forEach((el) => (io ? io.observe(el) : el.classList.add("in")));

  fromHash();
})();
