"""Arma los sonidos de «Ambiente» (js/ambiente.js) para que se repitan sin que se note.
Uso: python3 herramientas/sonidos.py CARPETA   (necesita ffmpeg y numpy)
CARPETA: los originales de Wikimedia Commons, con el nombre que dice ORIGEN. Solo entran sonidos de dominio público, CC0
o CC BY (esta última, con el autor en Créditos): la app lleva anuncios, así que nada de «no comercial».

El final se funde con el comienzo y a cada lado se deja un poco de la vuelta: el MP3 agrega un silencio al inicio, y con
ese margen el corte cae siempre dentro del sonido. js/ambiente.js repite desde MARGEN hasta MARGEN + `dura`."""
import subprocess, sys
from pathlib import Path
import numpy as np

HZ, CRUCE, MARGEN = 44100, 3, .25
ORIGEN = {  # archivo en Commons, desde, hasta (segundos), volumen (dB, RMS), autor y licencia
    'lluvia': ('Rain_(1).ogg', 3, 43, -21, 'ezwa, dominio público'),
    'fuego': ('Campfire_sound_ambience.ogg', 8, 46, -26, 'Glaneur de sons, CC BY 3.0'),
    'bosque': ('Dawnchorus-uk.ogg', 0, 0, -24, 'Silas S. Brown, dominio público'),
}
SALE = Path(__file__).resolve().parent.parent / 'data/sonidos'


def leer(f):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-af', 'highpass=f=70', '-ac', '1', '-ar', str(HZ), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).astype(float)


SALE.mkdir(exist_ok=True)
for n, (f, a, b, db, _) in ORIGEN.items():
    if len(sys.argv) > 2 and n not in sys.argv[2:]: continue
    x = leer(Path(sys.argv[1]) / f)[int(a * HZ):int(b * HZ)]
    c = CRUCE * HZ; t = np.linspace(0, np.pi / 2, c)
    y = x[:-c].copy(); y[:c] = x[:c] * np.sin(t) + x[-c:] * np.cos(t)  # el final entra bajito sobre el comienzo
    y *= 10 ** (db / 20) / np.sqrt((y ** 2).mean())
    y = np.tanh(y / .7) * .7  # los chasquidos del fuego, sin golpes
    m = int(MARGEN * HZ) * 2; y = np.concatenate([y[-m // 2:], y, y[:m]])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(HZ), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', str(SALE / f'{n}.mp3')], input=y.astype(np.float32).tobytes(), check=True)
    print(n, 'dura:', (len(x) - c) / HZ, 'pico', round(abs(y).max(), 2), (SALE / f'{n}.mp3').stat().st_size // 1000, 'kB')
