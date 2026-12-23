// Piezas para dibujar los cuentos de Peques con la pandilla. Los personajes salen de los dibujos aprobados
// (data/pandilla/*.svg); aquí solo cambian brazos, mirada y accesorios. Los pies quedan en (0,0) y miden unos 260 de alto.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const raiz = new URL('../../', import.meta.url).pathname;

/* ---------- la pandilla ---------- */
const defs = new Map(), cuerpo = {};
for (const id of ['leechuza', 'anteojo', 'tucuento', 'topoema', 'anonimono']) {
  const s = readFileSync(`${raiz}data/pandilla/${id}.svg`, 'utf8');
  for (const m of s.matchAll(/<(linearGradient|radialGradient|clipPath) id="(\w+)".*?<\/\1>/gs)) defs.set(m[2], m[0]);
  cuerpo[id] = s.slice(s.indexOf('>', s.indexOf('<g transform="translate(')) + 1, s.lastIndexOf('</g></svg>'));
}
const parte = (s, desde, hasta) => { const a = s.indexOf(desde), b = hasta ? s.indexOf(hasta, a) : s.length; if (a < 0 || b < 0) throw new Error('Cambió el dibujo: ' + (a < 0 ? desde : hasta)); return [s.slice(0, a), s.slice(a, b), s.slice(b)]; };

export const en = (x, y, k, s, giro = 0) => `<g transform="translate(${x} ${y})${giro ? ` rotate(${giro})` : ''} scale(${k})">${s}</g>`;
export const espejo = s => `<g transform="scale(-1 1)">${s}</g>`;
export const estrella = (x, y, R, c = '#ffe08a', o = 1, r = R * .45) => {
  let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; d += (i ? 'L' : 'M') + (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1); }
  return `<path d="${d}Z" fill="${c}" stroke="${c}" stroke-width="${(R * .18).toFixed(1)}" stroke-linejoin="round" opacity="${o}"/>`;
};
export const brillo = (x, y, r, c = '#fff') => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${c}"/>`;

const ojo = (x, y, r, [dx, dy]) => { const a = dx * r * .3, b = dy * r * .3; return `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.12}" fill="#17112b"/><ellipse cx="${x + a * .6}" cy="${y + r * .18 + b * .6}" rx="${r * .8}" ry="${r * .84}" fill="url(#ib)"/><ellipse cx="${x + a}" cy="${y + b}" rx="${r * .45}" ry="${r * .52}" fill="#17112b"/><circle cx="${x - r * .3 + a}" cy="${y - r * .4 + b * .7}" r="${r * .3}" fill="#fff"/><circle cx="${x + r * .36 + a * .5}" cy="${y + r * .42 + b * .5}" r="${r * .15}" fill="#fff" opacity=".9"/>`; };
const BOCA = {
  sonrisa: '<path d="M-10 -139Q0 -128 10 -139" fill="none" stroke="#3a2748" stroke-width="4" stroke-linecap="round"/>',
  duda: '<path d="M-10 -133Q-4 -139 1 -134T11 -135" fill="none" stroke="#3a2748" stroke-width="4" stroke-linecap="round"/>',
  oh: '<ellipse cx="0" cy="-131" rx="7" ry="8.5" fill="#3a2748"/><ellipse cx="0" cy="-127" rx="4.5" ry="3.5" fill="#ff9fc0"/>',
  risa: '<path d="M-17 -140Q0 -135 17 -140Q15 -116 0 -116Q-15 -116 -17 -140Z" fill="#3a2748"/><path d="M-9 -123Q0 -130 9 -123Q5 -117 0 -117Q-5 -117 -9 -123Z" fill="#ff9fc0"/>'
};
export const gafas = (d = '') => `<g class="gafas"${d}><rect x="-86" y="-44" width="172" height="88" fill="#fff" opacity="0"/><g fill="#dff1ff" fill-opacity=".62" stroke="#ffc233" stroke-width="7.5"><circle cx="-43" cy="0" r="36"/><circle cx="43" cy="0" r="36"/></g><path d="M-7 -4Q0 -11 7 -4" fill="none" stroke="#ffc233" stroke-width="7.5"/><path d="M-63 -15L-49 -28M23 -15L37 -28" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>`;

/* gafas: 'cabeza' | 'no' · mira: [-1..1, -1..1] · manos: [[x, y, codoX, codoY], [...]] medidas desde los pies */
export function anteojo({ gafas: g = 'cabeza', mira = [0, 0], boca = 'duda', manos = [[-104, -70], [104, -70]], ojos = '' } = {}) {
  const c = cuerpo.anteojo;
  const orejas = c.slice(0, c.indexOf('<ellipse cx="-44" cy="-12"')), torso = parte(c, '<ellipse cx="-44" cy="-12"', '<path d="M0 -252')[1];
  const cara = parte(c, '<path d="M0 -252', '<ellipse cx="-41"')[1];
  const palma = ([x, y]) => `<circle cx="${x}" cy="${y}" r="16" fill="#4a5cb3"/>`;
  const brazo = ([x, y, qx, qy], l) => { const sx = 62 * l; qx ??= (sx + x) / 2 + 14 * l; qy ??= (y - 104) / 2 + 14; return `<path d="M${sx} -100Q${qx} ${qy} ${x} ${y}" fill="none" stroke="#1f2a5e" stroke-width="35" stroke-linecap="round"/><path d="M${sx} -100Q${qx} ${qy} ${x} ${y}" fill="none" stroke="#3c4d9e" stroke-width="30" stroke-linecap="round"/>${palma([x, y])}`; };
  const brazos = manos.map((m, i) => m && brazo(m, i ? 1 : -1)).filter(Boolean).join('');
  return `${brazos}${orejas}${torso}${cara}
${ojos || ojo(-41, -180, 20, mira) + ojo(41, -180, 20, mira)}
<ellipse cx="0" cy="-153" rx="13" ry="9" fill="#1b1838"/>${BOCA[boca]}<ellipse cx="-68" cy="-142" rx="13" ry="7.5" fill="#ff9fc0" opacity=".5"/><ellipse cx="68" cy="-142" rx="13" ry="7.5" fill="#ff9fc0" opacity=".5"/>
${g === 'cabeza' ? `<g transform="translate(0 -250) rotate(-5)">${gafas()}</g>` : ''}${manos.map(m => m && m[1] < -200 ? palma(m) : '').join('')}`;
}
export const ojosEstrella = estrella(-41, -180, 25, '#ffd23f') + estrella(41, -180, 25, '#ffd23f');
export const anteojoLee = cuerpo.anteojo;

export const leechuza = cuerpo.leechuza;
export const topoema = cuerpo.topoema;
export const anonimono = cuerpo.anonimono;
const correa = '<path d="M-86 -128Q-52 -72 42 -62"';
export const tucuento = parte(cuerpo.tucuento, correa)[0]; // sin mochila ni letras
const conMochila = parte(cuerpo.tucuento, correa, '<text')[1];
export const mochila = conMochila.slice(conMochila.indexOf('<g transform="translate(66 -62)')).replace('translate(66 -62) rotate(-5)', 'translate(0 0)');
export const tucuentoMochila = tucuento + conMochila;
/* Anónimono riéndose con la lupa en el ojo */
export const anonimonoLupa = (() => {
  const [a, , b] = parte(cuerpo.anonimono, '<path d="M-46 -86Q-74', '<circle cx="78" cy="-124"');
  const [c, , e] = parte(a, '<path d="M-18 -134Q4', '<path d="M-40 -122Q0');
  return `${c}<path d="M-18 -139Q2 -133 22 -139Q20 -117 2 -117Q-16 -117 -18 -139Z" fill="#3a2748"/><path d="M-8 -123Q2 -130 12 -123Q8 -118 2 -118Q-4 -118 -8 -123Z" fill="#ff9fc0"/>${e}${b}
<path d="M-46 -88Q-104 -58 -92 -112" fill="none" stroke="#8a5a30" stroke-width="23" stroke-linecap="round"/><path d="M-46 -88Q-104 -58 -92 -112" fill="none" stroke="#b87d49" stroke-width="19" stroke-linecap="round"/>
<path d="M-68 -148L-98 -96" stroke="#ffb03b" stroke-width="13" stroke-linecap="round"/><circle cx="-42" cy="-188" r="46" fill="#eaf6ff"/>${ojo(-42, -186, 33, [-.7, -.2])}<circle cx="-42" cy="-188" r="46" fill="none" stroke="#ffb03b" stroke-width="9"/><path d="M-76 -202Q-70 -220 -54 -226" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
<circle cx="-91" cy="-110" r="13" fill="#f6cfa8"/>`;
})();

/* ---------- cosas del mundo ---------- */
export const sombra = (x, y, rx, o = .2) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx * .15}" fill="#1b1240" opacity="${o}"/>`;
export const flor = (x, y, r, c, h = 90, centro = '#ffd166') => `<path d="M${x} ${y}q${r * .3} ${h / 2} 0 ${h}" fill="none" stroke="#2f9a72" stroke-width="${r * .28}" stroke-linecap="round"/><ellipse cx="${x + r * .8}" cy="${y + h * .62}" rx="${r * .7}" ry="${r * .3}" transform="rotate(-28 ${x + r * .8} ${y + h * .62})" fill="#3fb487"/>${[0, 72, 144, 216, 288].map(a => `<ellipse cx="${x}" cy="${y - r * .72}" rx="${r * .46}" ry="${r * .6}" transform="rotate(${a} ${x} ${y})" fill="${c}"/>`).join('')}<circle cx="${x}" cy="${y}" r="${r * .42}" fill="${centro}"/>`;
export const nube = (x, y, k, c = '#fff', o = .9) => `<path transform="translate(${x} ${y}) scale(${k})" d="M-70 20a26 26 0 0 1 4 -52a40 40 0 0 1 74 -12a32 32 0 0 1 52 26a20 20 0 0 1 2 38Z" fill="${c}" opacity="${o}"/>`;
export const pasto = (x, y, k, c) => `<path transform="translate(${x} ${y}) scale(${k})" d="M-18 0Q-16 -20 -26 -30Q-8 -22 -6 -4Q-4 -30 2 -42Q8 -24 6 -4Q12 -22 26 -28Q16 -16 18 0Z" fill="${c}"/>`;
export const degradado = (id, ...c) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${c.map((x, i) => `<stop offset="${(i / (c.length - 1)).toFixed(2)}" stop-color="${x}"/>`).join('')}</linearGradient>`;
let sem = 7; const azar = () => (sem = sem * 16807 % 2147483647) / 2147483647;
export const cielo = (n, alto, c = '#fff') => Array.from({ length: n }, () => `<circle cx="${(azar() * 800).toFixed(0)}" cy="${(azar() * alto).toFixed(0)}" r="${(1.4 + azar() * 2.8).toFixed(1)}" fill="${c}" opacity="${(.35 + azar() * .6).toFixed(2)}"/>`).join('');

/* ---------- armar el cuento ----------
   Lienzo de 800 × 1066. Lo importante va entre x 90 y 710 e y 130 y 1000: en celulares altos se recortan los lados. */
export function escena(dentro, propias = '') {
  const todo = propias + dentro, usadas = new Set(), falta = [todo];
  while (falta.length) for (const m of falta.pop().matchAll(/url\(#(\w+)\)|href="#(\w+)"/g)) { const id = m[1] || m[2]; if (!usadas.has(id) && defs.has(id)) { usadas.add(id); falta.push(defs.get(id)); } }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1066" preserveAspectRatio="xMidYMid slice"><defs>${[...usadas].map(i => defs.get(i)).join('')}${propias}</defs>${dentro}</svg>`.replace(/>\s+</g, '><').replace(/(\d\.\d\d)\d+/g, '$1');
}
export function guardar(id, titulo, portada, paginas) {
  const dir = raiz + 'data/cuentos/'; mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}${id}.svg`, portada);
  writeFileSync(`${dir}${id}.json`, JSON.stringify({ titulo, portada, paginas }, null, 1) + '\n');
}
