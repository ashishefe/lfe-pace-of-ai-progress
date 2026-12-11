/* The simple versions behind the six tabs. Each one is the full model asked a plainer question. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./model.js'),require('./words.js'),require('./long.js'));else root.STEPS=factory(root.PACE,root.WORDS,root.LONG);})(typeof globalThis!=='undefined'?globalThis:this,function(M,W,L){
'use strict';
const END28=M.toT(Date.UTC(2029,0,1));
/* Tab 1. Two straight lines from the newest model to the end of 2028: one at the pace before October 2025, one at the pace since. */
function lines(){const s=M.fitStep(),k=M.toT(+s.breakDate);return {before:s.before,after:s.after,bend:k,slow:s.index(M.TN)+s.before*(END28-M.TN),fast:s.index(END28),slowAt:t=>s.index(M.TN)+s.before*(t-M.TN),fastAt:s.index};}
/* Tab 2. Ten steps of progress; each round leads to R times as many. R is the paper's equation (1). */
/* bend: how quickly each new test point helps research less than the one before. The paper assumes a straight line, 0. */
const useful=(points,bend)=>bend?(1-Math.exp(-bend*points))/bend:points;
function chain(help,hard,n=9,bend=0){const R=help/hard,rounds=[];
 for(let i=0,v=10,sum=0;i<n;i++){rounds.push(v);const next=R*(bend?useful(sum+v,bend)-useful(sum,bend):v);sum+=v;v=next}
 const state=bend?'fades':Math.abs(R-1)<1e-9?'edge':R>1?'runs':'fades';let total=R<1?10/(1-R):Infinity;
 if(bend){total=10;for(let i=0;i<20000;i++){const t=10+R*useful(total,bend);if(t-total<1e-9)break;total=t}}
 return {R,rounds,state,total};}
const JOBS=['a week','two weeks','a month','two months'];
function ladder(n){return Array.from({length:n/5+1},(_,k)=>({at:5*k,times:2**k,label:JOBS[k]}));}
function linked(help,hard,bend){const a=chain(help,hard),b=chain(help,hard,9,bend),x=W.big(a.total),y=W.big(b.total);
 if(!bend)return a.state==='fades'?`If the line is straight, the 10 extra points become about ${x} in all.`:a.state==='runs'?'If the line is straight, progress snowballs.':'If the line is straight, every round is the same size.';
 if(a.state!=='fades')return `${a.state==='runs'?'The snowball':'The chain'} now runs out, at about ${y} points in all.`;
 return x===y?`The 10 extra points still become about ${y} in all.`:`The 10 extra points become about ${y} in all, down from ${x}.`;}
function guessed(g){const l=lines(),slow=Math.round(l.slow),fast=Math.round(l.fast);
 return g<slow-4?`That is slower than even the old pace, which would give ${slow}.`:g<=slow+4?`That is about what the old pace of 15 points a year would give from here.`:g<fast-5?`That is between the old pace (${slow}) and the recent pace (${fast}).`:g<=fast+5?`That is about what the recent pace of 32 points a year would give.`:g<300?`The recent pace would give ${fast}, so you expect AI to keep speeding up. So do most of the authors’ sums.`:`The recent pace would give ${fast}. You expect AI to speed up enough to get past 300, as it does in most of the authors’ sums.`;}
/* Tab 3. v runs from 0 (harder ideas win easily) to 1 (AI's help wins easily), with a tie at exactly 0.5.
   Underneath it is the paper's lambda, from 1 down to 0.12; beta and the curve are refitted each time. */
const BASE={share:.75,compute:5,staff:2,policy:'none',c:6};
function world(v){const tie=M.tipping()/M.inputGrowth(BASE),lambda=v<=.5?tie**(v*2):tie*(.12/tie)**(v*2-1),p={...BASE,lambda},run=M.run(p),share=run.a/M.tipping(),edge=Math.abs(v-.5)<=.03;let why,verdict;
 if(edge){why='Then AI’s help and harder ideas cancel out. Chips and people explain the whole speed-up.';verdict={tone:'ink',lead:'On the edge.',rest:'A nudge either way decides whether the pace ever settles.'};}
 else if(v>.5){why=`Then chips and people explain only about ${5*Math.round(share*20)}% of the speed-up. AI’s help explains the rest.`;verdict={tone:'run',lead:'Runs away.',rest:`The curve goes vertical in ${W.when(run.infinity)}.`};}
 else{why=`Then chips and people alone would have sped AI up about ${share.toFixed(1)} times as much as we saw. Harder ideas held it back.`;
  verdict={tone:'hold',lead:'No runaway.',rest:run.ceiling>200?'But the pace climbs past 200 points a year before it settles.':`The pace climbs to ${W.big(run.ceiling)} points a year and holds there. Recently it was 32.`};}
 return {v,p,lambda,run,share,edge,why,verdict};}
/* Step 4. The middle setting of the paper's examples (lambda 0.5). grows: compute's share of research rises.
   hard: how much AI improves on the hard tasks, which start as a tenth of research spending; 1 = as much as on the rest. */
const HARD=.1,memo=new Map(),keep=(k,f)=>{if(!memo.has(k))memo.set(k,f());return memo.get(k)};
function takeover(grows,hard){return keep(`t${grows}${hard.toFixed(3)}`,()=>{const slow=grows&&hard<.999,run=L.run({lambda:.5,rising:grows,slow:slow?HARD:0,theta:slow?hard:1},30,900),push=.5*(grows?(slow?hard:1):.75);let verdict;
 if(push>run.beta)verdict={tone:'run',lead:'Runs away.',rest:`The curve goes vertical in ${W.when(L.toDate(run.infinityT))}.`};
 else{const settles=6*.5*(grows?Math.log(5):M.inputGrowth(BASE))/(run.beta-push),now=run.pace(M.TN);let top=0,when=0;for(let t=M.TN;t<9;t+=.02){const g=run.pace(t);if(!Number.isFinite(g)||run.index(t)>850)break;if(g>top){top=g;when=t}}
  const end=settles>200?'':`${Math.round(settles)} points a year`;
  verdict=top>1.15*settles&&top>1.05*now?{tone:'hold',lead:'A surge, then a slowdown.',rest:`The pace peaks near ${Math.round(top)} points a year in ${L.toDate(when).getUTCFullYear()}${end?`, then sinks towards ${Math.round(settles)}`:', then eases'}.`}
   :top>1.15*settles?{tone:'hold',lead:'It slows down.',rest:`The pace sinks towards ${end}.`}
   :{tone:'hold',lead:'No runaway.',rest:end?`The pace climbs to ${end} and holds there.`:'But the pace climbs past 200 points a year before it settles.'};}
 return {run,verdict,hard,grows}})}
/* Step 5. Two brakes from 1 January 2027, tried on the two futures of step 4: AI's part stays the same (no runaway) or grows (a runaway). */
function brakes(ahead,freeze,wait){return keep(`b${ahead}${freeze}${wait}`,()=>{const q={lambda:.5,rising:ahead==='runaway'},run=L.run({...q,policy:freeze?'freeze':'none',wait:wait/12},80,900),months=freeze||wait?(run.hits300T-brakes(ahead,false,0).run.hits300T)*12:0;return {run,months}})}
/* The brakes one on top of the other: the stop first, then the wait. Whole months, so the rows add up to the total. */
function layers(ahead,freeze,wait){const stop=Math.round(brakes(ahead,freeze,0).months),total=Math.round(brakes(ahead,freeze,wait).months);return {stop,more:total-stop,total,alone:Math.round(brakes(ahead,false,wait).months)}}
/* Step 6. Our rough sum, in billions of dollars a year for one lab. 38 is Naam's starting figure (four times Anthropic's research
   spending in the third quarter of 2026). 75% goes on chips, as in the paper's main case; computing power grows 5x a year and staff 2x.
   cheaper: how much more computing a dollar buys each year (Epoch AI: 49% on average since 2023). Pay is held still. */
const CHEAPER=.49,spend=(t,cheaper)=>{const u=t-M.TN;return 38*(.75*(5/(1+cheaper))**u+.25*2**u)};
const RECENT=(l=>M.TN+(300-l.fastAt(M.TN))/l.after)(lines());
/* Naam's own line runs from 38 now to 15,400 when the recent pace reaches 300; it is straight on Naam's log scale. */
const naam=t=>38*(15400/38)**((t-M.TN)/(RECENT-M.TN));
function bill(kind){const t=kind==='recent'?RECENT:takeover(kind==='runaway',1).run.hits300T,low=spend(t,CHEAPER),high=spend(t,0);
 return {t,low,high,say:kind==='runaway'?'This is the runaway from step 4. AI passes 300 so soon that the lab has had little time to grow. Even so, the bill is two to three times what Anthropic sells in a year now.':kind==='steady'?'This is the other future from step 4. The pace climbs, then holds. The bill is six to fifteen times what Anthropic sells in a year now.':'Here AI goes on gaining 32 points a year, with no more speeding up. It takes longest, so the lab has to grow the most.'};}
const SALES=4*16.956;/* Anthropic's sales, July to September 2026, times four */
const money=b=>b<950?`$${Math.round(b/10)*10} billion`:`$${Math.round(b/1000)} trillion`;
const later=m=>m<.5?'no time':m<1.5?'about a month':m<47.5?`about ${Math.round(m)} months`:`about ${m<60?String(Math.round(m/6)/2).replace('.5','½'):Math.round(m/12)} years`;
return {SALES,bill,spend,money,naam,CHEAPER,RECENT,takeover,brakes,layers,later,lines,guessed,chain,useful,ladder,linked,world,END28};
});
