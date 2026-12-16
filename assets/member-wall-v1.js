/* daddymi777.com — membership / preview wall engine (Phase 1).
 *
 * Load order contract (defer): member-config-v1.js, then THIS file,
 * then region-media-v1.js. When the wall applies, this engine rewrites
 * the data-overseas / data-china / data-cn-hls attributes of every
 * [data-memberwall] player to its preview variants BEFORE the region
 * engine wires the element, so region routing, fallback and the
 * 海外/中国 selector keep working unchanged — on the preview files.
 *
 * States:
 *   wall OFF (config default)      → no-op; page is byte-equivalent in
 *                                    behaviour to before Phase 1.
 *   wall ON + member               → players untouched (full version);
 *                                    a member badge is shown.
 *   wall ON + public               → players serve the 45 s preview
 *                                    (data-preview-* attributes); a
 *                                    localized notice + members link
 *                                    is inserted after each player.
 *
 * Demo controls (Phase 1 only): ?wall=on / ?wall=off in the URL set a
 * session-scoped override; member state is localStorage
 * "daddymi-member" = "active", set from the /members/ page.
 * Production enforcement is server-side — docs/membership-architecture-v1.md §4.
 */
(function () {
  var cfg = window.DADDYMI_MEMBER || {};

  function override() {
    try {
      var q = new URLSearchParams(window.location.search);
      if (q.get("wall") === "on") { sessionStorage.setItem("dm-wall-override", "on"); return "on"; }
      if (q.get("wall") === "off") { sessionStorage.setItem("dm-wall-override", "off"); return "off"; }
      return sessionStorage.getItem("dm-wall-override");
    } catch (e) { return null; }
  }

  var ov = override();
  var wallOn = ov ? ov === "on" : !!cfg.wallEnabled;
  if (!wallOn) return;

  var member = false;
  try { member = localStorage.getItem(cfg.memberKey || "daddymi-member") === "active"; } catch (e) {}

  function locale() {
    var lang = (document.documentElement.getAttribute("lang") || "").toLowerCase();
    if (lang.indexOf("hant") > -1 || lang.indexOf("tw") > -1 || lang.indexOf("hk") > -1) return "zh-Hant";
    if (lang.indexOf("ja") > -1) return "ja";
    if (lang.indexOf("ko") > -1) return "ko";
    if (lang.indexOf("en") > -1) return "en";
    var p = window.location.pathname;
    if (p.indexOf("/tc/") > -1) return "zh-Hant";
    if (p.indexOf("/ja/") > -1) return "ja";
    if (p.indexOf("/ko/") > -1) return "ko";
    if (p.indexOf("/en/") > -1) return "en";
    return "zh-Hans";
  }
  var S = (cfg.strings || {})[locale()] || (cfg.strings || {})["zh-Hans"] || {};
  var membersHref = (cfg.membersPath || "/members/");
  (function () {
    var p = window.location.pathname;
    if (p.indexOf("/tc/") > -1) membersHref = "/members/tc/";
    else if (p.indexOf("/ja/") > -1) membersHref = "/members/ja/";
    else if (p.indexOf("/ko/") > -1) membersHref = "/members/ko/";
    else if (p.indexOf("/en/") > -1) membersHref = "/members/en/";
  })();

  var els = document.querySelectorAll("[data-memberwall]");
  for (var i = 0; i < els.length; i++) {
    var el = els[i];
    if (member) {
      el.setAttribute("data-member-state", "member");
      var badge = document.createElement("div");
      badge.className = "dm-member-badge";
      badge.textContent = S.member || "";
      el.parentNode.insertBefore(badge, el.nextSibling);
      continue;
    }
    var pov = el.getAttribute("data-preview-overseas");
    var pcn = el.getAttribute("data-preview-china");
    var phls = el.getAttribute("data-preview-cn-hls");
    if (pov) el.setAttribute("data-overseas", pov);
    if (pcn) el.setAttribute("data-china", pcn);
    if (phls) { el.setAttribute("data-cn-hls", phls); }
    else if (pcn) { el.removeAttribute("data-cn-hls"); }
    if (pov || pcn) el.setAttribute("src", pov || pcn);
    el.setAttribute("data-member-state", "preview");
    var note = document.createElement("div");
    note.className = "dm-wall-note";
    var span = document.createElement("span");
    span.textContent = S.note || "";
    var a = document.createElement("a");
    a.className = "dm-cta";
    a.href = membersHref;
    a.textContent = S.cta || "";
    note.appendChild(span);
    note.appendChild(a);
    el.parentNode.insertBefore(note, el.nextSibling);
  }
})();
