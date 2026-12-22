import * as THREE from 'three';
import { V, clamp, mix, smooth } from './sdf.js';
import { lin } from './feathers.js';
import { combGeo, blob, loft, tube } from './parts.js';
const C=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,lin(v)]));
const hd=(p,c,r)=>[(p[0]-c[0])/r,(p[1]-c[1])/r,p[2]/r];
const el=(h,cx,cy,rx,ry)=>Math.hypot((h[0]-cx)/rx,(h[1]-cy)/ry);
const eyeOut=(p,e,k=1)=>{const d=Math.hypot(p[0]-e.c[0],p[1]-e.c[1],Math.abs(p[2])-e.c[2]);return d<e.r*k};

// ============ ひよこ ============
function hiyoko(){
  const c=C({y:'#ffc022',y2:'#ffd552',o:'#ee9a1c',pale:'#ffdc80'});
  const eye={c:[.475,1.235,.243],r:.062,dir:[.52,.08,.85],iris:.62,pupil:.5,c1:'#2a1a10',c2:'#3a2415',ring:'#d9a640',ringR:1.0,ringT:.13,ringZ:.3,lid:'#eec25c'};
  const HC=[.33,1.2,0],HR=.33;
  return{id:'hiyoko',belly:[.12,.5,0],box:[[-.85,-.05,-.75],[1,1.75,.75]],step:.055,root:.80,soft:.95,flowSig:.06,rough:.95,tries:90000,
    prims:[{c:[-.02,.62,0],r:[.50,.44,.44],a:.18,k:.2,b:'body'},{c:[.2,.62,0],r:[.33,.36,.36],k:.2,b:'body'},{c:[-.36,.70,0],r:[.24,.24,.24],k:.2,b:'body'},
      {c:[.2,.92,0],r:[.27,.27,.27],k:.22,b:'neck1'},{c:[.27,1.05,0],r:[.27,.26,.26],k:.2,b:'neck2'},{c:[.31,1.16,0],r:[.30,.29,.285],k:.15,b:'neck3'},{c:[.35,1.21,0],r:[.31,.29,.275],k:.15,b:'head'},
      {c:[.40,1.14,.13],r:[.16,.15,.12],k:.12,b:'head'},{c:[.40,1.14,-.13],r:[.16,.15,.12],k:.12,b:'head'},
      {c:[.0,.34,.18],r:[.15,.17,.13],k:.12,b:'thigh',m:1}],
    pivots:{body:[0,.45,0],neck1:[.12,.80,0],neck2:[.2,.95,0],neck3:[.26,1.05,0],head:[.29,1.14,0],jaw:[.58,1.145,0],tail:[-.45,.72,0]},neckW:[.4,.35,.25],peckLim:[-.75,-1.1],
    spine:[[.7,1.18,0],[.35,1.24,0],[.1,1.08,0],[-.05,.8,0],[-.4,.68,0],[-.85,.62,0]],
    feather(p,n){
      if(eyeOut(p,eye,1.42))return{none:1,skin:lin('#d9a233')};
      if(Math.hypot(p[0]-.645,p[1]-1.165,p[2])<.047)return{none:1,skin:lin('#e0a050')};
      const h=hd(p,HC,HR),face=smooth(.5,.95,h[0]);const top=smooth(-.2,.7,n[1]);
      let a=V.lerp(c.y2,c.y,top);a=V.lerp(a,c.o,.28*top*(1-face));if(p[1]<.45)a=V.lerp(a,c.pale,.5);
      const s=mix(1,.42,face)*(p[1]>1.0?.8:1)*(eyeOut(p,eye,1.9)?.6:1);
      return{a,b:c.y2,pat:7,gap:.0205*mix(1,.66,face),L:.185*s,W:.066*mix(1,.7,face),cell:1,lift:mix(.52,.24,face),lj:.5,kn:.45*s,jit:.8,vary:.24,out:mix(-.022,-.004,face)};
    },
    wing:{s:[.17,.70],ang:.30,L:.5,H:.30,sh:[.10,.70,.30],span:.62,fw:.05,off:.03,sLen:.55,pTip:.72,nP:6,nS:6,lay:.010,nG:8,nM:9,
      prim:(i,t)=>({a:c.y2,b:c.y,pat:7}),sec:()=>({a:c.y2,b:c.y,pat:7}),gcov:()=>({a:c.y,b:c.y2,pat:7}),mcov:()=>({a:c.y,b:c.y2,pat:7}),lcov:()=>({a:c.y,b:c.y2,pat:7}),gCell:1,allDown:1},
    beak:{rough:.42,tip:[.765,1.135,0],
      upper:[{x:.59,y:1.165,w:.086,u:.062,d:.012,a:-.05},{x:.64,y:1.165,w:.070,u:.054,d:.012,a:-.14},{x:.70,y:1.156,w:.043,u:.037,d:.010,a:-.32},{x:.748,y:1.141,w:.018,u:.018,d:.008,a:-.55},{x:.768,y:1.130,w:.003,u:.004,d:.004,a:-.7}],
      lower:[{x:.59,y:1.148,w:.074,u:.010,d:.040,a:0},{x:.65,y:1.146,w:.056,u:.008,d:.032,a:0},{x:.705,y:1.141,w:.031,u:.006,d:.019,a:.03},{x:.742,y:1.136,w:.006,u:.003,d:.005,a:.05}],
      colU:(t)=>V.lerp(lin('#f39a3c'),lin('#f7bf7a'),smooth(.6,1,t)),colL:()=>lin('#ee9038'),
      extra:()=>[1,-1].map(s=>blob([.640,1.196,s*.052],[.012,.006,.006],'#7a3d12'))},
    eye,leg:{hip:[-.02,.42,.17],heel:[-.09,.23,.17],foot:[.03,0,.17],r:.021,rt:.026,toe:.19,col:'#f2a65c',claw:'#c98b52',type:'aniso',rings:9},
  };
}

// ============ キンカチョウ（オス） ============
function kinka(){
  const c=C({grey:'#8f959c',greyD:'#767c84',white:'#f4f2ec',black:'#121113',chest:'#c4601f',flank:'#9c4a1c',back:'#86796a',backD:'#5d5348',cream:'#f1e9da',buff:'#e6d3b4'});
  const eye={c:[.525,1.555,.232],r:.056,dir:[.42,.06,.9],iris:.80,pupil:.54,c1:'#3a0f07',c2:'#7c2412',ring:'#6e4338',ringR:1.0,ringT:.12,ringZ:.3,lid:'#a5a8ab'};
  const HC=[.40,1.53,0],HR=.30;
  return{id:'kinka',belly:[.16,.68,0],box:[[-1,.1,-.75],[1,2.05,.75]],step:.05,root:.66,soft:.45,flowSig:.05,rough:.82,
    prims:[{c:[-.03,.86,0],r:[.55,.40,.385],a:.56,k:.2,b:'body'},{c:[.16,.98,0],r:[.36,.36,.355],k:.2,b:'body'},{c:[-.40,.60,0],r:[.24,.20,.20],a:.5,k:.2,b:'body'},
      {c:[.24,1.22,0],r:[.27,.26,.255],k:.22,b:'neck1'},{c:[.31,1.35,0],r:[.26,.25,.245],k:.2,b:'neck2'},{c:[.37,1.47,0],r:[.275,.265,.255],k:.15,b:'neck3'},{c:[.41,1.545,0],r:[.285,.265,.25],k:.14,b:'head'},
      {c:[.0,.55,.17],r:[.14,.18,.11],k:.12,b:'thigh',m:1}],
    pivots:{body:[-.02,.58,0],neck1:[.16,1.08,0],neck2:[.24,1.25,0],neck3:[.3,1.36,0],head:[.34,1.46,0],jaw:[.61,1.475,0],tail:[-.52,.50,0]},neckW:[.4,.35,.25],peckLim:[-1.05,-1.0],
    spine:[[.75,1.5,0],[.40,1.55,0],[.2,1.3,0],[.0,.95,0],[-.35,.62,0],[-.9,.3,0]],
    feather(p,n){
      if(eyeOut(p,eye,1.24))return{none:1,skin:lin('#6d5a52')};
      const h=hd(p,HC,HR),az=Math.abs(h[2]);
      if(Math.hypot(p[0]-.70,p[1]-1.490,p[2])<.080)return{none:1,skin:lin('#a03a20')};
      const isHead=p[1]>1.24&&p[0]>.02;const front=n[0]*.8-n[1]*.45;
      let a=c.back,b=c.backD,pat=0,gap=.030,L=.135,W=.052,lift=.10,cell=0,kn=.5;
      const thr=.14+.05*Math.sin(p[2]*9);
      if(isHead){ // 頭
        a=n[1]>.5?c.greyD:c.grey;b=a;L=.080;W=.034;gap=.0165;
        const f=smooth(.55,.9,h[0]);L*=mix(1,.6,f);W*=mix(1,.75,f);gap*=mix(1,.8,f);
        const chk=el(h,.06,-.34,.50,.52);
        if(chk<1&&az>.35){a=c.chest;L=.085}
        // 目の下の「なみだ」：白→黒
        if(h[1]<.0&&h[1]>-.85&&az>.22){const x=h[0]+.10*(h[1]+.3);if(x>.80&&x<.92)a=c.black;else if(x>.60&&x<=.80)a=c.white;else if(x>.47&&x<=.60)a=c.black}
        if(h[1]<(az<.42?-.24:-.50)&&chk>=.95&&h[0]>-.1&&!(h[0]>.47&&az>.22)){a=c.white;b=c.black;pat=8;L=.095;W=.05;gap=.022}
      }else if(n[0]*.9-n[1]*.25>.02&&p[1]>.98&&p[0]>.08){ // のど〜胸：しま模様
        a=c.white;b=c.black;pat=8;L=.115;W=.058;gap=.025;
        const y=p[1]+.15*Math.abs(p[2]);if(y<1.115){a=c.black;b=c.black;pat=0}
      }else if(front>-.05||p[1]<.55||n[1]<-.1){ // 腹
        a=c.white;b=a;L=.15;W=.058;gap=.031;if(p[1]<.62)a=V.lerp(c.white,c.buff,.5);lift=.13;
        const az2=Math.abs(p[2]);if(az2>.255&&p[1]<1.06&&p[1]>.40&&p[0]<.40){a=c.flank;b=c.white;pat=5;L=.15;W=.066;gap=.036}
      }else{a=c.back;b=c.backD;pat=4;if(p[0]<-.36){a=c.white;b=c.black;pat=1;L=.17}}
      return{a,b,pat,gap,L,W,lift,cell,kn,jit:.18};
    },
    wing:{s:[.20,1.03],ang:.64,L:.92,H:.42,sh:[.06,1.02,.19],span:1.12,fw:.075,off:.042,sLen:.62,pTip:.98,lay:.011,taper:.36,
      prim:()=>({a:lin('#6b6055'),b:lin('#8f8273'),pat:0}),sec:(i,t)=>({a:lin('#8d7f6e'),b:lin('#6a5e51'),pat:4}),gcov:()=>({a:lin('#93846f'),b:lin('#6f6254'),pat:4}),mcov:()=>({a:lin('#8f806d'),b:lin('#716455'),pat:4}),lcov:()=>({a:lin('#8a7c6b'),b:lin('#75695b'),pat:4})},
    tail:{fanAxis:[-.35,1,0],make:()=>{const o=[];for(let i=0;i<10;i++){const s=(i%2?1:-1),k=(i+1)>>1,z=s*k*.016;o.push({p:[-.50+.01*k,.505-.004*k,z],Y:[-1,-.62,z*1.6],Z:[-.62,1,s*k*.05],L:.52-.012*k,W:.062,a:c.black,b:lin('#2b2926'),pat:0,fan:-s*k*.13})}
      for(let i=0;i<7;i++){const s=(i%2?1:-1),k=(i+1)>>1;o.push({p:[-.45,.56+.0*k,s*k*.035],Y:[-1,-.60,s*k*.04],Z:[-.6,1,s*k*.12],L:.33-.03*k,W:.055,a:c.white,b:c.black,pat:1,cell:0,fan:-s*k*.05})}return o}},
    beak:{rough:.30,tip:[.868,1.440,0],
      upper:[{x:.640,y:1.505,w:.112,u:.098,d:.02,a:-.18},{x:.70,y:1.500,w:.096,u:.090,d:.018,a:-.32},{x:.775,y:1.480,w:.060,u:.064,d:.014,a:-.55},{x:.838,y:1.453,w:.024,u:.028,d:.008,a:-.75},{x:.868,y:1.436,w:.003,u:.004,d:.003,a:-.85}],
      lower:[{x:.640,y:1.482,w:.102,u:.014,d:.082,a:-.12},{x:.70,y:1.476,w:.086,u:.012,d:.074,a:-.12},{x:.772,y:1.462,w:.050,u:.010,d:.044,a:-.08},{x:.832,y:1.444,w:.010,u:.004,d:.010,a:0}],
      colU:t=>V.lerp(lin('#d8341a'),lin('#f0683a'),smooth(.35,1,t)),colL:t=>V.lerp(lin('#cf3a1e'),lin('#ea6a40'),t)},
    eye,leg:{hip:[-.02,.55,.17],heel:[-.10,.33,.17],foot:[.07,0,.17],r:.017,rt:.020,toe:.20,col:'#e08a4e',claw:'#6b4a36',type:'aniso',rings:13},
  };
}

// ============ セキセイインコ ============
function inko(v='green'){
  const pal=v==='blue'?{body:'#3f9fe0',edge:'#e9eef2',face:'#fbfbf7',rump:'#3a97da',tail:'#1b3f86',bd:'#2f86cc'}:{body:'#58c22e',edge:'#e8e04a',face:'#ffe233',rump:'#4fba2c',tail:'#11576f',bd:'#3fa524'};
  const c=C({...pal,black:'#141414',cheek:'#4a50c8',dk:'#22231c'});
  const eye={c:[.415,1.785,.252],r:.054,dir:[.38,.03,.92],iris:.86,pupil:.70,c1:'#24221f',c2:'#8d8c86',ring:'#6d727c',ringR:1.02,ringT:.10,ringZ:.26,lid:'#b7bcc2'};
  const HC=[.29,1.75,0],HR=.33;
  return{id:'inko',belly:[.20,.80,0],box:[[-1,.1,-.75],[1,2.3,.75]],step:.05,root:.70,soft:.5,flowSig:.05,rough:.75,rest:{pitch:-.30,neck:.16,headPitch:.10,tail:.34},
    prims:[{c:[-.06,.88,0],r:[.60,.37,.36],a:.90,k:.2,b:'body'},{c:[.13,1.04,0],r:[.36,.40,.36],a:.4,k:.2,b:'body'},{c:[-.36,.50,0],r:[.24,.19,.19],a:.7,k:.2,b:'body'},
      {c:[.16,1.35,0],r:[.31,.28,.30],k:.22,b:'neck1'},{c:[.21,1.50,0],r:[.31,.26,.295],k:.2,b:'neck2'},{c:[.25,1.63,0],r:[.32,.28,.295],k:.15,b:'neck3'},{c:[.29,1.76,0],r:[.315,.285,.275],k:.14,b:'head'},{c:[.44,1.70,0],r:[.18,.20,.17],k:.12,b:'head'},
      {c:[-.02,.50,.17],r:[.15,.19,.12],k:.12,b:'thigh',m:1}],
    pivots:{body:[-.06,.54,0],neck1:[.08,1.2,0],neck2:[.14,1.38,0],neck3:[.18,1.5,0],head:[.22,1.62,0],jaw:[.50,1.645,0],tail:[-.44,.36,0]},neckW:[.4,.35,.25],peckLim:[-1.15,-1.0],
    spine:[[.75,1.80,0],[.32,1.86,0],[.05,1.6,0],[-.05,1.1,0],[-.3,.55,0],[-.8,.05,0]],
    feather(p,n){
      if(eyeOut(p,eye,1.26))return{none:1,skin:lin('#8a8c86')};
      if(Math.hypot((p[0]-.61)*1,(p[1]-1.69)*.72,p[2]*1.05)<.056||Math.hypot((p[0]-.60)*.8,p[1]-1.775,p[2]*.72)<.052)return{none:1,skin:lin('#7f8fae')};
      const h=hd(p,HC,HR),az=Math.abs(h[2]);
      let a=c.body,b=c.bd,pat=0,gap=.031,L=.15,W=.058,lift=.10,vary=.12;
      if(p[1]>1.30){
        const cap=h[1]>.42&&h[0]>.12, back=h[0]<.02+.25*clamp(h[1])-.18*smooth(.0,-.9,h[1]);
        L=.090;W=.038;gap=.0175;
        if(back&&!cap){a=c.edge;b=c.black;pat=1;L=.105;W=.070;gap=.025;if(p[1]<1.5&&n[0]>.1){a=c.body;b=a;pat=0}}
        else{a=c.face;b=c.face;L*=mix(1,.6,smooth(.6,1,h[0]));
          if(el(h,.20,-.78,.21,.17)<1&&az>.5){a=c.cheek;b=a;L=.12;W=.06}
          for(const[zz,yy,r]of[[.16,-1.02,.115],[.52,-.96,.125]]){if(h[0]>.25&&Math.hypot(az-zz,h[1]-yy)<r){a=c.black;b=a;L=.075;W=.055;gap=.022}}
          if(h[1]<-1.16-.10*az){a=c.body;b=c.bd;L=.12;W=.052;gap=.029}
        }
      }else if(n[0]*.45+n[1]*.8<.12||n[0]>.35){a=V.lerp(c.body,c.face,.10*smooth(1.0,.6,p[1]));L=.165;W=.064;gap=.033;lift=.12;vary=.1}
      else{a=c.edge;b=c.black;pat=6;L=.15;W=.050;gap=.034;if(p[1]<.72){a=c.rump;b=a;pat=0}}
      return{a,b,pat,gap,L,W,lift,vary,jit:.16};
    },
    wing:{s:[.12,1.16],ang:.95,L:1.12,H:.44,sh:[-.02,1.14,.19],span:1.28,fw:.082,off:.055,sLen:.60,pTip:1.0,lay:.011,taper:.34,rows:[8,8,8,8,7],rw:.040,
      prim:(i,t)=>({a:lin(v==='blue'?'#4d5a66':'#4d5a34'),b:c.edge,pat:0}),sec:(i,t)=>({a:t>.35?c.dk:lin(v==='blue'?'#35608a':'#3f7a26'),b:c.edge,pat:2}),gcov:()=>({a:c.edge,b:c.black,pat:6}),mcov:()=>({a:c.edge,b:c.black,pat:6}),lcov:()=>({a:c.edge,b:c.black,pat:6})},
    tail:{fanAxis:[-.75,1,0],make:()=>{const o=[];for(let i=0;i<12;i++){const s=(i%2?1:-1),k=(i+1)>>1,z=s*k*.013,L=i<2?1.08:.92-.12*k;o.push({p:[-.42+.012*k,.35-.004*k,z],Y:[-1,-.72,z*.9],Z:[-.72,1,s*k*.06],L,W:i<2?.052:.056,a:i<2?c.tail:c.tail,b:i<2?c.tail:c.edge,pat:i<2?0:1,cell:2,fan:-s*k*.10})}
      for(let i=0;i<7;i++){const s=(i%2?1:-1),k=(i+1)>>1;o.push({p:[-.36,.44,s*k*.03],Y:[-1,-.70,s*k*.04],Z:[-.7,1,s*k*.12],L:.36-.03*k,W:.06,a:c.rump,b:c.bd,pat:0,cell:0,fan:-s*k*.05})}return o}},
    beak:{rough:.34,tip:[.655,1.560,0],
      upper:[{x:.535,y:1.700,w:.092,u:.062,d:.05,a:.0},{x:.595,y:1.697,w:.084,u:.056,d:.05,a:-.50},{x:.642,y:1.660,w:.062,u:.044,d:.046,a:-1.05},{x:.660,y:1.612,w:.034,u:.024,d:.030,a:-1.5},{x:.655,y:1.568,w:.009,u:.007,d:.010,a:-1.75},{x:.653,y:1.556,w:.002,u:.002,d:.002,a:-1.8}],
      lower:[{x:.53,y:1.632,w:.066,u:.016,d:.042,a:-.1},{x:.58,y:1.618,w:.055,u:.014,d:.034,a:-.05},{x:.616,y:1.616,w:.030,u:.010,d:.016,a:.25},{x:.630,y:1.620,w:.005,u:.004,d:.004,a:.35}],
      colU:t=>V.lerp(lin('#a9b06a'),lin('#c9c79a'),smooth(.3,.9,t)),colL:()=>lin('#9aa060'),
      extra:()=>{const g=[blob([.580,1.768,0],[.050,.036,.080],'#6286cf',-.5,.015),blob([.590,1.762,.030],[.044,.030,.040],'#5f84d0',-.5,.02),blob([.590,1.762,-.030],[.044,.030,.040],'#5f84d0',-.5,.02)];[1,-1].forEach(s=>g.push(blob([.618,1.779,s*.036],[.007,.0045,.007],'#34508f')));return g}},
    eye,leg:{hip:[-.05,.50,.17],heel:[-.12,.27,.17],foot:[.06,0,.17],r:.021,rt:.024,toe:.20,col:'#8f93a6',claw:'#4a4a52',type:'zygo',rings:11},
  };
}

// ============ ニワトリ（オンドリ） ============
function niwatori(){
  const c=C({black:'#0f1110',irid:'#07100d',hk:'#e2941f',hk2:'#a8430f',hkD:'#5a1f08',mantle:'#7c230a',saddle:'#d07a14',bay:'#9c4c1a',red:'#c1141c',breast:'#14130f'});
  const eye={c:[.865,2.748,.096],r:.043,dir:[.30,.04,.95],iris:.84,pupil:.36,c1:'#d1540f',c2:'#ef9a1c',ring:'#b5202a',ringR:1.02,ringT:.16,ringZ:.25,lid:'#c8515a'};
  const HC=[.80,2.72,0];
  const face=p=>{const x=p[0]-.86,y=p[1]-2.70;return Math.hypot(x/.15,y/.125)<1&&Math.abs(p[2])>.045||p[0]>.93};
  return{id:'niwatori',belly:[.22,1.22,0],box:[[-1.1,.45,-.75],[1.2,3,.75]],step:.045,root:.55,soft:.38,irid:1.0,flowSig:.10,rough:.62,fseg:5,tries:80000,
    prims:[{c:[-.06,1.44,0],r:[.60,.43,.40],a:.10,k:.2,b:'body'},{c:[.33,1.50,0],r:[.42,.45,.38],a:.6,k:.22,b:'body'},{c:[-.52,1.60,0],r:[.32,.27,.24],a:-.5,k:.2,b:'body'},
      {c:[.54,1.92,0],r:[.27,.32,.25],a:.2,k:.26,b:'neck1'},{c:[.65,2.22,0],r:[.20,.27,.185],k:.2,b:'neck2'},{c:[.72,2.48,0],r:[.155,.22,.145],k:.16,b:'neck3'},{c:[.79,2.72,0],r:[.185,.150,.130],k:.12,b:'head'},{c:[.90,2.70,0],r:[.10,.10,.085],k:.1,b:'head'},
      {c:[.0,1.10,.235],r:[.22,.34,.165],a:.1,k:.16,b:'thigh',m:1},{c:[-.06,.80,.235],r:[.10,.20,.095],a:.15,k:.12,b:'thigh',m:1}],
    pivots:{body:[-.05,1.2,0],neck1:[.36,1.72,0],neck2:[.58,2.05,0],neck3:[.68,2.36,0],head:[.72,2.60,0],jaw:[.90,2.665,0],tail:[-.58,1.66,0]},neckW:[.38,.34,.28],peckLim:[-.95,-2.0],
    spine:[[1.1,2.68,0],[.78,2.74,0],[.66,2.4,0],[.48,2.0,0],[.1,1.55,0],[-.5,1.5,0],[-1,1.55,0]],
    flowFix(p,n,t){if(p[1]<1.15&&Math.abs(p[2])>.1)return[-.15,-1,0];if(p[0]>.2&&p[1]<1.75&&n[0]>0)return V.norm(V.add(t,[-.2,-.7,0]))},
    feather(p,n){
      if(eyeOut(p,eye,1.05))return{none:1,skin:c.red};
      if(p[1]>2.52&&face(p))return{none:1,skin:V.mul(c.red,.55+.3*Math.random())};
      let a=c.breast,b=lin('#1f1c14'),pat=2,gap=.040,L=.2,W=.085,lift=.10,cell=0,kn=.5,hack=0,ks=0,out=0,jit=.16;
      const up=n[1]*.6-n[0]*.35;
      const nk=smooth(1.62,1.9,p[1]);
      if(p[1]>2.6){a=c.hk;b=c.hk2;pat=7;L=.10;W=.034;gap=.026;lift=.08}
      else if(p[1]>1.80||(p[1]>1.62&&p[0]>.1&&up>-.25)){ // くびの羽
        const t=smooth(2.6,1.7,p[1]);a=V.lerp(c.hk,c.hk,t);b=t>.55?c.hkD:c.hk2;pat=4;cell=3;L=mix(.19,.50,t);W=mix(.045,.085,t);gap=mix(.028,.044,t);lift=mix(.06,.10,t);kn=.35;hack=1;out=.012+.02*t;jit=.10;
      }else if(p[1]<.68){return{none:1,skin:lin('#7c6a3a')}}
      else if(p[0]<-.10&&p[1]>1.62&&up>-.2){ // こしの蓑羽
        a=c.saddle;b=c.hkD;pat=4;cell=3;L=.50;W=.07;gap=.042;lift=.10;kn=.8;out=.02;return{a,b,pat,cell,gap,L,W,lift,kn,out,jit:.14,dir:[-.55,-.35-.8*(1-n[1]),Math.sign(p[2])*.35*n[1]]}
      }else if(up>.12&&p[1]>1.5){a=c.mantle;b=c.hkD;pat=4;L=.24;W=.10}
      else if(p[1]<1.2){L=.17;W=.07;gap=.036;if(p[1]<.95){L=.13;W=.055;gap=.03}}
      return{a,b,pat,cell,gap,L,W,lift,kn,hack,out,jit,vary:.22};
    },
    wing:{s:[.30,1.62],ang:.10,L:1.02,H:.52,sh:[.14,1.62,.22],span:1.55,fw:.115,off:.045,sLen:.74,pTip:.90,lay:.014,taper:.30,zmin:.18,gEnd:.46,
      prim:()=>({a:c.black,b:c.black}),sec:(i,t)=>({a:lin('#15120f'),b:c.bay,pat:t<.75?9:9,...(t<.7?{a:V.lerp(c.bay,c.black,.25),pat:0}:{})}),gcov:()=>({a:c.irid,b:c.irid,pat:9}),mcov:()=>({a:c.mantle,b:c.hkD,pat:7}),lcov:()=>({a:lin('#8f2b0c'),b:c.hkD,pat:7})},
    tail:{fanAxis:[0,0,1],seg:14,rough:.34,make:R=>{const o=[],I={a:c.irid,b:c.irid,pat:9};
      for(const s of[1,-1]){ // 立ち上がる尾羽
        for(let i=0;i<7;i++){const an=1.25-.20*i;o.push({...I,p:[-.60-.02*i,1.72-.028*i,s*(.03+.008*i)],Y:[-Math.cos(an),Math.sin(an),s*(.05+.03*i)],Z:[-Math.sin(an)*.25,-.2,s],L:.86-.03*i,W:.10,ks:-s*.30,kn:.1,fan:-.05*i+.1})}
        // 謡羽（長くカーブ）
        for(let i=0;i<4;i++){const an=1.42-.15*i;o.push({...I,p:[-.52-.03*i,1.80-.03*i,s*(.045+.02*i)],Y:[-Math.cos(an),Math.sin(an),s*(.10+.05*i)],Z:[-.15,-.15,s],L:1.75-.20*i,W:.110-.010*i,ks:-s*(1.95+.12*i),kn:.18,fan:.12-.05*i})}
        for(let i=0;i<20;i++){const an=1.2-.15*(i%8)+R()*.1;o.push({...I,p:[-.52-.02*(i%7),1.80-.045*(i%7),s*(.07+.012*i)],Y:[-Math.cos(an),Math.sin(an),s*(.22+.03*i)],Z:[-.2,-.1,s],L:.62+.14*R(),W:.072,ks:-s*(1.6+R()*.5),kn:.3,cell:3,fan:-.02*i})}
      }return o}},
    beak:{rough:.4,tip:[1.135,2.625,0],
      upper:[{x:.955,y:2.695,w:.052,u:.045,d:.012,a:-.12},{x:1.01,y:2.690,w:.044,u:.040,d:.011,a:-.28},{x:1.075,y:2.668,w:.030,u:.028,d:.010,a:-.55},{x:1.125,y:2.638,w:.013,u:.012,d:.008,a:-.85},{x:1.140,y:2.618,w:.002,u:.003,d:.003,a:-1.0}],
      lower:[{x:.955,y:2.682,w:.046,u:.008,d:.028,a:-.1},{x:1.01,y:2.676,w:.037,u:.007,d:.024,a:-.15},{x:1.07,y:2.660,w:.020,u:.005,d:.013,a:-.2},{x:1.105,y:2.648,w:.005,u:.002,d:.004,a:-.2}],
      colU:t=>V.lerp(lin('#6e4a22'),lin('#d8b271'),smooth(.1,.8,t)),colL:()=>lin('#c9a266'),
      extra:()=>[1,-1].map(s=>blob([1.0,2.712,s*.036],[.016,.006,.006],'#3a2210'))},
    eye,leg:{hip:[-.02,1.18,.235],heel:[-.12,.66,.235],foot:[.08,0,.235],r:.036,rt:.040,toe:.36,col:'#d9b04a',claw:'#6d5a3c',type:'aniso',rings:20,spur:1},
    extras(B){
      const fm=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.52,clearcoat:.35,clearcoatRoughness:.45,sheen:.6,sheenColor:new THREE.Color('#ff5a4a'),sheenRoughness:.5,emissive:new THREE.Color('#5a0406'),emissiveIntensity:.35});
      const comb=combGeo({n:5,h:.31,th:.040,h2:1,base:u=>{const a=mix(.12,2.8,u);const x=.79+.20*Math.cos(a)*(a<1.6?1:1.02),y=2.70+.145*Math.sin(a);return[x,y,Math.cos(a)*.35-.18*(1-u),.95]}});
      B.combM=B.rigid(comb,'head',fm);B.combM.matrix=new THREE.Matrix4();
      B.watM=[1,-1].map(s=>{const m=B.rigid(blob([.945,2.49,s*.046],[.075,.135,.026],'#c0161e',.10,.04),'head',fm);m.matrix=new THREE.Matrix4();return m});
      B.rigid(blob([.845,2.705,0],[.135,.100,.096],'#b8171f',-.1,.05),'head',fm);for(const s of[1,-1]){B.rigid(blob([.755,2.655,s*.108],[.032,.050,.016],'#e9d8cf',.1,.02),'head',fm);B.rigid(blob([.868,2.700,s*.066],[.112,.088,.034],'#b8171f',0,.07),'head',fm)}
      B.jig={c:0,cv:0,w:0,wv:0,px:0,py:0};const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
      const about=(out,base,pv,rx,rz)=>{q.setFromEuler(e.set(rx,0,rz));out.makeRotationFromQuaternion(q);const v=new THREE.Vector3(...pv),r=v.clone().applyQuaternion(q);out.setPosition(v.x-r.x,v.y-r.y,v.z-r.z).premultiply(base)};
      B.onApply=()=>{about(B.combM.matrix,B.mats.head,[.8,2.86,0],B.jig.c*.5,B.jig.c*.25);about(B.watM[0].matrix,B.mats.head,[.94,2.61,.045],B.jig.w*.6,B.jig.w);about(B.watM[1].matrix,B.mats.head,[.94,2.61,-.045],B.jig.w*.5,B.jig.w*.9)};
    },
  };
}
export const SPECIES={hiyoko,kinka,inko,niwatori};
