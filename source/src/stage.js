import * as THREE from 'three';
import { Bird } from './bird.js';
import { SPECIES } from './species.js';
import { Grains } from './food.js';
import { Actor } from './actor.js';
import { clamp } from './sdf.js';
const V3=THREE.Vector3;
const LIGHT={
  hiyoko:{d:[-2.2,4.5,2.5],i:3.5,c:'#fff2d2',sh:['#1c1208',.50],env:1.5},
  kinka:{d:[2.5,5,2.8],i:3.6,c:'#fff0d6',sh:['#17120c',.55],env:1.5},
  inko:{d:[-2.5,5.5,3.2],i:3.8,c:'#fff1da',sh:['#2a0c04',.50],env:1.45},
  niwatori:{d:[-4.5,3.0,2.8],i:4.6,c:'#ffdcae',sh:['#170c06',.52],env:1.6},
};
const NOFX={peck(){},hit(){},voice:()=>0};
// 仲間の立ち位置：餌を囲む向き（度）と距離
const SPOT=[[322,1.72],[176,1.72],[2,1.86],[272,1.95]];
export class Stage{
  constructor(canvas,assets){
    this.assets=assets;this.cv=canvas;
    const r=this.r=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
    r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.toneMapping=THREE.NeutralToneMapping;r.toneMappingExposure=1;r.autoClear=false;
    this.mobile=/Mobi|Android|iPad|iPhone/i.test(navigator.userAgent)||navigator.maxTouchPoints>1&&Math.min(screen.width,screen.height)<900;
    this.maxDpr=Math.min(window.devicePixelRatio||1,this.mobile?1.75:2);this.dpr=this.maxDpr;this.q=this.mobile?.8:1;
    this.cam=new THREE.PerspectiveCamera(42,1.6,.12,40);this.cam.position.set(0,1.55,7.2);this.cam.lookAt(0,1.15,0);
    this.pm=new THREE.PMREMGenerator(r);this.sets={};this.cur=null;this.shake=0;this.t=0;this.frames=[];
    // 背景（写真のように敷く）
    this.bgU={map:{value:null},map2:{value:null},mixv:{value:0},off:{value:new THREE.Vector4(0,0,1,1)}};
    this.bg=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:this.bgU,depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',fragmentShader:'uniform sampler2D map;uniform vec4 off;varying vec2 u;void main(){vec2 q=off.xy+u*off.zw;gl_FragColor=vec4(texture2D(map,clamp(q,.001,.999)).rgb,1.);}'}));this.bg.frustumCulled=false;
    this.bgS=new THREE.Scene();this.bgS.add(this.bg);
    this.fit={h:.5,cy:.52,cx:.5};
  }
  async load(id){
    if(this.sets[id])return this.sets[id];if(this['p_'+id])return this['p_'+id];
    return this['p_'+id]=(async()=>{
      const tl=new THREE.TextureLoader();const[bg,env]=await Promise.all([tl.loadAsync(this.assets.bg[id]),tl.loadAsync(this.assets.env[id])]);
      bg.colorSpace=THREE.NoColorSpace;bg.generateMipmaps=false;bg.minFilter=THREE.LinearFilter;env.colorSpace=THREE.SRGBColorSpace;env.mapping=THREE.EquirectangularReflectionMapping;
      if(this.onLoad){this.onLoad(.86);await new Promise(r=>setTimeout(r,60))}await new Promise(r=>setTimeout(r,0));
      const S=new THREE.Scene(),L=LIGHT[id];S.environment=this.pm.fromEquirectangular(env).texture;S.environmentIntensity=L.env;env.dispose();
      const sun=new THREE.DirectionalLight(L.c,L.i);sun.position.set(...L.d).normalize().multiplyScalar(9).add(new V3(0,.8,.6));sun.target.position.set(0,.8,.6);sun.castShadow=true;const ms=this.mobile?1024:2048;sun.shadow.mapSize.set(ms,ms);const q=sun.shadow.camera;q.left=-2.5;q.right=2.5;q.top=2.4;q.bottom=-2.2;q.near=2;q.far=16;sun.shadow.bias=-.0006;sun.shadow.normalBias=.014;sun.shadow.radius=2.2;S.add(sun,sun.target);
      const gm=new THREE.ShadowMaterial({color:L.sh[0],opacity:L.sh[1]});const gr=new THREE.Mesh(new THREE.PlaneGeometry(16,12).rotateX(-Math.PI/2),gm);gr.position.set(0,.001,1);gr.receiveShadow=true;gr.renderOrder=-2;S.add(gr);
      const ct=document.createElement('canvas');ct.width=ct.height=128;const x=ct.getContext('2d'),g=x.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,'rgba(255,255,255,.75)');g.addColorStop(.45,'rgba(255,255,255,.32)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);
      const ao=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(ct),color:L.sh[0],transparent:true,opacity:.62,depthWrite:false,toneMapped:false}));ao.position.y=.003;ao.renderOrder=-1;S.add(ao);
      const bird=new Bird(SPECIES[id](),this.q);const grains=new Grains(id);const actor=new Actor(bird,grains,id);S.add(actor.group,grains.group);
      actor.update(.016,NOFX);
      return this.sets[id]={id,S,bg,bird,grains,actor,ao,sun,mates:[],flock:0};
    })();
  }
  get maxMates(){return this.low?1:this.mobile?2:4}
  // 仲間を先に用意しておく（遊んでいる最中に固まらないように）
  prepare(){const s=this.cur,c=s.actor.c;if(s.mates.length>=this.maxMates)return;const F=new V3(c.feed,0,.04).applyAxisAngle(new V3(0,1,0),c.yaw).multiplyScalar(c.scale).add(new V3(c.x,0,c.z));
    while(s.mates.length<this.maxMates){const i=s.mates.length,[deg,k]=SPOT[i],r=deg*Math.PI/180,sc=c.scale*[.94,.9,.97,.92][i],D=c.feed*sc*k*(s.id==='hiyoko'?.86:s.id==='niwatori'?.9:1),x=F.x+Math.cos(r)*D,z=F.z+Math.sin(r)*D;
      const b=new Bird(s.bird.sp,this.q,s.bird),a=new Actor(b,s.grains,s.id,{x,z,yaw:-Math.atan2(F.z-z,F.x-x),scale:sc,seed:200+i*17,near:c.near*(1.5+.25*i),peckT:c.peckT*(1+.12*i)});
      a.group.visible=false;s.S.add(a.group);const ao=s.ao.clone();ao.material=s.ao.material.clone();ao.visible=false;s.S.add(ao);a.ao=ao;if(s.actor.ox)a.setX(s.actor.ox);a.update(.016,NOFX);s.mates.push(a)}
    // 一度だけ裏で描いてGPUへ送っておく（登場の瞬間に引っかからないように）。直後に普段の絵で上書きする
    const vis=s.mates.map(a=>a.group.visible);for(const a of s.mates)a.group.visible=true;this.render();s.mates.forEach((a,i)=>a.group.visible=vis[i]);this.render()}
  shade(m){const o=m.ao,k=m.c.scale;o.position.set(m.pos.x+.02,.003,m.pos.z+.05);o.scale.set(1.75*k,1,1.15*k);o.material.opacity=.62*clamp(1-m.pos.y*1.4)*clamp((1.7-m.pos.z)/.6);o.visible=o.material.opacity>.004}
  addMate(){const s=this.cur;if(s.flock>=Math.min(s.mates.length,this.maxMates))return false;const a=s.mates[s.flock++];a.enter();a.bellyT=.2;a.update(.001,NOFX);a.group.visible=true;this.shade(a);return true}
  clearMates(){const s=this.cur;if(!s)return;s.flock=0;for(const a of s.mates){a.group.visible=false;a.ao.visible=false}}
  live(){const s=this.cur;return s.mates.slice(0,s.flock)}
  async show(id){const s=await this.load(id);this.cur=s;this.bgU.map.value=s.bg;this.resize();return s}
  resize(){
    const W=this.cv.clientWidth||1,H=this.cv.clientHeight||1;this.dirty=true;this.W=W;this.H=H;
    const f=this.fit,bx=f.bx||0,s=this.cur;if(s){s.actor.setX(bx);for(const a of s.mates)a.setX(bx);const L=LIGHT[s.id];s.sun.position.set(...L.d).normalize().multiplyScalar(9).add(new V3(bx,.8,.6));s.sun.target.position.set(bx,.8,.6)}let Hp=Math.max(f.h*H/.40,W/1.6/2.4,H*1.035);this.Hp=Hp;this.Wp=Hp*1.6;
    const v=new V3((f.wx??.08)+bx,1.08,0);this.cam.clearViewOffset();this.cam.aspect=1.6;this.cam.updateProjectionMatrix();this.cam.updateMatrixWorld();v.project(this.cam);
    const px=(v.x*.5+.5)*this.Wp,py=(.5-v.y*.5)*Hp,m=Hp*.015;
    // 横長で低い画面では背景だけ横に広げ、鳥の全身を優先する
    this.ox=this.Wp-m*2>=W?clamp(px-f.cx*W,m,this.Wp-W-m):px-f.cx*W;this.oy=clamp(py-f.cy*H,m,Hp-H-m);this.view(0,0);
  }
  view(dx,dy){const x=this.ox+dx,y=clamp(this.oy+dy,0,this.Hp-this.H);this.cam.setViewOffset(this.Wp,this.Hp,x,y,this.W,this.H);const w=this.Wp-this.Hp*.03<this.W;this.bgU.off.value.set(w?.012+dx/this.W:x/this.Wp,1-(y+this.H)/this.Hp,w?.976:this.W/this.Wp,this.H/this.Hp)}
  // 画面上の点(0..1)を、カメラからの距離dの空間の点へ
  point(sx,sy,d){const v=new V3(sx*2-1,1-sy*2,.5).unproject(this.cam).sub(this.cam.position).normalize();return v.multiplyScalar(d).add(this.cam.position)}
  toss(n,sx=.5,spread){const s=this.cur;spread=spread||.34+.13*s.flock;s.grains.toss(this.point(clamp(sx,.1,.9),1.02,4.1),n,spread)}
  treat(){const s=this.cur;s.grains.throwTreat(this.point(.5,1.05,4.0),s.actor.tipWorld(),.42)}
  lunge(power=1,sx=.5,sy=.45){const a=this.cur.actor;a.angry(null,this.point(sx+(Math.random()-.5)*.14,sy+(Math.random()-.5)*.08,a.c.near*1.0*(this.Hp/this.H>1.6?1.35:1)),power);
    this.live().forEach((m,i)=>{m.wait={t:.07+i*.07,pt:this.point(clamp(sx+[.27,-.27,.36,-.1][i],.06,.94),sy+[.06,.03,-.08,-.16][i],m.c.near)}})}
  screen(v){const p=v.clone().project(this.cam);return[(p.x*.5+.5),(.5-p.y*.5)]}
  update(dt,fx){
    const s=this.cur;if(!s)return;this.t+=dt;s.actor.update(dt,fx);for(const m of this.live()){if(m.wait&&(m.wait.t-=dt)<0){m.angry(null,m.wait.pt,1);m.wait=null}m.update(dt,{...NOFX,voice:fx.voice})}s.grains.update(dt,s.actor.tipWorld());
    for(const m of this.live())this.shade(m);
    const a=s.actor,h=clamp(1-a.pos.y*1.4,.0,1),k=a.c.scale;s.ao.position.x=a.pos.x+.02;s.ao.position.z=a.pos.z+.05;s.ao.scale.set(1.75*k,1,1.15*k);s.ao.material.opacity=.62*h*clamp((1.7-a.pos.z)/.6);
    if(this.shake>0){this.shake=Math.max(0,this.shake-dt*3.2);const q=this.shake*this.shake*this.H*.030;this.view(Math.sin(this.t*71)*q,Math.cos(this.t*83)*q)}else if(this._s){this.view(0,0)}this._s=this.shake>0;
  }
  render(){const s=this.cur;if(!s)return;if(this.dirty){this.dirty=false;const k=[this.W,this.H,this.dpr].join();if(k!==this._k){this._k=k;this.r.setPixelRatio(this.dpr);this.r.setSize(this.W,this.H,false)}}this.r.clear();this.r.render(this.bgS,this.cam);this.r.render(s.S,this.cam)}
  // 重い端末では解像度を自動で下げる
  perf(ms){const f=this.frames;f.push(ms);if(f.length<50)return;f.sort((a,b)=>a-b);const m=f[25];f.length=0;
    if(m>24&&this.dpr>.7){this.dpr=Math.max(.7,this.dpr*.82);this.resize()}else if(m>30&&!this.low){this.low=1;for(const k in this.sets){const q=this.sets[k].sun.shadow;q.mapSize.set(1024,1024);q.map?.dispose();q.map=null}}}
}
