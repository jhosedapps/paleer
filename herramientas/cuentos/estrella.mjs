// Cuento 2 de Peques: «Leechuza y la estrella dormida», para la hora de dormir. Colores de noche y frases tranquilas.
import * as d from './dibujos.mjs';
const { en, escena, estrella, brillo, sombra, nube, pasto, degradado, cielo, toca, libro } = d;

/* la estrella del cuento. ojos: 'cerrados' | 'uno' | 'abiertos' */
function dormilona(x, y, R, { luz = false, ojos = 'cerrados', gorro = !luz, boca = '' } = {}) {
  const c = luz ? '#ffd95e' : '#8d88c4', k = R / 100;
  let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 52 : 92; p += (i ? 'L' : 'M') + (r * Math.cos(a)).toFixed(1) + ' ' + (r * Math.sin(a)).toFixed(1); }
  const cerrado = X => `<path d="M${X - 13} 0Q${X} 12 ${X + 13} 0" fill="none" stroke="#2a2140" stroke-width="5" stroke-linecap="round"/>`;
  const abierto = X => `<ellipse cx="${X}" cy="-2" rx="11" ry="13" fill="#2a2140"/><circle cx="${X - 4}" cy="-7" r="4.4" fill="#fff"/><circle cx="${X + 4}" cy="3" r="2" fill="#fff"/>`;
  return en(x, y, k, `${luz ? '<circle r="190" fill="url(#hl)"/>' : ''}<path d="${p}Z" fill="${c}" stroke="${c}" stroke-width="32" stroke-linejoin="round"/><path d="M-58 -26Q-34 -34 -22 -62" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity="${luz ? .7 : .25}"/>
${ojos === 'cerrados' ? cerrado(-25) + cerrado(25) : ojos === 'uno' ? cerrado(-25) + abierto(25) : abierto(-25) + abierto(25)}<ellipse cx="-42" cy="16" rx="10" ry="6" fill="#ff9fc0" opacity=".65"/><ellipse cx="42" cy="16" rx="10" ry="6" fill="#ff9fc0" opacity=".65"/>
${boca === 'risa' ? '<path d="M-14 16Q0 20 14 16Q12 34 0 34Q-12 34 -14 16Z" fill="#3a2748"/><path d="M-7 28Q0 23 7 28Q4 33 0 33Q-4 33 -7 28Z" fill="#ff9fc0"/>' : boca === 'oh' ? '<ellipse cx="0" cy="23" rx="5" ry="6" fill="#3a2748"/>' : '<path d="M-7 19Q0 25 7 19" fill="none" stroke="#2a2140" stroke-width="4" stroke-linecap="round"/>'}
${gorro ? '<path d="M-36 -62Q-22 -122 34 -128Q66 -128 76 -92Q50 -104 36 -62Z" fill="#5fd4be"/><path d="M-20 -88Q2 -76 40 -82M-2 -112Q20 -100 52 -110" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".6"/><rect x="-46" y="-72" width="92" height="21" rx="10" fill="#fff"/><circle cx="78" cy="-86" r="13" fill="#fff"/>' : ''}`);
}
const zetas = (x, y, k = 1) => en(x, y, k, [[0, 0, 26, .6], [36, -46, 34, .8], [80, -104, 44, 1]].map(([a, b, r, o]) => `<path d="M${a} ${b}h${r}l${-r} ${r}h${r}" fill="none" stroke="#d3c6ff" stroke-width="${r * .24}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`).join(''));
const halo = '<radialGradient id="hl"><stop stop-color="#ffe89a" stop-opacity=".75"/><stop offset="1" stop-color="#ffe89a" stop-opacity="0"/></radialGradient>';
const nocturno = degradado('n', '#120d33', '#2c2170', '#5a43b0') + halo;
const lomas = (a = '#2b2a78', b = '#3b3a96') => `<path d="M-20 850Q200 750 440 830T820 800V1080H-20Z" fill="${a}"/><path d="M-20 950Q380 850 820 940V1080H-20Z" fill="${b}"/>`;
const noche = (dentro, n = 90) => escena(`<rect width="800" height="1066" fill="url(#n)"/>${cielo(n, 720)}${dentro}`, nocturno);
const ramaIzq = y => `<path d="M-20 ${y}Q220 ${y - 26} 470 ${y + 4}Q486 ${y + 18} 466 ${y + 28}Q220 ${y + 14} -20 ${y + 60}Z" fill="#33205f"/><ellipse cx="452" cy="${y - 10}" rx="28" ry="13" transform="rotate(-32 452 ${y - 10})" fill="#4aa39a"/><ellipse cx="60" cy="${y - 16}" rx="30" ry="14" transform="rotate(-24 60 ${y - 16})" fill="#3f8f8a"/>`;
const shh = s => toca('¡Shh! Está dormida.', s);
const luna = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r * 1.35}" fill="#fff3c9" opacity=".12"/><path d="M${x + r * .3} ${y - r}A${r} ${r} 0 1 0 ${x + r} ${y + r * .4}A${r * .82} ${r * .82} 0 0 1 ${x + r * .3} ${y - r}Z" fill="#fff1bd"/>`;

const portada = noche(`${luna(180, 200, 58)}${lomas()}${dormilona(470, 340, 165)}${zetas(610, 200, .9)}
${sombra(300, 964, 170, .4)}${en(300, 960, 1.75, d.leechuzaLee)}${libro(620, 960, .9, '#ff9fc0')}${pasto(700, 990, 1.5, '#4f4db0')}`);

const brillantes = [[130, 230, 34], [270, 150, 24], [250, 380, 30], [420, 250, 38], [560, 150, 28], [670, 300, 34], [150, 560, 26], [350, 560, 32], [690, 590, 30], [400, 420, 20]];
const p1 = noche(`${brillantes.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r * 2.1}" fill="url(#hl)"/>${estrella(x, y, r)}`).join('')}${shh(dormilona(540, 470, 62))}
${lomas()}${[[160, 838, '#7c5cff'], [330, 826, '#38bfa7'], [600, 838, '#ffb03b']].map(([x, y, c]) => `<rect x="${x - 46}" y="${y - 60}" width="92" height="84" rx="8" fill="#fff1dc"/><path d="M${x - 62} ${y - 54}L${x} ${y - 112}L${x + 62} ${y - 54}Z" fill="${c}"/><rect x="${x - 16}" y="${y - 40}" width="32" height="32" rx="5" fill="#ffd95e"/><path d="M${x} ${y - 40}v32M${x - 16} ${y - 24}h32" stroke="#fff1dc" stroke-width="4"/>`).join('')}`, 60);
const p2 = noche(`${nube(160, 880, 2.3, '#4b3da0', .8)}${nube(620, 930, 2.6, '#5a4ab8', .8)}${shh(dormilona(390, 560, 250))}${zetas(600, 290, 1.25)}`);
const p3 = noche(`${ramaIzq(880)}${en(235, 890, 1.8, d.leechuza)}${shh(dormilona(590, 400, 112))}${zetas(660, 280, .7)}${nube(600, 560, 1.3, '#4b3da0', .8)}`);
const nota = (x, y, k, c, g = 0) => en(x, y, k, `<ellipse cx="0" cy="0" rx="17" ry="12" transform="rotate(-18)" fill="${c}"/><path d="M15 -5V-64Q34 -56 40 -34" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`, g);
const p4 = noche(`${lomas()}${sombra(260, 974, 170, .4)}${en(260, 970, 1.95, d.tucuento)}
${nota(400, 420, 1.15, '#ffd166', -8)}${nota(300, 330, 1, '#ff9fc0', 8)}${nota(470, 560, .95, '#7fe0cb', 10)}${nota(420, 250, .85, '#b9a3ff', 4)}
${shh(dormilona(590, 380, 112))}${zetas(664, 262, .66)}${nube(600, 540, 1.3, '#4b3da0', .8)}`);
const pluma = en(-91, -110, 1, '<path d="M0 0Q-10 -40 -4 -92" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M-3 -28Q-34 -60 -6 -112Q26 -70 -2 -28Z" fill="#ffb8d2"/><path d="M-3 -34Q-8 -70 -6 -104" fill="none" stroke="#fff" stroke-width="3.5"/><path d="M-20 -60L-5 -52M-20 -78L-6 -68M12 -66L-3 -54M10 -84L-5 -72" stroke="#fff" stroke-width="2.6"/>', 6);
const p5 = noche(`${lomas()}${sombra(540, 974, 170, .4)}${en(540, 970, 1.85, d.anonimonoCon({ boca: 'risa' }).replace('M-46 -86Q-74 -74 -50 -52', 'M-46 -88Q-104 -58 -91 -108') + pluma + '<circle cx="-91" cy="-110" r="13" fill="#f6cfa8"/>')}
${shh(dormilona(290, 450, 120))}${zetas(378, 330, .7)}<path d="M150 560q-16 10 -30 4M170 600q-10 16 -26 18" fill="none" stroke="#d3c6ff" stroke-width="7" stroke-linecap="round"/>`);
const p6 = noche(`${lomas()}${sombra(270, 974, 160, .4)}${en(270, 970, 1.85, d.topoemaCon({ bufanda: false, manos: [[-60, -62], [98, -170]] }))}
${shh(dormilona(560, 420, 135) + d.bufanda(560, 584, 1.12))}${zetas(664, 280, .72)}${d.corazon(400, 560, .9)}${d.corazon(450, 640, .55, '#c9b0ff')}`);
const p7 = noche(`${luna(620, 210, 62)}${ramaIzq(930).replace('470', '760').replace('486', '790').replace('466', '770')}<circle cx="400" cy="800" r="330" fill="url(#hl)"/>${en(400, 940, 2.6, d.leechuzaLee)}${brillo(250, 700, 24, '#fff6c9')}${brillo(560, 680, 28, '#fff6c9')}${brillo(610, 790, 18, '#fff6c9')}`);
const p8 = noche(`${ramaIzq(930)}<circle cx="230" cy="830" r="220" fill="url(#hl)"/>${en(230, 938, 1.75, d.leechuzaLee)}
<path d="M290 800Q420 720 400 600T520 440" fill="none" stroke="#ffe9a3" stroke-width="6" stroke-linecap="round" stroke-dasharray="2 26" opacity=".9"/>${estrella(372, 742, 15)}${estrella(414, 640, 12, '#ff9fc0')}${estrella(398, 556, 16, '#7fe0cb')}${estrella(462, 482, 13)}
${shh(dormilona(580, 330, 125))}${nube(600, 505, 1.4, '#4b3da0', .8)}`);
const p9 = noche(`${nube(160, 880, 2.3, '#4b3da0', .8)}${nube(620, 930, 2.6, '#5a4ab8', .8)}<circle cx="400" cy="560" r="400" fill="url(#hl)" opacity=".6"/>${toca('¡Hola, estrella!', dormilona(390, 560, 250, { ojos: 'uno', boca: 'oh' }))}`);
const rayos = Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6 + .13, P = r => `${(400 + r * Math.cos(a)).toFixed(0)} ${(390 + r * Math.sin(a)).toFixed(0)}`; return `<path d="M${P(265)}L${P(i % 2 ? 320 : 345)}" stroke="#ffe08a" stroke-width="16" stroke-linecap="round"/>`; }).join('');
const p10 = noche(`<circle cx="400" cy="390" r="560" fill="url(#hl)"/>${rayos}${lomas('#3d3c9c', '#4f4db8')}${toca('¡Qué linda brilla!', dormilona(400, 390, 180, { luz: true, ojos: 'abiertos', boca: 'risa' }))}
${en(255, 880, .95, d.leechuzaQuieta)}${en(545, 880, .95, d.tucuento)}${en(170, 985, .95, d.topoema)}${en(400, 960, 1, d.anteojoLee)}${en(630, 985, .95, d.anonimonoCon({ boca: 'risa' }))}`);
const p11 = noche(`${luna(150, 210, 50)}<circle cx="560" cy="330" r="330" fill="url(#hl)"/>${dormilona(570, 330, 105, { luz: true, ojos: 'abiertos' })}${ramaIzq(900).replace('470', '760').replace('486', '790').replace('466', '770')}
${en(320, 910, 2.1, d.leechuzaDuerme)}${zetas(500, 610, .8)}<path d="M150 760Q320 690 494 760L506 900Q320 940 140 900Z" fill="#ff9fc0"/><path d="M150 760Q320 690 494 760L496 790Q320 722 148 790Z" fill="#fff1dc"/>${[[210, 830], [320, 806], [430, 832], [262, 880], [382, 880]].map(([x, y]) => estrella(x, y, 13, '#fff1dc')).join('')}`);

d.guardar('estrella', 'Leechuza y la estrella dormida', portada, [
  { t: 'Es de noche y las estrellas brillan.', d: p1 },
  { t: 'Todas, menos una que sigue dormida.', d: p2 },
  { t: 'Leechuza la saluda, pero no despierta.', d: p3 },
  { t: 'Tucuento le canta, pero no despierta.', d: p4 },
  { t: 'Anónimono le hace cosquillas, pero no despierta.', d: p5 },
  { t: 'Topoema le presta su bufanda, y duerme más.', d: p6 },
  { t: 'Entonces Leechuza abre un libro.', d: p7 },
  { t: 'Le lee un cuento, muy bajito.', d: p8 },
  { t: 'La estrella abre un ojo.', d: p9 },
  { t: '¡Y se enciende para escuchar el final!', d: p10 },
  { t: 'Ahora duerme Leechuza. ¡Buenas noches!', d: p11 }
]);
