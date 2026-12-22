// 音はすべてその場で合成（音声ファイルなし）
let A,out,bus,mus,nb;
export const snd={on:true,bgm:true};
export function audioInit(){
  if(A){if(A.state==='suspended')A.resume();return}
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return;A=new C();out=A.createDynamicsCompressor();out.threshold.value=-14;out.ratio.value=5;out.connect(A.destination);bus=A.createGain();bus.gain.value=.9;bus.connect(out);mus=A.createGain();mus.gain.value=.0;mus.connect(out);
  nb=A.createBuffer(1,A.sampleRate,A.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  // ひかえめな残響
  const ir=A.createBuffer(2,A.sampleRate*.7,A.sampleRate);for(let c=0;c<2;c++){const b=ir.getChannelData(c);for(let i=0;i<b.length;i++)b[i]=(Math.random()*2-1)*Math.pow(1-i/b.length,3.4)}
  const cv=A.createConvolver();cv.buffer=ir;const g=A.createGain();g.gain.value=.16;bus.connect(cv);cv.connect(g);g.connect(out);if(A.state==='suspended')A.resume()}
const ok=()=>A&&snd.on&&A.state==='running';
const env=(g,t,a,p,d)=>{g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+d)};
function tone(type,f,t,d,v,o={}){const s=A.createOscillator(),g=A.createGain();s.type=type;(Array.isArray(f)?f:[f]).forEach((x,i,a)=>i?s.frequency.exponentialRampToValueAtTime(x,t+d*(o.at?o.at[i]:i/(a.length-1))):s.frequency.setValueAtTime(x,t));
  if(o.vib){const l=A.createOscillator(),lg=A.createGain();l.frequency.value=o.vib[0];lg.gain.value=o.vib[1];l.connect(lg);lg.connect(s.frequency);l.start(t);l.stop(t+d+.05)}
  env(g,t,o.a??.006,v,d);let n=s;for(const[ty,fr,q,gn]of o.f||[]){const b=A.createBiquadFilter();b.type=ty;b.frequency.value=fr;b.Q.value=q;if(gn)b.gain.value=gn;n.connect(b);n=b}n.connect(g);g.connect(o.to||bus);s.start(t);s.stop(t+d+.05)}
function noise(t,d,v,f,q=1,type='bandpass'){const s=A.createBufferSource();s.buffer=nb;const b=A.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=A.createGain();env(g,t,.002,v,d);s.connect(b);b.connect(g);g.connect(bus);s.start(t,Math.random()*.8);s.stop(t+d+.02)}
const R=(a,b)=>a+Math.random()*(b-a);
const VOICE={
  hiyoko:{ // ピヨピヨ
    happy(t){for(let i=0;i<4;i++){const q=t+i*.13,f=R(3000,3500);tone('sine',[f,f*1.28,f*.92],q,.10,.16,{at:[0,.35,1]});tone('sine',[f*2,f*2.5,f*1.8],q,.08,.025,{at:[0,.35,1]})}},
    call(t){const f=R(3500,3900);tone('sine',[f,f*.72],t,.14,.13)},
    angry(t){tone('sine',[4300,2900],t,.13,.2);tone('sine',[4500,2700],t+.15,.16,.2)},
    sing(t){for(let i=0;i<12;i++){const f=R(2900,3700);tone('sine',[f,f*1.25,f*.9],t+i*.15,.11,.15,{at:[0,.4,1]})}}},
  kinka:{ // ミッ ミッ プププ
    n(t,f,d,v=.13){tone('sawtooth',[f*.94,f,f*.9],t,d,v,{at:[0,.3,1],f:[['highpass',1500,.7],['peaking',3300,1.6,14],['lowpass',6500,.6]]})},
    happy(t){[[0,690,.09],[.12,690,.09],[.24,760,.07],[.33,640,.13]].forEach(([a,f,d])=>this.n(t+a,f,d))},
    call(t){this.n(t,R(620,720),.10,.09)},
    angry(t){noise(t,.16,.35,3600,1.2);for(let i=0;i<4;i++)this.n(t+i*.05,520,.045,.16)},
    sing(t){for(let r=0;r<3;r++)[[0,690,.07],[.09,690,.07],[.19,900,.05],[.26,560,.12],[.40,1150,.06],[.48,640,.09],[.59,740,.06]].forEach(([a,f,d])=>this.n(t+r*.7+a,f,d,.14))}},
  inko:{ // ピュルピュル ギャッ
    w(t,f,d,v=.1){tone('triangle',[f,f*1.35,f*.85],t,d,v,{at:[0,.4,1],vib:[R(38,60),R(180,420)],f:[['bandpass',3000,.6]]})},
    happy(t){for(let i=0;i<7;i++)this.w(t+i*.085,R(2100,3300),R(.05,.1),.22)},
    call(t){this.w(t,R(2300,3000),.08,.13);this.w(t+.1,R(2300,3000),.07,.12)},
    angry(t){for(const o of[0,.13]){tone('sawtooth',[1500,1900,1200],t+o,.13,.2,{vib:[90,350],f:[['bandpass',2600,.8]]});noise(t+o,.12,.3,3000,.8)}},
    sing(t){for(let i=0;i<24;i++)this.w(t+i*.085,R(1900,3500),R(.04,.12),R(.12,.24))}},
  niwatori:{ // コッコッ コケコッコー
    c(t,f,d,v=.22){tone('sawtooth',[f,f*1.12,f*.7],t,d,v,{at:[0,.25,1],f:[['peaking',950,2.2,12],['peaking',2100,3,9],['lowpass',4200,.7]]});noise(t,d*.5,.05,1400,1)},
    happy(t){[0,.13,.26].forEach((a,i)=>this.c(t+a,R(330,370),.07));this.c(t+.42,520,.22)},
    call(t){this.c(t,R(250,310),.075,.15)},
    angry(t){this.c(t,560,.10,.3);this.c(t+.12,760,.24,.34);noise(t+.12,.2,.14,2200,.8)},
    sing(t){const f=[['peaking',1000,2,13],['peaking',2300,3,10],['lowpass',4600,.7]];t+=.62;tone('sawtooth',[430,560,520],t,.17,.26,{f});tone('sawtooth',[620,700,640],t+.19,.13,.26,{f});tone('sawtooth',[640,860,900,880],t+.34,.36,.3,{at:[0,.25,.6,1],a:.03,f});tone('sawtooth',[820,960,900,640,430],t+.72,.95,.3,{at:[0,.12,.5,.8,1],a:.03,vib:[7,9],f})}},
};
const lastV={t:0};
export const sfx={
  key(){if(!ok())return;const t=A.currentTime;noise(t,.03,.10,2400,1.2);tone('sine',[R(880,940),R(620,680)],t,.05,.05)},
  land(){if(!ok())return;const t=A.currentTime;if(t-(lastV.l||0)<.022)return;lastV.l=t;noise(t,.022,R(.03,.08),R(2600,5200),3)},
  peck(id,n){if(!ok())return;const t=A.currentTime,b={hiyoko:1500,kinka:1700,inko:1300,niwatori:820}[id];noise(t,.03,.30,b,2.2);tone('triangle',[b*.5,b*.28],t,.045,.20);if(n)noise(t+.05,.03,.07,3800,2)},
  word(id){if(!ok())return;const t=A.currentTime;[784,988,1319].forEach((f,i)=>tone('triangle',f,t+i*.055,.16,.10));VOICE[id].happy(t+.08)},
  call(id){if(ok())VOICE[id].call(A.currentTime)},
  angry(id){if(ok())VOICE[id].angry(A.currentTime)},
  sing(id){if(ok())VOICE[id].sing(A.currentTime+.05)},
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
// よみあげ
export function say(t){if(!snd.voice||!snd.on||!window.speechSynthesis)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='ja-JP';u.rate=.95;u.pitch=1.15;u.volume=.9;speechSynthesis.speak(u)}catch{}}
