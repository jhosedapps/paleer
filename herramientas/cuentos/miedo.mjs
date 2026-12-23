// Cuento 4 de Peques: «Topoema tiene miedo». Nadie lo apura ni se burla: sale cuando está listo.
// Una lombriz con bufanda aparece escondida en casi todas las pantallas; al tocarla, saluda.
import * as d from './dibujos.mjs';
const { en, escena, estrella, brillo, sombra, flor, nube, pasto, degradado, toca, topoemaCon: topo, corazon } = d;
const bicho = (x, y, k = 1) => toca('¡Hola, lombriz!', d.lombriz(x, y, k));
const dia = degradado('s', '#8fdcff', '#dff6ff'), tierra = degradado('t', '#6b4433', '#4a2e22');
const prado = '<path d="M-20 700Q220 580 460 690T820 650V1080H-20Z" fill="#8fdca8"/><path d="M-20 850Q320 760 820 840V1080H-20Z" fill="#6bcb93"/>';
const piedras = l => l.map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r * 1.4}" ry="${r}" fill="#8a5f47"/>`).join('');
const farol = (x, y, k = 1) => en(x, y, k, '<circle cy="34" r="130" fill="#ffe08a" opacity=".16"/><circle cy="34" r="76" fill="#ffe08a" opacity=".22"/><path d="M0 -40V0" stroke="#c98f5e" stroke-width="7"/><path d="M-32 44L-16 0H16L32 44Z" fill="#ffd166"/>');
const monte = (x, y, k) => en(x, y, k, '<path d="M-150 34Q-128 -40 -72 -30Q0 -4 72 -30Q128 -40 150 34Q150 74 80 72Q0 96 -80 72Q-150 74 -150 34Z" fill="#8f5c3a"/><path d="M-120 22Q-104 -12 -70 -10" fill="none" stroke="#a8714a" stroke-width="12" stroke-linecap="round"/>');
/* medio cuerpo afuera: lo que queda por debajo del borde del hueco no se ve */
const hueco = (id, x, y, k, dentro) => `<ellipse cx="${x}" cy="${y - 6 * k}" rx="${96 * k}" ry="${30 * k}" fill="#3a2419"/><clipPath id="${id}"><path d="M0 -200H800V${y}H${x + 96 * k}Q${x} ${y + 40 * k} ${x - 96 * k} ${y}H0Z"/></clipPath><g clip-path="url(#${id})">${dentro}</g>${monte(x, y + 14 * k, k)}`;
const cuarto = dentro => escena(`<rect width="800" height="1066" fill="#8f5c3a"/><path d="M60 1080V420Q60 130 400 130T740 420V1080Z" fill="url(#t)"/><path d="M-20 920Q400 880 820 920V1080H-20Z" fill="#7a4f38"/>${piedras([[30, 200, 16], [770, 260, 18], [110, 90, 13], [660, 70, 15], [28, 700, 14], [776, 640, 12]])}${dentro}`, tierra);
const campo = dentro => escena(`<rect width="800" height="1066" fill="url(#s)"/>${prado}${dentro}`, dia);
const conGafas = d.anteojoConGafas;
const libros = (x, y) => `<rect x="${x}" y="${y - 24}" width="104" height="24" rx="6" fill="#38bfa7"/><rect x="${x + 10}" y="${y - 47}" width="92" height="23" rx="6" fill="#ffb03b"/><rect x="${x + 2}" y="${y - 70}" width="88" height="23" rx="6" fill="#8f6dff"/>`;

const portada = escena(`<rect width="800" height="1066" fill="url(#p)"/>${nube(170, 220, 1.2)}${nube(640, 300, 1)}<path d="M-20 800Q400 690 820 800V1080H-20Z" fill="#5cc48b"/>
${hueco('h', 400, 870, 1.7, en(400, 1010, 2.6, topo({ ojos: 'miedo', mira: [.6, -.3], boca: 'nervios', manos: [null, null] })))}${en(400, 870, 2.2, d.pata(-66, 0) + d.pata(66, 0))}
${flor(110, 850, 40, '#fff', 120)}${flor(700, 860, 40, '#ffb03b', 110, '#fff')}${pasto(210, 1030, 1.7, '#3aa277')}${pasto(640, 1040, 1.7, '#3aa277')}`, degradado('p', '#c9b0ff', '#ffd9e6'));

const p1 = cuarto(`${farol(400, 190)}<path d="M120 560H300" stroke="#c98f5e" stroke-width="16" stroke-linecap="round"/>${libros(150, 552)}<rect x="520" y="430" width="150" height="120" rx="12" fill="#c98f5e"/><rect x="534" y="444" width="122" height="92" rx="6" fill="#bfeaff"/>${corazon(595, 490, 1.1)}
<ellipse cx="400" cy="952" rx="300" ry="54" fill="#38bfa7"/><ellipse cx="400" cy="952" rx="250" ry="38" fill="none" stroke="#c9f5ea" stroke-width="7" stroke-dasharray="20 16"/>${sombra(400, 950, 160, .3)}${en(400, 946, 1.95, d.topoema)}${bicho(620, 1000, 1)}`);
const pelota = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffd166"/><path d="M${x - r} ${y}Q${x} ${y - r * .7} ${x + r} ${y}M${x - r * .8} ${y + r * .6}Q${x} ${y} ${x + r * .8} ${y + r * .6}" fill="none" stroke="#7c5cff" stroke-width="${r * .2}"/>`;
const p2 = escena(`<rect width="800" height="1066" fill="#bfeaff"/>${nube(160, 130, .9)}${nube(660, 110, 1)}<path d="M-20 440Q300 340 820 430V560H-20Z" fill="#8fdca8"/><rect y="510" width="800" height="560" fill="#a8714a"/><path d="M0 486Q100 470 200 486T400 486T600 486T800 486V534Q600 520 400 536T0 530Z" fill="#4fbb84"/>
${en(190, 506, 1.05, d.tucuento)}${en(400, 506, 1.0, d.anonimonoCon({ boca: 'risa' }))}${en(612, 506, 1.05, conGafas({ boca: 'risa', manos: [[-104, -140], [104, -140]] }))}${pelota(300, 190, 36)}<path d="M200 270Q220 190 256 178" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 18"/>
<path d="M110 1000Q90 640 400 640T690 1000Q400 1050 110 1000Z" fill="#4a2e22"/>${piedras([[60, 620, 14], [730, 600, 16], [50, 900, 13], [750, 860, 12], [380, 580, 10]])}${farol(560, 690, .6)}
${en(360, 1000, 1.3, topo({ ojos: 'abiertos', mira: [0, -1], boca: 'oh', manos: [[-100, -150], [62, -58]] }))}${bicho(560, 992, .95)}
<path d="M200 800q-16 -18 0 -36M176 814q-30 -32 0 -66" fill="none" stroke="#ffe9a3" stroke-width="8" stroke-linecap="round"/>`);
const rampa = dentro => escena(`<rect width="800" height="1066" fill="#8f5c3a"/><path d="M-20 1080V640Q60 440 330 400Q470 370 500 -20H760Q770 330 700 560Q660 760 820 1080Z" fill="url(#t)"/><path d="M500 -20H760Q768 200 734 400L300 960H60Q480 560 500 -20Z" fill="#fff1a8" opacity=".2"/><ellipse cx="632" cy="-6" rx="150" ry="92" fill="#c9f1ff"/>
<path d="M-20 950Q400 900 820 950V1080H-20Z" fill="#7a4f38"/>${piedras([[90, 200, 18], [280, 130, 14], [220, 300, 12], [770, 700, 14]])}${dentro}`, tierra);
const p3 = rampa(`${sombra(300, 970, 160, .3)}${en(300, 966, 1.95, topo({ ojos: 'miedo', mira: [.8, -1], boca: 'nervios', manos: [[-44, -80], [44, -80]] }))}${bicho(590, 1000, 1.05)}`);
const p4 = cuarto(`<circle cx="330" cy="620" r="17" fill="#fff"/><circle cx="352" cy="572" r="26" fill="#fff"/><path d="M190 500Q90 490 110 390Q90 270 220 250Q280 150 410 190Q540 140 610 240Q720 270 690 390Q700 500 580 500Q400 556 190 500Z" fill="#fff"/>
${Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5; return `<path d="M${(400 + 96 * Math.cos(a)).toFixed(0)} ${(358 + 96 * Math.sin(a)).toFixed(0)}L${(400 + 124 * Math.cos(a)).toFixed(0)} ${(358 + 124 * Math.sin(a)).toFixed(0)}" stroke="#ffc53d" stroke-width="15" stroke-linecap="round"/>`; }).join('')}<circle cx="400" cy="358" r="78" fill="#ffd95e"/><circle cx="376" cy="350" r="8" fill="#3a2748"/><circle cx="424" cy="350" r="8" fill="#3a2748"/><path d="M380 376Q400 394 420 376" fill="none" stroke="#3a2748" stroke-width="6" stroke-linecap="round"/>
${flor(200, 366, 24, '#ff9fc0', 60)}${en(590, 400, .8, '<path d="M-30 -20Q-44 -60 -10 -46Q0 -70 14 -46Q46 -58 30 -20Q24 20 0 24Q-24 20 -30 -20Z" fill="#b9a3ff"/><path d="M-10 -8q4 -5 8 0M6 -8q4 -5 8 0" stroke="#2a2140" stroke-width="5" stroke-linecap="round" fill="none"/>')}
${sombra(380, 960, 150, .3)}${en(380, 956, 1.6, topo({ ojos: 'miedo', mira: [0, -1], boca: 'nervios', manos: [[-44, -80], [44, -80]] }))}${bicho(610, 1000, 1)}`);
const p5 = campo(`${nube(160, 190, 1.1)}${nube(640, 160, .9)}${sombra(250, 702, 100, .2)}${en(250, 698, 1.3, d.leechuza)}${sombra(560, 702, 100, .2)}${en(560, 698, 1.3, d.tucuentoMochila)}
${sombra(170, 912, 110, .22)}${en(170, 908, 1.3, d.anteojoLee)}${sombra(632, 912, 110, .22)}${en(632, 908, 1.3, d.anonimono)}<ellipse cx="400" cy="900" rx="98" ry="30" fill="#3a2419"/><circle cx="376" cy="897" r="8" fill="#fff"/><circle cx="424" cy="897" r="8" fill="#fff"/><circle cx="376" cy="895" r="4" fill="#17112b"/><circle cx="424" cy="895" r="4" fill="#17112b"/>${monte(400, 916, 1.05)}${bicho(560, 1010, .9)}${pasto(110, 1030, 1.5, '#43aa79')}${pasto(300, 1046, 1.5, '#43aa79')}`);
const p6 = campo(`${nube(180, 220, 1.3)}${nube(610, 330, 1.1)}${hueco('h', 400, 800, 1.9, `<path d="M400 960V610" stroke="#8d7cba" stroke-width="70" stroke-linecap="round"/>`)}${en(400, 590, 3.2, d.pata(0, 0))}
<path d="M290 560q-24 -26 -10 -60M510 560q24 -26 10 -60" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/>${flor(120, 760, 40, '#fff', 120)}${flor(690, 770, 40, '#ffb03b', 120, '#fff')}${bicho(610, 1000, 1.1)}${pasto(150, 1030, 1.7, '#43aa79')}`);
const p7 = campo(`${nube(170, 230, 1.2)}${nube(640, 210, 1.1)}${hueco('h', 400, 800, 1.7, en(400, 1000, 2.5, topo({ ojos: 'fuerte', boca: 'nervios', manos: [null, null] })))}${en(400, 800, 2.2, d.pata(-66, 0) + d.pata(66, 0))}
${flor(110, 780, 40, '#ff9fc0', 120)}${flor(700, 780, 40, '#fff', 120)}${bicho(180, 1010, 1.1)}${pasto(620, 1030, 1.7, '#43aa79')}`);
const p8 = campo(`${nube(150, 200, 1.1)}${nube(660, 260, 1)}<ellipse cx="400" cy="900" rx="125" ry="38" fill="#3a2419"/>${monte(400, 922, 1.35)}
<path d="M270 850Q250 760 270 690M530 850Q550 760 530 690M340 846V790M460 846V790" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".85"/>${en(400, 760, 1.95, topo({ boca: 'risa', manos: [[-112, -190], [112, -190]] }))}
${estrella(190, 420, 22)}${estrella(620, 440, 22, '#ff9fc0')}${estrella(250, 290, 16, '#fff')}${estrella(560, 270, 16, '#fff')}${bicho(610, 1020, 1)}${pasto(140, 990, 1.6, '#43aa79')}`);
const granFlor = toca('¡Qué flor tan linda!', flor(560, 560, 120, '#ff9fc0', 340));
const p9 = campo(`${nube(170, 190, 1.2)}${nube(500, 260, .8)}${granFlor}${brillo(690, 420, 26)}${brillo(440, 430, 20)}${sombra(230, 962, 150, .22)}${en(230, 958, 1.75, topo({ ojos: 'abiertos', mira: [1, -.6], boca: 'oh', manos: [[-72, -58], [98, -110]] }))}${bicho(660, 1000, 1)}${pasto(400, 1030, 1.6, '#43aa79')}`);
const p10 = escena(`<rect width="800" height="1066" fill="url(#p)"/>${[[140, 260, 1.2], [650, 200, 1.5], [690, 440, .9], [110, 500, .8], [400, 170, 1]].map(([x, y, k], i) => corazon(x, y, k, i % 2 ? '#c9b0ff' : '#ff9fc0')).join('')}<path d="M-20 860Q400 760 820 860V1080H-20Z" fill="#6bcb93"/>
${sombra(400, 974, 210, .22)}${en(400, 970, 2.45, topo({ boca: 'sonrisa', manos: [[-52, -72], null] }))}${toca('¡Mmm! ¡Qué rico huele!', flor(530, 690, 66, '#ff9fc0', 150))}${en(400, 970, 2.45, d.pata(52, -72))}${bicho(660, 1010, 1)}`, degradado('p', '#ffe3ee', '#fff6e0'));
const p11 = campo(`${nube(170, 170, 1)}${nube(640, 190, 1.1)}${sombra(240, 712, 95, .2)}${en(240, 708, 1.25, d.leechuza)}${sombra(560, 712, 95, .2)}${en(560, 708, 1.25, d.tucuento)}
<ellipse cx="400" cy="950" rx="370" ry="90" fill="#fff1dc"/><ellipse cx="400" cy="950" rx="318" ry="70" fill="none" stroke="#b9a3ff" stroke-width="8" stroke-dasharray="24 18"/>
${sombra(180, 944, 100, .22)}${en(180, 940, 1.2, conGafas({ boca: 'risa' }))}${sombra(624, 944, 100, .22)}${en(624, 940, 1.2, d.anonimonoCon({ boca: 'risa' }))}${sombra(400, 984, 120, .25)}${en(400, 980, 1.45, topo({ boca: 'risa', manos: [[-62, -58], [80, -128]] }))}${flor(520, 748, 28, '#ff9fc0', 56)}${bicho(270, 1036, .85)}`);

d.guardar('miedo', 'Topoema tiene miedo', portada, [
  { t: 'Topoema vive tranquilo en su túnel.', d: p1 },
  { t: 'Afuera juegan sus amigos.', d: p2 },
  { t: 'Topoema quiere salir, pero tiene miedo.', d: p3 },
  { t: '¿Y si allá afuera todo es muy grande?', d: p4 },
  { t: 'Sus amigos lo esperan sin apuro.', d: p5 },
  { t: 'Primero, Topoema saca una mano.', d: p6 },
  { t: 'Después, saca la cabeza.', d: p7 },
  { t: 'Respira hondo, ¡y sale!', d: p8 },
  { t: 'Entonces ve su primera flor.', d: p9 },
  { t: '«¡Qué bonita!», suspira Topoema.', d: p10 },
  { t: 'Salir da menos miedo con amigos.', d: p11 }
]);
