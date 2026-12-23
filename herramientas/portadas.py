"""Portadas estilo streaming: pintura de dominio público + título encima.
Uso: portadas.py catalogo.json carpeta_imagenes meta.json foco.json salida_dir fuente.ttf"""
import json, sys, os
from PIL import Image, ImageDraw, ImageFont, ImageOps

W, H = 600, 900
TTF = ''

def fuente(size, peso):
    f = ImageFont.truetype(TTF, size); f.set_variation_by_name(peso); return f

def lineas(d, txt, f, maxw):
    ws, ls, cur = txt.split(), [], ''
    for w in ws:
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=f) > maxw and cur: ls.append(cur); cur = w
        else: cur = t
    if cur: ls.append(cur)
    return ls

def componer(im, o, foco=(0.5, 0.35), recorte=None, tinte=None):
    """Portada de 600x900. recorte: [izq, arriba, der, abajo] en fracciones (quita márgenes y pies de imagen).
    tinte: [sombra, luz] en hex, para dar color a los grabados en blanco y negro."""
    im = im.convert('RGB')
    if recorte: im = im.crop(tuple(round(v * t) for v, t in zip(recorte, im.size * 2)))
    if tinte: im = ImageOps.colorize(ImageOps.autocontrast(im.convert('L'), cutoff=1), *tinte)
    fx, fy = foco
    s = max(W / im.width, H / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x = round((im.width - W) * fx); y = round((im.height - H) * fy)
    im = im.crop((x, y, x + W, y + H))
    # degradado oscuro abajo para que el título se lea
    g = Image.new('L', (1, H))
    for j in range(H):
        t = max(0, (j - H * 0.42) / (H * 0.58)); g.putpixel((0, j), int(255 * min(1, t ** 1.3) * 0.93))
    g = g.resize((W, H))
    top = Image.new('L', (1, H))
    for j in range(H):
        t = max(0, 1 - j / (H * 0.16)); top.putpixel((0, j), int(150 * t))
    top = top.resize((W, H))
    negro = Image.new('RGB', (W, H), (10, 10, 15))
    im = Image.composite(negro, im, g); im = Image.composite(negro, im, top)
    d = ImageDraw.Draw(im)
    d.text((36, 30), "Pa'leer", font=fuente(30, b'ExtraBold'), fill='white')
    d.text((36 + d.textlength("Pa'leer", font=fuente(30, b'ExtraBold')), 30), '.', font=fuente(30, b'ExtraBold'), fill=(124, 92, 255))
    tam = 76 if len(o['titulo']) < 14 else 62 if len(o['titulo']) < 24 else 50
    ft = fuente(tam, b'ExtraBold')
    ls = lineas(d, o['titulo'], ft, W - 72)
    while len(ls) > 3: tam -= 6; ft = fuente(tam, b'ExtraBold'); ls = lineas(d, o['titulo'], ft, W - 72)
    fa = fuente(28, b'Medium'); fk = fuente(20, b'SemiBold')
    ya = H - 66            # autor
    yb = ya - 22           # barrita morada
    y0 = yb - 16 - len(ls) * tam * 1.04
    d.text((36, y0 - 38), (f"CLÁSICO · {o['anio']}" if o.get('origen') == 'clasico' else o.get('clase', 'Cómic') + ' libre').upper(), font=fk, fill=(207, 198, 255))
    for i, l in enumerate(ls): d.text((34, y0 + i * tam * 1.04), l, font=ft, fill='white')
    d.rectangle([36, yb, 96, yb + 5], fill=(124, 92, 255))
    d.text((36, ya), o['autor'], font=fa, fill=(230, 228, 240))
    return im

def main():
    global TTF
    cat = json.load(open(sys.argv[1], encoding='utf-8'))
    imgdir, meta, foco, out, TTF = sys.argv[2], json.load(open(sys.argv[3], encoding='utf-8')), json.load(open(sys.argv[4])), sys.argv[5], sys.argv[6]
    for o in cat['obras']:
        k = o['id']
        src = os.path.join(imgdir, k + '.jpg')
        if not os.path.exists(src) or (k not in meta and o['tipo'] != 'comic'): continue
        im = componer(Image.open(src), o, foco.get(k, [0.5, 0.35]))
        im.save(os.path.join(out, k + '.jpg'), quality=84, progressive=True)
        o['portada'] = f"data/portadas/{k}.jpg"
        if k not in meta: print('portada', k); continue
        m = meta[k]
        o['creditoPortada'] = {'obra': m.get('titulo') or m['archivo'][5:].rsplit('.', 1)[0], 'autor': m['autor'], 'licencia': m['licencia'], 'url': m['url']}
        print('portada', k)
    json.dump(cat, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

if __name__ == '__main__': main()
