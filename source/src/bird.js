import * as THREE from 'three';
import { Body, surfaceNets, V, clamp, mix, smooth, rng } from './sdf.js';
import { FeatherSet, shareSet, featherAtlas, lin, basisQuat, MAXB } from './feathers.js';
import { loft, tube, footGeo, eyeTexture, bumpNoise, mergeGeo } from './parts.js';

const M4=THREE.Matrix4,V3=THREE.Vector3,Q=THREE.Quaternion;
const _m=new M4(),_q=new Q(),_e=new THREE.Euler();
export const BONES=['body','neck1','neck2','neck3','head','tail','thighR','thighL','tarR','tarL','footR','footL','jaw'];

export class Bird{
  constructor(sp,quality=1,src=null){
    this.sp=sp;this.group=new THREE.Group();this.quality=quality;
    this.body=src?src.body:new Body(sp.prims);
    this.mats={};this.world={};this.bi={};BONES.forEach((b,i)=>{this.mats[b]=new M4();this.world[b]=new M4();this.bi[b]=i});
    const arr=[];for(let i=0;i<MAXB;i++)arr.push(new M4());BONES.forEach((b,i)=>arr[i]=this.mats[b]);
    this.U={uBones:{value:arr},uFluff:{value:0},uHackle:{value:0},uTime:{value:0},uBelly:{value:0},uBellyC:{value:new V3(...sp.belly)},uWind:{value:1},uAtlas:{value:featherAtlas()},uRoot:{value:sp.root??.6},uIrid:{value:sp.irid??0},uSoft:{value:sp.soft??.5},uFlash:{value:new THREE.Color(0,0,0)}};
    this.pose={bx:0,by:0,bz:0,pitch:0,roll:0,yaw:0,neck:0,neckYaw:0,stretch:0,headPitch:0,headYaw:0,headRoll:0,jaw:0,tail:0,tailFan:0,tailYaw:0,wing:0,flap:0,wingDroop:0,fluff:0,hackle:0,belly:0,blink:0,footR:[0,0,0],footL:[0,0,0],legTuck:0};
    if(src){
      const{m,d}=this.skinMat();this.skin=new THREE.Mesh(src.skin.geometry,m);this.skin.customDepthMaterial=d;this.skin.frustumCulled=false;this.skin.castShadow=this.skin.receiveShadow=true;this.group.add(this.skin);
      this.fs=shareSet(src.fs,this.U,{rough:sp.rough});this.group.add(this.fs.mesh);this.shoulder=src.shoulder;
      if(src.ws){this.wingN=src.wingN;this.ws=shareSet(src.ws,this.U,{rough:sp.wingRough??.62},[['pos','iPos'],['quat','iQuat'],['dim','iDim']]);this._w=-1;this.group.add(this.ws.mesh)}
      if(src.ts){this.tailL=src.tailL;this.ts=shareSet(src.ts,this.U,{rough:sp.tail.rough??.5},[['quat','iQuat']]);this._f=null;this.group.add(this.ts.mesh)}
    }else{this.buildSkin();this.buildFeathers();this.buildWings();this.buildTail()}this.buildHead();this.buildLegs();
    this.apply();
  }
  bones(p,sharp=16){const w=this.body.weights(p,sharp),bi=[0,0,0,0],bw=[0,0,0,0];w.forEach(([b,x],i)=>{bi[i]=this.bi[b];bw[i]=x});return{bi,bw}}
  skinMat(){
    const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9});const U=this.U;
    const VH=`attribute vec4 aBone;attribute vec4 aWgt;uniform mat4 uBones[${MAXB}];uniform float uBelly;uniform vec3 uBellyC;
    mat4 skM(){return aWgt.x*uBones[int(aBone.x)]+aWgt.y*uBones[int(aBone.y)]+aWgt.z*uBones[int(aBone.z)]+aWgt.w*uBones[int(aBone.w)];}
    vec3 skP(){vec3 bd=position-uBellyC;float g=exp(-dot(bd*vec3(1.,1.15,1.),bd)*5.);return (skM()*vec4(position+normalize(bd+vec3(0.,-.05,0.))*g*uBelly*.80,1.)).xyz;}\n`;
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VH).replace('#include <beginnormal_vertex>','vec3 objectNormal=mat3(skM())*normal;').replace('#include <begin_vertex>','vec3 transformed=skP();')};
    m.customProgramCacheKey=()=>'skin1';
    const d=new THREE.MeshDepthMaterial();d.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VH).replace('#include <begin_vertex>','vec3 transformed=skP();')};d.customProgramCacheKey=()=>'skinD1';
    return{m,d};
  }
  buildSkin(){
    const sp=this.sp,B=this.body,b=sp.box;
    const{pos,idx}=surfaceNets((x,y,z)=>B.d(x,y,z)+(sp.skinIn??.026),b[0],b[1],sp.step||.05);
    const n=pos.length/3,nor=new Float32Array(n*3),col=new Float32Array(n*3),bi=new Float32Array(n*4),bw=new Float32Array(n*4);
    this.skinPts=[];
    for(let i=0;i<n;i++){
      let p=[pos[i*3],pos[i*3+1],pos[i*3+2]];p=B.project(p,-(sp.skinIn??.026),3);pos.set(p,i*3);const g=B.grad(...p);nor.set(g,i*3);
      const f=sp.feather(p,g,this)||{};const c=(f.skin||f.a||lin('#886655'));const ao=B.ao(p,g);col.set(c.map(q=>q*(f.skin?1:.42)*ao),i*3);
      const w=this.bones(p);bi.set(w.bi,i*4);bw.set(w.bw,i*4);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('aBone',new THREE.BufferAttribute(bi,4));g.setAttribute('aWgt',new THREE.BufferAttribute(bw,4));g.setIndex(new THREE.BufferAttribute(idx,1));
    const{m,d}=this.skinMat();const me=new THREE.Mesh(g,m);me.customDepthMaterial=d;me.frustumCulled=false;me.castShadow=me.receiveShadow=true;this.group.add(me);this.skin=me;this.skinGeo={pos,idx};
  }
  flow(p,n){
    const s=this.sp.spine,sg=this.sp.flowSig||.09;let t=[0,0,0];
    for(let i=0;i<s.length-1;i++)for(let k=0;k<4;k++){const c=V.lerp(s[i],s[i+1],(k+.5)/4),d=V.norm(V.sub(s[i+1],s[i])),q=V.sub(p,c),w=Math.exp(-(V.dot(q,q))/sg);t=V.add(t,V.mul(d,w+1e-9))}
    t=V.norm(t);if(this.sp.flowFix)t=this.sp.flowFix(p,n,t)||t;
    let f=V.sub(t,V.mul(n,V.dot(t,n)));if(V.len(f)<.12)f=V.add(f,V.sub([0,-.3,0],V.mul(n,-.3*n[1])));
    return V.norm(f);
  }
  buildFeathers(){
    const sp=this.sp,B=this.body,R=rng(77),{pos,idx}=this.skinGeo,nt=idx.length/3,cum=new Float32Array(nt);let S=0;
    const P=i=>[pos[i*3],pos[i*3+1],pos[i*3+2]];
    for(let i=0;i<nt;i++){const a=P(idx[i*3]),b=P(idx[i*3+1]),c=P(idx[i*3+2]);S+=V.len(V.cross(V.sub(b,a),V.sub(c,a)))/2;cum[i]=S}
    const cell=.12,grid=new Map(),key=(p)=>((p[0]/cell+50)|0)+((p[1]/cell+50)|0)*128+((p[2]/cell+50)|0)*16384;
    const out=[],q=this.quality,tries=sp.tries||70000;
    for(let i=0;i<tries;i++){
      const u=R()*S;let lo=0,hi=nt-1;while(lo<hi){const m=(lo+hi)>>1;cum[m]<u?lo=m+1:hi=m}
      const a=P(idx[lo*3]),b=P(idx[lo*3+1]),c=P(idx[lo*3+2]);let r1=R(),r2=R();if(r1+r2>1){r1=1-r1;r2=1-r2}
      let p=[0,1,2].map(k=>a[k]+(b[k]-a[k])*r1+(c[k]-a[k])*r2);const n=B.grad(...p);
      const f=sp.feather(p,n,this);if(!f||f.none)continue;
      const r=(f.gap)*(q<1?1.18:1);let bad=false;const gx=(p[0]/cell+50)|0,gy=(p[1]/cell+50)|0,gz=(p[2]/cell+50)|0;
      for(let x=-1;x<2&&!bad;x++)for(let y=-1;y<2&&!bad;y++)for(let z=-1;z<2;z++){const l=grid.get(gx+x+(gy+y)*128+(gz+z)*16384);if(l)for(const o of l)if((o[0]-p[0])**2+(o[1]-p[1])**2+(o[2]-p[2])**2<r*r){bad=true;break}if(bad)break}
      if(bad)continue;const k=key(p);(grid.get(k)||grid.set(k,[]).get(k)).push(p);
      const rnd=R()*.999;let d=f.dir?V.norm(V.sub(f.dir,V.mul(n,V.dot(f.dir,n)))):this.flow(p,n);
      {const e=sp.eye,L=f.L;let hit=false;for(const t of[.45,.75,1]){const q=[p[0]+d[0]*L*t-e.c[0],p[1]+d[1]*L*t-e.c[1],Math.abs(p[2]+d[2]*L*t)-e.c[2]];if(q[0]*q[0]+q[1]*q[1]+q[2]*q[2]<(e.r*1.08)**2)hit=true}if(hit)continue}
      const jit=(R()-.5)*(f.jit??.22),x=V.cross(d,n);d=V.norm(V.add(d,V.mul(x,jit)));
      const LL=f.L*.75,sd=B.d(p[0]+d[0]*LL,p[1]+d[1]*LL,p[2]+d[2]*LL),cv=clamp(sd/LL,-.7,.7);const up=cv<0?-cv*1.15:0;const ao=Math.max(B.ao(p,n),.5)*mix(.72,1,smooth(0,.7,p[1]));const sc=.86+.28*R();
      const tint=1+(R()-.5)*(f.vary??.16);
      out.push({p:V.add(p,V.mul(n,(f.out||0)+.014)),q:basisQuat(d,n),L:f.L*sc,W:f.W*(.9+.2*R())*(q<1?1.15:1),kn:up>0?Math.min(f.kn??.3,.12):(f.kn??f.L*2.1),ks:(f.ks||0)+(R()-.5)*.25,a:f.a.map(c=>c*ao*tint),b:(f.b||f.a).map(c=>c*ao*tint),pat:f.pat||0,cell:f.cell||0,lift:(f.lift??.12)+up+(R()-.5)*(f.lj??.12),rnd,hack:f.hack,cam:f.cam??.22,...this.bones(p)});
    }
    this.nFeather=out.length;
    this.fs=new FeatherSet(2,sp.fseg||4,out,this.U,{rough:sp.rough});this.group.add(this.fs.mesh);
  }
  // ---- つばさ ----
  buildWings(){
    const w=this.sp.wing,B=this.body,R=rng(31),list=[];if(!w)return;
    const ca=Math.cos(w.ang),sa=Math.sin(w.ang); // たたんだ翼の向き（後ろ向き）
    const at=(a,b)=>[w.s[0]-ca*a*w.L-sa*b*w.H, w.s[1]-sa*a*w.L+ca*b*w.H];
    const zc=new Map();
    const zAt=(a,b)=>{const k=Math.round(a*60)+','+Math.round(b*60);if(zc.has(k))return zc.get(k);
      let r=null;for(let q=a;q>-.05&&r===null;q-=.05){const[x,y]=at(q,b);let z=1.4;for(let i=0;i<60;i++){const d=B.d(x,y,z)-(w.off??.03);if(d<.003){r=z-(a-q)*w.L*(w.taper??.3);break}z-=Math.max(d*.8,.004);if(z<0)break}}
      r=Math.max(r??.12,w.zmin??.06);zc.set(k,r);return r};
    const pt=(a,b)=>{const[x,y]=at(a,b);return[x,y,zAt(a,b)]};
    const nrm=(a,b)=>{const e=.06,p=pt(a,b),dx=V.sub(pt(a+e,b),pt(a-e,b)),dy=V.sub(pt(a,b+e),pt(a,b-e));let n=V.norm(V.cross(dx,dy));if(n[2]<0)n=V.mul(n,-1);return V.norm(V.add(n,[0,0,.25]))};
    const sp=w.span,E=[-.10*sp,0,.26*sp],W=[.10*sp,.0,.50*sp],T=[.04*sp,0,.72*sp];
    const add=(o)=>{ // o:{ra,rb,ta,tb,layer, or(open root),od(open dir), L, W, col}
      const r0=pt(o.ra,o.rb),t0=pt(o.ta,o.tb),n=nrm((o.ra+o.ta)/2,(o.rb+o.tb)/2);const lay=o.layer*(w.lay??.012);
      const r=V.add(r0,V.mul(n,lay)),t=V.add(t0,V.mul(n,lay*.6+(w.tipOut??0)));const Y=V.norm(V.sub(t,r)),Lf=V.len(V.sub(t,r));
      const c=o.col;list.push({fold:{p:r,Y,Z:n},open:{p:o.or,Y:V.norm(o.od),Z:o.on||[0,1,0]},Lf,Lo:o.Lo||Lf,W:o.W,Wo:o.Wo||o.W*1.15,a:c.a,b:c.b||c.a,pat:c.pat||0,cell:o.cell??2,kn:o.kn??.12,ks:o.ks??0,hand:o.hand||0,rnd:R()*.999,cam:o.cam??.12,lift:o.lift||0});
    };
    const nP=w.nP||9,nS=w.nS||9;
    for(let i=0;i<nP;i++){const t=i/(nP-1); // 0=いちばん外
      const ang=mix(1.32,.35,Math.pow(t,.85)),L=w.L*mix(.74,.60,t)*(i===0?.95:1);
      add({ra:.26,rb:-.20+.10*t,ta:w.pTip*(1-.045*i*(w.pStep??1)),tb:mix(-.10,.02,t)+(w.tipB||0),layer:-1.2+t*.8,or:V.lerp(T,W,t),od:[-Math.cos(ang),0,Math.sin(ang)],Lo:L,W:w.fw*.9,Wo:w.fw*1.15,col:w.prim(i,t),hand:1-t*.6,ks:.10,kn:.1})}
    for(let i=0;i<nS;i++){const t=i/(nS-1); // 0=外 1=三列風切(背中側)
      const len=w.sLen*(1-.10*Math.abs(t-.35));
      add({ra:.14+.05*Math.sin(t*3),rb:mix(-.36,.34,t),ta:len+.02*t,tb:mix(-.38,.20,t),layer:.4+t*1.5,or:V.lerp(W,V.lerp(E,[0,0,0],.4),t),od:[-1,0,mix(.22,-.08,t)],Lo:w.L*.5,W:w.fw*(1.05+.25*t),Wo:w.fw*1.3,col:w.sec(i,t),kn:.2})}
    let ri=0;const row=(n,ra,ta,b0,b1,L,Wd,lay,col,or0,cell=w.allDown?1:0)=>{if(w.rows){n=w.rows[ri];Wd=w.rw*(1-.08*ri);ri++}for(let i=0;i<n;i++){const t=(i+.5)/n,j=(R()-.5)*.035;
      add({ra:ra+j,rb:mix(b0,b1,t),ta:ta+j,tb:mix(b0-.03,b1-.06,t),layer:lay+t*.5+R()*.2,or:V.add(V.lerp(T,V.lerp(E,[0,0,0],.6),t),[or0,.012*lay,0]),od:[-1,.03,mix(.5,-.05,t)],Lo:L,W:Wd,Wo:Math.max(Wd*1.15,w.fw*(1.05-.07*lay)),col:col(t),cell,kn:.35,cam:.25})}};
    row(w.nG||11,.06,w.gEnd??.40,-.40,.40,w.L*.27,w.fw*1.05,2.6,w.gcov,.01,w.gCell??0);
    row(w.nM||12,-.01,.25,-.42,.42,w.L*.2,w.fw*.95,3.6,w.mcov,.035);
    row(13,-.06,.16,-.42,.42,w.L*.16,w.fw*.8,4.3,w.lcov,.055);
    row(13,-.11,.08,-.40,.42,w.L*.13,w.fw*.7,4.8,w.lcov,.07);
    row(12,-.15,.01,-.34,.42,w.L*.12,w.fw*.62,5.1,w.lcov,.085);
    // 左右ぶん
    const all=[];for(const s of[1,-1])for(const f of list){
      const mir=v=>[v[0],v[1],v[2]*s];
      const o={side:s,f,p:mir(f.fold.p),q:basisQuat(mir(f.fold.Y),mir(f.fold.Z)),L:f.Lf,W:f.W,kn:f.kn,ks:f.ks*s,a:f.a,b:f.b,pat:f.pat,cell:f.cell,lift:f.lift,rnd:f.rnd,surf:0,cam:f.cam,bi:[0,0,0,0],bw:[1,0,0,0]};
      o.fp=new V3(...o.p);o.fq=new Q(...o.q);o.op=new V3(...mir(f.open.p));o.oq=new Q(...basisQuat(mir(f.open.Y),mir(f.open.Z)));all.push(o)}
    if(w.flipV)for(const o of all)o.W=o.W;
    this.wingN=all;this.ws=new FeatherSet(2,6,all,this.U,{rough:this.sp.wingRough??.62,dyn:true});this.group.add(this.ws.mesh);
    this.shoulder=[1,-1].map(s=>new V3(w.sh[0],w.sh[1],w.sh[2]*s));this._w=-1;
  }
  updateWings(){
    const p=this.pose;if(!this.ws)return;const k=p.wing+p.flap*7.13+p.wingDroop*3.3;if(Math.abs(k-this._w)<1e-4)return;this._w=k;
    const s=smooth(0,1,clamp(p.wing)),P=this.ws.pos.array,QA=this.ws.quat.array,D=this.ws.dim.array;const q1=new Q(),q2=new Q(),v=new V3(),ax=new V3(1,0,0),pv=new V3(),qp=new Q().setFromAxisAngle(new V3(0,0,1),p.wingPitch??.85);
    this.wingN.forEach((o,i)=>{
      const sh=this.shoulder[o.side>0?0:1];
      if(s<.001&&!p.wingDroop){v.copy(o.fp);q2.copy(o.fq)}
      else{
        const fl=-(p.flap+o.f.hand*(p.flapTip||0))*o.side;q1.setFromAxisAngle(ax,fl).multiply(qp);
        pv.copy(o.op).applyQuaternion(q1).add(sh);v.copy(o.fp).lerp(pv,s);v.z+=o.side*Math.sin(s*Math.PI)*.08;
        q1.multiply(o.oq);q2.copy(o.fq).slerp(q1,s);
        if(p.wingDroop){q1.setFromAxisAngle(ax,p.wingDroop*.5*o.side*-1*(1-s));v.sub(sh).applyQuaternion(q1).add(sh);q2.premultiply(q1)}
      }
      P[i*3]=v.x;P[i*3+1]=v.y;P[i*3+2]=v.z;QA[i*4]=q2.x;QA[i*4+1]=q2.y;QA[i*4+2]=q2.z;QA[i*4+3]=q2.w;D[i*4]=mix(o.L,o.f.Lo,s);D[i*4+1]=mix(o.W,o.f.Wo,s);
    });
    this.ws.pos.needsUpdate=this.ws.quat.needsUpdate=this.ws.dim.needsUpdate=true;
  }
  // ---- 尾 ----
  buildTail(){
    const t=this.sp.tail;if(!t)return;const l=t.make(rng(8),this).map(f=>({rnd:Math.random()*.999,surf:0,cam:.1,kn:0,ks:0,cell:2,bi:[this.bi.tail,0,0,0],bw:[1,0,0,0],...f}));
    for(const f of l){f.Y=V.norm(f.Y);f.Z=V.norm(f.Z);f.q=basisQuat(f.Y,f.Z);f.fan=f.fan||0;f.bq=new Q(...f.q)}
    this.tailL=l;this.ts=new FeatherSet(2,t.seg||8,l,this.U,{rough:t.rough??.5,dyn:true});this.group.add(this.ts.mesh);this._f=null;
  }
  updateTail(){
    if(!this.ts||this._f===this.pose.tailFan)return;this._f=this.pose.tailFan;const QA=this.ts.quat.array,ax=new V3(...V.norm(this.sp.tail.fanAxis)),q=new Q();
    this.tailL.forEach((f,i)=>{q.setFromAxisAngle(ax,f.fan*this.pose.tailFan).multiply(f.bq);QA[i*4]=q.x;QA[i*4+1]=q.y;QA[i*4+2]=q.z;QA[i*4+3]=q.w});this.ts.quat.needsUpdate=true;
  }
  rigid(geo,bone,mat){const m=new THREE.Mesh(geo,mat);m.matrixAutoUpdate=false;m.matrix=this.mats[bone];m.castShadow=m.receiveShadow=true;m.frustumCulled=false;this.group.add(m);return m}
  buildHead(){
    const sp=this.sp,b=sp.beak;
    const bm=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:b.rough??.38,clearcoat:.35,clearcoatRoughness:.35,bumpMap:null});
    this.rigid(loft(b.upper,b.colU,26,7),'head',bm);this.rigid(loft(b.lower,b.colL,22,7),'jaw',bm);
    if(b.extra)for(const g of b.extra())this.rigid(g,'head',bm);
    this.beakMat=bm;
    // 目
    const e=sp.eye,tex=eyeTexture(e);this.lids=[];this.eyeGroups=[];
    for(const s of[1,-1]){
      const dir=V.norm([e.dir[0],e.dir[1],e.dir[2]*s]);const g=new THREE.Group();g.matrixAutoUpdate=false;g.matrix=this.mats.head;
      const h=new THREE.Group();h.position.set(e.c[0],e.c[1],e.c[2]*s);h.quaternion.setFromUnitVectors(new V3(0,0,1),new V3(...dir));
      const sg=new THREE.SphereGeometry(e.r,36,26);const p=sg.attributes.position,uv=sg.attributes.uv;for(let i=0;i<p.count;i++){const z=p.getZ(i)/e.r;uv.setXY(i,z>0?p.getX(i)/e.r*.5+.5:.02,z>0?p.getY(i)/e.r*.5+.5:.02)}
      const em=new THREE.MeshPhysicalMaterial({map:tex,roughness:.12,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:1.6,specularIntensity:1});
      const ball=new THREE.Mesh(sg,em);ball.castShadow=false;h.add(ball);
      const rm=new THREE.MeshStandardMaterial({color:new THREE.Color(e.ring),roughness:.7});
      const tor=new THREE.Mesh(new THREE.TorusGeometry(e.r*e.ringR,e.r*e.ringT,10,40),rm);tor.position.z=e.r*(e.ringZ??.28);tor.scale.set(1.04,.98,1);tor.castShadow=true;tor.receiveShadow=true;h.add(tor);
      // キャッチライト
      const hl=new THREE.Mesh(new THREE.CircleGeometry(e.r*.15,16),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.92,toneMapped:false}));hl.position.set(-s*e.r*.0+e.r*.26,e.r*.40,e.r*.93);hl.lookAt(h.localToWorld(new V3()).add(new V3()));hl.quaternion.setFromUnitVectors(new V3(0,0,1),new V3(.26,.40,.93).normalize());h.add(hl);this.hl=hl;
      const lid=(up)=>{const lg=new THREE.SphereGeometry(e.r*1.05,28,14,0,Math.PI*2,0,Math.PI/2);const m=new THREE.Mesh(lg,new THREE.MeshStandardMaterial({color:new THREE.Color(e.lid||e.ring).multiplyScalar(.8),roughness:.8,side:THREE.DoubleSide}));m.rotation.x=up?-1.5:Math.PI+1.4;h.add(m);return m};
      this.lids.push([lid(true),lid(false),hl]);g.add(h);this.group.add(g);
    }
    if(sp.extras)sp.extras(this);
  }
  buildLegs(){
    const l=this.sp.leg,lm=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.55,clearcoat:.25,clearcoatRoughness:.5});
    for(const s of['R','L']){const z=s==='R'?1:-1,H=l.heel,F=l.foot,c=lin(l.col);
      const g=[tube([[H[0]+.02,H[1]+.05,H[2]*z],[H[0],H[1],H[2]*z],V.lerp([H[0]-.01,H[1],H[2]*z],[F[0],F[1]+l.r,F[2]*z],.5),[F[0],F[1]+l.r*1.2,F[2]*z]],[l.rt*1.5,l.rt*1.25,l.rt,l.rt*1.15],(t,a)=>c.map(q=>q*(.9+.1*Math.sin(a*3))),14,9,l.rings??16)];
      if(l.spur)g.push(tube([[mix(H[0],F[0],.72)-.03,mix(H[1],F[1],.72),F[2]*z*.93],[mix(H[0],F[0],.72)-.12,mix(H[1],F[1],.72)-.0,F[2]*z*.86],[mix(H[0],F[0],.72)-.2,mix(H[1],F[1],.72)+.07,F[2]*z*.82]],[.03,.022,.002],()=>lin('#b9a88a'),8,5));
      this.rigid(mergeGeo(g),'tar'+s,lm);
      const fg=footGeo({col:l.col,claw:l.claw,toe:l.toe,r:l.r,type:l.type});fg.rotateY(-.18*z);fg.translate(F[0],F[1],F[2]*z);this.rigid(fg,'foot'+s,lm);
    }
  }
  // ---- 骨の計算 ----
  fk(p,only){
    const sp=this.sp,pv=sp.pivots,W=this.world,M=this.mats;
    const set=(b,par,rz,ry=0,rx=0,off)=>{const a=pv[b],q=par?pv[par]:[0,0,0];_q.setFromEuler(_e.set(rx,ry,rz,'YZX'));const w=W[b];w.makeRotationFromQuaternion(_q);w.setPosition(a[0]-q[0]+(off?off[0]:0),a[1]-q[1]+(off?off[1]:0),a[2]-q[2]+(off?off[2]:0));if(par)w.premultiply(W[par]);M[b].copy(w).multiply(_m.makeTranslation(-a[0],-a[1],-a[2]))};
    const rs=sp.rest||{};const k=1-clamp(Math.max(-p.pitch,0)*2.2);set('body',null,p.pitch+(rs.pitch||0)*k,p.yaw,p.roll,[p.bx,p.by,p.bz]);const nk=p.neck+(rs.neck||0)*k,hp=p.headPitch+(rs.headPitch||0)*k;
    const n=sp.neckW,st=p.stretch;
    set('neck1','body',nk*n[0],p.neckYaw*.33,0,[st*.3,st*.5,0]);set('neck2','neck1',nk*n[1],p.neckYaw*.33,0,[st*.1,st*.6,0]);set('neck3','neck2',nk*n[2],p.neckYaw*.34,0,[st*.0,st*.5,0]);
    set('head','neck3',hp,p.headYaw,p.headRoll);set('jaw','head',-p.jaw*.0);
    if(only)return;
    set('jaw','head',-p.jaw);set('tail','body',p.tail+(rs.tail||0)*(1+Math.max(-p.pitch,0)*.8),p.tailYaw);
    for(const s of['R','L'])this.leg(s,p);
  }
  leg(s,p){
    const l=this.sp.leg,z=s==='R'?1:-1,H0=[l.hip[0],l.hip[1],l.hip[2]*z],K0=[l.heel[0],l.heel[1],l.heel[2]*z],F0=[l.foot[0],l.foot[1],l.foot[2]*z],o=p['foot'+s];
    const H=new V3(...H0).applyMatrix4(this.mats.body),F=new V3(F0[0]+o[0],F0[1]+o[1],F0[2]+o[2]);
    if(p.legTuck){const G=new V3(F0[0],F0[1]+.12,F0[2]).applyMatrix4(this.mats.body);F.lerp(G,p.legTuck)}
    const L1=V.len(V.sub(H0,K0)),L2=V.len(V.sub(K0,F0));let d=F.clone().sub(H),D=clamp(d.length(),Math.abs(L1-L2)+.01,(L1+L2)*.999);const u=d.normalize();
    const a=(L1*L1-L2*L2+D*D)/(2*D),h=Math.sqrt(Math.max(0,L1*L1-a*a));const back=new V3(-1,0,0).applyQuaternion(_q.setFromRotationMatrix(this.mats.body));back.addScaledVector(u,-back.dot(u)).normalize();
    const K=H.clone().addScaledVector(u,a).addScaledVector(back,h);const F2=H.clone().addScaledVector(u,D);
    const bone=(b,A0,B0,A,B)=>{const f=new V3(...V.sub(B0,A0)).normalize(),t=B.clone().sub(A).normalize();_q.setFromUnitVectors(f,t);this.mats[b].makeRotationFromQuaternion(_q).setPosition(A).multiply(_m.makeTranslation(-A0[0],-A0[1],-A0[2]))};
    bone('thigh'+s,H0,K0,H,K);bone('tar'+s,K0,F0,K,F2);
    const lift=clamp(o[1]*3+p.legTuck,0,1);_q.setFromEuler(_e.set(0,0,-lift*.9));this.mats['foot'+s].makeRotationFromQuaternion(_q).setPosition(F2).multiply(_m.makeTranslation(-F0[0],-F0[1],-F0[2]));
  }
  tip(){return new V3(...this.sp.beak.tip).applyMatrix4(this.mats.head)}
  // くちばしの先を target（足もと座標）に届かせる姿勢を探す
  solvePeck(t){
    const p={...this.pose,pitch:0,neck:0,headPitch:0,neckYaw:0,headYaw:0,headRoll:0,yaw:0,roll:0,bx:0,by:0,bz:0,stretch:0,jaw:0};
    const yaw=-Math.atan2(t.z,t.x);const lim=this.sp.peckLim;const cost=()=>{this.fk(p,true);const q=this.tip();const dx=Math.hypot(t.x,t.z);return (q.x*Math.cos(0)-dx)**2*1+(q.y-t.y)**2*2.2+.012*(p.pitch/lim[0])**2+.012*(p.neck/lim[1])**2+.02*p.headPitch**2};
    let st=[.3,.3,.3,.06];const ks=['pitch','neck','headPitch','bx'];p.pitch=lim[0]*.7;p.neck=lim[1]*.6;let c=cost();
    for(let it=0;it<34;it++){let imp=false;ks.forEach((k,i)=>{for(const s of[-1,1]){const o=p[k];p[k]=o+s*st[i];if((k==='pitch'&&(p[k]>0||p[k]<lim[0]))||(k==='neck'&&(p[k]>.2||p[k]<lim[1]))||(k==='bx'&&Math.abs(p[k])>.25)||(k==='headPitch'&&Math.abs(p[k])>.7)){p[k]=o;continue}const n=cost();if(n<c-1e-7){c=n;imp=true;break}p[k]=o}});if(!imp)st=st.map(x=>x*.6)}
    return{pitch:p.pitch,neck:p.neck,headPitch:p.headPitch,bx:p.bx,yaw,err:Math.sqrt(c)};
  }
  apply(){
    const p=this.pose,U=this.U;this.fk(p);U.uFluff.value=p.fluff;U.uHackle.value=p.hackle;U.uBelly.value=p.belly;
    this.updateWings();this.updateTail();
    for(const[a,b,h]of this.lids){const k=clamp(p.blink);a.visible=b.visible=k>.03;a.rotation.x=mix(-1.45,.25,k);b.rotation.x=Math.PI+mix(1.35,.25,k);h.visible=k<.4}
    if(this.onApply)this.onApply(p);
  }
}
