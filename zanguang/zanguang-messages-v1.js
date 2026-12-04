/* Zanguang member message board — shared by all five locales.
   Loads the latest messages, renders them (textContent only, so any HTML
   in a message is shown as plain text), and posts new messages.
   On any load/send failure the list area degrades to a plain "—". */
(function () {
  "use strict";

  /* === ONE LINE TO SET AFTER THE WORKER IS DEPLOYED ===
     Base URL of the zanguang-messages Worker, no trailing slash, e.g.
     "https://zanguang-messages.<account>.workers.dev"
     or "https://api.daddymi777.com/zanguang-messages". */
  var API_BASE = "https://zanguang-messages.iching6.workers.dev";

  var board = document.querySelector("[data-zg-messages]");
  if (!board) return;

  var listEl = board.querySelector(".msglist");
  var form = board.querySelector(".msgform");
  var nameInput = board.querySelector(".msgname");
  var textInput = board.querySelector(".msgtext");
  var sendBtn = board.querySelector(".msgsend");
  var statusEl = board.querySelector(".msgstatus");

  /* Live character counters (boss 2026-12-03): count as the visitor
     types, warn in the page locale as the cap is approached/reached.
     The inputs also carry maxlength, so the cap cannot be exceeded. */
  var LIMIT_STRINGS = {
    "zh":    { reached: "已達上限" },
    "zh-hans": { reached: "已达上限" },
    "en":    { reached: "Limit reached" },
    "ja":    { reached: "上限に達しました" },
    "ko":    { reached: "제한에 도달했습니다" }
  };
  function pageLocale() {
    var path = window.location.pathname;
    if (path.indexOf("/zh-hans/") >= 0) return "zh-hans";
    if (path.indexOf("/en/") >= 0) return "en";
    if (path.indexOf("/ja/") >= 0) return "ja";
    if (path.indexOf("/ko/") >= 0) return "ko";
    return "zh";
  }
  function addCounter(input, max) {
    if (!input) return;
    var el = document.createElement("p");
    el.className = "msgcount";
    input.parentNode.insertBefore(el, input.nextSibling);
    var strings = LIMIT_STRINGS[pageLocale()] || LIMIT_STRINGS.zh;
    function update() {
      var n = (input.value || "").length;
      el.textContent = n + " / " + max + (n >= max ? " · " + strings.reached : "");
      if (n >= max) el.classList.add("warn");
      else if (n >= Math.floor(max * 0.9)) el.classList.add("near");
      else { el.classList.remove("warn"); el.classList.remove("near"); }
      if (n < max) el.classList.remove("warn");
      if (n < Math.floor(max * 0.9)) el.classList.remove("near");
    }
    input.addEventListener("input", update);
    update();
    return update;
  }
  var refreshNameCount = addCounter(nameInput, 30);
  var refreshTextCount = addCounter(textInput, 300);

  function setStatus(msg) {
    if (!statusEl) return;
    statusEl.textContent = msg || "";
    statusEl.hidden = !msg;
  }

  function render(messages) {
    listEl.textContent = "";
    if (!messages || !messages.length) {
      var empty = document.createElement("li");
      empty.className = "msgempty";
      empty.textContent = "—";
      listEl.appendChild(empty);
      return;
    }
    messages.forEach(function (m) {
      var li = document.createElement("li");
      li.className = "msgitem";
      var head = document.createElement("p");
      head.className = "msghead";
      var who = document.createElement("span");
      who.className = "msgwho";
      who.textContent = m.name || "";
      head.appendChild(who);
      if (m.ts) {
        var when = document.createElement("span");
        when.className = "msgwhen";
        var d = new Date(m.ts);
        if (!isNaN(d.getTime())) {
          when.textContent = d.toLocaleDateString() + " " +
            d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        }
        head.appendChild(when);
      }
      var body = document.createElement("p");
      body.className = "msgbody";
      body.textContent = m.text || "";
      li.appendChild(head);
      li.appendChild(body);
      listEl.appendChild(li);
    });
  }

  function load() {
    return fetch(API_BASE + "/messages", { method: "GET" })
      .then(function (r) {
        if (!r.ok) throw new Error("load failed");
        return r.json();
      })
      .then(render)
      .catch(function () { render(null); });
  }

  if (form) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var name = (nameInput.value || "").trim().slice(0, 30);
      var text = (textInput.value || "").trim().slice(0, 300);
      if (!name || !text) return;
      sendBtn.disabled = true;
      setStatus("");
      fetch(API_BASE + "/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name, text: text }),
      })
        .then(function (r) {
          if (!r.ok) throw new Error("send failed");
          textInput.value = "";
          if (refreshTextCount) refreshTextCount();
          setStatus(board.getAttribute("data-sent") || "");
          return load();
        })
        .catch(function () {
          setStatus(board.getAttribute("data-failed") || "—");
        })
        .then(function () { sendBtn.disabled = false; });
    });
  }

  load();
})();
