/* tasks.js — mission control live task feed */
(function () {
  'use strict';
  var J = window.JARVIS;
  var U = J.utils;

  try {
    var list = U.$('#tasks-list');
    var doneList = U.$('#tasks-completed');
    var counters = U.$('#tasks-counters');
    if (!list) return;

    var POOL = [
      { t: 'Draft reply to investor',        a: 'EMAIL' },
      { t: 'Reschedule 3pm call',            a: 'CALENDAR' },
      { t: 'Summarize AI news digest',       a: 'RESEARCH' },
      { t: 'Convert invoice totals',         a: 'CALCULATOR' },
      { t: 'Triage overnight inbox',         a: 'EMAIL' },
      { t: 'Block focus time Friday',        a: 'CALENDAR' },
      { t: 'Enrich new contact cards',       a: 'CONTACTS' },
      { t: 'Compile competitor brief',       a: 'RESEARCH' },
      { t: 'Reconcile fuel receipts',        a: 'EXPENSE' },
      { t: 'Audit subscription renewals',    a: 'EXPENSE' },
      { t: 'Verify quarterly projections',   a: 'CALCULATOR' },
      { t: 'Send meeting follow-ups',        a: 'EMAIL' },
      { t: 'Find dinner reservation slot',   a: 'CALENDAR' },
      { t: 'Cross-check supplier quotes',    a: 'RESEARCH' },
      { t: 'Update birthday reminders',      a: 'CONTACTS' },
      { t: 'Categorize weekly spend',        a: 'EXPENSE' }
    ];

    var active = [];
    var completedToday = U.randi(7, 14);   /* believable starting count */
    var totalSecs = completedToday * U.rand(5.5, 7.5);
    var nextId = 1;

    function updateCounters() {
      var avg = completedToday ? (totalSecs / completedToday) : 0;
      counters.textContent = completedToday + ' DONE · AVG ' + avg.toFixed(1) + 'S';
    }

    function spawn() {
      if (active.length >= 3 || document.hidden) return;
      var spec = U.pick(POOL);
      var dur = U.rand(4, 10);
      var task = { id: nextId++, title: spec.t, agent: spec.a, dur: dur, elapsed: 0 };
      var li = document.createElement('li');
      li.className = 'task';
      li.innerHTML =
        '<div class="task-top"><span class="task-title">' + U.esc(spec.t) + '</span>' +
        '<span class="task-agent">' + U.esc(spec.a) + '</span></div>' +
        '<div class="task-bar"><i></i></div>';
      list.appendChild(li);
      task.el = li;
      task.bar = li.querySelector('.task-bar i');
      active.push(task);
    }

    function complete(task) {
      J.sfx.play('blip');
      completedToday++;
      totalSecs += task.dur;
      updateCounters();
      var li = document.createElement('li');
      li.className = 'task';
      li.innerHTML =
        '<div class="task-top"><span class="task-title">✓ ' + U.esc(task.title) + '</span>' +
        '<span class="task-agent">' + U.esc(task.agent) + '</span></div>' +
        '<div class="task-done-meta">DONE IN ' + task.dur.toFixed(1) + 'S</div>';
      doneList.insertBefore(li, doneList.firstChild);
      while (doneList.children.length > 6) doneList.removeChild(doneList.lastChild);
      if (task.el && task.el.parentNode) task.el.parentNode.removeChild(task.el);
    }

    /* progress ticks */
    var tick = setInterval(function () {
      if (document.hidden) return;
      for (var i = active.length - 1; i >= 0; i--) {
        var task = active[i];
        task.elapsed += 0.2;
        var p = U.clamp(task.elapsed / task.dur, 0, 1);
        if (task.bar) task.bar.style.width = (p * 100).toFixed(1) + '%';
        if (p >= 1) {
          active.splice(i, 1);
          complete(task);
        }
      }
    }, 200);

    /* spawn scheduler every 6–12s, paused when tab hidden */
    var spawnTimer = null;
    function schedule() {
      clearTimeout(spawnTimer);
      spawnTimer = setTimeout(function () {
        spawn();
        schedule();
      }, U.rand(6000, 12000));
    }
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) schedule();
    });

    /* seed 2 tasks immediately + schedule */
    spawn();
    setTimeout(spawn, 900);
    schedule();
    updateCounters();

    J.on('agents:demo', function () { spawn(); });
    J.on('houseparty', function () { spawn(); spawn(); });

    J.registerCommand('Simulate incoming task', 'mission control', function () { spawn(); });
    J.tasks = { spawn: spawn };
  } catch (e) {
    console.warn('[jarvis] tasks module failed', e);
  }
})();
