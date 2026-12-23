import * as THREE from 'three';
import { rng } from './sdf.js';
import { blob, tube, mergeGeo } from './parts.js';
const C=h=>new THREE.Color(h);
function seed(rx,ry,rz,col,o={}){ // 粒。先を細く、模様つき
  const g=new THREE.SphereGeometry(1,o.s||12,o.t||9),p=g.attributes.position,c=[],k=C(col),k2=C(o.c2||col);
  for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const t=(x+1)/2,w=o.taper?1-o.taper*t*t:1;let m=0;
    if(o.stripe)m=Math.sin(Math.atan2(y,z)*o.stripe)>.35?1:0;if(o.germ)m=Math.max(0,1-Math.hypot(x-.75,y-.35,z)*1.5);
    p.setXYZ(i,x*rx,y*ry*w,z*rz*w);const q=k.clone().lerp(k2,m);c.push(q.r,q.g,q.b)}
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.deleteAttribute('uv');g.computeVertexNormals();return g}
export const FOODS={
  hiyoko:{kinds:[{g:()=>seed(.030,.024,.026,'#f0d9a0',{s:7,t:5}),n:200,r:.022,cols:['#ffffff','#f3dcae','#e8c98a']},{g:()=>seed(.026,.022,.024,'#e2b257',{s:7,t:5}),n:100,r:.02,cols:['#ffffff','#f0d5a0']}],treat:'leaf'},
  kinka:{kinds:[{g:()=>seed(.028,.024,.025,'#f2dc9a',{s:10,t:8}),n:200,r:.022,cols:['#ffffff','#fff0cc','#f0d8a8']},{g:()=>seed(.030,.024,.026,'#c8662e',{s:10,t:8}),n:90,r:.022,cols:['#ffffff','#e8c0a0']}],treat:'leaf'},
  inko:{kinds:[{g:()=>seed(.074,.022,.040,'#2a2622',{c2:'#efe7d6',taper:.62,stripe:5,s:14,t:22}),n:170,r:.024,cols:['#ffffff','#e6ded2']},{g:()=>seed(.030,.024,.026,'#f2dc9a'),n:130,r:.022,cols:['#ffffff','#f6e2b8']}],treat:'berry'},
  niwatori:{kinds:[{g:()=>seed(.054,.032,.050,'#f7b51f',{c2:'#fff3cf',taper:.45,germ:1,s:14,t:10}),n:200,r:.030,cols:['#ffffff','#ffe9b0','#ffd98a']},{g:()=>seed(.044,.022,.024,'#cf9c55',{taper:.4}),n:100,r:.022,cols:['#ffffff','#f0dcc0']}],treat:'worm'},
};
export function treatMesh(type){
  let g;
  if(type==='berry'){const b=new THREE.SphereGeometry(1,28,22),p=b.attributes.position,c=[],a=C('#e11d2c'),y=C('#ffd76a');for(let i=0;i<p.count;i++){let x=p.getX(i),h=p.getY(i),z=p.getZ(i);const w=.115*(1-.42*Math.pow((1-h)/2,1.6));const s=(Math.sin(Math.atan2(x,z)*9+h*20)*Math.sin(h*17))>.86;p.setXYZ(i,x*w,h*.13,z*w);const q=s?y:a;c.push(q.r,q.g,q.b)}
    b.setAttribute('color',new THREE.Float32BufferAttribute(c,3));b.deleteAttribute('uv');b.computeVertexNormals();const L=[b];for(let i=0;i<7;i++){const an=i/7*6.283;L.push(leafGeo(.10,.035,'#4f9a2e').rotateX(-1.2).rotateY(an).translate(0,.125,0))}g=mergeGeo(L)}
  else if(type==='worm'){const pts=[];for(let i=0;i<9;i++)pts.push([(i-4)*.055,Math.sin(i*.9)*.045,Math.cos(i*1.1)*.03]);g=tube(pts,[.012,.022,.024,.026,.024,.022,.010],t=>{const k=C('#d9827a');const b=t>.55&&t<.68?.86:1;return[k.r*b,k.g*b,k.b*b]},10,8,26)}
  else g=mergeGeo([leafGeo(.34,.11,'#5fae34'),leafGeo(.24,.08,'#74c244').rotateY(.8).translate(.02,.02,.05)]);
  const m=new THREE.Mesh(g,new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:type==='leaf'?.6:.32,clearcoat:type==='leaf'?.15:.6,clearcoatRoughness:.25,side:THREE.DoubleSide}));m.castShadow=m.receiveShadow=true;return m}
function leafGeo(L,W,col){const pos=[],c=[],id=[],k=C(col),n=10,m=6;for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const t=i/n,u=j/m*2-1,w=W*Math.pow(Math.sin(Math.PI*Math.min(.06+t*.94,1)),.7);pos.push(u*w,.05*Math.sin(t*3)+Math.abs(u)*w*.35+Math.sin(t*14+u*3)*.006,t*L);const s=(Math.abs(u)<.12?1.35:1)*(.85+.15*Math.sin(t*30+Math.abs(u)*8));c.push(k.r*s,k.g*s,k.b*s)}
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+1,d=a+m+1;id.push(a,d,b,b,d,d+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(id);g.computeVertexNormals();return g}

const G=26,CS=.075; // 積もり具合の升目
export class Grains{
  constructor(id){
    this.group=new THREE.Group();this.R=rng(5);this.items=[];this.kinds=FOODS[id].kinds.map(k=>{
      const m=new THREE.InstancedMesh(k.g(),new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.42,clearcoat:.3,clearcoatRoughness:.4}),k.n);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      for(let i=0;i<k.n;i++)m.setColorAt(i,C(k.cols[(this.R()*k.cols.length)|0]));this.group.add(m);
      const free=[];for(let i=k.n-1;i>=0;i--){free.push(i);m.setMatrixAt(i,new THREE.Matrix4().makeScale(0,0,0))}return{m,free,r:k.r,n:k.n}});
    this.h=new Float32Array(G*G);this.c=new THREE.Vector3();this.ground=0;this.onLand=null;
    this.treat=treatMesh(FOODS[id].treat);this.treat.visible=false;this.group.add(this.treat);this.tr=null;
  }
  cell(x,z){const i=Math.floor((x-this.c.x)/CS+G/2),j=Math.floor((z-this.c.z)/CS+G/2);return i<0||j<0||i>=G||j>=G?-1:i+j*G}
  setCenter(v){this.c.copy(v)}
  toss(from,n,spread=.30){
    for(let q=0;q<n;q++){
      const k=this.kinds[this.R()<.68?0:1];let id=k.free.pop();
      if(id===undefined){const old=this.items.find(o=>o.k===k&&o.s===2);if(!old)continue;this.remove(old);id=k.free.pop();if(id===undefined)continue}
      const a=this.R()*6.283,rr=(spread||.34)*Math.sqrt(this.R()),tx=this.c.x+Math.cos(a)*rr*1.25,tz=this.c.z+Math.sin(a)*rr*.8,T=.42+this.R()*.16,g=9.5;
      const p=from.clone();p.x+=(this.R()-.5)*.18;p.y+=(this.R()-.5)*.1;
      const v=new THREE.Vector3((tx-p.x)/T,(0-p.y)/T+.5*g*T,(tz-p.z)/T);
      this.items.push({k,id,p,v,g,s:1,b:0,t:-q*.018,q:new THREE.Quaternion().setFromEuler(new THREE.Euler(this.R()*6,this.R()*6,this.R()*6)),w:new THREE.Vector3(this.R()-.5,this.R()-.5,this.R()-.5).multiplyScalar(26),sc:1.2+this.R()*.42});
    }
  }
  remove(o){const i=this.items.indexOf(o);if(i<0)return;this.items.splice(i,1);if(o.cell>=0&&o.s===2){this.bump(o.cell,-o.k.r);this.ground--}o.k.free.push(o.id);o.k.m.setMatrixAt(o.id,_z);o.k.m.instanceMatrix.needsUpdate=true}
  bump(c,d){const x=c%G,y=c/G|0;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const a=x+i,b=y+j;if(a>=0&&b>=0&&a<G&&b<G)this.h[a+b*G]=Math.max(0,this.h[a+b*G]+d*(i||j?.13:.42))}}
  // くちばし近くの粒を食べる
  eat(tip,n){
    const g=this.items.filter(o=>o.s===2);g.sort((a,b)=>a.p.distanceToSquared(tip)-b.p.distanceToSquared(tip));const r=g.slice(0,n);
    for(const o of r){this.bump(o.cell,-o.k.r);this.ground--;o.s=3;o.t=0;o.from=o.p.clone();o.to=tip.clone()}return r.length}
  target(){const g=this.items.filter(o=>o.s===2);return g.length?g[(this.R()*g.length)|0].p:null}
  clear(){for(const o of[...this.items])this.remove(o);this.h.fill(0);this.ground=0;this.tr=null;this.treat.visible=false}
  throwTreat(from,to,T=.5){this.tr={p:from.clone(),v:new THREE.Vector3().subVectors(to,from).divideScalar(T).add(new THREE.Vector3(0,.5*9.5*T,0)),t:0,T};this.treat.visible=true;this.treat.scale.setScalar(1)}
  update(dt,tip){
    const m=_m,s=_s;
    for(const o of[...this.items]){
      if(o.s===1){o.t+=dt;if(o.t<0){o.k.m.setMatrixAt(o.id,_z);continue}
        o.v.y-=o.g*dt;o.p.addScaledVector(o.v,dt);_q.setFromEuler(_e.set(o.w.x*dt,o.w.y*dt,o.w.z*dt));o.q.premultiply(_q);
        const c=this.cell(o.p.x,o.p.z),fl=(c>=0?this.h[c]:0)+o.k.r*.8;
        if(o.p.y<fl&&o.v.y<0){o.p.y=fl;if(o.b<2&&Math.abs(o.v.y)>.7){if(!o.b&&this.onLand)this.onLand();o.b++;o.v.y*=-.32;o.v.x=o.v.x*.35+(this.R()-.5)*.5;o.v.z=o.v.z*.35+(this.R()-.5)*.5;o.w.multiplyScalar(.5)}
          else{o.s=2;o.cell=c;if(c>=0){this.bump(c,o.k.r)}this.ground++;_e.setFromQuaternion(o.q);o.q.setFromEuler(_e.set((this.R()-.5)*.5,_e.y,(this.R()-.5)*.5))}}
      }else if(o.s===2){if(o.done)continue;o.done=1}
      else{o.t+=dt/.09;if(o.t>=1){this.remove(o);continue}o.p.lerpVectors(o.from,o.to,o.t)}
      s.setScalar(o.sc*(o.s===3?1-o.t*.6:1));m.compose(o.p,o.q,s);o.k.m.setMatrixAt(o.id,m);o.k.m.instanceMatrix.needsUpdate=true;
    }
    if(this.tr){const t=this.tr;t.t+=dt;if(t.t<t.T){t.v.y-=9.5*dt;t.p.addScaledVector(t.v,dt);if(t.t>t.T*.7)t.p.lerp(tip,(t.t/t.T-.7)/.3*.5);this.treat.position.copy(t.p);this.treat.rotation.set(t.t*9,t.t*6,t.t*3)}
      else{const u=(t.t-t.T)/.28;this.treat.position.copy(tip);this.treat.rotation.set(.3,1.3+Math.sin(t.t*40)*.4,Math.sin(t.t*46)*.6);this.treat.scale.setScalar(Math.max(0,1-u*u));if(u>=1){this.tr=null;this.treat.visible=false}}}
  }
}
const _m=new THREE.Matrix4(),_s=new THREE.Vector3(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_z=new THREE.Matrix4().makeScale(0,0,0);
