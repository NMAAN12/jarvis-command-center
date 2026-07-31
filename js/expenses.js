/* expenses.js — animated donut, quick-log with localStorage, JARVIS commentary */
(function () {
  'use strict';
  var J = window.JARVIS;
  var U = J.utils;

  try {
    var canvas = U.$('#donut-canvas');
    var legend = U.$('#expense-legend');
    var totalEl = U.$('#expense-total');
    var totalHead = U.$('#expense-total-head');
    var comment = U.$('#expense-comment');
    var form = U.$('#expense-form');
    var amountIn = U.$('#expense-amount');
    var catSel = U.$('#expense-category');
    if (!canvas) return;

    var COLORS = ['#35e0ff', '#17839e', '#ffb35c', '#ff5c6a', '#d8f3ff'];
    var CATS = [
      { name: 'Housing',              base: 1450 },
      { name: 'Food',                 base: 620 },
      { name: 'Fuel',                 base: 240 },
      { name: 'Tech',                 base: 890 },
      { name: 'Wishing On A Star fund', base: 350 }
    ];
    var logged = U.store.get('expenses', []);   /* [{amount, cat}] */
    var animP = 0;                              /* donut draw-in progress */

    CATS.forEach(function (c) {
      var o = document.createElement('option');
      o.value = c.name;
      o.textContent = c.name;
      catSel.appendChild(o);
    });

    function totals() {
      var t = CATS.map(function (c) { return { name: c.name, amt: c.base }; });
      logged.forEach(function (e) {
        for (var i = 0; i < t.length; i++) {
          if (t[i].name === e.cat) { t[i].amt += e.amount; return; }
        }
        t.push({ name: e.cat, amt: e.amount });
      });
      return t;
    }

    var COMMENTS = {
      'Housing': 'The "Housing" category dominates, sir. Roofs remain pricey.',
      'Food': '"Food" leads the ledger, sir. One does eat remarkably well.',
      'Fuel': '"Fuel" is your largest line, sir. The suits are more efficient, I\'m told.',
      'Tech': 'Sir, the "Tech" category is… ambitious.',
      'Wishing On A Star fund': 'The "Wishing On A Star fund" leads, sir. Sentimental, yet fiscally bold.'
    };

    function refreshMeta() {
      var t = totals();
      var total = t.reduce(function (s, x) { return s + x.amt; }, 0);
      var top = t.slice().sort(function (a, b) { return b.amt - a.amt; })[0];
      legend.innerHTML = t.map(function (x, i) {
        return '<div><span class="sw" style="background:' + COLORS[i % COLORS.length] + '"></span>' +
          U.esc(x.name) + '<span class="amt">' + U.fmtUSD(x.amt) + '</span></div>';
      }).join('');
      totalEl.textContent = 'TOTAL THIS MONTH: ' + U.fmtUSD(total);
      totalHead.textContent = U.fmtUSD(total);
      comment.textContent = COMMENTS[top.name] ||
        'Sir, the "' + top.name + '" category is… ambitious.';
    }

    function draw(dt) {
      animP = U.clamp(animP + dt * 1.4, 0, 1);
      var f = U.fitCanvas(canvas);
      var ctx = f.ctx, w = f.w, h = f.h;
      ctx.clearRect(0, 0, w, h);
      var cx = w / 2, cy = h / 2;
      var R = Math.min(w, h) / 2 - 8;
      var t = totals();
      var total = t.reduce(function (s, x) { return s + x.amt; }, 0) || 1;
      var ease = 1 - Math.pow(1 - animP, 3);
      var a = -Math.PI / 2;
      t.forEach(function (x, i) {
        var sweep = (x.amt / total) * Math.PI * 2 * ease;
        ctx.beginPath();
        ctx.arc(cx, cy, R, a + 0.02, a + sweep - 0.02);
        ctx.strokeStyle = COLORS[i % COLORS.length];
        ctx.lineWidth = 16;
        ctx.stroke();
        a += sweep;
      });
      /* inner glow text */
      ctx.fillStyle = '#d8f3ff';
      ctx.font = 'bold 11px ui-monospace,monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('MONTH', cx, cy - 8);
      ctx.fillStyle = '#35e0ff';
      ctx.font = 'bold 12px ui-monospace,monospace';
      ctx.fillText('$' + Math.round(total * ease).toLocaleString('en-US'), cx, cy + 8);
    }

    U.loop(draw);
    window.addEventListener('resize', function () { if (U.reduced) { animP = 1; draw(0); } });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var amt = parseFloat(amountIn.value);
      if (!isFinite(amt) || amt <= 0) return;
      logged.push({ amount: Math.round(amt * 100) / 100, cat: catSel.value });
      U.store.set('expenses', logged);
      amountIn.value = '';
      animP = 0.55;   /* quick re-sweep */
      refreshMeta();
      J.sfx.play('blip');
      if (J.terminal && Math.random() < 0.5) {
        J.terminal.jarvisSay('Logged ' + U.fmtUSD(amt) + ' under "' + catSel.value + '", sir. Consider it done.', { speak: false });
      }
    });

    J.on('expenses:highlight', function () {
      U.flashPanel('panel-expenses');
      J.sfx.play('blip');
    });

    J.registerCommand('Review expenses', 'expenses', function () {
      U.flashPanel('panel-expenses');
    });

    refreshMeta();

    J.expenses = {
      summary: function () {
        var t = totals();
        var total = t.reduce(function (s, x) { return s + x.amt; }, 0);
        var top = t.slice().sort(function (a, b) { return b.amt - a.amt; })[0];
        return { total: total, top: top.name, topAmt: top.amt };
      }
    };
  } catch (e) {
    console.warn('[jarvis] expenses module failed', e);
  }
})();
