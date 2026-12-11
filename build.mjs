// Joins src/ into two self-contained pages.  Run: node build.mjs
import {readFileSync as r,writeFileSync as w} from 'node:fs';
const s=f=>r(new URL('src/'+f,import.meta.url),'utf8'),all=a=>a.map(s).join('\n');
const page=(out,html,css,js)=>{w(new URL(out,import.meta.url),s(html).replace('/*CSS*/',()=>all(css)).replace('/*JS*/',()=>all(js)));console.log('built '+out);};
page('index.html','tour.html',['style.css','tour.css'],['data.js','model.js','words.js','futures.js','long.js','steps.js','notes.js','tour.js']);
page('full-model.html','page.html',['style.css'],['data.js','model.js','words.js','app.js']);
