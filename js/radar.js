/* radar.js — perimeter scan: rotating sweep, fading trail, drifting blips */
(function () {
  'use strict';
  var J = window.JARVIS;
  var U = J.utils;

  try {
    var canvas = U.$('#radar-canvas');
    var countEl = U.$('#radar-count');
    if (!canvas) return;

    var CYAN = '53,224,255';
    var AMBER = '255,179,92';
    var sweep = 0;
    var blips = [];

    function spawnBlip() {
      blips.push({
        a: U.rand(0, Math.PI * 2),
        r: U.rand(0.15, 0.92),
        life: 1,
        amber: Math.random() < 0.25
      });
      if (blips.length > 9) blips.shift();
    }
    for (var i = 0; i < 4; i++) spawnBlip();
    setInterval(function () {
      if (!document.hidden && !U.reduced) spawnBlip();
    }, 2600);

    function frame(dt) {
      sweep += dt * 1.1;   /* rad/s */
      var f = U.fitCanvas(canvas);
      var ctx = f.ctx, w = f.w, h = f.h;
      var cx = w / 2, cy = h / 2;
      var R = Math.min(w, h) / 2 - 8;
      ctx.clearRect(0, 0, w, h);

      /* concentric rings + cross */
      ctx.strokeStyle = 'rgba(' + CYAN + ',.18)';
      ctx.lineWidth = 1;
      [0.33, 0.66, 1].forEach(function (k) {
        ctx.beginPath();
        ctx.arc(cx, cy, R * k, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.beginPath();
      ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy);
      ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R);
      ctx.stroke();

      /* tick marks on outer ring */
      ctx.strokeStyle = 'rgba(' + CYAN + ',.3)';
      for (var i = 0; i < 36; i++) {
        var a = (i / 36) * Math.PI * 2;
        var l = i % 9 === 0 ? 7 : 3;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (R - l), cy + Math.sin(a) * (R - l));
        ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
        ctx.stroke();
      }

      /* sweep trail (fading sectors) */
      for (var s = 0; s < 24; s++) {
        var aBack = sweep - s * 0.035;
        var alpha = 0.28 * (1 - s / 24);
        ctx.fillStyle = 'rgba(' + CYAN + ',' + alpha.toFixed(3) + ')';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, R, aBack - 0.035, aBack);
        ctx.closePath();
        ctx.fill();
      }
      /* beam edge */
      ctx.strokeStyle = 'rgba(' + CYAN + ',.95)';
      ctx.lineWidth = 1.6;
      ctx.shadowColor = 'rgba(' + CYAN + ',.9)';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(sweep) * R, cy + Math.sin(sweep) * R);
      ctx.stroke();
      ctx.shadowBlur = 0;

      /* blips: fade; brighten when the beam passes over them */
      blips.forEach(function (b) {
        b.life -= dt * 0.12;
        var rel = ((sweep - b.a) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        if (rel < 0.1) b.life = Math.min(1, b.life + 0.5);
        if (b.life <= 0) return;
        var x = cx + Math.cos(b.a) * b.r * R;
        var y = cy + Math.sin(b.a) * b.r * R;
        var col = b.amber ? AMBER : CYAN;
        ctx.fillStyle = 'rgba(' + col + ',' + (b.life * 0.95).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(x, y, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(' + col + ',' + (b.life * 0.4).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(x, y, 2.6 + (1 - b.life) * 10, 0, Math.PI * 2);
        ctx.stroke();
      });
      for (var k = blips.length - 1; k >= 0; k--) if (blips[k].life <= 0) blips.splice(k, 1);
      if (countEl) countEl.textContent = blips.length + ' CONTACTS';
    }

    U.loop(frame);
    window.addEventListener('resize', function () { if (U.reduced) frame(0.016); });
  } catch (e) {
    console.warn('[jarvis] radar module failed', e);
  }
})();
