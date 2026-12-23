"""Años 2 y 3 de Wuffle: lee los globos de las páginas completas con OCR y junta los renglones de cada uno.
Uso: leer_paginas.py carpeta_paginas lectura2.json carpeta_ocr página...   (necesita opencv y rapidocr_onnxruntime)
carpeta_ocr guarda lo leído, para no repetir el OCR. Imprime el inglés numerado, listo para traducir."""
import cv2,json,os,sys,numpy as np

def ocr(im,_=[]):
    """Renglones de la página: [texto, x0, y0, x1, y1]."""
    if not _:
        from rapidocr_onnxruntime import RapidOCR
        _.append(RapidOCR())
    E=1.7;r,_t=_[0](cv2.resize(im,None,fx=E,fy=E,interpolation=cv2.INTER_CUBIC));ls=[]
    for q,t,c in r or []:
        q=np.array(q)/E
        if t.strip() and float(c)>.5: ls.append([t,*map(int,(q[:,0].min(),q[:,1].min(),q[:,0].max()+1,q[:,1].max()+1))])
    return ls
def caja(rs): return [min(r[0] for r in rs),min(r[1] for r in rs),max(r[2] for r in rs),max(r[3] for r in rs)]
def cuadros(im):
    """Las viñetas de las páginas de cuatro, que siempre van en el mismo sitio. Sin papel entre dos, es una sola ancha."""
    papel=lambda z:z.min(2).mean()>190 and z.std()<30
    if papel(im[100:240,100:780]): return [[55,270,820,790]]        # una sola en el centro
    if not papel(im[530:562,100:780]): return [[60,72,815,1024]]
    r=[]
    for y0,y1 in ((72,520),(574,1023)): r+=[[60,y0,431,y1],[442,y0,813,y1]] if papel(im[y0+5:y1-5,434:440]) else [[60,y0,813,y1]]
    return r
def zona(im,b,tol=17):
    """(máscara del globo, color) o None. b=[x0,y0,x1,y1]"""
    H,W=im.shape[:2];x0,y0,x1,y1=[max(0,v) for v in b];z=im[y0:y1,x0:x1].reshape(-1,3).astype(int)
    if not len(z): return None
    luz=z.sum(1);col=np.median(z[luz>=np.percentile(luz,65)],0)
    if col.min()<150 or col.sum()<560: return None
    c=(np.abs(im.astype(np.int16)-col.astype(np.int16)).max(2)<tol).astype(np.uint8)
    c=cv2.erode(c,np.ones((2,2),np.uint8))
    n,et,st,_=cv2.connectedComponentsWithStats(c,connectivity=4)
    ids,ct=np.unique(et[y0:y1,x0:x1],return_counts=True);k=[(q,i) for i,q in zip(ids,ct) if i]
    if not k: return None
    q,i=max(k);X,Y,w,h,a=st[i]
    if a<1.0*(x1-x0)*(y1-y0)*.45 or a>.16*H*W or w>.75*W or h>.45*H: return None
    m=(et==i).astype(np.uint8);cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
    g=np.zeros_like(m);cv2.drawContours(g,[max(cs,key=cv2.contourArea)],-1,1,-1)
    g=cv2.morphologyEx(g,cv2.MORPH_OPEN,np.ones((9,9),np.uint8))
    if g[y0:y1,x0:x1].mean()<.8 or a<.35*g.sum(): return None
    return g,col
def junta(ls):
    gs=[]
    for l in sorted(ls,key=lambda l:l[2]):
        x0,y0,x1,y1=l[1:5];h=y1-y0
        for g in gs[::-1]:
            a=g[-1];ha=a[4]-a[2];X0=min(r[1] for r in g);X1=max(r[3] for r in g);sol=min(x1,X1)-max(x0,X0)
            if y0-a[4]<.75*min(h,ha) and y0>a[2]-.4*ha and sol>.45*min(x1-x0,X1-X0) and .5<h/ha<2: g.append(l);break
            if abs((y0+y1)-(a[2]+a[4]))<.5*h and 0<=x0-a[3]<h*.9: g.append(l);break
        else: gs.append([l])
    return gs
def pagina(im,ls):
    ls=[l for l in ls if l[4]-l[2]>9 and l[3]-l[1]>8 and len(l[0].strip())>0]
    ls=[l for l in ls if not (l[2]>1190 and l[0].strip().isdigit()) and 'YINDEE' not in l[0].upper().replace(' ','')]
    ls=[l for i,l in enumerate(ls) if not any(o[0]==l[0] and abs(o[1]-l[1])+abs(o[2]-l[2])<30 for o in ls[:i])]
    zs=[]  # (mascara,color,[renglones])
    sin=[]
    for l in ls:
        cx,cy=(l[1]+l[3])//2,(l[2]+l[4])//2
        e=next((z for z in zs if z[0][l[2]:l[4],l[1]:l[3]].mean()>.8),None)
        if e: e[2].append(l);continue
        r=zona(im,l[1:5])
        if r is None: sin.append(l)
        else: zs.append((r[0],r[1],[l]))
    for l in sin[:]:
        e=next((z for z in zs if z[0][l[2]:l[4],l[1]:l[3]].mean()>.7),None)
        if e: e[2].append(l);sin.remove(l)
    G=[]
    for m,c,r in zs:
        js=junta(r)
        for j in js: G.append({'l':j,'z':m,'c':c,'solo':len(js)==1})
    for j in junta(sin): G.append({'l':j,'z':None,'c':None,'solo':True})
    for g in G: g['b']=[min(l[1] for l in g['l']),min(l[2] for l in g['l']),max(l[3] for l in g['l']),max(l[4] for l in g['l'])]
    # orden de lectura aproximado: por franjas
    G.sort(key=lambda g:(g['b'][1]//120,g['b'][0]))
    return G
def texto(g):
    t='';
    for l in g['l']: t=(t+' '+l[0].strip()).strip()
    return t
if __name__=='__main__':
    PAG,SAL,CAR=sys.argv[1:4];os.makedirs(CAR,exist_ok=True);lec=json.load(open(SAL)) if os.path.exists(SAL) else {}
    for n in sys.argv[4:]:
        im=cv2.imread(f'{PAG}/p-{n}.jpg');o=f'{CAR}/{n}.json'
        if not os.path.exists(o): json.dump(ocr(im),open(o,'w'))
        G=pagina(im,json.load(open(o)));lec[n]=[[l[1:5] for l in g['l']] for g in G];print(f'== {n}')
        for k,g in enumerate(G):
            t=texto(g)
            if not t.isdigit() and (len(t)>2 or g['z'] is not None): print(f"{k} {t}")
    json.dump(lec,open(SAL,'w'),separators=(',',':'))
