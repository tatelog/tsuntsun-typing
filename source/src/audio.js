import SP from './speech.json';
import VO from './voices.json';
// 効果音と音楽はその場で合成、鳴き声は録音
let A,out,bus,mus,nb;
export const snd={on:true,bgm:true};
export function audioInit(){
  if(A){if(A.state==='suspended')A.resume();return}
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return;A=new C();out=A.createDynamicsCompressor();out.threshold.value=-14;out.ratio.value=5;out.connect(A.destination);bus=A.createGain();bus.gain.value=.9;bus.connect(out);mus=A.createGain();mus.gain.value=.0;mus.connect(out);
  nb=A.createBuffer(1,A.sampleRate,A.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  // ひかえめな残響
  const ir=A.createBuffer(2,A.sampleRate*.7,A.sampleRate);for(let c=0;c<2;c++){const b=ir.getChannelData(c);for(let i=0;i<b.length;i++)b[i]=(Math.random()*2-1)*Math.pow(1-i/b.length,3.4)}
  const cv=A.createConvolver();cv.buffer=ir;const g=A.createGain();g.gain.value=.16;bus.connect(cv);cv.connect(g);g.connect(out);loadVoices();if(A.state==='suspended')A.resume()}
const ok=()=>A&&snd.on&&A.state==='running';
const env=(g,t,a,p,d)=>{g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+d)};
function tone(type,f,t,d,v,o={}){const s=A.createOscillator(),g=A.createGain();s.type=type;(Array.isArray(f)?f:[f]).forEach((x,i,a)=>i?s.frequency.exponentialRampToValueAtTime(x,t+d*(o.at?o.at[i]:i/(a.length-1))):s.frequency.setValueAtTime(x,t));
  if(o.vib){const l=A.createOscillator(),lg=A.createGain();l.frequency.value=o.vib[0];lg.gain.value=o.vib[1];l.connect(lg);lg.connect(s.frequency);l.start(t);l.stop(t+d+.05)}
  env(g,t,o.a??.006,v,d);let n=s;for(const[ty,fr,q,gn]of o.f||[]){const b=A.createBiquadFilter();b.type=ty;b.frequency.value=fr;b.Q.value=q;if(gn)b.gain.value=gn;n.connect(b);n=b}n.connect(g);g.connect(o.to||bus);s.start(t);s.stop(t+d+.05)}
function noise(t,d,v,f,q=1,type='bandpass'){const s=A.createBufferSource();s.buffer=nb;const b=A.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=A.createGain();env(g,t,.002,v,d);s.connect(b);b.connect(g);g.connect(bus);s.start(t,Math.random()*.8);s.stop(t+d+.02)}
const R=(a,b)=>a+Math.random()*(b-a);
// 鳴き声：実際の録音（インコのみ合成）。前の声が残っていたら短く切って重ならないようにする
const BUF={};let cur=null;
export let voicesReady=null;
function loadVoices(){if(voicesReady)return voicesReady;return voicesReady=Promise.all(Object.entries(VO).flatMap(([b,o])=>Object.entries(o).map(async([k,d])=>{const s=atob(d),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);
  try{(BUF[b]=BUF[b]||{})[k]=await new Promise((y,n)=>{const p=A.decodeAudioData(u.buffer,y,n);if(p&&p.catch)p.catch(n)})}catch{}})))}
const VG={happy:.8,call:.6,angry:1,sing:1};
const vox=(b,k)=>t=>{const f=BUF[b]&&BUF[b][k];if(!f)return;if(cur&&cur.end>t){if(cur.k==='sing')return;try{cur.g.gain.setTargetAtTime(0,t,.015);cur.s.stop(t+.08)}catch{}}
  const s=A.createBufferSource(),g=A.createGain();s.buffer=f;s.playbackRate.value=k==='sing'?1:1+(Math.random()-.5)*.08;g.gain.value=VG[k];s.connect(g);g.connect(bus);s.start(t);cur={s,g,k,end:t+f.duration}};
const VOICE={};for(const b in VO){VOICE[b]={};for(const k in VO[b])VOICE[b][k]=vox(b,k)}
const lastV={t:0};
export const sfx={
  key(){if(!ok())return;const t=A.currentTime;noise(t,.03,.10,2400,1.2);tone('sine',[R(880,940),R(620,680)],t,.05,.05)},
  land(){if(!ok())return;const t=A.currentTime;if(t-(lastV.l||0)<.022)return;lastV.l=t;noise(t,.022,R(.03,.08),R(2600,5200),3)},
  peck(id,n){if(!ok())return;const t=A.currentTime,b={hiyoko:1500,kinka:1700,inko:1300,niwatori:820}[id];noise(t,.03,.30,b,2.2);tone('triangle',[b*.5,b*.28],t,.045,.20);if(n)noise(t+.05,.03,.07,3800,2)},
  word(id){if(!ok())return;const t=A.currentTime;[784,988,1319].forEach((f,i)=>tone('triangle',f,t+i*.055,.16,.10));VOICE[id].happy(t+.08)},
  call(id){if(ok())VOICE[id].call(A.currentTime)},
  angry(id){if(ok())VOICE[id].angry(A.currentTime)},
  sing(id){if(ok())VOICE[id].sing(A.currentTime+(id==='niwatori'?.56:.05))},
  hit(id,p=1){if(!ok())return;const t=A.currentTime,w={hiyoko:.35,kinka:.7,inko:.85,niwatori:1.2}[id]*p;tone('sine',[260-60*w,70],t,.16,.5*w);noise(t,.05,.55*w,1500,.9);noise(t,.016,.6*w,5200,.8);if(w>.6)for(let i=0;i<5;i++)tone('sine',R(3200,7400),t+.01+R(0,.05),R(.08,.22),.03*w)},
  tick(){if(ok())tone('square',1050,A.currentTime,.05,.05,{f:[['lowpass',2600,.7]]})},
  count(n){if(!ok())return;const t=A.currentTime;n?tone('triangle',659,t,.16,.2):[784,1047,1319].forEach(f=>tone('triangle',f,t,.4,.14))},
  bonus(){if(!ok())return;const t=A.currentTime;[1047,1319,1568,2093].forEach((f,i)=>tone('triangle',f,t+i*.05,.18,.11))},
  finish(){if(!ok())return;const t=A.currentTime;[[523,0],[659,.12],[784,.24],[1047,.38]].forEach(([f,a])=>{tone('triangle',f,t+a,.36,.16);tone('sine',f*2,t+a,.3,.05)})},
  star(i=0){if(!ok())return;const t=A.currentTime;[880,1175,1480].forEach((f,k)=>tone('triangle',f*(1+i*.12),t+k*.06,.2,.12))},
  click(){if(ok())tone('triangle',[700,1000],A.currentTime,.07,.12)},
};
// ---- BGM：木琴ふうの短い曲 ----
let bt=null,bp=0,bn=0;
export function bgm(id){
  if(bt){clearInterval(bt);bt=null}if(!A||!id){if(A)mus.gain.setTargetAtTime(0,A.currentTime,.15);return}
  const bpm={hiyoko:88,kinka:112,inko:124,niwatori:138}[id],s=60/bpm/2;const K={hiyoko:0,kinka:2,inko:5,niwatori:-3}[id];
  const CH=[[0,4,7],[9,12,16],[5,9,12],[7,11,14],[0,4,7],[4,7,11],[5,9,12],[7,11,14]],M=[12,-1,16,-1,19,16,14,-1,12,-1,9,-1,12,14,16,-1,17,-1,16,14,12,-1,9,-1,14,-1,11,14,19,-1,-1,-1,12,16,-1,19,24,-1,19,-1,16,-1,19,16,14,-1,11,-1,9,12,17,-1,16,14,12,-1,14,-1,16,14,12,-1,-1,-1];
  bn=0;bp=A.currentTime+.1;mus.gain.setTargetAtTime(snd.on&&snd.bgm?.5:0,A.currentTime,.3);const N=n=>261.63*Math.pow(2,(n+K)/12);
  bt=setInterval(()=>{if(document.hidden)return;if(bp<A.currentTime-.5)bp=A.currentTime+.05;while(bp<A.currentTime+.25){const i=bn%64,c=CH[(i>>3)%8],m=M[i];
    if(m>=0){tone('sine',N(m+12),bp,.26,.075,{to:mus,a:.003});tone('sine',N(m+12)*4,bp,.06,.018,{to:mus,a:.002})}
    if(i%4===0)tone('triangle',N(c[0]-12),bp,.34,.12,{to:mus});if(i%4===2){tone('triangle',N(c[1]),bp,.12,.035,{to:mus});tone('triangle',N(c[2]),bp,.12,.035,{to:mus})}
    bn++;bp+=s*(bn%2?1.12:.88)}},60)}
export function bgmVol(){if(A)mus.gain.setTargetAtTime(snd.on&&snd.bgm&&bt?.5:0,A.currentTime,.1)}
// よみあげ：chibi-tts（mio）で作った音声を再生。端末の読み上げ機能は使わない
let talk=[];const SB={};
function clip(k){return SB[k]||(SB[k]=new Promise((y,n)=>{const s=atob(SP[k]),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);const p=A.decodeAudioData(u.buffer,y,n);if(p&&p.catch)p.catch(n)}))}
export function hush(){for(const s of talk)try{s.stop()}catch{}talk=[]}
export async function say(keys,delay=0){hush();if(!snd.voice||!snd.on||!A)return;const id=say.id=(say.id||0)+1;keys=[].concat(keys).filter(k=>SP[k]);const at=A.currentTime+delay;
  let b;try{b=await Promise.all(keys.map(clip))}catch{return}if(id!==say.id||!snd.on||!snd.voice)return;let t=Math.max(at,A.currentTime+.01);
  for(const f of b){const s=A.createBufferSource(),g=A.createGain();s.buffer=f;g.gain.value=1.15;s.connect(g);g.connect(out);s.start(t);talk.push(s);t+=f.duration+.06}}
