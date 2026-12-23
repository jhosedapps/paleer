"""Crea códigos de Fundador (js/fundadores.js).

    python3 herramientas/fundadores.py 30 /ruta/fuera/del/repo/codigos.txt

Agrega los códigos nuevos al final de ese archivo privado y sus huellas a data/fundadores.json.
El repositorio es público: nunca guardes aquí el archivo de códigos."""
import hashlib, json, secrets, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
LISTA = RAIZ / 'data' / 'fundadores.json'
LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'  # sin 0/O ni 1/I/L, que se confunden
SAL, VUELTAS = b'paleer-fundadores', 200000  # iguales en js/fundadores.js


def huella(c):
    return hashlib.pbkdf2_hmac('sha256', c.encode(), SAL, VUELTAS).hex()


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    n, privado = int(sys.argv[1]), Path(sys.argv[2]).resolve()
    if privado.is_relative_to(RAIZ):
        sys.exit('El archivo de códigos no puede quedar dentro del repositorio: es público.')
    datos = json.loads(LISTA.read_text('utf8')) if LISTA.exists() else {'codigos': [], 'nombres': []}
    nuevos = [''.join(secrets.choice(LETRAS) for _ in range(12)) for _ in range(n)]
    base = len(datos['codigos'])
    with privado.open('a', encoding='utf8') as f:
        for i, c in enumerate(nuevos, base + 1):
            f.write(f'{i:02}. PALEER-{c[:4]}-{c[4:8]}-{c[8:]}\n')
    datos['codigos'] += [huella(c) for c in nuevos]
    LISTA.write_text(json.dumps(datos, ensure_ascii=False, indent=1) + '\n', 'utf8')
    print(f'{n} códigos nuevos en {privado}')


if __name__ == '__main__':
    main()
