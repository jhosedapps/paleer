"""Prepara la letra para dislexia del lector a partir de OpenDyslexic (de Abbie Gonzalez, licencia OFL).
Uso: python3 herramientas/letra-dislexia.py CARPETA   (pip install fonttools brotli)
CARPETA: los .woff2 de `npm pack @fontsource/opendyslexic`, en package/files.

La normal trae la «ó» con la tilde corrida hacia la derecha y pegada a la letra: aquí se pone en su sitio, como en la «é».
La licencia no deja usar el nombre OpenDyslexic en una versión cambiada, por eso se llama «Paleer Dislexia»."""
import sys
from pathlib import Path
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

NOMBRE, RAIZ = 'Paleer Dislexia', Path(__file__).resolve().parent.parent


def contornos(gs, g):
    p = DecomposingRecordingPen(gs); gs[g].draw(p)
    r = []
    for op in p.value:
        if op[0] == 'moveTo': r.append([])
        r[-1].append(op)
    return r


def limites(c):
    p = BoundsPen(None)
    for op, a in c: getattr(p, op)(*a)
    return p.bounds


def tilde(gs, g):  # el contorno que empieza más arriba
    return max(contornos(gs, g), key=lambda c: limites(c)[1])


for peso in ('400-normal', '400-italic', '700-normal'):
    t = TTFont(Path(sys.argv[1]) / f'opendyslexic-latin-{peso}.woff2'); gs = t.getGlyphSet(); c = t.getBestCmap()
    if peso == '400-normal':
        o, e, oa, ea = (c[ord(x)] for x in 'oeóé')
        acento, bien = tilde(gs, ea), limites(tilde(gs, ea))
        lo, le = limites(sum(contornos(gs, o), [])), limites(sum(contornos(gs, e), []))
        dx, dy = (lo[0] + lo[2] - le[0] - le[2]) / 2, lo[3] - le[3]
        if 'glyf' in t:
            from fontTools.pens.ttGlyphPen import TTGlyphPen
            pluma = TTGlyphPen(None)
        else:
            from fontTools.pens.t2CharStringPen import T2CharStringPen
            pluma = T2CharStringPen(gs[oa].width, gs)
        for cont, tr in [(k, (1, 0, 0, 1, 0, 0)) for k in contornos(gs, o)] + [(acento, (1, 0, 0, 1, dx, dy))]:
            tp = TransformPen(pluma, tr)
            for op, a in cont: getattr(tp, op)(*a)
        if 'glyf' in t: t['glyf'][oa] = pluma.glyph()
        else:
            cff = t['CFF '].cff.topDictIndex[0]; viejo = cff.CharStrings[oa]
            cff.CharStrings[oa] = pluma.getCharString(viejo.private, viejo.globalSubrs)
    for n in t['name'].names:
        if n.nameID in (1, 3, 4, 6, 16, 18, 20, 21, 25): n.string = NOMBRE.replace(' ', '') if n.nameID in (6, 20, 25) else NOMBRE
    if 'CFF ' in t:
        f = t['CFF '].cff; f.fontNames = [NOMBRE.replace(' ', '')]; d = f.topDictIndex[0]; d.FullName = d.FamilyName = NOMBRE
    t.flavor = 'woff2'; t.save(RAIZ / f'fonts/dislexia-{peso}.woff2')
    print(peso, limites(tilde(TTFont(RAIZ / f'fonts/dislexia-{peso}.woff2').getGlyphSet(), c[ord('ó')])))
