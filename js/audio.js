/* audio.js — mp3 sfx with Web Audio synth fallback + speechSynthesis voice */
(function () {
  'use strict';
  var J = window.JARVIS;
  var U = J.utils;

  var BASE = 'assets/audio/';
  var FILES = {
    boot: 'sfx-boot.mp3',
    voice: 'jarvis-boot.mp3',
    blip: 'sfx-blip.mp3',
    alert: 'sfx-alert.mp3',
    hum: 'sfx-hum.mp3'
  };
  var VOLUME = { boot: 0.7, voice: 0.9, blip: 0.32, alert: 0.5, hum: 0.15 };

  var enabled = U.store.get('sound', true);
  var els = {};       /* one reusable <audio> per name */
  var humEl = null;
  var audioCtx = null;

  function getEl(name) {
    if (els[name]) return els[name];
    var a = new Audio();
    a.preload = 'auto';
    a.src = BASE + FILES[name];
    a.volume = VOLUME[name] != null ? VOLUME[name] : 0.5;
    els[name] = a;
    return a;
  }

  /* Preload on first user gesture so playback is autoplay-safe. */
  function warmUp() {
    Object.keys(FILES).forEach(function (n) { getEl(n); });
  }
  window.addEventListener('pointerdown', warmUp, { once: true });

  /* Web Audio synth fallback: short blip / sweep when a file is missing or blocked. */
  function synthBeep(kind) {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var t0 = audioCtx.currentTime;
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      var freq = { blip: 880, alert: 520, boot: 220, voice: 660, hum: 110 }[kind] || 700;
      osc.type = kind === 'alert' ? 'square' : 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (kind === 'boot') osc.frequency.exponentialRampToValueAtTime(freq * 4, t0 + 0.5);
      if (kind === 'blip') osc.frequency.exponentialRampToValueAtTime(freq * 1.5, t0 + 0.08);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(kind === 'alert' ? 0.12 : 0.07, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + (kind === 'boot' ? 0.6 : 0.18));
      osc.start(t0);
      osc.stop(t0 + 0.7);
    } catch (e) { /* silently no-op */ }
  }

  function play(name) {
    if (!enabled) return;
    var el = getEl(name);
    try {
      el.currentTime = 0;
      var p = el.play();
      if (p && p.catch) p.catch(function () { synthBeep(name); });
    } catch (e) { synthBeep(name); }
  }

  function startHum() {
    if (!enabled) return;
    if (!humEl) {
      humEl = getEl('hum');
      humEl.loop = true;
      humEl.volume = VOLUME.hum;
    }
    try {
      var p = humEl.play();
      if (p && p.catch) p.catch(function () { /* blocked — stays silent until next gesture */ });
    } catch (e) { /* no-op */ }
  }

  function stopHum() {
    if (humEl) { try { humEl.pause(); } catch (e) {} }
  }

  /* JARVIS voice for terminal speech: en-GB male-ish, guarded. */
  function speak(text) {
    if (!enabled) return;
    try {
      if (!('speechSynthesis' in window)) return;
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-GB';
      u.rate = 0.95;
      u.pitch = 0.8;
      var voices = window.speechSynthesis.getVoices() || [];
      var pref = null;
      for (var i = 0; i < voices.length; i++) {
        var v = voices[i];
        if (/en[-_]GB/i.test(v.lang) && /male|daniel|george|arthur|brian/i.test(v.name)) { pref = v; break; }
      }
      if (!pref) {
        for (var j = 0; j < voices.length; j++) {
          if (/en[-_]GB/i.test(voices[j].lang)) { pref = voices[j]; break; }
        }
      }
      if (pref) u.voice = pref;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch (e) { /* silently no-op */ }
  }

  function stopSpeaking() {
    try {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch (e) {}
  }

  function setEnabled(on) {
    enabled = !!on;
    U.store.set('sound', enabled);
    if (!enabled) {
      stopHum();
      stopSpeaking();
      Object.keys(els).forEach(function (n) { try { els[n].pause(); } catch (e) {} });
    } else if (U.store.get('booted', false)) {
      startHum();
    }
  }

  J.sfx = {
    play: play,
    startHum: startHum,
    stopHum: stopHum,
    speak: speak,
    stopSpeaking: stopSpeaking,
    setEnabled: setEnabled,
    isEnabled: function () { return enabled; }
  };
})();
