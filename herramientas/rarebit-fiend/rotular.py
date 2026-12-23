"""Pone el español en las viñetas que saca cortar.py. Es el rotular.py de Korosuke, ajustado a un escaneo en blanco y negro puro
donde las letras tocan el borde del globo. Uso: python -I rotular.py carpeta_vinetas fuente.woff carpeta_salida [viñeta ...]"""
import cv2, numpy as np, os, sys
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, f'{AQUI}/../korosuke')
import rotular as R
R.AQUI = AQUI
base = R.interior

def interior(tinta, x, y, cortes):
    """El globo, más los huecos de las letras que quedaron pegadas al borde."""
    g = base(tinta, x, y, cortes)
    if not g.any() or g.mean() > .5: return g
    p = 60; G = cv2.copyMakeBorder(g, p, p, p, p, cv2.BORDER_CONSTANT); T = cv2.copyMakeBorder(tinta, p, p, p, p, cv2.BORDER_CONSTANT, value=1)
    n, et, st, _ = cv2.connectedComponentsWithStats(1 - T, connectivity=4)
    cerca = cv2.dilate(G, np.ones((25, 25), np.uint8)); casco = np.zeros_like(G)
    cs = cv2.findContours(G, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]; cv2.drawContours(casco, [cv2.convexHull(np.vstack(cs))], -1, 1, -1)
    for i in np.unique(et[(cerca == 1) & (G == 0)]):   # papelitos chicos y encerrados: están entre las letras y el borde
        if i and st[i, 4] < 1500 and max(st[i, 2], st[i, 3]) < 90 and casco[et == i].mean() > .5: G[et == i] = 1
    fuera = cv2.morphologyEx(((T == 0) & (G == 0)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))   # sin las astillas que bordean las letras
    for i in np.unique(et[fuera == 1]):
        if i and st[i, 4] < 1500: fuera[et == i] = 0
    lleno = cv2.morphologyEx(cv2.copyMakeBorder(G, p, p, p, p, cv2.BORDER_CONSTANT), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (111, 111)))[p:-p, p:-p]
    lejos = cv2.distanceTransform(1 - fuera, cv2.DIST_L2, 5) > 11
    marco = np.zeros_like(G); marco[p + 14:-p - 14, p + 14:-p - 14] = 1
    G |= (lleno == 1) & lejos & (marco == 1)
    return cv2.morphologyEx(G, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))[p:-p, p:-p]

def limpiar(im, zona, tinta):
    im[zona == 1] = 254

R.interior, R.limpiar, R.restos = interior, limpiar, lambda z, t: np.zeros_like(z)

# Franjas de la fila vecina que quedaron en el corte: (arriba, abajo) en milésimas del ancho.
SOBRA = {'05v03': (0, 20), '05v04': (0, 24), '05v05': (0, 21), '06v03': (70, 0), '06v04': (73, 0), '06v05': (72, 0), '41v00': (0, 14), '41v01': (0, 14), '41v02': (0, 11), '41v04': (0, 9), '41v05': (0, 32),
         '25v02': (58, 0), '25v03': (56, 0), '39v06': (62, 0), '39v07': (62, 0), '39v08': (66, 0)}
if __name__ == '__main__':
    R.main()
    for v in SOBRA.keys() & set(sys.argv[4:] or SOBRA):
        p = f'{R.OUT}/{v}.webp'; im = R.Image.open(p).convert('RGB'); a, b = (round(t * im.width / 1000) for t in SOBRA[v])
        im.crop((0, a, im.width, im.height - b)).save(p, quality=75, method=6)
