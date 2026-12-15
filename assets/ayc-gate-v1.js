/* At Your Command book page — free-member light gate for the PDF download.
   The form posts to the site's existing Buttondown list (username "daddymi",
   the same list as the homepage subscribe form); the reader's name travels
   as metadata__name and book-page signups carry the tag "at-your-command".
   The form opens Buttondown's confirmation page in a new tab (Buttondown
   may show its own verification step there — that is what completes the
   subscription). Back on this page, submitting reveals the download button,
   and the unlock is remembered in localStorage for returning readers. */
(function () {
  var KEY = 'ayc-dl-ok';
  /* Edition routing (boss's rule): each locale page downloads its own
     edition — /tc/ Traditional, /ja/ Japanese, /ko/ Korean; every other
     page downloads the Simplified edition. */
  var path = window.location.pathname;
  var suffix = '-full-zh';
  if (path.indexOf('/tc/') !== -1) { suffix = '-full-zh-tc'; }
  else if (path.indexOf('/ja/') !== -1) { suffix = '-full-ja'; }
  else if (path.indexOf('/ko/') !== -1) { suffix = '-full-ko'; }
  var pdf = '/books/at-your-command/at-your-command' + suffix + '.pdf';
  function unlock() {
    var links = document.querySelectorAll('[data-aycdl]');
    for (var i = 0; i < links.length; i++) { links[i].href = pdf; }
    var oks = document.querySelectorAll('.gateok');
    for (var j = 0; j < oks.length; j++) { oks[j].style.display = 'block'; }
    var forms = document.querySelectorAll('[data-aycgate]');
    for (var k = 0; k < forms.length; k++) { forms[k].style.display = 'none'; }
  }
  try { if (window.localStorage.getItem(KEY)) { unlock(); } } catch (e) {}
  var forms = document.querySelectorAll('[data-aycgate]');
  for (var i = 0; i < forms.length; i++) {
    (function (form) {
      form.addEventListener('submit', function () {
        var wait = form.querySelector('.gatewait');
        if (wait) { wait.style.display = 'block'; }
        window.setTimeout(function () {
          try { window.localStorage.setItem(KEY, '1'); } catch (err) {}
          unlock();
        }, 900);
      });
    })(forms[i]);
  }
})();
