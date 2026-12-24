"""Arma los sonidos de «Ambiente» (js/ambiente.js) para que se repitan sin que se note.
Uso: python3 herramientas/sonidos.py CARPETA   (necesita ffmpeg y numpy)
CARPETA: los originales, con el nombre que dice ORIGEN. Lluvia y fuego, de Wikimedia Commons; bosque, de Freesound
(156826 y 217506), tomados del paquete «blanket» 0.8.0 de Ubuntu, que documenta su licencia. Solo entran sonidos de dominio público, CC0
o CC BY (esta última, con el autor en Créditos): la app lleva anuncios, así que nada de «no comercial».

El final se funde con el comienzo y a cada lado se deja un poco de la vuelta: el MP3 agrega un silencio al inicio, y con
ese margen el corte cae siempre dentro del sonido. js/ambiente.js repite desde MARGEN hasta MARGEN + `dura`."""
import subprocess, sys
from pathlib import Path
import numpy as np

HZ, CRUCE, MARGEN = 44100, 3, .25
ORIGEN = {  # archivo, desde, hasta (segundos), volumen (dB, RMS), autor y licencia
    'lluvia': ('Rain_(1).ogg', 3, 43, -21, 'ezwa, dominio público'),
    'fuego': ('Campfire_sound_ambience.ogg', 8, 46, -26, 'Glaneur de sons, CC BY 3.0'),
    'bosque': ('birds.ogg', 62, 108, -28, 'kvgarlic, CC0'),
}
BRISA = ('wind.ogg', -30)  # el canto solo suena a saltos: debajo va una brisa suave (felix.blume, CC0, Freesound 217506)
SALE = Path(__file__).resolve().parent.parent / 'data/sonidos'


def leer(f, filtro=''):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-af', 'highpass=f=70' + filtro, '-ac', '1', '-ar', str(HZ), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).astype(float)


def rms(x): return np.sqrt((x ** 2).mean())


def vuelta(x):  # el final entra bajito sobre el comienzo
    c = CRUCE * HZ; t = np.linspace(0, np.pi / 2, c)
    y = x[:-c].copy(); y[:c] = x[:c] * np.sin(t) + x[-c:] * np.cos(t)
    return y


SALE.mkdir(exist_ok=True)
for n, (f, a, b, db, _) in ORIGEN.items():
    if len(sys.argv) > 2 and n not in sys.argv[2:]: continue
    x = leer(Path(sys.argv[1]) / f, ',equalizer=f=4840:t=h:w=500:g=-14' if n == 'bosque' else '')[int(a * HZ):int(b * HZ)]  # en el bosque se baja un grillo que pita sin parar
    if n == 'bosque':
        x = np.tanh(x / np.abs(x).max() * 3)  # cantos parejos: ninguno sobresalta
        v = np.tile(vuelta(leer(Path(sys.argv[1]) / BRISA[0])), 9)[:len(x)]
        x = x / rms(x) + v / rms(v) * 10 ** ((BRISA[1] - db) / 20)
    y = vuelta(x); y *= 10 ** (db / 20) / rms(y)
    y = np.tanh(y / .7) * .7  # los chasquidos del fuego, sin golpes
    m = int(MARGEN * HZ) * 2; y = np.concatenate([y[-m // 2:], y, y[:m]])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(HZ), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', str(SALE / f'{n}.mp3')], input=y.astype(np.float32).tobytes(), check=True)
    print(n, 'dura:', len(x) / HZ - CRUCE, 'pico', round(abs(y).max(), 2), (SALE / f'{n}.mp3').stat().st_size // 1000, 'kB')
