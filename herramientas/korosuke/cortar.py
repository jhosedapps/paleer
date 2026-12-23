"""Separa las fotos de doble página de Korosuke (Biblioteca Nacional de Japón) en viñetas derechas.
Uso: python -I cortar.py carpeta_fotos carpeta_salida [foto ...]
Las viñetas salen en orden de lectura japonés (de derecha a izquierda y de arriba abajo): <foto><d|i><n>.png"""
import cv2, numpy as np, os, sys
FOTOS, OUT = sys.argv[1:3]
ANCHO = 1100      # ancho final de una viñeta; las de fila completa salen a 1500

def papel(im):
    """Devuelve la imagen con el papel aclarado y la máscara de lo que es papel."""
    fondo = cv2.resize(im, None, fx=.05, fy=.05, interpolation=cv2.INTER_AREA)
    tono = np.percentile(fondo.reshape(-1, 3), 80, axis=0)
    claro = np.clip(im.astype(np.float32) * (np.array([222, 242, 252]) / tono), 0, 255).astype(np.uint8)
    b, g, r = cv2.split(cv2.GaussianBlur(claro, (0, 0), 2))
    return claro, ((r > 175) & (b > 135)).astype(np.uint8)

def recta(pts):
    """Recta x = a*t + b por votación: aguanta huecos en el marco, manchas y el número de página."""
    t, x = pts[:, 0], pts[:, 1]; mejor = (0, 0, 0)
    for a in np.linspace(-.03, .03, 61):
        r = x - a * t; h, e = np.histogram(r, bins=np.arange(r.min() - 6, r.max() + 12, 6)); h = h[:-1] + h[1:] if len(h) > 1 else h
        if h.max() > mejor[0]: mejor = (h.max(), a, e[h.argmax()] + 6)
    return mejor[1:]

def marco(m):
    """Esquinas del recuadro impreso, buscando la primera tinta seguida desde cada borde."""
    H, W = m.shape; tinta = cv2.morphologyEx(1 - m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); L = {}
    for lado, t in {'izq': tinta, 'der': tinta[:, ::-1], 'arr': tinta.T, 'aba': tinta.T[:, ::-1]}.items():
        n = t.shape[0]; i = np.arange(int(n * .14), int(n * .86), 4); v = t[i]; ok = v.any(1)
        a, b = recta(np.stack([i[ok], v.argmax(1)[ok]], 1).astype(float)); largo = t.shape[1]
        L[lado] = (a, b) if lado in ('izq', 'arr') else (-a, largo - 1 - b)
    def cruce(v, h):  # x = a*y+b ; y = c*x+d
        (a, b), (c, d) = L[v], L[h]; y = (c * b + d) / (1 - a * c); return [a * y + b, y]
    return np.float32([cruce('izq', 'arr'), cruce('der', 'arr'), cruce('der', 'aba'), cruce('izq', 'aba')])

def pasillo(m, eje, centro, ancho):
    """El pasillo de papel entre dos viñetas: franja limpia con una línea de marco a cada lado."""
    v = m.mean(axis=eje); t = cv2.dilate(1 - m, np.ones((13, 1) if eje else (1, 13), np.uint8)).mean(axis=eje)
    a, b = centro - ancho, centro + ancho; mejor = None; i = a
    while i < b:
        j = i
        while j < b and v[j] > .86: j += 1
        if 12 <= j - i <= 90:
            nota = min(t[max(0, i - 16):i + 1].max(), t[j - 1:j + 16].max())
            if nota > .55 and (not mejor or nota > mejor[0]): mejor = (nota, i, j)
        i = j + 1
    return mejor and mejor[1:]

PW, PH = 2000, 3120
# páginas cuyo marco no se encuentra solo: esquinas en la foto llevada a 1400 px de ancho
MARCOS = {'16d': [[675, 112], [1148, 119.5], [1142, 852], [665.5, 850]],
          '62d': [[779.8, 114.6], [1252.6, 121.8], [1243.4, 857.6], [770.6, 845.3]],
          '62i': [[195.5, 112.6], [670.3, 113.6], [669.3, 845.3], [196.5, 843.3]],
          '63d': [[781.9, 109.5], [1252.6, 115.6], [1245.5, 850.4], [772.7, 848.4]],
          '63i': [[199.6, 113.6], [672.4, 115.6], [672.4, 845.3], [198.5, 842.3]]}
CAJAS = {'63i': [(0, 0, PW, 2005)]}   # la despedida; debajo están los datos de la editorial
def vinetas(pag, q=None):
    claro, m = papel(pag); q = marco(m) if q is None else np.float32(q)
    p = cv2.warpPerspective(claro, cv2.getPerspectiveTransform(q, np.float32([[0, 0], [PW, 0], [PW, PH], [0, PH]])), (PW, PH), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    m = papel(p)[1]; f1, f2 = pasillo(m, 1, PH // 3, 160), pasillo(m, 1, PH * 2 // 3, 160)
    cortes = [f for f in (f1, f2) if f]; cajas = []   # si falta un pasillo, hay una viñeta de dos filas de alto
    if not cortes: return p, q, None
    for y0, y1 in zip([0] + [f[1] for f in cortes], [f[0] for f in cortes] + [PH]):
        c = pasillo(m[y0 + 12:y1 - 12], 0, PW // 2, 420)
        if y1 - y0 > PH / 2: c = None
        cajas += [(c[1], y0, PW, y1), (0, y0, c[0], y1)] if c else [(0, y0, PW, y1)]
    return p, q, cajas

def main():
    for f in sys.argv[3:] or sorted(x[:-4] for x in os.listdir(FOTOS) if x.endswith('.jpg')):
        im = cv2.imread(f'{FOTOS}/{f}.jpg'); k = im.shape[1] / 1400
        # el lomo es la columna más oscura entre dos papeles; en las últimas fotos, a su derecha ya asoma la mesa gris
        base = int(600 * k); col = cv2.GaussianBlur(im[int(250 * k):int(850 * k), base:int(730 * k)], (0, 0), 6).mean(axis=(0, 2)); d = int(12 * k); z = int(40 * k)
        lomos = [x for x in range(d, len(col) - d) if col[x] == col[x - d:x + d].min() and min(col[max(0, x - z):x].max(), col[x:x + z].max()) > max(158, col[x] + 18)]
        lomo = base + (min(lomos, key=lambda x: col[x]) if lomos else int(col.argmin()))
        for lado, (a, b) in {'d': (lomo + int(12 * k), int(1215 * k)), 'i': (max(int(98 * k), lomo - int(561 * k)), lomo - int(12 * k))}.items():
            q = MARCOS.get(f + lado)
            if q: a, b = max(0, int(min(x for x, _ in q) * k) - 20), int(max(x for x, _ in q) * k) + 20
            q = q and [[x * k - a, y * k - int(68 * k)] for x, y in q]
            p, q, cajas = vinetas(im[int(68 * k):int(895 * k), a:b], q)
            cajas = CAJAS.get(f + lado, cajas)
            print(f + lado, lomo, q.astype(int).tolist(), [c[2] - c[0] for c in cajas or []])
            for n, (x0, y0, x1, y1) in enumerate(cajas or [(0, 0, PW, PH)]):
                v = p[y0:y1, x0:x1]; W = 1500 if x1 - x0 > 1500 else ANCHO
                cv2.imwrite(f'{OUT}/{f}{lado}{n}.png', cv2.resize(v, (W, round(v.shape[0] * W / v.shape[1])), interpolation=cv2.INTER_AREA))
main()
