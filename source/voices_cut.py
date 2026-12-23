V['hiyoko']={'happy':cut(P,.92,1.84),'call':cut(P,1.94,2.2),'angry':cut(P,.99,1.20),'sing':np.concatenate([cut(P,.27,1.90),cut(P,.92,1.84)*.9])}
V['kinka']={'happy':cut(Rr,.60,1.32),'call':cut(G,.12,.24),'angry':cut(G,1.33,1.62),'sing':cut(Rr,14.04,15.84)}
V['niwatori']={'happy':cut(H,2.14,2.87,fo=.02),'call':cut(H,.84,.925),'angry':cut(H,1.045,1.475),'sing':cut(C,.05,2.08,fo=.08)}
# セキセイインコ：声紋の特徴（2〜4kHzの速い周波数変調＋ざらつき）から合成
rs=np.random.RandomState(4);U=rs.uniform
def el(d,f0,f1,trl=0,dep=0,buzz=0,h=.18):
    n=int(d*SR);t=np.arange(n)/SR;u=t/d
    f=f0+(f1-f0)*u+300*np.sin(np.pi*u)*U(-1,1.6)+dep*np.sin(2*np.pi*trl*t+U(0,6))+np.convolve(rs.randn(n+400),np.ones(401)/401,'valid')*900
    ph=2*np.pi*np.cumsum(f)/SR;y=np.sin(ph)+h*np.sin(2*ph+.6)+h*.35*np.sin(3*ph)
    if buzz:y*=1-buzz*.5*(1+np.sin(2*np.pi*U(170,260)*t))
    a=np.clip(t/.006,0,1)*np.clip((d-t)/.018,0,1)*(1+.25*np.sin(2*np.pi*U(18,40)*t));return y*a
def harsh(d,f0):
    n=int(d*SR);t=np.arange(n)/SR;f=f0*(1+.18*np.sin(np.pi*t/d)+.05*np.sin(2*np.pi*70*t))+np.convolve(rs.randn(n+200),np.ones(201)/201,'valid')*500;ph=2*np.pi*np.cumsum(f)/SR
    y=sum(np.sin(k*ph+k)*np.exp(-((k*f0-3300)/1500)**2) for k in range(1,9))+rs.randn(n)*.25;return bp(y,900,9000)*np.clip(t/.005,0,1)*np.clip((d-t)/.03,0,1)
def seq(L):
    o=np.zeros(1)
    for gap,y in L:o=np.concatenate([o,np.zeros(int(gap*SR)),y])
    ir=rs.randn(int(.12*SR))*np.exp(-np.arange(int(.12*SR))/SR/.022);ir[0]=0;r=g.fftconvolve(o,bp(ir,600,9000));r*=.10/(abs(r).max()+1e-9)*abs(o).max();o=np.concatenate([o,np.zeros(len(r)-len(o))])+r;return o/abs(o).max()*.85
def warble(T):
    L=[];s=0
    while s<T:
        k=rs.rand();d=U(.04,.13);y=el(d,U(2100,3600),U(2000,3900),U(45,95),U(150,520),.5) if k<.55 else el(d*.7,U(2600,4200),U(1900,2800)) if k<.8 else harsh(U(.05,.09),U(820,1150))*.6
        q=U(.012,.05) if rs.rand()<.8 else U(.07,.12);L.append((q,y*U(.55,1)));s+=q+len(y)/SR
    return seq(L)
V['inko']={'happy':warble(.75),'call':seq([(0,el(.15,2700,3300,62,420,.3))]),'angry':seq([(0,harsh(.13,1050)),(.05,harsh(.17,1150))]),'sing':warble(2.1)}
J={}
for b in V:
    J[b]={}
    for k,x in V[b].items():
        r=np.sqrt((x**2).mean());x=x*min(.17/r,.95/abs(x).max());w.write('/tmp/v.wav',SR,(x*32000).astype(np.int16));f=f'voice/{b}_{k}.mp3'
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/v.wav','-ac','1','-b:a','80k',f],check=True);w.write(f'rec/v_{b}_{k}.wav',SR,(x*32000).astype(np.int16));J[b][k]=base64.b64encode(open(f,'rb').read()).decode();print(b,k,round(len(x)/SR,2),os.path.getsize(f))
json.dump(J,open('src/voices.json','w'))
