"""El modelo de Pickman: borra el inglés y escribe el español en cada página.
Uso: rotular.py carpeta_paginas lectura.json fuente.woff salida [páginas...]   (páginas del PDF en gris: NNN.jpg)"""
import cv2, json, sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFont
from concurrent.futures import ProcessPoolExecutor
from textos import S
ORI, LEC, FTE, OUT = sys.argv[1:5]
L = json.load(open(LEC))
# Páginas enteras: la letra puede crecer dentro del espacio libre, para que se lea en el celular
GRANDE = {35, 37, 39, 41, 42, 43, 44, 48, 49, 50, 59, 65, 68, 69, 71, 73, 78, 87, 89, 102, 109, 111}

def borrar(m, c, inv):
    """Quita las letras (manchas que caben enteras en la caja) y deja los bordes del globo y el dibujo."""
    H, W = m.shape; mg = 64
    x0, y0, x1, y1 = max(0, c[0] - mg), max(0, c[1] - 13), min(W, c[2] + mg), min(H, c[3] + 13)
    r = m[y0:y1, x0:x1]; b = ((r > 110) if inv else (r < 110)).astype(np.uint8)
    n, l, st, _ = cv2.connectedComponentsWithStats(b, connectivity=8)
    q = np.zeros_like(b)
    for i in range(1, n):
        x, y, w, h, a = st[i]
        toca = x == 0 or y == 0 or x + w == b.shape[1] or y + h == b.shape[0]
        punto = w < 16 and h < 16
        dentro = x + w > c[0] - x0 - (60 if punto else 22) and x < c[2] - x0 + (60 if punto else 22)
        if not toca and dentro and h < 100 and w < 260: q[l == i] = 1
    q = cv2.dilate(q, np.ones((7, 7), np.uint8))
    r[q > 0] = 0 if inv else 255

def partir(pal, f, w):
    ls = ['']
    for p in pal:
        t = (ls[-1] + ' ' + p).strip()
        if ls[-1] and f.getlength(t) > w: ls.append(p)
        else: ls[-1] = t
    return ls

def pintar(ls, f, al, W, H, cx, cy):
    im = Image.new('L', (W, H)); d = ImageDraw.Draw(im); y = cy - al * len(ls) / 2 + al / 2
    for t in ls: d.text((cx, y), t, 255, font=f, anchor='mm'); y += al
    return im

def escribir(m, c, txt, inv, ang=0, gr=False):
    H, W = m.shape; mx = 200 if gr else 70
    x0, y0, x1, y1 = max(0, c[0] - mx), max(0, c[1] - mx), min(W, c[2] + mx), min(H, c[3] + mx)
    r = m[y0:y1, x0:x1]; oc = ((r > 150) if inv else (r < 200)).astype(np.uint8)
    oc = cv2.morphologyEx(oc, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); oc = cv2.dilate(oc, np.ones((15, 15), np.uint8))
    oc[:, :30 if x0 == 0 else 6] = 1; oc[:, -(30 if x1 == W else 6):] = 1
    pal = txt.replace('… ', '…\u00a0', 1).split(' ') if txt.startswith('… ') else txt.split(' ')
    bw, bh = c[2] - c[0], c[3] - c[1]; cx, cy = (c[0] + c[2]) / 2 - x0, (c[1] + c[3]) / 2 - y0
    for tol in (0, .002, .02, 1):
        for t in range(68 if gr else 50 if tol < 1 else 38, 23, -1):
            f = ImageFont.truetype(FTE, t, layout_engine=ImageFont.Layout.BASIC); al = t * 1.04; best = None
            for w in [*(bw * np.arange(.5, 2 if gr else 1.36, .05)), *([bw + 60, bw + 90] if bw < 200 else [])]:
                ls = partir(pal, f, w); an = [f.getlength(s) for s in ls]
                if max(an) > w + 1 or len(ls) * al > bh * (1.5 if gr else 1) + (40 if tol == 0 else 24): continue
                im = pintar(ls, f, al, r.shape[1], r.shape[0], cx, cy)
                if ang: im = im.rotate(ang, center=(cx, cy), resample=Image.BICUBIC)
                a = np.asarray(im); tin = (a > 100)
                if (tin & (oc > 0)).sum() > tol * max(1, tin.sum()): continue
                n = (max(an) - min(an[:-1] or an)) / max(an) + (.5 if len(ls) > 1 and an[-1] < .3 * max(an) else 0)
                if best is None or n < best[0]: best = (n, a)
            if best:
                a = best[1].astype(np.float32) / 255
                r[:] = (r * (1 - a) + (255 if inv else 0) * a).astype(np.uint8); return t, tol
    return None, 1

def pagina(p):
    m = cv2.imread(f'{ORI}/{p:03}.jpg', 0); av = []
    cs = []
    for k, v in S.get(p, {}).items():
        c, txt, ang = (L[f'{p:03}'][k], v, 0) if isinstance(k, int) else (*v, 0)[:3]
        cs.append((c, txt, ang, np.median(m[c[1]:c[3], c[0]:c[2]]) < 100, k))
    for c, _, _, inv, _ in cs: borrar(m, c, inv)
    for c, txt, ang, inv, k in cs:
        t, tol = escribir(m, c, txt, inv, ang, p in GRANDE)
        if t is None or t < 30 or tol: av.append((p, k, t, tol))
    cv2.imwrite(f'{OUT}/{p:03}.png', m); return av

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); ps = [int(x) for x in sys.argv[5:]] or [3, *range(5, 114)]
    with ProcessPoolExecutor(4) as ex:
        for a in ex.map(pagina, ps):
            for x in a: print(*x)
