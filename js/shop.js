/* Merchandise: product grid, size picker, cart, live auto-confirming checkout (no proof upload) */
(function () {
  const { $, $$, esc, vnd, toast } = U;
  const S = window.SITE;
  const CART_KEY = "natco_cart";
  let cart = [];
  let stopPaymentPoll = null;
  try {
    const raw = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    if (Array.isArray(raw)) {
      cart = raw
        .filter((l) => l && typeof l === "object" && typeof l.id === "string" && typeof l.key === "string")
        .map((l) => ({
          key: String(l.key),
          id: String(l.id),
          deal: Boolean(l.deal),
          name: String(l.name || l.id),
          size: l.size ? String(l.size) : null,
          price: Math.max(0, Number(l.price) || 0),
          qty: Math.max(1, Math.min(20, Math.floor(Number(l.qty) || 1)))
        }));
    }
  } catch { cart = []; }

  const save = () => { localStorage.setItem(CART_KEY, JSON.stringify(cart)); renderCount(); };
  const count = () => cart.reduce((n, l) => n + l.qty, 0);
  const total = () => cart.reduce((n, l) => n + l.price * l.qty, 0);
  const renderCount = () => { $("#cartCount").textContent = count(); };
  const open = (id) => { $(id).hidden = false; };
  const close = (id) => {
    $(id).hidden = true;
    if (id === "#checkoutModal" && stopPaymentPoll) { stopPaymentPoll(); stopPaymentPoll = null; }
  };

  /* ---------- products ---------- */
  $("#productGrid").innerHTML = S.products.map((p) => `
    <div class="product"><strong>${esc(p.name)}</strong><span class="muted">${esc(p.blurb)}</span>
      <span class="price">${vnd(p.price)}</span>
      <button class="btn primary" data-add="${esc(p.id)}">Add to cart</button></div>`).join("");
  $("#productGrid").addEventListener("click", (e) => {
    const b = e.target.closest("[data-add]");
    if (!b) return;
    const p = S.products.find((x) => x.id === b.dataset.add);
    p.type === "sizes" ? openOptions(p) : (addLine(p, null, 1), toast(`${p.name} added`));
  });

  function addLine(p, size, qty) {
    const key = p.id + "|" + (size || "");
    const line = cart.find((l) => l.key === key);
    if (line) line.qty += qty;
    else cart.push({ key, id: p.id, name: p.name + (size ? ` (${size})` : ""), size, price: p.price, qty });
    save();
  }

  /* ---------- deals (promotion bundles) ---------- */
  function addDeal(id) {
    const d = S.promo.deals.find((x) => x.id === id);
    if (!d) return;
    if (cart.some((l) => l.deal)) return toast("Only one promotion deal per order.");
    cart.push({ key: "deal|" + id, id, deal: true, name: d.name + " (+ " + d.gift + ")", price: d.price, qty: 1 });
    save();
    toast("Deal added to cart");
  }

  /* ---------- size picker ---------- */
  let optProduct = null, optQty = {};
  function openOptions(p) {
    optProduct = p; optQty = {};
    $("#optTitle").textContent = p.name;
    $("#optBody").innerHTML = S.sizes.map((s) => `
      <div class="size-row"><span>${s}</span>
        <div class="qty"><button data-s="${s}" data-d="-1" type="button">−</button><b id="q-${s}">0</b><button data-s="${s}" data-d="1" type="button">+</button></div>
      </div>`).join("");
    optSummary();
    open("#optModal");
  }
  function optSummary() {
    const n = Object.values(optQty).reduce((a, b) => a + b, 0);
    $("#optSummary").textContent = `${n} item(s) · ${vnd(n * optProduct.price)}`;
  }
  $("#optBody").addEventListener("click", (e) => {
    const b = e.target.closest("[data-s]");
    if (!b) return;
    const s = b.dataset.s;
    optQty[s] = Math.max(0, (optQty[s] || 0) + +b.dataset.d);
    $("#q-" + s).textContent = optQty[s];
    optSummary();
  });
  $("#optAdd").onclick = () => {
    const picked = Object.entries(optQty).filter(([, q]) => q > 0);
    if (!picked.length) return toast("Pick at least one size.");
    picked.forEach(([s, q]) => addLine(optProduct, s, q));
    close("#optModal");
    toast("Added to cart");
  };

  /* ---------- cart ---------- */
  function renderCart() {
    if (!cart.length) { $("#cartBody").innerHTML = '<p class="muted">Your cart is empty.</p>'; $("#toCheckout").disabled = true; return; }
    $("#toCheckout").disabled = false;
    $("#cartBody").innerHTML = cart.map((l) => `
      <div class="cart-row"><div><strong>${esc(l.name)}</strong><br><span class="muted">${vnd(l.price)}</span></div>
        <div class="qty"><button data-k="${esc(l.key)}" data-d="-1">−</button><b>${esc(l.qty)}</b><button data-k="${esc(l.key)}" data-d="1" ${l.deal ? "disabled" : ""}>+</button></div>
      </div>`).join("") + `<p><strong>Total: ${vnd(total())}</strong></p>`;
  }
  $("#openCart").onclick = () => { renderCart(); open("#cartModal"); };
  $("#cartBody").addEventListener("click", (e) => {
    const b = e.target.closest("[data-k]");
    if (!b) return;
    const l = cart.find((x) => x.key === b.dataset.k);
    if (!l) return;
    l.qty += +b.dataset.d;
    if (l.qty <= 0) cart = cart.filter((x) => x !== l);
    save(); renderCart();
  });

  /* ---------- checkout (server-priced, Stripe-grade split UI, auto-confirmed via webhook) ---------- */
  function setCheckoutStep(step) {
    $("#coStep1").classList.toggle("active", step === 1);
    $("#coStep1").classList.toggle("done", step > 1);
    $("#coStep2").classList.toggle("active", step === 2);
  }
  function updateUsdEstimate() {
    const method = $("input[name=payment_method]:checked", $("#checkoutForm"))?.value || "vietqr";
    const estEl = $("#coUsdEst");
    if (method === "card") {
      const cents = Math.max(50, Math.ceil((total() / (S.usdVndRate || 25000)) * 100));
      estEl.textContent = `Estimated international charge: ${U.usd(cents)} via Stripe`;
      estEl.hidden = false;
    } else {
      estEl.hidden = true;
    }
  }
  $("#checkoutForm").addEventListener("change", (e) => {
    if (e.target.name === "payment_method") updateUsdEstimate();
  });

  $("#toCheckout").onclick = () => {
    close("#cartModal");
    if (stopPaymentPoll) { stopPaymentPoll(); stopPaymentPoll = null; }
    $("#checkoutForm").hidden = false;
    $("#checkoutPayWrap").hidden = true;
    $("#checkoutPayPanel").innerHTML = "";
    $("#coSummaryLines").innerHTML = cart.map((l) => `
      <div class="co-line">
        <span>${esc(l.name)} <small class="muted">×${l.qty}</small></span>
        <b>${esc(vnd(l.price * l.qty))}</b>
      </div>`).join("");
    $("#coTotal").textContent = vnd(total());
    $("#coError").textContent = "";
    setCheckoutStep(1);
    updateUsdEstimate();
    open("#checkoutModal");
  };

  function validateCheckoutField(el) {
    let msg = "";
    if (el.required && !el.value.trim()) msg = "This field is required.";
    else if (el.type === "email" && el.value.trim() && !/^\S+@\S+\.\S+$/.test(el.value.trim())) msg = "Enter a valid email address.";
    el.classList.toggle("invalid", Boolean(msg));
    const errEl = el.closest(".field")?.querySelector(".field-err");
    if (errEl) errEl.textContent = msg;
    return !msg;
  }
  $("#checkoutForm").addEventListener("blur", (e) => {
    if (e.target.matches("input,textarea") && e.target.type !== "radio") validateCheckoutField(e.target);
  }, true);
  $("#checkoutForm").addEventListener("input", (e) => {
    if (e.target.classList.contains("invalid")) validateCheckoutField(e.target);
  });

  $("#checkoutForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target;
    const err = $("#coError");
    err.textContent = "";
    if (f.website.value) return; // honeypot
    let firstBad = null;
    $$("input[required],textarea[required]", f).forEach((el) => {
      if (!validateCheckoutField(el) && !firstBad) firstBad = el;
    });
    if (firstBad) { firstBad.focus(); return; }
    const paymentMethod = $("input[name=payment_method]:checked", f)?.value || "vietqr";
    const btn = $("#coSubmit");
    btn.disabled = true; btn.textContent = "Preparing payment…";
    try {
      const res = await U.createOrder({
        kind: "merch",
        paymentMethod,
        // The server recomputes prices from config.js; we only send ids + quantities.
        items: cart.map((l) => ({ id: l.id, size: l.size, qty: l.qty })),
        customer: {
          name: f.full_name.value.trim(),
          email: f.email.value.trim(),
          phone: f.phone.value.trim(),
          entity: f.entity.value.trim(),
          note: f.note.value.trim()
        }
      });
      if (res.demo) {
        cart = []; save(); f.reset();
        close("#checkoutModal");
        toast("Order saved (offline demo mode)");
        return;
      }
      f.hidden = true;
      $("#checkoutPayWrap").hidden = false;
      setCheckoutStep(2);
      stopPaymentPoll = U.mountPaymentPanel($("#checkoutPayPanel"), res, {
        onPaid: () => {
          cart = []; save(); f.reset();
          toast("Payment confirmed!");
        }
      });
    } catch (ex) {
      err.textContent = ex.message || "Something went wrong. Please try again.";
    } finally {
      btn.disabled = false; btn.textContent = "Continue to payment";
    }
  });

  /* ---------- modal close ---------- */
  $$(".modal").forEach((m) => {
    m.addEventListener("click", (e) => {
      if (e.target === m || e.target.closest("[data-close]")) close("#" + m.id);
    });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") $$(".modal").forEach((m) => close("#" + m.id));
  });

  renderCount();
  window.Shop = { addDeal };
})();
