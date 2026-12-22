"""Corta páginas de Krazy Kat (microfilme en blanco y negro) en viñetas y cambia el texto al español.
Uso: rotular.py carpeta_paginas fuente.woff salida [fechas...]
Las coordenadas de textos.json son de la página recortada y escalada a 1800 px de ancho.
Cada globo es [caja del texto viejo, texto] y se tapa con uno nuevo; con un 1 al final es un letrero sin globo."""
import json, sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
AQUI = os.path.dirname(os.path.abspath(__file__))
PAG, FTE, OUT = sys.argv[1:4]
ANCHO = 1000
fuente = lambda t: ImageFont.truetype(FTE, t, layout_engine=ImageFont.Layout.BASIC)

def partir(txt, f, w):
    ls = ['']
    for p in txt.split():
        t = (ls[-1] + ' ' + p).strip()
        if f.getlength(t) > w and ls[-1]: ls.append(p)
        else: ls[-1] = t
    return ls

def encajar(txt, w, h, mayor):
    for t in range(mayor, 15, -1):
        f = fuente(t); ls = partir(txt, f, w)
        if len(ls) * t * 1.04 <= h and max(f.getlength(l) for l in ls) <= w:
            while w > 40 and len(partir(txt, f, w - 6)) == len(ls) and max(f.getlength(l) for l in partir(txt, f, w - 6)) <= w - 6: w -= 6   # renglones parejos
            return t, f, partir(txt, f, w)

def globo(p, d, r, txt, letrero):
    m = 2 if letrero else 13
    x0, y0, x1, y1 = r[0] - m * p.k, r[1] - m * p.k, r[2] + m * p.k, r[3] + m * p.k
    if not letrero: x0, y0, x1, y1 = max(x0, 3), max(y0, 3), min(x1, p.width - 4), min(y1, p.height - 4)
    if letrero: d.rectangle([x0, y0, x1, y1], fill=255)
    else: d.rounded_rectangle([x0, y0, x1, y1], radius=round(15 * p.k), fill=255, outline=15, width=4)
    aire = 0 if letrero else 9
    s = encajar(txt, x1 - x0 - 2 * aire, y1 - y0 - 1.2 * aire, 52)
    if not s: print('NO CABE', p.donde, txt); return
    t, f, ls = s
    if t < 27: print('chico', t, p.donde, txt)
    for i, l in enumerate(ls): d.text(((x0 + x1) / 2, (y0 + y1) / 2 + (i + .5 - len(ls) / 2) * t * 1.04), l, font=f, fill=10, anchor='mm')

def pie(im, txt):
    f = fuente(46); ls = partir(txt, f, ANCHO - 90)
    b = Image.new('L', (ANCHO, im.height + 34 + 54 * len(ls)), 255); b.paste(im, (0, 0)); d = ImageDraw.Draw(b)
    for i, l in enumerate(ls): d.text((ANCHO / 2, im.height + 14 + 54 * (i + .5)), l, font=f, fill=15, anchor='mm')
    return b

for dia, pg in json.load(open(f'{AQUI}/textos.json')).items():
    if sys.argv[4:] and dia not in sys.argv[4:]: continue
    im = Image.open(f'{PAG}/{dia}.jpg').convert('L'); K = im.width / 1800
    im = im.point(lambda v: max(0, min(255, (v - 60) * 255 // 130)))          # papel blanco y tinta negra
    for n, v in enumerate(pg['vinetas']):
        c = v['caja']; k = ANCHO / (c[2] - c[0]); p = im.crop([round(a * K) for a in c]).resize((ANCHO, round((c[3] - c[1]) * k)), Image.LANCZOS)
        p.k, p.donde = k, f'{dia} v{n}'; d = ImageDraw.Draw(p)
        rel = lambda r: [(r[0] - c[0]) * k, (r[1] - c[1]) * k, (r[2] - c[0]) * k, (r[3] - c[1]) * k]
        for r in v.get('borrar', []): d.rectangle(rel(r), fill=255)
        for r, t, *l in v.get('globos', []): globo(p, d, rel(r), t, bool(l))
        if v.get('pie'): p = pie(p, v['pie'])
        b = Image.new('L', (ANCHO, p.height + 26), 255); b.paste(p, (0, 0))
        b.save(f'{OUT}/k{dia.replace("-", "")}v{n:02}.webp', quality=74, method=4)
