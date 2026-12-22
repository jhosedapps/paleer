"""Corta las páginas del libro de Wuffle en viñetas y lee los globos con OCR.
Uso: leer.py carpeta_paginas desde hasta salida.json   (necesita opencv y rapidocr_onnxruntime)"""
import cv2, json, sys, numpy as np
from rapidocr_onnxruntime import RapidOCR

X, Y = [(63, 431), (444, 813)], [(75, 518), (579, 1022)]

def vinetas(im):
    """El papel del fondo es crema y liso: si el hueco entre columnas es papel, la fila tiene dos viñetas."""
    papel = lambda z: z.size and z.min(axis=2).mean() > 205 and z.std() < 26
    out = []
    if not papel(im[540:560, 100:780]): return [(63, 75, 813, 1022)]
    for y0, y1 in Y:
        if papel(im[y0 + 8:y1 - 8, 100:400]) and papel(im[y0 + 8:y1 - 8, 480:780]): continue
        if papel(im[y0:y1, 434:441]): out += [(x0, y0, x1, y1) for x0, x1 in X]
        else: out.append((X[0][0], y0, X[1][1], y1))
    return out

def grupos(ls):
    """Junta renglones seguidos en un mismo globo."""
    gs = []
    for l in sorted(ls, key=lambda l: l['b'][1]):
        x0, y0, x1, y1 = l['b']; h = y1 - y0
        for g in gs:
            a = g[-1]['b']; ha = a[3] - a[1]
            solape = min(x1, a[2]) - max(x0, a[0])
            if -4 <= y0 - a[1] - ha * .5 and y0 - a[3] < h * .95 and solape > .5 * min(x1 - x0, a[2] - a[0]) and .6 < h / ha < 1.7: g.append(l); break
        else: gs.append([l])
    return gs

if __name__ == '__main__':
    ocr = RapidOCR(); res = {}
    for n in range(int(sys.argv[2]), int(sys.argv[3])):
        im = cv2.imread(f'{sys.argv[1]}/p-{n:03}.jpg')
        for k, (x0, y0, x1, y1) in enumerate(vinetas(im)):
            z = cv2.resize(im[y0:y1, x0:x1], None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
            r, _ = ocr(z); ls = []
            for q, t, c in r or []:
                q = np.array(q) / 2
                if len(t.strip()) and float(c) > .5: ls.append({'t': t, 'b': [int(q[:, 0].min()), int(q[:, 1].min()), int(q[:, 0].max()) + 1, int(q[:, 1].max()) + 1]})
            gs = [{'en': ' '.join(l['t'] for l in g), 'renglones': [l['b'] for l in g]} for g in grupos(ls)]
            gs = [g for g in gs if 'YINDE' not in g['en'].upper().replace(' ', '') and 'PITI' not in g['en'].upper()]
            res[f'{n:03}{"abcd"[k]}'] = {'caja': [x0, y0, x1, y1], 'globos': gs}
    json.dump(res, open(sys.argv[4], 'w'), ensure_ascii=False, indent=1)
