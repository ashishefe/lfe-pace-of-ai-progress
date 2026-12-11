// Works out the 216 futures of the paper's Figure 2 (left and middle panels) and saves them for the page to draw.
// Run: node make-futures.mjs   (only needed if src/long.js, src/model.js or src/data.js changes)
import {writeFileSync} from 'node:fs';import {createRequire} from 'node:module';
const L=createRequire(import.meta.url)('./src/long.js'),END28=L.toT(Date.UTC(2029,0,1)),T0=2.95,DT=.15,T1=8.05;
const line=q=>{const r=L.run(q),v=[];for(let t=T0;t<=T1+1e-9;t+=DT){const x=r.index(t);if(!(x<400))break;v.push(Math.round(x))}const top=r.reach(400);return [r.hits300T<END28?1:0,top<T1?+top.toFixed(2):0,...v]};
const mid=(i,n)=>.1+.9*(i+.5)/n,same=[],grows=[];
for(const share of [.5,.75,.9]){for(let i=0;i<36;i++)same.push(line({share,rising:false,lambda:mid(i,36)}));for(const c of [4,6,8])for(let i=0;i<12;i++)grows.push(line({share,c,lambda:mid(i,12)}))}
writeFileSync(new URL('src/futures.js',import.meta.url),`/* Made by make-futures.mjs. Each row is one future: [passes 300 by the end of 2028?, when it reaches 400 (0 if not by 2032), then its score every ${DT} years from ${T0}]. */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f();else r.FUTURES=f();})(typeof globalThis!=='undefined'?globalThis:this,function(){return ${JSON.stringify({t0:T0,dt:DT,same,grows})}});
`);
console.log('same',same.length,same.filter(a=>a[0]).length,'grows',grows.length,grows.filter(a=>a[0]).length);
