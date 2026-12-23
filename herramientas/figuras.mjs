/* Revisa las constelaciones de js/figuras.js contra el catálogo y las dibuja todas juntas.
   Uso: node herramientas/figuras.mjs [salida.svg] [id,id,...]
   Regla de los puntos: entre 7 y 27, y no menos que los capítulos de la obra (tope 27). Así, al darle figura
   a una obra que ya estaba publicada sin ella, nadie pierde estrellas que ya tenía prendidas. */
import fs from 'node:fs';
const lee = r => fs.readFileSync(new URL(r, import.meta.url), 'utf8');
const { FIGURAS } = await import('data:text/javascript;base64,' + Buffer.from(lee('../js/figuras.js')).toString('base64'));
const fuente = lee('../js/figuras.js'), que = id => fuente.match(new RegExp(`// ([^\\n]*)\\n(?:  '[a-z-]+': lupa,\\n)?  '?${id}'?: `))?.[1].replace(/:.*/, '') || ''; // el comentario de cada figura
const { obras } = JSON.parse(lee('../data/catalogo.json')), [salida, solo] = process.argv.slice(2);
// las primeras, de cuando se estrenó Tu cielo: nunca salieron sin figura
const PRIMERAS = 'dracula alicia cuentos-de-la-selva don-quijote frankenstein la-odisea hamlet romeo-y-julieta isla-del-tesoro la-metamorfosis llamada-de-cthulhu banda-de-lunares liga-de-los-pelirrojos raton-perez korosuke pepper-carrot'.split(' ');
let mal = 0; const falla = t => { mal++; console.log('✗', t); };
for (const o of obras) {
  const g = FIGURAS[o.id]; if (!g) { falla(`${o.id}: no tiene figura`); continue; }
  const n = g.p.length, min = PRIMERAS.includes(o.id) ? 7 : Math.min(27, Math.max(7, o.episodios?.length || o.capitulos || 1));
  if (n < min || n > 27) falla(`${o.id}: tiene ${n} puntos y van de ${min} a 27`);
  if (g.p.some(q => q.length !== 2 || !q.every(Number.isFinite))) falla(`${o.id}: hay un punto mal escrito`);
  if (g.l.some(t => t.length < 2 || t.some(i => !g.p[i]))) falla(`${o.id}: una línea va a un punto que no existe`);
  if (new Set(g.p.map(String)).size < n) falla(`${o.id}: hay dos puntos en el mismo lugar`);
}
for (const id in FIGURAS) if (!obras.some(o => o.id === id)) falla(`${id}: no está en el catálogo`);
console.log(`${obras.filter(o => FIGURAS[o.id]).length} de ${obras.length} obras con figura${mal ? '' : '. Todo bien'}`);

if (salida) {
  const xs = obras.filter(o => FIGURAS[o.id] && (!solo || solo.split(',').includes(o.id))), col = 6, W = 200, H = 212;
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const una = (o, i) => {
    const { p, l } = FIGURAS[o.id], X = p.map(q => q[0]), Y = p.map(q => q[1]), x0 = Math.min(...X), y0 = Math.min(...Y), bw = Math.max(...X) - x0, bh = Math.max(...Y) - y0;
    const k = Math.min(150 / bw, 124 / bh), P = p.map(q => [((q[0] - x0) * k + (W - bw * k) / 2).toFixed(1), ((q[1] - y0) * k + 16 + (124 - bh * k) / 2).toFixed(1)]);
    const t = o.titulo.replace(/^Sherlock Holmes: /, ''), lineas = t.split(' ').reduce((a, w) => { (a.at(-1) + ' ' + w).length > 26 ? a.push(w) : a[a.length - 1] = (a.at(-1) + ' ' + w).trim(); return a; }, ['']).slice(0, 2);
    return `<g transform="translate(${i % col * W} ${Math.floor(i / col) * H})"><path d="${l.map(t => 'M' + t.map(j => P[j].join(' ')).join('L')).join('')}" fill="none" stroke="#a78dff" stroke-width="1.4" stroke-linejoin="round" opacity=".85"/>${P.map(([a, b]) => `<circle cx="${a}" cy="${b}" r="8" fill="url(#h)"/><circle cx="${a}" cy="${b}" r="1.8" fill="#fff"/>`).join('')}${lineas.map((s, j) => `<text x="${W / 2}" y="${162 + j * 15}">${esc(s)}</text>`).join('')}<text x="${W / 2}" y="${163 + lineas.length * 15}" fill="#a99fd0" font-size="11">${esc(que(o.id))}</text></g>`;
  };
  const w = col * W, h = Math.ceil(xs.length / col) * H;
  fs.writeFileSync(salida, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><radialGradient id="h"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".2" stop-color="#d9ccff" stop-opacity=".5"/><stop offset="1" stop-color="#7c5cff" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="100%" fill="#0a0a0f"/><g font-family="Outfit, sans-serif" font-size="12.5" fill="#fff" text-anchor="middle">${xs.map(una).join('')}</g></svg>`);
}
process.exit(mal ? 1 : 0);
