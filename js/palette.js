/* palette.js — ⌘K fuzzy command palette */
(function () {
  'use strict';
  var J = window.JARVIS;
  var U = J.utils;

  try {
    var overlay = U.$('#palette-overlay');
    var input = U.$('#palette-input');
    var listEl = U.$('#palette-list');
    var openBtn = U.$('#palette-open');
    if (!overlay || !input) return;

    var open = false;
    var sel = 0;
    var matches = [];

    /* subsequence fuzzy match, lower score = better */
    function fuzzy(q, s) {
      q = q.toLowerCase(); s = s.toLowerCase();
      var qi = 0, score = 0, streak = 0;
      for (var si = 0; si < s.length && qi < q.length; si++) {
        if (s[si] === q[qi]) {
          qi++;
          streak++;
          score -= streak * 2;
        } else {
          streak = 0;
          score += 1;
        }
      }
      return qi === q.length ? score : Infinity;
    }

    function render() {
      var q = input.value.trim();
      matches = J.commands
        .map(function (c) { return { c: c, score: q ? fuzzy(q, c.label + ' ' + c.hint) : 0 }; })
        .filter(function (m) { return m.score !== Infinity; })
        .sort(function (a, b) { return a.score - b.score; })
        .slice(0, 9);
      sel = U.clamp(sel, 0, Math.max(0, matches.length - 1));
      listEl.innerHTML = '';
      matches.forEach(function (m, i) {
        var li = document.createElement('li');
        li.innerHTML = '<span>' + U.esc(m.c.label) + '</span><span class="hint">' + U.esc(m.c.hint) + '</span>';
        if (i === sel) li.classList.add('sel');
        li.addEventListener('click', function () { runMatch(i); });
        listEl.appendChild(li);
      });
      if (!matches.length) {
        var li = document.createElement('li');
        li.innerHTML = '<span class="hint">NO MATCHING DIRECTIVES, SIR</span>';
        listEl.appendChild(li);
      }
    }

    function runMatch(i) {
      var m = matches[i];
      if (!m) return;
      close();
      J.sfx.play('blip');
      try { m.c.run(); } catch (e) { console.warn('[jarvis] command failed', e); }
    }

    function openPalette() {
      if (open) return;
      open = true;
      sel = 0;
      input.value = '';
      overlay.classList.remove('hidden');
      render();
      setTimeout(function () { input.focus(); }, 30);
    }
    function close() {
      open = false;
      overlay.classList.add('hidden');
    }

    input.addEventListener('input', function () { sel = 0; render(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, matches.length - 1); render(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); render(); }
      else if (e.key === 'Enter') { e.preventDefault(); runMatch(sel); }
      else if (e.key === 'Escape') { close(); }
    });

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) close();
    });
    openBtn.addEventListener('click', function () {
      J.sfx.play('blip');
      openPalette();
    });

    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        if (open) close(); else openPalette();
      } else if (e.key === 'Escape' && open) {
        close();
      }
    });

    J.palette = { open: openPalette, close: close };
  } catch (e) {
    console.warn('[jarvis] palette module failed', e);
  }
})();
