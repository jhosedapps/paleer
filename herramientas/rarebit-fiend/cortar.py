"""Separa las páginas de Dreams of the Rarebit Fiend (Winsor McCay, 1905) en viñetas.
Uso: python -I cortar.py carpeta_jp2 carpeta_salida [página ...]   (página 02 = primera historia del escaneo)
Las viñetas salen en orden de lectura, a 1100 px de ancho: <página>v<nn>.png"""
import cv2, glob, numpy as np, sys
from concurrent.futures import ThreadPoolExecutor
# columnas de cada fila; casi todas las páginas son de 4 filas de 2
TRES = [3, 3, 3]
COLS = {**{p: TRES for p in ('05', '06', '08', '20', '23', '26', '31', '39', '40', '42', '56', '57', '61')}, '53': [3] * 4, '16': [2, 4, 2], '32': [4] * 4, '59': [3] * 4}
FILAS = {'16': [.25, .75]}   # fracciones de la página donde termina cada fila, si no son iguales

def surco(t, centro, ancho):
    """La línea casi horizontal con menos tinta cerca de `centro`: (tinta, y al inicio, y al final)."""
    h, w = t.shape; xs = np.arange(0, w, 2); mejor = (9, centro, centro)
    for d in range(-14, 15, 2):
        ys = np.round(np.arange(centro - ancho, centro + ancho)[:, None] + d * (xs / w - .5)).astype(int).clip(0, h - 1)
        s = t[ys, xs].mean(1); m = s.min(); k = np.flatnonzero(s <= m + .004); g = np.split(k, np.flatnonzero(np.diff(k) > 1) + 1); g = max(g, key=len)
        if m - .002 * min(len(g), 9) < mejor[0]: c = centro - ancho + int(g.mean()); mejor = (m - .002 * min(len(g), 9), c - d // 2, c + d // 2)
    return mejor

def pagina(a):
    n, f, sale = a; g = cv2.imread(f, 0); im = cv2.resize(g, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA); t = (im < 150).astype(np.uint8)
    _, _, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(t, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)))   # el recuadro lo dan los trazos grandes; lo demás son manchas
    st = np.array([s for s in st[1:] if s[2] > im.shape[1] * .1 and s[3] > im.shape[0] * .06])
    x, y = st[:, 0].min(), st[:, 1].min(); w, h = (st[:, 0] + st[:, 2]).max() - x, (st[:, 1] + st[:, 3]).max() - y; t = t[y:y + h, x:x + w]
    cs = COLS.get(n, [2] * 4); F = len(cs); i = 0
    fil = [surco(t, int(h * p), int(h * .035)) for p in FILAS.get(n, [k / F for k in range(1, F)])]
    for c, (_, a0, a1), (_, b0, b1) in zip(cs, [(0, 0, 0)] + fil, fil + [(0, h, h)]):
        r = t[max(a0, a1):min(b0, b1)].T; col = [surco(r, int(w * k / c), int(w * .035)) for k in range(1, c)]
        for (_, l0, l1), (_, r0, r1) in zip([(0, 0, 0)] + col, col + [(0, w, w)]):
            q = np.float32([[l0, a0 + (a1 - a0) * l0 / w], [r0, a0 + (a1 - a0) * r0 / w], [r1, b0 + (b1 - b0) * r1 / w], [l1, b0 + (b1 - b0) * l1 / w]]) + [x, y]
            W = 1100; H = round(W * (np.linalg.norm(q[3] - q[0]) + np.linalg.norm(q[2] - q[1])) / (np.linalg.norm(q[1] - q[0]) + np.linalg.norm(q[2] - q[3])))
            M = cv2.getPerspectiveTransform(np.float32(q * 4), np.float32([[0, 0], [W, 0], [W, H], [0, H]])); esc = np.linalg.norm(q[1] - q[0]) * 4 / W
            fu = cv2.GaussianBlur(g, (0, 0), max(.5, esc * .42)); cv2.imwrite(f'{sale}/{n}v{i:02d}.png', cv2.warpPerspective(fu, M, (W, H), flags=cv2.INTER_LINEAR, borderValue=255)); i += 1
    return n, i, cs, round(max(a[0] for a in fil), 3)

if __name__ == '__main__':
    fs = sorted(glob.glob(sys.argv[1] + '/*.jp2')); ps = sys.argv[3:] or [f'{i:02d}' for i in range(2, len(fs))]
    with ThreadPoolExecutor(4) as t:
        for x in t.map(pagina, [(p, fs[int(p)], sys.argv[2]) for p in ps]): print(*x)
