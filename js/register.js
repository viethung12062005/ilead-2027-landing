/* Registration: audience gate + standardized 6-step form with inline validation, draft save & live payment */
(function () {
  const { $, $$, esc, vnd, toast } = U;
  const S = window.SITE;
  const form = $("#regForm");
  const DRAFT_KEY = "ilead_reg_draft";
  const TOTAL = 6;
  let step = 1;
  let stopPaymentPoll = null;

  $("#regSize").innerHTML = '<option value="">Select…</option>' + S.sizes.map((s) => `<option>${esc(s)}</option>`).join("");
  $("#regPackage").innerHTML = '<option value="">Select…</option>' +
    S.packages.map((p) => `<option value="${esc(p.id)}">${esc(p.name)} — ${vnd(p.price)}</option>`).join("");

  if (!S.registrationOpen) {
    $("#gateMember").disabled = true;
    $("#gateIntl").disabled = true;
    $("#closedNote").hidden = false;
  }

  /* Conditional VAT details */
  const vatToggle = $("#r-vat-toggle");
  const vatWrap = $("#r-vat-wrap");
  if (vatToggle && vatWrap) {
    const syncVat = () => { vatWrap.hidden = !vatToggle.checked; };
    vatToggle.addEventListener("change", syncVat);
    syncVat();
  }

  /* Restore & save draft in sessionStorage */
  try {
    const saved = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || "{}");
    Object.entries(saved).forEach(([k, v]) => {
      const el = form.elements[k];
      if (!el || el.type === "file") return;
      if (el instanceof RadioNodeList) {
        const match = [...el].find((r) => r.value === v);
        if (match) match.checked = true;
      } else if (el.type === "checkbox") {
        el.checked = Boolean(v);
      } else {
        el.value = v;
      }
    });
    if (vatToggle && vatWrap) vatWrap.hidden = !vatToggle.checked;
  } catch {}

  function saveDraft() {
    try {
      const out = {};
      $$("input,select,textarea", form).forEach((el) => {
        if (!el.name || el.type === "file" || el.name === "website") return;
        if (el.type === "radio") { if (el.checked) out[el.name] = el.value; }
        else if (el.type === "checkbox") out[el.name] = el.checked;
        else out[el.name] = el.value;
      });
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(out));
    } catch {}
  }

  /* Inline field validation (validate on blur/submit, clear immediately on input) */
  function fieldError(el) {
    if (el.required) {
      if (el.type === "checkbox" && !el.checked) return "Please confirm to continue.";
      if (el.type !== "checkbox" && !el.value.trim()) return "This field is required.";
    }
    if (el.type === "email" && el.value.trim() && !/^\S+@\S+\.\S+$/.test(el.value.trim())) {
      return "Enter a valid email address.";
    }
    if (el.type === "url" && el.value.trim() && !/^https?:\/\/\S+\.\S+/.test(el.value.trim())) {
      return "Start with https://";
    }
    return "";
  }

  function showFieldState(el) {
    const msg = fieldError(el);
    el.classList.toggle("invalid", Boolean(msg));
    const errEl = el.closest(".field")?.querySelector(".field-err");
    if (errEl) errEl.textContent = msg;
    return !msg;
  }

  form.addEventListener("blur", (e) => {
    const el = e.target;
    if (el.matches("input,select,textarea") && el.type !== "file") showFieldState(el);
  }, true);

  form.addEventListener("input", (e) => {
    const el = e.target;
    if (el.classList.contains("invalid")) showFieldState(el);
    saveDraft();
  });
  form.addEventListener("change", (e) => {
    const el = e.target;
    if (el.classList.contains("invalid")) showFieldState(el);
    saveDraft();
  });

  function startRegistration(defaultMethod) {
    $("#gate").hidden = true;
    form.hidden = false;
    const radio = $(`input[name="payment_method"][value="${defaultMethod}"]`, form);
    if (radio) radio.checked = true;
    show(1);
  }
  $("#gateMember").onclick = () => startRegistration("vietqr");
  $("#gateIntl").onclick = () => {
    const intl = U.safeUrl(S.internationalFormUrl);
    if (intl) { window.open(intl, "_blank", "noopener,noreferrer"); return; }
    startRegistration("card");
  };

  function updateSummary() {
    const pkg = S.packages.find((p) => p.id === $("#regPackage").value);
    const el = $("#regSummary");
    if (!el) return;
    el.innerHTML = pkg
      ? `<span>${esc(pkg.name)}</span><strong>${esc(vnd(pkg.price))}</strong>`
      : `<span class="muted">No package selected</span>`;
  }

  function show(n) {
    step = n;
    $$("fieldset", form).forEach((fs) => (fs.hidden = +fs.dataset.step !== n));
    $$("#regSteps li").forEach((li) => {
      const s = +li.dataset.s;
      li.classList.toggle("active", s === n);
      li.classList.toggle("done", s < n);
    });
    const activeFs = $(`fieldset[data-step="${n}"]`, form);
    $("#regFill").style.width = (n / TOTAL) * 100 + "%";
    $("#regStepText").textContent = `Step ${n} of ${TOTAL}`;
    $("#regStepTitle").textContent = activeFs?.dataset.title || "";
    $("#regBack").style.visibility = n === 1 ? "hidden" : "visible";
    $("#regNext").textContent = n === TOTAL ? "Continue to payment" : "Next";
    $("#regError").textContent = "";
    if (n === TOTAL) updateSummary();
    window.scrollTo({ top: 0 });
  }

  function validateStep() {
    const fs = $(`fieldset[data-step="${step}"]`, form);
    let firstBad = null;
    $$("input,select,textarea", fs).forEach((el) => {
      if (el.type === "file" || el.type === "radio") return;
      if (!showFieldState(el) && !firstBad) firstBad = el;
    });
    if (firstBad) {
      firstBad.focus();
      return false;
    }
    return true;
  }

  $("#regBack").onclick = () => step > 1 && show(step - 1);
  $("#regNext").onclick = async () => {
    if (!validateStep()) return;
    if (step < TOTAL) return show(step + 1);
    await send();
  };

  async function send() {
    if (form.website.value) return;
    const btn = $("#regNext");
    btn.disabled = true; btn.textContent = "Preparing payment…";
    try {
      const data = {};
      new FormData(form).forEach((v, k) => { if (!(v instanceof File)) data[k] = v; });
      delete data.website;
      const paymentMethod = data.payment_method || "vietqr";
      delete data.payment_method;

      const res = await U.createOrder({
        kind: "registration",
        paymentMethod,
        customer: { name: data.full_name, email: data.email, phone: data.phone },
        registration: data
      });

      sessionStorage.removeItem(DRAFT_KEY);
      form.hidden = true;
      $("#regDone").hidden = false;
      if (res.demo) {
        $("#regDoneText").hidden = false;
        $("#regDoneText").textContent = "Registration saved (offline demo mode).";
        return;
      }
      $("#regDoneText").hidden = true;
      if (stopPaymentPoll) stopPaymentPoll();
      stopPaymentPoll = U.mountPaymentPanel($("#regPayPanel"), res, {
        onPaid: () => toast("Registration confirmed!")
      });
    } catch (ex) {
      $("#regError").textContent = ex.message || "Something went wrong. Please try again.";
    } finally {
      btn.disabled = false; btn.textContent = "Continue to payment";
    }
  }
})();
