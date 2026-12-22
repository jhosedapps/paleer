"""Borra el texto en inglés de los globos y escribe el español.
Uso: rotular.py carpeta_paginas lectura.json textos.txt fuente.woff salida [viñetas...]"""
import cv2, json, sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFont
from concurrent.futures import ThreadPoolExecutor

PAG, LEC, TXT, FTE, OUT = sys.argv[1:6]
AJUSTES = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ajustes.json')))
fuente = lambda t: ImageFont.truetype(FTE, t, layout_engine=ImageFont.Layout.BASIC)

def borrar(im, rs):
    mask = np.zeros(im.shape[:2], np.uint8)
    for x0, y0, x1, y1 in rs:
        x0, y0, x1, y1 = max(0, x0 - 3), max(0, y0 - 2), x1 + 4, y1 + 3
        z = im[y0:y1, x0:x1].astype(int)
        luz = z.sum(axis=2); fondo = np.median(z[luz >= np.percentile(luz, 60)], axis=0)
        mask[y0:y1, x0:x1] |= (np.abs(z - fondo).max(axis=2) > 34).astype(np.uint8)
    mask = cv2.dilate(mask, np.ones((3, 3), np.uint8), iterations=1)
    return cv2.inpaint(im, mask, 4, cv2.INPAINT_TELEA)

def espacio(im, rs, max_x=70, max_y=26):
    """Filas libres del globo alrededor del texto borrado: {y: (izq, der)}."""
    x0, y0 = min(r[0] for r in rs), min(r[1] for r in rs); x1, y1 = max(r[2] for r in rs), max(r[3] for r in rs)
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2; H, W = im.shape[:2]
    g = im.min(axis=2).astype(int); z = g[y0:y1, x0:x1]; base = np.median(z)
    if base < 120: g = im.mean(axis=2).astype(int); base = np.median(g[y0:y1, x0:x1])   # letreros amarillos
    pared = (g < base * .66); pared[:, :3] = pared[:, -3:] = True; pared[:3] = pared[-3:] = True
    filas = {}
    def fila(y):
        a = b = cx
        while a > max(0, x0 - max_x) and not pared[y, a]: a -= 1
        while b < min(W - 1, x1 + max_x) and not pared[y, b]: b += 1
        return a + 5, b - 5
    for rango in (range(cy, max(-1, y0 - max_y), -1), range(cy + 1, min(H, y1 + max_y))):
        for y in rango:
            a, b = fila(y)
            if y0 <= y < y1:                       # dentro del texto original siempre cabe lo que había
                en = [r for r in rs if r[1] - 3 <= y < r[3] + 3]
                if en: a, b = min(a, min(r[0] for r in en)), max(b, max(r[2] for r in en))
            elif b - a < 24: break
            filas[y] = (a, b)
    return filas, cx, cy

def acomodar(txt, filas, cx, cy, tam, E):
    """Busca la letra más grande con la que el texto cabe en el globo."""
    pal = txt.split(); ys = sorted(filas)
    for t in np.arange(tam * (1.12 if E == 2 else 1.45), tam * .5, -.5):
        f = fuente(max(8, round(t * E))); alto = t * 1.12
        for n in range(1, len(pal) + 1):
            for dy in (0, 3, -3, 6, -6, 10, -10):
                arr = cy + dy - alto * n / 2; ls, i, ok = [], 0, True
                if arr < ys[0] + 2 or arr + alto * n > ys[-1] - 1: continue
                spans = []
                for k in range(n):
                    a, b = round(arr + k * alto + t * .1), round(arr + (k + 1) * alto - t * .1)
                    s = [filas[y] for y in range(a, b) if y in filas]
                    if not s: ok = False; break
                    spans.append((max(v[0] for v in s), min(v[1] for v in s)))
                if not ok: continue
                # renglones parejos: prueba con anchos cada vez menores
                mejor = None
                for lim in (.55, .65, .75, .85, 1):
                    ls, i = [], 0
                    for iz, de in spans:
                        ancho = 2 * min(cx - iz, de - cx) if min(cx - iz, de - cx) > .3 * (de - iz) else de - iz
                        c = cx if ancho < de - iz or min(cx - iz, de - cx) > .3 * (de - iz) else (iz + de) / 2
                        cur = ''
                        while i < len(pal) and f.getlength((cur + ' ' + pal[i]).strip().upper()) / E <= ancho * (lim if cur else 1): cur = (cur + ' ' + pal[i]).strip(); i += 1
                        if not cur: break
                        ls.append((cur.upper(), c))
                    if i == len(pal) and len(ls) == n: mejor = ls; break
                if mejor: return t, f, mejor, arr, alto
    return None

def hacer(k, v, tr, im):
    aj = AJUSTES.get(k, {}); x0, y0, x1, y1 = aj.get('caja', v['caja'])
    dx, dy = v['caja'][0] - x0, v['caja'][1] - y0; z = im[y0:y1, x0:x1].copy()
    E = 2 if x1 - x0 < 500 else 1.5
    gl = [[[r[0] + dx, r[1] + dy, r[2] + dx, r[3] + dy] for r in g['renglones']] for g in v['globos']]
    pares = [(aj.get(f'r{i}', gl[i] if i < len(gl) else None), t) for i, t in enumerate(tr) if t != '-'] + [(r, t) for r, t in aj.get('mas', [])]
    todos = []
    for rs, t in pares: z = borrar(z, rs)
    for r in aj.get('borrar', []): z = borrar(z, [r])
    lugares = [espacio(z, rs) for rs, _ in pares]
    im2 = Image.fromarray(cv2.cvtColor(z, cv2.COLOR_BGR2RGB)); orig = Image.fromarray(cv2.cvtColor(im[y0:y1, x0:x1], cv2.COLOR_BGR2RGB))
    im2 = im2.resize((round(im2.width * E), round(im2.height * E)), Image.LANCZOS); d = ImageDraw.Draw(im2)
    for (rs, t), (filas, cx, cy) in zip(pares, lugares):
        tam = np.median([r[3] - r[1] for r in rs]) * aj.get('escala', .92)
        r = acomodar(t, filas, cx, cy, tam, E)
        if not r: print('NO CABE', k, t); continue
        tt, f, ls, arr, alto = r
        if tt < tam * .68: print(f'chico {tt/tam:.2f}', k, t)
        a = np.array(orig.crop((rs[0][0], rs[0][1], rs[0][2], rs[0][3]))).reshape(-1, 3); osc = a[a.sum(axis=1).argsort()[:max(5, len(a) // 25)]]
        col = tuple(int(c) for c in np.median(osc, axis=0))
        for i, (l, c) in enumerate(ls):
            d.text((c * E, (arr + (i + .5) * alto) * E), l, font=f, fill=col, anchor='mm')
    if aj.get('pie'):
        f = fuente(30); b = Image.new('RGB', (im2.width, im2.height + 60), (250, 244, 226)); b.paste(im2, (0, 0))
        ImageDraw.Draw(b).text((b.width / 2, im2.height + 30), aj['pie'], font=f, fill=(70, 40, 25), anchor='mm'); im2 = b
    m = Image.new('RGB', (im2.width, im2.height + round(im2.width * .02)), (250, 244, 226)); m.paste(im2, (0, 0))   # aire entre viñetas
    m.save(f'{OUT}/w{k}.webp', quality=82, method=4)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); lec = json.load(open(LEC))
    tr = {l.split('|')[0]: l.strip().split('|')[1:] for l in open(TXT, encoding='utf-8') if '|' in l and l[0] != '#'}
    ks = sys.argv[6:] or [k for k in sorted(lec) if not AJUSTES.get(k, {}).get('fuera')]
    def pag(k): hacer(k, lec[k], tr.get(k, []), cv2.imread(f'{PAG}/p-{k[:3]}.jpg'))
    with ThreadPoolExecutor(4) as ex: list(ex.map(pag, ks))
    print(len(ks))
