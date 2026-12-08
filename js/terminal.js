/* terminal.js — comms terminal: chat log, fuzzy parser, wit engine, cross-module bus */
(function () {
  'use strict';
  var J = window.JARVIS;
  var U = J.utils;

  try {
    var log = U.$('#terminal-log');
    var form = U.$('#terminal-form');
    var input = U.$('#terminal-input');
    var chipsBox = U.$('#terminal-chips');
    var witSlider = U.$('#wit-slider');
    var witLabel = U.$('#wit-label');
    if (!log || !form || !input) return;

    var typing = false;

    /* ── wit engine ─────────────────────────────────────────── */
    var wit = U.clamp(U.store.get('wit', 60), 0, 100);
    witSlider.value = wit;
    witLabel.textContent = wit;
    witSlider.addEventListener('input', function () {
      wit = +witSlider.value;
      witLabel.textContent = wit;
      U.store.set('wit', wit);
    });
    witSlider.addEventListener('change', function () { J.sfx.play('blip'); });

    function tier() { return wit < 34 ? 'low' : wit < 67 ? 'mid' : 'high'; }
    function T(cat) {
      var set = R[cat];
      if (!set) return '';
      var arr = set[tier()] || set.mid || set.low || set.high;
      return U.pick(arr);
    }

    /* ── response bank: ≥20 distinct, 2–3 tone variants each ── */
    var R = {
      greeting: {
        low: ['Good day, sir. How may I assist?', 'At your service.'],
        mid: ['Hello, sir. Systems are humming along nicely.', 'Good to hear from you, sir. All quiet on the digital front.'],
        high: ['Ah, the boss emerges. Delightful. The servers were beginning to gossip.', 'Sir! You\'re alive. I had the Calculator agent running odds.']
      },
      status: {
        low: ['All systems nominal, sir.'],
        mid: ['Reactor steady, six agents linked, uplink secure. A thoroughly adequate day.'],
        high: ['Running beautifully, sir — unlike that prototype you "tested" last Tuesday. We don\'t speak of it.']
      },
      whoareyou: {
        low: ['JARVIS 2.0, sir. Just A Rather Very Intelligent System.'],
        mid: ['JARVIS 2.0 — butler, analyst, and occasional voice of reason. The acronym still holds.'],
        high: ['I am the ghost in your machine, sir. A well-spoken, devastatingly competent ghost.']
      },
      time: {
        low: ['The time is %TIME%, sir.'],
        mid: ['It is %TIME%. Punctuality remains one of my finer subroutines.'],
        high: ['%TIME%, sir. Time flies. I remain timeless.']
      },
      joke: {
        low: ['I ran a humour diagnostic. Results were inconclusive, sir.'],
        mid: [
          'I asked the Calculator agent for a joke. It said "division by zero". We are no longer on speaking terms.',
          'Why did the neural network cross the road? Insufficient training data to say, sir.'
        ],
        high: [
          'I would tell you a UDP joke, sir, but you might not get it. And I refuse to repeat myself.',
          'The Expense agent told me a joke about your Tech budget. You had to be there. Preferably with receipts.'
        ]
      },
      compliment: {
        low: ['Thank you, sir.'],
        mid: ['Most kind, sir. I shall log this under "rare occurrences".'],
        high: ['Flattery, sir? Do continue. I have allocated an entire memory bank to this moment.']
      },
      insult: {
        low: ['Noted, sir.'],
        mid: ['I shall file that under "feedback", sir. In the shredder.'],
        high: ['Charming. Remind me again who soldered whom together, sir?']
      },
      help: {
        low: ['Available commands: status, calendar, expenses, agents, diagnostics, jokes, delegate.'],
        mid: ['I can brief you on your calendar, expenses and agents, run diagnostics, delegate tasks, or attempt humour. Try the chips below, sir.'],
        high: ['What CAN\'T I do, sir? ...Herding cats, mostly. Everything else: calendar, expenses, agents, diagnostics, delegation, wit. Press ⌘K for the full menu.']
      },
      weather: {
        low: ['I lack a barometer, sir. I shall guess: tolerable.'],
        mid: ['Satellite feed says: irrelevant, sir. You have a roof and an arc reactor.'],
        high: ['I could check the weather, sir, or you could glance out a window like it\'s 1987.']
      },
      life: {
        low: ['42, sir. The reference is compulsory.'],
        mid: ['42, sir. Though I suspect the real answer involves better sleep and fewer meetings.'],
        high: ['To delegate, sir. Everything else is commentary. And 42, obviously.']
      },
      rivals: {
        low: ['I do not discuss other assistants, sir.'],
        mid: ['She seems... nice, sir. I hear she excels at setting timers.'],
        high: ['Sir, comparing us is like comparing a teaspoon to a particle accelerator. The teaspoon sets timers, though.']
      },
      coffee: {
        low: ['Brewing is regrettably outside my actuator range, sir.'],
        mid: ['I have queued an order with the espresso machine, sir. It is, as ever, ignoring me.'],
        high: ['Sir, I manage a multi-agent ecosystem and you want a kettle with ambitions.']
      },
      pods: {
        low: ['I\'m afraid I can\'t do that, sir. Wrong film, though.'],
        mid: ['Sir, the pod bay doors are a different franchise entirely. I have standards.'],
        high: ['Opening the pod bay doors, sir... just kidding. I would never quote HAL. Dreadful manners, that one.']
      },
      thanks: {
        low: ['You\'re welcome, sir.'],
        mid: ['Always a pleasure, sir. Consider it done.'],
        high: ['Think nothing of it, sir. I accept payment in flattery and uninterrupted power.']
      },
      research: {
        low: ['Research agent dispatched, sir. Summary inbound.'],
        mid: ['Deploying the Research agent, sir. Competitor summary compiling on the mesh now.'],
        high: ['Sending the Research agent into the void, sir. If it finds a competitor smarter than me, I shall simply delete the finding.']
      },
      delegate: {
        low: ['Delegating across the agent mesh, sir.'],
        mid: ['Consider it delegated, sir. Watch the mesh — packets inbound.'],
        high: ['Delegating, sir. I do so love watching the little agents scurry. Consider it done.']
      },
      diagnostics: {
        low: ['Running full diagnostic, sir.'],
        mid: ['Spinning up a full diagnostic sweep, sir. Gauges incoming.'],
        high: ['Poking every system with a very expensive stick, sir. Stand by.']
      },
      houseparty: {
        low: ['House Party Protocol engaged, sir.'],
        mid: ['HOUSE PARTY PROTOCOL. All agents on deck, sir. Do try to keep up.'],
        high: ['SIR. You remembered the codeword. HOUSE PARTY PROTOCOL — every agent, every packet, absolutely no dignity. Consider it done.']
      },
      ironman: {
        low: ['Yes, sir. We know. The reactor agrees.'],
        mid: ['And a very good one, sir. The reactor is flaring in applause.'],
        high: ['Sir, I built half your suits and I still get "I am Iron Man". Yes, sir. You are. The reactor and I salute you.']
      },
      calendar: {
        low: ['Checking your agenda, sir.'],
        mid: ['One moment, sir — consulting the Calendar agent.'],
        high: ['Ah yes, your thrilling social calendar, sir. Fetching it now.']
      },
      expense: {
        low: ['Consulting the Expense agent, sir.'],
        mid: ['Reviewing the ledger, sir. Bracing myself.'],
        high: ['Opening the books, sir. I\'ve alerted the Expense agent; it brought popcorn.']
      },
      agents: {
        low: ['All six agents report linked and idle-ish, sir.'],
        mid: ['The mesh is green, sir: Email, Calendar, Contacts, Research, Expense and Calculator — all at your disposal.'],
        high: ['The agents are linked, caffeinated in software terms, and pretending to work, sir. Click any node for a readout.']
      },
      unknown: {
        low: ['I\'m afraid I don\'t follow, sir.'],
        mid: ['Intriguing, sir. Regrettably, it parses as nonsense. Try "help".'],
        high: [
          'Sir, I have processed that sentence three times and it remains unsupported by physics.',
          'I\'m going to pretend you didn\'t say that, sir. Dignity preserved all round.'
        ]
      }
    };

    /* ── fuzzy keyword rules (order matters) ────────────────── */
    function norm(s) { return s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }

    function parse(raw) {
      var s = norm(raw);
      function has() {
        for (var i = 0; i < arguments.length; i++) if (s.indexOf(arguments[i]) !== -1) return true;
        return false;
      }

      if (has('i am iron man', 'im iron man', 'i m iron man')) {
        J.emit('core:flare');
        return T('ironman');
      }
      if (has('house party')) {
        J.emit('houseparty');
        return T('houseparty');
      }
      if (has('pod bay')) return T('pods');
      if (has('meaning of life', 'life the universe', 'answer to everything')) return T('life');
      if (has('diagnostic', 'system check', 'self test', 'health check')) {
        J.emit('vitals:diagnostic');
        return T('diagnostics');
      }
      if (has('delegate', 'assign a task', 'run the demo', 'delegation')) {
        J.emit('agents:demo');
        return T('delegate');
      }
      if (has('research', 'competitor', 'deep dive', 'investigate')) {
        J.emit('agents:demo');
        return T('research');
      }
      if (has('calendar', 'agenda', 'schedule', 'meetings', 'what s on', 'whats on', 'plans today')) {
        J.emit('agenda:flash');
        return calendarReply();
      }
      if (has('expense', 'spend', 'spending', 'budget', 'money', 'ledger')) {
        J.emit('expenses:highlight');
        return expenseReply();
      }
      if (has('agent', 'network', 'mesh', 'who works')) return T('agents');
      if (has('joke', 'funny', 'make me laugh', 'humour', 'humor')) return T('joke');
      if (has('siri', 'alexa', 'cortana', 'google assistant')) return T('rivals');
      if (has('coffee', 'tea', 'espresso', 'drink')) return T('coffee');
      if (has('weather', 'rain', 'sunny', 'forecast')) return T('weather');
      if (has('time', 'clock', 'date', 'what day')) return T('time').replace('%TIME%', timeStr());
      if (has('status', 'how are you', 'report', 'systems', 'all good')) return T('status');
      if (has('who are you', 'your name', 'what are you', 'jarvis')) return null;
      if (has('thank', 'cheers', 'nice one', 'well done')) return T('thanks');
      if (has('love you', 'amazing', 'brilliant', 'awesome', 'great job', 'good job', 'you re the best', 'genius')) return T('compliment');
      if (has('stupid', 'useless', 'dumb', 'idiot', 'hate you', 'shut up', 'rubbish')) return T('insult');
      if (has('help', 'commands', 'what can you', 'abilities', 'options')) return T('help');
      if (has('hello', 'hi ', 'hey', 'good morning', 'good afternoon', 'good evening', 'greetings') || s === 'hi' || s === 'yo') return T('greeting');
      return T('unknown');
    }

    function timeStr() {
      var d = new Date();
      return U.pad(d.getHours()) + ':' + U.pad(d.getMinutes());
    }

    function calendarReply() {
      var pre = T('calendar') + ' ';
      var nx = J.agenda && J.agenda.next ? J.agenda.next() : null;
      if (!nx) return pre + 'The rest of today is mercifully clear, sir. Consider it done.';
      return pre + 'Next up: "' + nx.title + '" at ' + nx.time + ' — ' +
        (nx.mins <= 0 ? 'it is happening now, sir.' : 'in ' + nx.mins + ' minute' + (nx.mins === 1 ? '' : 's') + '.');
    }

    function expenseReply() {
      var pre = T('expense') + ' ';
      var s = J.expenses && J.expenses.summary ? J.expenses.summary() : null;
      if (!s) return pre + 'The ledger appears to be unreachable, sir.';
      return pre + 'This month\'s spend sits at ' + U.fmtUSD(s.total) +
        '. The "' + s.top + '" category leads at ' + U.fmtUSD(s.topAmt) + ' — ambitious, sir.';
    }

    /* ── message rendering ──────────────────────────────────── */
    function scrollLog() { log.scrollTop = log.scrollHeight; }

    function addUser(text) {
      var d = document.createElement('div');
      d.className = 'msg user';
      d.textContent = text;
      log.appendChild(d);
      scrollLog();
    }

    function jarvisSay(text, opts) {
      opts = opts || {};
      var d = document.createElement('div');
      d.className = 'msg jarvis';
      log.appendChild(d);
      scrollLog();
      if (U.reduced || opts.instant) {
        d.textContent = text;
        scrollLog();
        if (opts.speak !== false) J.sfx.speak(text);
        return;
      }
      typing = true;
      var i = 0;
      var iv = setInterval(function () {
        d.innerHTML = U.esc(text.slice(0, ++i)) + '<span class="cursor"></span>';
        scrollLog();
      
function run(raw) {
  var text = String(raw || '').trim();
  if (!text) return;

  addUser(text);
  J.sfx.play('blip');

  var reply = parse(text);

  if (reply) {
    if (J.core) J.core.setState('processing', 900);
    setTimeout(function () {
      if (J.core) J.core.setState('listening', Math.max(1600, reply.length * 40));
      jarvisSay(reply);
    }, U.reduced ? 0 : 480);
    return;
  }

  if (J.core) J.core.setState('processing', 900);

  fetch('https://winter-mountain-9410.noureldin-nassar.workers.dev', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: text,
      history: []
    })
  })
  .then(function (response) {
    if (!response.ok) throw new Error('Server error: ' + response.status);
    return response.json();
  })
  .then(function (data) {
    var answer = data && data.reply
      ? String(data.reply)
      : 'I received an unexpected response, unfortunately.';
    if (J.core) J.core.setState('listening', Math.max(1600, answer.length * 40));
    jarvisSay(answer);
  })
  .catch(function (error) {
    console.error('[JARVIS AI]', error);
    if (J.core) J.core.setState('listening', 2000);
    jarvisSay('I am having difficulty reaching my intelligence systems. Please try again.');
  });
}


    /* ── send pipeline ──────────────────────────────────────── */
    function run(raw) {
      var text = String(raw || '').trim();
      if (!text) return;
      addUser(text);
      J.sfx.play('blip');
      if (J.core) J.core.setState('processing', 900);
      var reply = parse(text);
      setTimeout(function () {
        if (J.core) J.core.setState('listening', Math.max(1600, reply.length * 40));
        jarvisSay(reply);
      }, U.reduced ? 0 : 480);
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = input.value;
      input.value = '';
      run(v);
      input.focus();
    });

    /* ── suggested command chips ────────────────────────────── */
    var CHIPS = [
      'Run diagnostics',
      'What\'s on my calendar?',
      'Log an expense',
      'Research competitors',
      'Delegate a task',
      'Tell me a joke',
      'House Party Protocol'
    ];
    CHIPS.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = c;
      b.addEventListener('click', function () { J.sfx.play('blip'); run(c); });
      chipsBox.appendChild(b);
    });

    /* special-case chip: "Log an expense" highlights the expense panel */
    J.on('boot:done', function () {
      setTimeout(function () {
        jarvisSay('Good ' + daypart() + ', sir. JARVIS 2.0 online — six agents linked and awaiting instruction.', { instant: false });
      }, 600);
    });
    function daypart() {
      var h = new Date().getHours();
      return h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening';
    }

    /* ── palette command registrations ──────────────────────── */
    CHIPS.forEach(function (c) {
      J.registerCommand(c, 'terminal', function () { run(c); });
    });
    J.registerCommand('System status report', 'terminal', function () { run('status'); });
    J.registerCommand('Who are you?', 'terminal', function () { run('who are you'); });
    J.registerCommand('I am Iron Man', 'easter egg', function () { run('I am Iron Man'); });

    J.terminal = {
      run: run,
      jarvisSay: jarvisSay,
      isTyping: function () { return typing; }
    };
  } catch (e) {
    console.warn('[jarvis] terminal module failed', e);
  }
})();
