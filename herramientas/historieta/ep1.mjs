// Episodio 1: «La página que falta». node herramientas/historieta/ep1.mjs [carpeta] [viñetas: 1,2,3]
import * as p from './piezas.mjs'; import * as q from './personajes.mjs'; import * as l from './lugares.mjs';
const { en, estrella, con, globo, caja, sonido, letras, estante, motas, niebla, sombra, rapidas, vineta, lunaLlena, trazo: T, dado } = p;
await p.abrir();
const V = {};
const morado = '#5a3fd0';
/* el libro abierto visto de frente, con la tapa hacia nosotros */
const libroDracula = (x, y, k, g = 0) => en(x, y, k, `<path d="M-108 -78Q-54 -94 0 -76Q54 -94 108 -78L104 -70Q54 -84 0 -66Q-54 -84 -104 -70Z" fill="#fff6e2"/><path d="M-112 -72Q-54 -88 0 -70Q54 -88 112 -72V52Q54 36 0 54Q-54 36 -112 52Z" fill="#2b2359"/><path d="M-8 -68H8V52H-8Z" fill="#1b1540"/><path d="M-100 -58Q-54 -70 -14 -58V40Q-54 28 -100 38ZM100 -58Q54 -70 14 -58V40Q54 28 100 38Z" fill="none" stroke="#e2b85e" stroke-width="4"/><text x="54" y="2" text-anchor="middle" font-family="Literata" font-weight="800" font-size="14.5" fill="#ffd98a">DRÁCULA</text><path d="M58 -46l7 10h-14ZM58 26l6 -8h-12Z" fill="#e2b85e"/>${q.en(-57, 2, .8, '<path d="M0 -6L6 -14L8 -4Q26 -26 54 -16Q42 -8 44 6Q30 -2 24 10Q14 2 0 14Q-14 2 -24 10Q-30 -2 -44 6Q-42 -8 -54 -16Q-26 -26 -8 -4L-6 -14Z" fill="#e2b85e"/>')}`, g);
const farol = (x, y, k = 1) => `<circle cx="${x}" cy="${y}" r="${190 * k}" fill="url(#hor)"/>${estrella(x, y, 24 * k, '#ffe89e')}`;
/* página suelta, recuperada */
const pagina = (x, y, k, g = 0) => en(x, y, k, `<path d="M-46 -60L44 -62L48 56L30 52L16 60L-2 53L-20 60L-46 54Z" fill="#fff8e6" stroke="#d9a94a" stroke-width="3" stroke-linejoin="round"/>${[-44, -31, -18, -5, 8, 21, 34].map((yy, i) => T(`M-34 ${yy}H${[34, 28, 35, 20, 32, 34, 8][i]}`, '#b9a37a', 4)).join('')}`, g);

/* ===== 1. La biblioteca ===== */
{
  const h = 1180;
  V[1] = vineta(h, `<rect width="800" height="${h}" fill="url(#gn)"/>
${estante(230, 330, 340, 420, 5, { filas: 5, apaga: .42 })}${l.ventana(400, 200, 130)}
<path d="M330 250L470 250L640 1180H160Z" fill="url(#ray)"/>
${l.piso(750, h)}<ellipse cx="400" cy="960" rx="250" ry="70" fill="#6a4fd0" opacity=".45"/><ellipse cx="400" cy="960" rx="212" ry="56" fill="none" stroke="#c9b8ff" stroke-width="5" opacity=".5"/>
${estante(70, 160, 230, 660, 11, { filas: 6, apaga: .2, brilla: .2 })}${estante(500, 160, 230, 660, 23, { filas: 6, apaga: .2, brilla: .2 })}
${T('M516 830L610 170M570 830L664 170', '#8a6748', 10)}${[0, 1, 2, 3, 4, 5, 6].map(i => T(`M${527 + i * 12.5} ${756 - i * 88}h54`, '#a37f58', 8)).join('')}
${estante(-70, -20, 220, 1130, 37, { filas: 7, brilla: .24 })}${estante(650, -20, 220, 1130, 53, { filas: 7, brilla: .24 })}
${motas(70, 9, 800, 100, 1100)}
${sombra(400, 1012, 60)}${farol(451, 900, .6)}${con('Lb', en(400, 1010, .42, q.leechuza({ alas: ['abajo', 'arriba'], mira: [.6, -.3] })))}
${l.orillas(h)}`, { marco: false, arriba: 0, fuera: caja(40, 40, ['Medianoche.']) + caja(760, h - 118, ['Los libros brillan bajito,', 'como si respiraran.'], { izq: false }) });
}
V[2] = vineta(900, `${l.fondoLibros(900, 71)}<circle cx="596" cy="330" r="420" fill="url(#hor)" opacity=".75"/>${motas(40, 12, 800, 60, 860)}
${con('Lb', en(330, 990, 2.45, q.leechuza({ alas: ['abajo', 'arriba'], mira: [-.7, .1] })))}${farol(652, 360, 1.5)}`,
{ fuera: globo(250, 130, ['Todos dormidos.', 'Así me gusta.'], { cola: [300, 330] }) });
{ // los libros dormidos y uno que tiembla
  const h = 700, R = dado(5), cara = (x, y, k) => en(x, y, k, `${T('M-24 0Q-15 11 -6 0M6 0Q15 11 24 0', '#1b1430', 5)}${T('M-5 17Q0 22 5 17', '#1b1430', 4)}<ellipse cx="-27" cy="13" rx="8" ry="5" fill="#ff9fc0" opacity=".6"/><ellipse cx="27" cy="13" rx="8" ry="5" fill="#ff9fc0" opacity=".6"/>`);
  const lomo = (x, w, t, c) => `<rect x="${x}" y="${570 - t}" width="${w}" height="${t}" rx="9" fill="${c}"/><rect x="${x}" y="${570 - t}" width="${w * .2}" height="${t}" rx="9" fill="#fff" opacity=".16"/><path d="M${x + 8} ${570 - t + 40}h${w - 16}M${x + 8} ${570 - t + 54}h${w - 16}M${x + 8} 530h${w - 16}" stroke="#ffd98a" stroke-width="6" opacity=".8"/>${cara(x + w / 2, 570 - t * .52, w / 92)}`;
  const zz = (x, y, k) => en(x, y, k, [[0, 0, 22], [26, -34, 30]].map(([a, b, r]) => T(`M${a} ${b}h${r}l${-r} ${r}h${r}`, '#d3c6ff', r * .2)).join(''));
  const d = (o, dx) => `<g transform="translate(${dx} 0) rotate(${dx * .28} 400 570)" opacity="${o}"><rect x="342" y="150" width="116" height="420" rx="9" fill="#2b2359"/><rect x="342" y="150" width="24" height="420" rx="9" fill="#fff" opacity=".14"/><path d="M352 186h96M352 202h96M352 520h96M352 536h96" stroke="#e2b85e" stroke-width="6"/><text transform="translate(414 362) rotate(-90)" text-anchor="middle" font-family="Literata" font-weight="800" font-size="50" letter-spacing="2" fill="#ffd98a">DRÁCULA</text></g>`;
  V[3] = vineta(h, `<rect width="800" height="${h}" fill="#150c34"/><rect y="0" width="800" height="70" fill="#3f2d68"/><rect y="64" width="800" height="8" fill="#8d74d6" opacity=".6"/>
<ellipse cx="400" cy="360" rx="330" ry="330" fill="url(#hmo)"/>${con('Lb', lomo(36, 108, 400, '#2f7f78') + lomo(150, 92, 340, '#8a5fb8') + lomo(248, 82, 380, '#b0783f') + lomo(474, 88, 350, '#a8608a') + lomo(568, 104, 410, '#39418f') + lomo(678, 96, 360, '#2f6f86'))}
${d(.22, -11)}${d(.22, 15)}${con('Lb', d(1, 5))}${zz(92, 130, 1)}${zz(640, 122, 1)}
${T('M318 190q-16 24 0 48t0 48M306 330q-14 22 0 44M484 180q16 24 0 48t0 48M498 330q14 22 0 44', '#ffe3a1', 7)}
<rect y="570" width="800" height="40" fill="#5a4390"/><rect y="570" width="800" height="8" fill="#a78bff" opacity=".7"/><rect y="610" width="800" height="90" fill="#0f0828"/>`, { fuera: sonido('BRRR', 400, 118, 92, -5) });
}
V[4] = vineta(860, `${l.fondoLibros(860, 83, { o: .6 })}<circle cx="400" cy="660" r="520" fill="url(#haz)" opacity=".7"/>${rapidas(400, 380, 330, 640, 26, '#cfe2ff', .28)}
${con('Lo', en(400, 900, 2.5, q.leechuza({ ojos: 'sorpresa', mira: [0, .9], pico: 'abierto', alas: [null, null], cejas: 'pena' })))}
${con('Lb', libroDracula(400, 760, 1.75) + en(400, 900, 2.5, '<ellipse cx="-86" cy="-46" rx="16" ry="28" transform="rotate(-10 -86 -46)" fill="#6a4ce0"/><ellipse cx="86" cy="-46" rx="16" ry="28" transform="rotate(10 86 -46)" fill="#6a4ce0"/>'))}`);
{
  const h = 960, R = dado(77), ren = (x, y, w, n) => Array.from({ length: n }, (_, i) => { let s = '', a = x + (i === 0 ? 34 : 0); const fin = x + w * (i === n - 1 ? .5 : 1); while (a < fin - 12) { const L = Math.min(16 + R() * 44, fin - a); s += `<rect x="${a.toFixed(0)}" y="${y + i * 31}" width="${L.toFixed(0)}" height="9" rx="4.5" fill="#8a7a66"/>`; a += L + 10; } return s; }).join('');
  V[5] = vineta(h, `<rect width="800" height="${h}" fill="#1a1140"/>${l.fondoLibros(h, 91, { o: .55 })}<circle cx="560" cy="440" r="520" fill="url(#haz)" opacity=".6"/>
<g transform="rotate(-3 400 430)">${con('Lb', '<path d="M30 130Q200 84 400 136Q600 84 770 130V742Q600 700 400 754Q200 700 30 742Z" fill="#2b2359"/>')}<path d="M48 126Q210 72 400 124V728Q210 680 48 726Z" fill="#fdf3dc"/><path d="M752 126Q590 72 400 124V728Q590 680 752 726Z" fill="#fffdf6"/><path d="M400 124V728Q370 716 340 710V112Q372 114 400 124Z" fill="#c9b48e" opacity=".5"/><path d="M400 124V728Q425 718 450 711V113Q426 116 400 124Z" fill="#c8c6e0" opacity=".6"/>
${ren(92, 172, 250, 16)}<g opacity=".5">${T('M470 240v380M734 200v470', '#dcdcf0', 2)}</g><path d="M470 168L484 660M560 150L552 690" stroke="#e6e4f4" stroke-width="3"/></g>
${letras(20, 15, (a, b) => { const t = a; return [600 + b * 110 + t * 60, 300 - t * 270, .5 + t * .7]; }, { c: ['#5a3fd0', '#8f6dff', '#3a2748', '#b48a3a'], z: [24, 46], o: .9 })}
${con('Lb', en(400, 1010, 2.4, '<path d="M-156 60C-158 -20 -176 -110 -124 -178C-96 -120 -104 -20 -102 60Z" fill="url(#lw)"/><path d="M156 60C158 -20 176 -110 124 -178C96 -120 104 -20 102 60Z" fill="url(#lw)"/>'))}`,
  { fuera: globo(400, 880, ['Esto no estaba así ayer.'], { cola: [330, 990] }) });
}

/* ===== 2. La pandilla ===== */
V[6] = vineta(860, `${l.fondoLibros(620, 105, { o: .35, filas: 3 })}${l.piso(600, 860)}<circle cx="400" cy="560" r="420" fill="url(#hor)" opacity=".5"/>
${sombra(178, 640, 90)}${con('Lb', en(178, 636, 1.05, q.anteojo({ boca: 'oh', mira: [.8, .4], manos: [[-104, -110], [100, -120]] }), 5))}
${sombra(628, 640, 90)}${con('Lb', en(628, 636, 1.05, q.tucuento({ pico: 'abierto', mira: [-.8, .4], alas: ['arriba', 'arriba'] }), -5))}
${sombra(400, 760, 110)}${con('Lo', en(400, 756, 1.32, q.leechuza({ alas: [null, null], cejas: 'pena', mira: [0, .7] })))}${con('Lb', libroDracula(400, 684, .92) + '<ellipse cx="286" cy="690" rx="18" ry="32" fill="#6a4ce0"/><ellipse cx="514" cy="690" rx="18" ry="32" fill="#6a4ce0"/>')}
${sombra(140, 822, 95)}${con('Lb', en(140, 818, 1.08, q.topoemaCon({ ojos: 'abiertos', boca: 'oh', mira: [.9, -.2], manos: [[-40, -78], [44, -78]] })))}
${sombra(672, 822, 95)}${con('Lb', en(672, 818, 1.08, q.anonimono({ boca: 'serio', mira: [-1, -.2], manos: [[-54, -50, -80, -70], [54, -50, 80, -70]] })))}
${T('M40 470q-22 14 -24 40M60 520q-26 6 -34 26M764 470q22 14 24 40M742 520q26 6 34 26', '#fff', 7, ' opacity=".7"')}`);
{
  const pan = (x, y, k, extra) => en(x, y, k, `<path d="M-46 0Q-54 -70 0 -74Q54 -70 46 0Q0 16 -46 0Z" fill="#e9a552"/><path d="M-30 -50Q-10 -34 -24 -16M4 -60Q22 -42 8 -20M30 -46Q40 -32 32 -14" fill="none" stroke="#fbd9a0" stroke-width="8" stroke-linecap="round"/><circle cx="-14" cy="-26" r="4.5" fill="#3a2748"/><circle cx="16" cy="-26" r="4.5" fill="#3a2748"/>${T('M-7 -15Q1 -7 9 -15', '#3a2748', 4)}<ellipse cx="-26" cy="-16" rx="7" ry="4" fill="#ff8a7a" opacity=".7"/><ellipse cx="28" cy="-16" rx="7" ry="4" fill="#ff8a7a" opacity=".7"/>${extra}`);
  V[7] = vineta(1080, `${l.fondoLibros(1080, 121, { o: .55 })}<circle cx="400" cy="800" r="560" fill="url(#hmo)" opacity=".6"/>${rapidas(400, 760, 380, 760, 22, '#ffe3a1', .22)}
${con('Lb', en(330, 1200, 2.45, q.anteojo({ boca: 'risa', mira: [.3, -.5], manos: [[-104, -70], [130, -205, 130, -110]] })))}${con('Lb', en(330, 1200, 2.45, T('M130 -214V-238', '#4a5cb3', 13)))}
<g><circle cx="560" cy="610" r="15" fill="#fff"/><circle cx="596" cy="566" r="22" fill="#fff"/><path d="M470 470a62 62 0 0 1 -8 -122a78 78 0 0 1 110 -88a86 86 0 0 1 140 26a70 70 0 0 1 24 128a62 62 0 0 1 -70 62q-90 24 -196 -6Z" fill="#fff"/><path d="M498 436h212v14h-212Z" fill="#c9b8ff"/>
${pan(556, 434, .92, '<path d="M-30 -66Q0 -96 30 -66L22 -60H-22ZM-14 -78H14V-106H-14Z" fill="#2a2140"/>')}${pan(654, 434, .92, '<path d="M-34 -58Q-60 -20 -52 6L-40 0Q-46 -30 -26 -56ZM34 -58Q60 -20 52 6L40 0Q46 -30 26 -56Z" fill="#e4dcff"/><path d="M-32 -60Q0 -92 32 -60Q0 -72 -32 -60Z" fill="#ff9fc0"/>')}<path d="M604 330c-9 -12 -26 1 -14 14l14 12l14 -12c12 -13 -5 -26 -14 -14Z" fill="#ff9fc0"/></g>`,
  { fuera: globo(300, 116, ['¡Yo sé cómo termina!'], { cola: [285, 230], base: 60 }) + globo(272, 244, ['Se casan y ponen', 'una panadería.'], { cola: [310, 590] }) });
}
V[8] = vineta(860, `${l.fondoLibros(860, 133, { o: .5 })}
${con('Lb', en(222, 930, 1.95, q.tucuento({ ojos: 'aburrido', mira: [1, 0] })))}${con('Lb', en(590, 930, 1.95, q.anteojo({ boca: 'duda', mira: [-.4, -.7], manos: [[-104, -70], [66, -120, 120, -70]] })))}
${q.lagrima(716, 520, 1.5)}`, { fuera: globo(226, 104, ['Ese es otro libro.'], { cola: [226, 390] }) + globo(560, 258, ['…Ese es otro libro.'], { cola: [590, 420] }) });
{
  const h = 960, cx = 400, cy = 700, pagV = `<path d="M130 ${cy + 40}Q270 ${cy - 34} 400 ${cy + 14}Q530 ${cy - 34} 670 ${cy + 40}L720 ${cy + 128}Q540 ${cy + 60} 400 ${cy + 112}Q260 ${cy + 60} 80 ${cy + 128}Z"`;
  V[9] = vineta(h, `${l.fondoLibros(640, 143, { o: .45, filas: 3 })}${l.piso(620, h)}<circle cx="${cx}" cy="${cy}" r="560" fill="url(#hor)" opacity=".85"/>${rapidas(cx, cy, 250, 900, 34, '#fff3c9', .45, 8)}
${con('Lb', en(110, 660, .92, q.topoemaCon({ ojos: 'miedo', boca: 'oh', mira: [.9, .3], manos: [[-40, -150], [40, -150]] }), -6))}${con('Lb', en(690, 660, .92, q.anteojo({ boca: 'oh', mira: [-.9, .3], manos: [[-110, -170], [104, -190]] }), 6))}
${pagV} fill="#2b2359" transform="translate(0 16)"/>${pagV} fill="#fff8e6"/><path d="M400 ${cy + 14}L400 ${cy + 112}" stroke="#d9b56a" stroke-width="6"/><ellipse cx="400" cy="${cy + 58}" rx="190" ry="34" fill="#ffd166"/><ellipse cx="400" cy="${cy + 58}" rx="150" ry="24" fill="#fffbe8"/>
<clipPath id="traga"><path d="M0 0H800V${cy + 58}H550Q400 ${cy + 92} 250 ${cy + 58}H0Z"/></clipPath><g clip-path="url(#traga)">${con('Lo', en(400, cy - 260, 1.7, q.tucuento({ alas: ['arriba', 'arriba'], mochila: false }), 176))}</g>
${letras(40, 21, (a, b) => { const g = a * 6.28, r = 170 + b * 330; return [cx + Math.cos(g) * r, cy - 60 + Math.sin(g) * r * .8, .7 + b * .6]; })}
${con('Lb', en(130, 1010, 1.25, q.leechuza({ ojos: 'sorpresa', pico: 'abierto', alas: ['arriba', 'arriba'], mira: [.9, -.6] }), 6))}${con('Lb', en(676, 1010, 1.25, q.anonimono({ boca: 'oh', ojos: 'sorpresa', mira: [-.9, -.6], manos: [[-104, -170, -100, -90], [100, -180, 96, -96]] }), -6))}`,
  { fuera: sonido('¡FLUUUP!', 400, 128, 128, -7) });
}
{
  const h = 1420, cx = 400, cy = 600; const R = dado(31);
  const brazos = Array.from({ length: 9 }, (_, i) => { let d = ''; for (let k = 0; k <= 40; k++) { const t = k / 40, a = i / 9 * 6.283 + t * 3.4, r = 30 + t * 1050; d += (k ? 'L' : 'M') + (cx + Math.cos(a) * r).toFixed(0) + ' ' + (cy + Math.sin(a) * r).toFixed(0); } return `<path d="${d}" fill="none" stroke="${['#6a4fd0', '#8f6dff', '#3f8f94'][i % 3]}" stroke-width="${60 + (i % 3) * 26}" opacity=".32" stroke-linecap="round"/>`; }).join('');
  V[10] = vineta(h, `<rect width="800" height="${h}" fill="#1c1250"/><g filter="url(#b6)">${brazos}</g><circle cx="${cx}" cy="${cy}" r="430" fill="url(#hor)"/>${rapidas(cx, cy, 330, 1200, 40, '#fff', .3, 12)}
${letras(95, 44, (a, b) => { const g = a * 50, r = 90 + b * 760; return [cx + Math.cos(g) * r * .75, cy + Math.sin(g) * r, .45 + b * 1.1]; }, { z: [30, 66] })}
${con('Lb', en(420, 560, .82, q.tucuento({ ojos: 'feliz', pico: 'abierto', alas: ['arriba', 'arriba'] }), 24))}
${con('Lb', en(150, 760, 1.05, q.topoemaCon({ ojos: 'fuerte', boca: 'oh', manos: [[-104, -190], [104, -190]] }), -28))}
${con('Lb', en(640, 850, 1.1, q.anteojo({ boca: 'oh', mira: [-.4, .6], manos: [[-124, -190], [124, -190]] }), 26))}
${con('Lb', en(250, 1220, 1.4, q.leechuza({ ojos: 'sorpresa', pico: 'abierto', alas: ['vuela', 'vuela'] }), -12))}
${con('Lb', en(640, 1370, 1.25, q.anonimono({ boca: 'oh', ojos: 'sorpresa', manos: [[-110, -170, -100, -90], [104, -190, 100, -96]] }), 14))}${l.orillas(h)}`, { marco: false, fuera: sonido('¡AAAAAAH!', 400, 150, 130, 5, '#fff', morado) });
}

/* ===== 3. El castillo ===== */
{
  const h = 1300;
  V[11] = vineta(h, `<rect width="800" height="${h}" fill="url(#gc)"/>${motas(60, 14, 800, 20, 460, '#fff')}${lunaLlena(590, 270, 120, '#eafbe8')}
<path d="M-20 760L90 600L190 700L300 560L420 690L560 540L700 680L820 580V1300H-20Z" fill="#2c6a76" opacity=".55"/>${niebla(740, 3, '#c9f2ea', .5, 1.2)}
${l.castillo(370, 760, 1.18)}${l.murcielago(610, 250, 1.1, -8)}${l.murcielago(690, 340, .7, 10)}${l.murcielago(170, 250, .8, 12)}
${niebla(960, 7, '#bfeee6', .55, 1.4)}<path d="M-20 1090Q160 1020 380 1075T820 1050V1300H-20Z" fill="#0b2232"/>${T('M420 1085Q500 1000 400 960T380 880', '#4f98a0', 14, ' opacity=".35"')}
${[[60, 1080, 1], [730, 1062, 1.2], [790, 1080, .8]].map(([x, y, k]) => en(x, y, k, '<path d="M-6 0V-120M-6 -60L-46 -110M-6 -80L30 -130M-46 -110L-66 -112M-46 -110L-44 -140M30 -130L52 -136M30 -130L28 -156" fill="none" stroke="#071722" stroke-width="9" stroke-linecap="round"/>')).join('')}
${niebla(1090, 13, '#bfeee6', .3, 1)}
${[[q.topoemaCon({ ojos: 'miedo', boca: 'nervios', mira: [0, -.6], manos: [[-40, -78], [44, -78]] }), 150, 1200, .62], [q.anteojo({ boca: 'oh', mira: [0, -.7], manos: [[-104, -70], [50, -130, 120, -70]] }), 280, 1225, .62], [q.leechuza({ mira: [0, -.8], cejas: 'pena' }), 410, 1235, .66], [q.tucuento({ ojos: 'feliz', pico: 'abierto', alas: ['arriba', 'arriba'] }), 545, 1225, .62], [q.anonimono({ boca: 'serio', mira: [-.4, -.8], manos: [[-54, -50, -80, -70], [54, -50, 80, -70]] }), 676, 1205, .62]].map(([s, x, y, k]) => sombra(x, y + 2, 70 * k * 1.4) + con('Lc', en(x, y, k, s))).join('')}
${niebla(1270, 17, '#bfeee6', .35, 1)}${l.orillas(h)}`, { marco: false, fuera: caja(40, 60, ['Y adentro del libro…']) });
}
{ // cinco cabezas asomadas
  const h = 1080, cab = (s, x, y, g, k = .98) => con('Lc', en(x, y, k, s, g));
  V[12] = vineta(h, `${l.piedra(0, 0, 800, h, 19)}<rect width="800" height="${h}" fill="#04121e" opacity=".35"/>
<rect x="250" y="0" width="330" height="${h}" fill="#0a2330"/><circle cx="420" cy="430" r="430" fill="url(#hve)" opacity=".8"/>${lunaLlena(470, 130, 46, '#eafbe8')}${niebla(900, 5, '#c9f2ea', .6)}
<g transform="translate(-60 0)">
${cab(q.anonimono({ boca: 'serio', mira: [-.8, .2], manos: [null, null] }), 470, 1120, 8)}${cab(q.topoemaCon({ ojos: 'miedo', boca: 'nervios', mira: [-.8, 0], manos: [null, null] }), 440, 920, 6)}${cab(q.anteojo({ boca: 'oh', mira: [-.8, .3], manos: [null, null] }), 470, 740, 8)}${cab(q.tucuento({ pico: 'abierto', mira: [-.8, .3], alas: [null, null], mochila: false }), 445, 550, 8)}${cab(q.leechuza({ mira: [-.8, .4], alas: [null, null], cejas: 'pena' }), 470, 372, 8)}</g>
<path d="M470 -20H800V${h + 20}H470Z" fill="url(#gmad)"/>${[540, 620, 700, 780].map(x => T(`M${x} 0V${h}`, '#1a1020', 6)).join('')}<rect x="470" y="-10" width="20" height="${h + 20}" fill="#7d6478"/>${[180, 560, 930].map(y => `<rect x="470" y="${y - 22}" width="340" height="44" fill="#6d7ba0"/><rect x="470" y="${y - 22}" width="340" height="9" fill="#aebbe0"/>${[510, 590, 670, 750].map(x => `<circle cx="${x}" cy="${y + 3}" r="9" fill="#dfe6ff"/>`).join('')}`).join('')}
<path d="M250 0H180V${h}H250Z" fill="#3a6a7c"/><path d="M250 0H238V${h}H250Z" fill="#9fdcd6" opacity=".5"/>${l.orillas(h)}`, { fuera: sonido('CRIIIC…', 168, 640, 74, -12, '#a6f3e2', '#062030') });
}
const escalera = (cx, y0, y1, n, a0, a1) => Array.from({ length: n }, (_, i) => { const t = i / n, u = (i + 1) / n, y = y0 + (y1 - y0) * t ** 1.15, z = y0 + (y1 - y0) * u ** 1.15, w = a0 + (a1 - a0) * u; return `<rect x="${cx - w}" y="${y.toFixed(1)}" width="${2 * w}" height="${(z - y + 1).toFixed(1)}" fill="${i % 2 ? '#1b4354' : '#1f4a5d'}"/><rect x="${cx - w}" y="${y.toFixed(1)}" width="${2 * w}" height="${((z - y) * .34).toFixed(1)}" fill="#3f7f8e"/>`; }).join('');
{
  const h = 1240;
  V[13] = vineta(h, `${l.piedra(0, 0, 800, 1090, 29, { t: 62 })}<rect width="800" height="1090" fill="#04121e" opacity=".45"/>
${[[130, 1], [670, 1]].map(([x]) => `<path d="M${x - 58} 560V250Q${x} 150 ${x + 58} 250V560Z" fill="#2b6f7e"/><path d="M${x - 58} 560V250Q${x} 150 ${x + 58} 250V560Z" fill="none" stroke="#0a1f2b" stroke-width="16"/>${T(`M${x} 190V560M${x - 58} 330H${x + 58}M${x - 58} 440H${x + 58}`, '#0a1f2b', 8)}<path d="M${x - 50} 560L${x + 50} 560L${400 + (x - 400) * .3} 1240H${400 + (x - 400) * -.1}Z" fill="#bff5e6" opacity=".09"/>`).join('')}
${escalera(400, 420, 1080, 9, 130, 330)}<path d="M270 420Q400 390 530 420V300Q400 130 270 300Z" fill="#061019"/><path d="M340 440H460L560 1080H240Z" fill="#4a3a8a"/><path d="M352 440H448L540 1080H260Z" fill="none" stroke="#b9a3ff" stroke-width="4" opacity=".55"/>
<rect y="1080" width="800" height="160" fill="#143444"/>${T('M0 1080H800', '#4f98a0', 5)}<circle cx="560" cy="700" r="430" fill="url(#hve)" opacity=".6"/>
${sombra(390, 846, 160)}${con('Ll', en(390, 842, 1.15, q.draculaSentado({ mira: [-.2, .6] })))}${q.lampara(600, 842, 1)}
${T('M40 60Q170 90 210 240M760 60Q640 90 600 230M20 110Q100 120 130 200', '#9fc9d0', 2.5, ' opacity=".5"')}${niebla(1090, 23, '#bfeee6', .3)}
${[[q.topoemaCon({ manos: [null, null] }), 90, 1.02], [q.anteojo(), 240, 1.02], [q.leechuza(), 400, 1.08], [q.tucuento({ mochila: false }), 556, 1.02], [q.anonimono({ manos: [[-50, -52, -74, -74], [50, -52, 74, -74]] }), 706, 1.02]].map(([s, x, k]) => con('Sc', en(x, 1330, k, s))).join('')}${l.orillas(h)}`, { marco: false });
}
V[14] = vineta(1180, `${l.piedra(0, 0, 800, 1180, 37, { t: 96 })}<rect width="800" height="1180" fill="#04121e" opacity=".5"/><circle cx="720" cy="900" r="620" fill="url(#hve)" opacity=".8"/>
${con('Ll', en(380, 1330, 2.2, q.draculaSentado({ mira: [.2, .5] })))}${q.lampara(714, 1150, 1.4)}`,
{ fuera: globo(300, 128, ['Llevo tres noches', 'repitiendo el mismo', 'capítulo.'], { cola: [560, 300], base: 60 }) + globo(610, 296, ['Nadie me dice', 'qué sigue.'], { cola: [560, 420], z: 38 }) });
V[15] = vineta(940, `${l.piedra(0, 0, 800, 940, 43)}<rect width="800" height="940" fill="#04121e" opacity=".35"/><rect y="800" width="800" height="140" fill="#143444"/>${T('M0 800H800', '#4f98a0', 5)}${l.puerta(400, 806, 400, 700)}
${sombra(210, 862, 110)}${con('Lc', en(205, 858, 1.35, q.tucuento({ ojos: 'fuerte', alas: ['abajo', 'senala'] }), 14))}${sombra(660, 862, 110)}${con('Lc', en(660, 858, 1.3, q.anteojo({ boca: 'duda', ojos: T('M-54 -190L-30 -180L-54 -170M54 -190L30 -180L54 -170', '#2a2140', 6), manos: [[-113, -208, -120, -110], [104, -70]] })))}
${T('M88 480q-26 -8 -36 -32M112 440q-14 -18 -8 -42', '#fff', 8, ' opacity=".8"')}${q.lagrima(330, 470, 1.3)}${q.lagrima(690, 470, 1.2)}`, { fuera: sonido('¡MMMMF!', 400, 146, 112, -4, '#a6f3e2', '#062030') });
V[16] = vineta(1160, `${l.piedra(0, 0, 800, 1160, 47, { t: 88 })}<rect width="800" height="1160" fill="#04121e" opacity=".55"/><path d="M300 -20H500L720 1160H80Z" fill="url(#ray)" opacity=".7"/><ellipse cx="400" cy="1080" rx="330" ry="60" fill="#cfe8ff" opacity=".22"/>
${letras(26, 63, (a, b) => [90 + a * 620, 1000 - b * 480, .9], { z: [24, 48], c: ['#ffe3a1', '#ff9fc0', '#c9b8ff'] })}${sombra(400, 1090, 200)}
${en(388, 1086, 2.1, `<g opacity=".25">${q.topoemaCon({ ojos: 'miedo', boca: 'risa', manos: [[-34, -80], [34, -80]] })}</g>`)}${con('Lt', en(400, 1086, 2.1, q.topoemaCon({ ojos: 'miedo', boca: 'risa', mira: [0, -.8], manos: [[-34, -80], [34, -80]] })))}
${T('M176 760q-18 22 0 44t0 44M150 790q-14 18 0 36M624 760q18 22 0 44t0 44M650 790q14 18 0 36', '#cfe8ff', 7, ' opacity=".8"')}`,
{ fuera: globo(290, 120, ['Puerta que guardas', 'la noche entera,'], { cola: [460, 300], base: 60 }) + globo(490, 292, ['déjanos ver quién llora', 'allá afuera.'], { cola: [430, 560] }) });
{
  const h = 1080;
  V[17] = vineta(h, `${l.piedra(0, 0, 800, h, 59)}<rect width="800" height="${h}" fill="#04121e" opacity=".3"/>
<path d="M170 940V360Q170 110 400 110Q630 110 630 360V940Z" fill="#3a6a7c"/><path d="M196 940V364Q196 136 400 136Q604 136 604 364V940Z" fill="#e6f0ff"/><circle cx="400" cy="560" r="620" fill="url(#haz)"/>${rapidas(400, 540, 300, 900, 30, '#fff', .4, 6)}
<path d="M196 940V364Q196 250 240 200L290 268V1000Z" fill="url(#gmad)" stroke="#1a1020" stroke-width="5"/><path d="M604 940V364Q604 250 560 200L510 268V1000Z" fill="url(#gmad)" stroke="#1a1020" stroke-width="5"/>${T('M196 470L290 520M196 760L290 820M604 470L510 520M604 760L510 820', '#8d9ac4', 18)}
<path d="M0 940H196L290 1000H510L604 940H800V1080H0Z" fill="#143444"/><path d="M290 1000H510L640 1080H160Z" fill="#e6f0ff" opacity=".7"/>
${letras(46, 71, (a, b) => [400 + (a - .5) * (240 + b * 460), 900 - b * 640, .7 + b * .5], { c: ['#5a3fd0', '#b48a3a', '#d2608f', '#2f7f78'] })}
${[[q.topoemaCon({ ojos: 'feliz', manos: [[-100, -170], [100, -170]] }), 400, .95], [q.leechuza(), 240, .95], [q.tucuento({ alas: ['arriba', 'arriba'], mochila: false }), 570, .92], [q.anteojo(), 100, .88], [q.anonimono({ manos: [[-50, -52, -74, -74], [50, -52, 74, -74]] }), 706, .88]].map(([s, x, k]) => con('Sd', en(x, 1120, k, s))).join('')}`, { marco: false, fuera: sonido('CLAC', 400, 330, 120, -5, '#5a3fd0', '#fff') });
}

/* ===== 4. El ladrón ===== */
const cuartoTorre = h => `${l.piedra(0, 0, 800, h, 67, { t: 80, c: l.C2, junta: '#16204c' })}<rect width="800" height="${h}" fill="#080d2a" opacity=".45"/>`;
const ventanal = (x, y, w, hh) => { const a = w / 2, d = m => `M${x - a - m} ${y + m}V${y - hh + a}Q${x - a - m} ${y - hh - m} ${x} ${y - hh - m}Q${x + a + m} ${y - hh - m} ${x + a + m} ${y - hh + a}V${y + m}Z`; return `<path d="${d(26)}" fill="#5268b0"/><path d="${d(8)}" fill="#141d48"/><clipPath id="ven"><path d="${d(0)}"/></clipPath><g clip-path="url(#ven)"><rect x="${x - a}" y="${y - hh - 10}" width="${w}" height="${hh + 20}" fill="url(#gt)"/>${motas(40, 27, 800, y - hh, y, '#fff')}${lunaLlena(x, y - hh * .56, a * .52, '#f4f6ff')}${niebla(y - 10, 9, '#cfe2ff', .4)}</g>`; };
const bolita = (x, y, k, s) => en(x, y, k, q.papel([[-24, 6], [-28, -14], [-12, -28], [10, -30], [26, -16], [26, 4], [8, 14]], [[-4, -8], [10, -10]], s, undefined, 'bo' + s));
{
  const h = 1220;
  V[18] = vineta(h, `${cuartoTorre(1000)}${ventanal(400, 760, 380, 640)}<rect y="960" width="800" height="${h - 960}" fill="#26356c"/>${T('M0 960H800', '#7f96d8', 5)}<path d="M210 786H590L760 1220H40Z" fill="url(#ray)"/><ellipse cx="400" cy="1072" rx="300" ry="62" fill="#dbe8ff" opacity=".28"/>
${[[120, 1040, 1.1, 3], [650, 1020, .9, 4], [700, 1130, 1.3, 5], [220, 1160, 1.2, 6], [560, 1170, .9, 8]].map(a => sombra(a[0], a[1] + 12, 36 * a[2]) + con('Lt', bolita(...a))).join('')}
${sombra(400, 1086, 100)}<circle cx="400" cy="1000" r="190" fill="url(#hor)" opacity=".7"/>${con('Lt', en(400, 1062, 1.05, q.borrador({ ojos: 'cerrados', pagina: true, manos: [[-30, -34], [34, -30]] })))}${q.lagrima(372, 962, .9)}${q.lagrima(436, 972, .8)}${l.orillas(h)}`, { marco: false, fuera: sonido('snif', 560, 880, 62, 8, '#dbe8ff', '#16204c') });
}
V[19] = vineta(720, `<rect width="800" height="720" fill="#3b2a92"/>${rapidas(400, 420, 260, 900, 60, '#ffe3a1', .55, 17)}${con('Lt', en(300, 830, 2.25, q.leechuza({ cejas: 'enojo', pico: 'abierto', alas: ['abajo', 'senala'], mira: [.7, .1] })))}`, { fuera: globo(520, 116, ['¡Devuélvela!'], { cola: [430, 318], tipo: 'grito', z: 58, base: 44 }) });
V[20] = vineta(1240, `${cuartoTorre(1240)}<circle cx="400" cy="800" r="620" fill="url(#haz)" opacity=".6"/>${motas(40, 33, 800, 300, 1200, '#dbe8ff')}
${con('Lt', en(400, 1330, 3.3, q.borrador({ pagina: true, mira: [0, -.4], manos: [[-34, -30], [38, -26]] })))}${q.lagrima(268, 1020, 2.4)}${q.lagrima(540, 1040, 2)}`,
{ fuera: globo(260, 110, ['Él tiene final.'], { cola: [470, 230], base: 56 }) + globo(490, 236, ['¿Por qué yo no?'], { cola: [450, 470], z: 48 }) });
{
  const h = 1240;
  V[21] = vineta(h, `${cuartoTorre(h)}${ventanal(400, 1090, 600, 980)}<rect y="1116" width="800" height="124" fill="#26356c"/>${T('M0 1116H800', '#7f96d8', 5)}
<mask id="borra" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="${h}"><linearGradient id="gb" gradientUnits="userSpaceOnUse" x1="290" y1="820" x2="500" y2="560"><stop stop-color="#fff"/><stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><rect width="800" height="${h}" fill="url(#gb)"/></mask>
<g mask="url(#borra)">${con('Lt', en(380, 860, 1.6, q.borrador({ ojos: 'triste', boca: 'oh', mira: [-.8, .5], manos: [[-104, -30], [100, -160]] }), 18))}</g>
${letras(110, 87, (a, b) => { const t = a ** .8; return [430 + t * 250 + (b - .5) * (90 + 330 * t), 700 - t * 560 + (b - .5) * 240, .7 + (1 - t) * .5]; }, { z: [24, 54], c: ['#fff', '#dbe8ff', '#ffe3a1', '#c9b8ff'] })}
<circle cx="190" cy="930" r="150" fill="url(#hor)" opacity=".8"/>${con('Lt', pagina(190, 930, 1.05, -24))}${T('M256 846q-20 10 -24 30M284 870q-22 4 -30 22', '#fff', 6, ' opacity=".7"')}${l.orillas(h)}`, { marco: false, fuera: sonido('FSSSSH…', 270, 190, 104, -8, '#dbe8ff', '#16204c') });
}
V[22] = vineta(1160, `<rect width="800" height="1160" fill="url(#gt)"/>${motas(60, 41, 800, 0, 700, '#fff')}${lunaLlena(400, 420, 220, '#f4f6ff')}${niebla(1010, 45, '#cfe2ff', .6, 1.4)}${l.castillo(150, 1220, .8)}${niebla(1130, 47, '#cfe2ff', .5, 1.3)}
<circle cx="400" cy="800" r="230" fill="url(#hor)"/>${con('Lt', pagina(400, 812, 1.35, 9) + en(400, 790, 1.75, q.leechuza({ ojos: 'abiertos', pico: 'abierto', cejas: '', mira: [0, .7], alas: ['vuela', 'vuela'] }), -5))}${con('Lt', `<path d="M344 772q-14 22 6 30M362 772q0 22 6 30M440 768q14 22 -4 32M424 770q0 22 -4 32" fill="none" stroke="#ffb347" stroke-width="13" stroke-linecap="round"/>`)}
${letras(22, 91, (a, b) => [60 + a * 680, 880 + b * 200, .7], { c: ['#fff', '#dbe8ff', '#c9b8ff'] })}${T('M90 700q-30 30 -20 70M130 720q-22 22 -16 52M710 700q30 30 20 70M670 720q22 22 16 52', '#fff', 7, ' opacity=".6"')}`, { fuera: sonido('¡ZAS!', 640, 960, 124, -10) });
/* ===== 5. El regreso ===== */
V[23] = vineta(1120, `${l.piedra(0, 0, 800, 1120, 73, { t: 80 })}<rect width="800" height="1120" fill="#04121e" opacity=".4"/><circle cx="430" cy="540" r="560" fill="url(#hor)" opacity=".65"/><rect y="930" width="800" height="190" fill="#1f4a5d"/>${T('M0 930H800', '#6fc0c0', 5)}
${sombra(400, 1010, 200)}${con('Ll', en(400, 1006, 1.62, q.draculaDePie({ ojos: 'feliz', boca: 'feliz', cejas: 8 }, { delante: pagina(0, -196, 1, -3), manos: [[-50, -196], [50, -196]] })))}
${[[660, 420, 20], [250, 300, 14], [690, 560, 13], [140, 520, 16]].map(([x, y, r]) => estrella(x, y, r)).join('')}
${sombra(126, 1080, 90)}${con('Ll', en(126, 1076, 1, q.leechuza({ ojos: 'feliz', alas: ['abajo', 'arriba'] })))}${sombra(680, 1080, 90)}${con('Ll', en(680, 1076, 1, q.topoemaCon({ boca: 'risa', manos: [[-62, -58], [90, -170]] })))}`);
{
  const h = 1160;
  V[24] = vineta(h, `${l.fondoLibros(720, 151, { o: .3, filas: 4 })}${l.piso(700, h)}<circle cx="330" cy="640" r="640" fill="url(#hor)"/>${rapidas(330, 640, 260, 1000, 28, '#fff3c9', .35, 15)}
${con('Lo', libroDracula(330, 330, 1.35, -5))}${[[330, 190, 26], [170, 250, 18], [500, 230, 20], [540, 400, 15], [130, 420, 15]].map(([x, y, r]) => estrella(x, y, r)).join('')}
${letras(34, 97, (a, b) => { const g = a * 6.28; return [330 + Math.cos(g) * (200 + b * 160), 340 + Math.sin(g) * (170 + b * 110), .7]; })}
${sombra(180, 806, 90)}${con('Lb', en(180, 780, 1.12, q.anteojo({ boca: 'risa', ojos: T('M-58 -176Q-41 -198 -24 -176M58 -176Q41 -198 24 -176', '#2a2140', 6), manos: [[-120, -200], [116, -210]] }), -4))}${sombra(470, 806, 90)}${con('Lb', en(470, 780, 1.12, q.tucuento({ ojos: 'feliz', pico: 'abierto', alas: ['arriba', 'arriba'] }), 4))}
${sombra(330, 1010, 130)}${con('Lb', en(330, 1004, 1.42, q.leechuza({ ojos: 'feliz', pico: 'abierto', alas: ['arriba', 'arriba'] })))}${sombra(110, 1082, 100)}${con('Lb', en(110, 1078, 1.1, q.topoemaCon({ boca: 'risa', manos: [[-100, -180], [100, -180]] })))}
<linearGradient id="osc" x1="0" y1="0" x2="1" y2="0"><stop offset=".62" stop-color="#0a0626" stop-opacity="0"/><stop offset=".86" stop-color="#0a0626" stop-opacity=".82"/></linearGradient><rect width="800" height="${h}" fill="url(#osc)"/>
${sombra(668, 1112, 110)}${con('Lb', en(668, 1108, 1.25, q.anonimono({ boca: 'pena', tapa: .3, mira: [.9, .8], manos: [[-20, -46, -86, -62], [22, -46, 86, -62]] })))}`, { marco: false });
}
{
  const h = 1200, nota = en(0, -40, 1.3, `${q.papel([[-46, 16], [-50, -10], [-40, -30], [-14, -34], [12, -30], [40, -36], [50, -8], [44, 18], [14, 22], [-16, 16]], [[-18, -10], [14, -8], [30, 6]], 19, undefined, 'nota', false)}<text y="3" text-anchor="middle" font-family="Patrick" font-size="19" fill="#3a3870" transform="rotate(-4)">Anónimono</text>`);
  V[25] = vineta(h, `${l.fondoLibros(h, 163, { o: .72 })}<path d="M300 -20H560L700 1200H160Z" fill="url(#ray)" opacity=".55"/><circle cx="400" cy="1000" r="300" fill="url(#haz)" opacity=".55"/>
${con('Lb', en(400, 1250, 2.65, q.anonimono({ boca: 'pena', tapa: .34, mira: [0, 1], manos: [[-66, -36, -100, -66], [66, -36, 100, -66]], delante: nota })))}${motas(30, 51, 800, 200, 1150, '#dbe8ff')}${l.orillas(h)}`, { fuera: globo(400, 150, ['Pensé que ya me', 'habías olvidado.'], { cola: [400, 500], tipo: 'piensa', color: '#ece6ff' }) });
}
V[26] = vineta(560, `<circle cx="400" cy="250" r="420" fill="url(#hmo)" opacity=".45"/>${motas(40, 61, 800, 0, 540, '#fff')}${letras(26, 101, (a, b) => { let g = a * 6.28; if (Math.sin(g) > .2) g = -g; return [400 + Math.cos(g) * (330 + b * 45), 262 + Math.sin(g) * (218 + b * 30), .7]; }, { o: .55 })}
<text x="400" y="236" text-anchor="middle" font-family="Outfit" font-weight="800" font-size="62" fill="#fff">Fin del episodio 1</text><text x="400" y="306" text-anchor="middle" font-family="Outfit" font-weight="500" font-size="34" fill="#c9b8ff">La página que falta</text>
<text x="400" y="420" text-anchor="middle" font-family="Outfit" font-weight="500" font-size="27" fill="#9d90c9">El ladrón de finales · una historia de Pa'leer</text>`, { marco: false });

/* ===== portada ===== también abre el episodio */
const portada = (texto = true) => { const h = 1200; return vineta(h, `<rect width="800" height="${h}" fill="url(#gn)"/>${estante(-60, -30, 330, 1000, 171, { filas: 6 })}${estante(530, -30, 330, 1000, 183, { filas: 6 })}<rect width="800" height="${h}" fill="#120a38" opacity=".3"/>${l.ventana(400, 560, 190)}
<path d="M250 640H550L720 1200H80Z" fill="url(#ray)"/>${l.piso(960, h)}<circle cx="400" cy="1000" r="430" fill="url(#hor)" opacity=".7"/>
${con('Lt', en(400, 700, .98, q.borrador({ pagina: true, mira: [0, .6], manos: [[-30, -34], [34, -30]] })))}
${con('Lb', en(140, 1030, 1.05, q.anteojo({ boca: 'oh', mira: [.7, -.8], manos: [[-104, -70], [96, -130]] })))}${con('Lb', en(660, 1030, 1.05, q.tucuento({ pico: 'abierto', mira: [-.7, -.8], alas: ['abajo', 'arriba'] })))}
${sombra(400, 1130, 150)}${con('Lo', en(400, 1126, 1.35, q.leechuza({ alas: [null, null], mira: [0, -.9] })))}${con('Lb', libroDracula(400, 1058, .95) + '<ellipse cx="283" cy="1062" rx="19" ry="34" fill="#6a4ce0"/><ellipse cx="517" cy="1062" rx="19" ry="34" fill="#6a4ce0"/>')}
${con('Lb', en(128, 1190, 1.05, q.topoemaCon({ ojos: 'abiertos', boca: 'nervios', mira: [.6, -.9], manos: [[-40, -78], [44, -78]] })))}${con('Lb', en(676, 1190, 1.05, q.anonimono({ boca: 'serio', mira: [-.6, -.9], manos: [[-54, -50, -80, -70], [54, -50, 80, -70]] })))}
${letras(30, 111, (a, b) => { const g = a * 6.28; return [400 + Math.cos(g) * (190 + b * 100), 570 + Math.sin(g) * (190 + b * 90), .8]; })}${l.orillas(h)}
${texto ? `<rect width="800" height="360" fill="url(#tit)"/>${sonido('El ladrón', 400, 148, 132, -3)}${sonido('de finales', 400, 272, 132, -3)}` : ''}`, { marco: false, arriba: 0, abajo: texto === 'ep' ? 170 : 0, propias: '<linearGradient id="tit" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0d0630" stop-opacity=".9"/><stop offset="1" stop-color="#0d0630" stop-opacity="0"/></linearGradient>',
  fuera: texto === 'ep' ? '<text x="400" y="1268" text-anchor="middle" font-family="Outfit" font-weight="500" font-size="30" fill="#c9b8ff">Episodio 1</text><text x="400" y="1326" text-anchor="middle" font-family="Outfit" font-weight="800" font-size="52" fill="#fff">La página que falta</text>' : '' }); };
V[0] = portada('ep');
const dir = process.argv[2] || '/tmp/historieta', solo = process.argv[3]?.split(',').map(Number);
for (const n of Object.keys(V).map(Number)) if (!solo || solo.includes(n)) await p.pintar(V[n], `${dir}/v${String(n).padStart(2, '0')}.png`);
if (!solo) await p.pintar(portada(), `${dir}/portada.png`);
await p.cerrar();
