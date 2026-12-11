// "What if it changes in 2027?": the past and beta stay put; only the future moves.
const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../src/model.js'),W=require('../src/words.js');
const P={lambda:.5,share:.75,compute:5,staff:2,policy:'none',c:6},dials={lambda:.5,share:.75,compute:5,staff:2};
const F=(q,past={})=>{const p={...P,...past};return {...p,future:{lambda:p.lambda,share:p.share,compute:p.compute,staff:p.staff,...q}}};
const near=(x,y,tol,m)=>assert.ok(Math.abs(x-y)<=tol,`${m||''} got ${x}, want ${y}`);
// independent check: step the paper's equation (6) forward by hand
function integrate(p,until){const r=M.run({...p,future:undefined}),q=p.future,beta=p.lambda*p.share-p.c*r.b;let t=M.POLICY,g=r.pace(t),A=r.index(t);const h=1e-5,k=q.share*Math.log(q.compute)+(1-q.share)*Math.log(q.staff);
 const slope=g=>g*(q.lambda*k+(q.lambda*q.share-beta)*g/p.c);
 while(t<until){const m=g+h/2*slope(g);A+=h*m;g+=h*slope(m);t+=h}return {g,A};}
test('lower returns from 2027 slow progress; higher returns speed it up',()=>{
 const l=x=>M.run(F({lambda:x})).hits300T;let last=Infinity;for(let x=.05;x<=1;x+=.05){const t=l(x);assert.ok(t<last,`lambda ${x}`);last=t}});
test('the same cut gives opposite answers to the two questions',()=>{
 assert.equal(M.run({...P,lambda:.25}).explodes,true);const r=M.run(F({lambda:.25}));assert.equal(r.explodes,false);near(r.ceiling,8.6,.15,'ceiling');assert.ok(r.hits300T>M.run(P).hits300T)});
test('more of any input never delays 300 when it changes from 2027',()=>{for(const k of ['compute','staff'])assert.ok(M.run(F({[k]:5.9})).hits300T<M.run(F({[k]:1.5})).hits300T,k)});
test('no change means no change',()=>{for(const past of [{},{lambda:.25},{lambda:1,compute:9}]){const a=M.run({...P,...past}),b=M.run(F({},past));for(const t of [1,2.9,3.2,4,4.5])near(a.index(t),b.index(t),1e-6);assert.equal(a.explodes,b.explodes)}});
test('matches a step-by-step integration, for several changes and every c',()=>{
 for(const c of [4,6,8])for(const [q,past] of [[{lambda:.25},{}],[{lambda:.6},{}],[{share:.95,compute:2},{}],[{lambda:.22},{lambda:.25}],[{compute:1,staff:1},{lambda:.25}]]){const p={...F(q,past),c},r=M.run(p),u=4.2,i=integrate(p,u);near(r.index(u),i.A,1e-4*i.A,JSON.stringify(q));near(r.pace(u),i.g,2e-3*i.g,JSON.stringify(q))}});
test('the past does not move, and neither does beta',()=>{const a=M.run(P),b=M.run(F({lambda:.1}));near(a.miss,b.miss,0);near(a.index(2),b.index(2),0);near(M.forces(P,6).pull,M.forces(F({lambda:.1}),6).pull,1e-12);near(M.beta(P),.427,.001);near(M.beta({...P,lambda:.25}),.155,.001)});
test('stopping all input growth in 2027 is the freeze',()=>{for(const lambda of [.25,.5]){const a=M.run({...P,lambda,policy:'freeze'}),b=M.run(F({compute:1,staff:1},{lambda}));near(a.hits300T,b.hits300T,1e-6)}});
test('dials flip where the shading says; input growth never flips the verdict here',()=>{const p=F({}),f=M.flip(p);
 for(const k of ['lambda','share']){const e=1e-4;assert.notEqual(M.run({...p,future:{...p.future,[k]:f[k]-e}}).explodes,M.run({...p,future:{...p.future,[k]:f[k]+e}}).explodes,k)}
 for(const k of ['compute','staff'])for(const v of [1,3,6])assert.equal(M.run({...p,future:{...p.future,[k]:v}}).explodes,false)});
test('sentences',()=>{const s=q=>{const v=W.verdict(F(q));return v.lead+' '+v.rest+' '+v.sub};
 assert.match(s({lambda:.25}),/^Slows down\. The pace falls towards 9 points a year\./);assert.match(s({lambda:.25}),/Without the change, (it|the pace) would climb to a ceiling of 80/);
 assert.match(s({lambda:1}),/^Runs away\./);assert.match(s({}),/Nothing changes in 2027 yet/);assert.match(s({compute:1,staff:1}),/^Fades\./);
 assert.match(W.betaNote(P),/β = 0\.43/);assert.match(W.betaNote({...P,lambda:.25}),/β = 0\.15/);assert.match(W.betaNote(F({lambda:.25})),/stays? at 0\.43/);assert.match(W.betaNote({...P,lambda:.05}),/easier/)});
test('no broken sentence, and verdict, ratio and net agree, across the future dials',()=>{
 for(const past of [.05,.1,.25,.5,1])for(const lambda of [.05,.2,.5,.75,1])for(const share of [.3,.75,1])for(const compute of [1,5,15])for(const staff of [1,2,6])for(const c of [4,6,8]){
  const p={...F({lambda,share,compute,staff},{lambda:past}),c},v=W.verdict(p),t=v.lead+' '+v.rest+' '+v.sub,r=M.run(p),f=M.forces(p,c),n=W.ratioNote(p,c),id=JSON.stringify(p)+t+n;
  assert.doesNotMatch(t,/NaN|undefined|null|in after|\b0 months|\b0 points|\b1 points/,id);assert.equal(/^Runs away/.test(t),r.explodes,id);
  if(/runs away/.test(n))assert.ok(r.explodes,id);if(/levels off/.test(n))assert.ok(!r.explodes,id);
  if(/climbs to a ceiling/.test(v.rest))assert.ok(f.net>0,id);if(/falls/.test(v.rest))assert.ok(f.net<0,id)}});
test('the infinity date after a 2027 change is where the path leaves',()=>{for(const [q,past] of [[{lambda:.6},{}],[{lambda:.8},{}],[{lambda:.22},{lambda:.25}],[{compute:1,staff:1},{lambda:.25}]]){const r=M.run(F(q,past));assert.ok(Number.isFinite(r.index(r.infinityT-.002)),JSON.stringify(q));assert.equal(r.index(r.infinityT+.002),Infinity,JSON.stringify(q))}});
test('beta line: near zero, and easier, in both modes',()=>{
 assert.match(W.betaNote({...P,lambda:.11}),/neither harder nor easier/);assert.match(W.betaNote(F({},{lambda:.11})),/neither harder nor easier/);
 assert.match(W.betaNote(F({},{lambda:.05})),/easier/);assert.match(W.betaNote(F({})),/stays? at 0\.43/)});
test('the split is about the past, and says so in 2027 mode',()=>{const n=W.splitNote(F({lambda:.6}));assert.match(n,/^Until 2027, inputs explained more/);assert.doesNotMatch(n,/has to be/);assert.match(W.splitNote(P),/has to be pulling/)});
test('a tiny pace is not called 0 points',()=>{const v=W.verdict(F({lambda:.05,share:.3,compute:1.1,staff:1}));assert.match(v.rest,/less than 1 point a year/)});
