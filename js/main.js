/* main.js — top bar clock, sound toggle, re-boot, global easter eggs */
(function () {
  'use strict';
  var J = window.JARVIS;
  var U = J.utils;

  /* ── real-time clock + date ───────────────────────────────── */
  try {
    var clock = U.$('#clock');
    var dateline = U.$('#dateline');
    var DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    var MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    function tickClock() {
      var d = new Date();
      clock.textContent = U.pad(d.getHours()) + ':' + U.pad(d.getMinutes()) + ':' + U.pad(d.getSeconds());
      dateline.textContent = DAYS[d.getDay()] + ' ' + U.pad(d.getDate()) + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
    }
    tickClock();
    setInterval(tickClock, 1000);
  } catch (e) { console.warn('[jarvis] clock failed', e); }

  /* ── sound toggle (persisted) ─────────────────────────────── */
  try {
    var soundBtn = U.$('#sound-toggle');
    function paintSound() {
      soundBtn.innerHTML = J.sfx.isEnabled() ? '&#x1F50A;' : '&#x1F507;';
      soundBtn.title = J.sfx.isEnabled() ? 'Mute sound' : 'Unmute sound';
    }
    paintSound();
    soundBtn.addEventListener('click', function () {
      J.sfx.setEnabled(!J.sfx.isEnabled());
      paintSound();
      if (J.sfx.isEnabled()) J.sfx.play('blip');
    });
  } catch (e) { console.warn('[jarvis] sound toggle failed', e); }

  /* ── re-boot button ───────────────────────────────────────── */
  try {
    U.$('#reboot-btn').addEventListener('click', function () {
      J.sfx.play('blip');
      if (J.boot) J.boot.replay();
    });
    J.registerCommand('Replay boot sequence', 'system', function () { if (J.boot) J.boot.replay(); });
    J.registerCommand('Toggle sound', 'system', function () {
      J.sfx.setEnabled(!J.sfx.isEnabled());
      var b = document.getElementById('sound-toggle');
      if (b) b.innerHTML = J.sfx.isEnabled() ? '&#x1F50A;' : '&#x1F507;';
    });
    J.registerCommand('Open command palette', 'system', function () { if (J.palette) J.palette.open(); });
  } catch (e) { console.warn('[jarvis] reboot wiring failed', e); }

  /* ── easter egg: Konami code → reactor OVERDRIVE 8s ──────── */
  try {
    var KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
    var kIdx = 0;
    var lastOverdrive = 0;
    document.addEventListener('keydown', function (e) {
      var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === KONAMI[kIdx]) {
        kIdx++;
        if (kIdx === KONAMI.length) {
          kIdx = 0;
          var now = Date.now();
          if (now - lastOverdrive > 9000) {
            lastOverdrive = now;
            J.emit('core:overdrive');
            setTimeout(function () {
              if (J.terminal) J.terminal.jarvisSay('That was entirely unnecessary, sir.');
            }, 8200);
          }
        }
      } else {
        kIdx = (k === KONAMI[0]) ? 1 : 0;
      }
    });
  } catch (e) { console.warn('[jarvis] konami failed', e); }

  /* ── easter egg: triple-click wordmark → hologram glitch ─── */
  try {
    var wordmark = U.$('#wordmark');
    var hud = U.$('.hud');
    var clicks = 0, clickTimer = null;
    wordmark.addEventListener('click', function () {
      clicks++;
      clearTimeout(clickTimer);
      clickTimer = setTimeout(function () { clicks = 0; }, 600);
      if (clicks >= 3) {
        clicks = 0;
        hud.classList.remove('glitch');
        void hud.offsetWidth;
        hud.classList.add('glitch');
        J.sfx.play('alert');
        setTimeout(function () { hud.classList.remove('glitch'); }, 350);
      }
    });
  } catch (e) { console.warn('[jarvis] glitch egg failed', e); }

  /* ── hover blips on interactive elements ──────────────────── */
  try {
    document.addEventListener('mouseover', function (e) {
      var t = e.target.closest ? e.target.closest('.btn, .chip') : null;
      if (t && !t._blipped) {
        t._blipped = true;
        setTimeout(function () { t._blipped = false; }, 180);
        if (J.sfx.isEnabled() && U.store.get('booted', false)) J.sfx.play('blip');
      }
    });
  } catch (e) { /* non-fatal */ }
})();
