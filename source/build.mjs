import fs from 'fs';import path from 'path';import crypto from 'crypto';import{buildSync}from'esbuild';
const r=f=>fs.readFileSync(f,'utf8'),b64=(f,m)=>`data:${m};base64,`+fs.readFileSync(f).toString('base64');
const js=buildSync({entryPoints:['src/main.js'],bundle:true,loader:{'.svg':'text'},minify:true,write:false,target:'es2020',legalComments:'none'}).outputFiles[0].text;
const css=r('src/style.css'),html=r('src/index.html').replace('<!--GEAR-->',()=>r('src/svg/gear.svg')),B=['hiyoko','kinka','inko','niwatori'];
const F=(z7,z9,d)=>`@font-face{font-family:ZMG;font-weight:700;src:url(${z7}) format("woff2");font-display:swap}@font-face{font-family:ZMG;font-weight:900;src:url(${z9}) format("woff2");font-display:swap}@font-face{font-family:DGO;src:url(${d}) format("woff2");font-display:swap}`;
const A=u=>JSON.stringify({bg:Object.fromEntries(B.map(b=>[b,u('bg_'+b+'.webp')])),env:Object.fromEntries(B.map(b=>[b,u('env_'+b+'.webp')])),face:Object.fromEntries(B.map(b=>[b,u('face_'+b+'.webp')]))});
const S='dist/site';fs.rmSync(S,{recursive:true,force:true});fs.mkdirSync(S+'/assets',{recursive:true});
for(const f of fs.readdirSync('assets'))fs.copyFileSync('assets/'+f,S+'/assets/'+f);for(const f of['zmg7','zmg9','dgo'])fs.copyFileSync(`fonts/${f}.woff2`,S+`/assets/${f}.woff2`);
const ver=crypto.createHash('md5').update(js+css+html+fs.readdirSync('assets').map(f=>fs.statSync('assets/'+f).size).join()).digest('hex').slice(0,8);
const site=(q)=>html.replace('<!--CHICK-->','assets/face_hiyoko.webp').replace('/*CSS*/',()=>css.replace('/*FONTS*/',F('assets/zmg7.woff2','assets/zmg9.woff2','assets/dgo.woff2')).replace(':root{',':root{--rod:url(assets/rod.webp);'))
 .replace('<!--HEAD-->','<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="assets/icon192.png"><link rel="apple-touch-icon" href="assets/icon180.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="つんつん">')
 .replace('<!--SCRIPT-->',()=>`<script>window.SW=1;window.ASSETS=${A(f=>'assets/'+f)}</script>\n<script>(function(){var u='app.js?v=${ver}',N=${Buffer.byteLength(js)};function plain(){var s=document.createElement('script');s.src=u;document.body.appendChild(s)}\ntry{fetch(u).then(function(r){if(!r.ok||!r.body)throw 0;var d=r.body.getReader(),c=[],n=0;return d.read().then(function f(x){if(x.done)return new Blob(c,{type:'text/javascript'});c.push(x.value);n+=x.value.length;HATCH(Math.min(.55,.05+.5*n/N));return d.read().then(f)})}).then(function(b){var s=document.createElement('script');s.src=URL.createObjectURL(b);s.onerror=plain;document.body.appendChild(s)}).catch(plain)}catch(e){plain()}})()</script>`);
fs.writeFileSync(S+'/index.html',site());fs.writeFileSync(S+'/app.js',js);
fs.writeFileSync(S+'/manifest.webmanifest',JSON.stringify({name:'つんつんタイピング',short_name:'つんつん',lang:'ja',start_url:'./',scope:'./',display:'fullscreen',orientation:'any',background_color:'#3a2a1a',theme_color:'#3a2a1a',icons:[{src:'assets/icon192.png',sizes:'192x192',type:'image/png'},{src:'assets/icon512.png',sizes:'512x512',type:'image/png',purpose:'any maskable'}]}));
const files=['./',`app.js?v=${ver}`,'manifest.webmanifest',...fs.readdirSync(S+'/assets').map(f=>'assets/'+f)];
fs.writeFileSync(S+'/sw.js',`const V='tsuntsun-${ver}',F=${JSON.stringify(files)};
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('tsuntsun-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  if(e.request.mode==='navigate')e.respondWith(fetch(e.request).then(r=>{const c=r.clone();if(r.ok)caches.open(V).then(q=>q.put('./',c));return r}).catch(()=>caches.match('./')));
  else e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))});`);
fs.writeFileSync(S+'/.nojekyll','');
const one=html.replace('<!--CHICK-->',()=>b64('assets/face_hiyoko.webp','image/webp')).replace('/*CSS*/',()=>css.replace('/*FONTS*/',F(b64('fonts/zmg7.woff2','font/woff2'),b64('fonts/zmg9.woff2','font/woff2'),b64('fonts/dgo.woff2','font/woff2'))).replace(':root{',`:root{--rod:url(${b64('assets/rod.webp','image/webp')});`))
 .replace('<!--HEAD-->',`<link rel="icon" href="${b64('assets/icon192.png','image/png')}">`).replace('<!--SCRIPT-->',()=>`<script>window.ASSETS=${A(f=>b64('assets/'+f,'image/webp'))}</script>\n<script>${js.replace(/<\/script/gi,'<\\/script')}</script>`);
fs.writeFileSync('dist/tsuntsun-typing.html',one);
console.log(ver,'site KB',Math.round(fs.readdirSync(S,{recursive:true}).reduce((a,f)=>{const s=fs.statSync(path.join(S,f));return a+(s.isFile()?s.size:0)},0)/1024),'single KB',Math.round(one.length/1024));
