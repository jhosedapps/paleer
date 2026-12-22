// Copia la web a www/ para empaquetarla en Android (Capacitor). Sin build: los mismos archivos.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const raiz = new URL('..', import.meta.url).pathname;
const www = raiz + 'www';
rmSync(www, { recursive: true, force: true }); mkdirSync(www);
for (const f of ['index.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'data', 'vendor', 'icons', 'fonts'])
  cpSync(raiz + f, www + '/' + f, { recursive: true });
// En Android el OCR lo hace ML Kit: Tesseract (15 MB) no hace falta.
rmSync(www + '/vendor/tesseract', { recursive: true, force: true });
rmSync(www + '/vendor/bergamot', { recursive: true, force: true });
// versiones en otros idiomas: la app las lee de la web (no engordan el APK)
rmSync(www + '/data/comics/pepper-carrot/en', { recursive: true, force: true });
// episodios marcados `web` en el catálogo: igual, se bajan de la web al abrirlos
for (const o of JSON.parse(readFileSync(www + '/data/catalogo.json', 'utf8')).obras)
  for (const e of o.episodios || []) if (e.web) for (const p of e.paginas) rmSync(www + '/' + p, { force: true });
// Anuncios reales solo cuando se pide (build para Google Play): ADS_REALES=1
if (process.env.ADS_REALES === '1') {
  const f = www + '/js/ads.js';
  writeFileSync(f, readFileSync(f, 'utf8').replace('const PRUEBA = true;', 'const PRUEBA = false;'));
  console.log('anuncios reales');
}
console.log('www listo');
