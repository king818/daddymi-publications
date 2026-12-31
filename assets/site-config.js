/* ===== daddymi777.com — site-wide media config (boss design, 2026-12-24) =====
   THE one place that names the media hosts. Every page on the site resolves
   its audio/video through these two base URLs:
     - routed players (data-overseas / data-china / data-cn-hls) are resolved
       by assets/region-media-v1.js, which reads this file;
     - plain media tags carry data-media-path="<key>" and are resolved by
       the small resolver at the bottom of this file.
   To move the media host: sync the file tree to the new host, then edit
   these two values — nothing else on the site changes. */
window.SITE_CONFIG = {
  MEDIA_BASE_OVERSEAS: 'https://daddymi-stage-1542185912.cos.accelerate.myqcloud.com',
  MEDIA_BASE_CN: 'https://daddymi-media-1542185912.cos.ap-guangzhou.myqcloud.com',

  /* Paths deliberately served by the site itself, NEVER by a media host —
     e.g. private pieces that must not be published to COS. The region
     engine and the plain resolver leave these untouched. */
  MEDIA_LOCAL_PATHS: [
    'for-mother/3a65fb4b8e0c6eb8/mtv-private.mp4'
  ]
};

/* ---------- plain-media resolver (simple <audio>/<video>/<source>/<a> tags
   that carry data-media-path instead of the routed data-* contract) ------- */
(function () {
  var CFG = window.SITE_CONFIG;
  var TZ_CN = { 'Asia/Shanghai': 1, 'Asia/Chongqing': 1, 'Asia/Chungking': 1,
                'Asia/Harbin': 1, 'Asia/Urumqi': 1, 'Asia/Kashgar': 1 };
  function detect() {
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
  function baseFor(el) {
    var force = el.getAttribute('data-media-base');
    if (force === 'cn') return CFG.MEDIA_BASE_CN;
    if (force === 'overseas') return CFG.MEDIA_BASE_OVERSEAS;
    return REGION === 'china' ? CFG.MEDIA_BASE_CN : CFG.MEDIA_BASE_OVERSEAS;
  }
  function resolveEl(el) {
    var key = el.getAttribute('data-media-path');
    if (!key) return;
    if ((window.SITE_CONFIG.MEDIA_LOCAL_PATHS || []).indexOf(key) !== -1) return;
    var url = baseFor(el) + '/' + key.replace(/^\/+/, '');
    var tag = el.tagName.toLowerCase();
    if (tag === 'a') {
      if (el.getAttribute('href') !== url) el.setAttribute('href', url);
      return;
    }
    if (el.getAttribute('src') !== url) {
      el.setAttribute('src', url);
      if (tag === 'source' && el.parentNode && el.parentNode.load) {
        try { el.parentNode.load(); } catch (e) {}
      } else if (el.load) {
        try { el.load(); } catch (e) {}
      }
    }
  }
  function resolveAll(root) {
    var els = (root || document).querySelectorAll('[data-media-path]');
    for (var i = 0; i < els.length; i++) resolveEl(els[i]);
  }
  function init() {
    resolveAll(document);
    /* the manual 海外/中国 selector (.srcbtn, painted by region-media-v1.js)
       also re-resolves plain media on the page */
    var btns = document.querySelectorAll('.srcbtn');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () {
        var r = this.getAttribute('data-setregion');
        if (r === 'china' || r === 'overseas') { REGION = r; resolveAll(document); }
      });
    }
    if (window.MutationObserver) {
      var mo = new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var added = muts[i].addedNodes;
          for (var j = 0; j < added.length; j++) {
            var n = added[j];
            if (n.nodeType !== 1) continue;
            if (n.hasAttribute && n.hasAttribute('data-media-path')) resolveEl(n);
            if (n.querySelectorAll) resolveAll(n);
          }
        }
      });
      mo.observe(document.documentElement, { childList: true, subtree: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* ---------- media save guard (W2061C, boss order 2026-12-31): no context
   menu ("Save video as…") on ANY <audio>/<video> on the page — routed or
   plain. Routed players also get this from region-media-v1.js; this covers
   every other media tag. Markup carries controlsList="nodownload" (+
   disablePictureInPicture on video). Playback is untouched. ------------- */
document.addEventListener('contextmenu', function (e) {
  var t = e.target;
  if (t && t.closest && t.closest('audio, video')) e.preventDefault();
}, true);
