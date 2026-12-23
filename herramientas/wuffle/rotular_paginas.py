"""Años 2 y 3 de Wuffle: páginas completas, con globos que se salen de las viñetas.
Uso: rotular_paginas.py carpeta_paginas lectura2.json textos2.txt fuente.woff salida [páginas...]
lectura2.json: {página: [[x0, y0, x1, y1] por renglón] por globo}, en píxeles de la página (la escribe leer_paginas.py).
textos2.txt: página|n=texto|n+m=texto|...   n es el globo; n+m junta dos; "n=" borra sin escribir; lo que no sale queda como está.
4:0-2 usa solo esos renglones del globo 4 (si juntó dos), y x0,y0,x1,y1 un recuadro a mano, si el OCR no lo vio."""
import cv2, json, os, sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
from concurrent.futures import ThreadPoolExecutor
import rotular as R
from leer_paginas import zona, caja, cuadros

PAG, LEC, TXT, FTE, OUT = sys.argv[1:6]
# páginas de cuatro viñetas: se cortan para leerlas más grandes
CUATRO = set(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cuatro.json'))))
E = 1.4

def tramo(m, y0, y1, cx):
    v = m[y0:y1].all(0); d = np.flatnonzero(np.diff(np.r_[0, v.astype(np.int8), 0])).reshape(-1, 2)
    if not len(d): return cx, cx
    return tuple(max(d, key=lambda t: t[1] - t[0]))

def margen(z):
    """Recorta el papel vacío de los bordes (y el número de página), para que el dibujo se vea más grande."""
    a, b = z.shape[:2]; fondo = np.median(np.concatenate([z[8:30, 8:-8].reshape(-1, 3), z[-30:-8, 8:-8].reshape(-1, 3), z[8:-8, 8:22].reshape(-1, 3), z[8:-8, -22:-8].reshape(-1, 3)]), 0)
    m = (np.abs(cv2.GaussianBlur(z, (0, 0), 2).astype(int) - fondo).max(2) > 24).astype(np.uint8)
    m[-62:-15, 25:112] = m[-62:-15, -105:-20] = 0; m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)); ys, xs = np.nonzero(m)
    q = lambda v, i: int(np.flatnonzero(np.bincount(v) >= 3)[i])
    return max(0, q(xs, 0) - 10), max(0, q(ys, 0) - 10), min(b, q(xs, -1) + 11), min(a, q(ys, -1) + 11)

def acomodar(m, txt, mayor, menor):
    """La letra más grande con la que el texto cabe dentro de la máscara m (ya en tamaño final)."""
    ys, xs = np.nonzero(m)
    if not len(ys): return None
    arr, aba, cx, cy = ys.min(), ys.max(), int(np.median(xs)), ys.mean(); pal = txt.split()
    for t in range(round(mayor), round(menor) - 1, -1):
        f = R.fuente(t); alto = round(t * 1.12); mejor = None
        if max(f.getlength(p) for p in pal) > xs.max() - xs.min(): continue
        for lim in (.62, .72, .82, .92, 1):
            for y in range(arr, max(arr + 1, aba - alto + 1), 4):
                ls, i, yy = [], 0, y
                while i < len(pal) and yy + alto <= aba + 1:
                    a, b = tramo(m, yy + round(t * .12), yy + alto - round(t * .12), cx); j = i
                    while j < len(pal) and f.getlength(' '.join(pal[i:j + 1])) <= (b - a) * (lim if j > i else 1): j += 1
                    if j == i: break
                    ls.append((' '.join(pal[i:j]), (a + b) / 2, yy + alto / 2)); i = j; yy += alto
                if i == len(pal):
                    cs = [l[1] for l in ls]; an = [f.getlength(l[0]) for l in ls]
                    nota = 1.5 * abs((y + yy) / 2 - cy) + .8 * (max(cs) - min(cs)) + .12 * (max(an) - min(an)) + 6 * len(ls) + 30 * (len(ls) > 1 and an[-1] < .3 * max(an))
                    if not mejor or nota < mejor[0]: mejor = (nota, ls)
        if mejor:
            c = np.median([l[1] for l in mejor[1]]); return t, f, [(l, c if abs(x - c) < t * .6 else x, y) for l, x, y in mejor[1]]
    return None

def globo(im, rs):
    """La máscara del globo que mejor cubre todos los renglones: prueba varias tolerancias, porque algunos son medio transparentes."""
    mejor = None
    for tol in (17, 26, 38):
        for r in rs:
            q = zona(im, r, tol)
            if not q: continue
            g = q[0]; cub = sum(g[a[1]:a[3], a[0]:a[2]].mean() for a in rs) / len(rs)
            c = max(cv2.findContours(g, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea); sol = cv2.contourArea(c) / max(1, cv2.contourArea(cv2.convexHull(c)))
            nota = cub + .5 * min(sol, .85) - .002 * tol
            if sol > .6 and (not mejor or nota > mejor[0]): mejor = (nota, q)
        if mejor and mejor[0] > 1.36: break
    return mejor and mejor[1]

def tinta(im, rs):
    p = np.concatenate([im[r[1]:r[3], r[0]:r[2]].reshape(-1, 3) for r in rs]).astype(int)
    p = p[p.sum(1).argsort()[:max(8, len(p) // 14)]]; c = np.median(p, 0)
    return tuple(int(v) for v in c[::-1]) if c.max() - c.min() > 70 else (38, 26, 24)

def renglones(gl, k):
    if ',' in k: return [[int(v) for v in k.split(',')]]
    k, _, r = k.partition(':'); a, _, b = r.partition('-')
    return gl[int(k)][int(a):int(b or a) + 1] if r else gl[int(k)]

def hacer(n, gl, tr):
    im = cv2.imread(f'{PAG}/p-{n}.jpg'); z = im.copy(); pares = []
    for ks, t in tr: pares.append((sum((renglones(gl, k) for k in ks.split('+')), []), t, ks))
    zonas = [globo(im, rs) for rs, _, _ in pares]
    cajas = [caja(rs) for rs, _, _ in pares]; lug = []
    for i, (rs, t, _) in enumerate(pares):
        if zonas[i]:
            g, col = zonas[i]; m = np.zeros(g.shape, np.uint8)
            for x0, y0, x1, y1 in rs: m[max(0, y0 - 5):y1 + 6, max(0, x0 - 7):x1 + 8] = 1
            m &= cv2.erode(g, np.ones((3, 3), np.uint8)); malo = (np.abs(im.astype(np.int16) - col.astype(np.int16)).max(2) > 7).astype(np.uint8) & m
            z[cv2.dilate(malo, np.ones((3, 3), np.uint8)) & m == 1] = col.astype(np.uint8)
            fuera = [r for r in rs if g[r[1]:r[3], r[0]:r[2]].mean() < .97]   # renglones que la máscara no cubre del todo
            if fuera: z = R.borrar(z, fuera)
            for r in fuera: g[r[1]:r[3], r[0]:r[2]] = 1
        else: z = R.borrar(z, rs)
    # si dos textos comparten globo, cada quien se queda con lo que tiene más cerca
    for i, (rs, t, _) in enumerate(pares):
        if zonas[i]:
            g = zonas[i][0].copy(); b = cajas[i]
            otros = [cajas[j] for j in range(len(pares)) if j != i and zonas[j] and zonas[j][0][(b[1] + b[3]) // 2, (b[0] + b[2]) // 2]]
            if otros:
                Y, X = np.mgrid[0:g.shape[0], 0:g.shape[1]]; d = lambda b: np.hypot(np.maximum(0, np.maximum(b[0] - X, X - b[2])), np.maximum(0, np.maximum(b[1] - Y, Y - b[3])))
                yo = d(b)
                for o in otros: g &= (yo < d(o) - 2).astype(np.uint8)
            x0, y0, x1, y1 = b; lim = np.zeros_like(g); lim[max(0, y0 - 45):y1 + 46, max(0, x0 - 60):x1 + 61] = 1; g &= lim   # sin meterse en la cola del globo
            lug.append(cv2.erode(cv2.copyMakeBorder(g, 1, 1, 1, 1, cv2.BORDER_CONSTANT), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))[1:-1, 1:-1])
        else: lug.append(R.espacio(z, rs, 45, 16))
    p = Image.fromarray(z[..., ::-1]); p = p.resize((round(p.width * E), round(p.height * E)), Image.LANCZOS); d = ImageDraw.Draw(p)
    for (rs, t, ks), l, b, zn in zip(pares, lug, cajas, zonas):
        if not t: continue
        t = t.upper(); alto = np.median([r[3] - r[1] for r in rs]) * E; mayor = min(alto * 1.02, 60 if len(t) > 14 else 90); menor = 11 * E
        if zn: s = acomodar(cv2.resize(l, p.size, interpolation=cv2.INTER_NEAREST), t, mayor, menor)
        else:
            m = np.zeros(z.shape[:2], np.uint8)
            for y, (a, c) in l[0].items(): m[y, max(0, a):max(0, c)] = 1
            s = acomodar(cv2.resize(m, p.size, interpolation=cv2.INTER_NEAREST), t, mayor, menor)
        if not s:
            m = np.zeros(z.shape[:2], np.uint8); m[max(0, b[1] - 8):b[3] + 9, max(0, b[0] - 14):b[2] + 15] = 1
            s = acomodar(cv2.resize(m, p.size, interpolation=cv2.INTER_NEAREST), t, mayor, 9 * E); print('apretado' if s else 'NO CABE', n, ks, t[:50])
            if not s: continue
        if s[0] < 15 * E: print(f'chico {s[0] / E:.0f}', n, ks, t[:60])
        c = tinta(im, rs)
        for tx, x, y in s[2]: d.text((x, y), tx, font=s[1], fill=c, anchor='mm', stroke_width=0 if zn else 3, stroke_fill=(255, 252, 244) if sum(c) < 500 else (40, 25, 20))
    if n in CUATRO:
        for k, c in enumerate(cuadros(im)): p.crop([round(v * E) for v in c]).resize([round((c[2] - c[0]) * 2), round((c[3] - c[1]) * 2)] if c[2] - c[0] < 500 else [round((c[2] - c[0]) * E), round((c[3] - c[1]) * E)], Image.LANCZOS).save(f'{OUT}/w{n}{"abcd"[k]}.webp', quality=82, method=4)
    else: p.crop([round(v * E) for v in margen(np.asarray(p.resize((z.shape[1], z.shape[0])))[..., ::-1])]).save(f'{OUT}/w{n}.webp', quality=80, method=4)

def leer_textos():
    T = {}
    for l in open(TXT, encoding='utf-8'):
        if '|' not in l or l[0] == '#': continue
        n, *r = l.rstrip('\n').split('|'); T[n] = [(a.strip(), t.strip()) for a, _, t in (x.partition('=') for x in r) if a.strip()]
    return T

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); lec = json.load(open(LEC)); T = leer_textos()
    with ThreadPoolExecutor(2) as ex: list(ex.map(lambda n: hacer(n, lec.get(n, []), T.get(n, [])), sys.argv[6:] or list(T)))
