/* boot.js — full-screen BIOS-style boot overlay */
(function () {
  'use strict';
  var J = window.JARVIS;
  var U = J.utils;

  try {
    var overlay = U.$('#boot-overlay');
    var log = U.$('#boot-log');
    var bar = U.$('#boot-bar');
    var flash = U.$('#boot-flash');
    var btnStart = U.$('#boot-start');
    var btnResume = U.$('#boot-resume');
    var btnSkip = U.$('#boot-skip');
    var skipping = false;
    var booted = false;

    var LINES = [
      'STARK-CLASS OS v2.0.7 — COLD BOOT',
      'MEMORY BUFFER ............ 128TB OK',
      'ARC REACTOR .............. ONLINE',
      'NEURAL MESH .............. CALIBRATED',
      'AGENT MESH [6/6] ......... LINKED',
      'PERSONALITY MATRIX ....... LOADED',
      'WIT MODULE (BRITISH) ..... MAXIMUM',
      'UPLINK: VOICE + TELEGRAM . SECURE'
    ];

    function wait(ms) {
      return new Promise(function (res) {
        if (skipping || U.reduced) return res();
        setTimeout(res, ms);
      });
    }

    function typeLine(text) {
      return new Promise(function (res) {
        if (skipping || U.reduced) {
          log.innerHTML += U.esc(text) + ' <span class="ok">[OK]</span>\n';
          log.scrollTop = log.scrollHeight;
          return res();
        }
        var i = 0;
        var span = document.createElement('span');
        log.appendChild(span);
        var iv = setInterval(function () {
          if (skipping) {
            clearInterval(iv);
            span.textContent = text;
            log.innerHTML += ' <span class="ok">[OK]</span>\n';
            log.scrollTop = log.scrollHeight;
            return res();
          }
          span.textContent = text.slice(0, ++i);
          log.scrollTop = log.scrollHeight;
          if (i >= text.length) {
            clearInterval(iv);
            log.innerHTML += ' <span class="ok">[OK]</span>\n';
            log.scrollTop = log.scrollHeight;
            res();
          }
        }, 9);
      });
    }

    function finish() {
      if (booted) return;
      booted = true;
      U.store.set('booted', true);
      flash.classList.remove('on');
      overlay.classList.add('fading');
      J.sfx.startHum();
      setTimeout(function () { overlay.classList.add('hidden'); }, 950);
      J.emit('boot:done');
    }

    async function runBoot() {
      btnStart.classList.add('hidden');
      btnResume.classList.add('hidden');
      btnSkip.classList.remove('hidden');
      log.textContent = '';
      bar.style.width = '0%';
      J.sfx.play('boot');

      for (var i = 0; i < LINES.length; i++) {
        await typeLine(LINES[i]);
        bar.style.width = Math.round(((i + 1) / (LINES.length + 1)) * 100) + '%';
        await wait(U.randi(90, 260));
      }
      bar.style.width = '100%';
      await wait(350);
      flash.classList.add('on');
      J.sfx.play('voice');
      await wait(U.reduced ? 0 : 1700);
      finish();
    }

    function quickResume() {
      J.sfx.play('blip');
      log.textContent = 'SESSION STATE RESTORED — WELCOME BACK, SIR.\n';
      bar.style.width = '100%';
      flash.classList.add('on');
      setTimeout(finish, U.reduced ? 100 : 700);
    }

    btnStart.addEventListener('click', function () { runBoot(); });
    btnResume.addEventListener('click', quickResume);
    btnSkip.addEventListener('click', function () {
      skipping = true;
      flash.classList.add('on');
      J.sfx.play('voice');
      setTimeout(finish, U.reduced ? 0 : 500);
    });

    /* returning user? offer quick resume */
    if (U.store.get('booted', false)) {
      btnResume.classList.remove('hidden');
      btnStart.textContent = 'FULL SYSTEM BOOT';
    }

    J.boot = {
      replay: function () {
        skipping = false;
        booted = false;
        overlay.classList.remove('hidden', 'fading');
        flash.classList.remove('on');
        log.textContent = '';
        bar.style.width = '0%';
        btnStart.classList.remove('hidden');
        btnStart.textContent = 'TAP TO INITIALIZE';
        btnSkip.classList.add('hidden');
        btnResume.classList.add('hidden');
        J.sfx.stopHum();
      }
    };
  } catch (e) {
    console.warn('[jarvis] boot module failed', e);
    var o = document.getElementById('boot-overlay');
    if (o) o.classList.add('hidden');
  }
})();
