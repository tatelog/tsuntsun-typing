import * as THREE from 'three';
import { rng, clamp, mix, smooth } from './sdf.js';

// ---- 羽の絵（4種：体の羽 / うぶ毛 / 風切羽 / 長い首羽）をその場で描く ----
let atlasTex=null;
export function featherAtlas(){
  if(atlasTex)return atlasTex;
  const CW=256,CH=512,W=CW*4,H=CH;
  const mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#000';x.fillRect(0,0,W,H);x.lineCap='round';return[c,x]};
  const[,A]=mk();const[,T]=mk();T.fillStyle='#808080';T.fillRect(0,0,W,H);
  const R=rng(11);
  const line=(pts,w,al,tone)=>{for(const[x,st]of[[A,`rgba(255,255,255,${al})`],[T,`rgb(${tone},${tone},${tone})`]]){x.strokeStyle=st;x.lineWidth=w;x.beginPath();x.moveTo(pts[0][0],pts[0][1]);x.quadraticCurveTo(pts[1][0],pts[1][1],pts[2][0],pts[2][1]);x.stroke()}};
  // y: 0=根元(下) 1=先(上)
  const feather=(cell,outline,ang,opt)=>{
    const ox=cell*CW+CW/2,Y=v=>CH-4-v*(CH-10);
    A.save();A.beginPath();A.rect(cell*CW,0,CW,CH);A.clip();T.save();T.beginPath();T.rect(cell*CW,0,CW,CH);T.clip();
    for(const s of[-1,1]){
      let clump=0,ctone=0;
      for(let v=.0;v<.985;v+=opt.step){
        if(R()<opt.clump){clump=(R()-.5)*opt.split;ctone=(R()-.5)*26}
        const down=1-smooth(opt.down*.6,opt.down,v);
        const v2=Math.min(v+ang*(.5+.5*v)+clump*.4,1.02);
        let w=outline(Math.min(v2,1),s)*(CW/2-6)*(1-R()*opt.fray-Math.abs(clump)*.5);
        if(w<1.5)w=1.5;
        const jy=down*(R()-.5)*50,jx=down*(R()-.3)*18;
        const tone=clamp(128+ctone+(R()-.5)*opt.noise+(s>0?6:-6),20,240)|0;
        line([[ox,Y(v)],[ox+s*w*.45,Y(v+(v2-v)*.3)],[ox+s*(w+jx),Y(v2)+jy]],mix(opt.lw,1.1,down),mix(.95,.55,down),tone);
      }
    }
    // 羽軸
    for(let i=0;i<60;i++){const v=i/60*opt.shaft;T.strokeStyle=`rgba(${opt.shaftTone},${opt.shaftTone},${opt.shaftTone},.8)`;T.lineWidth=mix(opt.shaftW,1,v);T.beginPath();T.moveTo(ox,Y(v));T.lineTo(ox,Y(v+.02));T.stroke();A.strokeStyle='#fff';A.lineWidth=mix(opt.shaftW,1,v);A.beginPath();A.moveTo(ox,Y(v));A.lineTo(ox,Y(v+.02));A.stroke()}
    A.restore();T.restore();
  };
  feather(0,v=>Math.pow(Math.sin(Math.PI*clamp(.13+v*.87)),.62)*smooth(-.05,.22,v),.2,{step:.0042,lw:2.6,fray:.12,clump:.035,split:.12,down:.34,noise:34,shaft:.86,shaftTone:112,shaftW:3});
  // うぶ毛（先細りの毛の束）
  {const ox=CW*1.5,Y=v=>CH-4-v*(CH-10);A.save();A.beginPath();A.rect(CW,0,CW,CH);A.clip();
   const hair=(x0,y0,x1,y1,x2,y2,w,tone)=>{for(let k=0;k<22;k++){const t=k/22,u=t+1/21,f=q=>[(1-q)*(1-q)*x0+2*(1-q)*q*x1+q*q*x2,(1-q)*(1-q)*y0+2*(1-q)*q*y1+q*q*y2],a=f(t),b=f(Math.min(u,1)),W=w*(1-t*.86),tn=clamp(tone+(t-.5)*50,10,250)|0;
     A.strokeStyle='#fff';A.lineWidth=W;A.beginPath();A.moveTo(...a);A.lineTo(...b);A.stroke();T.strokeStyle=`rgb(${tn},${tn},${tn})`;T.lineWidth=W+1;T.beginPath();T.moveTo(...a);T.lineTo(...b);T.stroke()}};
   for(let i=0;i<46;i++){const s=(R()*2-1),a=s*.9,l=.5+R()*.48*(1-.25*Math.abs(s)),bx=s*20,cl=(R()-.5)*60;hair(ox+bx,Y(-.02),ox+bx+a*30+(R()-.5)*50,Y(l*.55),ox+clamp(bx+a*CW*.42+cl*.6,-CW*.47,CW*.47),Y(l),8+R()*6,128+(R()-.5)*110)}
   A.restore()}
  // 風切羽（外弁が細い）
  feather(2,(v,s)=>{const e=v<.9?1:Math.sqrt(Math.max(0,1-Math.pow((v-.9)/.1,2)));return(s>0?.94:.42)*e*smooth(-.02,.1,v)},.1,{step:.0036,lw:3,fray:.03,clump:.012,split:.1,down:.08,noise:26,shaft:.97,shaftTone:86,shaftW:7});
  // 首羽（先がとがる）
  feather(3,v=>Math.pow(clamp(1-v),.55)*.78*smooth(-.04,.16,v)+.02,.16,{step:.0042,lw:2.4,fray:.16,clump:.04,split:.12,down:.3,noise:44,shaft:.95,shaftTone:104,shaftW:3});
  const a=A.getImageData(0,0,W,H).data,t=T.getImageData(0,0,W,H).data,o=new Uint8Array(W*H*4);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const s=(y*W+x)*4,d=((H-1-y)*W+x)*4;o[d]=a[s];o[d+1]=t[s];o[d+2]=0;o[d+3]=255}
  const tx=new THREE.DataTexture(o,W,H,THREE.RGBAFormat);tx.generateMipmaps=true;tx.minFilter=THREE.LinearMipmapLinearFilter;tx.magFilter=THREE.LinearFilter;tx.anisotropy=8;tx.needsUpdate=true;
  return atlasTex=tx;
}

// ---- 羽1枚の板。x:-1..1, y:0..1 ----
export function cardGeometry(nx,ny){
  const g=new THREE.InstancedBufferGeometry(),p=[],id=[];
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)p.push(i/nx*2-1,j/ny,0);
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;id.push(a,b,d,a,d,c)}
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(p.map((_,i)=>i%3===2?1:0),3));
  g.setIndex(id);return g;
}

export const MAXB=16;
const VERT_HEAD=`
attribute vec3 iPos; attribute vec4 iQuat; attribute vec4 iDim; attribute vec4 iColA; attribute vec4 iColB;
attribute vec4 iBone; attribute vec4 iWgt; attribute vec4 iMisc;
uniform mat4 uBones[${MAXB}]; uniform float uFluff,uTime,uBelly,uHackle,uWind; uniform vec3 uBellyC;
varying vec2 vF; varying vec4 vA; varying vec4 vB; varying float vRnd; varying float vFlip;
vec3 qrot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec3 fPos,fNor;
void featherXf(){
  float v=position.y,x=position.x,L=iDim.x,W=iDim.y,kn=iDim.z,ks=iDim.w,cam=iMisc.w;
  float yy=abs(kn)<.01?v:sin(kn*v)/kn, zz=abs(kn)<.01?0.:-(1.-cos(kn*v))/kn;
  float ys=abs(ks)<.01?1.:sin(ks*v)/(ks*max(v,1e-4)), xs=abs(ks)<.01?0.:(1.-cos(ks*v))/ks;
  float a=kn*v,b=ks*v;
  vec3 p=vec3(x*W*cos(b)+xs*L, yy*ys*L-x*W*sin(b), zz*L-cam*x*x*W);
  vec3 n=normalize(vec3(2.*cam*x,sin(a),cos(a)));
  float isH=step(.5,fract(iMisc.y)*0.+step(1.,iMisc.y));
  float rnd=fract(iMisc.y);
  float th=iMisc.x+uFluff*(.25+.55*rnd)+uHackle*isH*(.5+.5*rnd)+uWind*sin(uTime*2.3+iPos.x*5.+rnd*4.)*.03;
  float c=cos(th),s=sin(th);
  p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c); n=vec3(n.x,n.y*c-n.z*s,n.y*s+n.z*c);
  vec3 sn=qrot(iQuat,vec3(0.,0.,1.));
  p=qrot(iQuat,p)+iPos; n=qrot(iQuat,n);
  vec3 bd=(iPos-uBellyC); float g=exp(-dot(bd*vec3(1.,1.15,1.),bd)*5.);
  p+=normalize(bd+vec3(0.,-.05,0.))*g*uBelly*iMisc.z;
  n=normalize(mix(n,sn,abs(iMisc.z)<.001?.25:.62));
  mat4 B=iWgt.x*uBones[int(iBone.x)]+iWgt.y*uBones[int(iBone.y)]+iWgt.z*uBones[int(iBone.z)]+iWgt.w*uBones[int(iBone.w)];
  fPos=(B*vec4(p,1.)).xyz; fNor=mat3(B)*n;
  vFlip=abs(iMisc.z)<.001?1.:0.;vF=vec2(x,v);vA=iColA;vB=iColB;vRnd=rnd;
}
`;
const FRAG_HEAD=`
uniform sampler2D uAtlas; uniform float uRoot,uIrid,uSoft; uniform vec3 uFlash;
varying vec2 vF; varying vec4 vA; varying vec4 vB; varying float vRnd; varying float vFlip;
float patMask(float pid,vec2 f,float r){
  float x=f.x,v=f.y,ax=abs(x);
  if(pid<.5)return 0.;
  if(pid<1.5){float b=v*3.1+ax*.22+r*.12;return smoothstep(.38,.5,fract(b))-smoothstep(.9,1.,fract(b));}
  if(pid<2.5)return smoothstep(.5,.72,max(ax*.95,(v-.42)*1.75));
  if(pid<3.5)return smoothstep(.52,.72,v+ax*.12);
  if(pid<4.5)return 1.-smoothstep(.12,.4,ax);
  if(pid<5.5){vec2 q=vec2((ax-.42)*.62,v-.74);return 1.-smoothstep(.13,.19,length(q));}
  if(pid<6.5)return 1.-smoothstep(.50,.64,length(vec2(ax*.92,(v-.36)*1.25)));
  if(pid<7.5)return smoothstep(.15,.9,v);
  if(pid<8.5){float b=v*6.+ax*.3;return smoothstep(.4,.5,fract(b))-smoothstep(.92,1.,fract(b));}
  return 0.;
}
`;
const FRAG_COL=`
  vec4 fx=texture2D(uAtlas,vec2((floor(vB.w+.5)+clamp(vF.x*.5+.5,.012,.988))*.25,clamp(vF.y,.01,.99)));
  float tone=fx.g; float pm=patMask(vA.w,vF,vRnd);
  // 1画素に羽の大部分が入るほど小さく映る時は、模様をならして ちらつきを防ぐ
  float fd=0.;
#ifndef DEPTH_PACKING
  vec2 gx=dFdx(vF),gy=dFdy(vF);fd=smoothstep(.07,.34,sqrt(max(dot(gx,gx),dot(gy,gy))));
  float pa=vA.w<.5?0.:vA.w<1.5?.46:vA.w<2.5?.55:vA.w<3.5?.38:vA.w<4.5?.5:vA.w<5.5?.15:vA.w<6.5?.45:vA.w<7.5?.45:.5;
  pm=mix(pm,pa,fd*.8);tone=mix(tone,.5,fd*.8);
#endif
  vec3 fc=mix(vA.rgb,vB.rgb,pm);
  fc*=(.62+.76*tone)*mix(mix(uRoot,1.,smoothstep(.05,.75,vF.y)),mix(uRoot,1.,.5),fd*.8)*(.93+.14*vRnd);
  diffuseColor=vec4(fc,fx.r*1.25);
`;
export function featherMaterial(uniforms,o={}){
  const m=new THREE.MeshStandardMaterial({roughness:o.rough??.78,metalness:0,side:THREE.DoubleSide,alphaTest:.42});
  m.alphaToCoverage=true;
  const U=uniforms;
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,U);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VERT_HEAD)
      .replace('#include <beginnormal_vertex>','featherXf(); vec3 objectNormal=fNor;')
      .replace('#include <begin_vertex>','vec3 transformed=fPos;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+FRAG_HEAD)
      .replace('#include <map_fragment>',FRAG_COL)
      .replace('#include <normal_fragment_begin>',THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0').replace(/vec3 nonPerturbedNormal/,'if(vFlip>.5&&dot(normal,normalize(vViewPosition))<0.)normal=-normal;\nvec3 nonPerturbedNormal'))
      .replace('#include <opaque_fragment>',`
        float nv=clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.);
        float rim=pow(1.-nv,2.6);
        outgoingLight+=diffuseColor.rgb*rim*uSoft*(.35+.65*smoothstep(-.2,.9,normal.y))*vec3(1.,.97,.9);
        if(vA.w>8.5){ // 金属光沢（オンドリの尾）
          vec3 h=mix(vec3(.05,.09,.24),vec3(.01,.20,.10),smoothstep(.25,.85,nv+.22*vF.x));
          float gl=pow(clamp(1.-abs(nv-.62-.3*vF.x*.4)*1.9,0.,1.),2.);outgoingLight+=h*uIrid*(.10+1.35*gl*smoothstep(.0,1.,reflectedLight.directDiffuse.g*7.))*(.4+1.1*tone)*(1.-.45*smoothstep(.55,1.,abs(vF.x)));
        }
        outgoingLight+=uFlash;
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>'feather2';
  const d=new THREE.MeshDepthMaterial({side:THREE.DoubleSide,alphaTest:.42});
  d.onBeforeCompile=s=>{
    Object.assign(s.uniforms,U);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VERT_HEAD).replace('#include <begin_vertex>','featherXf(); vec3 transformed=fPos;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+FRAG_HEAD).replace('#include <map_fragment>',FRAG_COL);
  };
  d.customProgramCacheKey=()=>'featherD1';
  return{m,d};
}

export class FeatherSet{
  constructor(nx,ny,list,uniforms,opt={}){
    const n=list.length,g=cardGeometry(nx,ny);this.n=n;this.list=list;
    const A=(name,k,f,dyn)=>{const a=new Float32Array(n*k);for(let i=0;i<n;i++){const v=f(list[i]);for(let j=0;j<k;j++)a[i*k+j]=v[j]??0}
      const at=new THREE.InstancedBufferAttribute(a,k);if(dyn)at.setUsage(THREE.DynamicDrawUsage);g.setAttribute(name,at);return at};
    this.pos=A('iPos',3,f=>f.p,opt.dyn);this.quat=A('iQuat',4,f=>f.q,opt.dyn);this.dim=A('iDim',4,f=>[f.L,f.W,f.kn||0,f.ks||0],opt.dyn);
    A('iColA',4,f=>[...f.a,f.pat||0]);A('iColB',4,f=>[...f.b,f.cell||0]);
    A('iBone',4,f=>f.bi);A('iWgt',4,f=>f.bw);A('iMisc',4,f=>[f.lift||0,f.rnd+(f.hack?1:0),f.surf??1,f.cam??.25]);
    g.instanceCount=n;
    const{m,d}=featherMaterial(uniforms,opt);
    this.mesh=new THREE.Mesh(g,m);this.mesh.customDepthMaterial=d;this.mesh.frustumCulled=false;this.mesh.castShadow=this.mesh.receiveShadow=true;
  }
}
// 形はそのまま共有し、骨だけ別にした複製（仲間の鳥用）
export function shareSet(src,uniforms,opt,own=[]){
  const f=Object.create(FeatherSet.prototype);f.n=src.n;f.list=src.list;const g0=src.mesh.geometry;let g=g0;
  if(own.length){g=new THREE.InstancedBufferGeometry();g.setIndex(g0.index);for(const k in g0.attributes)g.setAttribute(k,g0.attributes[k]);g.instanceCount=src.n;
    for(const[n,k]of own){const a=new THREE.InstancedBufferAttribute(g0.attributes[k].array.slice(),g0.attributes[k].itemSize);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);f[n]=a}}
  const{m,d}=featherMaterial(uniforms,opt);f.mesh=new THREE.Mesh(g,m);f.mesh.customDepthMaterial=d;f.mesh.frustumCulled=false;f.mesh.castShadow=false;f.mesh.receiveShadow=true;return f}
export const lin=(hex)=>{const c=new THREE.Color(hex);return[c.r,c.g,c.b]};
export function basisQuat(Y,Z){ // Y=羽の向き Z=外向き
  const X=[Y[1]*Z[2]-Y[2]*Z[1],Y[2]*Z[0]-Y[0]*Z[2],Y[0]*Z[1]-Y[1]*Z[0]];const l=Math.hypot(...X)||1;X[0]/=l;X[1]/=l;X[2]/=l;
  const Z2=[X[1]*Y[2]-X[2]*Y[1],X[2]*Y[0]-X[0]*Y[2],X[0]*Y[1]-X[1]*Y[0]];
  const m=new THREE.Matrix4().makeBasis(new THREE.Vector3(...X),new THREE.Vector3(...Y),new THREE.Vector3(...Z2));
  const q=new THREE.Quaternion().setFromRotationMatrix(m);return[q.x,q.y,q.z,q.w];
}
