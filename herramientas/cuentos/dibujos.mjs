// Piezas para dibujar los cuentos de Peques con la pandilla. Los personajes salen de los dibujos aprobados
// (data/pandilla/*.svg); aquí solo cambian brazos, mirada y accesorios. Los pies quedan en (0,0) y miden unos 260 de alto.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const raiz = new URL('../../', import.meta.url).pathname;

/* ---------- la pandilla ---------- */
export const defs = new Map(), cuerpo = {};
for (const id of ['leechuza', 'anteojo', 'tucuento', 'topoema', 'anonimono']) {
  const s = readFileSync(`${raiz}data/pandilla/${id}.svg`, 'utf8');
  for (const m of s.matchAll(/<(linearGradient|radialGradient|clipPath) id="(\w+)".*?<\/\1>/gs)) defs.set(m[2], m[0]);
  cuerpo[id] = s.slice(s.indexOf('>', s.indexOf('<g transform="translate(')) + 1, s.lastIndexOf('</g></svg>'));
}
export const parte = (s, desde, hasta) => { const a = s.indexOf(desde), b = hasta ? s.indexOf(hasta, a) : s.length; if (a < 0 || b < 0) throw new Error('Cambió el dibujo: ' + (a < 0 ? desde : hasta)); return [s.slice(0, a), s.slice(a, b), s.slice(b)]; };

export const en = (x, y, k, s, giro = 0) => `<g transform="translate(${x} ${y})${giro ? ` rotate(${giro})` : ''} scale(${k})">${s}</g>`;
export const espejo = s => `<g transform="scale(-1 1)">${s}</g>`;
export const estrella = (x, y, R, c = '#ffe08a', o = 1, r = R * .45) => {
  let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; d += (i ? 'L' : 'M') + (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1); }
  return `<path d="${d}Z" fill="${c}" stroke="${c}" stroke-width="${(R * .18).toFixed(1)}" stroke-linejoin="round" opacity="${o}"/>`;
};
export const brillo = (x, y, r, c = '#fff') => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${c}"/>`;

export const ojo = (x, y, r, [dx, dy]) => { const a = dx * r * .3, b = dy * r * .3; return `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.12}" fill="#17112b"/><ellipse cx="${x + a * .6}" cy="${y + r * .18 + b * .6}" rx="${r * .8}" ry="${r * .84}" fill="url(#ib)"/><ellipse cx="${x + a}" cy="${y + b}" rx="${r * .45}" ry="${r * .52}" fill="#17112b"/><circle cx="${x - r * .3 + a}" cy="${y - r * .4 + b * .7}" r="${r * .3}" fill="#fff"/><circle cx="${x + r * .36 + a * .5}" cy="${y + r * .42 + b * .5}" r="${r * .15}" fill="#fff" opacity=".9"/>`; };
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
/* con las gafas puestas y sin libro */
export const anteojoConGafas = o => anteojo({ gafas: 'no', ...o }) + `<g transform="translate(0 -182)">${gafas().replace(' class="gafas"', '').replace('fill-opacity=".62"', 'fill-opacity=".14"')}</g>`;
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

/* ---------- más gestos ---------- */
const quieta = (() => { // alas abajo y sin la estrella en la mano
  const [a, , b] = parte(cuerpo.leechuza, '<path d="M88 -148C122 -176', '<path d="M0 -222');
  return parte(`${a}<path d="M88 -148C122 -106 108 -50 72 -30C56 -62 62 -112 88 -148Z" fill="url(#lw)"/>${b}`, '<path d="M138.0 -279')[0];
})();
const cerrados = '<path d="M-57 -186Q-37 -164 -17 -186M17 -186Q37 -164 57 -186" fill="none" stroke="#2a2140" stroke-width="6" stroke-linecap="round"/>';
const [q1, , q2] = parte(quieta, '<ellipse cx="-37" cy="-184"', '<path d="M-9 -160');
export const libro = (x, y, k, c, g = 0) => en(x, y, k, `<path d="M0 8Q-30 -8 -62 2L-62 -44Q-30 -54 0 -38Q30 -54 62 -44L62 2Q30 -8 0 8Z" fill="${c}"/><path d="M0 0Q-28 -14 -56 -5L-56 -48Q-28 -56 0 -42Z" fill="#fff6e6"/><path d="M0 0Q28 -14 56 -5L56 -48Q28 -56 0 -42Z" fill="#f1e4cd"/>`, g);
export const leechuzaQuieta = quieta;
export const leechuzaDuerme = q1 + cerrados + q2;
const alas = '<ellipse cx="-64" cy="-46" rx="15" ry="24" transform="rotate(-24 -64 -46)" fill="#6a4ce0"/><ellipse cx="64" cy="-46" rx="15" ry="24" transform="rotate(24 64 -46)" fill="#6a4ce0"/>';
export const leechuzaLee = quieta + libro(0, -24, 1.08, '#38bfa7') + alas;

/* ojos: 'feliz' | 'abiertos' | 'miedo' | 'fuerte' (apretados) · manos: [[x, y], [x, y]] */
export function topoemaCon({ ojos = 'feliz', mira = [0, 0], boca = 'sonrisa', manos = [[-62, -58], [62, -58]], bufanda = true } = {}) {
  let c = cuerpo.topoema; c = parte(c, '<g transform="translate(-6 -26)')[0];
  if (!bufanda) c = parte(c, '<path d="M-86 -104')[0];
  if (ojos !== 'feliz') {
    const [a, , b] = parte(c, '<path d="M-52 -162', '<ellipse cx="0" cy="-132"');
    const cejas = ojos === 'abiertos' ? '<path d="M-54 -198Q-40 -208 -26 -200M54 -198Q40 -208 26 -200" fill="none" stroke="#6c5d96" stroke-width="5" stroke-linecap="round"/>' : '<path d="M-58 -190Q-42 -196 -28 -206M58 -190Q42 -196 28 -206" fill="none" stroke="#6c5d96" stroke-width="5" stroke-linecap="round"/>';
    c = a + cejas + (ojos === 'fuerte' ? '<path d="M-52 -176L-30 -168L-52 -160M52 -176L30 -168L52 -160" fill="none" stroke="#2a2140" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>' : `<ellipse cx="-38" cy="-172" rx="20" ry="21" fill="#fff"/><ellipse cx="38" cy="-172" rx="20" ry="21" fill="#fff"/>${ojo(-38, -171, 15, mira)}${ojo(38, -171, 15, mira)}`) + b;
  }
  if (boca !== 'sonrisa') {
    const [a, , b] = parte(c, '<path d="M-12 -122Q0', '<ellipse cx="-58" cy="-138"');
    c = a + { nervios: '<path d="M-13 -117Q-7 -124 -1 -118T12 -119" fill="none" stroke="#3a2748" stroke-width="4" stroke-linecap="round"/>', oh: '<ellipse cx="0" cy="-117" rx="7" ry="8" fill="#3a2748"/>', risa: '<path d="M-15 -125Q0 -121 15 -125Q13 -105 0 -105Q-13 -105 -15 -125Z" fill="#3a2748"/><path d="M-8 -111Q0 -117 8 -111Q4 -106 0 -106Q-4 -106 -8 -111Z" fill="#ff9fc0"/>' }[boca] + b;
  }
  const mano = ([x, y], l) => `<path d="M${74 * l} -88Q${(x + 80 * l) / 2 + 10 * l} ${(y - 88) / 2 + 8} ${x} ${y}" fill="none" stroke="#8d7cba" stroke-width="24" stroke-linecap="round"/>${pata(x, y)}`;
  return c + manos.map((m, i) => m ? mano(m, i ? 1 : -1) : '').join('');
}
export const pata = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="17" ry="15" fill="#f7a3bf"/><path d="M${x - 9} ${y - 10}v-9M${x} ${y - 13}v-10M${x + 9} ${y - 10}v-9" stroke="#fbd0de" stroke-width="6" stroke-linecap="round"/>`;
export const bufanda = (x, y, k, g = 0) => en(x, y, k, '<path d="M-86 -104Q0 -66 86 -104Q92 -88 88 -78Q0 -40 -88 -78Q-92 -90 -86 -104Z" fill="#38bfa7"/><path d="M50 -82L80 -84L88 -26L60 -22Z" fill="#2da592"/><path d="M62 -22L62 -12M72 -23L73 -13M83 -25L85 -15" stroke="#38bfa7" stroke-width="5" stroke-linecap="round"/>', g);

export const banano = (x, y, k, g = 0) => en(x, y, k, '<path d="M-44 -22Q-20 26 40 10Q48 6 44 -2Q4 4 -28 -32Q-40 -34 -44 -22Z" fill="#ffd84d"/><path d="M-38 -20Q-10 14 40 4" fill="none" stroke="#f0b92e" stroke-width="4" stroke-linecap="round"/><path d="M-42 -24L-46 -40L-34 -38L-28 -30Z" fill="#8a6a2f"/><circle cx="43" cy="3" r="5" fill="#8a6a2f"/>', g);
export const cascara = (x, y, k, g = 0) => en(x, y, k, '<path d="M0 -26Q-8 0 -42 20Q-30 28 -14 14Q-14 30 -4 40Q8 28 8 12Q24 26 42 20Q14 2 8 -26Z" fill="#ffd84d"/><path d="M-2 -16Q-6 10 -4 38M4 -14Q12 8 40 19" fill="none" stroke="#fff1b0" stroke-width="5" stroke-linecap="round"/><rect x="-5" y="-38" width="13" height="16" rx="4" fill="#8a6a2f"/>', g);
/* pose: 'normal' | 'lupa' | 'duerme' · cola: lo que lleva colgado en la cola */
export function anonimonoCon({ pose = 'normal', cola = '', boca = '', mano = '' } = {}) {
  let c = pose === 'lupa' ? anonimonoLupa : cuerpo.anonimono;
  if (pose === 'duerme') { const [a, , b] = parte(c, '<ellipse cx="-38" cy="-185"', '<path d="M-6 -146'); c = `${a}<ellipse cx="-38" cy="-185" rx="25" ry="24" fill="#cbb8ff"/><ellipse cx="38" cy="-185" rx="25" ry="24" fill="#cbb8ff"/><path d="M-55 -183Q-38 -168 -21 -183M21 -183Q38 -168 55 -183" fill="none" stroke="#2a2140" stroke-width="6" stroke-linecap="round"/>${b}`; }
  if (boca && pose !== 'lupa') { const [a, , b] = parte(c, '<path d="M-18 -134Q4', '<path d="M-40 -122Q0'); c = a + { risa: '<path d="M-18 -139Q2 -133 22 -139Q20 -117 2 -117Q-16 -117 -18 -139Z" fill="#3a2748"/><path d="M-8 -123Q2 -130 12 -123Q8 -118 2 -118Q-4 -118 -8 -123Z" fill="#ff9fc0"/>', oh: '<ellipse cx="0" cy="-131" rx="8" ry="9" fill="#3a2748"/>' }[boca] + b; }
  if (cola) { const i = c.indexOf('/>') + 2; c = c.slice(0, i) + cola + c.slice(i); }
  return c + mano;
}

/* lo que el niño puede tocar: salta y Tucuento dice la frase */
export const toca = (di, s) => `<g class="toca" data-di="${di}">${s}</g>`;
export const letra = (t, x, y, z, g, c) => `<text transform="translate(${x} ${y}) rotate(${g})" font-family="Outfit,system-ui,sans-serif" font-size="${z}" font-weight="800" fill="${c}" stroke="#fff" stroke-width="${z * .16}" paint-order="stroke" stroke-linejoin="round" text-anchor="middle">${t}</text>`;
export const lombriz = (x, y, k = 1) => en(x, y, k, '<path d="M70 -4Q46 12 24 -6T-14 -8Q-26 -6 -26 -34" fill="none" stroke="#d9779b" stroke-width="25" stroke-linecap="round"/><path d="M70 -4Q46 12 24 -6T-14 -8Q-26 -6 -26 -34" fill="none" stroke="#ffa9c4" stroke-width="20" stroke-linecap="round"/><circle cx="-26" cy="-44" r="20" fill="#ffa9c4"/><circle cx="-33" cy="-47" r="4.6" fill="#17112b"/><circle cx="-18" cy="-47" r="4.6" fill="#17112b"/><path d="M-31 -37q5 5 10 0" fill="none" stroke="#7d2f50" stroke-width="2.6" stroke-linecap="round"/><path d="M-42 -29Q-26 -18 -9 -29L-8 -20Q-26 -10 -43 -20Z" fill="#8f6dff"/>');
export const corazon = (x, y, k, c = '#ff9fc0') => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 26C-40 2 -34 -26 -16 -26Q-4 -26 0 -14Q4 -26 16 -26C34 -26 40 2 0 26Z" fill="${c}"/>`;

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
  portada = portada.replace(/ class="toca" data-di="[^"]*"/g, '');
  const dir = raiz + 'data/cuentos/'; mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}${id}.svg`, portada);
  writeFileSync(`${dir}${id}.json`, JSON.stringify({ titulo, portada, paginas }, null, 1) + '\n');
}
