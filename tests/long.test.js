// Sections 4 to 6: the simulator must reproduce what the paper prints.
const test=require('node:test'),assert=require('node:assert/strict');
const L=require('../src/long.js'),M=require('../src/model.js');
const near=(x,y,tol,m)=>assert.ok(Math.abs(x-y)<=tol,`${m||''} got ${x}, want ${y}`);
const ym=t=>L.toDate(t).toISOString().slice(0,7),E28=L.toT(Date.UTC(2029,0,1));
const monthsOff=(t,s)=>{const d=L.toDate(t),[y,m]=s.split('-').map(Number);return (d.getUTCFullYear()-y)*12+d.getUTCMonth()+1-m};
// Table D2, share 0.75. c: [lambda, b0, rmse, infinity or settled slope]
const D2={4:[[.1,.016,1.72,'2027-11'],[.25,.009,1.74,'2027-10'],[.5,-.001,1.76,'2027-08'],[1,-.023,1.82,'2027-07']],6:[[.1,.015,1.70,'2028-01'],[.25,.007,1.69,'2028-02'],[.5,-.005,1.69,'2028-04'],[1,-.029,1.68,'2028-07']],8:[[.1,.015,1.70,'2028-02'],[.25,.007,1.68,'2028-06'],[.5,-.006,1.67,'2028-12'],[1,-.032,1.68,3435]]};
for(const c of [4,6,8])for(const [lambda,b,rmse,long] of D2[c])test(`Table D2: c ${c}, lambda ${lambda}`,()=>{const r=L.run({c,lambda});near(r.b0,b,.00065,'b0');near(r.rmse,rmse,.0055,'rmse');
 if(typeof long==='string')assert.equal(ym(r.infinityT),long);else{assert.equal(r.infinity,null);near(c*lambda*Math.log(5)/(r.beta-lambda),long,60)}});
const base=L.run({fromFit:true});
test('Figures 14 and 15: the baseline reaches 300 in January 2028, and waits put it off by 5, 8, 11, 17 and 27 months',()=>{assert.equal(ym(base.hits300T),'2028-01');for(const [w,later] of [[1,5],[2,8],[3,11],[6,17],[12,27]])near((L.run({fromFit:true,wait:w/12}).hits300T-base.hits300T)*12,later,.51,`wait ${w}`)});
test('Figure 14: cutting inputs',()=>{assert.equal(ym(L.run({fromFit:true,policy:'cut'}).hits300T),'2029-05');assert.equal(ym(L.run({fromFit:true,policy:'shrink',decline:.4}).hits300T),'2030-08');near(L.run({fromFit:true,policy:'shrink',decline:.75},40).index(39),246,1)});
test('Figure 11: slow tasks give 335 and 290 at the end of 2028, with peaks of 6.3 and 3.7 years of 2025 progress',()=>{for(const [slow,at,peak] of [[.02,335,6.3],[.1,290,3.7]]){const r=L.run({fromFit:true,slow,theta:.5});near(r.index(E28),at,.9);let p=0;for(let t=3;t<8;t+=.02)p=Math.max(p,r.pace(t));near(p/15.3,peak,.06)}});
test('with the share held still it is the same model as steps 2 and 3',()=>{for(const lambda of [.2,.5,1]){const a=L.run({lambda,rising:false}),b=M.run({lambda,share:.75,compute:5,staff:2});near(a.hits300T,b.hits300T,.004);for(const t of [.3,1.5,2.5])near(a.index(t)-a.index(M.T0+.01),b.index(t)-b.index(M.T0+.01),.3)}});
test('a freeze in the still-share model matches the closed form',()=>{for(const lambda of [.18,.65]){const a=L.run({lambda,rising:false,policy:'freeze'},30),b=M.run({lambda,share:.75,compute:5,staff:2,policy:'freeze'});near(a.hits300T,b.hits300T,.02)}});
test('tasks that improve as fast as the rest change nothing',()=>near(L.run({slow:.1,theta:1}).hits300T,L.run({}).hits300T,.002));
test('Figure 2: 44% and 94% of the two sets of 108 futures pass 300 by the end of 2028, 69% together',()=>{const con=[],ris=[];for(const share of [.5,.75,.9]){for(let i=0;i<36;i++)con.push({share,rising:false,lambda:.1+.9*(i+.5)/36});for(const c of [4,6,8])for(let i=0;i<12;i++)ris.push({share,c,lambda:.1+.9*(i+.5)/12})}
 const hits=a=>a.filter(q=>L.run(q).hits300T<E28).length,a=hits(con),b=hits(ris);assert.equal(con.length+ris.length,216);assert.equal(Math.round(a/1.08),44);assert.equal(Math.round(b/1.08),94);assert.equal(Math.round((a+b)/2.16),69)});
test('the 216 drawn futures match the paper: 44%, 94% and 69%, and match the simulator',()=>{const F=require('../src/futures.js'),n=a=>a.filter(q=>q[0]).length;assert.equal(F.same.length,108);assert.equal(F.grows.length,108);assert.equal(Math.round(n(F.same)/1.08),44);assert.equal(Math.round(n(F.grows)/1.08),94);assert.equal(Math.round((n(F.same)+n(F.grows))/2.16),69);
 const r=L.run({share:.5,rising:false,lambda:.1+.9*.5/36});near(F.same[0][7],r.index(F.t0+5*F.dt),.51)});
