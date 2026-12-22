// キーボードの絵と、うごく手
const U=62,S=56,FC={5:'#ee5a94',4:'#f28a17',3:'#2ea44b',2:'#2492e6',1:'#8f63d6'};
export const FNAME={5:'こゆび',4:'くすりゆび',3:'なかゆび',2:'ひとさしゆび',1:'おやゆび'};
const MAP={};const reg=(h,f,ks)=>{for(const k of ks.split(' '))MAP[k]=[h,f]};
reg('L',5,'q a z 1');reg('L',4,'w s x 2');reg('L',3,'e d c 3');reg('L',2,'r f v t g b 4 5');reg('R',2,'y h n u j m 6 7');reg('R',3,'i k , 8');reg('R',4,'o l . 9');reg('R',5,'p ; / 0 - : @');reg('R',1,'space');
export const fingerOf=k=>MAP[k];export const colorOf=k=>MAP[k]?FC[MAP[k][1]]:'#999';
const el=(n,a={},p)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',n);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e};
export class Keyboard{
  constructor(root,onKey){
    this.root=root;this.onKey=onKey;this.svg=el('svg',{class:'kb',role:'img','aria-label':'キーボードの おてほん'},root);this.keys={};this.target=null;this.hands=true;this.build();this.raf=0;
  }
  build(){
    const s=this.svg;s.innerHTML='<defs><linearGradient id="kcap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#ece8df"/></linearGradient><linearGradient id="skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffdcc0"/><stop offset="1" stop-color="#f3b993"/></linearGradient></defs>';
    this.gk=el('g',{},s);this.gh=el('g',{class:'hands'},s);this.gl=el('g',{class:'kl'},s);
    const put=(k,x,y,w=1,lab,stub)=>{
      const X=x*U,Y=y*U,W=w*U-(U-S),m=MAP[k],c=m&&!stub?FC[m[1]]:null;const g=el('g',{class:'key'+(stub?' stub':''),'data-k':k},this.gk);
      el('rect',{x:X,y:Y+4,width:W,height:S,rx:9,class:'ks',fill:c&&!stub?c:'#b9b3a7','fill-opacity':c?.55:.5},g);
      const r=el('rect',{x:X,y:Y,width:W,height:S-1,rx:9,class:'kf',fill:'url(#kcap)',stroke:c||'#cfc9bc','stroke-width':c?2.4:1.4},g);
      let tint=null;if(c)tint=el('rect',{x:X,y:Y,width:W,height:S-1,rx:9,fill:c,class:'kt'},g);
      if(k==='f'||k==='j')el('rect',{x:X+W/2-10,y:Y+S-10,width:20,height:4.5,rx:2.2,fill:c,class:'bump'},g);
      const t=el('text',{x:X+W/2,y:Y+(stub?S/2+6:25),class:stub?'ls':'ll'},this.gl);t.textContent=lab??k.toUpperCase();
      this.keys[k]={g,r,tint,t,x:X+W/2,y:Y+S/2,c,stub};
      if(!stub){g.addEventListener('pointerdown',e=>{e.preventDefault();this.onKey(k)})}
    };
    put('hz',0,0,1,'',1);'1234567890'.split('').forEach((k,i)=>put(k,1+i,0,1,k,1));put('-',11,0,1,'ー');put('^',12,0,1,'^',1);put('yen',13,0,1,'¥',1);put('bs',14,0,1,'',1);
    put('tab',0,1,1.5,'',1);'qwertyuiop'.split('').forEach((k,i)=>put(k,1.5+i,1));put('@',11.5,1,1,'@',1);put('[',12.5,1,1,'[',1);put('en',13.5,1,1.5,'',1);
    put('cap',0,2,1.75,'',1);'asdfghjkl'.split('').forEach((k,i)=>put(k,1.75+i,2));put(';',10.75,2,1,';',1);put(':',11.75,2,1,':',1);put(']',12.75,2,1,']',1);put('e2',13.75,2,1.25,'',1);
    put('sh',0,3,2.25,'',1);'zxcvbnm'.split('').forEach((k,i)=>put(k,2.25+i,3));put(',',9.25,3,1,'、',1);put('.',10.25,3,1,'。',1);put('/',11.25,3,1,'',1);put('bk',12.25,3,1,'',1);put('s2',13.25,3,1.75,'',1);
    put('space',4,4,5.6,'スペース',1);put('c1',0,4,1.25,'',1);put('c2',1.25,4,1.25,'',1);put('c3',2.5,4,1.5,'',1);put('c4',9.6,4,1.4,'',1);put('c5',11,4,1.25,'',1);put('c6',12.25,4,1.25,'',1);put('c7',13.5,4,1.5,'',1);
    // 手
    const K=k=>[this.keys[k].x,this.keys[k].y+19];
    const mk=(side,homes,th)=>{const d=side==='L'?1:-1,cx=side==='L'?(K('a')[0]+K('f')[0])/2+18:(K('j')[0]+K(';')[0])/2-18,by=4.75*U;
      const base=[[5,-70],[4,-26],[3,16],[2,58]].map(([f,o])=>({f,b:[cx+o*d,by+(f===5?26:f===2?8:0)],w:f===5?31:f===3?39:37}));
      const F=base.map((q,i)=>({...q,home:K(homes[i]),tip:K(homes[i]).slice()}));
      F.push({f:1,b:[cx+76*d,by+78],w:42,home:[side==='L'?5.85*U:7.65*U,4.5*U],tip:[side==='L'?5.85*U:7.65*U,4.5*U]});
      const g=el('g',{class:'hand'},this.gh);const out=el('g',{fill:'none',stroke:'#b9744d','stroke-linecap':'round','stroke-linejoin':'round'},g),fil=el('g',{fill:'none',stroke:'url(#skin)','stroke-linecap':'round','stroke-linejoin':'round'},g);
      const pal=`M${cx-88*d} ${by+26} Q${cx-10*d} ${by-22} ${cx+78*d} ${by+10} Q${cx+104*d} ${by+80} ${cx+66*d} ${by+230} L${cx-62*d} ${by+230} Q${cx-84*d} ${by+130} ${cx-88*d} ${by+26}Z`;
      el('path',{d:pal,fill:'#f6c4a0',stroke:'#b9744d','stroke-width':6},out);el('path',{d:pal,fill:'#f6c4a0',stroke:'none'},fil);
      for(const q of F){q.o=el('path',{'stroke-width':q.w+6},out);q.p=el('path',{'stroke-width':q.w,stroke:'#f9cba8'},fil);q.a=el('path',{'stroke-width':q.w-2,stroke:FC[q.f],class:'fa'},fil);q.n=el('ellipse',{rx:q.w*.27,ry:q.w*.33,fill:FC[q.f],stroke:'#fff','stroke-width':2.5},fil)}
      return{side,F,d}};
    this.H={L:mk('L',['a','s','d','f']),R:mk('R',[';','l','k','j'])};this.draw();
  }
  move(k,x,y){const q=this.keys[k],X=x*U,Y=y*U;const r=q.g.children;r[0].setAttribute('x',X);r[0].setAttribute('y',Y+4);for(const e of[r[1],r[2]])if(e){e.setAttribute('x',X);e.setAttribute('y',Y)}q.t.setAttribute('x',X+S/2);q.t.setAttribute('y',Y+(q.stub?S/2+6:25));q.x=X+S/2;q.y=Y+S/2}
  layout(compact,hands){const mv=compact&&!hands;if(mv!==this.mv){this.mv=mv;this.move('-',mv?10.75:11,mv?2:0);this.keys[';'].g.style.display=this.keys[';'].t.style.display=mv?'none':''}
    this.compact=compact;this.hands=hands;const y0=compact?0.86*U:-6;const x0=compact?1.38*U:-6,x1=compact?11.80*U:15*U;const h=hands?6.35*U:(compact?4.02*U:5*U);
    this.svg.setAttribute('viewBox',`${x0} ${y0} ${x1-x0} ${h-y0}`);this.svg.classList.toggle('compact',compact);this.gh.style.display=hands?'':'none';this.svg.classList.toggle('teach',hands);this.ratio=(x1-x0)/(h-y0)}
  // compactのときだけ「ー」を右上へ
  setTarget(k){
    if(this.target===k)return;const o=this.keys[this.target];if(o){o.g.classList.remove('on');o.t.classList.remove('on')}
    this.target=k;const q=this.keys[k];if(q){q.g.classList.add('on');q.t.classList.add('on');this.gk.appendChild(q.g)}
    const m=MAP[k];for(const s of['L','R'])for(const f of this.H[s].F){const on=!!(m&&m[0]===s&&m[1]===f.f);f.on=on;f.to=on&&q?[q.x,q.y+20]:f.home;f.a.classList.toggle('on',on);f.n.setAttribute('fill',on?'#fff':FC[f.f])}
    this.kick()}
  press(k,good){const q=this.keys[k];if(!q)return;const c=good?'hit':'bad';q.g.classList.remove('hit','bad');void q.g.getBoundingClientRect();q.g.classList.add(c);setTimeout(()=>q.g.classList.remove(c),good?130:380)}
  kick(){if(this.raf)return;let last=performance.now();const f=t=>{const dt=Math.min(.05,(t-last)/1000);last=t;let mv=false;const k=1-Math.exp(-dt*16);
      for(const s of['L','R'])for(const q of this.H[s].F){const to=q.to||q.home;for(const i of[0,1]){const d=to[i]-q.tip[i];q.tip[i]+=d*k;if(Math.abs(d)>.3)mv=true}}
      this.draw();this.raf=mv?requestAnimationFrame(f):0};this.raf=requestAnimationFrame(f)}
  draw(){for(const s of['L','R']){const h=this.H[s];for(const q of h.F){const[a,b]=q.b,[x,y]=q.tip,mx=(a+x)/2+(q.f===1?0:-h.d*(q.f-3)*-5),my=(b+y)/2-(q.f===1?6:0),d=`M${a} ${b} Q${mx} ${my} ${x} ${y}`;q.o.setAttribute('d',d);q.p.setAttribute('d',d);q.a.setAttribute('d',d);
      const an=Math.atan2(y-my,x-mx)*57.3+90;q.n.setAttribute('transform',`translate(${x} ${y-2}) rotate(${an})`)}}}
}
