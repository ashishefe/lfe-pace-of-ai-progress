// The simple versions on tabs 1 to 3 must say the same thing as the full model.
const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../src/model.js'),S=require('../src/steps.js');
const near=(x,y,tol,m)=>assert.ok(Math.abs(x-y)<=tol,`${m||''} got ${x}, want ${y}`);
test('tab 1: the two paces carried to the end of 2028; the paper prints 254 for the faster one',()=>{const l=S.lines();near(l.fast,254,2);near(l.slow,217.3,1);near(l.before,15.3,.1);near(l.after,32.3,.15)});
test('tab 2: the chain of follow-on gains',()=>{const c=S.chain(5,10);assert.deepEqual(c.rounds.slice(0,3),[10,5,2.5]);near(c.total,20,1e-9);assert.equal(S.chain(12,10).total,Infinity);assert.ok(S.chain(12,10).rounds[3]>S.chain(12,10).rounds[2]);assert.equal(S.chain(8,8).state,'edge')});
test('tab 2 is the paper\'s ratio: in the full model a one-off push ends up 1/(1-R) times its first effect',()=>{
 for(const lambda of [.5,.75,1]){const p={lambda,share:.75,compute:5,staff:2,c:6},f=M.forces(p,6),R=f.ratio,far=40,gain=M.run({...p,policy:'double'}).index(far)-M.run(p).index(far),first=6*lambda*Math.LN2/f.pull;near(gain/first,1/(1-R),.01*1/(1-R),'lambda '+lambda);near(S.chain(R*10,10).total/10,1/(1-R),1e-6)}});
const sweep=f=>{for(let v=0;v<=1.0001;v+=.01)f(Math.min(1,v),S.world(Math.min(1,v)))};
test('tab 3: sliding right, towards AI winning, always brings 300 sooner; the flip is in the middle',()=>{
 let last=Infinity;sweep((v,r)=>{assert.ok(r.run.hits300T<last,String(v));last=r.run.hits300T});
 assert.equal(S.world(.501).run.explodes,true);assert.equal(S.world(.499).run.explodes,false);
 near(S.world(0).lambda,1,1e-9);assert.ok(S.world(1).lambda>=.1)});
test('tab 3: ideas always get harder to find, as step 2 says, and the winner matches the paper\'s ratio',()=>sweep((v,r)=>{const f=M.forces(r.p,6);assert.ok(f.pull>0,String(v));if(Math.abs(v-.5)>.01)assert.equal(f.ratio>1,v>.5)}));
test('tab 3: words match the verdict, and each force is a share of the speed-up we saw',()=>sweep((v,r)=>{const t=r.why+' '+r.verdict.lead+' '+r.verdict.rest;assert.doesNotMatch(t,/NaN|undefined|null|62%/);
 const share=r.run.a/M.tipping();near(r.share,share,1e-9);if(r.edge)return assert.match(r.verdict.lead,/On the edge/);assert.equal(share<1,v>.5);assert.equal(/^Runs away/.test(r.verdict.lead),v>.5,t);
 if(v>.5)near(+r.why.match(/about (\d+)%/)[1],100*share,2.6);else near(+r.why.match(/about ([\d.]+) times/)[1],share,.051);
 const m=r.verdict.rest.match(/climbs to (\d+)/);if(m)assert.ok(+m[1]>32&&+m[1]<=200,t)}));
test('tab 3: every setting fits the past about equally well',()=>{const m=[];sweep((v,r)=>m.push(r.run.miss));assert.ok(Math.max(...m)-Math.min(...m)<.2,`${Math.min(...m)} to ${Math.max(...m)}`)});
test('tab 3: both ends pass 300, within about two years of each other',()=>{const a=S.world(1).run.hits300,b=S.world(0).run.hits300;assert.equal(a.getUTCFullYear(),2028);assert.equal(b.getUTCFullYear(),2029)});
test('tab 1: the answer to a guess is judged from today, not from 2025',()=>{assert.match(S.guessed(199),/slower than/);assert.match(S.guessed(219),/old pace/);assert.match(S.guessed(235),/between/);assert.match(S.guessed(254),/recent pace/);assert.match(S.guessed(280),/keep speeding up/);assert.match(S.guessed(340),/past 300/)});
test('note on points: every 5 points doubles the job, and the labels say so',()=>{const a=S.ladder(10);assert.deepEqual(a.map(d=>[d.at,d.times]),[[0,1],[5,2],[10,4]]);assert.deepEqual(a.map(d=>d.label),['a week','two weeks','a month']);assert.equal(S.ladder(15).at(-1).label,'two months');assert.equal(S.ladder(15).at(-1).times,8)});
test('note on the assumption: a bent line means each new point helps less, so the chain is always shorter and always ends',()=>{
 const straight=S.chain(6,8);assert.deepEqual(S.chain(6,8,9,0),straight);near(S.chain(6,8,9,1e-7).total,40,.01);
 let last=40;for(let k=.01;k<=.1001;k+=.01){const c=S.chain(6,8,400,k);assert.ok(c.total<last);last=c.total;near(c.rounds.reduce((a,b)=>a+b,0),c.total,.01)}
 const wild=S.chain(12,6,600,.02);assert.ok(wild.rounds[1]>10);assert.ok(Number.isFinite(wild.total));near(wild.rounds.reduce((a,b)=>a+b,0),wild.total,.5);
 near(S.useful(10,.1),(1-Math.exp(-1))/.1,1e-9);assert.equal(S.useful(10,0),10)});
test('note on the assumption: the sentence matches the sum in every case',()=>{
 assert.match(S.linked(6,8,0),/about 40 in all/);assert.match(S.linked(6,8,.05),new RegExp('about '+Math.round(S.chain(6,8,9,.05).total)+' in all, down from 40'));
 assert.match(S.linked(12,6,0),/snowballs/);assert.match(S.linked(12,6,.05),/runs out/);
 for(let h=3;h<=12;h+=.5)for(let d=3;d<=12;d+=.5)for(let k=0;k<=.1001;k+=.01){const t=S.linked(h,d,k),m=t.match(/about (\d+) in all, down from (\d+)/);assert.doesNotMatch(t,/NaN|Infinity|undefined/);if(m)assert.notEqual(m[1],m[2],t)}});
const at=d=>M.toT(d);
test('tab 4: a growing part brings 300 forward; hard tasks put it back, in order',()=>{const same=S.takeover(false,1),grow=S.takeover(true,1);assert.match(same.verdict.lead,/No runaway/);assert.match(grow.verdict.lead,/Runs away/);assert.match(grow.verdict.rest,/April 2028/);assert.ok(grow.run.hits300T<same.run.hits300T);
 let last=0;for(let h=1;h>=-.001;h-=.05){const r=S.takeover(true,Math.max(0,h));assert.ok(r.run.hits300T>=last-1e-6,String(h));last=r.run.hits300T;assert.doesNotMatch(r.verdict.lead+r.verdict.rest,/NaN|Infinity|undefined|null/)}
 assert.match(S.takeover(true,.5).verdict.lead,/surge, then a slowdown/i);assert.match(S.takeover(true,0).verdict.lead,/slows down/)});
test('tab 5: stopping buys years without a runaway and months with one; waiting buys about the same in both',()=>{const d=(a,f,m)=>S.brakes(a,f,m).months;
 assert.ok(d('steady',true,0)>2.5*d('steady',false,3));assert.ok(d('runaway',false,3)>d('runaway',true,0));assert.ok(d('steady',true,0)>3*d('runaway',true,0));near(d('steady',false,3),d('runaway',false,3),2.5);
 for(const a of ['steady','runaway']){assert.equal(d(a,false,0),0);let last=0,gain=Infinity;for(let m=1;m<=12;m++){const x=d(a,false,m);assert.ok(x>m&&x-last<gain+.02,`${a} ${m}`);gain=x-last;last=x}assert.ok(d(a,true,3)>Math.max(d(a,true,0),d(a,false,3)))}});
test('tab 5: lengths of time in words',()=>{assert.equal(S.later(1.2),'about a month');assert.equal(S.later(9.2),'about 9 months');assert.equal(S.later(71.7),'about 6 years');assert.equal(S.later(29.2),'about 29 months');assert.equal(S.later(53),'about 4½ years');assert.equal(S.later(0),'no time')});
test('tab 5: with no brakes these are the two curves of step 4',()=>{near(S.brakes('steady',false,0).run.hits300T,S.takeover(false,1).run.hits300T,.001);near(S.brakes('runaway',false,0).run.hits300T,S.takeover(true,1).run.hits300T,.001)});
test('tab 5: the layers add up, and a wait buys more on top of the stop than on its own',()=>{for(const a of ['steady','runaway'])for(let m=0;m<=12;m++){const l=S.layers(a,true,m);assert.equal(l.stop+l.more,l.total);if(m)assert.ok(l.more>l.alone,`${a} ${m}`);assert.equal(S.layers(a,false,m).stop,0)}});

test('step 6: the bill starts at 38 billion, grows with time, and is cheaper when chips get cheaper',()=>{near(S.spend(M.TN,0),38,1e-9);near(S.naam(S.RECENT),15400,1);
 assert.equal(M.toDate(S.RECENT).toISOString().slice(0,7),'2030-06');const b=['runaway','steady','recent'].map(S.bill);for(const q of b)assert.ok(q.low<q.high);assert.ok(b[0].high<b[1].low&&b[1].high<b[2].low);
 assert.deepEqual(b.map(q=>[S.money(q.low),S.money(q.high)]),[['$150 billion','$220 billion'],['$440 billion','$1 trillion'],['$2 trillion','$9 trillion']])});
test('step 6: the figures typed into the text',()=>{assert.ok(2**(S.lines().after/5)>80&&2**(S.lines().after/5)<100);assert.ok(15400/(4*16.956)>200&&15400/(4*16.956)<250)});
test('step 6: if chips stay a fixed share and pay is flat, spending doubles with staff, to about 450 billion',()=>{near(38*2**(S.RECENT-M.TN),450,10);const r=S.bill('runaway');assert.ok(r.low/67.8>2&&r.high/67.8<3.4)});
test('steps 5 and 6: figures added after an outside review',()=>{const L=require('../src/long.js');for(const rising of [false,true]){const q={lambda:.5,rising},a=L.run(q,80,900),b=L.run({...q,wait:14/365.25},80,900);near((b.hits300T-a.hits300T)*12,2,.5)}
 for(const [k,lo,hi] of [['runaway',2,3.5],['steady',6,15]]){const r=S.bill(k);near(r.low/S.SALES,lo,.6);near(r.high/S.SALES,hi,.6)}
 const u=M.TN-M.toT(Date.UTC(2026,7,15));near((5/1.49)**u,1.33,.02);near(5**u,1.47,.02)});
test('step 5: after the stop AI climbs more slowly, so the wait costs more time though fewer points',()=>{for(const a of ['steady','runaway'])for(const w of [1,3,6,12]){const r=(f,d)=>S.brakes(a,f,d).run,back=(x,y)=>{const t=x.hits300T;return {points:300-y.index(t),pace:y.pace(t-.02)}},go=back(r(false,0),r(false,w)),stop=back(r(true,0),r(true,w)),l=S.layers(a,true,w);
 assert.ok(stop.pace<go.pace);assert.ok(stop.points<go.points);assert.ok(l.more>l.alone)}});
test('step 3: at the far right, doubling chips and people speeds research up by about 9%',()=>near(2**S.world(1).lambda,1.09,.005));
