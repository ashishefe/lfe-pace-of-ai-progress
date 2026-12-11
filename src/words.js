/* Every sentence the page generates about the current settings. Kept apart from the drawing so it can be tested. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./model.js'));else root.WORDS=factory(root.PACE);})(typeof globalThis!=='undefined'?globalThis:this,function(M){
'use strict';
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const late=d=>!d||d.getUTCFullYear()>=2100,when=d=>MON[d.getUTCMonth()]+' '+d.getUTCFullYear(),short=d=>MON[d.getUTCMonth()].slice(0,3)+' '+d.getUTCFullYear();
const big=x=>x>1e5?'more than 100,000':Math.round(x).toLocaleString('en-GB'),f2=x=>x.toFixed(2);
const NAME={freeze:'without the freeze',double:'without the doubling',halve:'without the cut'};
function gap(years){const m=Math.round(Math.abs(years)*12),dir=years>=0?'later':'sooner';return (m<1?'less than a month':m<24?`${m} month${m===1?'':'s'}`:`${(Math.abs(years)).toFixed(1)} years`)+' '+dir;}
function verdict(p){
 const r=M.run(p),pol=p.policy||'none',fut=p.future,plain=pol==='none'&&!fut?r:M.run({...p,policy:'none',future:undefined}),start=pol==='none'&&!fut?r.now:r.pace(M.POLICY+1e-9);let tone,lead,rest;
 if(r.explodes){tone='run';lead=pol==='none'||pol==='double'?'Runs away.':'Still runs away.';
  if(late(r.infinity))rest='Infinity comes, but not until after 2100.';
  else if(pol==='none')rest=`The curve reaches infinity in ${when(r.infinity)}.`;
  else rest=`Infinity comes in ${when(r.infinity)}, ${gap(r.infinityT-plain.infinityT)} than ${NAME[pol]}.`;}
 else{tone='hold';const c=big(r.ceiling),s=big(start),edge=r.ceiling>400,move=pol==='double'?'jumps':'drops';lead=edge?'On the edge.':'Levels off.';
  if(pol==='freeze'||r.ceiling===0){lead='Fades.';rest='AI keeps improving, but by less each year.';}
  else if(pol!=='none'&&s===c)rest=`The pace ${move} to its ceiling of ${c} points a year.`;
  else if(start>r.ceiling){if(pol==='none'){lead='Slows down.';rest=`The pace falls towards ${c} points a year.`;}else rest=`The pace ${move} to ${s}, then falls back towards ${c} points a year.`;}
  else rest=pol==='none'?`The pace climbs to a ceiling of ${c} points a year.`:`The pace ${move} to ${s}, then climbs to a ceiling of ${c} points a year.`;}
 rest=rest.replace(/\b0 points/,'less than 1 point').replace(/\b1 points/,'1 point');
 const sub=fut?futureSub(p,r,plain):`${late(r.hits300)?'The index does not pass 300 before 2100.':`The index passes 300 in ${when(r.hits300)}.`} This curve misses the 18 scores by ${f2(r.miss)} points on average.`;
 return {tone,lead,rest,sub};}
const passes=r=>late(r.hits300)?'The index does not pass 300 before 2100.':`The index passes 300 in ${when(r.hits300)}.`;
const changed=p=>['lambda','share','compute','staff'].some(k=>Math.abs(p.future[k]-p[k])>1e-9);
function futureSub(p,r,plain){if(!changed(p))return passes(r)+' Nothing changes in 2027 yet: move a dial.';
 const was=plain.explodes?(late(plain.infinity)?'the pace would run away after 2100':`it would reach infinity in ${when(plain.infinity)}`):`the pace would ${plain.now>plain.ceiling?'fall towards':'climb to a ceiling of'} ${big(plain.ceiling)}`;
 return passes(r)+` Without the change, ${was}.`;}
const signedBeta=b=>f2(b).replace('-0.00','0.00').replace('-','−');
function betaNote(p){const b=M.beta(p),v=signedBeta(b),zero=Math.abs(b)<.005;
 if(p.future)return zero?'β stays at about 0.00, the value that fits the past: ideas get neither harder nor easier to find.':b<0?`β stays at ${v}, the value that fits the past. Below zero, ideas get easier to find.`:`How fast ideas get harder to find (β) stays at ${v}, the value that fits the past.`;
 return zero?'To fit the past, ideas must be getting neither harder nor easier to find: β is about 0.00.':b<0?`To fit the past, ideas must be getting easier to find: β = ${v}.`:`To fit the past, ideas must be getting harder to find at β = ${v}.`;}
/* Rounded so that the sum printed on the page adds up. */
function splitNumbers(p){const s=M.split(p),total=s.total.toFixed(2),inputs=s.inputs.toFixed(2);return {total,inputs,feedback:(total-inputs).toFixed(2).replace('-0.00','0.00')};}
function splitNote(p){const f=+splitNumbers(p).feedback;
 if(p.future)return f===0?'Until 2027, inputs explained almost exactly the whole speed-up.':f>0?'Until 2027, inputs explained only part of the speed-up; feedback supplied the rest.':'Until 2027, inputs explained more than the whole speed-up; feedback pulled it back.';
 return f===0?'Inputs explain almost exactly the whole speed-up, so almost nothing is left for feedback.':f>0?'Inputs explain only part of the speed-up, so feedback has to supply the rest.':'Inputs explain more than the whole speed-up, so feedback has to be pulling it back.';}
function ratioNote(p,c){const f=M.forces(p,c),a=f.push.toFixed(3),b=f.pull.toFixed(3);
 if(f.pull<0)return `The pull has turned negative (−${Math.abs(f.pull).toFixed(3)}): at this setting, ideas are getting easier to find.`;
 if(f.pull<.02&&f.ratio>2)return `The push (${a}) is many times the pull (${b}), so it runs away.`;
 if(Math.abs(f.ratio-1)<.01)return `Push (${a}) and pull (${b}) almost cancel: this is the tipping point.`;
 if(f.pull<.05&&f.ratio<=2)return f.ratio>1?`The push (${a}) is larger than the pull (${b}), so it runs away.`:`The push (${a}) is smaller than the pull (${b}), so it levels off.`;
 return `Push ÷ pull = ${a} ÷ ${b} = ${f.ratio<1.5?f.ratio.toFixed(2):'about '+f.ratio.toFixed(1)}. ${f.ratio>1?'Above 1, so it runs away.':'Below 1, so it levels off.'}`;}
return {verdict,betaNote,changed,splitNote,splitNumbers,ratioNote,when,short,late,big,f2,gap};
});
