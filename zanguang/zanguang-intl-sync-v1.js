/* Moving lyrics for the Take 3 international versions (JA / KO / EN) —
   companion to zanguang-sync-v2.js, which drives the Chinese takes.
   Each version gets its own lyric frame, rendered from window.ZG_INTL:
   the sung line in the version's original language, and directly beneath
   it the page locale's translation (Junshi's line-aligned rendering).
   When the version's language IS the page locale, no translation line is
   rendered. Playing any player on the page pauses all the others, across
   both engines. The auto-follow preference is the same device setting as
   the Chinese block's (localStorage 'zg-follow'); this block's toggle and
   the Chinese block's toggle re-sync from that setting. If a standard-
   quality audio file fails to load, the player falls back once to the
   low-bandwidth file named in data-low. */
(function(){
  var D=window.ZG_INTL;
  if(!D || !D.versions) return;
  var langAttr=(document.documentElement.getAttribute('lang')||'').toLowerCase();
  var LOCALE = langAttr.indexOf('zh-hans')===0 ? 'hans'
             : langAttr.indexOf('zh')===0 ? 'hant'
             : langAttr.split('-')[0];
  var labels=(D.secLabels && D.secLabels[LOCALE]) || D.secLabels.en;
  var SECS=['SEC-1','SEC-2','SEC-3','SEC-4','SEC-5','SEC-6','SEC-7'];
  var CHORUS={'SEC-2':1,'SEC-4':1,'SEC-6':1};

  var reduceMotion=false;
  try{ reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}

  /* Auto-follow toggle (shared device setting with the Chinese block). */
  var followOn=true;
  function readPref(){ try{ followOn=localStorage.getItem('zg-follow')!=='0'; }catch(e){} }
  readPref();
  var toggles=document.querySelectorAll('[data-follow-toggle-intl]');
  function paintToggles(){
    toggles.forEach(function(b){
      b.setAttribute('aria-pressed', followOn?'true':'false');
      b.textContent=followOn?b.getAttribute('data-label-on'):b.getAttribute('data-label-off');
    });
  }
  toggles.forEach(function(b){
    b.addEventListener('click', function(){
      followOn=!followOn;
      try{ localStorage.setItem('zg-follow', followOn?'1':'0'); }catch(e){}
      paintToggles();
    });
  });
  /* If the Chinese block's toggle flips the shared setting, follow suit. */
  document.addEventListener('click', function(e){
    var t=e.target;
    if(t && t.closest && t.closest('[data-follow-toggle]')){
      setTimeout(function(){ readPref(); paintToggles(); }, 0);
    }
  });
  paintToggles();

  function buildRows(box, version){
    var V=D.versions[version];
    if(!V) return {};
    var rows={}, currentSec=null, secDiv=null;
    V.lines.forEach(function(L){
      if(L.sec!==currentSec){
        currentSec=L.sec;
        secDiv=document.createElement('div');
        if(CHORUS[L.sec]) secDiv.className='sec-chorus';
        secDiv.setAttribute('data-section', L.sec);
        if(L.sec==='SEC-7'){
          var coda=document.createElement('div');
          coda.className='coda-mark';
          coda.textContent='✦';
          secDiv.appendChild(coda);
        }
        var h=document.createElement('h3');
        h.className='sec';
        h.textContent=labels[SECS.indexOf(L.sec)]||'';
        secDiv.appendChild(h);
        box.appendChild(secDiv);
      }
      var row=document.createElement('div');
      row.className='lrow';
      row.id='irow-'+version+'-'+L.id;
      var main=document.createElement('p');
      main.className='lmain';
      main.textContent=L.text;
      row.appendChild(main);
      var sub=L.tr && L.tr[LOCALE];
      if(sub){
        var sp=document.createElement('p');
        sp.className='lsub';
        sp.textContent=sub;
        row.appendChild(sp);
      }
      secDiv.appendChild(row);
      rows[L.id]=row;
    });
    return rows;
  }

  var players=[];   /* {el, version, lines, rows, box, suspendedUntil} */
  document.querySelectorAll('.lyrics-intl').forEach(function(box){
    var version=box.getAttribute('data-version');
    var el=document.getElementById('audio-take3-'+version);
    if(!el || !D.versions[version]) return;
    var p={el:el, version:version, lines:D.versions[version].lines,
           rows:buildRows(box, version), box:box, suspendedUntil:0};
    box.addEventListener('wheel', function(){ p.suspendedUntil=Date.now()+4000; }, {passive:true});
    box.addEventListener('touchstart', function(){ p.suspendedUntil=Date.now()+4000; }, {passive:true});
    players.push(p);
  });
  if(!players.length) return;

  /* Low-bandwidth fallback: one swap per player, position preserved. */
  players.forEach(function(p){
    var low=p.el.getAttribute('data-low');
    if(!low) return;
    p.el.addEventListener('error', function(){
      if(p.el.getAttribute('data-fb-done')) return;
      p.el.setAttribute('data-fb-done','1');
      var t=p.el.currentTime||0, wasPaused=p.el.paused;
      p.el.src=low;
      p.el.load();
      try{ p.el.currentTime=t; }catch(e){}
      if(!wasPaused){ var pr=p.el.play(); if(pr&&pr.catch) pr.catch(function(){}); }
    });
  });

  var allAudios=document.querySelectorAll('audio');
  var active=null, currentLine=null;

  function lineAt(lines, t){
    var lo=0, hi=lines.length-1, found=null;
    while(lo<=hi){
      var mid=(lo+hi)>>1;
      if(lines[mid].start<=t){ found=lines[mid]; lo=mid+1; }
      else{ hi=mid-1; }
    }
    if(!found) return null;
    if(t>found.end+2.5 && found!==lines[lines.length-1]){
      var idx=lines.indexOf(found);
      if(idx+1<lines.length && t<lines[idx+1].start) return found;
    }
    return found;
  }

  function centreRow(p, el){
    var br=p.box.getBoundingClientRect();
    var er=el.getBoundingClientRect();
    var target=p.box.scrollTop + (er.top - br.top) - p.box.clientHeight/2 + el.clientHeight/2;
    if(target<0) target=0;
    p.box.scrollTo({top:target, behavior:reduceMotion?'auto':'smooth'});
  }

  function update(){
    if(!active) return;
    var L=lineAt(active.lines, active.el.currentTime);
    var id=L?L.id:null;
    if(id===currentLine) return;
    if(currentLine && active.rows[currentLine]) active.rows[currentLine].classList.remove('active');
    currentLine=id;
    if(id && active.rows[id]){
      active.rows[id].classList.add('active');
      if(followOn && Date.now()>=active.suspendedUntil) centreRow(active, active.rows[id]);
    }
  }

  function clearActive(){
    if(active && currentLine && active.rows[currentLine]) active.rows[currentLine].classList.remove('active');
    active=null; currentLine=null;
  }

  players.forEach(function(p){
    p.el.addEventListener('play', function(){
      allAudios.forEach(function(a){ if(a!==p.el && !a.paused) a.pause(); });
      clearActive();
      active=p; readPref(); paintToggles(); update();
    });
    p.el.addEventListener('pause', function(){ if(active===p) active=null; });
    p.el.addEventListener('ended', function(){ if(active===p) clearActive(); });
    p.el.addEventListener('timeupdate', function(){ if(active===p) update(); });
    p.el.addEventListener('seeked', function(){ if(active===p){ currentLine=null; update(); } });
  });

  /* A Chinese take starting playback stops any international version. */
  allAudios.forEach(function(a){
    if(players.some(function(p){ return p.el===a; })) return;
    a.addEventListener('play', function(){
      players.forEach(function(p){ if(!p.el.paused) p.el.pause(); });
      clearActive();
    });
  });
})();
