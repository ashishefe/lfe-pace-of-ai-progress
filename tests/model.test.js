const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../src/data.js'),M=require('../src/model.js');
const near=(x,y,tol,msg)=>assert.ok(Math.abs(x-y)<=tol,`${msg||''} got ${x}, paper ${y} (±${tol})`);
const months=(d,y,m)=>(d.getUTCFullYear()-y)*12+d.getUTCMonth()+1-m;
const base={lambda:.25,share:.75,compute:5,staff:2};

test('18 frontier scores, from about 124 to 186',()=>{assert.equal(D.length,18);near(D[17].score,186,.6);near(D[0].score,124,.6)});

test('the single change of slope matches the paper: 15.3 then 32.3, on 3 Oct 2025, RMSE 1.36',()=>{
 const s=M.fitStep();near(s.before,15.3,.1);near(s.after,32.3,.15);near(s.rmse,1.36,.01);
 near((s.breakDate-Date.UTC(2025,9,3))/864e5,0,4,'break date');});

test('free fit matches the paper: a 0.57, b about -0.004, RMSE 1.66',()=>{
 const f=M.fitFree();near(f.a,.57,.02);near(f.b,-.004,.0011);near(f.rmse,1.66,.01);});

// Table D1, p. 43: share, lambda, b, RMSE, then infinity [y,m] or ceiling
const D1=[[.75,.1,.014,1.69,[2028,5]],[.75,.25,.005,1.67,[2029,7]],[.75,.5,-.009,1.66,80],[.75,1,-.036,1.75,38],
 [.5,.1,.015,1.69,[2028,4]],[.5,.25,.008,1.67,[2029,1]],[.5,.5,-.004,1.66,145],[.5,1,-.027,1.71,42],
 [.9,.1,.013,1.69,[2028,5]],[.9,.25,.004,1.67,[2030,1]],[.9,.5,-.011,1.67,66],[.9,1,-.042,1.77,36]];
for(const [share,lambda,b,rmse,long] of D1)test(`Table D1: share ${share}, lambda ${lambda}`,()=>{
 const r=M.run({...base,share,lambda});
 near(r.b,b,.00055,'b');near(r.rmse,rmse,.0055,'rmse');
 if(Array.isArray(long)){assert.equal(r.explodes,true);assert.ok(Math.abs(months(r.infinity,...long))===0,`infinity ${r.infinity.toISOString()} vs ${long}`)}
 else{assert.equal(r.explodes,false);near(r.ceiling,long,.55,'ceiling')}
});

test('Figure 6: with a constant share, 300 arrives between Nov 2027 and Feb 2030',()=>{
 const lo=M.run({...base,lambda:.001,share:.5}).hits300,hi=M.run({...base,lambda:1,share:1}).hits300;
 assert.ok(Math.abs(months(lo,2027,11))<=1,lo.toISOString());assert.ok(Math.abs(months(hi,2030,2))<=1,hi.toISOString());});

test('Figure 2, left panel: 44% of 108 cases reach 300 by the end of 2028; median Feb 2029',()=>{
 const t=[];for(let i=0;i<36;i++)for(const share of [.5,.75,.9])t.push(M.run({...base,share,lambda:.1+.9*i/35}).hits300);
 t.sort((a,b)=>a-b);near(t.filter(d=>d<Date.UTC(2029,0,1)).length/108,.44,.03);assert.ok(Math.abs(months(t[54],2029,2))<=1,t[54].toISOString());});

test('the verdict flips at lambda of about 0.35 when the share is 0.75',()=>{near(M.flip(base).lambda,.35,.02);
 const L=M.flip(base).lambda;assert.equal(M.run({...base,lambda:L-.01}).explodes,true);assert.equal(M.run({...base,lambda:L+.01}).explodes,false);});

test('counting more inputs leaves less for feedback, and enough of them ends the explosion',()=>{
 const a=M.run(base),b=M.run({...base,compute:8}),c=M.run({...base,compute:12});assert.ok(b.b<a.b&&c.b<b.b);
 assert.equal(a.explodes,true);assert.equal(b.explodes,true);assert.equal(c.explodes,false);near(M.flip(base).compute,10.2,.2)});

test('equation (11): inputs and feedback add up to 0.48, and the sign of feedback is the verdict',()=>{
 for(const lambda of [.05,.1,.25,.34,.36,.5,1])for(const compute of [2,5,12]){const p={...base,lambda,compute},s=M.split(p);
  near(s.total,.48,.005);near(s.inputs+s.feedback,s.total,1e-12);assert.equal(s.feedback>0,M.run(p).explodes,JSON.stringify(p))}});

test('three forces: they sum to the net, and the points-per-log-point scale never moves the net',()=>{
 const n=[4,6,8].map(c=>M.forces({...base,lambda:.5},c));for(const f of n){near(f.inputs+f.better+f.harder,f.net,1e-9);near(f.net,n[0].net,1e-9)}
 assert.ok(n[0].better>n[2].better);});

test('paper Table D2/D1: at lambda 0.1 and c = 6 the pull is negative, so ideas get easier',()=>{
 assert.ok(M.forces({...base,lambda:.1},6).pull<0);assert.ok(M.forces({...base,lambda:.5},6).pull>0)});

const years=(d,e)=>(d-e)/31557600000;
test('freeze, lambda 0.25: infinity comes 1.6 years later (Table D4)',()=>{
 const r=M.run(base),f=M.run({...base,policy:'freeze'});near(years(f.infinity,r.infinity),1.6,.2)});
test('freeze, lambda 0.5: 100 points come 2.1 years later, pace fades (Table D4)',()=>{
 const p={...base,lambda:.5},r=M.run(p),f=M.run({...p,policy:'freeze'});const t0=M.POLICY,A=r.index(t0);
 near(M.timeTo(f,A+100)-M.timeTo(r,A+100),2.1,.2);assert.equal(f.ceiling,0);assert.ok(f.pace(t0+5)<f.pace(t0+1)&&f.pace(t0+5)>0)});
test('doubling inputs once lifts the pace by 2^lambda, and the ceiling stays put',()=>{
 const p={...base,lambda:.5},r=M.run(p),d=M.run({...p,policy:'double'}),t=M.POLICY+1e-9;
 near(d.pace(t)/r.pace(t),Math.SQRT2,1e-6);near(d.ceiling,r.ceiling,1e-9);near(d.pace(t+40),r.ceiling,.5);assert.ok(d.index(t+3)>r.index(t+3))});
test('halving once cuts the pace by 2^lambda',()=>{const p={...base,lambda:.5},r=M.run(p),d=M.run({...p,policy:'halve'}),t=M.POLICY+1e-9;near(d.pace(t)/r.pace(t),Math.SQRT1_2,1e-6)});
test('no path gives NaN anywhere on the dials',()=>{
 for(const lambda of [.05,.3,.35,.6,1])for(const share of [0.3,.75,1])for(const compute of [1,3,10])for(const staff of [1,2,5])for(const policy of ['none','freeze','double','halve']){
  const r=M.run({lambda,share,compute,staff,policy});for(const t of [0,1,2.9,3,3.5,5,7])for(const v of [r.index(t),r.pace(t)])assert.ok(!Number.isNaN(v)&&v>0,JSON.stringify({lambda,share,compute,staff,policy,t,v}))}});

test('forces on the day after a policy: a freeze removes inputs only',()=>{
 const p={...base,lambda:.5,policy:'freeze'},f=M.forces(p,6);assert.equal(f.inputs,0);assert.ok(f.net<0&&f.better>0&&f.harder<0);
 const g=M.forces({...p,lambda:.25},6);assert.ok(g.net>0)});
test('the single step, run forward: about 254 at the end of 2028, and 300 in June 2030',()=>{
 const s=M.fitStep();near(s.index(M.toT(Date.UTC(2029,0,1))),254,.6);const d=s.hits300;assert.equal(d.getUTCFullYear()*100+d.getUTCMonth()+1,203006,d.toISOString())});

test('the verdict flips exactly where each dial says it does',()=>{
 for(const p of [{...base},{...base,lambda:.3},{...base,lambda:.45,compute:4}])for(const k of ['lambda','share','compute','staff']){const v=M.flip(p)[k];
  if(!(v>0)||(k==='share'&&v>1)||(k==='lambda'&&v>1))continue;const e=v*2e-4;
  assert.notEqual(M.run({...p,[k]:v-e}).explodes,M.run({...p,[k]:v+e}).explodes,`${k} ${v}`);
  assert.equal(M.split({...p,[k]:v-e}).feedback>0,M.run({...p,[k]:v-e}).explodes)}});
test('three forces, worked by hand from the fit: lambda 0.5, c = 6',()=>{const p={...base,lambda:.5},r=M.run(p),f=M.forces(p,6);
 const push=.375,pull=push-6*r.b;near(f.ratio,push/pull,1e-9);near(f.better,push*r.now/6,1e-9);near(f.harder,-pull*r.now/6,1e-9);near(f.ratio,.88,.005);assert.ok(f.ratio<1&&M.forces(base,6).ratio>1)});
test('pace today is the slope of the fitted index',()=>{for(const lambda of [.1,.5,1]){const r=M.run({...base,lambda}),h=1e-4;near(r.now,(r.fitted(M.TN)-r.fitted(M.TN-h))/h,.02)}});
test('paths run on from the newest score',()=>{const r=M.run(base);near(r.index(M.TN+1e-9),M.Y[17],1e-6);near(r.fitted(M.TN),r.index(M.TN),3)});
test('44% is exactly 48 of 108',()=>{let n=0;for(let i=0;i<36;i++)for(const share of [.5,.75,.9])if(M.run({...base,share,lambda:.1+.9*i/35}).hits300<Date.UTC(2029,0,1))n++;assert.equal(n,48)});
test('infinity date agrees with where the path actually leaves, with every policy',()=>{for(const policy of ['none','freeze','double','halve']){const r=M.run({...base,policy});assert.ok(Number.isFinite(r.index(r.infinityT-.002)));assert.equal(r.index(r.infinityT+.002),Infinity,policy)}});
