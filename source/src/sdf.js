// 体の形を「やわらかくつながった球のあつまり」で表す
export const V = {
  add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
  mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s], dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  len:a=>Math.hypot(a[0],a[1],a[2]), norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},
  lerp:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],
};
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const mix=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}

// prims: {c:[x,y,z], r:[rx,ry,rz], a:傾き(rad), k:つなぎの丸み, b:骨の名前, m:左右対称}
export class Body {
  constructor(prims){
    this.p=[];
    for(const q of prims){
      const mk=(z,b)=>({x:q.c[0],y:q.c[1],z,rx:q.r[0],ry:q.r[1],rz:q.r[2],ca:Math.cos(q.a||0),sa:Math.sin(q.a||0),k:q.k??.15,b,m:Math.min(...q.r)});
      if(q.m){this.p.push(mk(q.c[2],q.b+'R'));this.p.push(mk(-q.c[2],q.b+'L'))} else this.p.push(mk(q.c[2],q.b));
    }
    this.off=0;
  }
  one(q,x,y,z){
    const dx=x-q.x,dy=y-q.y,dz=z-q.z;const u=dx*q.ca+dy*q.sa,v=-dx*q.sa+dy*q.ca;
    const a=u/q.rx,b=v/q.ry,c=dz/q.rz;const k0=Math.sqrt(a*a+b*b+c*c);
    const A=a/q.rx,B=b/q.ry,C=c/q.rz;const k1=Math.sqrt(A*A+B*B+C*C);
    return k1<1e-9?-q.m:k0*(k0-1)/k1;
  }
  d(x,y,z){
    let d=1e9;
    for(const q of this.p){const e=this.one(q,x,y,z);if(d>1e8){d=e;continue}
      const k=q.k,h=Math.max(k-Math.abs(d-e),0)/k;d=Math.min(d,e)-h*h*h*k/6;}
    return d-this.off;
  }
  grad(x,y,z){const e=.004;return V.norm([this.d(x+e,y,z)-this.d(x-e,y,z),this.d(x,y+e,z)-this.d(x,y-e,z),this.d(x,y,z+e)-this.d(x,y,z-e)])}
  project(p,off=0,n=6){let q=p.slice();for(let i=0;i<n;i++){const d=this.d(...q)-off;if(Math.abs(d)<1e-4)break;const g=this.grad(...q);q=[q[0]-g[0]*d,q[1]-g[1]*d,q[2]-g[2]*d]}return q}
  // 骨ごとの影響度
  weights(p,sharp){
    const w={};let s=0;
    for(const q of this.p){const e=Math.exp(-Math.max(this.one(q,...p)+.02,0)*sharp);w[q.b]=(w[q.b]||0)+e;s+=e}
    return Object.entries(w).map(([b,x])=>[b,x/s]).sort((a,b)=>b[1]-a[1]).slice(0,4);
  }
  ao(p,n){let o=0,k=1;for(let i=1;i<=5;i++){const h=.055*i;o+=(h-this.d(p[0]+n[0]*h,p[1]+n[1]*h,p[2]+n[2]*h))*k;k*=.75}return clamp(1-o*2.1,.25,1)}
}
// サーフェスネットで肌メッシュ化
export function surfaceNets(f,min,max,step){
  const n=[0,1,2].map(i=>Math.ceil((max[i]-min[i])/step)+1),[nx,ny,nz]=n;
  const g=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)g[id(i,j,k)]=f(min[0]+i*step,min[1]+j*step,min[2]+k*step);
  const vi=new Int32Array(nx*ny*nz).fill(-1),pos=[],idx=[];
  const E=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]];
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
    const c=[];let m=0;for(let q=0;q<8;q++){const v=g[id(i+(q&1),j+((q>>1)&1),k+(q>>2))];c.push(v);if(v<0)m|=1<<q}
    if(m===0||m===255)continue;let s=[0,0,0],t=0;
    for(const[a,b]of E){const A=c[a],B=c[b];if((A<0)===(B<0))continue;const u=A/(A-B);
      s[0]+=(a&1)+((b&1)-(a&1))*u;s[1]+=((a>>1)&1)+(((b>>1)&1)-((a>>1)&1))*u;s[2]+=(a>>2)+((b>>2)-(a>>2))*u;t++}
    vi[id(i,j,k)]=pos.length/3;pos.push(min[0]+(i+s[0]/t)*step,min[1]+(j+s[1]/t)*step,min[2]+(k+s[2]/t)*step);
  }
  const quad=(a,b,c,d,fl)=>{if(a<0||b<0||c<0||d<0)return;fl?idx.push(a,c,b,a,d,c):idx.push(a,b,c,a,c,d)};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){
    const s=g[id(i,j,k)]<0;
    if(s!==(g[id(i+1,j,k)]<0))quad(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)],!s);
    if(s!==(g[id(i,j+1,k)]<0))quad(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],vi[id(i,j,k-1)],!s);
    if(s!==(g[id(i,j,k+1)]<0))quad(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)],!s);
  }
  return{pos:new Float32Array(pos),idx:new Uint32Array(idx)};
}
