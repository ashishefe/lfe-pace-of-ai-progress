// Makes the copy for the LFE site: the same two pages, with the site's bars, colours and share picture.
// Run: node build.mjs && node build-lfe.mjs "<lfe folder>/experiments/will-ai-keep-speeding-up"
import {readFileSync as r,writeFileSync as w,mkdirSync} from 'node:fs';
const out=process.argv[2];if(!out)throw Error('Say which folder to write to.');mkdirSync(out,{recursive:true});
const here=f=>r(new URL(f,import.meta.url),'utf8'),bars=here('src/lfe-bars.html'),css=here('src/lfe.css');
const URL_='https://lfe.econforeverybody.com/experiments/will-ai-keep-speeding-up/';
const swap=(s,a,b)=>{const n=s.split(a).length-1;if(n!==1)throw Error(n+' matches for '+a);return s.replace(a,()=>b)};
const meta=(title,say,url)=>`<script src="../../assets/lfe-theme.js"></script><link rel="stylesheet" href="../../assets/lfe.css"><link rel="stylesheet" href="../../assets/lfe-topics.css?v=29"><link rel="icon" href="/favicon.ico" sizes="32x32"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><meta name="description" content="${say}"><meta property="og:title" content="${title}"><meta property="og:description" content="${say}"><meta property="og:image" content="${URL_}share.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Two futures for AI test scores: one runs away, one settles at a steady pace."><meta name="twitter:card" content="summary_large_image"><meta property="og:url" content="${url}"><meta property="og:type" content="article">`;
function page(name,title,say,url){let s=here(name);
 s=s.replace(/<title>.*?<\/title>/,()=>`<title>${title} · Learn For Everybody</title>`);
 s=s.replace(/<script>\(function\(\)\{var s=null.*?<\/script>/,()=>meta(title,say,url));
 s=swap(s,'</style></head><body>',css+'</style></head><body>'+bars+`<script>document.querySelectorAll('.topic-bar .bar-inner,.project-nav').forEach(b=>{const a=b.querySelector('[aria-current]');if(b.scrollWidth>b.clientWidth)b.scrollLeft=a.offsetLeft-b.offsetLeft-(b.clientWidth-a.offsetWidth)/2})</script>`+'<div class="wrap">');
 s=s.replace(/<button id="theme"[^]*?<\/button>/,'');
 s=swap(s,'</footer>','</footer></div>');
 s=swap(s,'This is a first version and may have mistakes.','This is a first version and may have mistakes. Found one? <a href="mailto:ashish@econforeverybody.com?subject=Will%20AI%20keep%20speeding%20up">Email Ashish</a>, and we will correct the page. <a href="https://github.com/ashishefe/lfe-pace-of-ai-progress">The code and the text are open</a>.');
 if(/id="theme"/.test(s)||!s.includes('lfe-theme.js'))throw Error('header not swapped in '+name);
 return s}
let a=page('index.html','Will AI keep speeding up, or settle down?','Six economists, five of them at Anthropic, built a model to find out. Walk through their paper one question at a time, and make your own guess.',URL_);
a=swap(a,'</section>\n<p class="next">','<p>That is the end. Next in this group: <a href="../research-machine/">the research machine</a> (optional, for the curious). Or go back to <a href="../intelligence-explosion/">Is there an intelligence explosion?</a></p></section>\n<p class="next">');
a=a.replaceAll('https://lfe.econforeverybody.com/experiments/spending-puzzle/','../spending-puzzle/');
w(out+'/index.html',a);
let b=page('full-model.html','The full model: will AI keep speeding up?','Every dial and equation behind the explainer.',URL_+'full-model');
w(out+'/full-model.html',b.replaceAll('href="index.html"','href="./"'));console.log('built the LFE copy');
