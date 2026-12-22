import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, mix, clamp, smooth, rng } from './sdf.js';
import { lin } from './feathers.js';

function geo(pos,col,idx){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();return g}

// 断面をつないだ立体（くちばし用）。sec:{x,y,w,u,d,a} col(t,th)
export function loft(secs,col,seg=24,sub=6){
  const S=[];const cr=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
  for(let i=0;i<secs.length-1;i++)for(let k=0;k<sub;k++){const t=k/sub,g=j=>secs[clamp(j,0,secs.length-1)],o={};for(const q of['x','y','w','u','d','a'])o[q]=cr(g(i-1)[q],g(i)[q],g(i+1)[q],g(i+2)[q],t);for(const q of['w','u','d'])o[q]=Math.max(o[q],.0005);S.push(o)}
  S.push(secs[secs.length-1]);
  const pos=[],c=[],idx=[],n=S.length;
  S.forEach((s,i)=>{for(let j=0;j<seg;j++){const th=j/seg*Math.PI*2,z=Math.cos(th)*s.w,q=Math.sin(th),h=q>0?q*s.u:q*s.d;pos.push(s.x-Math.sin(s.a)*h,s.y+Math.cos(s.a)*h,z);c.push(...col(i/(n-1),th))}});
  for(let i=0;i<n-1;i++)for(let j=0;j<seg;j++){const a=i*seg+j,b=i*seg+(j+1)%seg,d=a+seg,e=b+seg;idx.push(a,d,b,b,d,e)}
  const e=S[n-1],k=pos.length/3;pos.push(e.x+Math.cos(e.a)*.004,e.y+Math.sin(e.a)*.004,0);c.push(...col(1,0));for(let j=0;j<seg;j++)idx.push((n-1)*seg+j,k,(n-1)*seg+(j+1)%seg);
  return geo(pos,c,idx);
}
// 管（足・指）
export function tube(pts,rad,col,seg=12,sub=8,ring=0){
  const cv=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)),false,'centripetal');
  const N=(pts.length-1)*sub,fr=cv.computeFrenetFrames(N,false),pos=[],c=[],idx=[];
  for(let i=0;i<=N;i++){const t=i/N,p=cv.getPoint(t),f=t*(rad.length-1),k=Math.min(Math.floor(f),rad.length-2);let r=mix(rad[k],rad[k+1],f-k);
    const rr=ring?1+.028*Math.sin(t*ring*Math.PI*2):1;
    for(let j=0;j<seg;j++){const a=j/seg*Math.PI*2,A=Math.cos(a)*r*rr,B=Math.sin(a)*r*rr,n=fr.normals[i],b=fr.binormals[i];pos.push(p.x+n.x*A+b.x*B,p.y+n.y*A+b.y*B,p.z+n.z*A+b.z*B);const q=col(t,a);const s=ring?(.90+.10*Math.sin(t*ring*Math.PI*2)):1;c.push(q[0]*s,q[1]*s,q[2]*s)}}
  for(let i=0;i<N;i++)for(let j=0;j<seg;j++){const a=i*seg+j,b=i*seg+(j+1)%seg,d=a+seg,e=b+seg;idx.push(a,b,d,b,e,d)}
  for(const[i,fl]of[[0,1],[N,0]]){const p=cv.getPoint(i/N),k=pos.length/3;pos.push(p.x,p.y,p.z);c.push(...col(i/N,0));for(let j=0;j<seg;j++){const a=i*seg+j,b=i*seg+(j+1)%seg;fl?idx.push(k,b,a):idx.push(k,a,b)}}
  return geo(pos,c,idx);
}
export function mergeGeo(list){
  const pos=[],nor=[],col=[],idx=[];let o=0;
  for(const g of list){pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);col.push(...g.attributes.color.array);for(const i of g.index.array)idx.push(i+o);o+=g.attributes.position.count}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);return g;
}
// うろこ模様の凹凸
let scaleTex;
export function bumpNoise(){
  if(scaleTex)return scaleTex;const n=128,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),R=rng(5);x.fillStyle='#777';x.fillRect(0,0,n,n);
  for(let i=0;i<900;i++){const a=R()*n,b=R()*n,r=1.5+R()*3.5,g=x.createRadialGradient(a,b,0,a,b,r);const l=R()>.5?230:30;g.addColorStop(0,`rgba(${l},${l},${l},.5)`);g.addColorStop(1,`rgba(${l},${l},${l},0)`);x.fillStyle=g;for(const dx of[-n,0,n])for(const dy of[-n,0,n]){x.setTransform(1,0,0,1,dx,dy);x.fillRect(a-r,b-r,r*2,r*2)}x.setTransform(1,0,0,1,0,0)}
  scaleTex=new THREE.CanvasTexture(c);scaleTex.wrapS=scaleTex.wrapT=THREE.RepeatWrapping;return scaleTex}

// 足先。type:'aniso'前3後1 / 'zygo'前2後2
export function footGeo(o){
  const g=[],leg=lin(o.col),claw=lin(o.claw),L=o.toe,r=o.r;
  const toe=(ang,len,r0,back)=>{
    const d=[Math.cos(ang),0,Math.sin(ang)],P=(t,y)=>[d[0]*len*t,y,d[2]*len*t];
    g.push(tube([P(0,r*1.25),P(.28,r*1.4),P(.55,r*1.0),P(.8,r*1.08),P(1,r*.8)],[r*1.12,r*.98,r*.98,r*.84,r*.74],t=>leg,10,6,o.ring??7));
    g.push(tube([P(.94,r*.95),P(1.12,r*1.15),P(1.3,r*.25)],[r*.62,r*.45,r*.05],t=>claw,8,5));
    for(const t of[.3,.6,.88]){const s=new THREE.SphereGeometry(r*.8,8,6);s.scale(1.5,.55,1.05);s.translate(...P(t,r*.42));const n=s.attributes.position.count,c=[];for(let i=0;i<n;i++)c.push(...leg.map(q=>q*.9));s.setAttribute('color',new THREE.Float32BufferAttribute(c,3));s.deleteAttribute('uv');g.push(s)}
  };
  if(o.type==='zygo'){toe(.28,L,r);toe(-.28,L*.92,r);toe(Math.PI-.42,L*.72,r);toe(Math.PI+.42,L*.78,r)}
  else{toe(0,L,r*1.02);toe(.52,L*.8,r);toe(-.52,L*.82,r);toe(Math.PI,L*.55,r)}
  return mergeGeo(g);
}
export function eyeTexture(o){
  const n=256,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),m=n/2;x.fillStyle=o.dark||'#0a0807';x.fillRect(0,0,n,n);
  const ir=m*o.iris,pu=m*o.pupil;const g=x.createRadialGradient(m,m,pu*.8,m,m,ir);g.addColorStop(0,o.c1);g.addColorStop(.75,o.c2);g.addColorStop(1,o.dark||'#0a0807');x.fillStyle=g;x.beginPath();x.arc(m,m,ir,0,7);x.fill();
  const R=rng(3);x.globalAlpha=.25;for(let i=0;i<140;i++){const a=R()*6.283,r1=pu+R()*(ir-pu)*.4,r2=ir*(.75+R()*.2);x.strokeStyle=R()>.5?'#000':'#fff';x.lineWidth=.8;x.beginPath();x.moveTo(m+Math.cos(a)*r1,m+Math.sin(a)*r1);x.lineTo(m+Math.cos(a)*r2,m+Math.sin(a)*r2);x.stroke()}
  x.globalAlpha=1;x.fillStyle='#050404';x.beginPath();x.arc(m,m,pu,0,7);x.fill();
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}

// とさか
export function combGeo(o){
  const nu=72,nv=14,pos=[],col=[],idx=[],c0=lin('#c0121a'),c1=lin('#7d0a10'),R=rng(9);
  const H=u=>{let h=.44*Math.pow(Math.sin(Math.PI*clamp(u*.9+.06)),.5);for(let i=0;i<o.n;i++){const c=.12+i*(.76/(o.n-1)),w=.082;const e=Math.max(0,1-Math.abs(u-c)/w);h+=(.50-.26*Math.abs(i/(o.n-1)-.45)*1.6)*(1-Math.pow(1-e,1.9))}return h*smooth(-.01,.05,u)*(1-smooth(.96,1.02,u)*.7)};
  for(const s of[1,-1])for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
    const u=i/nu,v=j/nv,b=o.base(u),h=H(u)*o.h,t=o.th*Math.sqrt(Math.max(0,1-Math.pow(v,2.4)))*(.45+.55*Math.sin(Math.PI*clamp(u*.94+.03)))*(1-.35*v)+(R()-.5)*.0025;
    pos.push(b[0]+b[2]*h*v,b[1]+b[3]*h*v,s*t);const k=.35+.65*v;col.push(...V.lerp(c1,c0,k))}
  const N=(nu+1)*(nv+1);
  for(let q=0;q<2;q++)for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=q*N+i*(nv+1)+j,b=a+1,c=a+nv+1,d=c+1;q?idx.push(a,c,b,b,c,d):idx.push(a,b,c,b,d,c)}
  return mergeSmooth(geo(pos,col,idx));
}
function mergeSmooth(g){g.deleteAttribute('normal');g=mergeVertices(g,1e-3);g.computeVertexNormals();return g}
export function blob(c,r,color,rot=0,bump=0){ // ゆがんだ球
  const g=new THREE.SphereGeometry(1,28,20),p=g.attributes.position,col=[],k=lin(color),R=rng(4);
  for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const f=1+bump*(Math.sin(x*9+y*7)*Math.sin(y*11+z*8));x*=r[0]*f*(1+.12*-y);y*=r[1]*f;z*=r[2]*f;const a=x*Math.cos(rot)-y*Math.sin(rot),b=x*Math.sin(rot)+y*Math.cos(rot);p.setXYZ(i,a+c[0],b+c[1],z+c[2]);col.push(...k.map(q=>q*(.8+.2*Math.random())))}
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.deleteAttribute('uv');g.computeVertexNormals();return g}
