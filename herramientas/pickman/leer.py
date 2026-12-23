"""Ubica los bloques de texto de las páginas de Pickman's Model.
Uso: leer.py carpeta_paginas lectura.json   (páginas NNN.jpg sacadas del PDF con pdfimages)"""
import cv2, json, sys, glob, os, numpy as np
from concurrent.futures import ProcessPoolExecutor

def letras(g):
    """Trazos negros pequeños rodeados de blanco."""
    b = (g < 120).astype(np.uint8); k, l, st, _ = cv2.connectedComponentsWithStats(b, connectivity=8)
    ok = np.zeros(k, bool); limpio = (g > 215)
    for i in range(1, k):
        x, y, w, h, a = st[i]
        if not (9 <= h <= 62 and 3 <= w <= 150 and a > 25): continue
        z = np.s_[max(0, y - 4):y + h + 4, max(0, x - 4):x + w + 4]; f = l[z] != i
        o = b[z].astype(bool) & f
        if (limpio[z] | (l[z] == i) | (cv2.dilate(b[z], np.ones((5, 5), np.uint8)) > 0)).mean() > .985: ok[i] = True
    return l, st, ok

def bloques(g):
    l, st, ok = letras(g); q = np.zeros(g.shape, np.uint8)
    for i in np.flatnonzero(ok):
        x, y, w, h, a = st[i]; q[y:y + h, x:x + w] = 1
    m = cv2.dilate(q, np.ones((25, 31), np.uint8)); k, lm, s2, _ = cv2.connectedComponentsWithStats(m)
    out = []
    ids = [i for i in np.flatnonzero(ok)]
    gr = {}
    for i in ids:
        x, y, w, h, a = st[i]; gr.setdefault(lm[y + h // 2, x + w // 2], []).append(i)
    for j, v in gr.items():
        s = st[v]; t = [int(s[:, 0].min()), int(s[:, 1].min()), int((s[:, 0] + s[:, 2]).max()), int((s[:, 1] + s[:, 3]).max())]
        if len(v) < 3: continue
        hs = s[:, 3]; z = g[t[1]:t[3], t[0]:t[2]]; tinta = (z < 120).mean(); gris = ((z > 130) & (z < 160)).mean()
        if gris > .08 or not .04 < tinta < .34 or t[3] - t[1] < 16: continue
        if np.median(hs) < 13 or np.median(hs) > 45: continue
        out.append(t)
    out.sort(key=lambda t: (t[1] // 200, t[0])); return out

def uno(f): return os.path.basename(f)[:3], bloques(cv2.imread(f, 0))
if __name__ == '__main__':
    fs = sorted(glob.glob(sys.argv[1] + '/*.jpg'))
    with ProcessPoolExecutor(4) as ex: R = dict(ex.map(uno, fs, chunksize=4))
    json.dump(R, open(sys.argv[2], 'w')); print(sum(map(len, R.values())))
