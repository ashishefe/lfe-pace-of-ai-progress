(function(){'use strict';
const M=PACE,$=s=>document.querySelector(s),START={lambda:.5,share:.75,compute:5,staff:2,policy:'none',c:6};
let p={...START},pinned=null;
const {when,short,late,big,f2}=WORDS,signed=x=>(x>=0?'+':'−')+Math.abs(x).toFixed(2);
const DIALS=[
 {k:'lambda',name:'Assumed returns to research (λ)',later:'Returns to research (λ)',min:.05,max:1,step:.01,show:v=>f2(v),say:v=>`Doubling all research inputs lifts the pace by ${Math.round((2**v-1)*100)}%.`},
 {k:'compute',name:'Assumed compute growth',later:'Compute growth',min:1,max:15,step:.1,show:v=>`×${+v.toFixed(1)} a year`,say:()=>'The paper uses ×5.'},
 {k:'staff',name:'Assumed staff growth',later:'Staff growth',min:1,max:6,step:.1,show:v=>`×${+v.toFixed(1)} a year`,say:()=>'The paper uses ×2.'},
 {k:'share',name:'Assumed compute share (s_K)',later:'Compute’s share (s_K)',min:.3,max:1,step:.01,show:v=>Math.round(v*100)+'%',say:()=>'The paper’s main value is 75%. It tries 50% to 100%.'}];
$('#dials').innerHTML=`<fieldset class="seg ask"><legend>What the dials ask</legend><div id="ask"><button type="button" data-v="past">What if we misjudged the past?</button><button type="button" data-v="future">What if it changes in 2027?</button></div><p class="small" id="ask-note"></p></fieldset><p class="key"><i style="background:var(--brick-t)"></i>runs away <i style="background:var(--blue-t)"></i>levels off</p>`+DIALS.map(d=>`<div class="dial"><label for="d-${d.k}"><span id="n-${d.k}"></span><output id="o-${d.k}" for="d-${d.k}"></output></label><input type="range" id="d-${d.k}" min="${d.min}" max="${d.max}" step="${d.step}"><p id="s-${d.k}"></p></div>${d.k==='lambda'?'<p id="beta"></p>':''}`).join('')+`<fieldset class="seg" id="lab"><legend>On 1 January 2027, the lab</legend><div id="policy">${[['none','carries on'],['freeze','freezes its inputs'],['double','doubles them once'],['halve','halves them once']].map(([v,t])=>`<button type="button" data-v="${v}">${t}</button>`).join('')}</div></fieldset>`;
$('#cs').innerHTML=[4,6,8].map(v=>`<button type="button" data-v="${v}">${v}</button>`).join('');

/* Shade each dial by what the verdict would be there. */
function track(d){const at=v=>p.future?M.run({...p,future:{...p.future,[d.k]:v}}).explodes:M.split({...p,[d.k]:v}).feedback>0,left=at(d.min),right=at(d.max),col=x=>x?'var(--brick-t)':'var(--blue-t)';
 if(left===right)return `linear-gradient(${col(left)},${col(left)})`;
 const q=((M.flip(p)[d.k]-d.min)/(d.max-d.min)),pos=`calc(11px + ${q.toFixed(4)}*(100% - 22px))`;
 return `linear-gradient(90deg,${col(left)} ${pos},var(--ink) ${pos},var(--ink) calc(${pos} + 2px),${col(right)} calc(${pos} + 2px))`;}

let telling;
function verdict(){const v=WORDS.verdict(p);$('#verdict').innerHTML=`<span class="${v.tone}">${v.lead}</span> ${v.rest}`;$('#verdict2').textContent=v.sub;
 clearTimeout(telling);telling=setTimeout(()=>$('#say').textContent=`${v.lead} ${v.rest} ${v.sub}`,700);}

const X0=2024,X1=2032;
function frame(el,h,yMin,yMax,ticks,label){const w=Math.max(280,el.clientWidth),L=40,R=8,T=10,B=24,x=t=>L+(t/(X1-X0))*(w-L-R),y=v=>T+(yMax-v)/(yMax-yMin)*(h-T-B);
 let s='';for(const v of ticks)s+=`<line x1="${L}" x2="${w-R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--hair)"/><text x="${L-7}" y="${y(v)+5}" text-anchor="end">${v}</text>`;
 const gap=w<480?2:1;for(let Y=X0;Y<=X1;Y+=gap)s+=`<line x1="${x(Y-X0)}" x2="${x(Y-X0)}" y1="${h-B}" y2="${h-B+5}" stroke="var(--muted)"/><text x="${x(Y-X0)}" y="${h-5}" text-anchor="${Y===X1?'end':'middle'}">${Y}</text>`;
 return {w,h,x,y,L,R,T,B,yMin,yMax,s,end:body=>{el.innerHTML=`<svg viewBox="0 0 ${w} ${h}" height="${h}" role="img" aria-label="${label}">${s}${body}</svg>`}};}
/* Draw a path until it leaves the top of the chart. */
function path(fr,fn,a,b){let d='',prev=null;const n=260;for(let i=0;i<=n;i++){const t=a+(b-a)*i/n,v=fn(t);if(v>fr.yMax){if(prev){let lo=prev,hi=t;for(let k=0;k<30;k++){const m=(lo+hi)/2;if(fn(m)>fr.yMax)hi=m;else lo=m}d+=`L${fr.x(lo).toFixed(1)} ${fr.y(Math.min(fr.yMax,fn(lo))).toFixed(1)}`;return {d,exit:lo}}return {d:'',exit:a}}d+=(d?'L':'M')+fr.x(t).toFixed(1)+' '+fr.y(v).toFixed(1);prev=t}return {d,exit:null};}
const line=(d,st)=>`<path d="${d}" fill="none" ${st}/>`;

function charts(r,plain){const col=r.explodes?'var(--brick)':'var(--blue)',END=X1-X0,phone=innerWidth<720,step=M.fitStep();
 const inf=r.infinityT,showInf=fr=>r.explodes&&inf<END?`<line x1="${fr.x(inf)}" x2="${fr.x(inf)}" y1="${fr.T}" y2="${fr.h-fr.B}" stroke="var(--brick)" stroke-dasharray="1 5" stroke-linecap="round" stroke-width="2"/>`:'';
 const moved=p.future?WORDS.changed(p):p.policy!=='none',was=plain.explodes?'var(--brick)':'var(--blue)',policyLine=fr=>!moved&&!p.future?'':`<line x1="${fr.x(M.POLICY)}" x2="${fr.x(M.POLICY)}" y1="${fr.T}" y2="${fr.h-fr.B}" stroke="var(--muted)"/>`;
 let fr=frame($('#c-index'),phone?290:345,100,400,[100,150,200,250,300,350,400],`Index from 2024 to 2032. ${$('#verdict').textContent} ${$('#verdict2').textContent}`),b='';
 b+=`<line x1="${fr.L}" x2="${fr.w-fr.R}" y1="${fr.y(300)}" y2="${fr.y(300)}" stroke="var(--muted)"/><text class="halo" x="${fr.L+6}" y="${fr.y(300)-7}">300${phone?'':', the paper’s benchmark'}</text>`;
 b+=showInf(fr)+policyLine(fr);
 b+=line(path(fr,step.index,M.T0,END).d,'stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="6 5"');
 b+=`<text class="halo" x="${fr.x(END)-2}" y="${r.index(END)<step.index(END)+12?fr.y(step.index(END))-10:fr.y(step.index(END-(phone?60:165)/((fr.w-fr.L-fr.R)/END)))+17}" text-anchor="end">${phone?'one step':'One step in October 2025'}</text>`;
 if(pinned)b+=line(path(fr,pinned.index,M.T0,END).d,'stroke="var(--ink)" stroke-opacity=".38" stroke-width="3"');
 if(moved)b+=line(path(fr,plain.index,M.POLICY,END).d,`stroke="${was}" stroke-width="2" stroke-opacity=".4"`);
 b+=line(path(fr,r.fitted,M.T0,M.TN).d,`stroke="${col}" stroke-width="2"`)+line(path(fr,r.index,M.TN+1e-6,END).d,`stroke="${col}" stroke-width="3.5"`);
 if(r.hits300T<END)b+=`<circle cx="${fr.x(r.hits300T)}" cy="${fr.y(300)}" r="6" fill="var(--paper)" stroke="${col}" stroke-width="3"/><text class="halo ${r.explodes?'run':'hold'}" x="${fr.x(r.hits300T)-11}" y="${fr.y(300)-9}" text-anchor="end">${short(r.hits300)}</text>`;
 if(r.explodes&&inf<END)b+=`<text class="halo run" x="${fr.x(inf)+(fr.x(inf)>fr.w-(phone?82:120)?-7:7)}" y="${fr.T+14}" text-anchor="${fr.x(inf)>fr.w-(phone?82:120)?'end':'start'}">${phone?'∞':'infinity,'} ${short(r.infinity)}</text>`;
 b+=PACE_DATA.map((d,i)=>`<circle class="dot" data-i="${i}" cx="${fr.x(M.T[i])}" cy="${fr.y(d.score)}" r="4" fill="var(--ink)"/>`).join('')+PACE_DATA.map((d,i)=>`<circle class="hit" data-i="${i}" cx="${fr.x(M.T[i])}" cy="${fr.y(d.score)}" r="9" fill="transparent"/>`).join('');
 fr.end(b);
 fr=frame($('#c-pace'),phone?200:215,0,120,[0,40,80,120],'Pace in index points a year, 2024 to 2032.');b=showInf(fr)+policyLine(fr);
 b+=line(path(fr,t=>t<M.toT(+step.breakDate)?step.before:step.after,M.T0,END).d,'stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="6 5"');
 if(pinned)b+=line(path(fr,pinned.pace,M.T0,END).d,'stroke="var(--ink)" stroke-opacity=".38" stroke-width="3"');
 if(moved)b+=line(path(fr,plain.pace,M.POLICY,END).d,`stroke="${was}" stroke-width="2" stroke-opacity=".4"`);
 if(!r.explodes&&r.ceiling>0&&r.ceiling<=116)b+=`<line x1="${fr.x(M.TN)}" x2="${fr.w-fr.R}" y1="${fr.y(r.ceiling)}" y2="${fr.y(r.ceiling)}" stroke="var(--blue)" stroke-width="1.5" stroke-dasharray="2 4"/><text class="halo hold" x="${fr.w-fr.R}" y="${fr.y(r.ceiling)-(r.pace(M.POLICY+1e-9)>r.ceiling?16:7)}" text-anchor="end">${r.pace(M.POLICY+1e-9)>r.ceiling?'heading for':'ceiling,'} ${big(r.ceiling)}</text>`;
 b+=line(path(fr,r.pace,M.T0,END).d,`stroke="${col}" stroke-width="3.5"`);
 b+=`<circle cx="${fr.x(M.TN)}" cy="${fr.y(plain.now)}" r="4.5" fill="var(--ink)"/><text class="halo ink" x="${fr.x(M.TN)-9}" y="${fr.y(plain.now)-9}" text-anchor="end">${phone?'curve now':'this curve now'}, ${Math.round(plain.now)}</text>`;
 fr.end(b);}

function splitView(){const s=M.split(p),n=WORDS.splitNumbers(p),el=$('#split'),w=Math.max(260,el.clientWidth),max=Math.max(1.5,s.inputs*1.04),x=v=>v/max*(w-4)+2,pos=s.feedback>0,a=x(s.inputs),t=x(s.total);
 let b=`<rect x="${x(0)}" y="26" width="${Math.max(0,a-x(0))}" height="26" fill="var(--blue)"/>`;
 b+=pos?`<rect x="${a}" y="26" width="${t-a}" height="26" fill="var(--brick)"/>`:`<rect x="${t}" y="58" width="${a-t}" height="14" fill="var(--brick)"/>`;
 b+=`<line x1="${t}" x2="${t}" y1="18" y2="78" stroke="var(--ink)" stroke-width="2"/><text class="ink" x="${t}" y="13" text-anchor="middle">0.48, the speed-up</text>`;
 el.innerHTML=`<svg viewBox="0 0 ${w} 82" width="100%" height="82" role="img" aria-label="Inputs explain ${n.inputs} of ${n.total}; feedback is ${n.feedback}">${b}</svg><p class="sum">${n.total} = <span class="hold">${n.inputs} from inputs</span> ${+n.feedback>=0?'+':'−'} <span class="run">${f2(Math.abs(n.feedback))} ${+n.feedback>=0?'feedback':'drag'}</span></p><p class="small">${WORDS.splitNote(p)}</p>`;}

function forcesView(){const f=M.forces(p,p.c),today=!p.future&&p.policy==='none',el=$('#forces'),w=Math.max(260,el.clientWidth),rows=[['More inputs',f.inputs,'var(--blue)'],['Better AI',f.better,'var(--brick)'],[f.pull<0?'Easier ideas':'Harder ideas',f.harder,'var(--muted)'],['Net',f.net,'var(--ink)']],max=Math.max(1,...rows.map(r=>Math.abs(r[1]))),mid=92+(w-92)/2-20,half=(w-92)/2-30,x=v=>mid+v/max*half;
 $('#forces-h').textContent=today?'What acts on the pace today':'What acts on the pace on 2 January 2027';
 el.innerHTML=`<svg viewBox="0 0 ${w} 128" width="100%" height="128" role="img" aria-label="${rows.map(r=>r[0]+' '+signed(r[1])).join(', ')}">`+rows.map(([n,v,col],i)=>{const y=i*32+2,l=Math.min(x(0),x(v));return `<text class="ink" x="0" y="${y+18}">${n}</text><rect x="${l}" y="${y+3}" width="${Math.max(1.5,Math.abs(x(v)-x(0)))}" height="20" fill="${col}"/><text class="ink" x="${w}" y="${y+18}" text-anchor="end" style="font-variant-numeric:lining-nums tabular-nums">${signed(v)}</text>`}).join('')+`<line x1="${mid}" x2="${mid}" y1="0" y2="126" stroke="var(--hair)"/></svg><p class="small">${WORDS.ratioNote(p,p.c)} The net is the speed-up ${today?'today':'that day'}; 0.48 is the average since 2024.</p>`;}

const ASK={past:'The page refits the curve to the 18 scores each time, then assumes the same conditions carry on.',future:'The past stays as fitted. Each dial changes one thing from 1 January 2027. We assume the pace does not jump that day.'};
function draw(){const r=M.run(p),plain=M.run({...p,policy:'none',future:undefined}),q=p.future||p,mode=p.future?'future':'past';
 document.querySelectorAll('#ask button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===mode));$('#ask-note').textContent=ASK[mode];$('#lab').hidden=!!p.future;$('#beta').innerHTML=WORDS.betaNote(p).replace(/(β = )?−?\d\.\d\d/,'<strong>$&</strong>');
 $('#split-h').textContent=p.future?'Where the past speed-up came from':'Where the speed-up comes from';
 $('#c-note').textContent=p.future?'Here c can change the verdict, because it sets how hard ideas are to find.':'This dial resizes two of the bars, and β with them. The net and the verdict stay the same.';
 for(const d of DIALS){const i=$('#d-'+d.k);i.value=q[d.k];$('#n-'+d.k).innerHTML=(p.future?d.later:d.name).replace('s_K','s<sub>K</sub>');i.style.setProperty('--track',track(d));i.setAttribute('aria-valuetext',d.show(q[d.k]));$('#o-'+d.k).textContent=d.show(q[d.k]);$('#s-'+d.k).textContent=p.future?`${d.show(p[d.k])} until 2027.`:d.say(p[d.k]);}
 document.querySelectorAll('#policy button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===p.policy));document.querySelectorAll('#cs button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===p.c));
 $('#pin').textContent=pinned?'Drop the grey curve':'Keep this curve to compare';
 verdict();charts(r,plain);splitView();forcesView();}
const set=(q,pin)=>{p={...START,...q};pinned=pin?M.run({...START,...pin}):null;draw();$('.bench').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})};

const fourOf=x=>({lambda:x.lambda,share:x.share,compute:x.compute,staff:x.staff}),B={...START},L=x=>M.run({...B,...x}),flip=M.flip(B),flipK=M.flip({...B,lambda:.25}).compute,yrs=(a,b)=>(a-b).toFixed(1);
const J=L({lambda:.5,policy:'double'}),K=L({lambda:.5});
const TRIES=[
 {q:'Four settings of λ: 0.1, 0.25, 0.5 and 1. Which one best matches the past?',b:'Set λ to 0.1 and keep λ = 1 in grey',go:()=>set({lambda:.1},{lambda:1}),a:()=>`They are hard to tell apart. In that order, they miss the scores by ${[.1,.25,.5,1].map(l=>f2(L({lambda:l}).miss)).join(', ')} points on average. Yet the first reaches infinity in ${when(L({lambda:.1}).infinity)}, and the last settles at ${big(L({lambda:1}).ceiling)} points a year. Score them by root-mean-square, as the paper does, and the order changes. The scores leave λ open, and the choice of λ changes the future.`},
 {q:'Slide λ down from 1. Where does the verdict flip, and why does assuming weaker returns bring the runaway?',b:'Set λ to 1',go:()=>set({lambda:1}),a:()=>`It flips at about ${f2(flip.lambda)}. The speed-up is fixed at 0.48. When returns are weak, adding compute and people explains little of it, so feedback has to explain the rest. Lower returns do not cause the runaway: they change what we must believe about the past.`},
 {q:'Now suppose returns to research really do halve, on 1 January 2027, and nothing else changes. Does the index reach 300 sooner or later?',b:'Halve λ from 2027',go:()=>set({future:{...fourOf(START),lambda:.25}}),a:()=>`Later: ${when(L({future:{...fourOf(START),lambda:.25}}).hits300)} instead of ${when(K.hits300)}. Neither path runs away. The pace falls towards ${big(L({future:{...fourOf(START),lambda:.25}}).ceiling)} points a year, where it was heading for ${big(K.ceiling)}. Now ask the other question. If returns had been 0.25 all along, the curve would reach infinity in ${when(L({lambda:.25}).infinity)}, because β has to drop from ${f2(M.beta(B))} to ${f2(M.beta({...B,lambda:.25}))} to fit the same past.`},
 {q:'Suppose the authors undercounted: compute really grew faster than five times a year. Does a runaway become more likely, or less?',b:'Set λ to 0.25, then raise compute',go:()=>set({lambda:.25},{lambda:.25}),a:()=>`Less likely. Faster-growing inputs explain more of the 0.48, which leaves less for feedback. At λ = 0.25 the runaway disappears once compute grows about ${flipK.toFixed(0)} times a year. Solow’s residual shrinks the same way when you find capital growth you had missed.`},
 {q:'The lab freezes its compute and staff for good. Does that stop a runaway?',b:'Set λ to 0.25 and freeze',go:()=>set({lambda:.25,policy:'freeze'}),a:()=>`No. At λ = 0.25, infinity moves from ${when(L({lambda:.25}).infinity)} to ${when(L({lambda:.25,policy:'freeze'}).infinity)}. The freeze removes new inputs and leaves the feedback alone. Now set λ to 0.5: there the same freeze makes the pace fade, and 300 arrives ${yrs(L({lambda:.5,policy:'freeze'}).hits300T,K.hits300T)} years later.`},
 {q:'One night the lab doubles its compute and staff, once. Where does the pace settle?',b:'Set λ to 0.5 and double once',go:()=>set({lambda:.5,policy:'double'}),a:()=>`At the same ceiling of ${big(K.ceiling)}. The pace jumps at once, then climbs to where it was heading anyway. The index ends up higher for good, so 300 arrives ${Math.round((K.hits300T-J.hits300T)*12)} months sooner. Growth economists call this a level effect.`}];
$('#tries').innerHTML=TRIES.map((t,i)=>`<li><p>${t.q}</p><button type="button" data-try="${i}">${t.b}</button><details><summary>What happens, and why</summary><p>${t.a()}</p></details></li>`).join('');
const st=M.fitStep(),N={accel:Math.round((Math.exp(+M.tipping().toFixed(2))-1)*100),stepMiss:f2(st.miss),freeMiss:f2(M.fitFree().miss),step300:when(st.hits300)};
document.querySelectorAll('[data-n]').forEach(e=>e.textContent=N[e.dataset.n]);

$('#dials').addEventListener('input',e=>{const k=e.target.id.slice(2);if(k in p){(p.future||p)[k]=+e.target.value;draw()}});
$('#ask').addEventListener('click',e=>{const v=e.target.dataset.v;if(v==='past'&&p.future)p={...p,future:undefined};if(v==='future'&&!p.future)p={...p,policy:'none',future:{lambda:p.lambda,share:p.share,compute:p.compute,staff:p.staff}};if(v)draw()});
$('#policy').addEventListener('click',e=>{if(e.target.dataset.v){p.policy=e.target.dataset.v;draw()}});
$('#cs').addEventListener('click',e=>{if(e.target.dataset.v){p.c=+e.target.dataset.v;draw()}});
$('#pin').addEventListener('click',()=>{pinned=pinned?null:M.run(p);draw()});$('#reset').addEventListener('click',()=>{p={...START};pinned=null;draw()});
$('#tries').addEventListener('click',e=>{const i=e.target.dataset.try;if(i!==undefined)TRIES[i].go()});
$('#theme')?.addEventListener('click',()=>{const r=document.documentElement;r.dataset.theme=r.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('lfe-theme',r.dataset.theme)}catch(e){}});
const tip=$('#tip'),show=e=>{const i=e.target.dataset&&e.target.dataset.i;if(i===undefined){tip.hidden=true;return}const d=PACE_DATA[i],dt=new Date(d.date);tip.textContent=`${d.name}: ${Math.round(d.score)}. Released inside Anthropic in ${when(dt)}.`;tip.hidden=false;const w=tip.offsetWidth;tip.style.left=Math.min(innerWidth-w-8,e.clientX+12)+'px';tip.style.top=(e.clientY+14)+'px'};
$('#c-index').addEventListener('pointermove',show);$('#c-index').addEventListener('pointerdown',show);$('#c-index').addEventListener('pointerleave',()=>tip.hidden=true);
let W=0;new ResizeObserver(()=>{const w=$('#c-index').clientWidth;if(w!==W){W=w;draw()}}).observe($('#c-index'));
$('#scores').innerHTML=PACE_DATA.map(d=>`<tr><td>${d.name}</td><td>${short(new Date(d.date))}</td><td>${Math.round(d.score)}</td></tr>`).join('');
draw();window.PACE_STATE=()=>({...p});
})();
