/* Notes whose underline is the picture, folded up. Click the words: the marks under them travel into
   the note and become the drawing. Close it: they go home. Reusable: NOTES.add(button, {height, draw,
   words, ready, closed}). draw(t, home, w) returns SVG for t from 0 (under the words) to 1 (in place). */
(function(root,make){root.NOTES=make()})(typeof self==='undefined'?this:self,function(){'use strict';
const ease=t=>1-(1-t)**3,clamp=t=>Math.min(1,Math.max(0,t)),mix=(a,b,t)=>a+(b-a)*t;
/* part(t,a,b): how far along is a movement that runs only between a and b of the whole? */
const part=(t,a,b)=>ease(clamp((t-a)/(b-a)));
let open=null,count=0;
function add(btn,spec){const id='note'+(++count),card=document.createElement('div');
 card.className='card';card.id=id;card.hidden=true;card.setAttribute('role','group');card.setAttribute('aria-label','About “'+btn.textContent+'”');
 card.innerHTML=`<div class="sheet"></div><svg class="marks" height="${spec.height}" aria-hidden="true"></svg><div class="words">${spec.words}</div>`;
 const para=btn.closest('p');para.after(card);btn.setAttribute('aria-expanded','false');btn.setAttribute('aria-controls',id);
 const svg=card.querySelector('svg'),n={btn,card,t:0,frame:0};let home,w,full;
 n.paint=()=>{svg.innerHTML=spec.draw(n.t,home,w);card.style.height=n.t<1?full*part(n.t,0,.6)+'px':'';card.querySelector('.sheet').style.opacity=part(n.t,.1,.5);card.querySelector('.words').style.opacity=part(n.t,.55,1)};
 /* The card sits after the paragraph and the page opens to make room, so it never covers anything. */
 function place(){card.style.height='';full=card.offsetHeight;const b=btn.getBoundingClientRect(),s=svg.getBoundingClientRect();w=s.width;svg.setAttribute('viewBox',`0 0 ${w} ${spec.height}`);home={x:b.left-s.left,y:b.bottom-s.top,w:b.width}}
 function move(to,ms,done){cancelAnimationFrame(n.frame);const from=n.t,still=document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(still||!ms){n.t=to;n.paint();done&&done();return}
  let t0;const step=now=>{t0??=now;const k=clamp((now-t0)/ms);n.t=mix(from,to,k);n.paint();if(k<1)n.frame=requestAnimationFrame(step);else done&&done()};n.frame=requestAnimationFrame(step)}
 n.open=()=>{if(open&&open!==n)open.close(true);open=n;card.hidden=false;place();btn.setAttribute('aria-expanded','true');if(spec.ready){spec.ready(card,n);place()}move(1,750)};
 n.close=fast=>{if(open===n)open=null;btn.setAttribute('aria-expanded','false');btn.classList.add('closing');spec.closed&&spec.closed(card);move(0,fast?0:380,()=>{card.hidden=true;btn.classList.remove('closing')})};
 btn.addEventListener('click',()=>open===n?n.close():n.open());
 return n;}
/* A click elsewhere closes it. Sliders and charts are spared, so readers can play while it is open. */
document.addEventListener('click',e=>{if(open&&!open.card.contains(e.target)&&!open.btn.contains(e.target)&&!e.target.closest('input,label,.chart'))open.close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open){const b=open.btn;open.close();b.focus({preventScroll:true})}});
let width=innerWidth;addEventListener('resize',()=>{if(innerWidth!==width){width=innerWidth;open&&open.close(true)}});
return {add,part,mix,closeAll:()=>open&&open.close(true)};
});
