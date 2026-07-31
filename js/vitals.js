/* vitals.js — 4 arc gauges + sparklines + full diagnostic sweep */
(function () {
  'use strict';
  var J = window.JARVIS;
  var U = J.utils;

  try {
    var canvases = U.$$('.gauge-canvas');
    var logBox = U.$('#diag-log');
    var btn = U.$('#diag-btn');
    if (!canvases.length) return;

    var CYAN = '53,224,255';
    var AMBER = '255,179,92';

    var GAUGES = {
      reactor: { min: 88, max: 99, unit: '%', val: 94, hist: [], amber: false, display: 0 },
      neural:  { min: 22, max: 61, unit: '%', val: 40, hist: [], amber: false, display: 0 },
      memory:  { min: 55, max: 78, unit: '%', val: 66, hist: [], amber: false, display: 0 },
      latency: { min: 8,  max: 42, unit: 'ms', val: 18, hist: [], amber: false, display: 0 }
    };
    Object.keys(GAUGES).forEach(function (k) {
      for (var i = 0; i < 40; i++) GAUGES[k].hist.push(GAUGES[k].val);
    });

    /* drift values; one gauge occasionally spikes amber */
    setInterval(function () {
      if (document.hidden || U.reduced) return;
      Object.keys(GAUGES).forEach(function (k) {
        var g = GAUGES[k];
        g.val = U.clamp(g.val + U.rand(-1.4, 1.4), g.min, g.max);
        g.hist.push(g.val);
        if (g.hist.length > 40) g.hist.shift();
      });
      if (Math.random() < 0.08 && !Object.keys(GAUGES).some(function (k) { return GAUGES[k].amber; })) {
        var k2 = U.pick(Object.keys(GAUGES));
        GAUGES[k2].amber = true;
        GAUGES[k2].val = U.clamp(GAUGES[k2].max * 1.0, GAUGES[k2].min, GAUGES[k2].max);
        setTimeout(function () { GAUGES[k2].amber = false; }, U.rand(2200, 4200));
      }
    }, 900);

    function pct(g) { return (g.val - g.min) / (g.max - g.min); }

    function drawGauge(canvas, g) {
      var f = U.fitCanvas(canvas);
      var ctx = f.ctx, w = f.w, h = f.h;
      ctx.clearRect(0, 0, w, h);
      var cx = w / 2, cy = h * 0.62;
      var r = Math.min(w / 2, h * 0.6) - 4;
      var a0 = Math.PI * 0.85, a1 = Math.PI * 2.15;
      var col = g.amber ? AMBER : CYAN;
      var p = pct(g);

      /* track */
      ctx.strokeStyle = 'rgba(53,224,255,.14)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0, a1);
      ctx.stroke();

      /* value arc */
      ctx.strokeStyle = 'rgba(' + col + ',.9)';
      ctx.lineWidth = 5;
      ctx.shadowColor = 'rgba(' + col + ',.7)';
      ctx.shadowBlur = g.amber ? 12 : 7;
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0, a0 + (a1 - a0) * p);
      ctx.stroke();
      ctx.shadowBlur = 0;

      /* ticks */
      ctx.strokeStyle = 'rgba(216,243,255,.25)';
      ctx.lineWidth = 1;
      for (var i = 0; i <= 10; i++) {
        var a = a0 + (a1 - a0) * (i / 10);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (r + 4), cy + Math.sin(a) * (r + 4));
        ctx.lineTo(cx + Math.cos(a) * (r + 7), cy + Math.sin(a) * (r + 7));
        ctx.stroke();
      }

      /* value text */
      ctx.fillStyle = g.amber ? '#ffb35c' : '#d8f3ff';
      ctx.font = 'bold 13px ui-monospace,monospace';
      ctx.textAlign = 'center';
      ctx.fillText(Math.round(g.val) + g.unit, cx, cy + 4);

      /* sparkline */
      var sx = 6, sw = w - 12, sy = h - 16, sh = 12;
      ctx.strokeStyle = 'rgba(' + col + ',.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      g.hist.forEach(function (v, i) {
        var x = sx + (i / (g.hist.length - 1)) * sw;
        var y = sy + sh - ((v - g.min) / (g.max - g.min)) * sh;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }

    var diagnostic = null;   /* {t0} while sweep animating */
    U.loop(function () {
      canvases.forEach(function (c) {
        var g = GAUGES[c.getAttribute('data-gauge')];
        if (!g) return;
        if (diagnostic) {
          var p = U.clamp((performance.now() - diagnostic.t0) / 1400, 0, 1);
          var e = 1 - Math.pow(1 - p, 3);   /* ease-out sweep 0→value */
          var saved = g.val;
          g.val = g.min + (saved - g.min) * e;
          g.amber = p < 1;
          drawGauge(c, g);
          g.val = saved;
          if (p >= 1) g.amber = false;
        } else {
          drawGauge(c, g);
        }
      });
    });

    function diagLog(text, cls) {
      var d = document.createElement('div');
      if (cls) d.className = cls;
      d.textContent = text;
      logBox.appendChild(d);
      while (logBox.children.length > 10) logBox.removeChild(logBox.firstChild);
      logBox.scrollTop = logBox.scrollHeight;
    }

    var diagRunning = false;
    function runDiagnostic() {
      if (diagRunning) return;
      diagRunning = true;
      btn.disabled = true;
      logBox.innerHTML = '';
      J.sfx.play('blip');
      diagLog('INITIATING FULL SYSTEM DIAGNOSTIC…');
      diagnostic = { t0: performance.now() };
      var lines = [
        ['reactor: NOMINAL', 'ok'],
        ['neural mesh: NOMINAL', 'ok'],
        ['memory buffer: NOMINAL', 'ok'],
        ['uplink latency: WITHIN TOLERANCE', 'ok'],
        ['agent mesh [6/6]: LINKED', 'ok'],
        ['personality matrix: UNREASONABLY WITTY', 'warn']
      ];
      lines.forEach(function (l, i) {
        setTimeout(function () {
          diagLog(l[0], l[1]);
          J.sfx.play('blip');
          if (i === lines.length - 1) {
            setTimeout(function () {
              diagLog('DIAGNOSTIC COMPLETE — ALL SYSTEMS NOMINAL', 'ok');
              J.sfx.play('alert');
              diagnostic = null;
              diagRunning = false;
              btn.disabled = false;
            }, 400);
          }
        }, (U.reduced ? 60 : 480) * (i + 1));
      });
    }

    btn.addEventListener('click', runDiagnostic);
    J.on('vitals:diagnostic', runDiagnostic);
    J.registerCommand('Run full diagnostic', 'vitals', runDiagnostic);
    J.vitals = { diagnostic: runDiagnostic };
  } catch (e) {
    console.warn('[jarvis] vitals module failed', e);
  }
})();
