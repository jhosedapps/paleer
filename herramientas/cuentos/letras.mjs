// Cuento 3 de Peques: «La mochila de Tucuento». Las letras aparecen en cosas que empiezan por ellas y al final
// forman AMIGO, en ese mismo orden. Cada letra conserva su color en todo el cuento.
import * as d from './dibujos.mjs';
const { en, escena, estrella, brillo, sombra, flor, nube, pasto, degradado, cielo, toca, letra } = d;
const C = { A: '#7c5cff', M: '#1fa893', I: '#f08a24', G: '#3f7be0', O: '#e8629a' };
const L = (t, x, y, z, g = 0) => toca(`¡La ${t}!`, letra(t, x, y, z, g, C[t]));
const dia = degradado('s', '#8fdcff', '#dff6ff');
const prado = (a = '#8fdca8', b = '#6bcb93') => `<path d="M-20 720Q220 600 460 710T820 670V1080H-20Z" fill="${a}"/><path d="M-20 850Q320 750 820 840V1080H-20Z" fill="${b}"/>`;
const campo = (dentro, fondo = prado()) => escena(`<rect width="800" height="1066" fill="url(#s)"/>${fondo}${dentro}`, dia);
const vacia = d.mochila.replace(/<g><rect x="-25".*?<\/g>/s, '<ellipse cx="0" cy="-7" rx="37" ry="9" fill="#33208a"/>');
const vuela = d.tucuento.replace(/<path d="M-88 -146C-110[^>]*>/, '<path d="M-86 -140C-122 -170 -138 -206 -130 -236C-100 -222 -72 -186 -70 -132Z" fill="#3b459e"/>');

const portada = escena(`<rect width="800" height="1066" fill="url(#q)"/>${[[140, 240, 120], [700, 330, 100], [90, 700, 80]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".2"/>`).join('')}
<path d="M-20 900Q400 780 820 900V1080H-20Z" fill="#2da592"/>${sombra(390, 960, 210, .3)}${en(390, 955, 2.4, d.tucuentoMochila)}
${L('G', 180, 280, 125, -12)}${L('O', 310, 190, 105, 6)}${L('A', 450, 220, 125, -6)}${L('I', 575, 210, 110, 12)}${L('M', 650, 350, 105, 8)}`, degradado('q', '#7fe0cb', '#38bfa7'));

const camino = '<path d="M250 1080Q330 900 470 850T620 700L668 706Q640 860 540 910T470 1080Z" fill="#f6dfae"/>';
const p1 = campo(`${nube(180, 210, 1.2)}${nube(620, 280, .9)}${camino}${flor(120, 800, 34, '#ff9fc0', 90)}${flor(700, 850, 34, '#8f6dff', 90)}${sombra(390, 950, 190, .25)}${en(390, 945, 2.25, d.tucuentoMochila)}${L('A', 664, 740, 74, 14)}${L('M', 648, 640, 62, -8)}`);
const p2 = campo(`${nube(150, 180, 1.1)}${camino}${sombra(330, 900, 150, .2)}${en(330, 830, 1.95, vuela, -8)}
<ellipse cx="250" cy="985" rx="62" ry="32" fill="#b3a9c9"/><ellipse cx="236" cy="976" rx="30" ry="12" fill="#d2cae2"/>
<g transform="translate(560 640) rotate(118) scale(2.1)">${vacia}</g>
${L('A', 640, 850, 118, 18)}${L('M', 500, 960, 104, -14)}${L('I', 690, 720, 100, 24)}${L('G', 650, 990, 110, 8)}${L('O', 690, 560, 96, -16)}`);
const p3 = campo(`${nube(640, 190, 1.1)}<rect x="355" y="560" width="96" height="370" rx="24" fill="#a86d3f"/><path d="M400 700Q470 660 500 600" fill="none" stroke="#a86d3f" stroke-width="30" stroke-linecap="round"/>
${[[400, 300, 180], [240, 400, 135], [560, 400, 140], [320, 510, 125], [490, 510, 125]].map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${i % 2 ? '#43aa79' : '#4db884'}"/>`).join('')}${[[230, 330], [560, 310], [600, 480], [250, 500], [410, 170]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="20" fill="#ffb03b"/><path d="M${x} ${y - 18}q4 -12 14 -14" stroke="#2f7a55" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('')}
${L('A', 402, 480, 270, -4)}${sombra(610, 992, 95, .22)}${en(610, 988, 1.15, d.tucuento)}${pasto(180, 960, 1.7, '#43aa79')}${pasto(330, 1010, 1.5, '#43aa79')}`);
const p4 = campo(`${nube(160, 180, 1)}${nube(690, 420, .8)}
${L('M', 400, 590, 330)}${sombra(180, 992, 95, .22)}${en(180, 988, 1.15, d.tucuento)}${pasto(420, 990, 1.6, '#43aa79')}${flor(620, 890, 32, '#ffb03b', 80, '#fff')}${flor(700, 930, 28, '#fff', 70)}`,
  `<path d="M-60 800L230 270Q262 226 294 270L410 480L520 300Q548 262 578 300L860 800Z" fill="#8f86cf"/><path d="M168 384L230 270Q262 226 294 270L356 382L318 356L284 396L250 352L214 398Z" fill="#fff"/><path d="M462 396L520 300Q548 262 578 300L634 398L600 378L566 412L530 372L496 408Z" fill="#fff"/>${prado()}`);
const p5 = escena(`<rect width="800" height="1066" fill="url(#s)"/><circle cx="150" cy="210" r="62" fill="#ffe27a"/>${nube(620, 180, 1.1)}<rect y="620" width="800" height="450" fill="#3fa9e0"/><path d="M0 700q50 -24 100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0M-50 960q50 -24 100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0" fill="none" stroke="#9fdcf5" stroke-width="9" stroke-linecap="round"/>
<ellipse cx="400" cy="850" rx="330" ry="66" fill="#8fd6f2"/><path d="M110 850Q220 710 400 706T690 850Q400 910 110 850Z" fill="#ffe0a0"/><path d="M250 750Q400 690 560 752Q400 780 250 750Z" fill="#8fdca8"/>
<path d="M520 760Q560 600 506 420" fill="none" stroke="#a86d3f" stroke-width="34" stroke-linecap="round"/><path d="M524 690l28 -8M530 620l28 -4M526 550l28 4M516 486l26 6" stroke="#8a5630" stroke-width="6" stroke-linecap="round"/>
${[[-150, -10], [-110, -110], [40, -140], [150, -60], [140, 60], [-90, 90]].map(([x, y]) => `<path d="M506 410Q${506 + x * .5} ${410 + y * .5 - 70} ${506 + x * 1.15} ${410 + y + 40}Q${506 + x * .5} ${410 + y * .5 - 6} 506 410Z" fill="${y > 0 ? '#3aa277' : '#4db884'}"/>`).join('')}<circle cx="490" cy="430" r="18" fill="#8a5630"/><circle cx="522" cy="436" r="18" fill="#9c6638"/>
${L('I', 330, 780, 330)}${en(610, 830, .95, d.tucuento)}`, dia);
const gato = `<path d="M150 -40C250 -50 262 -190 190 -196" fill="none" stroke="#f0a04b" stroke-width="40" stroke-linecap="round"/><path d="M-150 0Q-170 -150 0 -160Q170 -150 160 0Z" fill="#ffb45e"/><path d="M40 -154Q52 -120 40 -96M84 -140Q98 -108 88 -84M122 -112Q134 -84 126 -62" fill="none" stroke="#e98f3a" stroke-width="13" stroke-linecap="round"/><ellipse cx="-20" cy="-6" rx="34" ry="17" fill="#ffd9a3"/><ellipse cx="90" cy="-6" rx="38" ry="17" fill="#ffd9a3"/>
<path d="M-196 -196L-190 -282L-128 -236ZM-24 -196L-30 -282L-92 -236Z" fill="#ffb45e"/><path d="M-182 -218L-180 -258L-150 -236ZM-38 -218L-40 -258L-70 -236Z" fill="#ffb8d2"/><ellipse cx="-110" cy="-158" rx="100" ry="88" fill="#ffb45e"/><path d="M-110 -244v34M-138 -238l5 28M-82 -238l-5 28" stroke="#e98f3a" stroke-width="11" stroke-linecap="round"/><ellipse cx="-110" cy="-124" rx="46" ry="32" fill="#fff1dc"/>
<path d="M-168 -164Q-150 -148 -132 -164M-88 -164Q-70 -148 -52 -164" fill="none" stroke="#3a2748" stroke-width="7" stroke-linecap="round"/><path d="M-120 -142h20l-10 11Z" fill="#ff8fb3"/><path d="M-110 -131v6q-9 12 -20 5M-110 -125q9 12 20 5" fill="none" stroke="#3a2748" stroke-width="5" stroke-linecap="round"/><path d="M-190 -140l-34 -8M-190 -126l-34 4M-30 -140l34 -8M-30 -126l34 4" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`;
const p6 = campo(`${nube(170, 190, 1.1)}${nube(560, 160, .8)}${sombra(410, 922, 250, .22)}<path d="M150 900Q410 990 670 900Q700 960 640 984H180Q120 960 150 900Z" fill="#8f6dff"/><path d="M150 900Q410 960 670 900" fill="none" stroke="#b9a3ff" stroke-width="10"/>${en(400, 920, 1.3, gato)}
${L('G', 470, 720, 250, 8)}${en(660, 700, .9, d.tucuento)}${pasto(100, 1000, 1.6, '#43aa79')}${pasto(730, 1010, 1.6, '#43aa79')}`);
const p7 = campo(`${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, P = (r, b) => `${(400 + r * Math.cos(a + b)).toFixed(0)} ${(410 + r * Math.sin(a + b)).toFixed(0)}`; return `<path d="M${P(232, -.12)}L${P(i % 2 ? 296 : 326, 0)}L${P(232, .12)}Z" fill="#ffc53d" stroke="#ffc53d" stroke-width="12" stroke-linejoin="round"/>`; }).join('')}<circle cx="400" cy="410" r="212" fill="#ffd95e"/>
${L('O', 400, 545, 390)}<ellipse cx="365" cy="396" rx="12" ry="16" fill="#3a2748"/><ellipse cx="435" cy="396" rx="12" ry="16" fill="#3a2748"/><path d="M372 432Q400 456 428 432" fill="none" stroke="#3a2748" stroke-width="8" stroke-linecap="round"/>${nube(170, 640, 1.2)}${nube(640, 660, 1)}
${sombra(400, 992, 105, .22)}${en(400, 988, 1.2, vuela)}${flor(180, 900, 32, '#ff9fc0', 80)}${flor(640, 900, 32, '#8f6dff', 80)}`);
const p8 = campo(`${nube(150, 200, 1)}${nube(660, 170, .9)}${sombra(330, 940, 180, .25)}${en(330, 935, 2.0, vuela)}<g transform="translate(570 880) scale(2.6)">${vacia}</g>
${L('A', 486, 800, 92, -16)}${L('M', 560, 772, 88, 4)}${L('I', 628, 790, 90, 12)}${L('G', 520, 700, 86, 10)}${L('O', 606, 692, 84, -10)}${brillo(690, 640, 26, '#fff6c9')}${brillo(450, 620, 20, '#fff6c9')}`);
const fila = (y, z) => [['A', 140], ['M', 280], ['I', 394], ['G', 508], ['O', 648]].map(([t, x], i) => L(t, x, y + (i % 2 ? 14 : 0), z, [-5, 3, -3, 4, -4][i])).join('');
const p9 = campo(`${nube(170, 180, 1)}${nube(640, 230, 1.1)}${fila(440, 150)}${sombra(400, 950, 170, .25)}${en(400, 945, 1.75, d.tucuento)}${pasto(130, 960, 1.6, '#43aa79')}${pasto(680, 960, 1.6, '#43aa79')}`);
const papel = ['#ff9fc0', '#ffd166', '#7c5cff', '#38bfa7', '#ffb03b'];
const p10 = escena(`<rect width="800" height="1066" fill="#ffcf5c"/>${Array.from({ length: 16 }, (_, i) => { const p = t => `${(400 + 1100 * Math.cos(t)).toFixed(0)} ${(420 + 1100 * Math.sin(t)).toFixed(0)}`, a = i * Math.PI / 8; return `<path d="M400 420L${p(a)}L${p(a + Math.PI / 16)}Z" fill="#ffe9a3"/>`; }).join('')}
${Array.from({ length: 34 }, (_, i) => `<rect x="${(i * 173) % 780}" y="${(i * 97) % 700 + 30}" width="22" height="12" rx="4" transform="rotate(${i * 47 % 180} ${(i * 173) % 780} ${(i * 97) % 700 + 30})" fill="${papel[i % 5]}"/>`).join('')}<path d="M60 330Q400 260 740 330V560Q400 490 60 560Z" fill="#fff"/><path d="M60 330Q400 260 740 330V560Q400 490 60 560Z" fill="none" stroke="#7c5cff" stroke-width="12" stroke-linejoin="round"/>
${[['A', 150, 506], ['M', 282, 488], ['I', 392, 480], ['G', 502, 486], ['O', 642, 502]].map(([t, x, y]) => L(t, x, y, 150)).join('')}${en(400, 1040, 1.95, vuela)}`);
const p11 = campo(`${nube(150, 180, 1)}${nube(650, 210, 1.1)}${[['A', 200, 330], ['M', 310, 270], ['I', 402, 250], ['G', 494, 268], ['O', 604, 330]].map(([t, x, y], i) => L(t, x, y, 96, [-14, -7, 0, 7, 14][i])).join('')}
${sombra(250, 722, 95, .2)}${en(250, 718, 1.25, d.leechuza)}${sombra(560, 722, 95, .2)}${en(560, 718, 1.25, d.anteojoConGafas({ boca: 'risa', manos: [[-104, -140], [104, -140]] }))}
${sombra(185, 962, 100, .22)}${en(185, 958, 1.2, d.topoemaCon({ boca: 'risa', manos: [[-96, -130], [80, -120]] }))}${sombra(620, 962, 105, .22)}${en(620, 958, 1.2, d.anonimonoCon({ boca: 'risa' }))}${sombra(400, 992, 115, .25)}${en(400, 988, 1.4, d.tucuentoMochila)}`);

d.guardar('letras', 'La mochila de Tucuento', portada, [
  { t: 'Tucuento lleva su mochila llena de letras.', d: p1 },
  { t: '¡Ay! Tropieza, y las letras salen volando.', d: p2 },
  { t: 'La A está en el árbol.', d: p3 },
  { t: 'La M está en la montaña.', d: p4 },
  { t: 'La I está en la isla.', d: p5 },
  { t: 'La G está con el gato.', d: p6 },
  { t: 'La O está en el sol.', d: p7 },
  { t: '¡Ya las encontró todas!', d: p8 },
  { t: 'Tucuento las pone en fila.', d: p9 },
  { t: '¡Las letras dicen «amigo»!', d: p10 },
  { t: 'Y llegan todos sus amigos a jugar.', d: p11 }
]);
