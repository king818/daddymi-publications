/* Curtain control + post-curtain auto-scroll — shared by all five /zanguang/ locales.
   - Curtain plays once per session (sessionStorage 'zg-curtain' set at animation start).
   - Skip: click / touch / Esc. Reduced motion: no curtain, no auto-scroll.
   - After the curtain opens, the page glides downward slowly and steadily
     (boss 2026-11-29) until the lyrics section arrives or the page ends.
     Any user gesture (wheel / touch / key / pointer) stops it at once —
     it never fights the reader. */
(function(){
  var intro=document.querySelector('.stage-intro');
  var reduced=window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function autoScroll(){
    if(reduced) return;
    var target=document.querySelector('#lyrics');
    var dest;
    if(target){
      dest=target.getBoundingClientRect().top + window.pageYOffset - 24;
    }else{
      dest=document.documentElement.scrollHeight;
    }
    var maxDest=document.documentElement.scrollHeight - window.innerHeight;
    if(dest>maxDest) dest=maxDest;
    if(dest<=window.pageYOffset+4) return;
    var stopped=false;
    function stop(){ stopped=true; cleanup(); }
    function cleanup(){
      window.removeEventListener('wheel',stop);
      window.removeEventListener('touchstart',stop);
      window.removeEventListener('keydown',stop);
      window.removeEventListener('pointerdown',stop);
    }
    window.addEventListener('wheel',stop,{passive:true});
    window.addEventListener('touchstart',stop,{passive:true});
    window.addEventListener('keydown',stop);
    window.addEventListener('pointerdown',stop);
    var SPEED=26; /* px per second — slow and steady */
    var last=null;
    function step(ts){
      if(stopped) return;
      if(last===null){ last=ts; requestAnimationFrame(step); return; }
      var dt=Math.min(ts-last,100); last=ts;
      var y=window.pageYOffset + SPEED*dt/1000;
      if(y>=dest){ window.scrollTo(0,dest); cleanup(); return; }
      window.scrollTo(0,y);
      requestAnimationFrame(step);
    }
    /* ease-in: hold a breath before the glide begins */
    setTimeout(function(){ if(!stopped) requestAnimationFrame(step); },450);
  }

  if(!intro){ autoScroll(); return; }
  if(reduced){ intro.parentNode.removeChild(intro); return; }

  var seen=false;
  try{ seen=!!sessionStorage.getItem('zg-curtain'); }catch(e){}
  if(seen){
    intro.classList.add('seen');
    intro.parentNode.removeChild(intro);
    return; /* returning within the session: no curtain, no auto-scroll */
  }
  try{ sessionStorage.setItem('zg-curtain','1'); }catch(e){}

  var done=false;
  function finish(){
    if(done) return; done=true;
    intro.classList.add('done');
    document.documentElement.style.overflow='';
    setTimeout(function(){ if(intro.parentNode) intro.parentNode.removeChild(intro); },380);
    autoScroll();
  }
  document.documentElement.style.overflow='hidden';
  intro.addEventListener('click', finish);
  intro.addEventListener('touchstart', finish, {passive:true});
  document.addEventListener('keydown', function(ev){ if(ev.key==='Escape') finish(); });
  setTimeout(finish, 2350);
})();
