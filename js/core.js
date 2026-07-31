/* core.js — Arc Reactor hero canvas: counter-rotating rings, particles, 3+ states */
(function () {
  'use strict';
  var J = window.JARVIS;
  var U = J.utils;

  try {
    var canvas = U.$('#core-canvas');
    var label = U.$('#core-state-label');
    var temp = U.$('#core-temp');
    if (!canvas) return;

    var CYAN = '53,224,255';
    var AMBER = '255,179,92';
    var RED = '255,92,106';
    var WHITE = '240,252,255';

    var state = 'idle';           /* idle | listening | processing | overdrive */
    var stateUntil = 0;           /* auto-revert timestamp */
    var flare = 0;                /* white flare intensity 0..1 */
    var rot = [0, 0, 0, 0];       /* ring rotations */
    var particles = [];
    var t = 0;

    var CLICK_LINES = [
      'At your service, sir.',
      'Reactor holding at peak efficiency. Unlike my patience for vague requests.',
      'Yes, sir? I was in the middle of reorganising your entire digital life.',
      'Core temperature nominal. Sarcasm levels elevated, as requested.',
      'I do hope this is important. The Calculator agent and I were having a moment.',
      'Listening, sir. Do try to make it fascinating.'
    ];

    for (var i = 0; i < 26; i++) {
      particles.push({
        a: U.rand(0, Math.PI * 2),
        r: U.rand(0.2, 0.48),
        s: U.rand(0.05, 0.22),
        sz: U.rand(0.8, 2.2),
        tw: U.rand(0, Math.PI * 2)
      });
    }

    function palette() {
      if (state === 'processing') return { main: AMBER, glow: AMBER };
      if (state === 'overdrive') return { main: RED, glow: AMBER };
      return { main: CYAN, glow: CYAN };
    }

    function speed() {
      if (state === 'listening') return 2.4;
      if (state === 'processing') return 3.2;
      if (state === 'overdrive') return 4.5;
      return 1;
    }

    function setState(s, durMs) {
      state = s;
      stateUntil = durMs ? performance.now() + durMs : 0;
      var labels = {
        idle: 'AWAITING INSTRUCTION',
        listening: 'LISTENING…',
        processing: 'PROCESSING REQUEST',
        overdrive: 'OVERDRIVE — UNNECESSARY'
      };
      if (label) label.textContent = labels[s] || s.toUpperCase();
      if (temp) {
        temp.textContent = s === 'overdrive' ? 'CRITICAL / 91MK' :
          s === 'processing' ? 'AMBER / 58MK' :
          s === 'listening' ? 'CYAN / 41MK' : 'CYAN / 34MK';
        temp.style.color = s === 'overdrive' ? '#ff5c6a' : s === 'processing' ? '#ffb35c' : '';
      }
    }

    function drawRing(ctx, cx, cy, r, rotA, col, segs, gap, lw, alpha) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotA);
      ctx.strokeStyle = 'rgba(' + col + ',' + alpha + ')';
      ctx.lineWidth = lw;
      var segA = (Math.PI * 2) / segs;
      for (var i = 0; i < segs; i++) {
        ctx.beginPath();
        ctx.arc(0, 0, r, i * segA + gap / 2, (i + 1) * segA - gap / 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawTicks(ctx, cx, cy, r, rotA, col, n, len, alpha) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotA);
      ctx.strokeStyle = 'rgba(' + col + ',' + alpha + ')';
      ctx.lineWidth = 1;
      for (var i = 0; i < n; i++) {
        var a = (i / n) * Math.PI * 2;
        var l = i % 5 === 0 ? len * 1.8 : len;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.lineTo(Math.cos(a) * (r + l), Math.sin(a) * (r + l));
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawChevrons(ctx, cx, cy, r, rotA, col, alpha) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotA);
      ctx.strokeStyle = 'rgba(' + col + ',' + alpha + ')';
      ctx.lineWidth = 2;
      for (var i = 0; i < 3; i++) {
        ctx.save();
        ctx.rotate((i / 3) * Math.PI * 2);
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.5);
        ctx.lineTo(r * 0.28, r * 0.16);
        ctx.lineTo(r * 0.1, r * 0.16);
        ctx.lineTo(0, -r * 0.22);
        ctx.lineTo(-r * 0.1, r * 0.16);
        ctx.lineTo(-r * 0.28, r * 0.16);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    function drawWaveform(ctx, cx, cy, r, col, tt) {
      ctx.save();
      ctx.strokeStyle = 'rgba(' + col + ',.8)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      var N = 90;
      for (var i = 0; i <= N; i++) {
        var a = (i / N) * Math.PI * 2;
        var w = Math.sin(a * 9 + tt * 11) * Math.sin(a * 4 - tt * 7) * r * 0.09;
        var rr = r + w;
        var x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    function frame(dt) {
      t += dt;
      var f = U.fitCanvas(canvas);
      var ctx = f.ctx, w = f.w, h = f.h;
      var cx = w / 2, cy = h / 2;
      var R = Math.min(w, h) / 2;

      if (stateUntil && performance.now() > stateUntil && state !== 'idle') setState('idle');
      if (flare > 0) flare = Math.max(0, flare - dt * 0.8);

      var sp = speed();
      rot[0] += dt * 0.25 * sp;
      rot[1] -= dt * 0.4 * sp;
      rot[2] += dt * 0.6 * sp;
      rot[3] -= dt * 0.15 * sp;

      var pal = palette();
      var pulse = 1 + Math.sin(t * (state === 'processing' || state === 'overdrive' ? 9 : 2.2)) *
        (state === 'idle' ? 0.03 : 0.07);

      /* soft radial glow */
      var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      g.addColorStop(0, 'rgba(' + pal.glow + ',.34)');
      g.addColorStop(0.45, 'rgba(' + pal.glow + ',.10)');
      g.addColorStop(1, 'rgba(' + pal.glow + ',0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      /* particles drifting outward-ish */
      ctx.fillStyle = 'rgba(' + pal.main + ',.8)';
      particles.forEach(function (p) {
        p.a += dt * p.s * sp;
        p.r += dt * 0.012 * sp;
        if (p.r > 0.5) p.r = 0.16;
        var tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 3 + p.tw));
        ctx.globalAlpha = tw * 0.8;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(p.a) * p.r * R * 2, cy + Math.sin(p.a) * p.r * R * 2, p.sz, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      /* rings */
      drawTicks(ctx, cx, cy, R * 0.94, rot[3], pal.main, 72, R * 0.035, 0.65);
      drawRing(ctx, cx, cy, R * 0.86, rot[0], pal.main, 24, 0.10, 2, 0.5);
      drawRing(ctx, cx, cy, R * 0.72, rot[1], pal.main, 10, 0.5, 5, 0.75);
      drawRing(ctx, cx, cy, R * 0.60, rot[2], pal.main, 36, 0.06, 1, 0.4);

      /* listening waveform ring */
      if (state === 'listening') drawWaveform(ctx, cx, cy, R * 0.78, CYAN, t);

      /* chevrons */
      drawChevrons(ctx, cx, cy, R * 0.5, -rot[1] * 0.6, pal.main, 0.8);

      /* glowing heart */
      var hr = R * 0.20 * pulse;
      var hg = ctx.createRadialGradient(cx, cy, 0, cx, cy, hr * 2.4);
      hg.addColorStop(0, 'rgba(255,255,255,.95)');
      hg.addColorStop(0.35, 'rgba(' + pal.main + ',.85)');
      hg.addColorStop(1, 'rgba(' + pal.main + ',0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(cx, cy, hr * 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + pal.main + ',.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, hr, 0, Math.PI * 2);
      ctx.stroke();

      /* white flare easter egg */
      if (flare > 0) {
        var fg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
        fg.addColorStop(0, 'rgba(' + WHITE + ',' + (0.85 * flare) + ')');
        fg.addColorStop(1, 'rgba(' + WHITE + ',0)');
        ctx.fillStyle = fg;
        ctx.fillRect(0, 0, w, h);
      }

      /* overdrive alarm vignette */
      if (state === 'overdrive') {
        var a = 0.12 + 0.1 * Math.abs(Math.sin(t * 6));
        ctx.strokeStyle = 'rgba(' + RED + ',' + a + ')';
        ctx.lineWidth = 10;
        ctx.strokeRect(0, 0, w, h);
      }
    }

    U.loop(frame);
    window.addEventListener('resize', function () { if (U.reduced) frame(0.016); });

    canvas.addEventListener('click', function () {
      if (state === 'overdrive') return;
      setState('listening', 2600);
      J.sfx.play('blip');
      J.sfx.speak(U.pick(CLICK_LINES));
    });

    J.on('core:state', function (d) { if (d && d.state) setState(d.state, d.durMs || 0); });
    J.on('core:flare', function () {
      flare = 1;
      J.sfx.play('alert');
    });
    J.on('core:overdrive', function () {
      setState('overdrive', 8000);
      J.sfx.play('alert');
    });

    J.core = { setState: setState, getState: function () { return state; } };
  } catch (e) {
    console.warn('[jarvis] core module failed', e);
  }
})();
