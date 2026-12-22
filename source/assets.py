import cv2,os,numpy as np
os.makedirs('assets',exist_ok=True);W=cv2.IMWRITE_WEBP_QUALITY
for n in ['hiyoko','kinka','inko','niwatori']:
    p=f'bg/{n}_80.png' if os.path.exists(f'bg/{n}_env.png') else f'bg/{n}_34.png'
    a=cv2.imread(p); cv2.imwrite(f'assets/bg_{n}.webp',a,[W,84])
    e=cv2.imread(f'bg/{n}_env.png') if os.path.exists(f'bg/{n}_env.png') else cv2.resize(a,(512,256)); cv2.imwrite(f'assets/env_{n}.webp',e,[W,92])
    cv2.imwrite(f'assets/face_{n}.webp',cv2.imread(f'out/f_{n}.png',-1),[W,88])
r=cv2.imread('bg/rod.png',-1)[2:52]; k=60; L=r[:,:k].astype(float); R=r[:,-k:].astype(float); t=np.linspace(0,1,k)[None,:,None]; m=r[:,:-k].copy(); m[:,:k]=(R*(1-t)+L*t).astype(np.uint8); cv2.imwrite('assets/rod.webp',m,[W,88])
# アイコン（ひよこ）
f=cv2.imread('out/face_hiyoko.png',-1)
for s in(192,512,180):
    c=np.zeros((512,512,3),np.float32);yy,xx=np.mgrid[0:512,0:512];d=np.hypot(xx-200,yy-150)/520;c[:]=np.stack([np.interp(d,[0,1],[232,150]),np.interp(d,[0,1],[205,170]),np.interp(d,[0,1],[150,60])],-1)
    q=cv2.resize(f[95:675,120:700],(440,440),interpolation=cv2.INTER_AREA).astype(np.float32);al=q[...,3:]/255;c[50:490,40:480]=c[50:490,40:480]*(1-al)+q[...,:3]*al
    cv2.imwrite(f'assets/icon{s}.png',cv2.resize(c.astype(np.uint8),(s,s),interpolation=cv2.INTER_AREA))
print({x:os.path.getsize('assets/'+x)//1024 for x in sorted(os.listdir('assets'))})
