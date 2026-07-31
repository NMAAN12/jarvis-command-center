/* utils.js — shared helpers, storage, bus, canvas loop */
window.JARVIS = window.JARVIS || {};
(function () {
  'use strict';
  var J = window.JARVIS;

  var U = {};
  U.$ = function (s, r) { return (r || document).querySelector(s); };
  U.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  U.clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  U.rand = function (a, b) { return a + Math.random() * (b - a); };
  U.randi = function (a, b) { return Math.floor(U.rand(a, b + 1)); };
  U.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  U.pad = function (n) { return (n < 10 ? '0' : '') + n; };
  U.reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  U.esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  U.fmtUSD = function (n) {
    return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  /* localStorage (namespaced, JSON) */
  U.store = {
    get: function (k, d) {
      try {
        var v = localStorage.getItem('jarvis:' + k);
        return v === null ? d : JSON.parse(v);
      } catch (e) { return d; }
    },
    set: function (k, v) {
      try { localStorage.setItem('jarvis:' + k, JSON.stringify(v)); } catch (e) { /* private mode */ }
    }
  };

  /* DPR-aware canvas sizing. Returns {ctx, w, h} in CSS pixel space. */
  U.fitCanvas = function (canvas) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = canvas.getBoundingClientRect();
    var w = Math.max(1, r.width), h = Math.max(1, r.height);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  };

  /* rAF loop that auto-pauses when the tab is hidden.
     fn(dt, t): dt seconds since last frame, t absolute seconds.
     In reduced-motion mode it renders exactly one static frame. */
  U.loop = function (fn) {
    if (U.reduced) {
      try { fn(0.016, 1); } catch (e) { console.warn('[jarvis] static frame error', e); }
      return { stop: function () {} };
    }
    var raf = null, last = performance.now(), running = true, dead = false;
    function frame(now) {
      if (!running || dead) return;
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      try { fn(dt, now / 1000); } catch (e) {
        console.warn('[jarvis] loop error', e);
        dead = true;
        return;
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        running = false;
        if (raf) cancelAnimationFrame(raf);
      } else if (!running && !dead) {
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    });
    return { stop: function () { dead = true; if (raf) cancelAnimationFrame(raf); } };
  };

  /* pub/sub bus (EventTarget) */
  var bus = new EventTarget();
  J.bus = bus;
  J.emit = function (name, detail) {
    try { bus.dispatchEvent(new CustomEvent(name, { detail: detail })); } catch (e) { console.warn('[jarvis] emit', name, e); }
  };
  J.on = function (name, fn) {
    bus.addEventListener(name, function (e) {
      try { fn(e.detail); } catch (e) { console.warn('[jarvis] handler', name, e); }
    });
  };

  /* command registry for the palette */
  J.commands = [];
  J.registerCommand = function (label, hint, run) {
    J.commands.push({ label: label, hint: hint || '', run: run });
  };

  /* flash a panel (amber highlight sweep) */
  U.flashPanel = function (id) {
    var p = document.getElementById(id);
    if (!p) return;
    p.classList.remove('flash');
    void p.offsetWidth; /* restart animation */
    p.classList.add('flash');
    setTimeout(function () { p.classList.remove('flash'); }, 1300);
  };

  J.utils = U;
})();
