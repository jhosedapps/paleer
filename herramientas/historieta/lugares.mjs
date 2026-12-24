// Los lugares del episodio: la biblioteca, el castillo y la torre.
import { defs, en, estrella, trazo as T, dado, estante, luz, lineal, halo, lunaLlena, niebla, borroso } from './piezas.mjs';
const f = x => +x.toFixed(1), D = (id, s) => defs.set(id, s);
D('Lb', luz('Lb', { de: [.6, -1] }));                                                             // luna de la biblioteca
D('Lo', luz('Lo', { de: [0, 1], borde: '#ffe3a1', sombra: '#120a3c', fs: .5 }));                  // brillo de un libro, desde abajo
D('Lc', luz('Lc', { de: [-.7, -1], borde: '#a6f3e2', sombra: '#04101f', tinte: '#0b4a5a', ft: .16 })); // noche del castillo
D('Ll', luz('Ll', { de: [1, .3], borde: '#a6f3d6', sombra: '#050a1c', tinte: '#0b4a5a', ft: .1 }));    // lámpara a la derecha
D('Lt', luz('Lt', { de: [0, -1], borde: '#eaf3ff', sombra: '#0a1030', tinte: '#2a3a80', ft: .12 }));   // luna en la torre
const sil = (id, c, b, de) => D(id, `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feFlood flood-color="${c}"/><feComposite in2="SourceAlpha" operator="in" result="s"/><feOffset in="SourceAlpha" dx="${de[0]}" dy="${de[1]}"/><feGaussianBlur stdDeviation="1.5" result="c"/><feComposite in="SourceAlpha" in2="c" operator="out" result="d"/><feFlood flood-color="${b}" flood-opacity=".85"/><feComposite in2="d" operator="in" result="r"/><feMerge><feMergeNode in="s"/><feMergeNode in="r"/></feMerge></filter>`);
sil('Sc', '#081522', '#7fe0cb', [0, 5]); sil('Sd', '#0c0a22', '#ffe3a1', [0, 5]);
D('gn', lineal('gn', '#0d0930', '#241a5e', '#3d2c86')); D('gp', lineal('gp', '#3a2a78', '#1a1140')); D('gc', lineal('gc', '#071524', '#123a4c', '#3f8f94', '#8fd0c4'));
D('gm', lineal('gm', '#133042', '#0a1a28')); D('gt', lineal('gt', '#0c1436', '#1f3268', '#3d5796')); D('gmad', lineal('gmad', '#4a3446', '#2a1c2e'));
D('hor', halo('hor', '#ffe1a0', .9, .4)); D('hmo', halo('hmo', '#a78bff', .7, .35)); D('hve', halo('hve', '#8ff0d0', .7, .35)); D('haz', halo('haz', '#cfe2ff', .75, .35));
D('ray', '<linearGradient id="ray" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#efe4ff" stop-opacity="0"/><stop offset=".25" stop-color="#efe4ff" stop-opacity=".38"/><stop offset="1" stop-color="#efe4ff" stop-opacity="0"/></linearGradient>');
D('vin', '<radialGradient id="vin" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#04020c" stop-opacity="0"/><stop offset="1" stop-color="#04020c" stop-opacity=".75"/></radialGradient>');
export const orillas = h => `<rect width="800" height="${h}" fill="url(#vin)"/>`;
export const ventana = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r * 1.12}" fill="#1a1140"/><circle cx="${x}" cy="${y}" r="${r}" fill="#2e3f94"/><g clip-path="url(#cv${Math.round(x)}_${Math.round(y)})">${lunaLlena(x + r * .2, y - r * .1, r * .42)}${[[-.6, -.5], [-.4, .5], [.75, -.55], [-.7, .1], [.6, .6]].map(([a, b]) => estrella(x + a * r, y + b * r, r * .05, '#fff')).join('')}</g><clipPath id="cv${Math.round(x)}_${Math.round(y)}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath><path d="M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}" stroke="#1a1140" stroke-width="${r * .07}"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#6a51b8" stroke-width="${r * .09}"/>`;
/* pared de estantes de fondo, desenfocada, para los planos cercanos */
export const fondoLibros = (h, s, { o = .45, f: borra = 'b6', filas = 4 } = {}) => `<g filter="url(#${borra})">${estante(-30, -30, 430, h + 60, s, { filas })}${estante(400, -30, 430, h + 60, s + 9, { filas })}</g><rect width="800" height="${h}" fill="#120a38" opacity="${o}"/>`;
export const piso = (y, h, c1 = '#3a2a72', c2 = '#1a1140') => `<rect y="${y}" width="800" height="${h - y}" fill="${c1}"/>${[0, 1, 2, 3, 4, 5].map(i => `<path d="M0 ${f(y + (h - y) * (i / 6) ** 1.7)}H800" stroke="${c2}" stroke-width="${2 + i}"/>`).join('')}${[-6, -4, -2.6, -1.4, -.4, .4, 1.4, 2.6, 4, 6].map(i => `<path d="M${400 + i * 75} ${y}L${400 + i * 230} ${h}" stroke="${c2}" stroke-width="3"/>`).join('')}`;
/* piedra */
export function piedra(x, y, w, h, s, { t = 74, c = ['#1c4152', '#214a5c', '#183a4a', '#26536a'], junta = '#0c2431' } = {}) {
  const R = dado(s); let r = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${junta}"/>`;
  for (let j = 0, b = y; b < y + h; j++, b += t) for (let a = x - (j % 2 ? t * .8 : 0) - R() * 20; a < x + w;) { const L = t * (1.2 + R() * .9); r += `<rect x="${f(a + 2)}" y="${f(b + 2)}" width="${f(L - 5)}" height="${t - 5}" rx="7" fill="${c[Math.floor(R() * c.length)]}"/>`; if (R() < .3) r += `<path d="M${f(a + L * .3)} ${f(b + t * .3)}h${f(L * .25)}" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".07"/>`; a += L; }
  return r;
}
export const C2 = ['#2c3d78', '#34478a', '#26356c', '#3b5096'];
/* castillo a contraluz; la base queda en (x, y) */
export function castillo(x, y, k) {
  const torre = (a, w, h, t, c) => `<rect x="${a - w / 2}" y="${-h}" width="${w}" height="${h + 40}" fill="${c}"/><path d="M${a - w / 2 - 12} ${-h}L${a} ${-h - t}L${a + w / 2 + 12} ${-h}Z" fill="#0b1f30"/><path d="M${a - w / 2} ${-h}h8v${h}h-8Z" fill="#8fe8d6" opacity=".22"/>`;
  const v = (a, b, w = 14, l = 26) => `<circle cx="${a}" cy="${b}" r="${w * 2.6}" fill="url(#hve)" opacity=".7"/><path d="M${a - w / 2} ${b + l / 2}V${b - l / 4}Q${a} ${b - l} ${a + w / 2} ${b - l / 4}V${b + l / 2}Z" fill="#e8ffd9"/>`;
  const alm = (a, b, w, n) => Array.from({ length: n }, (_, i) => `<rect x="${f(a + i * w / n)}" y="${b - 16}" width="${f(w / n * .58)}" height="18" fill="#143346"/>`).join('');
  return en(x, y, k, `<path d="M-360 260Q-300 120 -210 60L-160 0H160L215 70Q300 130 360 260Z" fill="#0d2536"/><path d="M-160 0L-210 60Q-250 90 -280 160L-200 90L-150 130L-90 40L-20 110L40 30Z" fill="#17394c" opacity=".8"/>
${torre(-120, 58, 200, 90, '#12303f')}${torre(124, 50, 170, 80, '#12303f')}<rect x="-120" y="-130" width="240" height="140" fill="#143346"/>${alm(-120, -130, 240, 9)}${torre(-40, 74, 300, 130, '#173b4f')}${torre(58, 60, 390, 140, '#143346')}${torre(6, 40, 210, 70, '#1b4358')}
${v(-40, -240)}${v(-40, -170)}${v(58, -330, 16, 32)}${v(124, -120)}${v(-120, -150)}${v(-78, -70, 12, 22)}${v(92, -70, 12, 22)}<path d="M-26 10V-46Q0 -78 26 -46V10Z" fill="#061019"/>`);
}
export const murcielago = (x, y, k, g = 0) => en(x, y, k, '<path d="M0 -6L6 -14L8 -4Q26 -26 54 -16Q42 -8 44 6Q30 -2 24 10Q14 2 0 14Q-14 2 -24 10Q-30 -2 -44 6Q-42 -8 -54 -16Q-26 -26 -8 -4L-6 -14Z" fill="#071320"/>', g);
/* puerta con arco; abre: 0 cerrada, 1 abierta */
export function puerta(x, y, w, h, { brillo = 0 } = {}) {
  const a = w / 2, d = (m = 0) => `M${x - a - m} ${y}V${y - h + a - m * .3}Q${x - a - m} ${y - h - m} ${x} ${y - h - m}Q${x + a + m} ${y - h - m} ${x + a + m} ${y - h + a - m * .3}V${y}Z`, id = `pu${Math.round(x)}`;
  return `<path d="${d(34)}" fill="#0d2431"/><path d="${d(22)}" fill="#3a6a7c"/><path d="${d(4)}" fill="#0a1a24"/><clipPath id="${id}"><path d="${d()}"/></clipPath><g clip-path="url(#${id})"><rect x="${x - a}" y="${y - h}" width="${w}" height="${h}" fill="url(#gmad)"/>${[1, 2, 3, 4, 5].map(i => `<path d="M${f(x - a + w * i / 6)} ${y - h}V${y}" stroke="#1a1020" stroke-width="5"/>`).join('')}${[.16, .74].map(q => `<rect x="${x - a}" y="${f(y - h * q - 16)}" width="${w}" height="32" fill="#6d7ba0"/><rect x="${x - a}" y="${f(y - h * q - 16)}" width="${w}" height="7" fill="#aebbe0"/>${[0, 1, 2, 3, 4, 5].map(i => `<circle cx="${f(x - a + w * (i + .5) / 6)}" cy="${f(y - h * q)}" r="6" fill="#dfe6ff"/>`).join('')}`).join('')}</g>
<circle cx="${f(x + a * .56)}" cy="${f(y - h * .33)}" r="24" fill="none" stroke="#c3cdf0" stroke-width="9"/><rect x="${f(x + a * .56 - 14)}" y="${f(y - h * .33 - 38)}" width="28" height="24" rx="6" fill="#8d9ac4"/>${brillo ? `<path d="${d()}" fill="none" stroke="#ffe9ad" stroke-width="${10 * brillo}" filter="url(#b6)"/><path d="${d()}" fill="none" stroke="#fff6d8" stroke-width="${4 * brillo}"/>` : ''}`;
}
D('bb', borroso('bb', 26));
