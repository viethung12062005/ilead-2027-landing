/* Shared helpers + backend API client + Stripe-grade live payment panel (window.U) */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const vnd = (n) => new Intl.NumberFormat("vi-VN").format(n) + " VND";
  const usd = (cents) => "$" + (Number(cents || 0) / 100).toFixed(2) + " USD";
  const MAX_FILE = 3 * 1024 * 1024;

  /* Only allow https: (or http://localhost in dev) URLs in href/src to block javascript: XSS. */
  function safeUrl(raw) {
    try {
      const u = new URL(String(raw || ""));
      if (u.protocol === "https:") return u.href;
      if (u.protocol === "http:" && (u.hostname === "localhost" || u.hostname === "127.0.0.1")) return u.href;
    } catch {}
    return "";
  }

  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
  }

  function fileToObj(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.size) return resolve(null);
      if (file.size > MAX_FILE) return reject(new Error(`"${file.name}" is larger than 3 MB.`));
      const r = new FileReader();
      r.onload = () => resolve({ name: file.name, type: file.type, data: String(r.result).split(",")[1] });
      r.onerror = () => reject(new Error("Could not read file."));
      r.readAsDataURL(file);
    });
  }

  function apiBase() {
    return String(window.SITE.apiUrl || "").replace(/\/+$/, "");
  }

  async function apiJson(path, opts = {}) {
    const base = apiBase();
    if (!base) throw new Error("Backend API URL is not configured.");
    const res = await fetch(base + path, {
      ...opts,
      headers: { "Content-Type": "application/json", ...(opts.headers || {}) }
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.ok) throw new Error(json.error || `Request failed (${res.status}).`);
    return json;
  }

  async function createOrder(payload) {
    if (!apiBase()) {
      const code = "DEMO" + Date.now().toString(36).toUpperCase();
      const key = "natco_demo_" + payload.kind;
      const list = JSON.parse(localStorage.getItem(key) || "[]");
      list.push({ at: new Date().toISOString(), code, ...payload });
      localStorage.setItem(key, JSON.stringify(list));
      return { ok: true, demo: true, order: { code, status: "PENDING", amount: 0 }, payment: null };
    }
    return apiJson("/api/orders", { method: "POST", body: JSON.stringify(payload) });
  }

  async function getOrder(code, email) {
    return apiJson("/api/orders/lookup", { method: "POST", body: JSON.stringify({ code, email }) });
  }

  async function pollOrderStatus(code, pollToken) {
    return apiJson(`/api/orders/${encodeURIComponent(code)}/status`, {
      method: "GET",
      headers: { "X-Order-Token": pollToken }
    });
  }

  async function getSlots() {
    if (!apiBase()) return null;
    try {
      const j = await apiJson("/api/slots");
      return j.slots || null;
    } catch { return null; }
  }

  async function simulatePayment(code, email) {
    return apiJson("/api/dev/simulate-payment", { method: "POST", body: JSON.stringify({ code, email }) });
  }

  /* Live payment & auto-confirmation panel (no proof-of-payment upload).
     Uses opaque X-Order-Token header + sequential polling with backoff (zero PII in URLs). */
  function mountPaymentPanel(container, created, { onPaid } = {}) {
    const { order, payment, pollToken } = created;
    const totalHoldMs = Math.max(1000, (order.expiresAt || Date.now() + 1800000) - (order.createdAt || Date.now()));
    let stopped = false;
    let pollTimer = null;
    let tickTimer = null;
    let pollDelayMs = 3500;
    let inFlight = false;

    const cleanup = () => {
      stopped = true;
      clearTimeout(pollTimer);
      clearInterval(tickTimer);
    };

    const isCard = payment?.method === "card";
    const safeCheckoutUrl = safeUrl(payment?.checkoutUrl);
    const safeQrUrl = safeUrl(payment?.qrUrl);
    const chargeText = payment?.currency === "usd"
      ? `${usd(payment.chargeAmount)} (≈ ${vnd(order.amount)})`
      : vnd(order.amount);

    container.innerHTML = `
      <div class="pay-panel">
        <div class="pay-header">
          <div class="pay-amount-hero">
            <small>Order ${esc(order.code)}</small>
            <strong>${esc(chargeText)}</strong>
          </div>
          <div class="pay-status-wrap">
            <span class="pay-status pending" data-pay-status><span class="pay-dot" aria-hidden="true"></span>Waiting</span>
            <span class="pay-timer-pill" data-pay-timer>30:00</span>
          </div>
        </div>
        <div class="pay-progress"><div class="pay-progress-fill" data-pay-bar style="width:100%"></div></div>

        ${isCard ? `
          <div class="pay-card-box">
            <div class="pay-brands" aria-label="Supported payment methods">
              <span>Visa</span><span>Mastercard</span><span>Amex</span><span class="link-badge">Link</span>
            </div>
            <p class="muted">Complete payment on the next page. Your order confirms automatically once paid.</p>
            ${safeCheckoutUrl
              ? `<a class="btn primary pay-cta" data-pay-cta href="${esc(safeCheckoutUrl)}" target="_blank" rel="noopener noreferrer">Pay ${esc(payment.currency === "usd" ? usd(payment.chargeAmount) : vnd(order.amount))} →</a>`
              : `<button type="button" class="btn primary pay-cta" data-pay-cta disabled>Card checkout ready</button>`}
          </div>
        ` : `
          <div class="pay-qr-layout">
            <div class="pay-qr-frame">
              ${safeQrUrl ? `<img src="${esc(safeQrUrl)}" alt="VietQR payment code for ${esc(order.code)}" />` : ""}
              <span>Scan with your banking app</span>
            </div>
            <ul class="pay-kv">
              <li>
                <div><small>Bank</small><strong class="pay-val">Techcombank (${esc(payment.bank)})</strong></div>
              </li>
              <li>
                <div><small>Account number</small><code class="pay-val">${esc(payment.accountNo)}</code></div>
                <button type="button" class="copy-btn" data-copy="${esc(payment.accountNo)}">Copy</button>
              </li>
              <li>
                <div><small>Account holder</small><strong class="pay-val">${esc(payment.accountName)}</strong></div>
              </li>
              <li>
                <div><small>Amount</small><strong class="pay-val">${esc(vnd(order.amount))}</strong></div>
                <button type="button" class="copy-btn" data-copy="${esc(String(order.amount))}">Copy</button>
              </li>
              <li>
                <div><small>Transfer reference</small><code class="pay-val accent">${esc(payment.transferContent)}</code></div>
                <button type="button" class="copy-btn" data-copy="${esc(payment.transferContent)}">Copy</button>
              </li>
            </ul>
            ${safeCheckoutUrl ? `<a class="btn primary btn-sm" data-pay-cta href="${esc(safeCheckoutUrl)}" target="_blank" rel="noopener noreferrer">Open payment page →</a>` : ""}
          </div>
        `}

        <div class="pay-foot">
          <button type="button" class="pay-link-btn" data-check-now>Refresh status</button>
          ${payment?.provider === "mock" ? `<button type="button" class="pay-link-btn" data-sim-pay>Simulate payment</button>` : `<span>Confirms automatically</span>`}
        </div>
        <p class="error" data-pay-err role="alert"></p>
      </div>
    `;

    const statusEl = $("[data-pay-status]", container);
    const timerEl = $("[data-pay-timer]", container);
    const barEl = $("[data-pay-bar]", container);
    const errEl = $("[data-pay-err]", container);

    $$("[data-copy]", container).forEach((btn) => {
      btn.onclick = async () => {
        const val = btn.dataset.copy;
        try { await navigator.clipboard.writeText(val); } catch {}
        const prev = btn.textContent;
        btn.textContent = "Copied ✓";
        btn.classList.add("copied");
        setTimeout(() => { btn.textContent = prev; btn.classList.remove("copied"); }, 1500);
      };
    });

    function disablePayCtas() {
      $$("[data-pay-cta], [data-sim-pay]", container).forEach((el) => {
        el.setAttribute("aria-disabled", "true");
        el.style.pointerEvents = "none";
        el.style.opacity = "0.5";
        if ("disabled" in el) el.disabled = true;
      });
    }

    function renderConfirmed(o) {
      cleanup();
      container.innerHTML = `
        <div class="pay-panel confirmed">
          <div class="pay-done-icon" aria-hidden="true">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
          </div>
          <div class="pay-status paid">Payment confirmed</div>
          <h4 class="pay-done-title">You're all set!</h4>
          <p class="pay-done-sub">Order <code>${esc(o.code)}</code> · <strong>${esc(vnd(o.amount))}</strong> has been verified automatically. Your confirmation${order.kind === "registration" ? " and personal check-in pass have" : " has"} been sent to <strong>${esc(order.email)}</strong>.</p>
        </div>
      `;
      if (onPaid) onPaid(o);
    }

    function scheduleNext() {
      if (stopped) return;
      clearTimeout(pollTimer);
      pollTimer = setTimeout(checkStatus, pollDelayMs);
    }

    async function checkStatus() {
      if (stopped || inFlight) return;
      inFlight = true;
      try {
        const res = pollToken ? await pollOrderStatus(order.code, pollToken) : await getOrder(order.code, order.email);
        const o = res.order;
        pollDelayMs = 3500;
        if (o.status === "PAID") return renderConfirmed(o);
        if (o.status === "REVIEW") {
          cleanup();
          disablePayCtas();
          statusEl.className = "pay-status review";
          statusEl.textContent = "Under finance review";
          errEl.textContent = o.note || "Payment received with a discrepancy; our finance team will contact you.";
          return;
        }
        if (o.status === "EXPIRED") {
          cleanup();
          disablePayCtas();
          statusEl.className = "pay-status expired";
          statusEl.textContent = "Order expired";
          errEl.textContent = "The hold window expired. Please create a new order.";
          return;
        }
      } catch (ex) {
        // Back off gently on 429 or transient network errors.
        pollDelayMs = Math.min(20000, Math.round(pollDelayMs * 1.6));
        errEl.textContent = ex.message || "Could not check order status.";
      } finally {
        inFlight = false;
        scheduleNext();
      }
    }

    const checkBtn = $("[data-check-now]", container);
    if (checkBtn) checkBtn.onclick = () => { pollDelayMs = 3500; checkStatus(); };

    const simBtn = $("[data-sim-pay]", container);
    if (simBtn) {
      simBtn.onclick = async () => {
        simBtn.disabled = true;
        simBtn.textContent = "Confirming…";
        errEl.textContent = "";
        try {
          await simulatePayment(order.code, order.email);
          await checkStatus();
        } catch (ex) {
          errEl.textContent = ex.message || "Simulation failed.";
          simBtn.disabled = false;
          simBtn.textContent = "Simulate instant payment (dev)";
        }
      };
    }

    function tick() {
      if (stopped || !order.expiresAt) return;
      const leftMs = Math.max(0, order.expiresAt - Date.now());
      const left = Math.floor(leftMs / 1000);
      const m = String(Math.floor(left / 60)).padStart(2, "0");
      const s = String(left % 60).padStart(2, "0");
      timerEl.textContent = left > 0 ? `${m}:${s} left` : "Expired";
      if (barEl) barEl.style.width = `${Math.max(0, Math.min(100, (leftMs / totalHoldMs) * 100))}%`;
      if (left === 0) { disablePayCtas(); checkStatus(); }
    }

    tick();
    tickTimer = setInterval(tick, 1000);
    scheduleNext();
    return cleanup;
  }

  window.U = { $, $$, esc, vnd, usd, safeUrl, toast, fileToObj, createOrder, getOrder, pollOrderStatus, getSlots, simulatePayment, mountPaymentPanel };
})();
