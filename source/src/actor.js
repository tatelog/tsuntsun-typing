// 鳥のふるまい：待つ・ついばむ・喜ぶ・突く・歌う
import * as THREE from 'three';
import { clamp, mix, smooth, rng } from './sdf.js';
const V3=THREE.Vector3;
const CFG={
  hiyoko:{scale:1.12,x:-.36,z:.0,yaw:-.95,feed:.92,peckT:.30,hop:.20,hops:3,flapHz:15,lunge:.80,wingLunge:.6,fluff:.45,near:1.75,idle:1.1,bellyMax:.27},
  kinka:{scale:1.06,x:-.42,z:-.05,yaw:-.88,feed:.98,peckT:.26,hop:.26,hops:3,flapHz:15,lunge:1,wingLunge:.25,fluff:.55,near:1.3,idle:1.2,bellyMax:.27},
  inko:{scale:.98,x:-.46,z:-.05,yaw:-.88,feed:1.10,peckT:.30,hop:.16,hops:2,flapHz:11,lunge:1,wingLunge:.45,fluff:.5,near:1.15,idle:.9,bellyMax:.27},
  niwatori:{scale:.80,x:-.62,z:-.15,yaw:-.72,feed:1.42,peckT:.32,hop:.20,hops:2,flapHz:7,lunge:1.25,wingLunge:1,fluff:.35,near:.86,idle:1,bellyMax:.27},
};
const KEYS=['pitch','roll','yaw','neck','neckYaw','stretch','headPitch','headYaw','headRoll','jaw','tail','tailFan','tailYaw','wing','fluff','hackle','bx','by','bz','wingDroop'];
const RATE={headYaw:20,headPitch:20,headRoll:16,neck:16,neckYaw:16,jaw:40,pitch:13,wing:20,fluff:9,hackle:12,stretch:16,tail:14,tailFan:12,wingDroop:9};
export class Actor{
  constructor(bird,grains,id,mate=null){
    this.b=bird;this.g=grains;this.id=id;this.c={...CFG[id],...(mate||{})};this.mate=mate;this.group=new THREE.Group();this.group.add(bird.group);this.R=rng(mate?mate.seed:99);
    this.home=new V3(this.c.x,0,this.c.z);this.reset();
  }
  setX(o){if(this.ox===o)return;const d=o-(this.ox||0);this.ox=o;this.home.x=this.c.x+o;this.pos.x+=d;this.feed.x+=d;if(!this.mate){this.g.clear();this.g.setCenter(this.feed)}}
  reset(){
    this.t=0;this.pos=this.home.clone();this.vy=0;this.yaw=this.c.yaw;this.look={y:0,p:0,r:0,next:0};this.blink={t:2,k:0};this.act=null;this.queue=[];this.peck=null;this.fed=0;this.belly=0;this.bellyT=0;this.anger=0;this.lid=0;
    this.yv=0;this.sleep=0;
    for(const k of KEYS)this.b.pose[k]=0;this.b.pose.belly=0;
    const f=new V3(this.c.feed,0,.04).applyAxisAngle(new V3(0,1,0),this.c.yaw).multiplyScalar(this.c.scale).add(this.home);this.feed=f;if(!this.mate)this.g.setCenter(f);
  }
  tipWorld(){const v=this.b.tip();return v.applyMatrix4(this.b.group.matrixWorld)}
  start(a){this.act={...a,t:0};this.peck=null}
  happy(big){if(this.act&&this.act.n==='lunge')return;this.start({n:'happy',d:big?1.5:.95,big})}
  angry(cam,pt,power=1){
    if(this.act&&this.act.n==='lunge'){if(this.act.t>.30&&this.act.jabs<3){this.act.jabs++;this.act.t=.13;this.act.hit=false;this.act.from=this.pos.clone()}return}
    this.start({n:'lunge',d:.70,pt,cam,power,jabs:1,hit:false,from:this.pos.clone()});this.anger=Math.min(1,this.anger+.4)}
  enter(){this.reset();if(this.ox){const o=this.ox;this.ox=0;this.home.x=this.c.x;this.setX(o)}this.pos.copy(this.home);this.pos.y=2.8;this.start({n:'enter',d:.85})}
  sing(){this.start({n:'sing',d:this.id==='niwatori'?2.3:2.2})}
  wonder(){this.look.r=(this.R()>.5?1:-1)*.5;this.look.next=this.t+.9}
  update(dt,fx){
    this.t+=dt;const t=this.t,c=this.c,p=this.b.pose,T={};for(const k of KEYS)T[k]=0;let flap=0,flapTip=0,yaw=c.yaw,k=0,tuck=0,y=0;const tgt=this.home.clone();let rate=9;
    this.anger=Math.max(0,this.anger-dt*.25);
    // 息・体重移動
    T.fluff=.05+this.anger*.14+Math.sin(t*2.1)*.012;T.roll=Math.sin(t*.7)*.018;T.by=Math.sin(t*2.1)*.004;
    T.hackle=this.anger*.3;
    // きょろきょろ（鳥らしい、すばやい首ふり）
    if(t>this.look.next){const l=this.look;l.next=t+.45+this.R()*1.7/c.idle;const w=this.R();
      if(w<.42){l.y=-(c.yaw+1.57)*-1*-.55+(this.R()-.5)*.3;l.p=.02;l.r=(this.R()-.5)*.35}else{l.y=(this.R()-.5)*1.5;l.p=(this.R()-.45)*.45;l.r=(this.R()-.5)*.4}
      if(this.R()<.25)this.tw=t;}
    T.headYaw=this.look.y*.75;T.neckYaw=this.look.y*.35;T.headPitch=this.look.p;T.headRoll=this.look.r;
    if(this.tw&&t-this.tw<.35)T.tail=Math.sin((t-this.tw)/.35*Math.PI*2)*.14;
    // まばたき
    this.blink.t-=dt;if(this.blink.t<0){this.blink.t=1.4+this.R()*3.2;this.blink.k=.16}
    this.blink.k=Math.max(0,this.blink.k-dt);p.blink=this.sleep?mix(p.blink,.8,.1):(this.blink.k>0?Math.sin(this.blink.k/.16*Math.PI):0);
    const a=this.act;let direct=null;
    // ---- ついばみ ----
    if(!a||(a.n==='happy'&&a.t>.45&&this.g.ground>5)){if(a)this.act=null;
      if(!this.peck&&this.g.ground>0&&!this.c.far){const q=this.mate?this.feed.clone().add(new V3((this.R()-.5)*.3,0,(this.R()-.5)*.25)):this.g.target();if(q){const L=q.clone();const off=L.clone().sub(this.pos).applyAxisAngle(new V3(0,1,0),-this.yaw).multiplyScalar(1/c.scale);off.y=Math.max(off.y,.0)+.02;const s=this.b.solvePeck(off);this.peck={s,t:0,d:c.peckT*(this.g.ground>14?.78:1),e:false,from:this.pk||0}}}
    }
    if(this.peck){const q=this.peck;q.t+=dt/q.d;const u=q.t;k=u<.42?mix(q.from,1,smooth(0,.42,u)**1.3):u<.54?1:mix(1,this.g.ground>0?.42:0,smooth(.54,1,u));
      if(u>.40&&!q.e){q.e=true;const n=this.g.eat(this.tipWorld(),2+Math.floor(this.g.ground/7));this.fed+=n;fx.peck(n)}
      T.jaw=u<.40?.32*smooth(.05,.35,u):(u<.62?.05:.10+.10*Math.sin(u*40));if(u>=1){this.peck=null}}
    this.pk=k;
    if(a){a.t+=dt;const u=a.t/a.d;
      if(a.n==='enter'){y=2.8*(1-u)**1.7+.001;tuck=1-smooth(.75,1,u);const w=1-smooth(.82,1,u);T.wing=w;flap=.5+Math.sin(a.t*c.flapHz*Math.PI*2)*.9;T.tailFan=w;T.pitch=.2*w;T.headYaw=T.neckYaw=0;rate=30}
      else if(a.n==='happy'){
        const n=a.big?c.hops+2:c.hops,h=a.t*(n/a.d);const ph=h%1;y=h<n?Math.sin(ph*Math.PI)*c.hop*(a.big?1.25:1):0;tuck=Math.sin(ph*Math.PI)*.75;
        const w=smooth(0,.08,u)*(1-smooth(.78,.98,u));T.wing=w;flap=.35+Math.sin(a.t*c.flapHz*Math.PI*2)*.85;flapTip=-Math.cos(a.t*c.flapHz*Math.PI*2)*.35;
        T.headPitch=.25+Math.sin(a.t*18)*.12;T.headYaw=-.25*0;T.jaw=.22+.22*Math.sin(a.t*34);T.fluff=.12;T.tailFan=w;T.tail=.15;T.stretch=.05;T.headRoll=Math.sin(a.t*9)*.2;yaw=c.yaw-.35*w;T.headYaw=0;T.neckYaw=0;
        if(this.id==='inko'){T.neck=Math.sin(a.t*22)*.32;T.headPitch=-Math.sin(a.t*22)*.2+.1}
        T.pitch=.10;
      }else if(a.n==='sing'){
        const w=smooth(0,.12,u)*(1-smooth(.88,1,u));T.headRoll=0;T.headYaw=0;T.neckYaw=0;
        if(this.id==='niwatori'){const f=a.t<.62?1:0;T.wing=f;flap=.3+Math.sin(a.t*5.2*Math.PI*2)*.9;T.neck=.30*w;T.stretch=.17*w;T.headPitch=.52*w;T.pitch=.22*w;T.jaw=a.t>.62?(.55*fx.voice()):.1;T.hackle=.30*w;T.tail=.1;yaw=c.yaw+.1}
        else{T.stretch=.05*w;T.headPitch=.2*w+Math.sin(a.t*26)*.05;T.jaw=(.18+.22*Math.sin(a.t*38))*w;T.fluff=.24*w;yaw=c.yaw+Math.sin(a.t*7)*.28*w-.3*w;y=Math.abs(Math.sin(a.t*7))*.09*w;tuck=.3*Math.abs(Math.sin(a.t*7))*w;T.wingDroop=.25*w;if(this.id==='inko'){T.neck=Math.sin(a.t*20)*.36*w;T.wing=.12*w}}
      }else if(a.n==='lunge'){
        const face=-Math.PI/2;const s=a.t;const pre=smooth(0,.12,s),go=smooth(.12,.25,s)**1.4,back=smooth(.38,a.d,s);const hold=go*(1-back);
        yaw=mix(c.yaw,face+Math.atan2(a.pt.x-this.home.x,a.pt.z-this.home.z)*1,pre*(1-back*.9));
        T.neck=mix(.35*pre,-.25,go)*(1-back);T.pitch=mix(.16*pre,-.10,go)*(1-back);T.stretch=mix(-.03*pre,.14*(this.id==='niwatori'?1.2:.6),go)*(1-back);T.headPitch=mix(.0,.22,go)*(1-back);T.headYaw=T.neckYaw=T.headRoll=0;
        T.jaw=(s<.25?.62*smooth(.04,.16,s):.12)*(1-back);T.fluff=c.fluff*pre*(1-back*.8);T.hackle=.75*pre*(1-back*.7);T.wing=c.wingLunge*go*(1-back);flap=.35+Math.sin(s*30)*.35;T.tailFan=.7*hold;p.blink=0;tuck=hold*.55;
        // くちばしの先が画面のガラスに当たる位置へ
        const tip=this.b.tip().multiplyScalar(c.scale).applyAxisAngle(new V3(0,1,0),this.yaw);const L=a.pt.clone().sub(tip);const jab=1-.09*Math.sin(clamp((s-.25)/.13)*Math.PI);
        const q=new V3().lerpVectors(s<.25?a.from:this.home,L,(s<.25?go:(1-back)*jab)*Math.min(1,a.power));direct=q;
        if(s>.245&&!a.hit){a.hit=true;fx.hit(a.power,a.jabs)}
      }
      if(a.t>=a.d)this.act=null;
    }
    // なめらかにまぜる
    for(const q of KEYS){const r=RATE[q]||14;p[q]+=(T[q]-p[q])*(1-Math.exp(-dt*r*(a&&a.n==='lunge'?1.9:1)))}
    p.flap=flap;p.flapTip=flapTip;
    if(this.peck){const s=this.peck.s;p.pitch=mix(p.pitch,s.pitch,k);p.neck=mix(p.neck,s.neck,k);p.headPitch=mix(p.headPitch,s.headPitch,k);p.bx=mix(p.bx,s.bx,k);p.neckYaw=mix(p.neckYaw,s.yaw*.6,k);p.yaw=mix(p.yaw,s.yaw*.4,k);p.headYaw=mix(p.headYaw,0,k);p.headRoll=mix(p.headRoll,0,k);p.tail=mix(p.tail,.12,k)}
    this.belly+=(Math.min(1,this.bellyT)-this.belly)*(1-Math.exp(-dt*1.6));const gul=this.peck&&this.peck.e?Math.sin(clamp(this.peck.t*2-1)*Math.PI)*.012:0;p.belly=this.belly*c.bellyMax+Math.sin(t*2.1)*.004+gul;
    p.legTuck=tuck;
    this.yaw+=(yaw-this.yaw)*(1-Math.exp(-dt*(a?22:8)));
    if(direct)this.pos.copy(direct);else{this.pos.lerp(tgt,1-Math.exp(-dt*12));this.pos.y=y||this.pos.y*Math.exp(-dt*20)}
    this.group.position.copy(this.pos);this.group.rotation.y=this.yaw;this.group.scale.setScalar(c.scale);
    this.jig(dt);this.b.U.uTime.value=t;this.b.apply();this.group.updateMatrixWorld(true);
  }
  jig(dt){const j=this.b.jig;if(!j)return;const h=new V3(.9,2.7,0).applyMatrix4(this.b.mats.head).applyMatrix4(this.group.matrixWorld);const ax=clamp((h.x-(j.lx??h.x))/Math.max(dt,.004),-9,9),ay=clamp((h.y-(j.ly??h.y))/Math.max(dt,.004),-9,9);j.lx=h.x;j.ly=h.y;
    const dvx=ax-(j.vx||0),dvy=ay-(j.vy||0);j.vx=ax;j.vy=ay;
    const n=Math.max(1,Math.ceil(dt/.008)),d=dt/n;for(let i=0;i<n;i++){j.cv+=(-j.c*420-j.cv*9)*d;j.c+=j.cv*d;j.wv+=(-j.w*230-j.wv*7)*d;j.w+=j.wv*d}
    j.cv+=clamp(dvx*.5+dvy*.3,-6,6);j.wv+=clamp(-dvx*.9+dvy*.7,-9,9);j.c=clamp(j.c,-.5,.5);j.w=clamp(j.w,-.9,.9)}
}
