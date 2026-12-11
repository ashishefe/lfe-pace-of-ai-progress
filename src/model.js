/* The model of Section 2 fitted as in Section 3 of Jones et al. (2026).
   g is the pace (index points a year).  d ln g / dt = a + b·g,  a = lambda × input growth.
   Time t is in years since 1 January 2024. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./data.js'));else root.PACE=factory(root.PACE_DATA);})(typeof globalThis!=='undefined'?globalThis:this,function(data){
'use strict';
const YEAR=31557600000,ORIGIN=Date.UTC(2024,0,1);
const toT=ms=>(ms-ORIGIN)/YEAR,toDate=t=>Number.isFinite(t)&&Math.abs(t)<2e5?new Date(ORIGIN+t*YEAR):null;
const T=data.map(d=>toT(Date.parse(d.date+'T00:00:00Z'))),Y=data.map(d=>d.score),N=T.length,T0=T[0],TN=T[N-1];
const POLICY=toT(Date.UTC(2027,0,1)),TINY=1e-9;
const mean=v=>v.reduce((s,x)=>s+x,0)/v.length;

/* Closed form. Starting from pace g0: how far the index has risen, and the pace, after time x. */
const E=(a,x)=>Math.abs(a)<TINY?x:Math.expm1(a*x)/a;
function rise(a,b,g0,x){const e=E(a,x);if(Math.abs(b)<TINY)return g0*e;const z=-b*g0*e;return z<=-1?Infinity:-Math.log1p(z)/b;}
function paceAt(a,b,g0,x){const z=1-b*g0*E(a,x);return z<=0?Infinity:g0*Math.exp(a*x)/z;}
function blowUp(a,b,g0){if(b<=TINY)return Infinity;const e=1/(b*g0);return Math.abs(a)<TINY?e:(1+a*e<=0?Infinity:Math.log1p(a*e)/a);}

/* Least squares on the 18 scores. The level is solved exactly; the rest by damped Gauss–Newton. */
function residuals(a,b,g0){const r=T.map(t=>rise(a,b,g0,t-T0));if(g0<=0||r.some(v=>!Number.isFinite(v)))return null;const level=mean(Y.map((y,i)=>y-r[i]));return {level,e:r.map((v,i)=>v+level-Y[i])};}
const sse=r=>r?r.e.reduce((s,x)=>s+x*x,0):Infinity;
function solve(A,v){const n=v.length,m=A.map((r,i)=>[...r,v[i]]);for(let i=0;i<n;i++){let p=i;for(let k=i+1;k<n;k++)if(Math.abs(m[k][i])>Math.abs(m[p][i]))p=k;[m[i],m[p]]=[m[p],m[i]];for(let k=0;k<n;k++)if(k!==i){const f=m[k][i]/m[i][i];for(let j=i;j<=n;j++)m[k][j]-=f*m[i][j];}}return m.map((r,i)=>r[n]/r[i]);}
function minimise(fn,start){let p=start.slice(),r=fn(p),cost=sse(r),damp=1e-3;const h=p.map(x=>Math.max(1e-6,Math.abs(x)*1e-5));
 for(let k=0;k<200;k++){const J=p.map((_,j)=>{const q=p.slice(),s=p.slice();q[j]+=h[j];s[j]-=h[j];const u=fn(q),w=fn(s);return u&&w?u.e.map((x,i)=>(x-w.e[i])/(2*h[j])):r.e.map(()=>0);});
  const JJ=J.map(x=>J.map(y=>x.reduce((s,v,i)=>s+v*y[i],0))),g=J.map(x=>-x.reduce((s,v,i)=>s+v*r.e[i],0));
  let moved=false;for(let tries=0;tries<25;tries++){const d=solve(JJ.map((row,i)=>row.map((v,j)=>i===j?v*(1+damp)+1e-15:v)),g),q=p.map((x,i)=>x+d[i]),u=fn(q),c=sse(u);if(c<cost){const gain=cost-c;p=q;r=u;cost=c;damp=Math.max(damp/5,1e-12);moved=gain>1e-13;break;}damp*=4;}
  if(!moved)break;}
 return {p,level:r.level,rmse:Math.sqrt(cost/N),miss:mean(r.e.map(Math.abs))};}
const fitGiven=a=>{const f=minimise(([b,g])=>residuals(a,b,g),[0.02-0.04*a,12]);return {a,b:f.p[0],g0:f.p[1],level:f.level,rmse:f.rmse,miss:f.miss};};
let free,step,steady;
function fitFree(){if(!free){const f=minimise(([a,b,g])=>residuals(a,b,g),[.5,0,12]);free={a:f.p[0],b:f.p[1],g0:f.p[2],level:f.level,rmse:f.rmse,miss:f.miss};}return free;}
/* The input growth at which the fitted feedback is exactly zero: the verdict flips here. */
function tipping(){if(steady===undefined){let lo=.3,hi=.7;for(let i=0;i<50;i++){const m=(lo+hi)/2;if(fitGiven(m).b>0)lo=m;else hi=m;}steady=(lo+hi)/2;}return steady;}
function fitStep(){if(step)return step;const at=k=>{const X=T.map(t=>[1,t-T0,Math.max(0,t-k)]),A=[0,1,2].map(i=>[0,1,2].map(j=>X.reduce((s,x)=>s+x[i]*x[j],0))),v=[0,1,2].map(i=>X.reduce((s,x,n)=>s+x[i]*Y[n],0)),c=solve(A,v);return {k,c,cost:X.reduce((s,x,n)=>s+(x[0]*c[0]+x[1]*c[1]+x[2]*c[2]-Y[n])**2,0)};};
 let best=null;for(let k=T[1];k<T[N-2];k+=1/730){const f=at(k);if(!best||f.cost<best.cost)best=f;}
 const [c0,c1,c2]=best.c;step={before:c1,after:c1+c2,breakDate:toDate(best.k),rmse:Math.sqrt(best.cost/N),index:t=>c0+c1*(t-T0)+c2*Math.max(0,t-best.k)};
 step.miss=mean(T.map((t,i)=>Math.abs(step.index(t)-Y[i])));step.hits300=toDate(TN+(300-step.index(TN))/step.after);return step;}

const inputGrowth=p=>p.share*Math.log(p.compute)+(1-p.share)*Math.log(p.staff);
const cache=new Map();
function fit(a){const k=a.toFixed(6);if(!cache.has(k)){if(cache.size>4000)cache.clear();cache.set(k,fitGiven(a));}return cache.get(k);}

/* beta: how fast ideas get harder to find, implied by the fit. It is a residual, so it moves whenever the assumptions about the past do. */
const beta=p=>p.lambda*p.share-(p.c||6)*fit(p.lambda*inputGrowth(p)).b;
/* Fit the past, then run forward. From 1 January 2027 either a policy acts, or p.future replaces the
   inputs and their returns while beta stays at the value the past implied. The pace does not jump that day. */
function run(p){
 const policy=p.policy||'none',a=p.lambda*inputGrowth(p),f=fit(a),{b,g0,level}=f;
 const past={index:t=>level+rise(a,b,g0,t-T0),pace:t=>paceAt(a,b,g0,t-T0)};
 const lift=Y[N-1]-past.index(TN);                     // paths run on from the newest score, as in the paper
 const index0=t=>t<=TN?past.index(t):past.index(t)+lift;
 const gP=past.pace(POLICY),AP=index0(POLICY);
 const jump=policy==='double'?2**p.lambda:policy==='halve'?2**-p.lambda:1,q=p.future,a2=q?q.lambda*inputGrowth(q):policy==='freeze'?0:a,b2=q?b+(q.lambda*q.share-p.lambda*p.share)/(p.c||6):b;
 const acts=(q||policy!=='none')&&Number.isFinite(gP)&&Number.isFinite(AP);
 const index=t=>!acts||t<=POLICY?index0(t):AP+rise(a2,b2,gP*jump,t-POLICY);
 const pace=t=>!acts||t<=POLICY?past.pace(t):paceAt(a2,b2,gP*jump,t-POLICY);
 const explodes=b2>TINY,tInf=!explodes?Infinity:acts?POLICY+blowUp(a2,b2,gP*jump):T0+blowUp(a,b,g0);
 const ceiling=explodes?Infinity:acts&&a2===0?0:Math.abs(b2)<=TINY?Infinity:-a2/b2;
 const out={...f,explodes,infinityT:tInf,infinity:toDate(tInf),ceiling,index,pace,fitted:past.index,now:past.pace(TN)};
 const t300=timeTo(out,300);out.hits300T=t300;out.hits300=toDate(t300);return out;}
/* When a path first reaches a level. */
function timeTo(r,level){let lo=T0,hi=Number.isFinite(r.infinityT)?r.infinityT:TN+1;if(!Number.isFinite(r.infinityT)){let k=0;while(r.index(hi)<level){hi=TN+(hi-TN)*2;if(++k>40)return Infinity;}}for(let i=0;i<80;i++){const m=(lo+hi)/2;if(r.index(m)>=level)hi=m;else lo=m;}return hi;}
/* Where the verdict flips on each dial, holding the others. From 2027 only the push against beta matters. */
function flip(p){if(p.future){const B=beta(p);return {lambda:B/p.future.share,share:B/p.future.lambda,compute:NaN,staff:NaN};}const s=tipping(),lc=Math.log(p.compute),ls=Math.log(p.staff),need=s/p.lambda;
 return {lambda:s/inputGrowth(p),share:lc===ls?NaN:(need-ls)/(lc-ls),compute:p.share>0?Math.exp((need-(1-p.share)*ls)/p.share):NaN,staff:p.share<1?Math.exp((need-p.share*lc)/(1-p.share)):NaN};}
/* Equation (11): the measured acceleration, split into what inputs explain and what is left. */
function split(p){const total=tipping(),inputs=p.lambda*inputGrowth(p);return {total,inputs,feedback:total-inputs};}
/* The three forces on the pace: today, or the day after a policy starts. c = index points per log point of ability. */
function forces(p,c){p={...p,c};const r=run(p),q=p.future,policy=p.policy||'none',pace=!q&&policy==='none'?r.now:r.pace(POLICY+1e-9),a=q?q.lambda*inputGrowth(q):policy==='freeze'?0:r.a;
 const gQ=pace/c,push=q?q.lambda*q.share:p.lambda*p.share,pull=beta(p);
 return {inputs:a,better:push*gQ,harder:-pull*gQ,net:a+(push-pull)*gQ,push,pull,ratio:pull>0?push/pull:Infinity,gQ,pace};}
return {run,beta,fitFree,fitStep,tipping,flip,split,forces,timeTo,inputGrowth,toDate,toT,POLICY,T,Y,T0,TN};
});
