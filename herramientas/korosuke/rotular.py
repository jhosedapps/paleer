"""Pone el español en las viñetas que saca cortar.py: borra el japonés de cada globo y escribe siguiendo su forma.
Uso: python -I rotular.py carpeta_vinetas fuente.woff carpeta_salida [viñeta ...]
textos.json: {viñeta: [[x, y, "texto"], ...]}. (x, y) es un punto de papel limpio dentro del globo, en milésimas del ancho.
Con cuatro números [x0, y0, x1, y1, "texto"] se borra y rotula ese recuadro (letras sueltas, sin globo).
Opciones en un dict al final: "corte" [[x0, y0, x1, y1], ...] cierra a mano un globo abierto; "ovalo" [x0, y0, x1, y1] lo encierra en un óvalo; "borra" limpia antes esos recuadros; "max" limita la letra; "titulo" escribe con borde sin borrar nada."""
import cv2, json, numpy as np, os, sys
from PIL import Image, ImageDraw, ImageFont
AQUI = os.path.dirname(os.path.abspath(__file__))
VIN, FTE, OUT = sys.argv[1:4]
AZUL, NEGRO = (58, 54, 112), (46, 40, 46)   # tintas del libro: unos pliegos van en azul y otros en negro

def entintar(im):
    """Máscara de tinta: lo oscuro o rojo, y además lo que es más oscuro que el papel de al lado (líneas finas en azul claro)."""
    b, g, r = cv2.split(cv2.GaussianBlur(im, (0, 0), 1.4)); chica = cv2.resize(r, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA)
    papel = cv2.resize(cv2.medianBlur(chica, 15), r.shape[::-1])
    return ((r < 178) | (b < 118) | (r.astype(int) - b > 66) | (r.astype(int) < papel.astype(int) - 24)).astype(np.uint8)

def macizo(g):
    """Qué tan parecido a un globo es la zona: 1 si no tiene entrantes."""
    c = max(cv2.findContours(g, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)
    return cv2.contourArea(c) / max(1, cv2.contourArea(cv2.convexHull(c)))

def interior(tinta, x, y, cortes):
    """Máscara del globo que contiene (x, y), con las letras incluidas. Si se sale por un hueco del trazo, prueba cerrándolo más."""
    mejor = (-1, np.zeros_like(tinta))
    for cierre in range(3, 15, 2):
        g = relleno(tinta, x, y, cortes, cierre)
        if not g.any(): continue
        nota = macizo(g) - (g.mean() > .5) - .04 * (cierre > 3)
        if nota > mejor[0] + .02: mejor = (nota, g)
        if nota > .74: break
    return mejor[1]

def relleno(tinta, x, y, cortes, cierre):
    h, w = tinta.shape; t = cv2.dilate(tinta, np.ones((cierre, cierre), np.uint8)); t[[0, 1, -2, -1]] = 1; t[:, [0, 1, -2, -1]] = 1
    for a in cortes: cv2.line(t, a[:2], a[2:], 1, 4)
    n, et, st, _ = cv2.connectedComponentsWithStats(1 - t, connectivity=4)   # el papel más cercano que no sea el hueco de una letra
    bueno = st[:, 4] > 3500; bueno[0] = False; R = 90; y0, x0 = max(0, y - R), max(0, x - R)
    ys, xs = np.nonzero(bueno[et[y0:y + R, x0:x + R]])
    if not len(ys): return np.zeros_like(t)
    p = ((ys + y0 - y) ** 2 + (xs + x0 - x) ** 2).argmin(); y, x = int(ys[p]) + y0, int(xs[p]) + x0
    f = t.copy(); cv2.floodFill(f, None, (x, y), 2); z = (f == 2).astype(np.uint8)
    cs, _ = cv2.findContours(z, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    g = np.zeros_like(z); cv2.drawContours(g, [max(cs, key=cv2.contourArea)], -1, 1, -1)
    return cv2.dilate(g, np.ones((cierre - 2, cierre - 2), np.uint8))

def restos(zona, tinta):
    """Trazos de letra pegados al borde del globo: tinta metida en una muesca angosta y lejos del papel de afuera."""
    lleno = cv2.morphologyEx(cv2.copyMakeBorder(zona, 40, 40, 40, 40, cv2.BORDER_REPLICATE), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (47, 47)))[40:-40, 40:-40]
    fuera = ((tinta == 0) & (lleno == 0)).astype(np.uint8); lejos = cv2.distanceTransform(1 - fuera, cv2.DIST_L2, 5) > 15
    r = ((lleno == 1) & (zona == 0) & (tinta == 1) & lejos).astype(np.uint8)
    return cv2.morphologyEx(r, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))

def ovalo(c):
    """Cortes en forma de óvalo dentro de un recuadro, para globos que no cierran."""
    if not c: return []
    p = cv2.ellipse2Poly(((c[0] + c[2]) // 2, (c[1] + c[3]) // 2), ((c[2] - c[0]) // 2, (c[3] - c[1]) // 2), 0, 0, 360, 10).tolist()
    return [[*a, *b] for a, b in zip(p, p[1:])]

def limpiar(im, zona, tinta):
    """Cambia la tinta de la zona por papel del mismo tono y grano."""
    mal = cv2.dilate(tinta, np.ones((13, 13), np.uint8)) & zona; bien = ((mal == 0) & (zona == 1)).astype(np.float32)
    ys, xs = np.nonzero(zona); s = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; a, b = im[s].astype(np.float32), bien[s]
    peso = cv2.GaussianBlur(b, (0, 0), 25) + 1e-4; tono = cv2.GaussianBlur(a * b[..., None], (0, 0), 25) / peso[..., None]
    medio = a[b > 0].mean(0) if (b > 0).any() else np.array([222, 242, 252]); p = np.clip(peso * 20, 0, 1)[..., None]; tono = tono * p + medio * (1 - p)
    grano = cv2.GaussianBlur(np.random.default_rng(7).normal(0, 1, b.shape).astype(np.float32), (0, 0), 1.6) * 14
    borde = cv2.GaussianBlur(mal[s].astype(np.float32), (0, 0), 1.5)[..., None]
    im[s] = np.clip(a * (1 - borde) + (tono + grano[..., None]) * borde, 0, 255).astype(np.uint8)

def tramo(m, y0, y1, cx):
    """Ancho libre más grande entre las filas y0 e y1."""
    v = m[y0:y1].all(0); d = np.flatnonzero(np.diff(np.r_[0, v.astype(np.int8), 0])).reshape(-1, 2)
    return tuple(max(d, key=lambda t: t[1] - t[0])) if len(d) else (cx, cx)

def acomodar(m, txt, mayor):
    ys, xs = np.nonzero(m); arr, aba, cx = ys.min(), ys.max(), int(np.median(xs)); cy = ys.mean(); pal = txt.split()
    for t in range(mayor, 17, -1):
        f = ImageFont.truetype(FTE, t, layout_engine=ImageFont.Layout.BASIC); alto = round(t * 1.0); mejor = None
        if max(f.getlength(p) for p in pal) > xs.max() - xs.min(): continue
        for y in range(arr, aba - alto + 1, 6):
            ls, i, yy = [], 0, y
            while i < len(pal) and yy + alto <= aba:
                a, b = tramo(m, yy, yy + alto, cx); j = i
                while j < len(pal) and f.getlength(' '.join(pal[i:j + 1])) <= b - a: j += 1
                if j == i: break
                ls.append((' '.join(pal[i:j]), (a + b) / 2, yy + alto / 2, b - a)); i = j; yy += alto
            if i == len(pal):
                cs = [l[1] for l in ls]; nota = abs((y + yy) / 2 - cy) + 12 * len(ls) + .6 * (max(cs) - min(cs)) + 25 * (len(ls) > 1 and len(ls[-1][0]) < 4)
                if not mejor or nota < mejor[0]: mejor = (nota, ls)
        if mejor: return t, f, mejor[1]
    return None

def main():
    datos = json.load(open(f'{AQUI}/textos.json'))
    for v in sys.argv[4:] or datos:
        im = cv2.imread(f'{VIN}/{v}.png'); h, w = im.shape[:2]; k = w / 1000; ancha = w > 1200
        tinta = entintar(im); poner, girados = [], []; tono = AZUL if ((im[..., 0].astype(int) - im[..., 2]) > 35).mean() > .02 else NEGRO
        E = lambda c: [round(a * k) for a in c]
        for e in datos[v]:   # primero los recuadros sueltos, que pueden partir un globo
            for x in (e[-1].get('borra', []) if isinstance(e[-1], dict) else []):
                x = E(x); z = np.zeros((h, w), np.uint8); z[max(0, x[1]):x[3], max(0, x[0]):x[2]] = 1; limpiar(im, z, tinta); tinta[z == 1] = 0
        for e in datos[v]:
            op = e[-1] if isinstance(e[-1], dict) else {}; n = e.index(next(a for a in e if isinstance(a, str))); c = E(e[:n]); txt = e[n]
            if op.get('titulo'):   # letras claras con borde, encima del dibujo
                m = np.zeros((h, w), np.uint8); m[c[1]:c[3], c[0]:c[2]] = 1; poner.append((acomodar(m, txt, 200), (253, 240, 214), 9)); continue
            if op.get('placa'):   # letrero oscuro con letras claras: se tapa con su color de fondo
                r = im[c[1]:c[3], c[0]:c[2]]; g = cv2.GaussianBlur(np.random.default_rng(7).normal(0, 1, r.shape[:2]).astype(np.float32), (0, 0), 1.6) * 14
                r[:] = np.clip(np.median(r.reshape(-1, 3), 0) + g[..., None], 0, 255).astype(np.uint8)
                m = np.zeros((h, w), np.uint8); m[c[1]:c[3], c[0]:c[2]] = 1; poner.append((acomodar(m, txt, op.get('max', 84)), (253, 240, 214), 0)); continue
            if n == 4: zona = np.zeros((h, w), np.uint8); zona[max(0, c[1]):c[3], max(0, c[0]):c[2]] = 1; mar = 3
            else: zona = interior(tinta, c[0], c[1], [E(a) for a in op.get('corte', [])] + ovalo(E(op['ovalo']) if 'ovalo' in op else [])); mar = 23
            if not zona.any(): print('SIN GLOBO', v, txt); continue
            if n == 2:
                r = cv2.dilate(restos(zona, tinta), np.ones((9, 9), np.uint8))
                if r.any(): limpiar(im, r & ~cv2.erode(1 - zona, np.ones((41, 41), np.uint8)), r); zona |= cv2.erode(r, np.ones((5, 5), np.uint8))
            if zona.mean() > .5: print('GLOBO ABIERTO', v, txt)
            limpiar(im, cv2.erode(zona, np.ones((5, 5), np.uint8)) if n == 2 else zona, tinta)
            if not txt: continue
            if 'giro' in op:   # letrero inclinado: [grados, centro x, centro y, tamaño]
                g, *r = op['giro']; r = E(r); f = ImageFont.truetype(FTE, r[2], layout_engine=ImageFont.Layout.BASIC); girados.append((txt, f, g, r, tono)); continue
            m = cv2.erode(cv2.copyMakeBorder(zona, 1, 1, 1, 1, cv2.BORDER_CONSTANT), np.ones((mar, mar), np.uint8))[1:-1, 1:-1]
            s = m.any() and acomodar(m, txt, op.get('max', 84 if ancha else 74))
            if not s: print('NO CABE', v, txt); continue
            if s[0] < (48 if ancha else 38): print('chico', s[0], v, txt)
            poner.append((s, tono, 0))
        p = Image.fromarray(im[..., ::-1].copy()); d = ImageDraw.Draw(p)
        for (t, f, ls), color, borde in poner:
            for l, x, y, _ in ls: d.text((x, y), l, font=f, fill=color, anchor='mm', stroke_width=borde, stroke_fill=AZUL)
        for txt, f, g, (x, y, t), color in girados:
            l = Image.new('RGBA', (w, w), color + (0,)); ImageDraw.Draw(l).text((w / 2, w / 2), txt, font=f, fill=color + (255,), anchor='mm')
            l = l.rotate(-g, Image.BICUBIC); p.paste(l, (x - w // 2, y - w // 2), l)
        p.resize((round(w * .82), round(h * .82)), Image.LANCZOS).save(f'{OUT}/{v}.webp', quality=66, method=6)   # el grano del papel pesa mucho
if __name__ == '__main__': main()
