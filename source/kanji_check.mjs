import{TBL}from'./src/kanji.js';import{WORDS,STEPS}from'./src/words.js';import{toHira}from'./src/romaji.js';import fs from'fs';
const k=s=>toHira(s).replace(/[ 　\n]/g,'');let n=0;for(const g in WORDS)for(const w of WORDS[g]){n++;if(!TBL.has(k(w)))console.log('なし',g,w)}
for(const s of STEPS)for(const x of[s.t,s.s,...(s.items[0].length>1?s.items:[])])if(!TBL.has(k(x)))console.log('step',x);
const src=fs.readFileSync('src/main.js','utf8'),h=fs.readFileSync('src/index.html','utf8');for(const m of[...src.matchAll(/\bTs?\('([^']+)'\)/g),...h.matchAll(/data-t="([^"]+)"/g),...src.matchAll(/l:'([^']+)',lead:'([^']+)'/g),...src.matchAll(/pop\('([^']+)'/g),...[...src.match(/RANK=\[(.*)\]/)[1].matchAll(/'([^']+)'/g)]])for(const x of m.slice(1))if(!TBL.has(k(x.replace(/\\n/g,'\n'))))console.log('ui',x);
console.log('ことば',n,'表',TBL.size);
