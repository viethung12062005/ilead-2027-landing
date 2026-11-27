/* About Vietnam page: fixed full-page slideshow of Vietnam landscapes.
   The photo changes on a fixed timer (INTERVAL ms) with a circular wipe + slow zoom (CSS).
   Scrolling never changes the photo. The timer only runs while this page is showing and the
   browser tab is visible. Under prefers-reduced-motion it still advances, as a plain crossfade. */
(function () {
  "use strict";
  var page = document.getElementById("tab-vietnam");
  if (!page) return;

  var INTERVAL = 8000;
  var TICK = 200;
  var slides = Array.prototype.slice.call(page.querySelectorAll(".vn-slide"));
  var n = slides.length;
  var cur = 0;
  var elapsed = 0;
  var prevTimer = 0;

  function pageVisible() { return page.classList.contains("active") && !document.hidden; }

  function show(next) {
    next = (next + n) % n;
    if (next === cur) return;

    var old = slides[cur];
    slides.forEach(function (s) { s.classList.remove("is-prev"); s.style.clipPath = ""; });
    old.classList.remove("is-active");
    old.classList.add("is-prev");

    // random wipe origin so each transition looks a little different
    var x = 20 + Math.round(Math.random() * 60);
    var y = 35 + Math.round(Math.random() * 45);
    var s = slides[next];
    s.style.clipPath = "circle(0% at " + x + "% " + y + "%)";
    void s.offsetWidth; // commit the starting clip before animating
    s.classList.add("is-active");
    s.style.clipPath = "circle(150% at " + x + "% " + y + "%)";

    clearTimeout(prevTimer);
    prevTimer = setTimeout(function () { old.classList.remove("is-prev"); }, 1600);
    cur = next;
  }

  if (n > 1) {
    setInterval(function () {
      if (!pageVisible()) return;
      elapsed += TICK;
      if (elapsed >= INTERVAL) { elapsed = 0; show(cur + 1); }
    }, TICK);
  }

  /* scroll progress drives the gentle parallax and the hero text fade (CSS reads --vn-p) */
  var ticking = false;
  function updateProgress() {
    ticking = false;
    var p = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.8)));
    page.style.setProperty("--vn-p", p.toFixed(3));
  }
  window.addEventListener("scroll", function () {
    if (!ticking && pageVisible()) { ticking = true; requestAnimationFrame(updateProgress); }
  }, { passive: true });
  window.addEventListener("hashchange", function () { setTimeout(updateProgress, 0); });
  updateProgress();

  /* blocks rise in once as they enter the screen */
  var reveals = Array.prototype.slice.call(page.querySelectorAll(".vn-reveal"));
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }
})();
