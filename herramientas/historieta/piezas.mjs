// Lienzo, luz, globos y utilería de la historieta. Cada viñeta mide 800 de ancho y lo que necesite de alto.
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync } from 'node:fs';
import { defs, en, estrella } from '../cuentos/dibujos.mjs';
import { dado, trazo } from './personajes.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
export const FONDO = '#0a0a0f';
const f2 = x => +x.toFixed(1);
export const lineal = (id, ...c) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${c.map((x, i) => `<stop offset="${(i / (c.length - 1)).toFixed(2)}" stop-color="${x}"/>`).join('')}</linearGradient>`;
export const halo = (id, c, o = .8, medio = .3) => `<radialGradient id="${id}"><stop stop-color="${c}" stop-opacity="${o}"/><stop offset=".45" stop-color="${c}" stop-opacity="${f2(o * medio * 10) / 10}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;

/* Luz para personajes y objetos: borde iluminado de un lado, sombra del otro y un tinte del ambiente.
   de: hacia dónde está la luz, [x, y] entre -1 y 1. */
export const luz = (id, { de = [-1, -1], borde = '#cdbdff', sombra = '#0d0830', tinte = '#1a1050', fs = .5, ft = .07, fb = .85, g = 1 } = {}) => `<filter id="${id}" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
<feFlood flood-color="${tinte}" flood-opacity="${ft}"/><feComposite in2="SourceAlpha" operator="in" result="t"/>
<feOffset in="SourceAlpha" dx="${de[0] * 24 * g}" dy="${de[1] * 18 * g}"/><feGaussianBlur stdDeviation="${13 * g}" result="a"/><feComposite in="SourceAlpha" in2="a" operator="out" result="b"/><feFlood flood-color="${sombra}" flood-opacity="${fs}"/><feComposite in2="b" operator="in" result="s"/>
<feOffset in="SourceAlpha" dx="${-de[0] * 5 * g}" dy="${-de[1] * 4.5 * g}"/><feGaussianBlur stdDeviation="${1.6 * g}" result="c"/><feComposite in="SourceAlpha" in2="c" operator="out" result="d"/><feFlood flood-color="${borde}" flood-opacity="${fb}"/><feComposite in2="d" operator="in" result="r"/>
<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="t"/><feMergeNode in="s"/><feMergeNode in="r"/></feMerge></filter>`;
export const borroso = (id, n) => `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${n}"/></filter>`;
export const con = (f, s) => `<g filter="url(#${f})">${s}</g>`;

/* ---------- letras y globos ---------- */
let medidas = {};
const ancho = (t, z, f = 'Baloo') => [...t].reduce((a, c) => a + (medidas[f][c] ?? 50), 0) * z / 100;
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/* globo(x, y, líneas, { cola: [x, y] }) — (x, y) es el centro. tipo: 'habla' | 'grito' | 'piensa' | 'bajito' */
export function globo(x, y, lineas, { cola, z = 40, tipo = 'habla', color = '#fff', tinta = '#1b1430', base = 34 } = {}) {
  const f = 'Baloo', w = Math.max(...lineas.map(l => ancho(l, z, f))), alto = lineas.length * z * 1.08, rx = w / 2 + 40, ry = alto / 2 + (lineas.length > 1 ? 34 : 28);
  if (x - rx < 6 || x + rx > 794) console.log(`  ! globo muy ancho (${(x - rx).toFixed(0)} a ${(x + rx).toFixed(0)}): ${lineas.join(' / ')}`);
  let d; const N = 72, P = [];
  for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), e = 2 / 2.7, k = tipo === 'grito' ? (i % 4 < 2 ? 1 : 1.07 + (i % 3) * .03) : 1; P.push([f2(x + rx * k * Math.sign(c) * Math.abs(c) ** e), f2(y + ry * (tipo === 'grito' ? (k - 1) * 1.8 + 1 : 1) * Math.sign(s) * Math.abs(s) ** e)]); }
  d = 'M' + P.map(p => p.join(' ')).join('L') + 'Z';
  let c = '';
  if (cola && tipo === 'piensa') { const [cx, cy] = cola, dx = cx - x, dy = cy - y, L = Math.hypot(dx / rx, dy / ry), bx = x + dx / L, by = y + dy / L; c = [[.18, 17], [.52, 12], [.86, 8]].map(([t, r]) => `<circle cx="${f2(bx + (cx - bx) * t)}" cy="${f2(by + (cy - by) * t)}" r="${r}" fill="${color}"/>`).join(''); }
  else if (cola) { const [cx, cy] = cola, a = Math.atan2((cy - y) / ry, (cx - x) / rx), mx = x + Math.cos(a) * rx * .72, my = y + Math.sin(a) * ry * .72, L = Math.hypot(cx - mx, cy - my), nx = -(cy - my) / L * base / 2, ny = (cx - mx) / L * base / 2, qx = (mx + cx) / 2 + ny * .9, qy = (my + cy) / 2 - nx * .9; c = `<path d="M${f2(mx + nx)} ${f2(my + ny)}Q${f2(qx + nx * .5)} ${f2(qy + ny * .5)} ${f2(cx)} ${f2(cy)}Q${f2(qx - nx * .5)} ${f2(qy - ny * .5)} ${f2(mx - nx)} ${f2(my - ny)}Z" fill="${color}"/>`; }
  return `<g><g transform="translate(0 7)" opacity=".28" style="filter:brightness(0)">${c}<path d="${d}" fill="#000"/></g>${c}<path d="${d}" fill="${color}"${tipo === 'bajito' ? ' stroke="#a99bd6" stroke-width="4" stroke-dasharray="10 11"' : ''}/>${lineas.map((l, i) => `<text x="${x}" y="${f2(y + (i - (lineas.length - 1) / 2) * z * 1.08 + z * .33)}" font-family="${f}" font-weight="700" font-size="${z}" fill="${tinta}" text-anchor="middle"${tipo === 'piensa' ? ' font-style="italic"' : ''}>${esc(l)}</text>`).join('')}</g>`;
}
export function caja(x, y, lineas, { z = 36, izq = true } = {}) { // la voz que cuenta
  const w = Math.max(...lineas.map(l => ancho(l, z))) + 56, h = lineas.length * z * 1.12 + 34, x0 = izq ? x : x - w;
  return `<rect x="${f2(x0)}" y="${y}" width="${f2(w)}" height="${f2(h)}" rx="14" fill="#1a1236" stroke="#a78bff" stroke-width="3.5"/>${lineas.map((l, i) => `<text x="${f2(x0 + 28)}" y="${f2(y + 17 + (i + .8) * z * 1.12)}" font-family="Baloo" font-weight="600" font-size="${z}" fill="#f4eeff">${esc(l)}</text>`).join('')}`;
}
export const sonido = (t, x, y, z, g = 0, c = '#ffd166', b = '#2a1466') => `<text transform="translate(${x} ${y}) rotate(${g})" font-family="Bangers" font-size="${z}" letter-spacing="${z * .05}" fill="${c}" stroke="${b}" stroke-width="${z * .18}" paint-order="stroke" stroke-linejoin="round" text-anchor="middle">${t}</text>`;
/* letras sueltas que salen de los libros */
export function letras(n, semilla, donde, { z = [22, 54], c = ['#ffd166', '#ff9fc0', '#7fe0cb', '#c9b8ff', '#fff'], o = 1 } = {}) {
  const R = dado(semilla), A = 'abcdefghijlmnñopqrstuvzAEGHMRSÑ¿?'; let s = '';
  for (let i = 0; i < n; i++) { const [x, y, k = 1] = donde(R(), R(), i); s += `<text transform="translate(${f2(x)} ${f2(y)}) rotate(${f2(R() * 80 - 40)})" font-family="Literata" font-weight="700" font-size="${f2((z[0] + R() * (z[1] - z[0])) * k)}" fill="${c[Math.floor(R() * c.length)]}" opacity="${f2((.55 + R() * .45) * o * 10) / 10}" text-anchor="middle">${A[Math.floor(R() * A.length)]}</text>`; }
  return s;
}

/* ---------- la biblioteca ---------- */
const LOMOS = ['#4b3aa8', '#5d47c4', '#2f6f86', '#8a5fb8', '#39418f', '#b0783f', '#7a4f9e', '#2f7f78', '#a8608a', '#544a9e'];
export function estante(x, y, w, h, semilla, { filas = 4, apaga = 0, brilla = .16, madera = ['#2d1f4d', '#1c1236', '#3f2d68'], hueco } = {}) {
  const R = dado(semilla), H = h / filas; let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${madera[1]}"/>`, luces = '';
  for (let f = 0; f < filas; f++) {
    const piso = y + (f + 1) * H - 12; let a = x + 14;
    s += `<rect x="${x}" y="${piso - H + 12}" width="${w}" height="26" fill="#0a0618" opacity=".55"/>`;
    while (a < x + w - 24) {
      const b = Math.min(16 + R() * 26, x + w - 14 - a), t = H * (.58 + R() * .27), c = LOMOS[Math.floor(R() * LOMOS.length)], g = R() < .07 ? 7 : 0;
      if (hueco && f === hueco[0] && a > hueco[1] && a < hueco[2]) { a += b; continue; }
      const L = R() < brilla;
      s += `<g${g ? ` transform="rotate(${g} ${f2(a)} ${f2(piso)})"` : ''}><rect x="${f2(a)}" y="${f2(piso - t)}" width="${f2(b)}" height="${f2(t)}" rx="3" fill="${c}"/><rect x="${f2(a)}" y="${f2(piso - t)}" width="${f2(b * .28)}" height="${f2(t)}" rx="3" fill="#fff" opacity=".13"/><path d="M${f2(a + 3)} ${f2(piso - t * .82)}h${f2(b - 6)}M${f2(a + 3)} ${f2(piso - t * .16)}h${f2(b - 6)}" stroke="#ffd98a" stroke-width="3" opacity=".65"/></g>`;
      if (L) luces += `<ellipse cx="${f2(a + b / 2)}" cy="${f2(piso - t / 2)}" rx="${f2(b * 1.9)}" ry="${f2(t * .85)}" fill="url(#hlb)"/><rect x="${f2(a + 2)}" y="${f2(piso - t)}" width="${f2(b - 4)}" height="${f2(t)}" rx="3" fill="#ffe9ad" opacity=".42"/>`;
      a += b + 1.5;
    }
    s += `<rect x="${x}" y="${f2(piso)}" width="${w}" height="13" fill="${madera[2]}"/><rect x="${x}" y="${f2(piso)}" width="${w}" height="3" fill="#8d74d6" opacity=".6"/>`;
  }
  return `<g>${s}${luces}<rect x="${x}" y="${y}" width="14" height="${h}" fill="${madera[0]}"/><rect x="${x + w - 14}" y="${y}" width="14" height="${h}" fill="${madera[0]}"/>${apaga ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#0d0826" opacity="${apaga}"/>` : ''}</g>`;
}
defs.set('hlb', halo('hlb', '#ffdf8e', .6, .3));
export const motas = (n, semilla, w, y0, y1, c = '#ffe9ad') => { const R = dado(semilla); return Array.from({ length: n }, () => `<circle cx="${f2(R() * w)}" cy="${f2(y0 + R() * (y1 - y0))}" r="${f2(1.2 + R() * 3.2)}" fill="${c}" opacity="${f2(.25 + R() * .6)}"/>`).join(''); };
export const niebla = (y, semilla, c = '#bfe6ea', o = .3, k = 1) => { const R = dado(semilla); return `<g filter="url(#bn)" opacity="${o}">${Array.from({ length: 9 }, (_, i) => `<ellipse cx="${f2(i * 110 - 40 + R() * 60)}" cy="${f2(y + R() * 70 - 35)}" rx="${f2((110 + R() * 90) * k)}" ry="${f2((26 + R() * 26) * k)}" fill="${c}"/>`).join('')}</g>`; };
defs.set('bn', borroso('bn', 16)); defs.set('b6', borroso('b6', 6));
export const lunaLlena = (x, y, r, c = '#fff3cf') => `<circle cx="${x}" cy="${y}" r="${r * 2.6}" fill="url(#hlu)"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><g fill="#e3d2a4" opacity=".55"><circle cx="${x - r * .35}" cy="${y - r * .2}" r="${r * .2}"/><circle cx="${x + r * .3}" cy="${y + r * .32}" r="${r * .27}"/><circle cx="${x + r * .28}" cy="${y - r * .45}" r="${r * .12}"/><circle cx="${x - r * .2}" cy="${y + r * .5}" r="${r * .13}"/></g>`;
defs.set('hlu', halo('hlu', '#fff0c0', .55, .35));
export const sombra = (x, y, rx, o = .45) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx * .14}" fill="#05030f" opacity="${o}"/>`;
export const rapidas = (x, y, r0, r1, n, c = '#fff', o = .5, semilla = 3) => { const R = dado(semilla); return `<g stroke="${c}" stroke-linecap="round" opacity="${o}">${Array.from({ length: n }, (_, i) => { const a = (i + R() * .6) / n * 2 * Math.PI, q = r0 * (1 + R() * .35); return `<path d="M${f2(x + Math.cos(a) * q)} ${f2(y + Math.sin(a) * q)}L${f2(x + Math.cos(a) * r1)} ${f2(y + Math.sin(a) * r1)}" stroke-width="${f2(2 + R() * 7)}"/>`; }).join('')}</g>`; };

/* ---------- viñeta y archivo ----------
   marco: deja borde redondeado y margen oscuro alrededor; sin marco, el dibujo llega a los lados.
   `fuera` se pinta encima del marco: globos que se salen y personajes que rompen la viñeta. */
export function vineta(h, dentro, { marco = true, arriba = 26, abajo = 26, fuera = '', propias = '', lado = 22 } = {}) {
  const H = h + arriba + abajo, todo = dentro + fuera + propias, usadas = new Set(), falta = [todo];
  while (falta.length) for (const m of falta.pop().matchAll(/url\(#(\w+)\)|href="#(\w+)"/g)) { const id = m[1] || m[2]; if (!usadas.has(id) && defs.has(id)) { usadas.add(id); falta.push(defs.get(id)); } }
  const c = marco ? `<rect x="${lado}" y="0" width="${800 - 2 * lado}" height="${h}" rx="20"/>` : `<rect width="800" height="${h}"/>`;
  return { H, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="${H}" viewBox="0 ${-arriba} 800 ${H}"><defs>${[...usadas].map(i => defs.get(i)).join('')}${propias}<clipPath id="marco">${c}</clipPath></defs><rect y="${-arriba}" width="800" height="${H}" fill="${FONDO}"/><g clip-path="url(#marco)">${dentro}</g>${fuera}</svg>` };
}
const raiz = new URL('../../', import.meta.url).pathname;
let nav, pag;
export async function abrir() {
  nav = await chromium.launch(); pag = await nav.newPage({ viewport: { width: 800, height: 1000 }, deviceScaleFactor: 1.5 });
  const F = (n, a, w = '100 900') => `@font-face{font-family:${n};src:url(data:font/ttf;base64,${readFileSync(a).toString('base64')});font-weight:${w}}`, L = new URL('./letras/', import.meta.url).pathname;
  await pag.setContent(`<style>${F('Baloo', L + 'Baloo2.ttf', '400 800')}${F('Bangers', L + 'Bangers.ttf')}${F('Patrick', L + 'PatrickHand.ttf')}${F('Literata', raiz + 'fonts/literata-latin-opsz-normal.woff2', '200 900')}${F('Outfit', raiz + 'fonts/outfit-latin-wght-normal.woff2')}*{margin:0}body{background:${FONDO}}svg{display:block}</style><div id="a"></div>`);
  await pag.evaluate(() => Promise.all(['Baloo', 'Bangers', 'Patrick', 'Literata', 'Outfit'].map(f => document.fonts.load('700 40px ' + f))));
  medidas = await pag.evaluate(() => { const c = document.createElement('canvas').getContext('2d'), r = {}; for (const f of ['Baloo', 'Bangers', 'Literata']) { c.font = `700 100px ${f}`; r[f] = {}; for (let i = 32; i < 256; i++) r[f][String.fromCharCode(i)] = c.measureText(String.fromCharCode(i)).width; for (const x of '…«»—“”') r[f][x] = c.measureText(x).width; } return r; });
}
export async function pintar({ svg, H }, archivo) {
  await pag.setViewportSize({ width: 800, height: Math.ceil(H) });
  await pag.evaluate(s => { document.querySelector('#a').innerHTML = s; }, svg);
  mkdirSync(archivo.slice(0, archivo.lastIndexOf('/')), { recursive: true });
  await pag.screenshot({ path: archivo });
}
export const cerrar = () => nav.close();
export { defs, en, estrella, trazo, dado };
