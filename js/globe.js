/* globe.js — rotating wireframe globe, orthographic projection, city arcs */
(function () {
  'use strict';
  var J = window.JARVIS;
  var U = J.utils;

  try {
    var canvas = U.$('#globe-canvas');
    var uplinkEl = U.$('#globe-uplink');
    if (!canvas) return;

    var CYAN = '53,224,255';
    var AMBER = '255,179,92';
    var rot = 0;                 /* longitude rotation offset */
    var rotVel = 0.12;           /* idle spin rad/s */
    var tilt = -0.35;            /* axis tilt */
    var dragging = false, lastX = 0;

    var CITIES = [
      { name: 'GREEN BAY',   lat: 44.5,  lon: -88.0 },
      { name: 'LONDON',      lat: 51.5,  lon: -0.1 },
      { name: 'TOKYO',       lat: 35.7,  lon: 139.7 },
      { name: 'SYDNEY',      lat: -33.9, lon: 151.2 },
      { name: 'SAN FRANCISCO', lat: 37.8, lon: -122.4 },
      { name: 'BERLIN',      lat: 52.5,  lon: 13.4 },
      { name: 'SINGAPORE',   lat: 1.35,  lon: 103.8 },
      { name: 'MALIBU',      lat: 34.0,  lon: -118.8 }
    ];
    var ARCS = [
      { a: 0, b: 1, t: 0, speed: 0.22 },   /* GREEN BAY ↔ LONDON */
      { a: 1, b: 2, t: 0.4, speed: 0.18 }, /* LONDON ↔ TOKYO */
      { a: 3, b: 6, t: 0.7, speed: 0.25 }  /* SYDNEY ↔ SINGAPORE */
    ];
    var uplinkIdx = 0;
    setInterval(function () {
      if (document.hidden) return;
      uplinkIdx = (uplinkIdx + 1) % ARCS.length;
      var ar = ARCS[uplinkIdx];
      if (uplinkEl) uplinkEl.textContent = 'UPLINK: ' + CITIES[ar.a].name + ' ↔ ' + CITIES[ar.b].name;
    }, 4000);

    /* lat/lon (deg) → 3D unit vector (y up) */
    function toVec(lat, lon) {
      var la = lat * Math.PI / 180, lo = lon * Math.PI / 180;
      return { x: Math.cos(la) * Math.cos(lo), y: Math.sin(la), z: Math.cos(la) * Math.sin(lo) };
    }
    /* rotate around Y by rot, tilt around X, project orthographic */
    function project(v, cx, cy, R) {
      var x = v.x * Math.cos(rot) + v.z * Math.sin(rot);
      var z = -v.x * Math.sin(rot) + v.z * Math.cos(rot);
      var y = v.y * Math.cos(tilt) - z * Math.sin(tilt);
      var z2 = v.y * Math.sin(tilt) + z * Math.cos(tilt);
      return { x: cx + x * R, y: cy - y * R, z: z2 };
    }

    /* great-circle slerp between unit vectors */
    function slerp(v1, v2, t) {
      var dot = U.clamp(v1.x * v2.x + v1.y * v2.y + v1.z * v2.z, -1, 1);
      var th = Math.acos(dot);
      if (th < 1e-4) return v1;
      var s1 = Math.sin((1 - t) * th) / Math.sin(th);
      var s2 = Math.sin(t * th) / Math.sin(th);
      return { x: v1.x * s1 + v2.x * s2, y: v1.y * s1 + v2.y * s2, z: v1.z * s1 + v2.z * s2 };
    }

    function frame(dt) {
      if (!dragging) rot += dt * rotVel;
      var f = U.fitCanvas(canvas);
      var ctx = f.ctx, w = f.w, h = f.h;
      var cx = w / 2, cy = h / 2;
      var R = Math.min(w, h) / 2 - 14;
      ctx.clearRect(0, 0, w, h);

      /* sphere rim + subtle glow */
      var g = ctx.createRadialGradient(cx, cy, R * 0.4, cx, cy, R * 1.25);
      g.addColorStop(0, 'rgba(' + CYAN + ',.05)');
      g.addColorStop(1, 'rgba(' + CYAN + ',0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, R * 1.25, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(' + CYAN + ',.5)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

      /* graticule dots: latitudes every 20°, longitudes every 20° */
      ctx.fillStyle = 'rgba(' + CYAN + ',.8)';
      for (var lat = -80; lat <= 80; lat += 20) {
        var ringR = Math.cos(lat * Math.PI / 180);
        var steps = Math.max(12, Math.round(ringR * 36));
        for (var i = 0; i < steps; i++) {
          var lon = (i / steps) * 360 - 180;
          var p = project(toVec(lat, lon), cx, cy, R);
          var front = p.z > 0;
          ctx.globalAlpha = front ? 0.55 : 0.12;
          ctx.fillRect(p.x - 0.7, p.y - 0.7, 1.5, 1.5);
        }
      }
      /* longitude line emphasis every 30° */
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(' + CYAN + ',.14)';
      for (var lo = -180; lo < 180; lo += 30) {
        ctx.beginPath();
        var started = false;
        for (var la = -90; la <= 90; la += 4) {
          var q = project(toVec(la, lo), cx, cy, R);
          if (q.z > -0.02) {
            if (!started) { ctx.moveTo(q.x, q.y); started = true; }
            else ctx.lineTo(q.x, q.y);
          } else started = false;
        }
        ctx.stroke();
      }

      /* great-circle arcs with moving pulses */
      ARCS.forEach(function (arc) {
        arc.t += dt * arc.speed;
        if (arc.t > 1) arc.t -= 1;
        var v1 = toVec(CITIES[arc.a].lat, CITIES[arc.a].lon);
        var v2 = toVec(CITIES[arc.b].lat, CITIES[arc.b].lon);
        ctx.strokeStyle = 'rgba(' + AMBER + ',.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        var st = false;
        for (var s = 0; s <= 1.001; s += 0.03) {
          var v = slerp(v1, v2, s);
          /* lift the arc slightly off the sphere */
          var lift = 1 + Math.sin(s * Math.PI) * 0.12;
          var p = project({ x: v.x * lift, y: v.y * lift, z: v.z * lift }, cx, cy, R);
          var pv = project(v, cx, cy, R);
          if (pv.z > -0.05) {
            if (!st) { ctx.moveTo(p.x, p.y); st = true; }
            else ctx.lineTo(p.x, p.y);
          } else st = false;
        }
        ctx.stroke();
        /* pulse */
        var vp = slerp(v1, v2, arc.t);
        var liftP = 1 + Math.sin(arc.t * Math.PI) * 0.12;
        var pp = project({ x: vp.x * liftP, y: vp.y * liftP, z: vp.z * liftP }, cx, cy, R);
        var pvp = project(vp, cx, cy, R);
        if (pvp.z > -0.05) {
          ctx.save();
          ctx.shadowColor = 'rgba(' + AMBER + ',1)';
          ctx.shadowBlur = 10;
          ctx.fillStyle = 'rgba(' + AMBER + ',.98)';
          ctx.beginPath(); ctx.arc(pp.x, pp.y, 2.6, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      });

      /* city markers */
      CITIES.forEach(function (c) {
        var p = project(toVec(c.lat, c.lon), cx, cy, R);
        if (p.z <= 0) return;
        ctx.save();
        ctx.shadowColor = 'rgba(' + CYAN + ',.9)';
        ctx.shadowBlur = 8;
        ctx.fillStyle = 'rgba(' + CYAN + ',.95)';
        ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = 'rgba(' + CYAN + ',.35)';
        ctx.beginPath(); ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(216,243,255,.6)';
        ctx.font = '7px ui-monospace,monospace';
        ctx.textAlign = 'left';
        ctx.fillText(c.name, p.x + 8, p.y + 2);
      });
    }

    U.loop(frame);
    window.addEventListener('resize', function () { if (U.reduced) frame(0.016); });

    /* drag to spin horizontally */
    canvas.addEventListener('pointerdown', function (e) {
      dragging = true; lastX = e.clientX;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      rot += (e.clientX - lastX) * 0.008;
      lastX = e.clientX;
    });
    canvas.addEventListener('pointerup', function () { dragging = false; });
    canvas.addEventListener('pointercancel', function () { dragging = false; });
  } catch (e) {
    console.warn('[jarvis] globe module failed', e);
  }
})();
