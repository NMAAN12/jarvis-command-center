/* agenda.js — TODAY timeline generated relative to the real clock */
(function () {
  'use strict';
  var J = window.JARVIS;
  var U = J.utils;

  try {
    var list = U.$('#agenda-list');
    var headNext = U.$('#agenda-next-head');
    if (!list) return;

    /* events at offsets (minutes) relative to "now" at load */
    var SPEC = [
      { off: -150, title: 'Team standup',                    tag: 'CALENDAR' },
      { off: -45,  title: 'Investor call — Q3 review',       tag: 'CALENDAR' },
      { off: 35,   title: 'Gym — arc reactor cardio',        tag: 'PERSONAL' },
      { off: 110,  title: 'Wishing On A Star board outreach', tag: 'RESEARCH' },
      { off: 240,  title: 'R&D block — suit telemetry',      tag: 'R&D' },
      { off: 420,  title: 'Dinner — reserved 20:00',         tag: 'PERSONAL' }
    ];
    var t0 = Date.now();
    var events = SPEC.map(function (s) {
      var d = new Date(t0 + s.off * 60000);
      return { at: d, title: s.title, tag: s.tag };
    });

    function fmtTime(d) { return U.pad(d.getHours()) + ':' + U.pad(d.getMinutes()); }

    function render() {
      var now = Date.now();
      list.innerHTML = '';
      var nextIdx = -1;
      for (var i = 0; i < events.length; i++) {
        if (events[i].at.getTime() > now) { nextIdx = i; break; }
      }
      events.forEach(function (ev, i) {
        var li = document.createElement('li');
        li.className = 'ag-item';
        var tag = ev.tag;
        if (i < nextIdx || (nextIdx === -1)) {
          li.classList.add('past');
          tag = 'DONE';
        } else if (i === nextIdx) {
          li.classList.add('next');
          var mins = Math.max(1, Math.round((ev.at.getTime() - now) / 60000));
          tag = 'IN ' + mins + ' MIN';
        }
        li.innerHTML =
          '<span class="ag-time">' + fmtTime(ev.at) + '</span>' +
          '<span class="ag-title">' + U.esc(ev.title) + '</span>' +
          '<span class="ag-tag">' + U.esc(tag) + '</span>';
        list.appendChild(li);
      });
      if (headNext) {
        headNext.textContent = nextIdx >= 0 ?
          'NEXT: ' + fmtTime(events[nextIdx].at) : 'DAY CLEAR';
      }
    }

    render();
    setInterval(function () { if (!document.hidden) render(); }, 30000);

    J.on('agenda:flash', function () {
      U.flashPanel('panel-agenda');
      J.sfx.play('blip');
    });

    J.registerCommand('Review today\'s agenda', 'agenda', function () {
      U.flashPanel('panel-agenda');
    });

    J.agenda = {
      next: function () {
        var now = Date.now();
        for (var i = 0; i < events.length; i++) {
          if (events[i].at.getTime() > now - 60000) {
            return {
              title: events[i].title,
              time: fmtTime(events[i].at),
              mins: Math.round((events[i].at.getTime() - now) / 60000)
            };
          }
        }
        return null;
      }
    };
  } catch (e) {
    console.warn('[jarvis] agenda module failed', e);
  }
})();
