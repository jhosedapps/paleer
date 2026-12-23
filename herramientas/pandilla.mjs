// Arma los gestos de Leechuza (dormida y parpadeo) desde su dibujo aprobado, data/pandilla/leechuza.svg.
// Los cinco dibujos base no se tocan aquí. Correr de nuevo solo si cambia leechuza.svg.
import { readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('../data/pandilla/', import.meta.url).pathname;
const base = readFileSync(dir + 'leechuza.svg', 'utf8');
const cabeza = base.match(/^<svg[^>]*>/)[0];
const corte = (s, desde, hasta) => { const a = s.indexOf(desde), b = s.indexOf(hasta, a); if (a < 0 || b < 0) throw new Error('Cambió el dibujo: no encuentro ' + (a < 0 ? desde : hasta)); return s.slice(0, a) + s.slice(b); };
const parpados = '<path d="M-57 -186Q-37 -164 -17 -186M17 -186Q37 -164 57 -186" fill="none" stroke="#2a2140" stroke-width="6" stroke-linecap="round"/>';

let d = base;
// el ala levantada baja, igual que la otra
d = d.replace(/<path d="M88 -148C122 -176[^>]*>/, '<path d="M88 -148C122 -106 108 -50 72 -30C56 -62 62 -112 88 -148Z" fill="url(#lw)"/>');
// ojos cerrados
d = corte(d, '<ellipse cx="-37" cy="-184"', '<path d="M-9 -160').replace('<path d="M-9 -160', parpados + '<path d="M-9 -160');
// sin la estrella; en su lugar, tres zetas
const z = (x, y, k, o) => `<path d="M${x} ${y}h${k}l${-k} ${k}h${k}" stroke-width="${(k * .26).toFixed(1)}" opacity="${o}"/>`;
d = corte(d, '<path d="M138.0 -279.0', '</g></svg>').replace(/<radialGradient id="gl">.*?<\/radialGradient>/, '')
  .replace('</g></svg>', `<g fill="none" stroke="#b9a3ff" stroke-linecap="round" stroke-linejoin="round">${z(98, -228, 14, .6)}${z(116, -256, 19, .8)}${z(136, -290, 24, 1)}</g></g></svg>`);
writeFileSync(dir + 'leechuza-dormida.svg', d);

// parpadeo: solo los párpados, se pone encima del dibujo base
writeFileSync(dir + 'leechuza-parpado.svg', `${cabeza}<g transform="translate(190 580) scale(1.32)"><path d="M-37 -214a27 30 0 0 1 0 60a27 30 0 0 1 0 -60M37 -214a27 30 0 0 1 0 60a27 30 0 0 1 0 -60" fill="#fff3e2"/>${parpados}</g></svg>`);
