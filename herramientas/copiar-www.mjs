// Copia la web a www/ para empaquetarla en Android (Capacitor). Sin build: los mismos archivos.
import { cpSync, rmSync, mkdirSync } from 'node:fs';
const raiz = new URL('..', import.meta.url).pathname;
const www = raiz + 'www';
rmSync(www, { recursive: true, force: true }); mkdirSync(www);
for (const f of ['index.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'data', 'vendor', 'icons'])
  cpSync(raiz + f, www + '/' + f, { recursive: true });
console.log('www listo');
