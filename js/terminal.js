/* agents.js — canvas agent mesh: hex core + 6 agent nodes, packets, demos */
(function () {
  'use strict';
  var J = window.JARVIS;
  var U = J.utils;

  try {
    var canvas = U.$('#agents-canvas');
    var readout = U.$('#agent-readout');
    var logBox = U.$('#agents-log');
    var demoBtn = U.$('#agent-demo-btn');
    var hpBtn = U.$('#houseparty-btn');
    var statusEl = U.$('#agents-status');
    if (!canvas) return;

    var CYAN = '53,224,255';
    var AMBER = '255,179,92';

    var AGENTS = [
      { id: 'EMAIL',      cap: 'Drafts, triages and sends your inbox',        last: 'Reply to board drafted',      up: '99.98' },
      { id: 'CALENDAR',   cap: 'Owns your schedule, defends your time',       last: 'Investor call re-slotted',    up: '99.95' },
      { id: 'CONTACTS',   cap: 'Remembers everyone so you don\'t have to',    last: '412 contacts de-duplicated',  up: '99.99' },
      { id: 'RESEARCH',   cap: 'Deep dives, summaries, citations',            last: 'Market scan: 34 sources',     up: '99.91' },
      { id: 'EXPENSE',    cap: 'Logs spend, judges it politely',              last: 'Fuel receipt reconciled',     up: '99.97' },
      { id: 'CALCULATOR', cap: 'Crunches numbers without complaint',          last: 'Invoice totals converted',    up: '100.0' }
    ];
    var LOG_LINES = {
      EMAIL:      'EMAIL AGENT: priority thread summarized in 0.8s',
      CALENDAR:   'CALENDAR AGENT: conflict resolved in 0.6s',
      CONTACTS:   'CONTACTS AGENT: v-card enriched in 0.4s',
      RESEARCH:   'RESEARCH AGENT: competitor summary compiled in 1.2s',
      EXPENSE:    'EXPENSE AGENT: receipts reconciled in 0.9s',
      CALCULATOR: 'CALCULATOR AGENT: 10^6 ops verified in 0.3s'
    };

    var nodes = AGENTS.map(function (a, i) {
      var ang = (i / AGENTS.length) * Math.PI * 2 - Math.PI / 2;
      return {
        agent: a, baseAng: ang, ang: ang,
        active: 0,          /* glow intensity 0..1 */
        selected: false,
        drift: U.rand(0, Math.PI * 2)
      };
    });
    var packets = [];       /* {n: nodeIdx, t: 0..1, out: bool, speed, col} */
    var selected = -1;
    var houseParty = 0;     /* seconds remaining */
    var demoRunning = false;
    var t = 0;
    var dashOff = 0;

    function logLine(html, cls) {
      var d = document.createElement('div');
      if (cls) d.className = cls;
      d.innerHTML = html;
      logBox.appendChild(d);
      while (logBox.children.length > 24) logBox.removeChild(logBox.firstChild);
      logBox.scrollTop = logBox.scrollHeight;
    }

    function spawnPacket(nodeIdx, col, speed, out) {
      packets.push({
        n: nodeIdx,
        t: out === false ? 1 : 0,
        out: out !== false,
        speed: speed || U.rand(0.5, 0.9),
        col: col || CYAN
      });
    }

    /* ambient packet traffic */
    setInterval(function () {
      if (document.hidden || U.reduced) return;
      if (packets.length < 10) spawnPacket(U.randi(0, nodes.length - 1));
    }, 1400);

    function nodePos(w, h, n, i) {
      var cx = w / 2, cy = h / 2;
      var r = Math.min(w, h) * 0.36;
      var a = n.ang + Math.sin(t * 0.4 + n.drift) * 0.03;
      return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, r: r };
    }

    function drawHex(ctx, x, y, r, col, lw, alpha, fill) {
      ctx.beginPath();
      for (var i = 0; i < 6; i++) {
        var a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        var px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      ctx.strokeStyle = 'rgba(' + col + ',' + alpha + ')';
      ctx.lineWidth = lw;
      ctx.stroke();
    }

    function drawGlyph(ctx, id, x, y, s, col) {
      ctx.save();
      ctx.strokeStyle = 'rgba(' + col + ',.95)';
      ctx.fillStyle = 'rgba(' + col + ',.95)';
      ctx.lineWidth = 1.4;
      var h = s / 2;
      switch (id) {
        case 'EMAIL':
          ctx.strokeRect(x - h, y - h * 0.7, s, s * 0.7 * 2);
          ctx.beginPath();
          ctx.moveTo(x - h, y - h * 0.7);
          ctx.lineTo(x, y + h * 0.2);
          ctx.lineTo(x + h, y - h * 0.7);
          ctx.stroke();
          break;
        case 'CALENDAR':
          ctx.strokeRect(x - h, y - h * 0.8, s, s * 0.9 * 2 - s * 0.8);
          ctx.beginPath();
          ctx.moveTo(x - h, y - h * 0.35);
          ctx.lineTo(x + h, y - h * 0.35);
          ctx.stroke();
          for (var r = 0; r < 2; r++) for (var c = 0; c < 3; c++) {
            ctx.fillRect(x - h * 0.55 + c * h * 0.55, y - h * 0.05 + r * h * 0.45, 2, 2);
          }
          break;
        case 'CONTACTS':
          ctx.beginPath(); ctx.arc(x, y - h * 0.35, h * 0.4, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.arc(x, y + h * 0.85, h * 0.85, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
          break;
        case 'RESEARCH':
          ctx.beginPath(); ctx.arc(x - h * 0.2, y - h * 0.2, h * 0.55, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(x + h * 0.2, y + h * 0.2);
          ctx.lineTo(x + h * 0.75, y + h * 0.75);
          ctx.lineWidth = 2.2; ctx.stroke();
          break;
        case 'EXPENSE':
          ctx.beginPath(); ctx.arc(x, y, h * 0.75, 0, Math.PI * 2); ctx.stroke();
          ctx.font = 'bold ' + Math.round(s * 0.9) + 'px ui-monospace,monospace';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('$', x, y + 1);
          break;
        case 'CALCULATOR':
          ctx.strokeRect(x - h * 0.7, y - h, s * 0.7 * 2, s * 2);
          ctx.beginPath();
          ctx.moveTo(x - h * 0.7, y - h * 0.45);
          ctx.lineTo(x + h * 0.7, y - h * 0.45);
          ctx.stroke();
          for (var rr = 0; rr < 2; rr++) for (var cc = 0; cc < 3; cc++) {
            ctx.fillRect(x - h * 0.45 + cc * h * 0.45, y - h * 0.1 + rr * h * 0.5, 2.5, 2.5);
          }
          break;
      }
      ctx.restore();
    }

    function frame(dt) {
      t += dt;
      dashOff -= dt * 18;
      var f = U.fitCanvas(canvas);
      var ctx = f.ctx, w = f.w, h = f.h;
      var cx = w / 2, cy = h / 2;
      var coreR = Math.min(w, h) * 0.11;
      ctx.clearRect(0, 0, w, h);

      if (houseParty > 0) {
        houseParty -= dt;
        if (houseParty <= 0) {
          houseParty = 0;
          statusEl.textContent = 'MESH 6/6 LINKED';
          hpBtn.disabled = false;
          logLine('HOUSE PARTY COMPLETE — MESH COOLDOWN', 'ok');
          if (J.terminal) J.terminal.jarvisSay('House Party Protocol complete, sir. The agents are winded but thrilled.');
        }
      }
      var hp = houseParty > 0;
      var linkCol = hp ? AMBER : CYAN;

      /* links */
      nodes.forEach(function (n, i) {
        var p = nodePos(w, h, n, i);
        ctx.save();
        ctx.strokeStyle = 'rgba(' + linkCol + ',' + (0.35 + n.active * 0.55) + ')';
        ctx.lineWidth = 1 + n.active * 1.6;
        ctx.setLineDash([6, 6]);
        ctx.lineDashOffset = dashOff * (i % 2 ? 1 : -1);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.restore();
        n.active = Math.max(0, n.active - dt * 0.7);
      });

      /* packets */
      for (var i = packets.length - 1; i >= 0; i--) {
        var pk = packets[i];
        pk.t += dt * pk.speed * (pk.out ? 1 : -1);
        if (pk.t > 1 || pk.t < 0) {
          if (pk.t > 1) nodes[pk.n].active = Math.min(1, nodes[pk.n].active + 0.8);
          packets.splice(i, 1);
          continue;
        }
        var np = nodePos(w, h, nodes[pk.n], pk.n);
        var x = cx + (np.x - cx) * pk.t;
        var y = cy + (np.y - cy) * pk.t;
        ctx.save();
        ctx.shadowColor = 'rgba(' + pk.col + ',.9)';
        ctx.shadowBlur = 8;
        ctx.fillStyle = 'rgba(' + pk.col + ',.95)';
        ctx.beginPath();
        ctx.arc(x, y, hp ? 3.2 : 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      /* core hexagon */
      var pulse = 1 + Math.sin(t * (hp ? 8 : 2.4)) * 0.06;
      var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR * 2.6);
      g.addColorStop(0, 'rgba(' + linkCol + ',.5)');
      g.addColorStop(1, 'rgba(' + linkCol + ',0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, coreR * 2.6, 0, Math.PI * 2); ctx.fill();
      drawHex(ctx, cx, cy, coreR * 1.25 * pulse, linkCol, 2, 0.95, 'rgba(7,20,32,.85)');
      drawHex(ctx, cx, cy, coreR * 1.55, linkCol, 1, 0.35);
      ctx.fillStyle = 'rgba(' + linkCol + ',.95)';
      ctx.font = 'bold 9px ui-monospace,monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('JARVIS', cx, cy);

      /* nodes */
      nodes.forEach(function (n, i) {
        var p = nodePos(w, h, n, i);
        var glow = Math.max(n.active, hp ? 0.7 : 0, n.selected ? 0.85 : 0);
        var col = glow > 0.05 ? AMBER : CYAN;
        var nr = Math.min(w, h) * 0.062 + glow * 3;
        if (glow > 0.05) {
          var ng = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, nr * 2.4);
          ng.addColorStop(0, 'rgba(' + AMBER + ',' + 0.4 * glow + ')');
          ng.addColorStop(1, 'rgba(' + AMBER + ',0)');
          ctx.fillStyle = ng;
          ctx.beginPath(); ctx.arc(p.x, p.y, nr * 2.4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, nr, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(7,20,32,.9)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(' + col + ',' + (0.7 + glow * 0.3) + ')';
        ctx.lineWidth = 1.4 + glow;
        ctx.stroke();
        drawGlyph(ctx, n.agent.id, p.x, p.y, nr * 0.9, col);
        /* label */
        ctx.fillStyle = 'rgba(' + (glow > 0.05 ? AMBER : '109,147,168') + ',.95)';
        ctx.font = '8px ui-monospace,monospace';
        ctx.textAlign = 'center';
        ctx.fillText(n.agent.id, p.x, p.y + nr + 12);
      });
    }

    U.loop(frame);
    window.addEventListener('resize', function () { if (U.reduced) frame(0.016); });

    /* click → select node + readout */
    canvas.addEventListener('click', function (e) {
      var rect = canvas.getBoundingClientRect();
      var mx = e.clientX - rect.left, my = e.clientY - rect.top;
      var f = { w: rect.width, h: rect.height };
      var hit = -1;
      nodes.forEach(function (n, i) {
        var p = nodePos(f.w, f.h, n, i);
        var d = Math.hypot(mx - p.x, my - p.y);
        if (d < Math.min(f.w, f.h) * 0.075 + 6) hit = i;
      });
      nodes.forEach(function (n, i) { n.selected = i === hit; });
      selected = hit;
      if (hit >= 0) {
        var a = nodes[hit].agent;
        nodes[hit].active = 1;
        J.sfx.play('blip');
        readout.innerHTML =
          '<div class="ro-name mono">' + U.esc(a.id) + ' AGENT</div>' +
          '<div class="ro-cap dim">' + U.esc(a.cap) + '</div>' +
          '<div class="ro-meta mono dim">LAST TASK: <span class="amber">' + U.esc(a.last) + '</span><br>UPTIME: ' + a.up + '% · LINK: SECURE</div>';
      }
    });

    /* delegation demo: core → 3 random agents in sequence */
    function runDemo() {
      if (demoRunning || houseParty > 0) return;
      demoRunning = true;
      demoBtn.disabled = true;
      logLine('DELEGATION DEMO — DISPATCHING', 'ok');
      var picks = nodes.slice();
      for (var i = picks.length - 1; i > 0; i--) {
        var j = U.randi(0, i);
        var tmp = picks[i]; picks[i] = picks[j]; picks[j] = tmp;
      }
      picks = picks.slice(0, 3);
      var step = 0;
      function next() {
        if (step >= picks.length) {
          demoRunning = false;
          demoBtn.disabled = false;
          logLine('DEMO COMPLETE — 3 TASKS DELEGATED', 'ok');
          return;
        }
        var n = picks[step];
        var idx = nodes.indexOf(n);
        spawnPacket(idx, CYAN, 1.4);
        J.sfx.play('blip');
        setTimeout(function () {
          n.active = 1;
          logLine(U.esc(LOG_LINES[n.agent.id]), 'active');
          step++;
          setTimeout(next, U.reduced ? 100 : 750);
        }, U.reduced ? 50 : 650);
      }
      next();
    }

    /* house party protocol: everyone, everywhere, amber */
    function runHouseParty() {
      if (houseParty > 0) return;
      houseParty = 6;
      hpBtn.disabled = true;
      statusEl.textContent = 'HOUSE PARTY — ALL AGENTS ACTIVE';
      J.sfx.play('alert');
      if (J.core) J.core.setState('listening', 6000);
      logLine('HOUSE PARTY PROTOCOL ENGAGED', 'active');
      var burst = setInterval(function () {
        if (houseParty <= 0) { clearInterval(burst); return; }
        for (var k = 0; k < 3; k++) {
          spawnPacket(U.randi(0, nodes.length - 1), AMBER, U.rand(1.2, 2.2), Math.random() > 0.35);
        }
        nodes.forEach(function (n) { n.active = Math.max(n.active, U.rand(0.4, 1)); });
      }, U.reduced ? 600 : 260);
    }

    demoBtn.addEventListener('click', function () { runDemo(); });
    hpBtn.addEventListener('click', function () { runHouseParty(); });

    J.on('agents:demo', function () { runDemo(); });
    J.on('houseparty', function () { runHouseParty(); });

    J.registerCommand('Run delegation demo', 'agents', runDemo);
    J.registerCommand('House Party Protocol', 'agents', runHouseParty);

    J.agents = { demo: runDemo, houseParty: runHouseParty };
  } catch (e) {
    console.warn('[jarvis] agents module failed', e);
  }
})();
