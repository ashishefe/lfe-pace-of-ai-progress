/* Sections 4 to 6 of Jones et al. (2026): compute's share of research can rise, some tasks can lag, labs can
   freeze, cut or wait. x = log ability since 21 April 2026 (index points / c). The pace is
     g = g* · R^lambda · exp(-beta·x),
   and R, the research input, is worked out from ability, compute and staff on each date (equations 2, 4, 25 to 31). */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./model.js'));else root.LONG=factory(root.PACE);})(typeof globalThis!=='undefined'?globalThis:this,function(M){
'use strict';
const {T,Y,T0,TN,toT,toDate,POLICY}=M,BASE=toT(Date.UTC(2026,3,21)),GK=Math.log(5),GL=Math.log(2),SIGMA=1.1,TASK=.5;
/* Compute and staff on a date, in logs since April 2026, under each way of slowing down. */
function inputs(t,p){const u=Math.min(t,POLICY)-BASE;let k=GK*u,l=GL*u;if(t>POLICY){const v=t-POLICY,w=p.policy;
 if(w==='freeze'){}else if(w==='cut'||w==='shrink'){const d=Math.LN2-(w==='shrink'?v*Math.log(1-p.decline):0);k-=d;l-=d}else{k+=GK*v;l+=GL*v}}return [k,l];}
/* Log research input. No slow tasks: one CES (or Cobb–Douglas when the share is held still). */
function research(x,k,l,p){const s=p.share;if(!p.rising)return s*(x+k)+(1-s)*l;
 if(!p.slow){const r=1-1/(p.sigma||SIGMA),a=r*(x+k)+Math.log(s),b=r*l+Math.log(1-s),m=Math.max(a,b);return (m+Math.log(Math.exp(a-m)+Math.exp(b-m)))/r;}
 /* Two groups of tasks. Find the relative price of compute that clears the market, then R = spending / unit cost. */
 const e=SIGMA-1,h=1-TASK,pi=p.slow,th=[p.theta,(1-pi*p.theta)/(1-pi)],K0=Math.log(s/(1-s))*SIGMA/e,kl=k+K0-l;
 const at=z=>{/* z = ln(r/w) */const c=th.map(v=>{const y=e*(v*x-z),m=Math.max(0,y);return {share:1/(1+Math.exp(-y)),lp:-(m+Math.log(Math.exp(y-m)+Math.exp(-m)))/e}}),
   w=[pi,1-pi].map((q,j)=>Math.log(q)+h*c[j].lp),m=Math.max(...w),sum=m+Math.log(w.reduce((a,v)=>a+Math.exp(v-m),0)),sk=w.reduce((a,v,j)=>a+Math.exp(v-sum)*c[j].share,0),sl=w.reduce((a,v,j)=>a+Math.exp(v-sum)*(1-c[j].share),0);return {gap:Math.log(sk/sl)-z-kl,lp:sum/h};};
 let lo=-400,hi=400;for(let i=0;i<60;i++){const m=(lo+hi)/2;if(at(m).gap>0)lo=m;else hi=m;}const z=(lo+hi)/2,m=Math.max(z+kl,0);return m+Math.log(Math.exp(z+kl-m)+Math.exp(-m))+l-at(z).lp;}
let zeroCache=new Map();const zero=p=>{if(!p.slow||!p.rising)return 0;const k=[p.share,p.slow,p.theta].join();if(!zeroCache.has(k))zeroCache.set(k,research(0,0,0,p));return zeroCache.get(k);};
const speed=(x,used,t,p,f)=>{const [k,l]=inputs(t,p);return Math.exp(Math.min(60,f.lg+p.lambda*(research(used,k,l,p)-zero(p))-f.beta*x))/p.c;};
function rk(x,t,h,p,f){const a=speed(x,x,t,p,f),b=speed(x+h*a/2,x+h*a/2,t+h/2,p,f),c=speed(x+h*b/2,x+h*b/2,t+h/2,p,f),d=speed(x+h*c,x+h*c,t+h,p,f);return x+h*(a+2*b+2*c+d)/6;}
/* Fit the past: pace on 21 April 2026, beta and the level, by least squares on the 18 scores. */
const fits=new Map(),PAST={policy:'none'};
function past(p,f){const out=new Array(T.length);let x=0,t=BASE;for(let i=T.length-1;i>=0;i--)if(T[i]<BASE){const n=Math.max(1,Math.ceil((t-T[i])/.05)),h=(T[i]-t)/n;for(let j=0;j<n;j++){x=rk(x,t,h,p,f);t+=h}out[i]=x}
 x=0;t=BASE;for(let i=0;i<T.length;i++)if(T[i]>=BASE){const n=Math.max(1,Math.ceil((T[i]-t)/.02)),h=(T[i]-t)/n;for(let j=0;j<n;j++){x=rk(x,t,h,p,f);t+=h}out[i]=x}return out.map(v=>v*p.c);}
function fit(q){const p={...q,...PAST,slow:0},key=[p.lambda.toFixed(5),p.share,p.c,!!p.rising,p.sigma||SIGMA].join();if(fits.has(key))return fits.get(key);
 const res=v=>{const y=past(p,{lg:v[0],beta:v[1]});if(y.some(z=>!Number.isFinite(z)))return null;const level=Y.reduce((a,z,i)=>a+z-y[i],0)/Y.length;return {level,e:y.map((z,i)=>z+level-Y[i])}},cost=r=>r?r.e.reduce((a,z)=>a+z*z,0):Infinity;
 let v=[Math.log(26),p.lambda*p.share],r=res(v),c=cost(r),damp=1e-3;for(let it=0;it<60;it++){const J=[0,1].map(j=>{const a=v.slice(),b=v.slice();a[j]+=1e-5;b[j]-=1e-5;const A=res(a),B=res(b);return A.e.map((z,i)=>(z-B.e[i])/2e-5)}),H=J.map(a=>J.map(b=>a.reduce((s,z,i)=>s+z*b[i],0))),g=J.map(a=>-a.reduce((s,z,i)=>s+z*r.e[i],0));
  let ok=false;for(let k=0;k<20;k++){const a=H[0][0]*(1+damp),d=H[1][1]*(1+damp),b=H[0][1],D=a*d-b*b,n=[v[0]+(g[0]*d-b*g[1])/D,v[1]+(a*g[1]-b*g[0])/D],u=res(n),cu=cost(u);if(cu<c){ok=c-cu>1e-12;v=n;r=u;c=cu;damp/=5;break}damp*=4}if(!ok)break}
 const out={lg:v[0],beta:v[1],level:r.level,rmse:Math.sqrt(c/Y.length),b0:(p.lambda*p.share-v[1])/p.c};fits.set(key,out);return out;}
/* Run forward to `end`, or to the cap. Returns the path as [time, index] pairs. */
function run(q,end=12,cap=3000){const p={c:6,share:.75,lambda:.5,rising:true,policy:'none',slow:0,...q},f=fit(p),wait=p.policy==='wait'||p.wait?p.wait||0:0,fromFit=p.fromFit;
 const t=[BASE],x=[0];for(const h=-.05;t[0]>T0-.02;){x.unshift(rk(x[0],t[0],h,p,f));t.unshift(t[0]+h)}let i=t.length-1;const find=z=>{let a=0,b=t.length-1;while(b-a>1){const m=(a+b)>>1;if(t[m]<=z)a=m;else b=m}return t[b]===t[a]?x[a]:x[a]+(x[b]-x[a])*(z-t[a])/(t[b]-t[a])};
 let inf=Infinity;while(t[i]<end){const late=wait&&t[i]>=POLICY-1e-12,g=speed(x[i],late?find(Math.max(POLICY,t[i]-wait)):x[i],t[i],p,f);let h=Math.min(1/120,.03/Math.max(g,1e-9)*1);const land=t[i]<POLICY&&t[i]+h>=POLICY-1e-9;if(land)h=POLICY-t[i];if(t[i]>=POLICY&&t[i]-POLICY>6)h=Math.min(Math.max(h,Math.min(.2,.03/Math.max(g,1e-9))),.2);
  let n;if(late){h=Math.min(h,wait/4);const U=z=>find(Math.min(Math.max(POLICY,z-wait),t[i])),a=speed(x[i],U(t[i]),t[i],p,f),b=speed(x[i]+h*a/2,U(t[i]+h/2),t[i]+h/2,p,f),d=speed(x[i]+h*b/2,U(t[i]+h/2),t[i]+h/2,p,f),e=speed(x[i]+h*d,U(t[i]+h),t[i]+h,p,f);n=x[i]+h*(a+2*b+2*d+e)/6}else n=rk(x[i],t[i],h,p,f);
  t.push(land?POLICY:t[i]+h);x.push(n);i++;if(f.level+p.c*n>cap){const G=speed(n,n,t[i],p,f),up=p.lambda*(p.rising?(p.slow?p.theta:1):p.share)-f.beta;if(!wait&&up>0)inf=t[i]+1/(G*up);break}}
 /* Paths run on from the newest score, as in the paper's Figure 2, unless told to stay on the fit. */
 const raw=z=>f.level+p.c*find(z),lift=fromFit?0:Y[Y.length-1]-raw(TN),index=z=>z>t[i]?(x[i]*p.c+f.level>cap?Infinity:raw(t[i])+lift):raw(z)+lift;
 const reach=v=>{let a=0,b=t.length-1;if(index(t[0])>=v)return t[0];if(f.level+p.c*x[b]+lift<v)return Infinity;while(b-a>1){const m=(a+b)>>1;if(f.level+p.c*x[m]+lift>=v)b=m;else a=m}const ya=f.level+p.c*x[a]+lift,yb=f.level+p.c*x[b]+lift;return t[a]+(v-ya)/(yb-ya)*(t[b]-t[a])};
 const pace=z=>(index(z+.01)-index(z-.01))/.02,share=z=>{const [k,l]=inputs(z,p);if(!p.rising)return p.share;const o=Math.log(p.share/(1-p.share))+(1-1/(p.sigma||SIGMA))*(find(z)+k-l);return 1/(1+Math.exp(-o))};
 return {p,...f,index,fitted:raw,reach,pace,share,infinityT:inf,infinity:Number.isFinite(inf)?toDate(inf):null,hits300T:reach(300)};}
return {run,fit,BASE,POLICY,toDate,toT};
});
