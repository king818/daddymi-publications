/* loop-btn-v2.js — repeat control for song players (audio.fo-audio, audio.song)
   One button per audio element, three states cycled on click:
     Off          : normal playback, no replay
     Repeat once  : on 'ended', replay exactly one extra time, then stop
                    and the button returns itself to Off
     Loop forever : audio.loop = true
   Language-neutral (symbols only). Coexists with the pages' own fallback
   source logic and lyric sync: it never touches src, and its 'ended'
   listener is registered after the pages' own handlers, so their
   currentTime=0 + lyric re-sync runs first, then the replay starts.
   v2 (2026-12-01): the button now FOLLOWS its audio element. Some pages
   (the Gospel Wisdom theme pages) move the shared #songAudio element into
   the active language pane's .sharedplayer slot on load and on every
   language switch; v1's button stayed behind in the original section and
   was never seen. A MutationObserver re-seats each button immediately
   after its audio element whenever the audio changes parent, and also
   attaches buttons to any matching audio added to the DOM later. */
(function () {
  'use strict';

  var STYLE_ID = 'loop-btn-v2-style';
  var CSS = [
    '.loop-btn{display:inline-block;margin:8px 0 2px;padding:4px 14px;',
    'font:inherit;font-size:13px;letter-spacing:.06em;line-height:1.5;',
    'border-radius:999px;border:1px solid #C9A227;background:transparent;',
    'color:#8A6D1F;cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '.loop-btn[data-state="off"]{opacity:.55;border-color:#B9AC7F;color:#7E8698}',
    '.loop-btn[data-state="once"],.loop-btn[data-state="loop"]{',
    'background:rgba(201,162,39,.16);font-weight:600;opacity:1}',
    '.loop-btn:focus-visible{outline:2px solid #C9A227;outline-offset:2px}'
  ].join('');

  var STATES = [
    { key: 'off',  label: '\u21BB',        title: 'Repeat: off' },
    { key: 'once', label: '\u21BB \u00D71', title: 'Repeat: once' },
    { key: 'loop', label: '\u21BB \u221E', title: 'Repeat: loop' }
  ];

  var pairs = [];   // { audio, btn } for every attached player

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function place(pair) {
    var audio = pair.audio, btn = pair.btn;
    if (!audio.parentNode) return;
    if (btn.parentNode !== audio.parentNode || btn.previousSibling !== audio) {
      audio.parentNode.insertBefore(btn, audio.nextSibling);
    }
  }

  function attach(audio) {
    if (audio.getAttribute('data-loop-btn')) return;
    audio.setAttribute('data-loop-btn', '1');

    var idx = 0;        // index into STATES
    var remaining = 0;  // extra replays left in "once" mode

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'loop-btn';

    function render() {
      var s = STATES[idx];
      btn.textContent = s.label;
      btn.title = s.title;
      btn.setAttribute('aria-label', s.title);
      btn.setAttribute('data-state', s.key);
      btn.setAttribute('aria-pressed', s.key === 'off' ? 'false' : 'true');
    }

    function apply() {
      var key = STATES[idx].key;
      if (key === 'loop') {
        audio.loop = true;
        remaining = 0;
      } else {
        audio.loop = false;
        remaining = (key === 'once') ? 1 : 0;
      }
      render();
    }

    btn.addEventListener('click', function () {
      idx = (idx + 1) % STATES.length;
      apply();
    });

    audio.addEventListener('ended', function () {
      if (STATES[idx].key !== 'once') return;
      if (remaining > 0) {
        remaining -= 1;
        var p = audio.play();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      } else {
        idx = 0;
        apply();
      }
    });

    render();
    var pair = { audio: audio, btn: btn };
    pairs.push(pair);
    place(pair);
  }

  function sweep() {
    var list = document.querySelectorAll('audio.fo-audio, audio.song');
    for (var i = 0; i < list.length; i++) attach(list[i]);
    for (var j = 0; j < pairs.length; j++) place(pairs[j]);
  }

  var scheduled = false;
  function scheduleSweep() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(function () { scheduled = false; sweep(); }, 50);
  }

  function init() {
    injectStyle();
    sweep();
    if (window.MutationObserver && document.documentElement) {
      new MutationObserver(scheduleSweep).observe(document.documentElement, {
        childList: true, subtree: true
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
