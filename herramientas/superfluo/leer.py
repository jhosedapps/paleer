"""Encuentra globos y viñetas de las páginas de Superfluous.
Uso: leer.py carpeta_originales lectura.json"""
import cv2,json,sys,numpy as np
from concurrent.futures import ThreadPoolExecutor
FILAS=[(2,334),(355,688),(708,1042)]
def carga(ori,n):
    im=cv2.imread(f'{ori}/{n:02}.png',cv2.IMREAD_UNCHANGED)
    if im.shape[2]==4:
        a=im[:,:,3:].astype(float)/255; im=(im[:,:,:3]*a+255*(1-a)).round().astype(np.uint8)
    return im
def globos(im,P=None):
    b=(im.min(axis=2)>=238).astype(np.uint8)
    if P:
        m0=np.zeros_like(b)
        for x0,y0,x1,y1 in P: m0[y0+3:y1-3,x0+3:x1-3]=1
        b*=m0
    k,l,st,_=cv2.connectedComponentsWithStats(b,connectivity=4)
    out=[]
    for i in range(1,k):
        x,y,w,h,a=st[i]
        if a<350 or w<25 or h<14 or (w>700 and h>700): continue
        m=np.zeros((h+16,w+16),np.uint8); m[8:-8,8:-8]=(l[y:y+h,x:x+w]==i)
        c=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
        cs,_=cv2.findContours(c,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
        r=np.zeros_like(c); cv2.drawContours(r,cs,-1,1,-1); r=r[8:-8,8:-8]
        z=im[y:y+h,x:x+w]; osc=(z.max(axis=2)<110)&(r>0)
        # letras: huecos pequeños y negros
        kk,_,s2,_=cv2.connectedComponentsWithStats(osc.astype(np.uint8),connectivity=8)
        let=[s for s in s2[1:] if 4<=s[3]<=44 and s[2]<=60 and s[4]>=5]
        if len(let)<4: continue
        frac=osc.sum()/r.sum()
        if frac>.33: continue
        q=np.zeros((h+40,w+40),np.uint8)
        for e in let: q[20+e[1]:20+e[1]+e[3],20+e[0]:20+e[0]+e[2]]=1
        kq,lq,sq,_=cv2.connectedComponentsWithStats(cv2.dilate(q,np.ones((15,25),np.uint8)))
        for j in range(1,kq):
            ll=[e for e in let if lq[20+e[1]+e[3]//2,20+e[0]+e[2]//2]==j]
            if len(ll)<3: continue
            t=[min(e[0] for e in ll)+x,min(e[1] for e in ll)+y,max(e[0]+e[2] for e in ll)+x,max(e[1]+e[3] for e in ll)+y]
            out.append({'c':[int(v) for v in (x,y,w,h)],'t':[int(v) for v in t],'i':i,'n':len(ll)})
    return out,l
def paneles(im):
    w=(im.min(axis=2)>=235); P=[]
    for a,b in FILAS:
        col=w[a:b].mean(axis=0)>=.985; xs=[];ini=None
        for x in range(800):
            if not col[x] and ini is None: ini=x
            if ini is not None and (col[x] or x==799):
                j=x
                while j<800 and col[j]: j+=1
                if j-x>=12 or j>=799:
                    if x-ini>60: xs.append([ini,a,min(800,x+1),b])
                    ini=None
        P+=xs
    return P
def uno(n):
    im=carga(sys.argv[1],n);p=paneles(im);g,_=globos(im,p);return n,g,p
if __name__=='__main__':
    with ThreadPoolExecutor(4) as ex: R=list(ex.map(uno,range(1,43)))
    json.dump({n:{'g':[{'t':o['t']} for o in g],'p':p} for n,g,p in R},open(sys.argv[2],'w'))
