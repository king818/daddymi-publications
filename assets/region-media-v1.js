/* ===== Region-based media source — daddymi777.com site pattern (boss order 2026-12-09) =====
   EVERY routed audio/video on the site follows one rule: mainland-China visitors
   are served from the Tencent COS Guangzhou mirror; everyone else from the
   overseas host (GitHub Pages). A manual selector (.srcsel, above each player)
   overrides the auto-detected region; the choice persists in
   localStorage 'daddymi-src-region' (same key as the Mi Chu preview pages).
   Detection (RUNBOOK section 6): mainland time zones first, zh-CN language as
   the fallback signal when no time zone is reported.
   Portability law: the media hosts live in ONE config file —
   assets/site-config.js (window.SITE_CONFIG). Switching providers =
   sync the file tree + change the two base URLs there.
   Element contract (set by the page transformer):
     data-overseas  overseas (site) URL for this media
     data-china     COS Guangzhou URL (progressive file), if one exists
     data-cn-hls    COS HLS master playlist URL (video, optional)
     data-yt        YouTube embed URL (panel mode, optional; paired iframe.dm-yt)
     data-route="passive"  page has its own source logic (e.g. Zanguang low-bandwidth
                    switcher): engine only sets the initial region source and
                    answers selector clicks; no fallback winding.            */
(function(){
  /* Media hosts live in ONE place: assets/site-config.js (window.SITE_CONFIG).
     The literals below are only a fallback if that file failed to load. */
  var CFG = window.SITE_CONFIG || {};
  var OV_MEDIA_BASE = CFG.MEDIA_BASE_OVERSEAS || 'https://daddymi-stage-1542185912.cos.accelerate.myqcloud.com';
  var CN_MEDIA_BASE = CFG.MEDIA_BASE_CN || 'https://daddymi-media-1542185912.cos.ap-guangzhou.myqcloud.com';
  var KNOWN_MEDIA_HOSTS = ['https://daddymi-media-1542185912.cos.ap-guangzhou.myqcloud.com',
    'https://daddymi-stage-1542185912.cos.accelerate.myqcloud.com',
    'https://daddymi-stage-1542185912.cos.na-siliconvalley.myqcloud.com'];
  /* Rebase any media URL (root-relative path, or an older known media host)
     onto the config base for its role — the host is never hardcoded. */
  function resolveMedia(u, role){
    if (!u) return u;
    var key = null;
    if (u.charAt(0) === '/' && u.charAt(1) !== '/') key = u.slice(1);
    else for (var i = 0; i < KNOWN_MEDIA_HOSTS.length; i++) {
      if (u.indexOf(KNOWN_MEDIA_HOSTS[i] + '/') === 0) { key = u.slice(KNOWN_MEDIA_HOSTS[i].length + 1); break; }
    }
    if (key === null) return u;
    if ((CFG.MEDIA_LOCAL_PATHS || []).indexOf(key) !== -1) return u;
    return (role === 'china' ? CN_MEDIA_BASE : OV_MEDIA_BASE) + '/' + key;
  }
  var TIMEOUT = 12000;
  var TZ_CN = {'Asia/Shanghai':1,'Asia/Chongqing':1,'Asia/Chungking':1,
               'Asia/Harbin':1,'Asia/Urumqi':1,'Asia/Kashgar':1};
  var HLS_JS = [
    'https://cdn.bootcdn.net/ajax/libs/hls.js/1.5.13/hls.min.js',
    'https://cdn.jsdelivr.net/npm/hls.js@1.5.13/dist/hls.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/hls.js/1.5.13/dist/hls.min.js'
  ];
  function detect(){
    try {
      var saved = localStorage.getItem('daddymi-src-region');
      if (saved === 'china' || saved === 'overseas') return saved;
    } catch (e) {}
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    if (TZ_CN[tz]) return 'china';
    if (!tz) {
      var lang = (navigator.language || '').toLowerCase();
      if (lang === 'zh-cn' || lang.indexOf('zh-hans') === 0) return 'china';
    }
    return 'overseas';
  }
  var REGION = detect();

  /* ---------- hls.js loader (legacy RUNBOOK-6 semantics) ---------- */
  var hlsState = 0, hlsWaiters = [];
  function withHlsJs(cb){
    if (hlsState === 2) { cb(true); return; }
    if (hlsState === 3) { cb(false); return; }
    hlsWaiters.push(cb);
    if (hlsState === 1) return;
    hlsState = 1;
    (function trySrc(i){
      if (i >= HLS_JS.length) {
        hlsState = 3;
        hlsWaiters.splice(0).forEach(function(f){ f(false); });
        return;
      }
      var sc = document.createElement('script');
      sc.src = HLS_JS[i];
      sc.onload = function(){ hlsState = 2; hlsWaiters.splice(0).forEach(function(f){ f(true); }); };
      sc.onerror = function(){ trySrc(i + 1); };
      document.head.appendChild(sc);
    })(0);
  }

  /* ---------- selector painting / handling ---------- */
  function paintSelectors(){
    var btns = document.querySelectorAll('.srcbtn');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('on', btns[i].getAttribute('data-setregion') === REGION);
    }
  }
  function setRegion(r){
    if (r !== 'china' && r !== 'overseas') return;
    REGION = r;
    try { localStorage.setItem('daddymi-src-region', r); } catch (e) {}
    paintSelectors();
    routed.forEach(function(w){ w.apply(true); });
  }
  document.addEventListener('click', function(ev){
    var b = ev.target && ev.target.closest ? ev.target.closest('.srcbtn') : null;
    if (b) setRegion(b.getAttribute('data-setregion'));
  });

  /* ---------- per-element wiring ---------- */
  var routed = [];
  function wire(el){
    var passive = el.getAttribute('data-route') === 'passive';
    var ytUrl = el.getAttribute('data-yt');
    var frame = null;
    if (ytUrl) {
      var scope = el.closest ? (el.closest('section') || el.parentNode) : el.parentNode;
      frame = scope ? scope.querySelector('iframe.dm-yt') : null;
    }
    var hls = null, cur = null, dead = false, ready = false, gen = 0, timer = null;

    function clearT(){ if (timer) { clearTimeout(timer); timer = null; } }
    function detachHls(){ if (hls) { try { hls.destroy(); } catch (e) {} hls = null; } }
    /* a <source> child takes precedence over the src attribute — route via it when present */
    function setFile(url){
      var s = el.querySelector ? el.querySelector('source') : null;
      if (s) { s.setAttribute('src', url); } else { el.src = url; }
      el.load();
    }
    function curFile(){
      var s = el.querySelector ? el.querySelector('source') : null;
      return s ? s.getAttribute('src') : el.getAttribute('src');
    }

    /* ordered candidate list for the current REGION */
    function candidates(){
      var ov = resolveMedia(el.getAttribute('data-overseas'), 'overseas');
      var cn = resolveMedia(el.getAttribute('data-china'), 'china');
      var cnHls = resolveMedia(el.getAttribute('data-cn-hls'), 'china');
      var list = [];
      if (REGION === 'china') {
        if (cnHls) list.push({type:'hls', url:cnHls});
        if (cn) list.push({type:'file', url:cn});
        if (ov) list.push({type:'file', url:ov});
      } else {
        if (ov) list.push({type:'file', url:ov});
        if (cn) list.push({type:'file', url:cn});
        if (cnHls) list.push({type:'hls', url:cnHls});
      }
      return list;
    }

    function loadCand(cand, keepPos){
      gen++; var g = gen; ready = false; clearT();
      var t = keepPos ? (el.currentTime || 0) : 0;
      var resume = keepPos && !el.paused && !el.ended;
      detachHls();
      function onReady(){
        if (g !== gen || ready) return;
        ready = true; clearT();
        if (keepPos && t > 0.05) { try { el.currentTime = t; } catch (e) {} }
        if (resume) { var p = el.play(); if (p && p.catch) p.catch(function(){}); }
      }
      function onFail(){ if (g === gen && !dead) step(true); }
      if (cand.type === 'hls') {
        if (el.canPlayType && el.canPlayType('application/vnd.apple.mpegurl')) {
          setFile(cand.url);
          el.addEventListener('loadedmetadata', function h(){ el.removeEventListener('loadedmetadata', h); onReady(); });
          el.addEventListener('error', function h(){ el.removeEventListener('error', h); onFail(); });
          timer = setTimeout(function(){ if (g === gen && !ready) onFail(); }, TIMEOUT);
        } else {
          withHlsJs(function(ok){
            if (g !== gen) return;
            if (!ok || typeof Hls === 'undefined' || !Hls.isSupported()) { onFail(); return; }
            hls = new Hls();
            hls.on(Hls.Events.ERROR, function(_, data){ if (data && data.fatal) onFail(); });
            hls.on(Hls.Events.MANIFEST_PARSED, onReady);
            hls.loadSource(cand.url);
            hls.attachMedia(el);
            timer = setTimeout(function(){ if (g === gen && !ready) onFail(); }, TIMEOUT);
          });
        }
      } else {
        setFile(cand.url);
        el.addEventListener('loadedmetadata', function h(){ el.removeEventListener('loadedmetadata', h); onReady(); });
        el.addEventListener('canplay', function h(){ el.removeEventListener('canplay', h); onReady(); });
        el.addEventListener('error', function h(){ el.removeEventListener('error', h); onFail(); });
        timer = setTimeout(function(){ if (g === gen && !ready) onFail(); }, TIMEOUT);
      }
      cur = cand;
    }

    var idx = -1, list = [];
    function step(keepPos){
      idx++;
      if (idx >= list.length) { dead = true; clearT(); return; }
      loadCand(list[idx], keepPos);
    }

    function showPanel(which){
      if (!frame) return;
      if (which === 'yt') {
        if (!frame.getAttribute('src')) frame.setAttribute('src', ytUrl);
        frame.style.display = '';
        try { el.pause(); } catch (e) {}
        el.style.display = 'none';
      } else {
        frame.style.display = 'none';
        el.style.display = '';
      }
    }

    function apply(keepPos){
      dead = false;
      /* panel mode: overseas = YouTube embed, china = self-hosted COS player */
      if (ytUrl && frame) {
        if (REGION === 'overseas') { showPanel('yt'); cur = {type:'yt'}; return; }
        showPanel('self');
      }
      if (passive) {
        /* page owns resilience/switching; engine sets base + low URLs only */
        var target = resolveMedia(REGION === 'china' ? el.getAttribute('data-china') : el.getAttribute('data-overseas'), REGION);
        var lowT = resolveMedia(REGION === 'china' ? el.getAttribute('data-china-low') : el.getAttribute('data-overseas-low'), REGION);
        if (lowT) el.setAttribute('data-low', lowT);
        if (target && curFile() !== target) {
          var t = el.currentTime || 0, was = !el.paused && !el.ended;
          setFile(target);
          if (keepPos && t > 0.05) { try { el.currentTime = t; } catch (e) {} }
          if (keepPos && was) { var p = el.play(); if (p && p.catch) p.catch(function(){}); }
        }
        cur = {type:'file', url:target};
        return;
      }
      list = candidates();
      idx = -1;
      step(!!keepPos);
    }

    el.addEventListener('contextmenu', function(e){ e.preventDefault(); });
    return {el: el, apply: apply};
  }

  function init(){
    paintSelectors();
    var els = document.querySelectorAll('audio[data-overseas], audio[data-china], video[data-overseas], video[data-china], video[data-cn-hls], video[data-yt]');
    for (var i = 0; i < els.length; i++) routed.push(wire(els[i]));
    routed.forEach(function(w){
      /* preload="none" media: defer source attach until first play intent,
         mirroring the legacy lazy wiring; selector clicks still apply now. */
      if (w.el.getAttribute('preload') === 'none' && !w.el.getAttribute('data-yt')) {
        var done = false;
        w.el.addEventListener('play', function h(){
          if (done) return; done = true;
          w.el.removeEventListener('play', h);
          w.apply(false);
        });
        /* still honour an already-playing state / manual region paint */
        w.lazy = true;
        var origApply = w.apply;
        w.apply = function(keepPos){ done = true; origApply(keepPos); };
      } else {
        w.apply(false);
      }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
