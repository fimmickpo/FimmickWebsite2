(function () {
  if (window.__FIMMICK_V53_HOME__) return;
  window.__FIMMICK_V53_HOME__ = true;
(function () {
(function () {
  "use strict";

  var state = {
    reducedMotion: window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    activePath: "sme",
    activeBundle: 0,
    draftVersion: 1,
    approved: false,
    mouseX: 0,
    mouseY: 0,
    targetMouseX: 0,
    targetMouseY: 0,
    scrollY: 0
  };

  window.addEventListener("pointermove", function (e) {
    state.targetMouseX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    state.targetMouseY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  }, { passive: true });
  var siteNav = document.querySelector(".site-nav");
  window.addEventListener("scroll", function () {
    state.scrollY = window.scrollY || 0;
    if (siteNav) siteNav.classList.toggle("is-scrolled", state.scrollY > 8);
  }, { passive: true });

  /* Prototype review dock omitted on the public preview. */
  function tickFps() {}
  if (state.reducedMotion) {
    document.body.classList.add("reduced-motion");
    var v53root = document.querySelector(".v53-home");
    if (v53root) v53root.classList.add("reduced-motion");
  }

  /* =========================================================
     2. CURSOR SPOTLIGHT ON BENTO & SOLUTION CARDS
     ========================================================= */
  document.querySelectorAll(".bento-card, .sol-card").forEach(function (card) {
    card.addEventListener("pointermove", function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty("--mx", (e.clientX - r.left) + "px");
      card.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });

  /* =========================================================
     3. CANVAS DPR REGISTRY
     ========================================================= */
  var managedCanvases = [];
  function registerCanvas(canvas, drawFn) {
    if (!canvas) return null;
    var entry = { canvas: canvas, ctx: canvas.getContext("2d"), w: 300, h: 200, hover: 0, targetHover: 0, draw: drawFn };
    var parentCard = canvas.closest(".bento-card");
    if (parentCard) {
      parentCard.addEventListener("pointerenter", function () { entry.targetHover = 1; });
      parentCard.addEventListener("pointerleave", function () { entry.targetHover = 0; });
    }
    managedCanvases.push(entry);
    resizeEntry(entry);
    return entry;
  }
  function resizeEntry(entry) {
    var rect = entry.canvas.getBoundingClientRect();
    var w = Math.max(120, Math.floor(rect.width || entry.canvas.clientWidth || 320));
    var h = Math.max(120, Math.floor(rect.height || entry.canvas.clientHeight || 200));
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    entry.w = w;
    entry.h = h;
    if (entry.canvas.width !== Math.floor(w * dpr) || entry.canvas.height !== Math.floor(h * dpr)) {
      entry.canvas.width = Math.floor(w * dpr);
      entry.canvas.height = Math.floor(h * dpr);
    }
    if (entry.ctx) entry.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function resizeAllCanvases() {
    managedCanvases.forEach(resizeEntry);
    if (threeResizeFn) threeResizeFn();
  }
  window.addEventListener("resize", resizeAllCanvases);

  /* STAGE 1 — v5.1: legacy hero icosahedron (Three.js + 2D fallback) removed; replaced by Mode A 3-card approval stack. */
  var threeActive = false;
  var threeResizeFn = null;
  var threeRenderFn = null;

  /* =========================================================
     4b. v5.2 PHASE A — MULTI-CASE HERO (6 pure FIMMICK scenarios + approval gate)
     ========================================================= */
  (function () {
    var stage = document.querySelector(".hero-stage-3d.hfs");
    if (!stage) return;
    var SCENE_ORDER = ["geo", "listening", "studio", "crm", "adcopilot", "platform"];
    var SCENES = {
      geo: {
        num: "01",
        contextTag: "01 · Search Readiness",
        c1title: "GEO / AI SEO Fact-Structure Suggestions",
        c1tag: "Draft for review",
        c2desc: "GEO / AI SEO fact-structure suggestions · Your team reviews the markup and fact-check draft, then decides what moves forward.",
        c3title: "Approved updates · Full version history",
        c3descPending: "Once approved, updates are scheduled with your IT and marketing teams",
        c3descApproved: "Approved by your team · Website structure updates scheduled and logged"
      },
      listening: {
        num: "02",
        contextTag: "02 · Public Social Insights",
        c1title: "AI Social Listening Public Insights",
        c1tag: "Public sources",
        c2desc: "AI Social Listening public insights · Your brand team reviews the public social summary and response suggestions, then decides next steps.",
        c3title: "Approved sharing · Full review history",
        c3descPending: "Once approved, insight reports and content ideas are shared internally",
        c3descApproved: "Approved by your team · Insight summary filed and shared with relevant teams"
      },
      studio: {
        num: "03",
        contextTag: "03 · Content & Scheduling",
        c1title: "AI Content Studio Brand Content & Scheduling",
        c1tag: "Brand voice locked",
        c2desc: "AI Content Studio brand content and scheduling · Your brand team confirms tone, visuals and timing before anything is published.",
        c3title: "Approved publishing · Full version history",
        c3descPending: "Once approved, content moves into channel scheduling and publishing",
        c3descApproved: "Approved by your team · Version locked and added to the publishing schedule"
      },
      crm: {
        num: "04",
        contextTag: "04 · Enquiry Follow-Up",
        c1title: "AI CRM First-Party Enquiries & Follow-Up Drafts",
        c1tag: "AI Review",
        c2desc: "AI CRM first-party enquiries and follow-up drafts · Your sales or service team reviews each reply and suggested next step.",
        c3title: "Approved replies · Full follow-up history",
        c3descPending: "Once sales or service confirms, follow-up messages go out to customers",
        c3descApproved: "Approved by your team · Follow-up history saved in your first-party system"
      },
      adcopilot: {
        num: "05",
        contextTag: "05 · Meta Ads Analysis",
        c1title: "AI Ad Copilot Ads Analysis & Suggestions",
        c1tag: "Performance insights",
        c2desc: "AI Ad Copilot ads analysis · Your media team reviews performance observations and optimisation suggestions, then decides what to adjust.",
        c3title: "Team-reviewed suggestions · Your media decisions",
        c3descPending: "Your media team reviews the suggestions and decides the next campaign adjustments",
        c3descApproved: "Suggestions confirmed by your media team · Campaign direction stays in your hands"
      },
      platform: {
        num: "06",
        contextTag: "06 · Cross-Team Governance",
        c1title: "FIMMICK AI Platform Cross-Team Governance",
        c1tag: "RBAC role controls",
        c2desc: "FIMMICK AI Platform cross-team governance · Designated owners review consolidated cross-department drafts under RBAC role controls.",
        c3title: "Role-based approval · Full version traceability",
        c3descPending: "Once the designated owner approves, work moves into cross-team execution",
        c3descApproved: "Approved under RBAC roles · v1 → v2 approval trail fully retained"
      }
    };
    var pills = Array.prototype.slice.call(stage.querySelectorAll(".hfs-pill[data-scene]"));
    var mvPanels = Array.prototype.slice.call(stage.querySelectorAll(".hfs-mv[data-mv]"));
    var prevBtn = stage.querySelector("[data-hero-prev]");
    var nextBtn = stage.querySelector("[data-hero-next]");
    var counterEl = stage.querySelector("[data-hero-counter]");
    var contextTagEl = document.querySelector("[data-hero-context-tag]");
    var card2 = stage.querySelector('[data-stage="2"]');
    var card3 = stage.querySelector('[data-stage="3"]');
    var track = stage.querySelector("[data-approval-track]");
    var thumb = stage.querySelector("[data-approval-thumb]");
    var statusTag = stage.querySelector("[data-approval-status]");
    var stampState = stage.querySelector("[data-stamp-state]");
    var gov = document.querySelector(".hero-gov-strip");
    var govChips = gov ? Array.prototype.slice.call(gov.querySelectorAll(".gov-chip")) : [];
    govChips.forEach(function (chip, i) { chip.setAttribute("data-gov", String(i + 1)); });
    var currentScene = "geo";
    var approved = false;

    function bind(key, value) {
      stage.querySelectorAll('[data-bind="' + key + '"]').forEach(function (el) { el.textContent = value; });
    }
    function render(scrollPill) {
      var s = SCENES[currentScene] || SCENES.geo;
      stage.setAttribute("data-scene", currentScene);
      stage.setAttribute("data-approval", approved ? "approved" : "pending");
      stage.classList.toggle("is-approved", approved);
      ["c1title", "c1tag", "c2desc", "c3title"].forEach(function (k) { bind(k, s[k]); });
      bind("c3desc", approved ? s.c3descApproved : s.c3descPending);
      if (counterEl) counterEl.textContent = s.num + " / 06";
      if (contextTagEl) contextTagEl.textContent = s.contextTag;
      mvPanels.forEach(function (mv) {
        mv.classList.toggle("is-active", mv.getAttribute("data-mv") === currentScene);
      });
      pills.forEach(function (p) {
        var on = p.getAttribute("data-scene") === currentScene;
        p.classList.toggle("is-active", on);
        p.setAttribute("aria-selected", on ? "true" : "false");
        p.setAttribute("aria-pressed", on ? "true" : "false");
        if (on) {
          var scroller = p.parentElement;
          if (scroller && scroller.scrollWidth > scroller.clientWidth) {
            var targetLeft = p.offsetLeft - (scroller.clientWidth - p.offsetWidth) / 2;
            var pillLeft = p.getBoundingClientRect().left - scroller.getBoundingClientRect().left + scroller.scrollLeft;
            var tl = Math.max(0, pillLeft - (scroller.clientWidth - p.offsetWidth) / 2);
            var rmNow = document.body.classList.contains("reduced-motion") || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
            try { scroller.scrollTo({ left: tl, behavior: rmNow ? "auto" : "smooth" }); } catch (e) { scroller.scrollLeft = tl; }
          }
        }
      });
      if (card2) card2.classList.toggle("is-approved", approved);
      if (track) {
        track.classList.toggle("is-approved", approved);
        track.setAttribute("aria-checked", approved ? "true" : "false");
      }
      if (thumb) thumb.classList.toggle("is-approved", approved);
      if (card3) {
        card3.classList.toggle("is-approved", approved);
        card3.setAttribute("data-stamp-state", approved ? "approved" : "standby");
      }
      if (statusTag) statusTag.textContent = approved ? "Approved" : "Awaiting team review";
      if (stampState) stampState.textContent = approved ? "Approved" : "Pending approval";
      if (gov) {
        gov.setAttribute("data-sync", approved ? "approved" : "pending");
        govChips.forEach(function (chip, i) {
          var active = approved ? (i === 2) : (i === 1);
          chip.classList.toggle("is-active", active);
          chip.classList.toggle("highlight", i === 1);
        });
      }
    }
    function travel() {
      if (!track || !thumb) return;
      var t = track.clientWidth - thumb.offsetWidth - 12;
      track.style.setProperty("--hfs-travel", Math.max(0, t) + "px");
    }
    function setScene(name, opts) {
      if (!SCENES[name]) return;
      currentScene = name;
      render(!!(opts && opts.scrollPill));
    }
    function nextScene() {
      var idx = (SCENE_ORDER.indexOf(currentScene) + 1) % SCENE_ORDER.length;
      setScene(SCENE_ORDER[idx], { scrollPill: true });
      return currentScene;
    }
    function prevScene() {
      var idx = (SCENE_ORDER.indexOf(currentScene) - 1 + SCENE_ORDER.length) % SCENE_ORDER.length;
      setScene(SCENE_ORDER[idx], { scrollPill: true });
      return currentScene;
    }
    function setApproved(v) { approved = !!v; render(false); }
    function getScenes() { return SCENE_ORDER.slice(); }

    pills.forEach(function (p) {
      p.addEventListener("click", function () { setScene(p.getAttribute("data-scene"), { scrollPill: true }); });
    });
    if (prevBtn) prevBtn.addEventListener("click", function () { prevScene(); });
    if (nextBtn) nextBtn.addEventListener("click", function () { nextScene(); });

    if (track && thumb) {
      var dragging = false, moved = false, startX = 0, startLeft = 0, suppressClick = false;
      track.addEventListener("pointerdown", function (e) {
        dragging = true; moved = false; startX = e.clientX;
        var tr = thumb.getBoundingClientRect(), rr = track.getBoundingClientRect();
        startLeft = tr.left - rr.left - 6 + thumb.offsetWidth / 2;
        try { track.setPointerCapture(e.pointerId); } catch (err) {}
      });
      track.addEventListener("pointermove", function (e) {
        if (!dragging) return;
        var dx = e.clientX - startX;
        if (Math.abs(dx) > 4) { moved = true; thumb.classList.add("is-dragging"); }
        if (!moved) return;
        var max = track.clientWidth - thumb.offsetWidth - 12;
        var rr = track.getBoundingClientRect();
        var x = Math.max(0, Math.min(max, e.clientX - rr.left - 6 - thumb.offsetWidth / 2));
        thumb.style.transform = "translateX(" + x + "px)";
      });
      function endDrag(e) {
        if (!dragging) return;
        dragging = false;
        thumb.classList.remove("is-dragging");
        if (moved) {
          var max = track.clientWidth - thumb.offsetWidth - 12;
          var rr = track.getBoundingClientRect();
          var x = Math.max(0, Math.min(max, e.clientX - rr.left - 6 - thumb.offsetWidth / 2));
          thumb.style.transform = "";
          suppressClick = true;
          setApproved(x > max / 2);
        } else {
          thumb.style.transform = "";
        }
      }
      track.addEventListener("pointerup", endDrag);
      track.addEventListener("pointercancel", function () { dragging = false; moved = false; thumb.classList.remove("is-dragging"); thumb.style.transform = ""; });
      track.addEventListener("click", function () {
        if (suppressClick) { suppressClick = false; return; }
        setApproved(!approved);
      });
    }
    window.addEventListener("resize", travel);
    if (typeof ResizeObserver !== "undefined" && track) { new ResizeObserver(travel).observe(track); }
    travel();
    render(false);
    window.FIMMICK_HERO_V51 = {
      setScene: setScene,
      nextScene: nextScene,
      prevScene: prevScene,
      setApproved: setApproved,
      getScenes: getScenes
    };
    window.FIMMICK_HERO_V52 = window.FIMMICK_HERO_V51;
  })();

  /* =========================================================
     4c. v5.1 PHASE B (Vera) — HERO LIGHT FIELD, TRACK PULSES, 4-BEAT CHOREOGRAPHY
     Beats per scene (~5.5s): 1 scan + #C4007A pulse 1-2 | 2 slider lock |
     3 #7FB53A pulse 2-3 + approve | 4 120ms staggered crossfade to next scene
     ========================================================= */
  (function () {
    var stage = document.querySelector(".hero-stage-3d.hfs");
    var api = window.FIMMICK_HERO_V51;
    if (!stage || !api) return;
    var canvas = stage.querySelector("canvas[data-hero-field]");
    var svg = stage.querySelector("svg[data-hero-tracks]");
    var card1 = stage.querySelector('[data-stage="1"]');
    var card2 = stage.querySelector('[data-stage="2"]');
    var card3 = stage.querySelector('[data-stage="3"]');
    var thumb = stage.querySelector("[data-approval-thumb]");
    var pills = Array.prototype.slice.call(stage.querySelectorAll(".hfs-pill[data-scene]"));
    var ORDER = ["geo", "listening", "studio", "crm", "adcopilot", "platform"];
    var SVGNS = "http://www.w3.org/2000/svg";
    var SCENE_MS = 5500, IDLE_MS = 9000;
    var B1_PULSE_START = 650, B1_PULSE_END = 1450;
    var B2_START = 1500, B2_LOCK = 1900, B2_END = 2600;
    var B3_PULSE_START = 2700, B3_PULSE_END = 3500, B3_END = 4800;
    var B4_SWAP = 5120;

    var mqReduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    function reduced() { return !!((mqReduce && mqReduce.matches) || document.body.classList.contains("reduced-motion")); }
    function narrow() { return window.innerWidth <= 960 || false; }
    function mobile() { return window.innerWidth <= 640 || false; }
    function easeEditorial(t) { /* approx cubic-bezier(0.22,1,0.36,1) */ return 1 - Math.pow(1 - t, 3.2); }
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

    var baseSetScene = api.setScene, baseSetApproved = api.setApproved;
    var scene = stage.getAttribute("data-scene") || "geo";
    var approved = stage.getAttribute("data-approval") === "approved";

    /* ---------- progress indicators ---------- */
    pills.forEach(function (p) {
      if (!p.querySelector(".hfs-progress")) {
        var bar = document.createElement("span");
        bar.className = "hfs-progress"; bar.setAttribute("aria-hidden", "true");
        p.appendChild(bar);
      }
    });
    /* ---------- scan elements ---------- */
    stage.querySelectorAll(".hfs-skel-row i, .hfs-mv-bar").forEach(function (i) {
      if (!i.querySelector(".hfs-scan")) { var s = document.createElement("b"); s.className = "hfs-scan"; i.appendChild(s); }
    });

    /* ======================================================
       TRACK GEOMETRY — align SVG user units to stage pixels
       ====================================================== */
    var tracks = { "1-2": null, "2-3": null };
    var pulses = {};
    function mk(tag, attrs) { var e = document.createElementNS(SVGNS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }
    if (svg) {
      var pg = mk("g", { "class": "hfs-pulses" });
      [["1-2", "#C4007A", "#FDE6F3"], ["2-3", "#7FB53A", "#EAF5DC"]].forEach(function (d) {
        var tail = [], i;
        for (i = 5; i >= 1; i--) {
          var t = mk("circle", { r: String(3.6 - i * 0.35), fill: d[1], opacity: "0", "class": "hfs-pulse hfs-pulse-tail" });
          pg.appendChild(t); tail.push({ el: t, i: i });
        }
        var halo = mk("circle", { r: "7", fill: d[2], opacity: "0", "class": "hfs-pulse" });
        var core = mk("circle", { r: "3.6", fill: d[1], stroke: "#FFFFFF", "stroke-width": "1.2", opacity: "0", "class": "hfs-pulse hfs-pulse-core" });
        pg.appendChild(halo); pg.appendChild(core);
        pulses[d[0]] = { tail: tail, halo: halo, core: core };
      });
      svg.appendChild(pg);
    }
    function box(el) { return { l: el.offsetLeft, t: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight, r: el.offsetLeft + el.offsetWidth, b: el.offsetTop + el.offsetHeight }; }
    function layoutTracks() {
      if (!svg || narrow()) return;
      var W = stage.clientWidth, H = stage.clientHeight;
      if (!W || !H) return;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      svg.setAttribute("preserveAspectRatio", "none");
      var c1 = box(card1), c2 = box(card2), c3 = box(card3);
      /* architectural guide lines: hairline frame with corner ticks */
      var grid = svg.querySelector(".hfs-grid");
      if (grid) {
        var gy1 = 40, gy2 = H - 26, gx1 = 22, gx2 = W - 22;
        var gp = grid.querySelectorAll("path");
        if (gp[0]) gp[0].setAttribute("d", "M0 " + gy1 + "H" + W + "M0 " + gy2 + "H" + W);
        if (gp[1]) gp[1].setAttribute("d", "M" + gx1 + " 0V" + H + "M" + gx2 + " 0V" + H);
        if (gp[2]) gp[2].setAttribute("d", "M" + (gx1 - 6) + " " + gy1 + "h12M" + (gx1 - 6) + " " + gy2 + "h12M" + gx1 + " " + (gy1 - 6) + "v12M" + gx2 + " " + (gy1 - 6) + "v12M" + gx1 + " " + (gy2 - 6) + "v12M" + gx2 + " " + (gy2 - 6) + "v12");
      }
      function curve(x1, y1, x2, y2) {
        var dy = Math.max(14, (y2 - y1) * 0.62);
        return "M" + x1.toFixed(1) + " " + y1.toFixed(1) + " C" + x1.toFixed(1) + " " + (y1 + dy).toFixed(1) + " " + x2.toFixed(1) + " " + (y2 - dy).toFixed(1) + " " + x2.toFixed(1) + " " + y2.toFixed(1);
      }
      var d12 = curve(c1.r - 60, c1.b, c2.l + 118, c2.t);
      var d23 = curve(c2.r - 64, c2.b, c3.l + 150, c3.t);
      svg.querySelectorAll('path[data-track-id="1-2"]').forEach(function (p) { p.setAttribute("d", d12); });
      svg.querySelectorAll('path[data-track-id="2-3"]').forEach(function (p) { p.setAttribute("d", d23); });
      tracks["1-2"] = svg.querySelector('.hfs-track-base path[data-track-id="1-2"]');
      tracks["2-3"] = svg.querySelector('.hfs-track-base path[data-track-id="2-3"]');
      var nodes = svg.querySelectorAll(".hfs-track-nodes circle");
      var pts = [[c1.r - 60, c1.b + 6], [c2.l + 118, c2.t - 6], [c2.r - 64, c2.b + 6], [c3.l + 150, c3.t - 6]];
      pts.forEach(function (p, i) { if (nodes[i]) { nodes[i].setAttribute("cx", p[0].toFixed(1)); nodes[i].setAttribute("cy", p[1].toFixed(1)); } });
    }
    function setPulse(id, prog, alpha) {
      var P = pulses[id], path = tracks[id];
      if (!P) return;
      if (!path || alpha <= 0 || narrow()) {
        P.core.setAttribute("opacity", "0"); P.halo.setAttribute("opacity", "0");
        P.tail.forEach(function (t) { t.el.setAttribute("opacity", "0"); });
        return;
      }
      var L = path.getTotalLength();
      var pt = path.getPointAtLength(L * prog);
      P.core.setAttribute("cx", pt.x); P.core.setAttribute("cy", pt.y); P.core.setAttribute("opacity", String(alpha));
      P.halo.setAttribute("cx", pt.x); P.halo.setAttribute("cy", pt.y); P.halo.setAttribute("opacity", String(alpha * 0.9));
      P.tail.forEach(function (t) {
        var tp = path.getPointAtLength(Math.max(0, L * prog - t.i * 7));
        t.el.setAttribute("cx", tp.x); t.el.setAttribute("cy", tp.y);
        t.el.setAttribute("opacity", String(alpha * (0.34 - t.i * 0.055)));
      });
    }
    function clearPulses() { setPulse("1-2", 0, 0); setPulse("2-3", 0, 0); }

    /* ======================================================
       BOTTOM LAYER — architectural light field
       ====================================================== */
    var ctx = canvas ? canvas.getContext("2d") : null;
    var fw = 0, fh = 0, fieldRAF = 0, fieldVisible = true, fieldT0 = performance.now(), lastField = 0;
    function sizeField() {
      if (!canvas) return;
      var r = canvas.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      fw = Math.max(1, Math.round(canvas.clientWidth || r.width)); fh = Math.max(1, Math.round(canvas.clientHeight || r.height));
      var pw = Math.round(fw * dpr), ph = Math.round(fh * dpr);
      if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function drawField(t) {
      if (!ctx) return;
      ctx.clearRect(0, 0, fw, fh);
      var still = reduced() || mobile();
      var tt = still ? 0 : t;
      var i, k, x, y;
      /* fine architectural coordinate grid */
      var step = mobile() ? 28 : 40;
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(230,230,228,0.55)";
      ctx.beginPath();
      for (x = (fw % step) / 2 + 0.5; x < fw; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, fh); }
      for (y = (fh % step) / 2 + 0.5; y < fh; y += step) { ctx.moveTo(0, y); ctx.lineTo(fw, y); }
      ctx.stroke();
      /* contour / silk refraction ribbons */
      var N = mobile() ? 7 : 13;
      for (i = 0; i < N; i++) {
        var f = i / (N - 1);
        var baseY = fh * (0.10 + 0.82 * f);
        var amp = fh * (0.035 + 0.02 * Math.sin(f * Math.PI));
        var ph1 = tt * 0.22 + i * 0.55, ph2 = -tt * 0.15 + i * 0.31;
        ctx.beginPath();
        for (k = 0; k <= 48; k++) {
          var u = k / 48; x = u * fw;
          y = baseY + Math.sin(u * Math.PI * 1.6 + ph1) * amp + Math.sin(u * Math.PI * 3.1 + ph2) * amp * 0.35 - (u - 0.5) * fh * 0.06;
          if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = i % 3 === 0 ? "rgba(214,214,211,0.55)" : "rgba(228,228,225,0.75)";
        ctx.lineWidth = i % 4 === 0 ? 1.2 : 1;
        ctx.stroke();
      }
      /* soft band shading between ribbons (very light #F5F5F4) */
      ctx.save();
      var g = ctx.createLinearGradient(0, 0, fw, fh);
      g.addColorStop(0, "rgba(245,245,244,0)");
      g.addColorStop(0.5 + 0.08 * Math.sin(tt * 0.18), "rgba(245,245,244,0.85)");
      g.addColorStop(1, "rgba(245,245,244,0)");
      ctx.globalCompositeOperation = "destination-over";
      ctx.fillStyle = g; ctx.fillRect(0, 0, fw, fh);
      ctx.restore();
      /* delicate translucent #FDE6F3 specular wash, drifting */
      var cx = fw * (0.62 + 0.10 * Math.sin(tt * 0.13));
      var cy = fh * (0.40 + 0.08 * Math.cos(tt * 0.11));
      var rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(fw, fh) * 0.42);
      rg.addColorStop(0, "rgba(253,230,243,0.55)");
      rg.addColorStop(0.55, "rgba(253,230,243,0.18)");
      rg.addColorStop(1, "rgba(253,230,243,0)");
      ctx.fillStyle = rg; ctx.fillRect(0, 0, fw, fh);
      /* edge fade to seamless #FFFFFF */
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      var fade = Math.min(fw, fh) * 0.16;
      [[0, 0, 0, fade, 0, 0, fw, fade], [0, fh, 0, fh - fade, 0, fh - fade, fw, fade], [0, 0, fade, 0, 0, 0, fade, fh], [fw, 0, fw - fade, 0, fw - fade, 0, fade, fh]].forEach(function (e) {
        var lg = ctx.createLinearGradient(e[0], e[1], e[2], e[3]);
        lg.addColorStop(0, "rgba(0,0,0,1)"); lg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = lg; ctx.fillRect(e[4], e[5], e[6], e[7]);
      });
      ctx.restore();
    }
    function fieldStatic() { return reduced() || mobile(); }
    function fieldLoop(now) {
      fieldRAF = 0;
      if (!fieldVisible || document.hidden || fieldStatic()) return;
      if (now - lastField >= 15) { lastField = now; drawField((now - fieldT0) / 1000); }
      fieldRAF = requestAnimationFrame(fieldLoop);
    }
    function syncField() {
      if (!canvas) return;
      sizeField();
      if (fieldStatic() || !fieldVisible || document.hidden) {
        if (fieldRAF) { cancelAnimationFrame(fieldRAF); fieldRAF = 0; }
        drawField((performance.now() - fieldT0) / 1000);
      } else if (!fieldRAF) {
        fieldRAF = requestAnimationFrame(fieldLoop);
      }
    }
    if (canvas && "IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { fieldVisible = en[0].isIntersecting; syncField(); }, { threshold: 0 }).observe(stage);
    }
    document.addEventListener("visibilitychange", syncField);

    /* ======================================================
       DEPTH PARALLAX (desktop, pointer: fine)
       ====================================================== */
    var fine = window.matchMedia ? window.matchMedia("(hover: hover) and (pointer: fine)").matches : true;
    var tilt = { rx: 0, ry: 0, trx: 0, try_: 0, raf: 0 };
    var DEPTH = { 1: 10, 2: 26, 3: 16 };
    function applyTilt() {
      stage.style.transform = (tilt.rx || tilt.ry) ? "rotateX(" + tilt.rx.toFixed(3) + "deg) rotateY(" + tilt.ry.toFixed(3) + "deg)" : "";
      [card1, card2, card3].forEach(function (c, idx) {
        var d = DEPTH[idx + 1];
        c.style.setProperty("--px", (tilt.ry * d * 0.22).toFixed(2) + "px");
        c.style.setProperty("--py", (-tilt.rx * d * 0.22).toFixed(2) + "px");
        c.style.setProperty("--pz", ((tilt.rx || tilt.ry) ? d : 0) + "px");
      });
      var sc = stage.querySelector(".hfs-scenes");
      if (sc) { sc.style.setProperty("--px", (tilt.ry * 1.4).toFixed(2) + "px"); sc.style.setProperty("--py", (-tilt.rx * 1.4).toFixed(2) + "px"); }
    }
    function tiltLoop() {
      tilt.raf = 0;
      tilt.rx += (tilt.trx - tilt.rx) * 0.08; tilt.ry += (tilt.try_ - tilt.ry) * 0.08;
      if (Math.abs(tilt.trx - tilt.rx) < 0.01 && Math.abs(tilt.try_ - tilt.ry) < 0.01) { tilt.rx = tilt.trx; tilt.ry = tilt.try_; }
      applyTilt();
      if (tilt.rx !== tilt.trx || tilt.ry !== tilt.try_) tilt.raf = requestAnimationFrame(tiltLoop);
    }
    function kickTilt() { if (!tilt.raf) tilt.raf = requestAnimationFrame(tiltLoop); }
    function resetTilt() { tilt.trx = 0; tilt.try_ = 0; if (reduced() || narrow()) { tilt.rx = tilt.ry = 0; applyTilt(); } else kickTilt(); }
    var heroSection = document.getElementById("hero") || stage;
    heroSection.addEventListener("pointermove", function (e) {
      if (!fine || e.pointerType === "touch" || reduced() || narrow()) return;
      var r = stage.getBoundingClientRect();
      var nx = clamp((e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2), -1, 1);
      var ny = clamp((e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2), -1, 1);
      tilt.try_ = nx * 3.5; tilt.trx = -ny * 3.0;
      kickTilt();
    });
    heroSection.addEventListener("pointerleave", resetTilt);

    /* ======================================================
       4-BEAT MASTER TIMELINE
       ====================================================== */
    var mode = "auto"; /* auto | manual | paused | static */
    var t0 = performance.now(), frozenT = null, idleTimer = 0, swapTimer = 0, swapped = false, lockedThisCycle = false, approvedThisCycle = false, releasedThisCycle = false, raf = 0;
    var curBeat = 1;
    var progressBar = stage.querySelector("[data-hero-progress]");
    function setProgress(p) {
      var v = clamp(p, 0, 1);
      if (progressBar) progressBar.style.transform = "scaleX(" + v.toFixed(3) + ")";
      pills.forEach(function (pl) { pl.style.setProperty("--hfs-prog", (pl.getAttribute("data-scene") === scene ? v : 0).toFixed(3)); });
    }
    function scan(on) {
      if (on) { stage.classList.remove("is-scanning"); void stage.offsetWidth; stage.classList.add("is-scanning"); }
      else stage.classList.remove("is-scanning");
    }
    function lockFx() {
      if (!thumb || reduced()) return;
      thumb.classList.remove("is-locking"); void thumb.offsetWidth; thumb.classList.add("is-locking");
      setTimeout(function () { thumb.classList.remove("is-locking"); }, 420);
    }
    var gateTrack = stage.querySelector("[data-approval-track]");
    var gateStatus = stage.querySelector("[data-approval-status]");
    function gateLock(on) {
      stage.setAttribute("data-gate-locked", on ? "1" : "0");
      if (card2) card2.classList.toggle("is-approved", on);
      if (gateTrack) { gateTrack.classList.toggle("is-approved", on); gateTrack.setAttribute("aria-checked", on ? "true" : "false"); }
      if (thumb) thumb.classList.toggle("is-approved", on);
      if (gateStatus) gateStatus.textContent = on ? "Approved" : "Awaiting team review";
    }
    function holdStamp(on) { stage.setAttribute("data-hold-stamp", on ? "1" : "0"); if (!on) stage.setAttribute("data-gate-locked", "0"); }
    function applyBeat(ms) {
      curBeat = ms < B2_START ? 1 : ms < B2_END ? 2 : ms < B3_END ? 3 : 4;
      stage.setAttribute("data-beat", String(curBeat));
      setProgress(clamp(ms / SCENE_MS, 0, 1));
      if (ms >= B1_PULSE_START && ms <= B1_PULSE_END + 120) {
        var p1 = clamp((ms - B1_PULSE_START) / (B1_PULSE_END - B1_PULSE_START), 0, 1);
        var a1 = p1 >= 1 ? clamp(1 - (ms - B1_PULSE_END) / 120, 0, 1) : Math.min(1, p1 * 6 + 0.2);
        setPulse("1-2", easeEditorial(p1), a1);
      } else setPulse("1-2", 0, 0);
      if (ms >= B2_LOCK && !lockedThisCycle) { lockedThisCycle = true; lockFx(); }
      if (ms >= B2_LOCK && !approved && !approvedThisCycle) { approvedThisCycle = true; approved = true; holdStamp(true); gateLock(true); }
      if (ms >= B3_PULSE_END - 60 && approvedThisCycle && !releasedThisCycle) { releasedThisCycle = true; holdStamp(false); baseSetApproved(true); }
      else if (ms >= B3_PULSE_END - 60) holdStamp(false);
      if (ms >= B3_PULSE_START && ms <= B3_PULSE_END + 120) {
        var p3 = clamp((ms - B3_PULSE_START) / (B3_PULSE_END - B3_PULSE_START), 0, 1);
        var a3 = p3 >= 1 ? clamp(1 - (ms - B3_PULSE_END) / 120, 0, 1) : Math.min(1, p3 * 6 + 0.2);
        setPulse("2-3", easeEditorial(p3), a3);
      } else setPulse("2-3", 0, 0);
    }
    function nextScene() { return ORDER[(ORDER.indexOf(scene) + 1) % ORDER.length]; }
    function startCycle(resetApproval) {
      t0 = performance.now(); swapped = false; lockedThisCycle = false; approvedThisCycle = false; releasedThisCycle = false;
      stage.classList.remove("is-swapping"); holdStamp(false); gateLock(false);
      if (resetApproval && approved) { approved = false; baseSetApproved(false); }
      if (!reduced()) scan(true);
    }
    function tick(now) {
      raf = 0;
      if (mode !== "auto" || reduced()) return;
      var ms = frozenT !== null ? frozenT : now - t0;
      if (frozenT === null && ms >= SCENE_MS) {
        if (!swapped) { scene = nextScene(); baseSetScene(scene); }
        startCycle(!swapped);
        ms = 0;
      }
      if (frozenT === null && ms >= SCENE_MS - 640 && !swapped) {
        swapped = true; stage.classList.add("is-swapping");
        clearTimeout(swapTimer);
        swapTimer = setTimeout(function () {
          if (mode !== "auto") return;
          scene = nextScene(); baseSetScene(scene);
          approved = false; baseSetApproved(false);
          stage.classList.remove("is-swapping");
          scan(true);
        }, 520);
      }
      applyBeat(Math.min(ms, SCENE_MS));
      if (frozenT === null) raf = requestAnimationFrame(tick);
    }
    function runAuto() {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    }
    function clearIdle() { clearTimeout(idleTimer); idleTimer = 0; }
    function enterStatic() {
      mode = "static"; clearIdle(); clearTimeout(swapTimer);
      if (raf) cancelAnimationFrame(raf); raf = 0;
      stage.classList.remove("is-swapping"); scan(false); clearPulses(); holdStamp(false);
      stage.classList.add("is-static"); stage.classList.remove("is-manual");
      approved = true; baseSetApproved(true);
      setProgress(1);
      resetTilt();
      syncField();
    }
    function takeover() {
      approved = stage.getAttribute("data-approval") === "approved";
      if (stage.getAttribute("data-gate-locked") === "1" && !approved) baseSetApproved(false);
      stage.setAttribute("data-gate-locked", "0");
      if (reduced()) { stage.classList.add("is-static"); return; }
      mode = "manual"; frozenT = null;
      if (raf) cancelAnimationFrame(raf); raf = 0;
      clearTimeout(swapTimer); stage.classList.remove("is-swapping"); scan(false); clearPulses(); holdStamp(false);
      stage.classList.add("is-manual");
      clearIdle();
      idleTimer = setTimeout(function () {
        if (reduced()) return;
        mode = "auto"; stage.classList.remove("is-manual");
        startCycle(true); runAuto();
      }, IDLE_MS);
    }

    /* public API */
    api.setScene = function (name) {
      if (ORDER.indexOf(name) < 0) return;
      takeover(); scene = name; baseSetScene(name);
    };
    api.nextScene = function () {
      takeover(); scene = ORDER[(ORDER.indexOf(scene) + 1) % ORDER.length]; baseSetScene(scene, { scrollPill: true }); return scene;
    };
    api.prevScene = function () {
      takeover(); scene = ORDER[(ORDER.indexOf(scene) - 1 + ORDER.length) % ORDER.length]; baseSetScene(scene, { scrollPill: true }); return scene;
    };
    api.getScenes = function () { return ORDER.slice(); };
    window.FIMMICK_HERO_V52 = api;
    api.setApproved = function (v) { takeover(); approved = !!v; baseSetApproved(approved); if (v) lockFx(); };
    api.pause = function () { mode = "paused"; clearIdle(); if (raf) cancelAnimationFrame(raf); raf = 0; clearTimeout(swapTimer); stage.classList.remove("is-swapping"); holdStamp(false); };
    api.play = function () { if (reduced()) return; mode = "auto"; frozenT = null; stage.classList.remove("is-manual"); startCycle(false); runAuto(); };
    api.setBeat = function (n, opts) {
      opts = opts || {};
      swapped = false; lockedThisCycle = false; approvedThisCycle = false; releasedThisCycle = false; /* v5.2 Phase B: repeated setBeat calls stay deterministic */
      api.pause();
      clearPulses();
      stage.classList.remove("is-manual");
      if (opts.scene) { scene = opts.scene; baseSetScene(scene); }
      var map = { 1: 1150, 2: 2050, 3: 3150, 4: 4900 };
      var ms = map[n] != null ? map[n] : 0;
      if (opts.ms != null) ms = opts.ms;
      approved = false; baseSetApproved(false);
      lockedThisCycle = true; approvedThisCycle = false;
      if (n === 1) scan(true);
      applyBeat(ms);
      stage.setAttribute("data-beat", String(n));
    };
    api.getState = function () { return { scene: scene, approved: stage.getAttribute("data-approval") === "approved", beat: Number(stage.getAttribute("data-beat") || 0), mode: reduced() ? "static" : mode, reducedMotion: reduced() }; };

    /* visitor takeover: pills, approval toggle/drag (capture phase, before Phase A handlers) */
    pills.forEach(function (p) {
      p.addEventListener("click", function () { takeover(); scene = p.getAttribute("data-scene") || scene; }, true);
    });
    var prevNav = stage.querySelector("[data-hero-prev]");
    var nextNav = stage.querySelector("[data-hero-next]");
    if (prevNav) prevNav.addEventListener("click", function () { takeover(); scene = ORDER[(ORDER.indexOf(scene) - 1 + ORDER.length) % ORDER.length]; }, true);
    if (nextNav) nextNav.addEventListener("click", function () { takeover(); scene = ORDER[(ORDER.indexOf(scene) + 1) % ORDER.length]; }, true);
    var track = stage.querySelector("[data-approval-track]");
    if (track) {
      track.addEventListener("pointerdown", function () {
        var syncGate = stage.getAttribute("data-gate-locked") === "1" && stage.getAttribute("data-approval") !== "approved";
        takeover();
        if (syncGate) { approved = true; baseSetApproved(true); }
      }, true);
      track.addEventListener("keydown", function (e) {
        if ((e.key === " " || e.key === "Enter") && stage.getAttribute("data-gate-locked") === "1" && stage.getAttribute("data-approval") !== "approved") { approved = true; baseSetApproved(true); }
      }, true);
      track.addEventListener("click", function () { setTimeout(function () { approved = stage.getAttribute("data-approval") === "approved"; }, 0); }, true);
      track.addEventListener("keyup", function (e) { if (e.key === " " || e.key === "Enter") { takeover(); approved = stage.getAttribute("data-approval") === "approved"; } }, true);
    }

    /* reduced-motion changes (OS media query or dock toggle) */
    function onMotionPref() {
      if (reduced()) enterStatic();
      else { stage.classList.remove("is-static"); mode = "auto"; startCycle(true); runAuto(); syncField(); }
    }
    if (mqReduce) { if (mqReduce.addEventListener) mqReduce.addEventListener("change", onMotionPref); else if (mqReduce.addListener) mqReduce.addListener(onMotionPref); }
    new MutationObserver(function () {
      var isStatic = stage.classList.contains("is-static");
      if (reduced() && !isStatic) onMotionPref();
      else if (!reduced() && isStatic) onMotionPref();
    }).observe(document.body, { attributes: true, attributeFilter: ["class"] });

    var resizeTO = 0;
    function relayout() { layoutTracks(); syncField(); if (narrow() || reduced()) resetTilt(); }
    window.addEventListener("resize", function () { clearTimeout(resizeTO); resizeTO = setTimeout(relayout, 80); });
    if (typeof ResizeObserver !== "undefined") new ResizeObserver(function () { layoutTracks(); sizeField(); drawField((performance.now() - fieldT0) / 1000); }).observe(stage);
    new MutationObserver(function () { setTimeout(relayout, 400); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layoutTracks(); });

    layoutTracks();
    syncField();
    if (reduced()) enterStatic();
    else { stage.setAttribute("data-beat", "1"); startCycle(true); runAuto(); }
  })();

  /* =========================================================
     5. STAGE 2 — TWO STARTING PATHS LUMINOUS RAILWAY
     ========================================================= */
  var pathTabs = document.querySelectorAll(".path-tab");
  var railCardSme = document.getElementById("rail-card-sme");
  var railCardEnt = document.getElementById("rail-card-ent");

  function selectPath(p) {
    state.activePath = p;
    pathTabs.forEach(function (btn) {
      var on = btn.getAttribute("data-path") === p;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-selected", String(on));
    });
    if (railCardSme) railCardSme.classList.toggle("active-track", p === "sme");
    if (railCardEnt) railCardEnt.classList.toggle("active-track", p === "ent");
  }
  pathTabs.forEach(function (btn) {
    btn.addEventListener("click", function () { selectPath(btn.getAttribute("data-path")); });
    btn.addEventListener("pointerenter", function () { selectPath(btn.getAttribute("data-path")); });
  });

  function cubicPt(p0, p1, p2, p3, u) {
    var m = 1 - u;
    return {
      x: m * m * m * p0.x + 3 * m * m * u * p1.x + 3 * m * u * u * p2.x + u * u * u * p3.x,
      y: m * m * m * p0.y + 3 * m * m * u * p1.y + 3 * m * u * u * p2.y + u * u * u * p3.y
    };
  }

  registerCanvas(document.getElementById("railway-canvas"), function (ctx, w, h, t) {
    ctx.clearRect(0, 0, w, h);
    var s = state.reducedMotion ? 0.35 : t;
    var padX = Math.max(36, w * 0.08);
    var x0 = padX, x3 = w - padX;
    var yMid = h * 0.44, yTop = h * 0.20, yEnt = h * 0.54, yPar = h * 0.82;

    ctx.strokeStyle = "#E6E6E4";
    ctx.lineWidth = 1;
    for (var gx = padX; gx <= x3; gx += (x3 - x0) / 6) {
      ctx.beginPath(); ctx.moveTo(gx, 14); ctx.lineTo(gx, h - 14); ctx.stroke();
    }

    var smePts = [{ x: x0, y: yMid }, { x: x0 + (x3 - x0) * 0.28, y: yMid }, { x: x0 + (x3 - x0) * 0.36, y: yTop }, { x: x3, y: yTop }];
    var entPts = [{ x: x0, y: yMid }, { x: x0 + (x3 - x0) * 0.30, y: yMid }, { x: x0 + (x3 - x0) * 0.40, y: yEnt }, { x: x3, y: yEnt }];
    var parPts = [{ x: x0, y: yPar }, { x: x0 + (x3 - x0) * 0.33, y: yPar }, { x: x0 + (x3 - x0) * 0.66, y: yPar }, { x: x3, y: yPar }];

    function drawTrack(pts, color, active, dashed, speed, count) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.bezierCurveTo(pts[1].x, pts[1].y, pts[2].x, pts[2].y, pts[3].x, pts[3].y);
      if (dashed) ctx.setLineDash([7, 7]);
      ctx.strokeStyle = active ? color : "#CFCFCC";
      ctx.lineWidth = active ? 2.8 : 1.3;
      
      ctx.stroke();
      ctx.restore();

      var n = active ? count : 1;
      for (var i = 0; i < n; i++) {
        var u = (s * speed + i / n) % 1;
        var pt = cubicPt(pts[0], pts[1], pts[2], pts[3], u);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, active ? 5 : 2.5, 0, Math.PI * 2);
        ctx.fillStyle = active ? color : "#BDBDB9";
        ctx.fill();
      }
      [0.48, 0.76, 1.0].forEach(function (u) {
        var pt = cubicPt(pts[0], pts[1], pts[2], pts[3], u);
        ctx.beginPath(); ctx.arc(pt.x, pt.y, active ? 6 : 4, 0, Math.PI * 2);
        ctx.fillStyle = "#FFFFFF"; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = active ? color : "#BDBDB9"; ctx.stroke();
      });
    }

    drawTrack(smePts, "#C4007A", state.activePath === "sme", false, 0.34, 3);
    drawTrack(entPts, "#111111", state.activePath === "ent", false, 0.22, 3);
    drawTrack(parPts, "#5E9424", true, true, 0.26, 2);

    ctx.beginPath(); ctx.arc(x0, yMid, 9, 0, Math.PI * 2);
    ctx.fillStyle = "#C4007A"; ctx.fill();

    ctx.font = "600 12px 'Noto Sans TC', sans-serif";
    ctx.fillStyle = state.activePath === "sme" ? "#C4007A" : "#767672";
    ctx.fillText(w < 520 ? "SME Fast Track" : "SME Fast Track · AI SME Solution", x0 + (x3 - x0) * 0.48, yTop - 14);
    ctx.fillStyle = state.activePath === "ent" ? "#111111" : "#767672";
    ctx.fillText(w < 520 ? "Enterprise Track" : "Enterprise Track · Roles & Governance", x0 + (x3 - x0) * 0.48, yEnt - 14);
    ctx.fillStyle = "#2F6B12";
    ctx.fillText(w < 520 ? "Parallel · AI GTM OS" : "Parallel Layer · AI GTM OS (Local & Multi-Market Growth)", x0 + (x3 - x0) * 0.34, yPar - 12);
  });

  /* =========================================================
     6. STAGE 3 — THREE PRODUCT BUNDLES CONSTELLATION
     ========================================================= */
  var bundleDefs = [
    { caption: "Bundle 01: AI search and website touchpoints capture signals, which move to AI CRM follow-up after team review.", color: "#C4007A", nodes: ["GEO / AI SEO", "AI Website /\nAI eCommerce Site", "AI GTM OS", "AI CRM"] },
    { caption: "Bundle 02: Starts from public social insights, moves to AI Content Studio drafts, then AI Content Calendar schedules team-approved content.", color: "#C4007A", nodes: ["AI Social Listening /\nInsight Discovery", "AI Content Studio", "AI Content Calendar", "GEO / AI SEO"] },
    { caption: "Bundle 03: FIMMICK AI Platform provides unified governance, linking AI Ops with your team's approval flow.", color: "#5E9424", nodes: ["FIMMICK AI Platform", "AI Ops", "AI CRM"] }
  ];

  var bundleBtns = document.querySelectorAll(".bundle-btn");
  var bundleCaption = document.getElementById("constellation-caption");
  var bundleSpring = 1;

  bundleBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var idx = parseInt(btn.getAttribute("data-bundle"), 10) || 0;
      state.activeBundle = idx;
      bundleSpring = 0.28;
      bundleBtns.forEach(function (b) {
        var on = b === btn;
        b.classList.toggle("active", on);
        b.setAttribute("aria-selected", String(on));
      });
      if (bundleCaption) bundleCaption.textContent = bundleDefs[idx].caption;
    });
  });

  registerCanvas(document.getElementById("constellation-canvas"), function (ctx, w, h, t) {
    ctx.clearRect(0, 0, w, h);
    bundleSpring += (1 - bundleSpring) * 0.1;
    var s = state.reducedMotion ? 0.5 : t;
    var def = bundleDefs[state.activeBundle];
    var cx = w * 0.5, cy = h * 0.5;
    var rx = Math.min(w * 0.34, 178) * bundleSpring;
    var ry = Math.min(h * 0.33, 120) * bundleSpring;

    ctx.strokeStyle = "#E6E6E4"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.56, ry * 0.56, 0, 0, Math.PI * 2); ctx.stroke();

    var nodeCoords = def.nodes.map(function (label, i) {
      var ang = -Math.PI * 0.75 + i * ((Math.PI * 2) / def.nodes.length) + Math.sin(s * 0.45 + i) * 0.06;
      var nx = cx + Math.cos(ang) * rx;
      var half = Math.min(Math.max(70, label.length * 3.4), (w - 12) / 2);
      nx = Math.max(half + 6, Math.min(w - half - 6, nx));
      return { x: nx, y: cy + Math.sin(ang) * ry, label: label };
    });

    nodeCoords.forEach(function (n, i) {
      var next = nodeCoords[(i + 1) % nodeCoords.length];
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(n.x, n.y);
      ctx.strokeStyle = "rgba(196, 0, 122, 0.45)"; ctx.lineWidth = 1.2; ctx.stroke();

      ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(next.x, next.y);
      ctx.strokeStyle = "#E6E6E4"; ctx.lineWidth = 1; ctx.stroke();

      var u = (s * 0.42 + i * 0.25) % 1;
      var px = n.x + (cx - n.x) * u, py = n.y + (cy - n.y) * u;
      ctx.beginPath(); ctx.arc(px, py, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = def.color; ctx.fill();
    });

    var hubG = ctx.createRadialGradient(cx, cy, 4, cx, cy, 46);
    hubG.addColorStop(0, "rgba(253,230,243,0.9)"); hubG.addColorStop(1, "rgba(253,230,243,0)");
    ctx.fillStyle = hubG; ctx.beginPath(); ctx.arc(cx, cy, 46, 0, Math.PI * 2); ctx.fill();

    ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fillStyle = "#FFFFFF"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = def.color; ctx.stroke();
    ctx.font = (w < 420 ? "600 8px" : "600 10.5px") + " 'Noto Sans TC', sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#111111";
    ctx.fillText("Approval", cx, cy + 4);

    nodeCoords.forEach(function (n) {
      var lines = n.label.split("\n");
      ctx.font = "500 11.5px 'Noto Sans TC', sans-serif";
      var textW = 0;
      lines.forEach(function (ln) { textW = Math.max(textW, ctx.measureText(ln).width); });
      var pillW = Math.min(Math.max(140, Math.ceil(textW) + 34), w - 12), pillH = lines.length > 1 ? 44 : 34;
      ctx.save();
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#E6E6E4"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(n.x - pillW / 2, n.y - pillH / 2, pillW, pillH, 10); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(n.x - pillW / 2 + 12, n.y, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = "#7FB53A"; ctx.fill();
      ctx.font = "500 11.5px 'Noto Sans TC', sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = "#111111";
      if (lines.length > 1) {
        ctx.fillText(lines[0], n.x - pillW / 2 + 22, n.y - 3);
        ctx.fillText(lines[1], n.x - pillW / 2 + 22, n.y + 12);
      } else {
        ctx.fillText(lines[0], n.x - pillW / 2 + 22, n.y + 4);
      }
      ctx.restore();
    });
    ctx.textAlign = "start";
  });

  /* =========================================================
     7. STAGE 4 — 8 RICH TACTILE BENTO MICRO-DEMOS
     ========================================================= */
  var filterBtns = document.querySelectorAll(".filter-btn");
  var bentoCards = document.querySelectorAll(".bento-card");
  filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var f = btn.getAttribute("data-filter");
      filterBtns.forEach(function (b) { b.classList.toggle("active", b === btn); });
      bentoCards.forEach(function (c) {
        c.classList.toggle("hidden-card", !(f === "all" || c.getAttribute("data-cat") === f));
      });
      setTimeout(resizeAllCanvases, 60);
    });
  });

  function drawMiniApp(type, ctx, w, h, t, hov) {
    ctx.clearRect(0, 0, w, h);
    var s = state.reducedMotion ? 0.65 : t * (1 + hov * 0.45);

    if (type === "web") {
      /* Wireframe -> Live Layout Morph + Animated Floating Pointer Cursor */
      var mx = w * 0.10, my = h * 0.14, bw = w * 0.80, bh = h * 0.72;
      var morph = (Math.sin(s * 1.1) + 1) * 0.5;
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#D6D6D3";
      ctx.beginPath(); ctx.roundRect(mx, my, bw, bh, 12); ctx.fill(); ctx.stroke();

      for (var d = 0; d < 3; d++) {
        ctx.beginPath(); ctx.arc(mx + 14 + d * 10, my + 13, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = d === 0 ? "#C4007A" : "#CFCFCC"; ctx.fill();
      }
      /* Hero visual block morphing from wireframe outline to luminous fill */
      ctx.fillStyle = "rgba(253,230,243," + (0.35 + morph * 0.65).toFixed(2) + ")";
      ctx.strokeStyle = "rgba(196,0,122," + (0.35 + morph * 0.45).toFixed(2) + ")";
      ctx.beginPath(); ctx.roundRect(mx + 14, my + 28, bw * 0.52, bh * 0.44, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(17,17,17," + (0.35 + morph * 0.6).toFixed(2) + ")";
      ctx.fillRect(mx + 24, my + 42, bw * 0.28, 7);
      ctx.fillStyle = "#C9C9C6";
      ctx.fillRect(mx + 24, my + 55, bw * 0.36, 5);

      /* Side card stack */
      ctx.fillStyle = "rgba(255,255,255," + (0.6 + morph * 0.4).toFixed(2) + ")";
      ctx.strokeStyle = "#D6D6D3";
      ctx.beginPath(); ctx.roundRect(mx + 22 + bw * 0.52, my + 28, bw * 0.36, bh * 0.44, 8); ctx.fill(); ctx.stroke();

      /* Luminous CTA button */
      var ctaX = mx + 14, ctaY = my + bh - 34, ctaW = bw - 28;
      ctx.fillStyle = "rgba(234,245,220," + (0.6 + morph * 0.4).toFixed(2) + ")";
      ctx.strokeStyle = "#7FB53A";
      ctx.beginPath(); ctx.roundRect(ctaX, ctaY, ctaW, 22, 7); ctx.fill(); ctx.stroke();

      /* Floating cursor gliding onto CTA */
      var curX = mx + bw * (0.36 + 0.26 * Math.sin(s * 1.1));
      var curY = ctaY + 11 - Math.abs(Math.cos(s * 1.1)) * 28;
      ctx.beginPath();
      ctx.moveTo(curX, curY); ctx.lineTo(curX + 12, curY + 7); ctx.lineTo(curX + 5, curY + 9); ctx.lineTo(curX + 3, curY + 15);
      ctx.closePath();
      ctx.fillStyle = "#111111"; ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 1.2; ctx.fill(); ctx.stroke();

    } else if (type === "ads") {
      /* Multi-channel Creative Equalizer + Clean Bottom Approval Toggle */
      var bars = 9;
      var gap = (w - 56) / bars;
      for (var i = 0; i < bars; i++) {
        var bh2 = 22 + (Math.sin(s * 2.2 + i * 0.72) * 0.5 + 0.5) * (h * 0.42);
        var bx = 28 + i * gap;
        var by = h - 56 - bh2;
        ctx.fillStyle = i % 3 === 0 ? "#C4007A" : "#D6D6D3";
        ctx.beginPath(); ctx.roundRect(bx, by, gap * 0.58, bh2, 4); ctx.fill();
      }
      /* Clean approval pill at bottom (well clear of top-right tag!) */
      var pw = 166, px = w * 0.5 - pw * 0.5, py = h - 38;
      ctx.fillStyle = "#EAF5DC";
      ctx.strokeStyle = "#7FB53A";
      ctx.beginPath(); ctx.roundRect(px, py, pw, 24, 99); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(px + 14, py + 12, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#7FB53A"; ctx.fill();
      ctx.fillStyle = "#2F6B12"; ctx.font = "500 10.5px 'Noto Sans TC', sans-serif"; ctx.textAlign = "left";
      ctx.fillText("Team-reviewed launch", px + 24, py + 16);

    } else if (type === "lis") {
      /* Concentric HK Public Sentiment Radar + Pulsing FB/IG/Threads Pills */
      var rcx = w * 0.5, rcy = h * 0.54, rr = Math.min(w, h) * 0.36;
      [0.36, 0.68, 1.0].forEach(function (f) {
        ctx.beginPath(); ctx.arc(rcx, rcy, rr * f, 0, Math.PI * 2);
        ctx.strokeStyle = "#D6D6D3"; ctx.lineWidth = 1; ctx.stroke();
      });
      var ang = (s * 1.35) % (Math.PI * 2);
      ctx.save();
      ctx.beginPath(); ctx.moveTo(rcx, rcy); ctx.arc(rcx, rcy, rr, ang - 0.72, ang); ctx.closePath();
      var rg = ctx.createRadialGradient(rcx, rcy, 4, rcx, rcy, rr);
      rg.addColorStop(0, "rgba(196,0,122,0.28)"); rg.addColorStop(1, "rgba(196,0,122,0.02)");
      ctx.fillStyle = rg; ctx.fill(); ctx.restore();

      var topics = [
        { a: 0.55, r: 0.68, name: "FB", col: "#C4007A" },
        { a: 2.65, r: 0.76, name: "IG", col: "#5E9424" },
        { a: 4.55, r: 0.62, name: "Threads", col: "#111111" }
      ];
      topics.forEach(function (tp) {
        var bx = rcx + Math.cos(tp.a) * rr * tp.r;
        var by = rcy + Math.sin(tp.a) * rr * tp.r;
        var diff = Math.abs(Math.atan2(Math.sin(ang - tp.a), Math.cos(ang - tp.a)));
        var lit = diff < 0.75 ? 1 : 0.45;
        ctx.beginPath(); ctx.arc(bx, by, 3.8 + lit * 1.6, 0, Math.PI * 2);
        ctx.fillStyle = tp.col; ctx.globalAlpha = lit; ctx.fill();
        ctx.font = "600 9.5px 'JetBrains Mono', monospace";
        ctx.fillText(tp.name, bx + 7, by + 3);
        ctx.globalAlpha = 1;
      });

    } else if (type === "ops") {
      /* 3 Labeled Swimlanes + Triage Gate + Glowing Packets */
      var lanes = [h * 0.28, h * 0.52, h * 0.76];
      var gateX = w * 0.46;
      ctx.strokeStyle = "rgba(196,0,122,0.55)"; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(gateX, 24); ctx.lineTo(gateX, h - 24); ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = "500 9.5px 'Noto Sans TC', sans-serif"; ctx.fillStyle = "#C4007A";
      ctx.fillText("Routing gate", gateX - 14, 18);

      lanes.forEach(function (ly, i) {
        ctx.strokeStyle = "#D6D6D3"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(22, ly); ctx.lineTo(w - 28, ly); ctx.stroke();
        var u = (s * (0.34 + i * 0.08) + i * 0.33) % 1;
        var px = 22 + u * (w - 56);
        var passed = px > gateX;
        ctx.beginPath(); ctx.arc(px, ly, 5.2, 0, Math.PI * 2);
        ctx.fillStyle = passed ? "#7FB53A" : "#C4007A";
        ctx.fill();
        ctx.beginPath(); ctx.roundRect(w - 36, ly - 9, 18, 18, 5);
        ctx.fillStyle = passed ? "#EAF5DC" : "#FFFFFF"; ctx.fill(); ctx.strokeStyle = passed ? "#7FB53A" : "#D6D6D3"; ctx.lineWidth = 1; ctx.stroke();
      });

    } else if (type === "plt") {
      /* 3D-Tilted Hovering Glass Architecture Stack + Vertical Data Pulses */
      var pcx = w * 0.5;
      var layers = [
        { y: h * 0.74, col: "#FFFFFF", stroke: "#BDBDB9", label: "Data layer" },
        { y: h * 0.52, col: "#FDE6F3", stroke: "#C4007A", label: "AI draft layer" },
        { y: h * 0.30, col: "#EAF5DC", stroke: "#7FB53A", label: "Approval gate" }
      ];
      /* Vertical data beam */
      var beamY = h * 0.74 - ((s * 0.55) % 1) * (h * 0.44);
      ctx.strokeStyle = "#CFCFCC"; ctx.beginPath(); ctx.moveTo(pcx, h * 0.28); ctx.lineTo(pcx, h * 0.76); ctx.stroke();
      ctx.beginPath(); ctx.arc(pcx, beamY, 3.8, 0, Math.PI * 2); ctx.fillStyle = "#111111"; ctx.fill();

      layers.forEach(function (ly, i) {
        var bob = Math.sin(s * 1.6 + i * 0.9) * 4.5;
        var y = ly.y + bob;
        ctx.beginPath();
        ctx.moveTo(pcx, y - 20); ctx.lineTo(pcx + 70, y); ctx.lineTo(pcx, y + 20); ctx.lineTo(pcx - 70, y);
        ctx.closePath();
        ctx.fillStyle = ly.col; ctx.fill(); ctx.strokeStyle = ly.stroke; ctx.lineWidth = 1.4; ctx.stroke();
      });

    } else if (type === "gtm") {
      /* High-DPI Rotating 3D Wireframe Globe + Luminous HK -> APAC/Global Arcs */
      var gcx = w * 0.5, gcy = h * 0.53, gr = Math.min(w, h) * 0.38;
      ctx.beginPath(); ctx.arc(gcx, gcy, gr, 0, Math.PI * 2);
      ctx.strokeStyle = "#BDBDB9"; ctx.lineWidth = 1.25; ctx.stroke();
      for (var m = -2; m <= 2; m++) {
        ctx.beginPath();
        var tilt = ((s * 0.22 + m * 0.2) % 1) * 2 - 1;
        ctx.ellipse(gcx, gcy, Math.max(4, Math.abs(tilt) * gr), gr, 0, 0, Math.PI * 2);
        ctx.strokeStyle = "#D6D6D3"; ctx.stroke();
      }
      var hk = { x: gcx + gr * 0.16, y: gcy + gr * 0.08 };
      var targets = [
        { x: gcx - gr * 0.74, y: gcy - gr * 0.28, col: "#C4007A" },
        { x: gcx + gr * 0.68, y: gcy - gr * 0.42, col: "#5E9424" },
        { x: gcx + gr * 0.54, y: gcy + gr * 0.56, col: "#C4007A" }
      ];
      targets.forEach(function (tg, i) {
        var cpx = (hk.x + tg.x) * 0.5, cpy = Math.min(hk.y, tg.y) - 36;
        ctx.beginPath(); ctx.moveTo(hk.x, hk.y); ctx.quadraticCurveTo(cpx, cpy, tg.x, tg.y);
        ctx.strokeStyle = tg.col; ctx.lineWidth = 1.6; ctx.stroke();
        var u = (s * 0.45 + i * 0.3) % 1;
        var qx = (1 - u) * (1 - u) * hk.x + 2 * (1 - u) * u * cpx + u * u * tg.x;
        var qy = (1 - u) * (1 - u) * hk.y + 2 * (1 - u) * u * cpy + u * u * tg.y;
        ctx.beginPath(); ctx.arc(qx, qy, 4, 0, Math.PI * 2);
        ctx.fillStyle = "#FFFFFF"; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = tg.col; ctx.stroke();
      });
      ctx.beginPath(); ctx.arc(hk.x, hk.y, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = "#C4007A"; ctx.fill();
      ctx.font = "600 10px 'JetBrains Mono', monospace"; ctx.fillStyle = "#111111";
      ctx.fillText("HK", hk.x + 8, hk.y + 4);

    } else if (type === "sme") {
      /* Tactile Workspace Launch Card + Master Switch Activating 3 Modules */
      var activeIdx = Math.floor(s * 0.9) % 3;
      /* Master switch pill top-left */
      ctx.fillStyle = "#EAF5DC"; ctx.strokeStyle = "#7FB53A";
      ctx.beginPath(); ctx.roundRect(22, 16, 42, 20, 99); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(54, 26, 7, 0, Math.PI * 2); ctx.fillStyle = "#7FB53A"; ctx.fill();

      var cardW = Math.min(118, (w - 84) / 3);
      var labels = ["Leads", "Content", "Follow-up"];
      for (var mm = 0; mm < 3; mm++) {
        var sx = (w - (cardW * 3 + 28)) * 0.5 + mm * (cardW + 14);
        var sy = h * 0.30;
        var lit = mm <= activeIdx;
        ctx.fillStyle = lit ? "#FDE6F3" : "#FFFFFF";
        ctx.strokeStyle = lit ? "#C4007A" : "#D6D6D3";
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(sx, sy, cardW, h * 0.50, 12); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(sx + 16, sy + 18, 4, 0, Math.PI * 2);
        ctx.fillStyle = lit ? "#7FB53A" : "#CFCFCC"; ctx.fill();
        ctx.font = "500 11px 'Noto Sans TC', sans-serif";
        ctx.fillStyle = lit ? "#111111" : "#767672";
        ctx.fillText(labels[mm], sx + 26, sy + 22);
        ctx.fillStyle = "#E0E0DD";
        ctx.fillRect(sx + 14, sy + 40, cardW - 28, 6);
        ctx.fillRect(sx + 14, sy + 52, (cardW - 28) * 0.65, 6);
      }

    } else if (type === "cre") {
      /* Kinetic Creator Match Cards + Central Luminous Verification Lens */
      var cw = 88, ch = 104;
      for (var c = 0; c < 4; c++) {
        var pos = ((c * 124 + s * 44) % (w + 124)) - 62;
        var inLens = Math.abs(pos - w * 0.5) < 56;
        ctx.save();
        ctx.fillStyle = inLens ? "#FDE6F3" : "#FFFFFF";
        ctx.strokeStyle = inLens ? "#7FB53A" : "#D6D6D3";
        ctx.lineWidth = inLens ? 2.2 : 1;
        ctx.beginPath(); ctx.roundRect(pos - cw / 2, h * 0.5 - ch / 2, cw, ch, 14); ctx.fill(); ctx.stroke();
        /* Fit ring around creator avatar */
        ctx.beginPath(); ctx.arc(pos, h * 0.5 - 16, 19, 0, Math.PI * 2);
        ctx.strokeStyle = inLens ? "#C4007A" : "#CFCFCC"; ctx.lineWidth = 2; ctx.stroke();
        ctx.beginPath(); ctx.arc(pos, h * 0.5 - 16, 14, 0, Math.PI * 2);
        ctx.fillStyle = inLens ? "#FFFFFF" : "#E6E6E4"; ctx.fill();
        ctx.fillStyle = inLens ? "#7FB53A" : "#E0E0DD";
        ctx.fillRect(pos - 22, h * 0.5 + 16, 44, 6);
        ctx.fillRect(pos - 16, h * 0.5 + 28, 32, 5);
        ctx.restore();
      }
    }
  }

  document.querySelectorAll(".mini-canvas").forEach(function (cv) {
    var kind = cv.getAttribute("data-mini");
    registerCanvas(cv, function (ctx, w, h, t, entry) {
      entry.hover += (entry.targetHover - entry.hover) * 0.12;
      drawMiniApp(kind, ctx, w, h, t, entry.hover);
    });
  });

  /* =========================================================
     8. STAGE 5 — TACTILE HUMAN-IN-THE-LOOP APPROVAL CONSOLE
     ========================================================= */
  var track = document.getElementById("approve-track");
  var knob = document.getElementById("approve-knob");
  var fill = document.getElementById("approve-fill");
  var labelEl = document.getElementById("approve-label");
  var step1 = document.getElementById("console-step-1");
  var step2 = document.getElementById("console-step-2");
  var step3 = document.getElementById("console-step-3");
  var step1Pill = document.getElementById("step1-pill");
  var step2Pill = document.getElementById("step2-pill");
  var step3Pill = document.getElementById("step3-pill");
  var verBadge = document.getElementById("draft-ver-badge");
  var sealBox = document.getElementById("seal-box");
  var sealLock = document.getElementById("seal-icon-lock");
  var sealCheck = document.getElementById("seal-icon-check");
  var sealStatus = document.getElementById("seal-status");
  var sealSub = document.getElementById("seal-sub");
  var btnRevise = document.getElementById("btn-revise");
  var btnReset = document.getElementById("btn-reset-console");

  function setApprovalState(approved) {
    state.approved = approved;
    var maxX = track ? Math.max(0, track.clientWidth - 58) : 180;
    if (track) {
      track.classList.toggle("approved", approved);
      track.setAttribute("aria-valuenow", approved ? "100" : "0");
    }
    if (knob) knob.style.transform = approved ? ("translateX(" + maxX + "px)") : "translateX(0px)";
    if (fill) fill.style.width = approved ? "100%" : "0%";
    if (labelEl) labelEl.textContent = approved ? (window.innerWidth <= 640 ? "Approved ✓" : "Approved by your team ✓") : "Approve →";
    if (step2) step2.classList.toggle("is-approved", approved);
    if (step3) step3.classList.toggle("is-approved", approved);
    if (step2Pill) {
      step2Pill.textContent = approved ? "Team approval complete" : "Awaiting team review";
      step2Pill.className = "step-state-pill " + (approved ? "emerald" : "magenta");
    }
    if (step3Pill) {
      step3Pill.textContent = approved ? "Unlocked · Ready to proceed" : "On hold · Awaiting approval";
      step3Pill.className = "step-state-pill " + (approved ? "emerald" : "");
    }
    if (sealBox) sealBox.classList.toggle("unlocked", approved);
    if (sealLock) sealLock.style.display = approved ? "none" : "block";
    if (sealCheck) sealCheck.style.display = approved ? "block" : "none";
    if (sealStatus) sealStatus.textContent = approved ? ("v" + state.draftVersion + " approved by your team · Ready to proceed") : "Awaiting team approval";
    if (sealSub) sealSub.textContent = approved ? "Approval version and time recorded · Your team sets the publishing pace" : "Once approved, your team sets the publishing pace";
  }

  if (track && knob) {
    var dragging = false, startX = 0, moved = false;
    knob.addEventListener("pointerdown", function (e) {
      if (state.approved) return;
      dragging = true; moved = false; startX = e.clientX;
      track.classList.add("dragging");
      knob.style.transition = "none";
      knob.setPointerCapture(e.pointerId);
    });
    knob.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var maxX = Math.max(10, track.clientWidth - 58);
      var dx = Math.max(0, Math.min(maxX, e.clientX - startX));
      if (dx > 6) moved = true;
      knob.style.transform = "translateX(" + dx + "px)";
      fill.style.width = ((dx / maxX) * 100) + "%";
      fill.style.background = dx >= maxX * 0.85 ? "#C4007A" : (dx > 4 ? "#F6BBDD" : "#FDE6F3");
    });
    function endDrag(e) {
      if (!dragging) return;
      dragging = false; knob.style.transition = "";
      track.classList.remove("dragging");
      fill.style.background = "";
      var maxX = Math.max(10, track.clientWidth - 58);
      var dx = Math.max(0, Math.min(maxX, (e.clientX || startX) - startX));
      setApprovalState(dx >= maxX * 0.85);
    }
    knob.addEventListener("pointerup", endDrag);
    knob.addEventListener("pointercancel", endDrag);
    track.addEventListener("click", function () {
      if (moved) { moved = false; return; }
      setApprovalState(!state.approved);
    });
    track.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setApprovalState(!state.approved); }
    });
  }

  if (btnRevise) {
    btnRevise.addEventListener("click", function () {
      setApprovalState(false);
      state.draftVersion += 1;
      if (verBadge) verBadge.textContent = "v" + state.draftVersion;
      if (step1Pill) step1Pill.textContent = "Rewriting with revisions · v" + state.draftVersion;

      var shell = document.getElementById("console-shell");
      var arcPath = document.getElementById("revision-arc-path");
      var arcDot = document.getElementById("revision-arc-dot");
      if (shell && step1 && step2 && arcPath && arcDot && !state.reducedMotion) {
        var sr = shell.getBoundingClientRect();
        var r1 = step1.getBoundingClientRect();
        var r2 = step2.getBoundingClientRect();
        var xStart = r2.left - sr.left + r2.width * 0.35, yStart = r2.top - sr.top + 28;
        var xEnd = r1.left - sr.left + r1.width * 0.65, yEnd = r1.top - sr.top + 28;
        var midX = (xStart + xEnd) * 0.5, midY = Math.min(yStart, yEnd) - 56;
        arcPath.setAttribute("d", "M " + xStart + " " + yStart + " Q " + midX + " " + midY + " " + xEnd + " " + yEnd);
        arcPath.setAttribute("opacity", "1"); arcDot.setAttribute("opacity", "1");
        var t0 = performance.now();
        function animArc(now) {
          var p = Math.min(1, (now - t0) / 640);
          arcDot.setAttribute("cx", (1 - p) * (1 - p) * xStart + 2 * (1 - p) * p * midX + p * p * xEnd);
          arcDot.setAttribute("cy", (1 - p) * (1 - p) * yStart + 2 * (1 - p) * p * midY + p * p * yEnd);
          if (p < 1) requestAnimationFrame(animArc);
          else {
            arcPath.setAttribute("opacity", "0"); arcDot.setAttribute("opacity", "0");
            if (step1Pill) step1Pill.textContent = "Draft v" + state.draftVersion + " ready";
          }
        }
        requestAnimationFrame(animArc);
      } else if (step1Pill) {
        step1Pill.textContent = "Draft v" + state.draftVersion + " ready";
      }

      var paper = document.getElementById("draft-paper");
      if (paper) { paper.classList.remove("scanning"); void paper.offsetWidth; paper.classList.add("scanning"); setTimeout(function () { paper.classList.remove("scanning"); }, 1000); }

      /* Sequential scan highlight on each draft line */
      document.querySelectorAll(".draft-line").forEach(function (ln, idx) {
        ln.classList.add("flash");
        ln.style.transform = "scaleX(0.22)";
        setTimeout(function () {
          ln.style.transform = "scaleX(1)";
          setTimeout(function () { ln.classList.remove("flash"); }, 320);
        }, 120 + idx * 95);
      });
    });
  }

  if (btnReset) {
    btnReset.addEventListener("click", function () {
      state.draftVersion = 1;
      if (verBadge) verBadge.textContent = "v1";
      var paper0 = document.getElementById("draft-paper");
      if (paper0) { paper0.classList.remove("scanning"); void paper0.offsetWidth; paper0.classList.add("scanning"); setTimeout(function () { paper0.classList.remove("scanning"); }, 1000); }
      if (step1Pill) step1Pill.textContent = "Draft ready";
      setApprovalState(false);
    });
  }

  /* =========================================================
     9. STAGE 7 — FAQ + MODE A LIGHT FINALE CONCENTRIC RINGS
     ========================================================= */
  document.querySelectorAll(".faq-q").forEach(function (q) {
    q.addEventListener("click", function () {
      var item = q.closest(".faq-item");
      var willOpen = !item.classList.contains("open");
      item.classList.toggle("open", willOpen);
      q.setAttribute("aria-expanded", String(willOpen));
    });
  });

  /* Mode A Light Finale — fine architectural concentric rings (#E6E6E4 + #C4007A), breath <= 8px */
  registerCanvas(document.getElementById("finale-3d-canvas"), function (ctx, w, h, t) {
    ctx.clearRect(0, 0, w, h);
    var isNarrow = w < 720 || false;
    var cx = isNarrow ? w * 1.04 : w * 0.78;
    var cy = isNarrow ? -h * 0.04 : h * 0.46;
    var R = Math.min(w, h) * (isNarrow ? 0.42 : 0.40);
    var s0 = state.reducedMotion ? 0 : t;
    var breath = state.reducedMotion ? 0 : (Math.sin(s0 * 0.9) * 0.5 + 0.5) * 8;
    for (var i = 0; i < 7; i++) {
      var rr = R * (0.34 + i * 0.11) + breath * (i % 2 === 0 ? 1 : 0.5);
      ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2);
      ctx.strokeStyle = "#E6E6E4"; ctx.lineWidth = 1; ctx.stroke();
    }
    /* one fine magenta arc */
    var a0 = -0.9 + (state.reducedMotion ? 0 : Math.sin(s0 * 0.25) * 0.12);
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.67 + breath * 0.5, a0, a0 + 1.35);
    ctx.strokeStyle = "#C4007A"; ctx.lineWidth = 1.5; ctx.stroke();
    /* precision nodes */
    [[a0, R * 0.67 + breath * 0.5, "#C4007A"], [2.35, R * 0.89, "#111111"], [4.2, R * 0.56, "#7FB53A"]].forEach(function (n) {
      ctx.beginPath(); ctx.arc(cx + Math.cos(n[0]) * n[1], cy + Math.sin(n[0]) * n[1], 4, 0, Math.PI * 2);
      ctx.fillStyle = n[2]; ctx.fill();
    });
    ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fillStyle = "#111111"; ctx.fill();
  });

  /* =========================================================
     9b. v5 — ANONYMISED INDUSTRY SCENARIOS TAB SWITCHER (220ms crossfade)
     ========================================================= */
  var scenarioTabs = document.querySelectorAll(".scenario-tab");
  var scenarioGrid = document.getElementById("scenario-grid");
  var scenarioCards = document.querySelectorAll(".scenario-card");
  function applyScenario(key) {
    scenarioCards.forEach(function (c) {
      c.hidden = !(key === "all" || c.getAttribute("data-scenario") === key);
    });
    if (scenarioGrid) scenarioGrid.classList.toggle("is-focused", key !== "all");
  }
  scenarioTabs.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-scenario");
      if (btn.classList.contains("active")) return;
      scenarioTabs.forEach(function (b) {
        var on = b === btn;
        b.classList.toggle("active", on);
        b.setAttribute("aria-selected", String(on));
      });
      if (state.reducedMotion || !scenarioGrid) { applyScenario(key); return; }
      scenarioCards.forEach(function (c) { if (!c.hidden) c.classList.add("is-leaving"); });
      setTimeout(function () {
        applyScenario(key);
        scenarioCards.forEach(function (c) { c.classList.add("is-leaving"); });
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            scenarioCards.forEach(function (c) { c.classList.remove("is-leaving"); });
          });
        });
      }, 220);
    });
  });

  /* =========================================================
     10. OPTIONAL GSAP SCROLLTRIGGER SUBTLE CHOREOGRAPHY
     ========================================================= */
  if (typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined" && !state.reducedMotion) {
    try {
      window.gsap.registerPlugin(window.ScrollTrigger);
      window.gsap.utils.toArray(".sec-head, .bento-card, .sol-card").forEach(function (el) {
        window.gsap.fromTo(el,
          { y: 16 },
          { y: 0, duration: 0.62, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 92%", once: true } }
        );
      });
    } catch (e) {}
  }

  /* =========================================================
     11. MASTER 60FPS ANIMATION LOOP
     ========================================================= */
  function masterLoop(now) {
    tickFps(now);
    state.mouseX += (state.targetMouseX - state.mouseX) * 0.08;
    state.mouseY += (state.targetMouseY - state.mouseY) * 0.08;
    var t = now * 0.001;

    if (threeActive && threeRenderFn) threeRenderFn(t);
    for (var i = 0; i < managedCanvases.length; i++) {
      var entry = managedCanvases[i];
      if (entry.canvas.offsetParent === null) continue;
      entry.draw(entry.ctx, entry.w, entry.h, t, entry);
    }
    requestAnimationFrame(masterLoop);
  }
  requestAnimationFrame(masterLoop);
})();
})();

  /* =========================================================
     4d. v5.2 PHASE B (Vera) — 6-SCENE MICRO-MOTION RESTART, PROGRESS HOLD,
     SWITCHER KEYBOARD, MOBILE PILL CENTERING (no vertical scroll hijack), API ALIASES
     ========================================================= */
  (function () {
  (function () {
    var stage = document.querySelector(".hero-stage-3d.hfs");
    var api = window.FIMMICK_HERO_V52 || window.FIMMICK_HERO_V51;
    if (!stage || !api) return;
    var ORDER = ["geo", "listening", "studio", "crm", "adcopilot", "platform"];
    var bar = stage.querySelector("[data-hero-progress]");
    var switcher = stage.querySelector(".hfs-scenes");
    var pillsBox = stage.querySelector(".hfs-pills-scroll");
    var mqReduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    function reduced() { return !!((mqReduce && mqReduce.matches) || document.body.classList.contains("reduced-motion")); }

    /* ---- mobile pill centering: horizontal container scroll only (never scrollIntoView) ---- */
    function centerPill(smooth) {
      if (!pillsBox) return;
      if (pillsBox.scrollWidth <= pillsBox.clientWidth + 1) return;
      var p = pillsBox.querySelector(".hfs-pill.is-active");
      if (!p) return;
      var pr = p.getBoundingClientRect(), br = pillsBox.getBoundingClientRect();
      var left = pillsBox.scrollLeft + (pr.left - br.left) - (pillsBox.clientWidth - pr.width) / 2;
      left = Math.max(0, Math.min(pillsBox.scrollWidth - pillsBox.clientWidth, left));
      try { pillsBox.scrollTo({ left: left, behavior: (smooth && !reduced()) ? "smooth" : "auto" }); }
      catch (e) { pillsBox.scrollLeft = left; }
    }

    /* ---- Card 01 bespoke micro-motion: restart cleanly whenever Beat 1 begins ---- */
    function restartMicro() {
      if (reduced()) return;
      var mv = stage.querySelector('.hfs-mv.is-active');
      if (!mv) return;
      stage.classList.remove("is-scanning");
      void mv.offsetWidth;
      stage.classList.add("is-scanning");
    }
    var lastScene = stage.getAttribute("data-scene"), lastBeat = stage.getAttribute("data-beat");
    new MutationObserver(function () {
      var s = stage.getAttribute("data-scene"), b = stage.getAttribute("data-beat");
      var sceneChanged = s !== lastScene, beatTo1 = b === "1" && lastBeat !== "1";
      lastScene = s; lastBeat = b;
      if (sceneChanged) centerPill(true);
      if ((sceneChanged || beatTo1) && !stage.classList.contains("is-swapping")) {
        requestAnimationFrame(restartMicro);
      }
    }).observe(stage, { attributes: true, attributeFilter: ["data-scene", "data-beat"] });

    /* ---- progress hold: freeze at the exact current value when paused / taken over ---- */
    function readScale() {
      if (!bar) return 0;
      var t = getComputedStyle(bar).transform;
      if (!t || t === "none") return 0;
      var m = t.match(/matrix\(([^,]+)/);
      return m ? Math.max(0, Math.min(1, parseFloat(m[1]))) : 0;
    }
    var wasHeld = false;
    function syncHold() {
      var held = stage.classList.contains("is-manual") || stage.classList.contains("is-paused");
      if (held && !wasHeld) {
        var v = stage.__v52LastProg;
        if (typeof v !== "number") v = 0;
        stage.style.setProperty("--hfs-hold", v.toFixed(4));
      }
      wasHeld = held;
    }
    if (bar) {
      (function track() {
        if (!stage.classList.contains("is-manual") && !stage.classList.contains("is-paused") && !stage.classList.contains("is-static")) {
          stage.__v52LastProg = readScale();
        }
        requestAnimationFrame(track);
      })();
      new MutationObserver(syncHold).observe(stage, { attributes: true, attributeFilter: ["class"] });
    }
    var basePause = api.pause, basePlay = api.play;
    api.pause = function () {
      var v = readScale();
      stage.__v52LastProg = v;
      if (basePause) basePause();
      stage.classList.add("is-paused");
      stage.style.setProperty("--hfs-hold", v.toFixed(4));
      wasHeld = true;
    };
    api.play = function () { stage.classList.remove("is-paused"); wasHeld = false; if (basePlay) basePlay(); };

    window.addEventListener("resize", function () { centerPill(false); });

    /* ---- keyboard: ArrowLeft / ArrowRight while focus is inside the switcher bar ---- */
    if (switcher) {
      if (!switcher.hasAttribute("tabindex")) switcher.setAttribute("tabindex", "0");
      switcher.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        stage.classList.remove("is-paused");
        if (e.key === "ArrowRight") api.nextScene(); else api.prevScene();
      });
    }

    /* ---- consistent API on both globals ---- */
    api.next = function () { stage.classList.remove("is-paused"); return api.nextScene(); };
    api.prev = function () { stage.classList.remove("is-paused"); return api.prevScene(); };
    var baseSetScene = api.setScene;
    api.setScene = function (name, opts) { stage.classList.remove("is-paused"); return baseSetScene(name, opts); };
    var baseGet = api.getState;
    api.getState = function () {
      var s = baseGet ? baseGet() : {};
      s.index = ORDER.indexOf(s.scene) + 1;
      s.progress = Math.round(readScale() * 1000) / 1000;
      s.paused = stage.classList.contains("is-paused");
      return s;
    };
    window.FIMMICK_HERO_V51 = api;
    window.FIMMICK_HERO_V52 = api;
    centerPill(false);
  })();
})();
})();
