// Los personajes de la historieta. La pandilla usa el dibujo aprobado (data/pandilla/*.svg) con más gestos;
// Drácula y Borrador son diseños propios. Los pies quedan en (0,0).
import { defs, cuerpo, parte, en, estrella, anteojoConGafas, topoemaCon, pata } from '../cuentos/dibujos.mjs';
export { en, estrella, topoemaCon, pata };
const lin = (id, a, b) => defs.set(id, `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`);
const T = (d, c, w, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
export const trazo = T;
/* azar con semilla, para que el dibujo salga siempre igual */
export const dado = s => () => (s = s * 16807 % 2147483647) / 2147483647;

/* k agranda o achica la pupila; est pone la estrella en el brillo; tapa baja el párpado (0 a 1) con el color piel */
export function ojo(x, y, r, [dx, dy] = [0, 0], g = 'ib', { est = false, k = 1, tapa = 0, piel = '#fff', linea = '#2a2140' } = {}) {
  const a = dx * r * .32, b = dy * r * .32, id = `oj${Math.round(x * 7 + 999)}_${Math.round(-y * 3)}_${Math.round(tapa * 100)}_${Math.round(r * 10)}`;
  let s = `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.12}" fill="#17112b"/><ellipse cx="${x + a * .6}" cy="${y + r * .16 + b * .6}" rx="${r * .81}" ry="${r * .86}" fill="url(#${g})"/><ellipse cx="${x + a}" cy="${y + b}" rx="${r * .45 * k}" ry="${r * .52 * k}" fill="#17112b"/>`
    + (est ? estrella(x - r * .28 + a, y - r * .38 + b * .7, r * .42, '#fff') : `<circle cx="${x - r * .3 + a}" cy="${y - r * .4 + b * .7}" r="${r * .3}" fill="#fff"/>`) + `<circle cx="${x + r * .36 + a * .5}" cy="${y + r * .42 + b * .5}" r="${r * .15}" fill="#fff" opacity=".9"/>`;
  if (tapa) { const h = y - r * 1.12 + r * 2.24 * tapa; s += `<clipPath id="${id}"><ellipse cx="${x}" cy="${y}" rx="${r + 1}" ry="${r * 1.12 + 1}"/></clipPath><path clip-path="url(#${id})" d="M${x - r - 4} ${y - r * 1.4}H${x + r + 4}V${h}Q${x} ${h + r * .22} ${x - r - 4} ${h}Z" fill="${piel}"/>` + T(`M${x - r} ${h + 1}Q${x} ${h + r * .24} ${x + r} ${h + 1}`, linea, 5); }
  return s;
}
export const cerrado = (x, y, r, c = '#2a2140') => T(`M${x - r} ${y}Q${x} ${y + r * 1.1} ${x + r} ${y}`, c, 6);
export const feliz = (x, y, r, c = '#2a2140') => T(`M${x - r} ${y + 6}Q${x} ${y - r} ${x + r} ${y + 6}`, c, 6);
export const lagrima = (x, y, k = 1, c = '#9fe4ff') => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 -14C10 0 11 5 11 9A11 11 0 0 1 -11 9C-11 5 -10 0 0 -14Z" fill="${c}"/><path transform="translate(${x} ${y}) scale(${k})" d="M-5 8A6 6 0 0 0 0 14" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;

/* ---------- Leechuza ----------
   alas: 'abajo' | 'arriba' | 'senala' | 'vuela' | 'frente' | null · ojos: 'abiertos' | 'sorpresa' | 'cerrados' | 'feliz' · cejas: 'enojo' | 'pena' */
const ALA = {
  abajo: 'M88 -148C122 -106 108 -50 72 -30C56 -62 62 -112 88 -148Z', arriba: 'M88 -148C122 -176 136 -214 128 -240C100 -226 74 -186 74 -140Z',
  senala: 'M70 -146C112 -158 158 -160 196 -146C186 -136 184 -134 172 -130C174 -122 160 -116 150 -116C146 -106 112 -98 72 -96Z',
  vuela: 'M62 -168C110 -236 200 -262 268 -236C262 -222 254 -214 240 -208C246 -196 226 -184 212 -182C212 -168 192 -156 178 -156C174 -140 122 -112 72 -104Z',
  baja: 'M66 -160C130 -170 196 -140 232 -84C216 -82 206 -84 196 -90C194 -76 176 -74 164 -80C158 -68 140 -68 130 -76C116 -66 90 -72 70 -90Z'
};
const ala = (t, l) => t ? `<g${l < 0 ? ' transform="scale(-1 1)"' : ''}><path d="${ALA[t]}" fill="url(#lw)"/>${t === 'vuela' ? T('M92 -150Q160 -200 222 -214M96 -132Q150 -160 196 -178', '#a78bff', 4, ' opacity=".5"') : ''}</g>` : '';
export function leechuza({ ojos = 'abiertos', mira = [0, 0], cejas = '', pico = 'cerrado', alas = ['abajo', 'abajo'], patas = true, delante = '' } = {}) {
  const c = cuerpo.leechuza, base = c.slice(patas ? 0 : c.indexOf('<path d="M0 -258'), c.indexOf('<path d="M-88 -148')), cara = parte(c, '<path d="M0 -222', '<ellipse cx="-37" cy="-184"')[1];
  const r = ojos === 'sorpresa' ? 28 : 25;
  const oj = ojos === 'cerrados' ? cerrado(-37, -184, 20) + cerrado(37, -184, 20) : ojos === 'feliz' ? feliz(-37, -184, 20) + feliz(37, -184, 20) : ojo(-37, -184, r, mira, 'iy', { est: ojos !== 'sorpresa', k: ojos === 'sorpresa' ? .62 : 1 }) + ojo(37, -184, r, mira, 'iy', { est: ojos !== 'sorpresa', k: ojos === 'sorpresa' ? .62 : 1 });
  const cj = cejas === 'enojo' ? '<path d="M-70 -218L-14 -198L-16 -188L-68 -206Z M70 -218L14 -198L16 -188L68 -206Z" fill="#5a3fd0" stroke="#5a3fd0" stroke-width="4" stroke-linejoin="round"/>' : cejas === 'pena' ? T('M-62 -212Q-42 -222 -22 -226M62 -212Q42 -222 22 -226', '#7a58ee', 6) : '';
  const pk = pico === 'cerrado' ? '<path d="M-9 -160Q0 -168 9 -160Q8 -142 0 -134Q-8 -142 -9 -160Z" fill="#ffb347"/>' : '<path d="M-11 -150Q0 -156 11 -150Q10 -128 0 -122Q-10 -128 -11 -150Z" fill="#3a2748"/><path d="M-6 -134Q0 -139 6 -134Q4 -126 0 -124Q-4 -126 -6 -134Z" fill="#ff9fc0"/><path d="M-11 -160Q0 -170 11 -160Q10 -150 0 -143Q-10 -150 -11 -160Z" fill="#ffb347"/>';
  const bl = '<ellipse cx="-52" cy="-148" rx="13" ry="7.5" fill="#ff9fc0" opacity=".5"/><ellipse cx="52" cy="-148" rx="13" ry="7.5" fill="#ff9fc0" opacity=".5"/>';
  return `${base}${ala(alas[0], -1)}${ala(alas[1], 1)}${cara}${oj}${cj}${pk}${bl}${delante}`;
}

/* ---------- Tucuento ---------- */
const ALAT = {
  abajo: 'M88 -146C110 -104 100 -52 68 -34C54 -64 60 -112 88 -146Z', arriba: 'M84 -138C94 -176 116 -200 132 -206C140 -170 122 -128 80 -108Z',
  frente: 'M82 -140C116 -128 122 -96 96 -76C84 -66 60 -70 52 -80C62 -94 70 -112 82 -140Z', senala: 'M76 -140C118 -150 160 -148 186 -132C168 -112 116 -96 74 -96Z'
};
export function tucuento({ ojos = 'abiertos', mira = [0, 0], pico = 'cerrado', alas = ['abajo', 'abajo'], mochila = true } = {}) {
  const c = cuerpo.tucuento, base = c.slice(0, c.indexOf('<ellipse cx="-44" cy="-180"')), pk = parte(c, '<clipPath id="bk">', '<path d="M-88 -146')[1], bolsa = parte(c, '<path d="M-86 -128', '<text')[1];
  const o = { k: ojos === 'sorpresa' ? .6 : 1, tapa: ojos === 'aburrido' ? .46 : 0, piel: '#e9dcc4' };
  const oj = ojos === 'feliz' ? feliz(-44, -184, 19) + feliz(44, -184, 19) : ojos === 'fuerte' ? T('M-60 -194L-34 -182L-60 -170M60 -194L34 -182L60 -170', '#2a2140', 7) : ojo(-44, -180, 24, mira, 'it', o) + ojo(44, -180, 24, mira, 'it', o);
  const boca = pico === 'abierto' ? '<path d="M-24 -138Q0 -128 24 -138Q22 -96 0 -66Q-22 -96 -24 -138Z" fill="#3a1f3f"/><path d="M-10 -96Q0 -106 10 -96Q6 -80 0 -74Q-6 -80 -10 -96Z" fill="#ff9fc0"/><path d="M-20 -106Q0 -66 20 -106Q16 -72 0 -58Q-16 -72 -20 -106Z" fill="#ff8a5c"/>' : '';
  const a = (t, l) => t ? `<g${l < 0 ? ' transform="scale(-1 1)"' : ''}><path d="${ALAT[t]}" fill="#3b459e"/></g>` : '';
  return `${base}${oj}<ellipse cx="-54" cy="-140" rx="13" ry="7.5" fill="#ff9a7a" opacity=".5"/><ellipse cx="54" cy="-140" rx="13" ry="7.5" fill="#ff9a7a" opacity=".5"/>${boca}${pico === 'abierto' ? `<g transform="translate(0 -16)">${pk}</g>` : pk}${a(alas[0], -1)}${mochila ? bolsa : ''}${a(alas[1], 1)}`;
}

/* ---------- Anteojo ---------- */
export const anteojo = o => anteojoConGafas(o);

/* ---------- Anónimono ---------- manos: [[x, y, codoX, codoY] | null, …] */
const BM = {
  serio: T('M-14 -132Q2 -138 18 -132', '#3a2748', 4.5), pena: T('M-14 -128Q2 -140 18 -128', '#3a2748', 4.5), oh: '<ellipse cx="0" cy="-131" rx="8" ry="9" fill="#3a2748"/>',
  sonrisa: T('M-18 -134Q4 -118 22 -138', '#3a2748', 4.5), risa: '<path d="M-18 -139Q2 -133 22 -139Q20 -117 2 -117Q-16 -117 -18 -139Z" fill="#3a2748"/><path d="M-8 -123Q2 -130 12 -123Q8 -118 2 -118Q-4 -118 -8 -123Z" fill="#ff9fc0"/>'
};
export function anonimono({ mira = [0, 0], boca = 'sonrisa', tapa = 0, manos = [[-50, -52, -74, -74], [78, -124, 80, -92]], delante = '', ojos = 'abiertos', antifaz = true } = {}) {
  const c = cuerpo.anonimono, conA = c.slice(0, c.indexOf('<ellipse cx="-36" cy="-184"')), iA = conA.indexOf('<path d="M0 -204C'), a = antifaz ? conA : conA.slice(0, iA) + conA.slice(conA.indexOf('/>', iA) + 2) + T('M-60 -214Q-42 -226 -24 -224M60 -214Q42 -226 24 -224', '#8a5a30', 6), cuello = parte(c, '<path d="M-40 -122Q0', '<path d="M46 -86Q80')[1];
  const o = { tapa, piel: antifaz ? '#d9ccff' : '#f0d0a8', k: ojos === 'sorpresa' ? .6 : 1 };
  const brazo = (m, l) => { if (!m) return ''; const d = `M${46 * l} -86Q${m[2]} ${m[3]} ${m[0]} ${m[1]}`; return T(d, '#8a5a30', 22) + T(d, '#b87d49', 18) + `<circle cx="${m[0]}" cy="${m[1]}" r="12.5" fill="#f6cfa8"/>`; };
  const oj = ojos === 'feliz' ? feliz(-38, -184, 16) + feliz(38, -184, 16) : ojo(-38 + mira[0] * 4, -184 + mira[1] * 3, 18, mira, 'im', o) + ojo(38 + mira[0] * 4, -184 + mira[1] * 3, 18, mira, 'im', o);
  return `${a}${oj}<path d="M-6 -146h1M6 -146h1" stroke="#8a5a35" stroke-width="6" stroke-linecap="round"/>${BM[boca]}${cuello}${delante}${brazo(manos[0], -1)}${brazo(manos[1], 1)}`;
}

/* ---------- Drácula ---------- Como lo describe Stoker: viejo alto, bigote blanco largo, cejas enormes, frente alta,
   orejas en punta, de negro de pies a cabeza y con una lámpara de plata. */
lin('dp', '#f1ecfb', '#c9bfe2'); lin('dc', '#3a3358', '#17132a'); lin('dt', '#2c2646', '#120f22'); lin('di', '#5b3a86', '#f0b24a'); lin('ag', '#f3f6ff', '#8d97b8');
defs.set('lz', '<radialGradient id="lz"><stop stop-color="#d9ffe9" stop-opacity=".9"/><stop offset=".35" stop-color="#7fe8c8" stop-opacity=".4"/><stop offset="1" stop-color="#7fe8c8" stop-opacity="0"/></radialGradient>');
export const lampara = (x, y, k = 1) => en(x, y, k, `<circle cy="-62" r="150" fill="url(#lz)"/><path d="M-26 0H26L18 -12H-18Z" fill="url(#ag)"/><rect x="-6" y="-30" width="12" height="20" fill="#a9b2cf"/><path d="M-30 -44Q-30 -26 0 -26Q30 -26 30 -44Q52 -46 58 -58L40 -54H-30Z" fill="url(#ag)"/>${T('M-30 -50Q-56 -52 -50 -34Q-46 -22 -28 -32', '#a9b2cf', 6)}<path d="M50 -60C36 -82 52 -92 50 -116C70 -94 72 -74 50 -60Z" fill="#8ff0cf"/><path d="M51 -64C44 -76 52 -82 51 -96C61 -82 62 -72 51 -64Z" fill="#fbfff0"/>`);
export function caraDracula({ mira = [0, 0], tapa = .5, boca = 'aburrida', cejas = 0, giro = 0, ojos = '' } = {}) {
  const piel = '#dcd3ee', o = { tapa, piel, linea: '#463a63' };
  const ceja = l => `<g transform="scale(${l} 1)"><path transform="translate(0 ${-cejas})" d="M8 -20Q14 -36 34 -40Q52 -44 66 -30Q58 -33 54 -30Q56 -26 54 -22Q46 -28 40 -26Q40 -21 36 -18Q28 -24 24 -20Q22 -16 18 -12Q14 -16 8 -20Z" fill="#fff" stroke="#b3a7cf" stroke-width="2.5" stroke-linejoin="round"/></g>`;
  const oreja = l => `<g transform="scale(${l} 1)"><path d="M60 6C72 -10 82 -24 96 -34C98 -12 90 18 62 30Z" fill="#d3c8e8"/><path d="M68 8C76 -4 82 -12 89 -19C89 -4 82 12 68 20Z" fill="#b19fd0"/></g>`;
  const atras = '<path d="M0 -122C-36 -138 -66 -122 -74 -96C-98 -90 -106 -60 -92 -40C-106 -20 -96 6 -78 10L78 10C96 6 106 -20 92 -40C106 -60 98 -90 74 -96C66 -122 36 -138 0 -122Z" fill="#e9e3f6"/>';
  const pelo = l => `<g transform="scale(${l} 1)"><path d="M-2 -124C40 -138 78 -108 82 -62C86 -40 82 -16 70 4C62 -8 66 -26 62 -38C54 -64 30 -80 -2 -84Z" fill="#fff"/>${T('M8 -110Q48 -108 66 -62M22 -96Q52 -84 66 -46M70 -40Q76 -24 70 -8', '#c3b8dd', 3.5)}</g>`;
  const bigote = boca === 'feliz' ? 'M0 34C10 24 28 28 40 38C52 46 66 40 74 24C78 48 62 66 40 62C22 60 8 52 0 44Z' : 'M0 34C10 26 26 28 36 42C44 54 46 74 60 92C40 92 26 80 18 62C12 52 6 46 0 46Z';
  return `<g transform="rotate(${giro})">${atras}${oreja(-1)}${oreja(1)}<path d="M0 -98C48 -98 72 -62 70 -14C68 32 44 82 0 88C-44 82 -68 32 -70 -14C-72 -62 -48 -98 0 -98Z" fill="url(#dp)"/>${pelo(-1)}${pelo(1)}${T('M-20 -58Q0 -63 20 -58', '#b9acd6', 3)}
<path d="M-62 20Q-44 40 -40 62Q-56 46 -62 20ZM62 20Q44 40 40 62Q56 46 62 20Z" fill="#a897cb" opacity=".45"/>
${ojos === 'feliz' ? feliz(-31, 4, 17) + feliz(31, 4, 17) : ojo(-31, 2, 17, mira, 'di', o) + ojo(31, 2, 17, mira, 'di', o)}${T('M-44 25Q-32 31 -20 26M44 25Q32 31 20 26', '#a897cb', 3)}${ceja(-1)}${ceja(1)}
<path d="M-7 -12Q-4 14 -14 28Q-8 40 0 39Q8 40 14 28Q4 14 7 -12Z" fill="#cbbfe4"/><path d="M-6 -10Q-3 14 -12 28" fill="none" stroke="#a897cb" stroke-width="3" stroke-linecap="round"/>
${boca === 'feliz' ? '<path d="M-20 54Q0 60 20 54Q14 74 0 74Q-14 74 -20 54Z" fill="#3a2748"/>' : boca === 'habla' ? '<ellipse cx="0" cy="62" rx="13" ry="11" fill="#3a2748"/>' : T('M-14 64Q0 58 14 64', '#5b4a7a', 4)}<path d="M-11 54L-7 66L-3 54ZM11 54L7 66L3 54Z" fill="#fff"/>
<path d="${bigote}" fill="#fff"/><path d="${bigote}" transform="scale(-1 1)" fill="#fff"/>${T(boca === 'feliz' ? 'M12 38Q30 40 46 50M-12 38Q-30 40 -46 50' : 'M12 38Q28 44 40 72M-12 38Q-28 44 -40 72', '#c3b8dd', 3)}</g>`;
}
const manoD = (x, y, g = 0, l = 1) => `<g transform="translate(${x} ${y}) rotate(${g}) scale(${l} 1)"><path d="M-16 -10Q0 -20 16 -10L18 14Q20 30 14 34Q10 32 9 20Q10 36 3 38Q-2 34 -2 22Q-3 36 -9 36Q-14 30 -12 18Q-18 26 -22 22Q-24 6 -16 -10Z" fill="#ddd3ef" stroke="#b3a5d2" stroke-width="2.5" stroke-linejoin="round"/></g>`;
const botones = ys => ys.map(y => `<circle cy="${y}" r="5" fill="url(#ag)"/>`).join('');
export function draculaSentado(o = {}) {
  return `<ellipse cx="-58" cy="-4" rx="38" ry="15" fill="#0d0a1a"/><ellipse cx="58" cy="-4" rx="38" ry="15" fill="#0d0a1a"/>
<path d="M-76 -240C-104 -200 -118 -120 -132 -60Q-150 -20 -138 -6H138Q150 -20 132 -60C118 -120 104 -200 76 -240Z" fill="url(#dt)"/>
<path d="M-62 -250Q0 -270 62 -250C92 -238 96 -170 92 -96H-92C-96 -170 -92 -238 -62 -250Z" fill="url(#dc)"/>${T('M0 -238V-110', '#0f0c1d', 4)}<g transform="translate(9 0)">${botones([-214, -186, -158, -130])}</g>
<path d="M-94 -122Q-92 -150 -56 -148Q-22 -146 -24 -112L-32 -14H-88Z" fill="#2a2443"/><path d="M94 -122Q92 -150 56 -148Q22 -146 24 -112L32 -14H88Z" fill="#2a2443"/>${T('M-84 -128Q-60 -140 -34 -126M84 -128Q60 -140 34 -126', '#51487a', 4)}
<path d="M-34 -250L-44 -286Q0 -262 44 -286L34 -250Q0 -232 -34 -250Z" fill="#211b38" stroke="#4a4170" stroke-width="3"/>
${T('M-80 -224Q-112 -180 -80 -138', '#39325a', 40)}${manoD(-56, -134, -8, -1)}
<g transform="translate(6 -330)">${caraDracula({ giro: 9, ...o })}</g>
${T('M80 -222Q124 -196 94 -140', '#211b38', 44)}${T('M94 -140Q100 -196 82 -248', '#443c69', 34)}<rect x="66" y="-262" width="34" height="12" rx="5" fill="#fff" transform="rotate(-8 82 -256)"/><path d="M58 -262Q52 -284 64 -292Q78 -304 94 -290Q104 -274 98 -260Q80 -250 58 -262Z" fill="#ddd3ef" stroke="#b3a5d2" stroke-width="2.5"/>${T('M62 -276Q72 -282 84 -276M64 -288Q74 -293 86 -288', '#b3a5d2', 2.5)}`;
}
export function draculaDePie(o = {}, { delante = '', manos = [[-60, -150], [70, -170]] } = {}) {
  return `<ellipse cx="-30" cy="-4" rx="32" ry="13" fill="#0d0a1a"/><ellipse cx="30" cy="-4" rx="32" ry="13" fill="#0d0a1a"/>
<path d="M-50 -306Q0 -322 50 -306C74 -296 80 -190 92 -16Q0 4 -92 -16C-80 -190 -74 -296 -50 -306Z" fill="url(#dc)"/>${T('M0 -296V-14', '#0f0c1d', 4)}<g transform="translate(9 0)">${botones([-272, -242, -212, -182])}</g>
<path d="M-32 -306L-42 -342Q0 -318 42 -342L32 -306Q0 -288 -32 -306Z" fill="#211b38" stroke="#4a4170" stroke-width="3"/><g transform="translate(0 -388)">${caraDracula(o)}</g>${delante}
${[-1, 1].map((l, i) => { const m = manos[i]; return m ? T(`M${60 * l} -284Q${104 * l} ${(m[1] - 230) / 2} ${m[0]} ${m[1]}`, '#443c69', 34) + manoD(m[0], m[1], 0, l) : ''; }).join('')}`;
}

/* ---------- Borrador ---------- Una hoja arrugada con forma de niño: solo alcanzaron a escribirle «Había una vez». */
const triangular = ps => { // Delaunay a lo simple: alcanza para 25 puntos
  const ts = []; const n = ps.length;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
    const [ax, ay] = ps[i], [bx, by] = ps[j], [cx, cy] = ps[k], d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)); if (Math.abs(d) < 1e-6) continue;
    const A = ax * ax + ay * ay, B = bx * bx + by * by, C = cx * cx + cy * cy, ux = (A * (by - cy) + B * (cy - ay) + C * (ay - by)) / d, uy = (A * (cx - bx) + B * (ax - cx) + C * (bx - ax)) / d, r = (ax - ux) ** 2 + (ay - uy) ** 2;
    if (ps.every(([x, y], m) => m === i || m === j || m === k || (x - ux) ** 2 + (y - uy) ** 2 > r - 1e-6)) ts.push([i, j, k]);
  } return ts;
};
export function papel(borde, dentro, semilla, claros = ['#fffdf6', '#f6f1e8', '#e4dee4', '#fbf7ee', '#d6d0de', '#efe9e6'], id = 'pp' + semilla, renglones = false) {
  const R = dado(semilla), ps = [...borde, ...dentro], d = 'M' + borde.map(p => p.join(' ')).join('L') + 'Z';
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="#efe8dc" stroke="#8d86a6" stroke-width="5" stroke-linejoin="round"/><g clip-path="url(#${id})">${triangular(ps).map(t => { const c = claros[Math.floor(R() * claros.length)]; return `<path d="M${t.map(i => ps[i].join(' ')).join('L')}Z" fill="${c}" stroke="${c}" stroke-width=".8"/>`; }).join('')}${renglones ? [-186, -166, -146, -126, -106, -86, -66, -46, -26].map((y, k) => T('M' + [-100, -60, -25, 10, 45, 75, 105].map(x => `${x} ${(y + R() * 9 - 4.5).toFixed(1)}`).join('L'), '#8fb4e6', 2.2, ' opacity=".6"')).join('') + T('M-52 -210L-55 -150L-49 -90L-53 0', '#e58fb4', 2.4, ' opacity=".6"') : ''}${dentro.map(([x, y], i) => i % 2 ? '' : T(`M${x} ${y}l${(R() * 30 - 15).toFixed(0)} ${(R() * 24 + 6).toFixed(0)}`, '#a9a1b8', 2, ' opacity=".7"')).join('')}</g>`;
}
/* tirita doblada en acordeón: brazos y piernas */
export function tirita(x1, y1, x2, y2, w = 15, n = 5) {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L; let s = '';
  for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, z = i % 2 ? 1 : -1, P = (t, o) => `${(x1 + dx * t + nx * o).toFixed(1)} ${(y1 + dy * t + ny * o).toFixed(1)}`; s += `<path d="M${P(a, -w / 2 - z * 3)}L${P(a, w / 2 - z * 3)}L${P(b, w / 2 + z * 3)}L${P(b, -w / 2 + z * 3)}Z" fill="${i % 2 ? '#d8d0d6' : '#f7f1e6'}" stroke="#8d86a6" stroke-width="2.5" stroke-linejoin="round"/>`; }
  return s;
}
export const letraM = (t, x, y, z, c, g = 0) => `<text transform="translate(${x} ${y}) rotate(${g})" font-family="Patrick" font-size="${z}" fill="${c}" text-anchor="middle">${t}</text>`;
export function borrador({ ojos = 'triste', mira = [0, 0], boca = 'pena', manos = [[-86, -40], [86, -40]], pies = true, llora = true, pagina = false, texto = '', animo = 'triste' } = {}) {
  const borde = [[-52, -14], [-70, -44], [-62, -78], [-84, -112], [-78, -152], [-56, -186], [-28, -196], [2, -214], [34, -198], [62, -188], [82, -150], [80, -112], [64, -82], [72, -42], [48, -12], [16, -18], [-18, -10]];
  const dentro = [[-46, -52], [-10, -40], [32, -50], [-40, -96], [6, -84], [46, -98], [-54, -140], [54, -140], [-26, -168], [22, -170], [0, -122]];
  const oj = x => ojos === 'cerrados' ? cerrado(x, -132, 14, '#2b2a4a') : ojos === 'feliz' ? feliz(x, -134, 15, '#2b2a4a') : `<ellipse cx="${x}" cy="-132" rx="17" ry="${ojos === 'sorpresa' ? 22 : 20}" fill="#2b2a4a"/><ellipse cx="${x}" cy="-122" rx="12" ry="8" fill="#5d6bb0" opacity=".8"/><circle cx="${x - 5 + mira[0] * 4}" cy="${-140 + mira[1] * 4}" r="6.5" fill="#fff"/><circle cx="${x + 6 + mira[0] * 3}" cy="${-125 + mira[1] * 3}" r="3.4" fill="#fff"/>` + (llora ? `<path d="M${x - 13} -117Q${x} -110 ${x + 13} -117Q${x} -104 ${x - 13} -117Z" fill="#9fe4ff"/>` : '');
  const bo = { sonrisa: T('M-13 -104Q0 -90 13 -104', '#2b2a4a', 4.5), risa: '<path d="M-15 -106Q0 -102 15 -106Q14 -86 0 -86Q-14 -86 -15 -106Z" fill="#2b2a4a"/><path d="M-8 -92Q0 -98 8 -92Q5 -87 0 -87Q-5 -87 -8 -92Z" fill="#ff9fc0"/>', pena: T('M-10 -98Q0 -106 10 -98', '#2b2a4a', 4.5), oh: '<ellipse cx="0" cy="-99" rx="6" ry="7" fill="#2b2a4a"/>', grita: '<path d="M-13 -106Q0 -112 13 -106Q15 -88 0 -88Q-15 -88 -13 -106Z" fill="#2b2a4a"/>' }[boca];
  const hoja = `<g transform="translate(0 -34) rotate(-7)"><path d="M-46 -48L44 -50L48 46L30 42L16 50L-2 43L-20 50L-46 44Z" fill="#fff8e6" stroke="#d9a94a" stroke-width="3.5" stroke-linejoin="round"/>${[-32, -20, -8, 4, 16].map((y, i) => T(`M-34 ${y}H${[34, 28, 35, 20, 32][i]}`, '#b9a37a', 4)).join('')}</g>`;
  return `${pies ? tirita(-24, -14, -30, 14, 17, 3) + tirita(22, -14, 28, 14, 17, 3) + '<path d="M-48 14L-20 10L-18 22H-50ZM46 14L18 10L16 22H48Z" fill="#f7f1e6" stroke="#8d86a6" stroke-width="3" stroke-linejoin="round"/>' : ''}
${papel(borde, dentro, 41, undefined, undefined, true)}<path d="M34 -198L66 -226L62 -188Z" fill="#cfc7d8" stroke="#8d86a6" stroke-width="4" stroke-linejoin="round"/>
${T('M-22 -206q-10 -22 6 -26q14 0 6 14q-12 14 -20 -2q2 -26 26 -22q18 8 4 22', '#6d6a94', 3.5)}
${oj(-32)}${oj(32)}${T(animo === 'triste' ? 'M-54 -162Q-40 -174 -22 -176M54 -162Q40 -174 22 -176' : 'M-50 -168Q-36 -182 -20 -172M50 -168Q36 -182 20 -172', '#6d6a94', 5)}${bo}<ellipse cx="-56" cy="-106" rx="11" ry="6" fill="#b9a3ff" opacity=".55"/><ellipse cx="56" cy="-106" rx="11" ry="6" fill="#b9a3ff" opacity=".55"/>
${pagina ? hoja : texto ? texto.map((t, i) => letraM(t, 0, -66 + i * 20, 20, '#4c4a78', -3)).join('') : letraM('Había una', 0, -62, 24, '#4c4a78', -3) + letraM('vez', -20, -42, 24, '#4c4a78', -3) + T('M4 -48q5 -8 9 0t9 0t9 0t9 0M-34 -30q5 -8 9 0t9 0t9 0t9 0t9 0t9 0', '#8b88ae', 3)}
${manos.map((m, i) => m ? (l => tirita(66 * l, -88, m[0], m[1], 15, 6) + `<path d="M${m[0] - 11} ${m[1] - 8}L${m[0] + 9} ${m[1] - 11}L${m[0] + 12} ${m[1] + 8}L${m[0] - 6} ${m[1] + 12}Z" fill="#f7f1e6" stroke="#8d86a6" stroke-width="3" stroke-linejoin="round"/>`)(i ? 1 : -1) : '').join('')}`;
}
