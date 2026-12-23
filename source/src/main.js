import * as THREE from 'three';
import { Stage } from './stage.js';
import { Typer } from './romaji.js';
import { WORDS, STEPS } from './words.js';
import { Keyboard, fingerOf, colorOf, FNAME } from './keyboard.js';
import { audioInit, sfx, bgm, bgmVol, snd, say, hush } from './audio.js';
import { clamp } from './sdf.js';
import { T, Ts, segs, wordHTML, moji } from './kanji.js';
import HANA from './svg/hanamaru.svg';
const $=s=>document.querySelector(s),TEST=/[?&]test/.test(location.search);
const ORDER=['hiyoko','kinka','inko','niwatori'];
const M={
  hiyoko:{n:'ひよこ',l:'はじめて',lead:'はじめての ひとは ここから。\nどの ゆびで どこを おすか おしえるよ。',hit:'つん',shake:.45},
  kinka:{n:'キンカチョウ',l:'やさしい',lead:'30びょうで どれだけ あげられるかな。\nみじかい ことばが でるよ。',time:30,full:250,hit:'つんっ',shake:.75},
  inko:{n:'セキセイインコ',l:'ふつう',lead:'30びょう。すこし ながい ことば。\nまちがえると ガブッと くるよ。',time:30,full:320,hit:'ガブッ',shake:.9},
  niwatori:{n:'ニワトリ',l:'むずかしい',lead:'30びょう。ながい ぶんしょうに ちょうせん。\nつつかれると かなり いたい！',time:30,full:400,hit:'ドスッ',shake:1.25},
};
const load=()=>{try{return JSON.parse(localStorage.getItem('tsuntsun')||'{}')}catch{return{}}};
const D=Object.assign({best:{},clear:[],se:true,bgm:true,talk:false,moji:1,kb:null,last:'hiyoko'},load());
const save=()=>{try{localStorage.setItem('tsuntsun',JSON.stringify(D))}catch{}};
const applySet=()=>{moji.v=D.moji;document.body.dataset.moji=D.moji;for(const e of document.querySelectorAll('[data-t]'))e.innerHTML=T(e.dataset.t);snd.on=D.se;snd.bgm=D.bgm;snd.voice=D.talk;bgmVol()};applySet();
const touch=matchMedia('(pointer:coarse)').matches;
const st=new Stage($('#cv'),window.ASSETS);const kb=new Keyboard($('#kbd'),k=>onKey(k,true));
let scr='title',sel=ORDER.includes(D.last)?D.last:'hiyoko',G=null,step=0,held=new Set(),busy=false;

// ---- レイアウト ----
function layout(){
  const W=innerWidth,H=innerHeight,port=W/H<1,hi=document.body.classList.contains('hiyoko');
  const need=hi&&(scr==='play'||scr==='ready'||scr==='pause')||((scr==='play'||scr==='pause'||scr==='ready')&&sel!=='hiyoko'&&(D.kb??touch));
  let kh=0;$('#kbd').classList.toggle('on',!!need);
  if(need){const compact=W<720,hands=hi;kb.layout(compact,hands);let w=Math.min(W-12,hi?1180:900),h=w/kb.ratio;const sp=D.split&&D.split[port?'p':'l'],top=h+16,mx=Math.min(top,H*(sp?clamp(sp,.22,.62):hi?(port?.46:.52):.44))-16;if(h>mx){h=mx;w=h*kb.ratio}
    kb.svg.style.width=w+'px';kb.svg.style.height=h+'px';kh=Math.round(h+16)}
  if(scr==='result'&&port)kh=Math.min(H*.68,$('#resbox').offsetHeight-14);
  document.documentElement.style.setProperty('--kbh',(scr==='result'?0:kh)+'px');
  document.documentElement.style.setProperty('--sh',(H-kh)+'px');
  const cv=$('#cv');cv.style.height=(H-kh)+'px';$('#scrim').style.bottom=$('#fx').style.bottom=kh+'px';
  const f=st.fit;f.bx=0;
  f.wx=port&&(scr==='title'||scr==='result'||scr==='set')?-.3:.08;if(scr==='result')Object.assign(f,port?{h:.74,cx:.5,cy:.52}:{h:.60,cx:.30,cy:.52});
  else if(scr==='play'||scr==='ready'||scr==='pause'){if(hi)Object.assign(f,port?{h:.50,cx:.5,cy:.42}:{h:.70,cx:.71,cy:.475,bx:1.3});else Object.assign(f,port?{h:kh?.42:.36,cx:.5,cy:kh?.40:.42}:{h:kh?.44:.49,cx:.5,cy:kh?.34:.345})}
  else Object.assign(f,port?{h:.34,cx:.5,cy:.52}:{h:.47,cx:.70,cy:.35});
  st.resize();
}
addEventListener('resize',layout);
// キーボードと鳥の さかいめを動かす つまみ（ダブルタップで元に戻る）
{const g=$('#grip');let on=false;const key=()=>innerWidth/innerHeight<1?'p':'l';
  g.addEventListener('pointerdown',e=>{e.preventDefault();on=true;g.setPointerCapture(e.pointerId);g.classList.add('on')});
  g.addEventListener('pointermove',e=>{if(!on)return;D.split={...(D.split||{}),[key()]:clamp((innerHeight-e.clientY)/innerHeight,.22,.62)};layout()});
  const up=()=>{if(!on)return;on=false;g.classList.remove('on');save()};g.addEventListener('pointerup',up);g.addEventListener('pointercancel',up);
  g.addEventListener('dblclick',()=>{if(D.split)delete D.split[key()];layout();save()})}
function show(s){scr=s;for(const e of document.querySelectorAll('.scr'))e.classList.toggle('on',e.id===s||(e.id==='play'&&s==='pause')||(e.id==='title'&&s==='set'));document.body.classList.toggle('hiyoko',sel==='hiyoko'&&['ready','play','pause'].includes(s));$('#scrim').style.opacity=s==='result'?.0:'';layout()}

// ---- タイトル ----
const perch=$('#perch');
for(const id of ORDER){const b=document.createElement('button');b.className='bird';b.dataset.id=id;b.innerHTML=`<img alt="" src="${window.ASSETS.face[id]}"><b>${M[id].n}</b><small></small>`;b.onclick=()=>{audioInit();if(sel===id)go();else{pick(id);sfx.call(id)}};perch.appendChild(b)}
function labels(){for(const b of perch.children){const id=b.dataset.id,x=D.best[id];b.querySelector('small').innerHTML=id==='hiyoko'?(D.clear.filter(Boolean).length?`${D.clear.filter(Boolean).length}/${STEPS.length} クリア`:Ts(M[id].l)):(x?`${Ts('さいこう')} ${x}${Ts('つぶ')}`:Ts(M[id].l));b.setAttribute('aria-pressed',id===sel)}$('#lead').innerHTML=T(M[sel].lead)}
async function pick(id){sel=id;D.last=id;save();labels();const s=await st.show(id);if(sel!==id)return;s.grains.clear();st.clearMates();s.actor.reset();layout()}
async function go(){
  if(busy)return;busy=true;audioInit();sfx.click();await st.show(sel);busy=false;
  if(sel==='hiyoko'){steps();return}
  ready()}
$('#go').onclick=go;
function title(){hush();G=null;st.clearMates();bgm(null);kb.setTarget(null);const s=st.cur;if(s){s.grains.clear();s.actor.reset()}labels();show('title')}
for(const b of document.querySelectorAll('[data-back]'))b.onclick=()=>{sfx.click();title()};

// ---- ステップ選び ----
function steps(){let nx=STEPS.findIndex((_,i)=>!D.clear[i]);if(nx<0)nx=0;step=nx;
  $('#steplist').innerHTML=STEPS.map((s,i)=>`<li><button data-i="${i}" class="${i===nx?'cur':''}"><i>${i+1}</i><span><b>${T(s.t)}</b><small>${T(s.s)}</small></span><em>${D.clear[i]?HANA:''}</em></button></li>`).join('');
  for(const b of $('#steplist').querySelectorAll('button'))b.onclick=()=>{audioInit();sfx.click();step=+b.dataset.i;ready()};show('steps')}

// ---- はじまる前 ----
let cdT=0;
function ready(){
  const s=st.cur;s.grains.clear();st.clearMates();s.actor.reset();held.clear();setTimeout(()=>{if(scr==='ready')st.prepare()},30);show('ready');const box=$('#readybox');clearInterval(cdT);
  if(sel==='hiyoko'){box.innerHTML=`<div class="m">${T('ひとさしゆび')}を <kbd id="kF" style="--c:${colorOf('f')}">F</kbd> と <kbd id="kJ" style="--c:${colorOf('j')}">J</kbd> ${T('に おこう。')}<br>${T('ぽっちが めじるし。')}<br>${T('りょうほう おすと スタート！')}</div>`;kb.setTarget(null);kb.keys.f.g.classList.add('on');kb.keys.j.g.classList.add('on');kb.keys.f.t.classList.add('on');kb.keys.j.t.classList.add('on');D.talk?say('_start'):sfx.call('hiyoko');return}
  let n=3;const f=()=>{if(scr!=='ready')return clearInterval(cdT);if(n===0){clearInterval(cdT);sfx.count(0);play();return}box.innerHTML=`<div class="n">${n}</div>`;sfx.count(n);n--};f();cdT=setInterval(f,TEST?60:800)}
function readyKey(k){if(k!=='f'&&k!=='j')return;held.add(k);sfx.key();kb.press(k,true);$(k==='f'?'#kF':'#kJ')?.classList.add('dn');
  if(held.has('f')&&held.has('j')){for(const x of['f','j']){kb.keys[x].g.classList.remove('on');kb.keys[x].t.classList.remove('on')}setTimeout(play,TEST?0:260);held.clear()}}

// ---- あそぶ ----
function play(){
  const hi=sel==='hiyoko',m=M[sel];st.prepare();st.clearMates();
  G={hi,t:hi?0:m.time,max:m.time,n:0,ok:0,miss:0,combo:0,best:0,mile:0,q:[],i:0,words:0,on:true,start:performance.now(),el:0,warn:99,last:''};
  if(hi)G.q=STEPS[step].items.slice();
  show('play');$('#pop').className='';$('#pop').textContent='';$('#cnt').textContent=0;$('#tbar').classList.remove('low');bgm(sel);next()}
function next(){
  if(G.hi){if(G.i>=G.q.length)return clearStep();G.cur=new Typer(G.q[G.i]);const w=G.q[G.i];say(w);$('#time').textContent=G.q.length-G.i;$('#hudL span').innerHTML=T('こ のこり')}
  else{if(!G.q.length)G.q=WORDS[sel].slice().sort(()=>Math.random()-.5);let w=G.q.pop();if(w===G.last&&G.q.length)w=G.q.pop();G.last=w;G.cur=new Typer(w);$('#hudL span').innerHTML=T('びょう')}
  G.wmiss=0;word()}
const esc=s=>s.replace(/ /g,'<wbr><span style="margin-left:.3em"></span>');
function word(){
  const c=G.cur,letter=/^[a-z]$/.test(c.raw),sg=G.hi&&c.raw.length<2?null:segs(c.raw),k=$('#kana'),r=$('#rom');
  if(letter){k.innerHTML=c.raw.toUpperCase();k.className='';r.innerHTML=''}
  else{const[a,b]=c.kanaPos;k.innerHTML=`<span class="d">${esc(c.raw.slice(0,a))}</span><span class="c">${esc(c.raw.slice(a,b))}</span>${esc(c.raw.slice(b))}`;if(sg){const z=n=>c.raw.slice(0,n).replace(/ /g,'').length;k.innerHTML=wordHTML(sg,z(a),z(b))}k.className=(sg?sg.reduce((n,x)=>n+x[0].replace(/ /g,'').length,0):c.raw.length)>(G.hi?1:9)?'long':'';if(sg&&D.moji===1)k.classList.add('rb');
    const rest=c.rest.toUpperCase();r.className=c.len>20?'long':'';r.innerHTML=`<span class="d">${c.typed.toUpperCase()}</span><span class="n">${rest[0]||''}</span>${rest.slice(1)}`}
  const nx=c.next;kb.setTarget(nx);
  if(G.hi&&nx){const[h,f]=fingerOf(nx)||['R',2];$('#finger').innerHTML=`${T(h==='L'?'ひだりて':'みぎて')}の <em style="--fc:${colorOf(nx)}">${T(FNAME[f])}</em>で <kbd>${nx.toUpperCase()}</kbd>`}
}
function onKey(k,tap){
  if(scr==='ready'&&sel==='hiyoko')return readyKey(k);
  if(scr!=='play'||!G||!G.on)return;
  const r=G.cur.key(k);
  if(r==='miss'){
    if(G.hi&&!/^[a-z]$/.test(k))return;
    G.miss++;G.combo=0;G.mile=0;G.wmiss++;kb.press(k,false);sfx.angry(sel);st.lunge(1,G.hi&&innerWidth>innerHeight?.70:.5,G.hi?.46:.40);combo();return}
  G.ok++;G.combo++;G.best=Math.max(G.best,G.combo);sfx.key();kb.press(k,true);
  const kx=kb.keys[k]?kb.keys[k].x/930:.5;let n=G.hi?3:2+(G.combo>=30)+(G.combo>=80);n+=st.cur.flock>1?1:0;feed(n,.2+kx*.6);
  if(r==='end'){G.words++;const clean=!G.wmiss;feed(G.hi?4:4+(clean?4:0),.5);if(!(G.hi&&/^[a-z]$/.test(G.cur.raw)&&G.i%4!==3)){sfx.word(sel);if(st.cur.actor.act?.n!=='lunge'){st.cur.actor.happy(false);st.live().forEach((m,i)=>{if((G.words+i)%2)m.happy(false)})};if(G.words%(G.hi?4:3)===0)st.treat()}
    G.i++;next()}else word();
  if(!G.hi)combo()}
// たべた数が増えると、なかまが飛んでくる
const JOIN=[.2,.4,.65,.95];
function flock(){const s=st.cur,x=G.hi?G.i/G.q.length:G.n/M[sel].full,th=G.hi?[.3,.55,.8]:JOIN;if(s.flock<th.length&&x>=th[s.flock]&&st.addMate()){G.join=(G.join||0)+1;pop('なかまが きた！','#ffc93c');sfx.call(sel)}}
function feed(n,x){st.toss(n,x);G.n+=n;const c=$('#cnt');c.textContent=G.n;c.classList.remove('pop');void c.offsetWidth;c.classList.add('pop');st.cur.actor.bellyT=G.hi?clamp(G.i/G.q.length)*.5:G.n/M[sel].full;if(G.on)flock()}
// れんぞくボーナス
const MILE=[15,35,60,90],ADD=[1,1,2,3];
function combo(){const e=$('#combo').children;let p=0;for(let i=0;i<4;i++){e[i].style.setProperty('--v',clamp((G.combo-p)/(MILE[i]-p)));p=MILE[i]}e[4].innerHTML=G.combo>4?`${G.combo} ${T('れんぞく')}`:'';
  if(G.combo>=MILE[G.mile]){const a=ADD[G.mile];G.mile++;G.t+=a;G.max=Math.max(G.max,G.t);pop(`+${a}${T('びょう')}`,'#8ed14f');sfx.bonus();feed(6,.5);if(G.mile>=4){G.mile=0;G.combo=0;}}}
function pop(t,c){const p=$('#pop');p.innerHTML=T(t);p.style.color=c;p.className='';void p.offsetWidth;p.className='a'}
function tickGame(dt){
  if(!G||!G.on||scr!=='play')return;G.el+=dt;if(G.hi){$('#tbar i').style.transform=`scaleX(${1-G.i/G.q.length})`;return}
  G.t-=dt;const s=Math.max(0,Math.ceil(G.t));if(s!==G.sh){G.sh=s;$('#time').textContent=s;if(s<=5&&s>0)sfx.tick();$('#tbar').classList.toggle('low',s<=10)}
  $('#tbar i').style.transform=`scaleX(${clamp(G.t/M[sel].time)})`;if(G.t<=0)finish()}
const RANK=['まだ ぺこぺこ。もうひとくち ほしいな。','すこし まんぞく。つぎは もっと たべるよ。','おなか いっぱい。いい たべっぷり！','まんぷくで ぱんぱん！ すごい！','たべすぎて とべない！ タイピングめいじん！'];
function finish(){G.on=false;bgm(null);sfx.finish();pop('おしまい！','#ffc93c');kb.setTarget(null);$('#word').style.visibility='hidden';
  setTimeout(()=>{$('#word').style.visibility='';if(scr!=='play')return;const x=G.n/M[sel].full,r=x<.18?0:x<.42?1:x<.75?2:x<1.1?3:4,rec=G.n>(D.best[sel]||0);if(rec){D.best[sel]=G.n;save()}
    const sp=(G.ok/Math.max(1,G.el)).toFixed(1),ac=G.ok+G.miss?Math.round(G.ok/(G.ok+G.miss)*100):0;
    $('#resbox').innerHTML=`${rec?'<div class="new">'+T('さいこう きろく！')+'</div>':''}<div class="r1">${M[sel].n} ${st.cur.flock+1}${T('わが たべたのは')}</div><div class="r2">${G.n}<small>${T('つぶ')}</small></div><div class="r3">${T(RANK[r])}</div><dl><div><dt>${T('ただしさ')}</dt><dd>${ac}%</dd></div><div><dt>${T('1びょうに')}</dt><dd>${sp}<small>${T('かい')}</small></dd></div><div><dt>つつかれた</dt><dd>${G.miss}<small>${T('かい')}</small></dd></div></dl><button class="big" id="again">${T('もういちど')}</button><button class="sub" id="bk">${T('とりを えらびなおす')}</button>`;
    $('#again').onclick=()=>{sfx.click();ready()};$('#bk').onclick=()=>{sfx.click();title()};show('result');st.cur.actor.sing();st.live().forEach(m=>m.happy(true));sfx.sing(sel)},TEST?30:1700)}
function clearStep(){G.on=false;D.clear[step]=1;save();kb.setTarget(null);bgm(null);st.cur.actor.happy(true);sfx.finish();sfx.word('hiyoko');say(['_ok1',G.miss===0?'_all':'_ok2'],.95);
  setTimeout(()=>{if(scr!=='play')return;const nx=step+1<STEPS.length;$('#resbox').innerHTML=`${HANA}<div class="hm">はなまる</div><div class="hs">「${T(STEPS[step].t)}」 クリア${G.miss===0?'！ '+T('ぜんぶ せいかい'):''}</div>${nx?`<button class="big" id="again">${T('つぎは')}「${T(STEPS[step+1].t)}」</button>`:`<button class="big" id="again">${T('キンカチョウに ちょうせん')}</button>`}<button class="sub" id="re">${T('おなじのを もういちど')}</button><button class="sub" id="bk">${T('おわる')}</button>`;
    $('#again').onclick=async()=>{sfx.click();if(nx){step++;ready()}else{await pick('kinka');title()}};$('#re').onclick=()=>{sfx.click();ready()};$('#bk').onclick=()=>{sfx.click();title()};show('result');st.cur.actor.sing();setTimeout(()=>{if(scr==='result'&&sel==='hiyoko')sfx.sing('hiyoko')},D.talk?2700:120)},TEST?30:1300)}
function pause(){if(scr!=='play'||!G?.on)return;hush();bgm(null);show('pause')}
$('#pausebtn').onclick=pause;$('#resume').onclick=()=>{sfx.click();show('play');bgm(sel)};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});

// ---- せってい ----
function settings(){const L=[['moji','もじ',['ひらがな','ふりがな','漢字']],['se','おと',['なし','あり']],['bgm','おんがく',['なし','あり']],['talk','ひよこの こえ',['なきごえ','おしゃべり']],['kbv','キーボードを だす',['なし','あり']]];const v=k=>k==='kbv'?!!(D.kb??touch):D[k];
  $('#setlist').innerHTML=L.map(([k,t,o])=>`<button data-k="${k}" ${o[0]!=='なし'?'class="seg"':`aria-pressed="${v(k)}"`}><div>${T(t)}</div>${o[0]!=='なし'?`<span class="two">${o.map((x,i)=>`<b class="${i===+v(k)?'on':''}">${k==='moji'?x:T(x)}</b>`).join('')}</span>`:`<span>${o[+v(k)]}</span>`}</button>`).join('');for(const b of $('#setlist').children)b.onclick=e=>{const k=b.dataset.k,w=e.target.closest('.two b'),i=w?[...w.parentNode.children].indexOf(w):-1;if(k==='moji')D.moji=i<0?(D.moji+1)%3:i;else if(k==='talk'&&i>=0)D.talk=!!i;else if(k==='kbv')D.kb=!v(k);else D[k]=!D[k];applySet();save();sfx.click();if(k==='talk')D.talk?say('_ok1',.12):(hush(),sfx.call('hiyoko'));settings();labels();$('#setlist').querySelector(`[data-k=${k}]`).focus({preventScroll:true})}}
$('#gear').onclick=()=>{audioInit();settings();show('set')};$('#setok').onclick=()=>{sfx.click();show('title')};

// ---- つつかれた！ ----
function crack(x,y,p){
  const W=innerWidth,sz=Math.min(W,innerHeight)*(.24+.20*p),e=document.createElement('div');e.className='hit';e.style.cssText=`left:${x*100}%;top:${y*100}%;--s:${sz*.30}px;--r:${(Math.random()*16-8).toFixed(0)}deg;--x:${(x>.5?-1:1)*sz*.42}px;--y:${Math.max(-sz*.46,sz*.20-y*(innerHeight-parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--kbh')||0)))}px`;
  let d='';if(p>.5){const n=7+(p*5|0),A=[];for(let i=0;i<n;i++)A.push(i/n*6.283+Math.random()*.5);const P=(a,r)=>`${(Math.cos(a)*r).toFixed(1)} ${(Math.sin(a)*r).toFixed(1)}`;A.forEach((a,i)=>{const R=.35+Math.random()*.65,b=a+(Math.random()-.5)*.5;d+=`M${P(a,4)}L${P(b,R*22)}L${P(a+(Math.random()-.5)*.25,R*50)}`;if(p>.7){const c=A[(i+1)%n];d+=`M${P(b,R*22)}L${P(c,12+Math.random()*12)}`}})}
  else for(let i=0;i<8;i++){const a=i/8*6.283;d+=`M${Math.cos(a)*14} ${Math.sin(a)*14}L${Math.cos(a)*26} ${Math.sin(a)*26}`}
  e.innerHTML=`<svg width="${sz}" height="${sz}" viewBox="-50 -50 100 100"><path class="cr" stroke-width="${p>.5?1.1:4}" d="${d}"/>${p>.5?'<circle r="3.4" fill="#fff" opacity=".9"/>':''}</svg><b>${M[sel].hit}</b>`;$('#fx').appendChild(e);setTimeout(()=>e.remove(),TEST?9000:960)}
let vo=0;
const fx={peck(n){sfx.peck(sel,n)},hit(pw,j){const m=M[sel];st.shake=Math.min(1.5,m.shake);sfx.hit(sel,pw);const[x,y]=st.screen(st.cur.actor.act.pt);crack(clamp(x,.12,.88),clamp(y,.16,.8),sel==='hiyoko'?.3:sel==='kinka'?.62:sel==='inko'?.8:1.05);if(navigator.vibrate)try{navigator.vibrate(m.shake*50)}catch{}},
  voice(){const t=st.cur.actor.act?.t-.62;if(!(t>0))return 0;return t<.17||(t>.2&&t<.32)||(t>.35&&t<.7)?1:t>.74&&t<1.65?1.15*(1-(t-.74)*.25):.15}};

// ---- 入力 ----
const CODE={Minus:'-',Comma:',',Period:'.',Space:'space'};
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;audioInit();const c=e.code||'';
  if(e.key==='Escape'){e.preventDefault();if(scr==='play')pause();else if(scr==='pause'){show('play');bgm(sel)}else if(scr!=='title'){clearInterval(cdT);title()}return}
  if(scr==='title'){const i=ORDER.indexOf(sel);if(/^Digit[1-4]$/.test(c)){pick(ORDER[+c[5]-1]);return}
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();const id=ORDER[(i+(e.key==='ArrowRight'?1:3))%4];pick(id);sfx.call(id);return}
    if((c==='Space'||e.key==='Enter')&&!(document.activeElement&&document.activeElement.id==='gear')){e.preventDefault();if(!e.repeat)go()}return}
  if(e.repeat)return;
  if(scr==='steps'){if(e.key==='Enter'||c==='Space'){e.preventDefault();if(document.activeElement?.dataset?.i)document.activeElement.click();else ready()}return}
  if(scr==='result'){if(e.key==='Enter'||c==='Space'){e.preventDefault();$('#again')?.click()}return}
  if(scr==='pause'){if(e.key==='Enter'||c==='Space'){e.preventDefault();$('#resume').click()}return}
  if(scr==='set')return;
  let k=null;if(/^[a-zA-Z\-,.!?]$/.test(e.key))k=e.key.toLowerCase();else if(/^Key[A-Z]$/.test(c))k=c[3].toLowerCase();else if(CODE[c])k=CODE[c];
  if(k){e.preventDefault();if(k!=='space')onKey(k)}else if(e.key.length===1)e.preventDefault()});
addEventListener('pointerdown',()=>audioInit(),{passive:true});

// ---- まわす ----
let last=0;
function frame(dt){st.update(dt,fx);tickGame(dt)}
function loop(t){requestAnimationFrame(loop);const ms=t-last;last=t;if(ms<=0||document.hidden)return;let dt=Math.min(ms/1000,.1);const n=dt>.034?2:1;for(let i=0;i<n;i++)st.update(dt/n,fx);tickGame(Math.min(ms/1000,.25));st.render();if(ms<200)st.perf(ms)}
(async()=>{
  labels();const id=sel;HATCH(.58);try{if(document.fonts)await Promise.race([Promise.all([document.fonts.load('900 40px ZMG','あ'),document.fonts.load('40px DGO','つ')]),new Promise(r=>setTimeout(r,2500))]);
    HATCH(.68);st.onLoad=p=>HATCH(p);await st.show(id)}catch(e){console.error(e);$('#load p').innerHTML=T('この ブラウザでは 3Dを ひょうじ できませんでした。Chrome か Safari の あたらしい ものを ためしてね。');return}
  show('title');HATCH(1,'ピヨッ！');if(!TEST)await new Promise(r=>setTimeout(r,650));$('#load').classList.add('fin');if(!TEST)await new Promise(r=>setTimeout(r,480));$('#load').classList.add('off');if(!TEST)requestAnimationFrame(loop);window.READY=1;
  if(!TEST)for(const x of ORDER){await new Promise(r=>setTimeout(r,500));await st.load(x)}
})();
window.__t={st,kb,D,get G(){return G},get scr(){return scr},frame,pick,go,ready,play,onKey,show,title,finish,layout,setStep(i){step=i},THREE};
if('serviceWorker'in navigator&&location.protocol==='https:'&&window.SW)navigator.serviceWorker.register('sw.js').catch(()=>{});
