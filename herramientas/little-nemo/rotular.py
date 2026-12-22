"""Corta una página de Little Nemo en viñetas y pone los textos en español.
Uso: rotular.py pagina.json escaneo.jpg carpeta_salida prefijo fuente.woff
Coordenadas del JSON: página reducida a 2000 px de alto. Cada viñeta lleva `caja`, `pie` y
`globos`: [caja del globo original, caja máxima del nuevo, texto]."""
import json, sys, os
from PIL import Image, ImageDraw, ImageFont
W, CREMA, TINTA, SS = 1000, (250, 242, 222), (24, 20, 18), 2

def lineas(t, f, w):
    out = []
    for parr in t.split('\n'):
        cur = ''
        for p in parr.split():
            n = (cur + ' ' + p).strip()
            if f.getlength(n) > w and cur: out.append(cur); cur = p
            else: cur = n
        out.append(cur)
    return out

def acomodar(t, ttf, vieja, tope, mx=35, mn=22):
    """La letra más grande que cabe en `tope`; entre los anchos posibles, el que menos dibujo tapa."""
    pad = 14
    for s in range(mx, mn - 1, -1):
        f = ImageFont.truetype(ttf, s, layout_engine=ImageFont.Layout.BASIC); lh = round(s * 1.06); mejor = None
        maxw, maxh = tope[2] - tope[0], tope[3] - tope[1]
        for w in range(min(90, int(maxw)), int(maxw) + 1, 6):
            if max(f.getlength(p) for p in t.split()) > w - 2 * pad: continue
            ls = lineas(t, f, w - 2 * pad); h = len(ls) * lh + 2 * pad
            if h > maxh: continue
            bw, bh = max(w, vieja[2] - vieja[0]), max(h, vieja[3] - vieja[1])
            if mejor is None or bw * bh < mejor[0]: mejor = (bw * bh, bw, bh, ls)
        if mejor: return s, f, lh, mejor
    return None

def main(spec, scan, out, pref, ttf):
    P = json.load(open(spec, encoding='utf-8')); im = Image.open(scan).convert('RGB'); k = im.height / 2000
    os.makedirs(out, exist_ok=True); nombres = []
    for n, v in enumerate(P['vinetas']):
        x0, y0, x1, y1 = [c * k for c in v['caja']]
        e = min(W / (x1 - x0), 2.1, 1500 / (y1 - y0)) if n else W / (x1 - x0)
        a = im.crop((round(x0), round(y0), round(x1), round(y1)))
        a = a.resize((round((x1 - x0) * e), round((y1 - y0) * e)), Image.LANCZOS)
        # viñetas redondas: `solo` deja la elipse, `tapar` borra elipses [4 números] o polígonos [puntos]
        px = lambda x, y: ((x * k - x0) * e, (y * k - y0) * e)
        el = lambda q: [*px(q[0], q[1]), *px(q[2], q[3])]
        if v.get('solo'):
            m = Image.new('L', a.size, 0); ImageDraw.Draw(m).ellipse(el(v['solo']), fill=255); a = Image.composite(a, Image.new('RGB', a.size, CREMA), m)
        for q in v.get('tapar', []):
            z = ImageDraw.Draw(a); z.ellipse(el(q), fill=CREMA) if not isinstance(q[0], list) else z.polygon([px(*p) for p in q], fill=CREMA)
        A = a.resize((a.width * SS, a.height * SS), Image.BICUBIC); d = ImageDraw.Draw(A); textos = []
        al = lambda c: [(c[0] * k - x0) * e, (c[1] * k - y0) * e, (c[2] * k - x0) * e, (c[3] * k - y0) * e]
        for viejo, tope, t in v.get('globos', []):
            V, T = al(viejo), al(tope or v['caja'])
            T = [max(3, min(T[0], V[0])), max(3, min(T[1], V[1])), min(a.width - 3, max(T[2], V[2])), min(a.height - 3, max(T[3], V[3]))]
            r = acomodar(t, ttf, V, T)
            if not r: print('NO CABE', n, t); continue
            s, f, lh, (_, bw, bh, ls) = r
            if s < 28: print('letra chica', pref, n, s, t[:40])
            # crece desde el globo viejo sin salirse del tope
            cx, cy = (V[0] + V[2]) / 2, (V[1] + V[3]) / 2
            bx = min(max(T[0], cx - bw / 2), T[2] - bw); by = min(max(T[1], cy - bh / 2), T[3] - bh)
            bx = max(min(bx, V[0]), V[2] - bw); by = max(min(by, V[1]), V[3] - bh)
            px = sorted(a.crop([round(c) for c in V]).get_flattened_data(), key=sum); col = px[int(len(px) * .72)]
            col = tuple(max(c, 225 - 12 * i) for i, c in enumerate(col))
            d.rounded_rectangle([bx * SS, by * SS, (bx + bw) * SS, (by + bh) * SS], 16 * SS, fill=col, outline=TINTA, width=3 * SS)
            textos.append((bx, by, bw, bh, ls, f, lh))
        a = A.resize(a.size, Image.LANCZOS); d = ImageDraw.Draw(a)
        for bx, by, bw, bh, ls, f, lh in textos:
            y = by + (bh - len(ls) * lh) / 2 - f.size * .1
            for l in ls: d.text((bx + (bw - f.getlength(l)) / 2, y), l, font=f, fill=TINTA); y += lh
        f = ImageFont.truetype(ttf, 42, layout_engine=ImageFont.Layout.BASIC); ls = lineas(v['pie'], f, W - 90) if v.get('pie') else []
        alto = len(ls) * 47 + (44 if ls else 24)
        lado = (W - a.width) // 2; sup = 12 if n else 0
        c = Image.new('RGB', (W, sup + a.height + alto), CREMA); c.paste(a, (lado, sup)); d = ImageDraw.Draw(c); y = sup + a.height + 10
        for l in ls: d.text(((W - f.getlength(l)) / 2, y), l, font=f, fill=TINTA); y += 47
        nom = f'{pref}v{n:02d}.webp'; c.save(os.path.join(out, nom), 'WEBP', quality=80, method=4); nombres.append(nom)
    return nombres

if __name__ == '__main__': print(len(main(*sys.argv[1:])))
