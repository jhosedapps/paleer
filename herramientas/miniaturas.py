"""Arma la copia pequeña de cada portada (data/portadas/mini/<id>.webp) para las tarjetas y listas de la app.
Solo hace las que faltan o las que cambiaron. paginas.py lo corre solo.
Uso: python3 herramientas/miniaturas.py"""
import hashlib, json
from pathlib import Path

PORTADAS = Path(__file__).resolve().parent.parent / 'data/portadas'
MINI, HUELLAS = PORTADAS / 'mini', Path(__file__).resolve().parent / 'miniaturas.json'  # huella de la portada con que se hizo cada una


def armar():
    from PIL import Image
    MINI.mkdir(exist_ok=True)
    antes = json.loads(HUELLAS.read_text()) if HUELLAS.exists() else {}
    huellas, nuevas = {}, 0
    for f in sorted(PORTADAS.glob('*.jpg')):
        h, m = hashlib.sha256(f.read_bytes()).hexdigest()[:12], MINI / f'{f.stem}.webp'
        huellas[f.stem] = h
        if m.exists() and antes.get(f.stem) == h: continue
        im = Image.open(f).convert('RGB')
        im.resize((320, round(320 * im.height / im.width)), Image.LANCZOS).save(m, quality=58, method=6)
        nuevas += 1
    HUELLAS.write_text(json.dumps(huellas, indent=0) + '\n')
    print(f'{nuevas} miniaturas nuevas, {len(huellas)} en total')
    sobran = [m.name for m in MINI.glob('*.webp') if m.stem not in huellas]
    if sobran: print('  ojo: sobran en data/portadas/mini:', ', '.join(sobran))


if __name__ == '__main__': armar()
