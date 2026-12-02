/* Moving lyrics — shared by all five locales of this song page.
   While any take plays, the sung line is highlighted and the lyric frame
   glides so the current line stays centred; each take uses its own
   timing map (window.ZG_TIMING). Pause and seek keep the highlight in
   sync. A manual scroll inside the lyric frame suspends following for
   about four seconds so the page never fights the reader. A persistent
   on-screen toggle lets the reader switch auto-follow off (highlight
   continues; the frame no longer scrolls) — the choice is remembered
   on this device. If a standard-quality audio file fails to load, the
   player falls back once to the low-bandwidth file named in data-low. */
(function(){
  var T=window.ZG_TIMING;
  if(!T || !T.lines) return;
  var box=document.querySelector('.lyrics');
  if(!box) return;
  var rows={};
  T.lines.forEach(function(L){
    var el=document.getElementById('row-'+L.line_id);
    if(el) rows[L.line_id]=el;
  });
  var audios=[
    {el:document.getElementById('audio-take1'), key:'take1'},
    {el:document.getElementById('audio-take2'), key:'take2'},
    {el:document.getElementById('audio-take3'), key:'take3'}
  ].filter(function(a){ return !!a.el; });
  if(!audios.length) return;

  var reduceMotion=false;
  try{ reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}

  /* Auto-follow toggle (persisted on this device; default on). */
  var followOn=true;
  try{ followOn=localStorage.getItem('zg-follow')!=='0'; }catch(e){}
  var toggles=document.querySelectorAll('[data-follow-toggle]');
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
  paintToggles();

  /* Low-bandwidth fallback: one swap per player, position preserved. */
  audios.forEach(function(a){
    var low=a.el.getAttribute('data-low');
    if(!low) return;
    a.el.addEventListener('error', function(){
      if(a.el.getAttribute('data-fb-done')) return;
      a.el.setAttribute('data-fb-done','1');
      var t=a.el.currentTime||0, wasPaused=a.el.paused;
      a.el.src=low;
      a.el.load();
      try{ a.el.currentTime=t; }catch(e){}
      if(!wasPaused){ var p=a.el.play(); if(p&&p.catch) p.catch(function(){}); }
    });
  });

  var active=null;      /* {el, key} currently playing */
  var currentLine=null; /* line_id currently highlighted */
  var followSuspendedUntil=0;

  box.addEventListener('wheel', suspend, {passive:true});
  box.addEventListener('touchstart', suspend, {passive:true});
  function suspend(){ followSuspendedUntil=Date.now()+4000; }

  function lineAt(key, t){
    var lines=T.lines, lo=0, hi=lines.length-1, found=null;
    while(lo<=hi){
      var mid=(lo+hi)>>1;
      if(lines[mid][key].start<=t){ found=lines[mid]; lo=mid+1; }
      else{ hi=mid-1; }
    }
    if(!found) return null;
    if(t>found[key].end+2.5 && found!==lines[lines.length-1]){
      /* past this line's end and well before the next start: keep the last
         sung line lit until the next line begins */
      var idx=lines.indexOf(found);
      if(idx+1<lines.length && t<lines[idx+1][key].start) return found;
    }
    return found;
  }

  function centreRow(el){
    var br=box.getBoundingClientRect();
    var er=el.getBoundingClientRect();
    var target=box.scrollTop + (er.top - br.top) - box.clientHeight/2 + el.clientHeight/2;
    if(target<0) target=0;
    box.scrollTo({top:target, behavior:reduceMotion?'auto':'smooth'});
  }

  function update(){
    if(!active) return;
    var L=lineAt(active.key, active.el.currentTime);
    var id=L?L.line_id:null;
    if(id===currentLine) return;
    if(currentLine && rows[currentLine]) rows[currentLine].classList.remove('active');
    currentLine=id;
    if(id && rows[id]){
      rows[id].classList.add('active');
      if(followOn && Date.now()>=followSuspendedUntil) centreRow(rows[id]);
    }
  }

  audios.forEach(function(a){
    a.el.addEventListener('play', function(){
      audios.forEach(function(b){ if(b!==a && !b.el.paused) b.el.pause(); });
      active=a; currentLine=null; update();
    });
    a.el.addEventListener('pause', function(){ if(active===a) active=null; });
    a.el.addEventListener('ended', function(){
      if(active===a) active=null;
      if(currentLine && rows[currentLine]) rows[currentLine].classList.remove('active');
      currentLine=null;
    });
    a.el.addEventListener('timeupdate', update);
    a.el.addEventListener('seeked', function(){ if(active===a){ currentLine=null; update(); } });
  });
})();
