# ゲームのカメラとぴったり同じ位置・画角で背景を撮る
import bpy, sys, math, random, os
from mathutils import Vector, noise, Euler
import numpy as np
name=sys.argv[1]; pct=int(sys.argv[2]); spp=int(sys.argv[3])
random.seed(7); np.random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; C=S.collection
T=lambda x,y,z:(x,-z,y)            # three座標 → Blender座標
def lin(h):
    h=h.lstrip('#'); v=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple((c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4) for c in v)+(1,)
def mat(n,build):
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear()
    o=nt.nodes.new('ShaderNodeOutputMaterial'); b=nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(b.outputs[0],o.inputs[0])
    def N(t,**k):
        x=nt.nodes.new(t)
        for a,v in k.items():
            if a.startswith('i_'):
                key=a[2:].replace('_',' ')
                x.inputs[key].default_value=v
            else: setattr(x,a,v)
        return x
    build(nt,N,nt.links.new,b,o); return m
def ramp(N,stops):
    r=N('ShaderNodeValToRGB'); e=r.color_ramp.elements
    while len(e)<len(stops): e.new(.5)
    for q,(p,c) in zip(e,stops): q.position=p; q.color=lin(c)
    return r
def flat(col,rough=.8,var=.25,trans=0):
    def f(nt,N,L,b,o):
        i=N('ShaderNodeObjectInfo'); h=N('ShaderNodeHueSaturation'); h.inputs['Color'].default_value=lin(col)
        m=N('ShaderNodeMapRange'); L(i.outputs['Random'],m.inputs[0]); m.inputs[3].default_value=1-var; m.inputs[4].default_value=1+var; L(m.outputs[0],h.inputs['Value'])
        m2=N('ShaderNodeMapRange'); L(i.outputs['Random'],m2.inputs[0]); m2.inputs[3].default_value=.485; m2.inputs[4].default_value=.515; L(m2.outputs[0],h.inputs['Hue'])
        L(h.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough
        if trans:
            t=N('ShaderNodeBsdfTranslucent'); L(h.outputs[0],t.inputs[0]); x=N('ShaderNodeMixShader'); x.inputs[0].default_value=trans; L(b.outputs[0],x.inputs[1]); L(t.outputs[0],x.inputs[2]); L(x.outputs[0],o.inputs[0])
    return mat('flat'+col,f)
def mesh(n,v,f,m,smooth=True):
    me=bpy.data.meshes.new(n); me.from_pydata(v,[],f); me.update(); me.materials.append(m)
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    return me
def put(me,loc,rot=(0,0,0),sc=(1,1,1)):
    o=bpy.data.objects.new(me.name,me); o.location=loc; o.rotation_euler=rot; o.scale=sc if hasattr(sc,'__len__') else (sc,)*3; C.objects.link(o); return o
R=random.uniform
def blades(n,h,w,spread,bend,m,segs=5):
    v=[];f=[]
    for _ in range(n):
        a=R(0,6.28); r=spread*math.sqrt(random.random()); x,y=math.cos(a)*r,math.sin(a)*r; d=R(0,6.28) if spread>h*.4 else a+R(-.6,.6); H=h*R(.55,1.1); B=bend*R(.3,1.2); ww=w*R(.7,1.2)
        dx,dy=math.cos(d),math.sin(d); b=len(v)
        for i in range(segs+1):
            t=i/segs; q=ww*(1-t**1.6)*.5+.0005; px=x+dx*B*t*t*H; py=y+dy*B*t*t*H; z=H*(t-.25*B*t*t)
            v+=[(px-dy*q,py+dx*q,z),(px+dy*q,py-dx*q,z)]
        for i in range(segs): f.append((b+i*2,b+i*2+1,b+i*2+3,b+i*2+2))
    return mesh('blades',v,f,m)
def leaf(l,w,m):
    v=[(0,0,0),(w*.5,l*.35,.06*l),(w*.42,l*.7,.03*l),(0,l,-.05*l),(-w*.42,l*.7,.03*l),(-w*.5,l*.35,.06*l),(0,l*.4,0),(0,l*.72,-.01*l)]
    return mesh('leaf',v,[(0,1,6),(1,2,7,6),(2,3,7),(3,4,7),(4,5,6,7),(5,0,6)],m)
def rock(m,seed):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=1); o=bpy.context.object; me=o.data
    for q in me.vertices:
        n=noise.noise(q.co*1.1+Vector((seed*7,0,0)))*.45+noise.noise(q.co*2.7+Vector((0,seed*5,0)))*.16; q.co*=1+n
    me.materials.append(m); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); bpy.data.objects.remove(o); return me
def world(top,mid,hor,gnd,power,cloud=0,cc='#ffffff'):
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; nt=w.node_tree; nt.nodes.clear(); L=nt.links.new
    g=nt.nodes.new('ShaderNodeNewGeometry'); s=nt.nodes.new('ShaderNodeSeparateXYZ'); tc=nt.nodes.new('ShaderNodeTexCoord'); L(tc.outputs['Generated'],s.inputs[0])
    mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-1; mr.inputs[2].default_value=1; L(s.outputs[2],mr.inputs[0])
    r=nt.nodes.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; st=[(.0,gnd),(.49,gnd),(.505,hor),(.60,mid),(.9,top)]
    while len(e)<len(st): e.new(.5)
    for q,(p,c) in zip(e,st): q.position=p; q.color=lin(c)
    L(mr.outputs[0],r.inputs[0]); col=r.outputs[0]
    if cloud:
        mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.6,1.6,6); L(tc.outputs['Generated'],mp.inputs[0]); n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2.2; n.inputs['Detail'].default_value=7; L(mp.outputs[0],n.inputs[0])
        cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.52; cr.color_ramp.elements[1].position=.70; L(n.outputs[0],cr.inputs[0])
        mm=nt.nodes.new('ShaderNodeMath'); mm.operation='MULTIPLY'; mm.inputs[1].default_value=cloud; L(cr.outputs[0],mm.inputs[0])
        mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; L(mm.outputs[0],mx.inputs[0]); L(col,mx.inputs[6]); mx.inputs[7].default_value=lin(cc); col=mx.outputs[2]
    b=nt.nodes.new('ShaderNodeBackground'); b.inputs[1].default_value=power; o=nt.nodes.new('ShaderNodeOutputWorld'); L(col,b.inputs[0]); L(b.outputs[0],o.inputs[0])
def sun(d,power,col,ang=1.2):
    l=bpy.data.lights.new('sun','SUN'); l.energy=power; l.color=lin(col)[:3]; l.angle=math.radians(ang); o=bpy.data.objects.new('sun',l); C.objects.link(o)
    o.rotation_euler=Vector(T(*d)).to_track_quat('Z','Y').to_euler()
def bump(nt,N,L,b,h,st=.4,d=.03):
    q=N('ShaderNodeBump'); q.inputs['Strength'].default_value=st; q.inputs['Distance'].default_value=d; L(h,q.inputs['Height']); L(q.outputs[0],b.inputs['Normal'])
def grid(w,d,n,z0,m,fn):
    v=[];f=[]; k=n+1
    for j in range(k):
        for i in range(k):
            x=(i/n-.5)*w; y=(j/n-.5)*d+z0; v.append((x,y,fn(x,y)))
    for j in range(n):
        for i in range(n): a=j*k+i; f.append((a,a+1,a+k+1,a+k))
    return put(mesh('g',v,f,m),(0,0,0))
def tree(x,z,h,trunk,leaves,n,spread,base=-3):
    v=[];f=[];k=8;H=h*.55
    for i in range(6):
        t=i/5;r=.16*h/6*(1-.6*t);cx=math.sin(t*2+x)*.25*h/6
        for j in range(k): a=j/k*6.283; v.append((cx+math.cos(a)*r,math.sin(a)*r,t*H))
    for i in range(5):
        for j in range(k): f.append((i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j))
    put(mesh('tr',v,f,trunk),T(x,base,z))
    cl=[(R(-1,1)*spread,R(-.6,.6)*spread,H+R(-.1,.9)*h*.42,R(.3,.55)*spread) for _ in range(9)]
    for _ in range(n):
        c=random.choice(cl); d=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized()*c[3]*R(.6,1)
        put(random.choice(leaves),(x+c[0]+d.x,-z+c[1]+d.y,base+c[2]+d.z),(R(0,6),R(0,6),R(0,6)),R(.8,1.5))
def wood(cols,scale=1,rough=.72,bs=.5):
    def f(nt,N,L,b,o):
        tc=N('ShaderNodeTexCoord'); oi=N('ShaderNodeObjectInfo'); ad=N('ShaderNodeVectorMath',operation='ADD'); sc=N('ShaderNodeVectorMath',operation='SCALE'); cx=N('ShaderNodeCombineXYZ')
        L(oi.outputs['Random'],cx.inputs[0]);L(oi.outputs['Random'],cx.inputs[1]);L(cx.outputs[0],sc.inputs[0]);sc.inputs['Scale'].default_value=37
        L(tc.outputs['Object'],ad.inputs[0]);L(sc.outputs[0],ad.inputs[1])
        mp=N('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.35*scale,3.2*scale,3.2*scale); L(ad.outputs[0],mp.inputs[0])
        n1=N('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=1.6; n1.inputs['Detail'].default_value=4; n1.inputs['Distortion'].default_value=1.2; L(mp.outputs[0],n1.inputs[0])
        mu=N('ShaderNodeMath',operation='MULTIPLY'); mu.inputs[1].default_value=16; L(n1.outputs[0],mu.inputs[0]); fr=N('ShaderNodeMath',operation='PINGPONG'); fr.inputs[1].default_value=1; L(mu.outputs[0],fr.inputs[0])
        mp2=N('ShaderNodeMapping'); mp2.inputs['Scale'].default_value=(1.2,55,55); L(ad.outputs[0],mp2.inputs[0]); n2=N('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=1.3; n2.inputs['Detail'].default_value=6; L(mp2.outputs[0],n2.inputs[0])
        mx=N('ShaderNodeMath',operation='MULTIPLY_ADD'); L(fr.outputs[0],mx.inputs[0]); mx.inputs[1].default_value=.42; L(n2.outputs[0],mx.inputs[2]); 
        r=ramp(N,[(.30,cols[0]),(.62,cols[1]),(.98,cols[2])]); L(mx.outputs[0],r.inputs[0])
        h=N('ShaderNodeHueSaturation'); m=N('ShaderNodeMapRange'); L(oi.outputs['Random'],m.inputs[0]); m.inputs[3].default_value=.74; m.inputs[4].default_value=1.16; L(m.outputs[0],h.inputs['Value']); L(r.outputs[0],h.inputs['Color'])
        L(h.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough; bump(nt,N,L,b,mx.outputs[0],bs,.03)
    return mat('wood'+cols[0],f)
def box(w,h,d,m,bev=.03):
    bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.scale=(w,d,h); bpy.ops.object.transform_apply(scale=True); x=o.modifiers.new('b','BEVEL'); x.width=bev; x.segments=3; dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.materials.append(m); bpy.data.objects.remove(o); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); return me
def garden(leaves,flowers,y0,n):
    for i in range(n):
        x=-13+26*(i+R(0,.9))/n; z=R(-13,-7); r=R(1.3,2.1); hh=R(.9,1.5)
        for _ in range(900):
            d=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized()*R(.75,1.02); 
            put(random.choice(leaves),(x+d.x*r,-z+d.y*r*.7,y0+r*hh*.9+d.z*r*hh),(R(-1.2,1.2),R(-1.2,1.2),R(0,6.3)),R(.8,1.5))
        k=random.choice(flowers)
        for _ in range(R(14,44).__int__()):
            d=Vector((random.gauss(0,1),-abs(random.gauss(0,1)),random.gauss(0,1)*.8+.35)).normalized()*1.06; put(k if random.random()<.8 else random.choice(flowers),(x+d.x*r,-z+d.y*r*.7,y0+r*hh*.9+d.z*r*hh),(R(.9,1.5),0,R(-.7,.7)),R(.8,1.5))
def flower(n,r,m,mc):
    v=[];f=[]
    for i in range(n):
        a=i/n*6.283; b=len(v); ca,sa=math.cos(a),math.sin(a)
        for t,w in((.12,.10),(.5,.24),(.85,.22),(1,.05)):
            v+=[(ca*r*t-sa*r*w,sa*r*t+ca*r*w,.10*r*t*t),(ca*r*t+sa*r*w,sa*r*t-ca*r*w,.10*r*t*t)]
        for k in range(3): f.append((b+k*2,b+k*2+1,b+k*2+3,b+k*2+2))
    me=mesh('fl',v,f,m); nb=len(me.vertices); return me

if name=='kinka':
    sun((2.5,5,2.8),3.6,'#fff0d6'); world('#5d9fe0','#a9d0f2','#eaf4fb','#4d6b35',.95,.7)
    W=wood(('#6f5c49','#a08a70','#c9b597'),1,.74,.55); pw=.86
    for i in range(17): put(box(9.4,.22,pw-.045,W,.03),T((i-8)*pw+.1,-.11+R(-.008,.003),1.05+R(-.03,.03)),(0,0,math.pi/2))
    put(box(14,.5,.12,W,.02),T(0,-.38,-3.72))
    g=flat('#6f9c3a',.9,.1); grid(80,80,2,20,g,lambda x,y:-3.2)
    lv=[leaf(.34,.2,flat(c,.45,.35,.45)) for c in('#5f9a34','#7fb648','#3f7a2c','#93c155','#2f6328')]
    fl=[flower(6,.24,flat(c,.6,.12,.35),None) for c in('#ff8fb0','#ffffff','#ffd24d','#c78be0','#ff6f7d')]
    garden(lv,fl,-3.2,24)
    lf=[leaf(.5,.32,flat(c,.45,.3,.45)) for c in('#7fb848','#9acb5c','#5f9a38','#b4d873')]; tk=flat('#7a6048',.9,.1)
    for x,z,h in((-9,-20,13),(10,-23,14),(1.5,-30,14),(19,-27,14),(-19,-27,15)): tree(x,z,h,tk,lf,1500,h*.34,-3.2)
elif name=='inko':
    sun((-2.5,5.5,3.2),3.9,'#fff1da'); world('#2f7fd6','#7ab8ee','#dcecf5','#a5532c',1.0,.55)
    def soil(nt,N,L,b,o):
        n=N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=.55; n.inputs['Detail'].default_value=9; tc=N('ShaderNodeTexCoord'); L(tc.outputs['Object'],n.inputs[0])
        r=ramp(N,[(.32,'#9c4422'),(.52,'#c4662f'),(.70,'#d98a4e')]); L(n.outputs[0],r.inputs[0]); L(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.95
        n2=N('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=9; n2.inputs['Detail'].default_value=8; n2.inputs['Roughness'].default_value=.7; L(tc.outputs['Object'],n2.inputs[0]); bump(nt,N,L,b,n2.outputs[0],.55,.05)
    m=mat('soil',soil)
    fn=lambda x,y:(noise.noise(Vector((x*.35,y*.35,0)))*.35+noise.noise(Vector((x*1.3,y*1.3,3)))*.05)*min(1,max(0,(math.hypot(x,y*.8)-2.2)/3))-.004
    grid(60,60,220,22,m,fn)
    rk=[rock(flat(c,.9,.3),i) for i,c in enumerate(('#b5613a','#8f4a2e','#d39a6c','#c7825a','#7f4a38'))]
    for _ in range(2600):
        x,z=R(-7,7),R(-9,4.5); s=.012+.05*random.random()**5
        if math.hypot(x,z-.7)<1.7 and s>.022: s=.014
        put(random.choice(rk),T(x,fn(x,-z)+s*.3,z),(R(0,6),R(0,6),R(0,6)),(s*R(.8,1.4),s,s*.8))
    for x,z,s in((-3.6,-2.2,.55),(4.3,-3.6,.8),(-5.2,.4,.4),(5.4,-.6,.3)): put(random.choice(rk),T(x,s*.2,z),(R(0,6),R(0,6),R(0,6)),(s*1.3,s,s*.75))
    gr=[blades(130,.95,.022,.16,1.0,flat(c,.6,.2,.35)) for c in('#d9b45c','#c79a45','#e6cb80','#a9a350')]
    for _ in range(900):
        z=-2.4-22*random.random()**1.2; x=R(-1,1)*(5-z*.75)
        if abs(x)<1.6 and z>-4: continue
        put(random.choice(gr),T(x,fn(x,-z) if z>-8 else 0,z),(0,0,R(0,6.3)),R(.55,1.35))
    for x,z in((-3.2,-.9),(3.5,-1.4),(-4.4,1.2),(4.6,.8),(-2.9,-2.6),(2.7,-3.1)): put(random.choice(gr),T(x,fn(x,-z)-.02,z),(0,0,R(0,6)),R(.6,1.0))
    lf=[leaf(.62,.14,flat(c,.5,.3,.35)) for c in('#6d8f5a','#8aa66b','#557a4a')]; tk=flat('#e6dccb',.8,.1)
    for x,z,h in((-9,-19,9),(8.5,-22,11),(-2.5,-34,10),(15,-30,12),(-19,-31,12)): tree(x,z,h,tk,lf,1300,h*.33,-.2)
elif name=='hiyoko':
    sun((-2.2,4.5,2.5),3.5,'#fff2d2'); world('#6fb2ea','#b9dcf3','#f3f8ee','#5f8a35',1.0,.5)
    def rings(nt,N,L,b,o):
        tc=N('ShaderNodeTexCoord'); s=N('ShaderNodeSeparateXYZ'); L(tc.outputs['Object'],s.inputs[0]); n=N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=.55; n.inputs['Detail'].default_value=3; L(tc.outputs['Object'],n.inputs[0])
        v=N('ShaderNodeVectorMath',operation='LENGTH'); mp=N('ShaderNodeMapping'); mp.inputs['Location'].default_value=(.5,-.35,0); mp.inputs['Scale'].default_value=(1,1.08,0); L(tc.outputs['Object'],mp.inputs[0]); L(mp.outputs[0],v.inputs[0])
        a=N('ShaderNodeMath',operation='MULTIPLY_ADD'); L(n.outputs[0],a.inputs[0]); a.inputs[1].default_value=.55; L(v.outputs['Value'],a.inputs[2])
        q=N('ShaderNodeMath',operation='MULTIPLY'); L(a.outputs[0],q.inputs[0]); q.inputs[1].default_value=13; p=N('ShaderNodeMath',operation='PINGPONG'); p.inputs[1].default_value=1; L(q.outputs[0],p.inputs[0])
        n2=N('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=26; n2.inputs['Detail'].default_value=6; L(tc.outputs['Object'],n2.inputs[0]); m=N('ShaderNodeMath',operation='MULTIPLY_ADD'); L(p.outputs[0],m.inputs[0]); m.inputs[1].default_value=.38; L(n2.outputs[0],m.inputs[2])
        at=N('ShaderNodeTexGradient',gradient_type='RADIAL'); L(mp.outputs[0],at.inputs[0]); w=N('ShaderNodeTexNoise',noise_dimensions='1D'); w.inputs['Scale'].default_value=46; w.inputs['Detail'].default_value=2; L(at.outputs[0],w.inputs['W']); cr=N('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.24; cr.color_ramp.elements[1].position=.31; L(w.outputs[0],cr.inputs[0])
        r=ramp(N,[(.30,'#a9804f'),(.60,'#cfa871'),(.92,'#e6cb9b')]); L(m.outputs[0],r.inputs[0]); mm=N('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); mm.inputs[0].default_value=.34; L(r.outputs[0],mm.inputs[6]); L(cr.outputs[0],mm.inputs[7]); L(mm.outputs[2],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.78
        h=N('ShaderNodeMath',operation='MULTIPLY_ADD'); L(cr.outputs[0],h.inputs[0]); h.inputs[1].default_value=.7; L(m.outputs[0],h.inputs[2]); bump(nt,N,L,b,h.outputs[0],.45,.03)
    rm=mat('rings',rings); bark=wood(('#3f3024','#6b5440','#8d7558'),2.2,.9,1.0)
    v=[];f=[];K=180;prof=[(0,0),(.5,0),(.9,0),(.985,-.004),(1,-.03),(1.03,-.10),(1.035,-.5),(1.09,-1.1)];rad=lambda a:3.05*(1+.05*math.sin(a*3+1)+.03*math.sin(a*5)+.012*math.sin(a*17))
    for r,h in prof:
        for j in range(K): a=j/K*6.2832; jj=(1+.012*math.sin(a*43)+.01*math.sin(a*71)) if h<-.05 else 1; v.append((math.cos(a)*rad(a)*r*1.18*jj,math.sin(a)*rad(a)*r*.86*jj,h))
    for i in range(len(prof)-1):
        for j in range(K): f.append((i*K+j,i*K+(j+1)%K,(i+1)*K+(j+1)%K,(i+1)*K+j))
    me=mesh('stump',v,f,rm); me.materials.append(bark)
    for p in me.polygons:
        if p.index>=K*4: p.material_index=1
    put(me,T(0,0,.2))
    g=flat('#5f8f2f',.9,.1); gy=-.85; grid(90,90,2,25,g,lambda x,y:gy)
    gr=[blades(60,.62,.035,.30,.8,flat(c,.5,.25,.5)) for c in('#6fae35','#8cc24a','#55932c','#a5cf5a')]
    for _ in range(5200):
        z=5-26*random.random()**1.1; x=R(-1,1)*(6.5+max(0,-z)*.75)
        if (x/3.5)**2+((z-.2)/2.55)**2<1.0: continue
        put(random.choice(gr),T(x,gy,z),(0,0,R(0,6.3)),R(.7,1.35))
    dw=flower(14,.15,flat('#ffffff',.6,.05,.3),None); bpy.ops.mesh.primitive_uv_sphere_add(radius=.05,segments=12,ring_count=8); yo=bpy.context.object; dc=yo.data; dc.materials.append(flat('#ffc21a',.7,.1)); bpy.data.objects.remove(yo); dp=flower(7,.15,flat('#ff9ec0',.6,.1,.3),None)
    for _ in range(330):
        z=R(-13,3.5); x=R(-1,1)*(6+max(0,-z)*.7)
        if (x/3.75)**2+((z-.2)/2.8)**2<1.0: continue
        h=gy+R(.5,.95); rt=(R(.2,.9),R(-.3,.3),R(-.6,.6)); s=R(.8,1.4); put(dw if random.random()<.72 else dp,T(x,h,z),rt,s); put(dc,T(x,h+.02,z),rt,(s,s,s*.6))
    lf=[leaf(.5,.32,flat(c,.45,.3,.45)) for c in('#7fb848','#9acb5c','#5f9a38','#b4d873')]; tk=flat('#7a6048',.9,.1)
    for x,z,h in((-10,-19,11),(9,-21,12),(-1.5,-31,13),(18,-28,14),(-20,-28,14),(6,-36,14)): tree(x,z,h,tk,lf,1500,h*.36,gy)
elif name=='niwatori':
    sun((-4.5,3.0,2.8),5.2,'#ffdcae',1.6); world('#5c8fd6','#c9cfe0','#ffe3b8','#8a6b4c',1.15,.7,'#ffd2ae')
    def soil(nt,N,L,b,o):
        tc=N('ShaderNodeTexCoord'); n=N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=.7; n.inputs['Detail'].default_value=9; L(tc.outputs['Object'],n.inputs[0]); r=ramp(N,[(.30,'#5e4632'),(.52,'#8a6b4b'),(.72,'#ab8b66')]); L(n.outputs[0],r.inputs[0]); L(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.95
        n2=N('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=7; n2.inputs['Detail'].default_value=9; n2.inputs['Roughness'].default_value=.72; L(tc.outputs['Object'],n2.inputs[0]); bump(nt,N,L,b,n2.outputs[0],.6,.06)
    fn=lambda x,y:(noise.noise(Vector((x*.4,y*.4,0)))*.22+noise.noise(Vector((x*1.6,y*1.6,3)))*.04)*min(1,max(0,(math.hypot(x,y*.8)-2.0)/3))-.004
    grid(70,70,200,26,mat('soil2',soil),fn)
    rk=[rock(flat(c,.9,.3),i) for i,c in enumerate(('#8c7a66','#6f6152','#a89880','#7d6a55'))]
    for _ in range(1700):
        x,z=R(-7,7),R(-9,4.5); s=.012+.045*random.random()**5
        if math.hypot(x,z-.7)<1.8 and s>.02: s=.014
        put(random.choice(rk),T(x,fn(x,-z)+s*.3,z),(R(0,6),R(0,6),R(0,6)),(s*R(.8,1.4),s,s*.8))
    st=[]
    for i,c in enumerate(('#e0bd6a','#cfa850','#f0d48c','#b8934a')):
        v=[];f=[];l=.5;B=R(-.25,.25)
        for k in range(7):
            t=k/6-.5
            for q in range(5): a=q/5*6.283; v.append((t*l,B*t*t*l*2+math.cos(a)*.009,math.sin(a)*.007))
        for k in range(6):
            for q in range(5): f.append((k*5+q,k*5+(q+1)%5,k*5+5+(q+1)%5,k*5+5+q))
        st.append(mesh('straw',v,f,flat(c,.5,.25)))
    for _ in range(2600):
        c=random.choice(((-4.2,-1.8,1.5),(4.5,-2.4,1.7),(0,0,6),(0,-3,7),(-5,2,1.2))); a=R(0,6.28); r=c[2]*math.sqrt(random.random()); x=c[0]+math.cos(a)*r; z=c[1]+math.sin(a)*r*.7
        if math.hypot(x,z-.6)<1.7 and random.random()<.86: continue
        put(random.choice(st),T(x,fn(x,-z)+R(.008,.06),z),(R(-.15,.15),R(-.12,.12),R(0,6.3)),R(.5,1.25))
    W=wood(('#4d3b2b','#7d6449','#a88a66'),1,.8,.7)
    for i in range(9):
        x=-14+i*3.5; put(box(.24,2.5,.24,W,.03),T(x,1.1,-6.2),(R(-.04,.04),R(-.04,.04),0))
    for h in(.75,1.45,2.05): 
        for i in range(8): put(box(3.7,.17,.09,W,.02),T(-12.2+i*3.5,h+R(-.03,.03),-6.05),(0,R(-.015,.015),0))
    rd=wood(('#6d1f16','#9c3324','#b84a35'),1,.8,.6); wh=flat('#f2e8d8',.8,.05)
    for i in range(18): put(box(.62,7,.1,rd,.02),T(-15.5+i*.64,3.2,-19))
    for a,b,c,d in((-10,6.6,11.8,.3),(-10,.4,11.8,.3)): put(box(c,d,.16,wh,.02),T(a,b,-18.9))
    for x in(-15.7,-4.3): put(box(.3,7,.16,wh,.02),T(x,3.2,-18.9))
    dk=flat('#1d120d',.9,0); put(box(3,4,.1,dk,.02),T(-10,1.9,-18.9)); put(box(3.3,.25,.2,wh,.02),T(-10,4.0,-18.8)); 
    for x in(-11.6,-8.4): put(box(.25,4,.2,wh,.02),T(x,1.9,-18.8))
    me=mesh('roof',[(-6.6,0,0),(6.6,0,0),(6.0,0,3.6),(-6.0,0,3.6)],[(0,1,2,3)],flat('#5c4a44',.8,0),False); put(me,T(-10,6.9,-19),(-.5,0,0))
    hb=flat('#d8b25c',.9,.12)
    for x,z,s in((6.2,-9.5,1.35),(9.3,-10.5,1.35),(7.7,-9.9,1.3)):
        bpy.ops.mesh.primitive_cylinder_add(radius=s,depth=2.2,vertices=48); o=bpy.context.object; o.rotation_euler=(math.pi/2,0,1.1+R(-.25,.25)); o.location=T(x,s-.1+(2.2 if x==7.7 else 0),z); o.data.materials.append(hb); 
    for _ in range(1500):
        x,y=R(4.6,11),R(0,4.6); put(random.choice(st),T(x,y*.9,-8.6-R(0,1)),(R(0,6),R(0,6),R(0,6)),1.2)
    lf=[leaf(.55,.36,flat(c,.5,.3,.4)) for c in('#5d7a34','#7a9440','#48662c','#a08a3c')]; tk=flat('#4d3a2c',.9,.1)
    for x,z,h in((2.5,-27,11),(15,-24,13),(9,-33,13),(-2,-36,14),(23,-32,15)): tree(x,z,h,tk,lf,1300,h*.36,-.3)
    gr=[blades(60,.5,.03,.22,.9,flat(c,.6,.25,.4)) for c in('#7d9440','#a8a552','#5f7f35')]
    for _ in range(1100):
        z=-5.6-20*random.random()**1.3; x=R(-1,1)*(7-z*.7); put(random.choice(gr),T(x,0,z),(0,0,R(0,6)),R(.7,1.5))

# カメラ（ゲームと同一）
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); C.objects.link(co); S.camera=co
P=Vector(T(0,1.55,7.2)); A=Vector(T(0,1.15,0)); co.location=P; co.rotation_euler=(A-P).to_track_quat('-Z','Y').to_euler()
S.render.engine='CYCLES'; cy=S.cycles; cy.device='CPU'; cy.samples=spp; cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.03
cy.max_bounces=5; cy.diffuse_bounces=2; cy.glossy_bounces=2; cy.transmission_bounces=2; cy.caustics_reflective=False; cy.caustics_refractive=False
S.view_settings.view_transform='Khronos PBR Neutral'; S.render.image_settings.file_format='PNG'
S.render.resolution_x=2400; S.render.resolution_y=1500; S.render.resolution_percentage=pct
cam.sensor_fit='VERTICAL'; cam.sensor_height=24; cam.lens_unit='FOV'; cam.angle=math.radians(42); cam.dof.use_dof=True; cam.dof.focus_distance=6.6; cam.dof.aperture_fstop=(cam.lens/1000)/.21
S.render.filepath=os.path.abspath(f'bg/{name}_{pct}.png'); bpy.ops.render.render(write_still=True)
if pct==100 or len(sys.argv)>4:
    e=bpy.data.cameras.new('e'); eo=bpy.data.objects.new('e',e); C.objects.link(eo); eo.location=T(0,1.0,0); eo.rotation_euler=(math.pi/2,0,math.pi/2*0); e.type='PANO'
    try: e.panorama_type='EQUIRECTANGULAR'
    except Exception: e.cycles.panorama_type='EQUIRECTANGULAR'
    for o in C.objects:
        if o.type=='LIGHT': o.visible_camera=False
    S.camera=eo; S.render.resolution_x=512; S.render.resolution_y=256; S.render.resolution_percentage=100; cy.samples=48; S.view_settings.view_transform='Standard'; S.view_settings.exposure=-.6
    S.render.filepath=os.path.abspath(f'bg/{name}_env.png'); bpy.ops.render.render(write_still=True)
