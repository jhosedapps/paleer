"""Superfluous: borra el inglés, escribe el español y corta las páginas para leerlas en el celular.
Uso: rotular.py carpeta_originales lectura.json fuente.woff salida [páginas...]   (originales: NN.png de grisebouille.net/en/s01eNN)"""
import cv2, json, sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
from concurrent.futures import ProcessPoolExecutor
from textos import S, T, X, PAPEL
from leer import carga
ORI, LEC, FTE, OUT = sys.argv[1:5]
E = 2
fuente = lambda t: ImageFont.truetype(FTE, t, layout_engine=ImageFont.Layout.BASIC)
JUNTAS = {12: [[0, 1], [2, 3]], 20: [[0, 1, 2]], 29: [[0, 1], [2, 3]], 33: [[0], [1, 2], [3]], 34: [[0], [1], [2]], 38: None, 40: [[0], [1], [2, 3]]}
TITULO = 74

def partir(txt, f, w):
    ls = ['']
    for p in txt.split():
        t = (ls[-1] + ' ' + p).strip()
        if f.getlength(t) > w and ls[-1]: ls.append(p)
        else: ls[-1] = t
    return ls

def encajar(txt, w, h, mayor, menor=16, inter=1.02):
    for t in range(mayor, menor, -1):
        f = fuente(t); ls = partir(txt, f, w)
        if len(ls) * t * inter <= h and max(f.getlength(l) for l in ls) <= w:
            while w > 40:
                l2 = partir(txt, f, w - 6)
                if len(l2) != len(ls) or max(f.getlength(l) for l in l2) > w - 6: break
                w -= 6; ls = l2
            return t, f, ls

def region(im, t, pan):
    """Blanco del globo donde está el texto, con las letras rellenas."""
    x0, y0, x1, y1 = t
    b = np.zeros(im.shape[:2], np.uint8); s = np.s_[pan[1] + 3:pan[3] - 3, pan[0] + 3:pan[2] - 3]; b[s] = im[s].min(axis=2) >= 225
    k, l, st, _ = cv2.connectedComponentsWithStats(b, connectivity=4)
    z = l[y0:y1, x0:x1]; c = np.bincount(z[z > 0].ravel()).argmax()
    m = (l == c).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    r = np.zeros_like(m); cv2.drawContours(r, cs, -1, 1, -1); f = np.zeros_like(r); f[s] = r[s]
    return f

def anchos(r, t):
    """Por fila, el tramo libre alrededor del centro del texto."""
    x0, y0, x1, y1 = t; cx = (x0 + x1) // 2; fs = {}
    for y in range(max(0, y0 - 14), min(r.shape[0], y1 + 15)):
        if not r[y, cx]:
            if y0 <= y < y1: fs[y] = (x0, x1)
            continue
        a = b = cx
        while a > max(1, x0 - 34) and r[y, a - 1]: a -= 1
        while b < min(r.shape[1] - 2, x1 + 34) and r[y, b + 1]: b += 1
        fs[y] = (min(a + 6, x0) if y0 <= y < y1 and a > x0 - 6 else a + 6, max(b - 6, x1) if y0 <= y < y1 and b < x1 + 6 else b - 6)
    return fs, cx

def acomodar(txt, fs, cx, t, techo):
    pal = txt.split(); ys = sorted(fs); cy = (t[1] + t[3]) / 2; y0 = max(ys[0], techo)
    for tam in np.arange(27, 11.4, -.5):
        f = fuente(round(tam * E)); al = tam * .98
        for n in range(1, len(pal) + 1):
            for dy in (0, 3, -3, 6, -6, 9, -9, 12):
                arr = cy + dy - al * n / 2
                if arr < y0 + 1 or arr + al * n > ys[-1] - 1: continue
                sp = []
                for k in range(n):
                    s = [fs[y] for y in range(round(arr + k * al + 2), round(arr + (k + 1) * al - 1)) if y in fs]
                    if not s: break
                    sp.append((max(v[0] for v in s), min(v[1] for v in s)))
                if len(sp) < n: continue
                for lim in (.6, .7, .8, .9, 1):
                    ls, i = [], 0
                    for iz, de in sp:
                        c = cx if min(cx - iz, de - cx) > .36 * (de - iz) else (iz + de) / 2
                        w = 2 * min(c - iz, de - c); cur = ''
                        while i < len(pal) and f.getlength((cur + ' ' + pal[i]).strip()) / E <= w * (lim if cur else 1): cur = (cur + ' ' + pal[i]).strip(); i += 1
                        if not cur: break
                        ls.append((cur, c))
                    if i == len(pal) and len(ls) == n: return tam, f, ls, arr, al

def girado(p, caja, txt, f, ls, alto, col, giro, borde=None):
    w, h = (caja[2] - caja[0]) * E, (caja[3] - caja[1]) * E
    c = Image.new('RGBA', (w + 160, h + 160)); d = ImageDraw.Draw(c)
    for i, l in enumerate(ls): d.text((c.width / 2, c.height / 2 + (i + .5 - len(ls) / 2) * alto), l, font=f, fill=col, anchor='mm', stroke_width=5 if borde else 0, stroke_fill=borde)
    c = c.rotate(giro, Image.BICUBIC)
    p.paste(c, (round((caja[0] + caja[2]) / 2 * E - c.width / 2), round((caja[1] + caja[3]) / 2 * E - c.height / 2)), c)

def pagina(n):
    im = carga(ORI, n); L = json.load(open(LEC))[str(n)]; tit, G = S[n]; fin = []
    for i, txt in G.items():
        if not txt: continue
        t = T.get(n, {}).get(i, L['g'][i]['t']); pan = [p for p in L['p'] if p[1] - 2 <= (t[1] + t[3]) / 2 <= p[3] + 2 and p[0] - 4 <= (t[0] + t[2]) / 2 <= p[2] + 4][0]
        r = region(im, t, pan); x0, y0, x1, y1 = max(pan[0] + 3, t[0] - 14), max(0, t[1] - 5), min(pan[2] - 3, t[2] + 14), min(pan[3], t[3] + 7)
        techo = pan[1] + 3 if t[1] <= pan[1] + 12 else 0
        if techo:                                   # letras que tocan el marco de arriba: rellena de lado a lado
            for y in range(pan[1] + 3, t[1] + 26):
                xs = np.flatnonzero(r[y, max(pan[0] + 3, t[0] - 12):min(pan[2] - 3, t[2] + 12)])
                if len(xs) > 10: a = max(pan[0] + 3, t[0] - 12); r[y, a + xs[0]:a + xs[-1] + 1] = 1
        fs, cx = anchos(r, t); z = im[y0:y1, x0:x1]; m = r[y0:y1, x0:x1].copy()
        # también las letras que tocan el borde del globo
        neg = (z.min(axis=2) < 225).astype(np.uint8); k, l, st, _ = cv2.connectedComponentsWithStats(neg, connectivity=8)
        for j in range(1, k):
            if st[j][2] < 48 and st[j][3] < 40 and m[l == j].mean() > .3 and st[j][0] > 0 and st[j][0] + st[j][2] < z.shape[1] and st[j][1] + st[j][3] < z.shape[0]: m[l == j] = 1
        z[m > 0] = 255
        if techo:                                   # la viñeta corta el globo por arriba
            a, b = t[0] - 4, t[2] + 5; im[pan[1]:pan[1] + 2, max(a, pan[0] + 2):min(b, pan[2] - 2)] = 0; im[pan[1] + 2:pan[1] + 4, max(a, pan[0] + 2):min(b, pan[2] - 2)] = 255
            im[max(0, pan[1] - 12):pan[1], a:b] = 255
        R = acomodar(txt, fs, cx, t, techo + 2 if techo else 0)
        if not R: print('NO CABE', n, i, txt); continue
        if R[0] < 14: print(f'chico {R[0]}', n, i, txt)
        fin.append(R)
    ext = []
    for cl, c, txt, *g in X.get(n, []):
        x0, y0, x1, y1 = c = (max(0, c[0]), max(0, c[1]), min(800, c[2]), min(1092, c[3])); z = im[y0:y1, x0:x1]; col = (15, 15, 15); borde = None; giro = g[0] if g else 0
        if cl in 'cs':
            lum = z.sum(axis=2); med = np.median(z[lum >= np.percentile(lum, 50)], axis=0); z[(np.abs(z.astype(int) - med).max(axis=2) > 24)] = med
        elif cl == 'b': z[:] = 255
        elif cl == 'w': z[z.min(axis=2) < 225] = 255
        elif cl == 'h':
            b = np.pad(cv2.morphologyEx((z.min(axis=2) > 235).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)), 20); m = cv2.morphologyEx(b, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19)))[20:-20, 20:-20]; cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); m = np.zeros_like(m); cv2.drawContours(m, cs, -1, 1, -1); z[m > 0] = 255; col, borde = (225, 35, 40), (15, 15, 15)
        else:
            if cl == 'r': m = ((z[:, :, 2] > 150) & (z[:, :, 1] < 150) & (z[:, :, 0] < 150)); col = (225, 20, 20)
            elif cl == 'n':
                m = np.zeros(im.shape[:2], np.uint8); cv2.fillPoly(m, [np.array(PAPEL[n])], 1); g = cv2.dilate(((im.max(axis=2) < 135) & (m > 0)).astype(np.uint8), np.ones((3, 3), np.uint8), iterations=2) & m; im[:] = cv2.inpaint(im.copy(), g, 3, cv2.INPAINT_TELEA); m = np.zeros(z.shape[:2], bool)
            else: m = z.max(axis=2) < 105
            if cl == 'a':
                med = np.median(z.reshape(-1, 3), axis=0); m = z.astype(int).sum(axis=2) < min(330, med.sum() - 110)
            m = cv2.dilate(m.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=1); z[:] = cv2.inpaint(z.copy(), m, 3, cv2.INPAINT_TELEA)
        w, h = (x1 - x0) * E, (y1 - y0) * E
        if '|' in txt or cl == 'h':
            ls = txt.split('|') if '|' in txt else ['¡OYE!', '¡TÚ!']; ta = 260 if cl != 'n' else 52
            while max(fuente(ta).getlength(l) for l in ls) > w * .97 or len(ls) * ta * .95 > h: ta -= 1
            ext.append((c, txt, fuente(ta), ls, ta * .95, col, giro, borde)); continue
        r = encajar(txt, w - (10 if cl in 'cn' else 0), h + (8 if cl == 'a' else -4 if cl == 'c' else 0), {'a': 34, 'c': 40, 's': 46, 'n': 60, 'b': 30, 'w': 60, 'r': 40}[cl])
        if not r: print('NO CABE', n, txt); continue
        if r[0] < 24: print('chico suelto', r[0] / 2, n, txt)
        ext.append((c, txt, r[1], r[2], r[0] * 1.02, col, giro, borde))
    p = Image.fromarray(cv2.cvtColor(im, cv2.COLOR_BGR2RGB)).resize((800 * E, 1092 * E), Image.LANCZOS); d = ImageDraw.Draw(p)
    for tam, f, ls, arr, al in fin:
        for i, (l, c) in enumerate(ls): d.text((c * E, (arr + (i + .5) * al) * E), l, font=f, fill=(10, 10, 10), anchor='mm')
    for a in ext: girado(p, *a[:1], a[1], *a[2:])
    return n, tit, p, L['p']

def cortar(n, tit, p, P):
    """Viñetas angostas van juntas; las que se montan unas sobre otras, en su fila completa."""
    filas = [[q for q in P if q[1] == y] for y in (2, 355, 708)]; cajas = []
    if n == 38: cajas = [(0, 0, 800, 344), (0, 344, 800, 1043)]
    elif n == 20: cajas = [(0, 0, 800, 1043)]
    elif n in (12, 29): cajas = None
    else:
        for k, f in enumerate(filas):
            y0, y1 = f[0][1] - 2, f[0][3] + 1
            if n == 34 and k == 1: cajas.append((0, 344, 800, 1092)); continue
            if n == 34 and k == 2: continue
            if n == 40 and k == 1: cajas.append((0, 336, 800, 702)); continue
            if n == 33 and k == 2: y0 = 690
            g = []
            for v in f:
                if g and v[2] - g[0][0] > (520 if n != 33 else 340): cajas.append((g[0][0] - 2, y0, g[-1][2] + 2, y1)); g = []
                g.append(v)
            cajas.append((g[0][0] - 2, y0, g[-1][2] + 2, y1))
    if cajas is None:
        f = filas[0]; cajas = [(v[0] - 2, 0, v[2] + 2, 338) for v in f] + [(0, 353, 800, 1043)]
    for i, c in enumerate(cajas):
        c = [max(0, c[0]), max(0, c[1]), min(800, c[2]), min(1092, c[3])]; z = p.crop([v * E for v in c]); W = 1000
        ancho = max(z.width, 560); k = W / ancho; z = z.resize((round(z.width * k), round(z.height * k)), Image.LANCZOS)
        ult = i == len(cajas) - 1; firma = None
        if ult and n != 34:
            firma = p.crop((0 if n == 16 else 1000, 1043 * E, 1600, 1092 * E)); firma = firma.resize((1000, round(firma.height * 1000 / firma.width)), Image.LANCZOS) if n == 16 else firma.resize((420, round(firma.height * .7)), Image.LANCZOS)
        ar = TITULO if i == 0 else 0; b = Image.new('RGB', (W, ar + z.height + 16 + (firma.height if firma else 0) + (30 if ult else 0)), 'white')
        if ar:
            d = ImageDraw.Draw(b); d.text((W / 2, ar / 2), tit, font=fuente(44), fill=(90, 40, 110), anchor='mm')
        b.paste(z, ((W - z.width) // 2, ar))
        if firma: b.paste(firma, (W - firma.width, ar + z.height + 6))
        b.save(f'{OUT}/s{n:02}v{i:02}.webp', quality=78, method=4)

def hacer(n): cortar(*pagina(n))

if __name__ == '__main__':
    ns = [int(a) for a in sys.argv[5:]] or list(S)
    with ProcessPoolExecutor(4) as ex: list(ex.map(hacer, ns))
