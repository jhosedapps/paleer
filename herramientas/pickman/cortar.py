"""El modelo de Pickman: corta las páginas ya rotuladas en viñetas para leerlas en el celular.
Uso: cortar.py carpeta_rotulada salida"""
import cv2, sys, os, json, numpy as np
from concurrent.futures import ProcessPoolExecutor
ENT, OUT = sys.argv[1:3]
CAPS = [("¡No creas que estoy loco!", [3, 5, *range(6, 15)]), ("Algo un poco más fuerte", range(15, 24)), ("Lugares que crecieron", range(24, 36)),
        ("El callejón sin luz", range(36, 52)), ("La lección", range(52, 65)), ("El pozo del sótano", range(65, 84)),
        ("Seis tiros", [n for n in range(84, 103) if n != 100]), ("El papel del bolsillo", range(103, 114))]
CUAD = {*range(6, 24), 47, *range(52, 58), 62, 63, *range(104, 108)}
FILAS = {*range(24, 36), 46, 76, 77, 80, *range(86, 90)}
MANO = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cortes.json')))

def caja(c):
    f = np.where(c.sum(1) > 3)[0]; k = np.where(c.sum(0) > 3)[0]
    return k[0], f[0], k[-1] + 1, f[-1] + 1

def corte(v):
    """Canal entre viñetas: lo más vacío cerca de la mitad, con una línea a cada lado."""
    n = len(v); s = np.convolve(v, np.ones(7) / 7, 'same'); r = range(int(n * .36), int(n * .64))
    return max(r, key=lambda i: min(v[max(0, i - 34):i].max(), v[i:i + 34].max()) - 2 * s[i] - abs(i - n / 2) * .05)

def fila(v):
    """Banda vacía entre las dos filas."""
    n = len(v); s = np.convolve(v, np.ones(9), 'same'); a, b = int(n * .38), int(n * .62); z = s[a:b]
    i = np.where(z <= z.min() + 9)[0]; return a + int(i[len(i) // 2])

def trozos(p, m):
    H, W = m.shape
    if str(p) in MANO: return MANO[str(p)]
    if p not in CUAD and p not in FILAS: return [[0, 0, W, H]]
    fondo = np.median(m[:40]); c = (cv2.morphologyEx((np.abs(m.astype(int) - fondo) > 90).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)))
    x0, y0, x1, y1 = caja(c); y = y0 + fila(c[y0:y1, x0:x1].sum(1)); r = []
    for a, b in ((y0, y), (y, y1)):
        k = caja(c[a:b]); q = [k[0], a + k[1], k[2], a + k[3]]
        if p in CUAD and not (p == 23 and a == y):
            x = q[0] + corte(c[q[1]:q[3], q[0]:q[2]].sum(0)); r += [[q[0], q[1], x, q[3]], [x, q[1], q[2], q[3]]]
        else: r.append(q)
    g = 14
    return [[max(0, a - g), max(0, b - g), min(W, d + g), min(H, e + g)] for a, b, d, e in r]

def cap(i):
    n = 0; os.makedirs(f'{OUT}/{i + 1:02}', exist_ok=True)
    for p in CAPS[i][1]:
        m = cv2.imread(f'{ENT}/{p:03}.png', 0)
        for x0, y0, x1, y1 in trozos(p, m):
            r = m[y0:y1, x0:x1]; k = 1080 / r.shape[1]
            if k < 1: r = cv2.resize(r, (1080, round(r.shape[0] * k)), interpolation=cv2.INTER_AREA)
            n += 1; cv2.imwrite(f'{OUT}/{i + 1:02}/{n:02}.webp', r, [cv2.IMWRITE_WEBP_QUALITY, 72])
    return n

if __name__ == '__main__':
    with ProcessPoolExecutor(4) as ex: print(json.dumps([[t, n] for (t, _), n in zip(CAPS, ex.map(cap, range(8)))], ensure_ascii=False))
