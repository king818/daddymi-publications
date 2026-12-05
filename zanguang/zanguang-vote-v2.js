/* Take preview voting — shared by all five /zanguang/ locales.
   The site is static-hosted (no backend), so counts live in a free
   Abacus counter namespace (https://abacus.jasoncameron.dev). Each take
   has its own counter key; every page reads the same seven counters, so
   votes from all five locales add up in one place.
   - One vote per take per browser (localStorage flag).
   - If the counter service is unreachable, counts stay "—" and the vote
     buttons disable themselves — numbers are never faked locally.
   - The /hit endpoint is unauthenticated by design of the free service;
     treat totals as an audience straw poll, not a ballot. */
(function(){
  /* ===== VOTING DEADLINE — boss edits this one line (ISO date, e.g.
     "2027-08-31"). Leave empty while the date is not yet set; the page
     then shows the locale's "to be announced" text instead. ===== */
  var ZG_VOTE_DEADLINE = "";

  var NS = "zanguang-votes-v1";
  var API = "https://abacus.jasoncameron.dev";
  var KEYS = ["take1", "take2", "take3", "take3-ja", "take3-ko", "take3-en", "take3-yue"];

  var closed = false;
  if (ZG_VOTE_DEADLINE) {
    var dl = new Date(ZG_VOTE_DEADLINE + "T23:59:59");
    if (!isNaN(dl.getTime()) && new Date() > dl) closed = true;
  }

  var dlSpan = document.querySelector("[data-vote-deadline]");
  if (dlSpan) dlSpan.textContent = ZG_VOTE_DEADLINE ? ZG_VOTE_DEADLINE : (dlSpan.getAttribute("data-tba") || "");

  function setCount(key, val) {
    var el = document.querySelector('[data-vote-count="' + key + '"]');
    if (el) el.textContent = String(val);
  }
  function markVoted(btn) {
    btn.classList.add("voted");
    btn.disabled = true;
    var label = btn.getAttribute("data-voted-label");
    if (label) btn.textContent = label;
  }
  function voted(key) {
    try { return !!localStorage.getItem("zg-voted-" + key); } catch (e) { return false; }
  }
  function remember(key) {
    try { localStorage.setItem("zg-voted-" + key, "1"); } catch (e) {}
  }

  KEYS.forEach(function (key) {
    var btn = document.querySelector('[data-vote="' + key + '"]');
    if (closed && btn) btn.disabled = true;
    if (btn && voted(key)) markVoted(btn);
    fetch(API + "/get/" + NS + "/" + key)
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j && typeof j.value === "number") setCount(key, j.value); })
      .catch(function () { /* counter unreachable: leave the em dash */ });
    if (!btn) return;
    btn.addEventListener("click", function () {
      if (closed || voted(key)) return;
      btn.disabled = true;
      fetch(API + "/hit/" + NS + "/" + key)
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (j && typeof j.value === "number") setCount(key, j.value);
          remember(key);
          markVoted(btn);
        })
        .catch(function () { btn.disabled = false; });
    });
  });
})();
