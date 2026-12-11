const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../src/model.js'),W=require('../src/words.js');
const S={lambda:.5,share:.75,compute:5,staff:2,policy:'none'},say=q=>{const v=W.verdict({...S,...q});return v.lead+' '+v.rest+' '+v.sub};
test('default verdict',()=>{assert.match(say({}),/^Levels off\. The pace climbs to a ceiling of 80 points a year\. The index passes 300 in January 2029\./)});
test('doubling at lambda 1 jumps above the ceiling and falls back',()=>{assert.match(say({lambda:1,policy:'double'}),/jumps to 70, then falls back towards 38 points a year/)});
test('doubling at lambda 0.5 jumps and then climbs',()=>{assert.match(say({policy:'double'}),/jumps to \d+, then climbs to a ceiling of 80/)});
test('halving drops, then climbs',()=>{assert.match(say({policy:'halve'}),/drops to \d+, then climbs to a ceiling of 80/)});
test('freeze above and below the line',()=>{assert.match(say({policy:'freeze'}),/^Fades\./);assert.match(say({lambda:.25,policy:'freeze'}),/^Still runs away\. Infinity comes in February 2031, 19 months later than without the freeze\./)});
test('doubling brings infinity sooner, never "0 months later"',()=>{assert.match(say({lambda:.05,policy:'double'}),/less than a month sooner/)});
test('far-off dates read as English',()=>{assert.match(say({lambda:1,compute:15,staff:6,policy:'freeze'}),/does not pass 300 before 2100/);assert.match(say({lambda:.25,compute:10,policy:'freeze'}),/not until after 2100/)});
test('the miss quoted is a true average, 1.39 at lambda 0.5',()=>{assert.match(say({}),/misses the 18 scores by 1\.39 points on average/)});
test('no sentence anywhere on the dials is broken, and it agrees with the split and the chart',()=>{
 for(let lambda=.05;lambda<=1;lambda+=.05)for(const share of [.3,.5,.75,1])for(const compute of [1,2,5,10,15])for(const staff of [1,2,6])for(const policy of ['none','freeze','double','halve']){
  const p={...S,lambda,share,compute,staff,policy},t=say(p),r=M.run(p),id=JSON.stringify(p)+' '+t;
  assert.doesNotMatch(t,/NaN|undefined|null|Infinity \w+ in after|in after|\b0 months|Infinity points/,id);
  assert.equal(M.split(p).feedback>0,r.explodes,id);
  if(/climbs to a ceiling/.test(t))assert.ok(r.pace(M.POLICY+.01)<r.ceiling,id);
  if(/falls/.test(t))assert.ok(r.pace(M.POLICY+.01)>r.ceiling,id);}});
test('split note: near zero it says so',()=>{const L=M.flip(S).lambda;assert.match(W.splitNote({...S,lambda:L}),/almost exactly/);assert.match(W.splitNote({...S,lambda:.2}),/has to supply the rest/);assert.match(W.splitNote({...S,lambda:.9}),/pulling it back/)});
test('the split adds up as printed, at every lambda, and its words agree',()=>{
 for(let l=5;l<=100;l++)for(const compute of [2,5,12]){const p={...S,lambda:l/100,compute},n=W.splitNumbers(p),id=JSON.stringify([p,n]);
  assert.equal((+n.inputs+ +n.feedback).toFixed(2),'0.48',id);
  const note=W.splitNote(p);assert.match(note,+n.feedback===0?/almost exactly/:+n.feedback>0?/supply the rest/:/pulling it back/,id);}});
test('push and pull: the printed division works, and the words match the verdict',()=>{let divisions=0;
 for(let l=5;l<=100;l++)for(const share of [.5,.75,.9])for(const c of [4,6,8]){const p={...S,lambda:l/100,share},t=W.ratioNote(p,c),id=JSON.stringify(p)+c+t,m=t.match(/([\d.]+) ÷ ([\d.]+) = (?:about )?(\d+\.\d+)/);
  if(m)divisions++;if(m)assert.ok(Math.abs(m[1]/m[2]-m[3])<=(m[3].split('.')[1].length===1?.11:.0151),id);
  if(/runs away/.test(t))assert.equal(M.run(p).explodes,true,id);if(/levels off/.test(t))assert.equal(M.run(p).explodes,false,id);
  assert.doesNotMatch(t,/÷ 0\.000|= 1\.00\b/,id)}assert.ok(divisions>400,String(divisions))});
test('a jump that lands on the ceiling is said once',()=>{let seen=0;for(let l=50;l<=70;l+=.1){const t=say({lambda:l/100,policy:'double'}),m=t.match(/jumps to (\d+), then climbs to a ceiling of (\d+)/);if(m)assert.notEqual(m[1],m[2],t);if(/jumps to its ceiling/.test(t))seen++}assert.ok(seen>0)});
