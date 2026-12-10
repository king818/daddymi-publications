/* Zanguang MV source selector — boss orders 2026-12-04.
   One player slot, two sources behind a viewer choice:
     yt = 海外 (YouTube embedded in the page, never an external text link)
     cn = 中國 (local Tencent COS player, Guangzhou bucket)
   Default follows the site's established region signal (china-video-mirror
   RUNBOOK section 6: mainland time zones first, zh-CN language as the
   fallback) -> cn for mainland viewers, yt for everyone else. The viewer
   can switch at any time; switching away pauses the hidden player.
   Static-HTML default is the cn (local) panel VISIBLE — the local player
   must be seen immediately on landing, with or without JS (boss's 20:58
   ground-truth complaint); this script only switches the overseas
   default to yt and wires the selector buttons.
   No-download hardening for the local player (boss order 2026-12-04):
   controlsList="nodownload" + disablePictureInPicture are in the markup;
   here we also suppress the right-click save affordance on the video.
   Note: these are casual-download barriers only — no web player can
   absolutely prevent a determined user from capturing a streamed file. */
(function () {
  function isMainland() {
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    if (['Asia/Shanghai', 'Asia/Chongqing', 'Asia/Chungking', 'Asia/Harbin', 'Asia/Urumqi', 'Asia/Kashgar'].indexOf(tz) !== -1) return true;
    if (!tz) {
      var lang = (navigator.language || '').toLowerCase();
      if (lang === 'zh-cn' || lang.indexOf('zh-hans') === 0) return true;
    }
    return false;
  }
  function savedRegion() {
    try {
      var s = localStorage.getItem('daddymi-src-region');
      if (s === 'china') return 'cn';
      if (s === 'overseas') return 'yt';
    } catch (e) {}
    return null;
  }
  function saveRegion(which) {
    try { localStorage.setItem('daddymi-src-region', which === 'cn' ? 'china' : 'overseas'); } catch (e) {}
  }
  var roots = document.querySelectorAll('[data-mvsrc-root]');
  Array.prototype.forEach.call(roots, function (root) {
    var btns = root.querySelectorAll('.mvsrcbtn');
    var panels = {};
    Array.prototype.forEach.call(root.querySelectorAll('[data-mvpanel]'), function (p) {
      panels[p.getAttribute('data-mvpanel')] = p;
    });
    if (panels.cn) {
      var video = panels.cn.querySelector('video');
      if (video) {
        video.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      }
    }
    function select(which, save) {
      if (save) saveRegion(which);
      Object.keys(panels).forEach(function (k) {
        var p = panels[k];
        if (k === which) { p.hidden = false; return; }
        p.hidden = true;
        var v = p.querySelector('video');
        if (v && !v.paused) { try { v.pause(); } catch (e) {} }
      });
      Array.prototype.forEach.call(btns, function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-mvsrc') === which ? 'true' : 'false');
      });
    }
    Array.prototype.forEach.call(btns, function (b) {
      b.addEventListener('click', function () { select(b.getAttribute('data-mvsrc'), true); });
    });
    select(savedRegion() || (isMainland() ? 'cn' : 'yt'));
  });
})();
