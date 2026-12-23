# 鳴き声の切り出し。出典はREADME参照
import numpy as np,scipy.io.wavfile as w,scipy.signal as g,subprocess,json,base64,os
SR=44100;os.makedirs('voice',exist_ok=True)
def rd(f):
    r,x=w.read('rec/'+f);x=x.astype(float);x=x.mean(1) if x.ndim>1 else x;x=g.resample_poly(x,SR,r) if r!=SR else x;return x/abs(x).max()
def bp(x,lo,hi):return g.sosfiltfilt(g.butter(4,[lo,min(hi,SR/2-100)],'band',fs=SR,output='sos'),x)
def dn(x,k=1.6): # かるいノイズ除去
    f,t,Z=g.stft(x,SR,nperseg=1024,noverlap=768);m=abs(Z);n=np.percentile(m,15,axis=1,keepdims=True)*k;G=np.clip((m-n)/(m+1e-12),.02,1);_,y=g.istft(Z*G,SR,nperseg=1024,noverlap=768);return y[:len(x)]
def cut(x,a,b,fi=.004,fo=.03,tail=0):
    s=x[int(a*SR):int(b*SR)].copy();n,m=int(fi*SR),int(fo*SR);s[:n]*=np.linspace(0,1,n);s[-m:]*=np.linspace(1,0,m)**1.5;return s/(abs(s).max()+1e-9)*.9
def ev(x,lo=.12,gap=.03): # 音のある区間
    e=np.sqrt(np.convolve(x**2,np.ones(441)/441,'same'));on=e>lo*e.max();o=[];s=None;last=0
    for i in range(0,len(x),110):
        if on[i]:
            if s is None:s=i
            last=i
        elif s is not None and i-last>gap*SR:o.append((round(s/SR,3),round(last/SR,3)));s=None
    return o
V={}
G=dn(bp(rd('zf_G402.wav'),450,11000));Rr=dn(bp(rd('zf_R402.wav'),450,11000))
print('G',ev(G));print('R',ev(Rr))
C=dn(bp(rd('4-208021-A-1.wav'),180,9000),1.2);H=dn(bp(rd('4-232495-A-6.wav'),220,10000),1.2);print('H',ev(H,.1))
P=rd('3-116135-A-1.wav')[int(2.45*SR):];P=dn(bp(P/abs(P).max(),2300,7500),1.8);print('P',ev(P,.15,.02))
w.write('rec/P.wav',SR,(P/abs(P).max()*30000).astype(np.int16))
if __name__=='__main__' and os.environ.get('GO'):exec(open('voices_cut.py').read())
