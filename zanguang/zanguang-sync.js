/* Moving lyrics — shared by all five /zanguang/ locales.
   While Take 1, Take 2 or Take 3 plays, the sung line is highlighted and
   the lyric frame glides so the current line stays centred (boss
   2026-11-29). Timing comes from zanguang-timing.js (window.ZG_TIMING,
   generated from zanguang-lyric-timing.json); each take uses its own
   timing map. Pause / seek keep highlight and scroll in sync.
   A manual scroll inside the lyric frame suspends following for a few
   seconds so the page never fights the reader.
   2026-11-30 fix: centreRow() previously used el.offsetTop, which is
   measured from the document (no positioned ancestor), so the scroll
   target overshot by the whole page height above the lyric frame and
   the frame pinned to its end — lyrics never appeared to move. It now
   measures with getBoundingClientRect() relative to the frame itself. */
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

  var active=null;      /* {el, key} currently playing */
  var currentLine=null; /* line_id currently highlighted */
  var followSuspendedUntil=0;

  box.addEventListener('wheel', suspend, {passive:true});
  box.addEventListener('touchstart', suspend, {passive:true});
  function suspend(){ followSuspendedUntil=Date.now()+6000; }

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
    box.scrollTo({top:target, behavior:'smooth'});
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
      if(Date.now()>=followSuspendedUntil) centreRow(rows[id]);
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
