// Cuento 5 de Peques: «¿Quién se comió el banano?». La pista está a la vista desde la portada: Anónimono lleva la
// cáscara colgada de la cola en TODAS las pantallas donde se le ve la cola. Las huellas tienen el color de los pies de cada uno.
import * as d from './dibujos.mjs';
const { en, escena, estrella, brillo, sombra, flor, nube, pasto, degradado, cielo, toca, banano } = d;
const pista = toca('¡Mira! ¡Una cáscara!', '<rect x="60" y="-110" width="90" height="100" fill="#fff" opacity="0"/>' + d.cascara(106, -54, 1.05, 12));
const mono = (o = {}) => d.anonimonoCon({ cola: '', ...o }) + pista;
const AZUL = '#3fa3e0', ROSA = '#e5709c', NARANJA = '#f0962e', CREMA = '#fff0cf';
const huella = (x, y, g, c, k = 1) => en(x, y, k, `<ellipse cy="8" rx="19" ry="23" fill="${c}"/><circle cx="-20" cy="-20" r="9" fill="${c}"/><circle cy="-28" r="10" fill="${c}"/><circle cx="20" cy="-20" r="9" fill="${c}"/>`, g);
const rastro = (c, pts, k = 1) => pts.map(([x, y, g], i) => huella(x, y, g, c, k)).join('');
const conGafas = d.anteojoConGafas;
const dia = degradado('s', '#8fdcff', '#dff6ff');
const campo = dentro => escena(`<rect width="800" height="1066" fill="url(#s)"/><path d="M-20 600Q220 480 460 590T820 550V1080H-20Z" fill="#8fdca8"/><path d="M-20 720Q320 640 820 710V1080H-20Z" fill="#6bcb93"/>${dentro}`, dia);
const arbol = (x, y, k) => en(x, y, k, '<rect x="-20" y="-150" width="40" height="150" rx="12" fill="#a86d3f"/><circle cy="-210" r="92" fill="#4db884"/><circle cx="-62" cy="-170" r="56" fill="#43aa79"/><circle cx="62" cy="-170" r="56" fill="#4db884"/>');

const portada = escena(`<rect width="800" height="1066" fill="url(#p)"/>${[[150, 230, 120], [680, 280, 100], [90, 640, 70]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".2"/>`).join('')}<path d="M-20 880Q400 770 820 880V1080H-20Z" fill="#f0a03c"/>
${rastro(CREMA, [[120, 1000, 60], [220, 950, 70], [610, 1010, 80], [705, 960, 60]], 1.15)}${sombra(385, 950, 200, .25)}${en(385, 945, 2.35, mono({ pose: 'lupa' }))}`, degradado('p', '#ffe27a', '#ffc04d'));

const p1 = campo(`${nube(170, 180, 1.1)}${nube(600, 150, .9)}${sombra(545, 822, 140, .2)}${en(545, 818, 1.5, mono({ boca: 'oh' }))}${sombra(230, 822, 150, .2)}${en(225, 818, 1.75, conGafas({ boca: 'oh', manos: [[-118, -130], [104, -96]] }))}
<path d="M110 1080L160 850H640L690 1080Z" fill="#fff"/><path d="M160 850H640L650 900H150Z" fill="#b9a3ff"/>${[190, 270, 350, 430, 510, 590].map(x => `<path d="M${x} 850h40l${(x - 380) * .09} 50h-${42}Z" fill="#8f6dff" opacity=".6"/>`).join('')}
<ellipse cx="395" cy="866" rx="120" ry="28" fill="#5fd4be"/><ellipse cx="395" cy="860" rx="112" ry="24" fill="#fff"/><ellipse cx="395" cy="860" rx="74" ry="14" fill="#e6f7f3"/><path d="M340 800q-10 -14 0 -28M395 790v-32M450 800q10 -14 0 -28" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>`);
const p2 = campo(`${nube(620, 170, 1.1)}${nube(130, 260, .8)}${rastro(AZUL, [[110, 960, 20], [140, 860, 26], [118, 760, 10]])}${rastro(ROSA, [[250, 1020, 60], [610, 1010, 110]])}${rastro(NARANJA, [[690, 900, -30], [650, 800, -20], [690, 700, -6]])}${sombra(385, 950, 180, .22)}${en(385, 945, 2.15, mono({ pose: 'lupa' }))}`);
/* misma composición en las tres: Anónimono al frente a la izquierda y el dueño de las huellas al fondo */
const sigue = (c, quien, extra) => campo(`${nube(160, 170, 1)}${arbol(700, 640, .9)}${rastro(c, [[640, 1000, -40], [530, 940, -60], [600, 850, 10], [500, 800, -40], [560, 730, 10]], 1.05)}
${sombra(520, 672, 130, .2)}${en(520, 668, 1.5, quien)}${extra}${sombra(235, 982, 150, .22)}${en(215, 978, 1.5, mono({ pose: 'lupa' }))}`);
const uvas = (x, y, k) => en(x, y, k, [[-22, 0], [0, 0], [22, 0], [-11, 19], [11, 19], [0, 38]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="13" fill="#8f6dff"/><circle cx="${a - 4}" cy="${b - 4}" r="4" fill="#d3c6ff"/>`).join('') + '<path d="M0 -10Q0 -26 10 -34" fill="none" stroke="#2f7a55" stroke-width="6" stroke-linecap="round"/><path d="M4 -20Q28 -38 38 -16Q20 -6 4 -20Z" fill="#3fb487"/>');
const p3 = sigue(AZUL, d.tucuento, uvas(690, 350, 1.35));
const p4 = sigue(ROSA, d.topoemaCon({ boca: 'risa', manos: [[-62, -58], [86, -108]] }), en(650, 500, 1.25, '<path d="M-16 -22Q0 -34 16 -22Q14 20 0 56Q-14 20 -16 -22Z" fill="#ff9a3d"/><path d="M-10 -6h12M-6 12h10" stroke="#e57f22" stroke-width="4" stroke-linecap="round"/><path d="M0 -26Q-22 -44 -18 -64M0 -26Q0 -52 2 -72M0 -26Q20 -44 22 -60" fill="none" stroke="#3fb487" stroke-width="9" stroke-linecap="round"/>', 24));
const galleta = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#e0a35c"/><circle cx="${x}" cy="${y}" r="${r * .86}" fill="#edb872"/>${[[-.4, -.3], [.3, -.45], [.45, .2], [-.1, .1], [-.35, .45], [.15, .55]].map(([a, b]) => `<circle cx="${x + a * r}" cy="${y + b * r}" r="${r * .13}" fill="#6b4433"/>`).join('')}`;
const p5 = sigue(NARANJA, d.leechuzaQuieta, `<ellipse cx="520" cy="592" rx="92" ry="17" fill="#fff"/>${galleta(482, 572, 26)}${galleta(556, 572, 26)}${galleta(520, 556, 28)}`);
const p6 = campo(`${nube(170, 170, 1.1)}${nube(630, 210, 1)}${rastro(CREMA, [[230, 1010, 30], [330, 960, 70], [450, 960, 100], [560, 920, 50], [630, 830, 0], [600, 730, -40], [510, 680, -70]], 1.25)}${sombra(240, 862, 150, .22)}${en(235, 858, 1.8, mono({ boca: 'oh' }))}
${en(560, 420, 1.5, '<path d="M-40 -30Q-40 -80 6 -80T50 -34Q50 -4 6 10V34" fill="none" stroke="#fff" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6" cy="78" r="19" fill="#fff"/><path d="M-40 -30Q-40 -80 6 -80T50 -34Q50 -4 6 10V34" fill="none" stroke="#7c5cff" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6" cy="78" r="12" fill="#7c5cff"/>')}`);
const palmas = `<rect x="70" y="300" width="52" height="560" rx="20" fill="#a86d3f"/><rect x="678" y="300" width="52" height="560" rx="20" fill="#a86d3f"/>${[[96, 260, 130], [704, 260, 130], [10, 340, 80], [190, 330, 70], [610, 330, 70], [790, 340, 80]].map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${i % 2 ? '#43aa79' : '#4db884'}"/>`).join('')}`;
const hamaca = '<path d="M118 540Q400 800 682 540Q640 780 400 790T118 540Z" fill="#ff9fc0"/><path d="M150 588Q400 830 650 588M196 650Q400 810 604 650" fill="none" stroke="#fff1dc" stroke-width="13"/><path d="M96 520L128 552M704 520L672 552" stroke="#fff1dc" stroke-width="10" stroke-linecap="round"/>';
const p7 = campo(`${nube(400, 170, 1.1)}${palmas}${d.cascara(330, 640, 1.2, -20)}${hamaca}${d.cascara(490, 850, 1.3, 14)}${rastro(CREMA, [[690, 1010, -50], [590, 960, -60], [490, 960, -50], [400, 900, -10]], 1.15)}${sombra(200, 1002, 120, .22)}${en(185, 998, 1.25, mono({ boca: 'oh' }))}`);
const p8 = escena(`<rect width="800" height="1066" fill="url(#n)"/>${cielo(70, 600)}<circle cx="600" cy="190" r="62" fill="#fff1bd"/><circle cx="600" cy="190" r="92" fill="#fff1bd" opacity=".15"/><path d="M-20 740Q320 650 820 730V1080H-20Z" fill="#33408f"/><path d="M-20 880Q320 810 820 870V1080H-20Z" fill="#2b3478"/>
${rastro(CREMA, [[120, 1000, 60], [230, 970, 70]], 1.1)}${sombra(400, 964, 190, .35)}${en(400, 960, 2.25, mono({ pose: 'duerme', boca: 'risa' }))}${banano(548, 636, 1.9, -62)}${en(400, 960, 2.25, '<circle cx="78" cy="-124" r="13" fill="#f6cfa8"/>')}
${[[150, 420, 30], [196, 360, 40], [256, 290, 52]].map(([x, y, r]) => `<path d="M${x} ${y}h${r}l${-r} ${r}h${r}" fill="none" stroke="#d3c6ff" stroke-width="${r * .24}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}`, degradado('n', '#120d33', '#2c2170', '#5a43b0'));
const grupo = (delante, atras = '') => campo(`${nube(160, 160, 1)}${nube(640, 180, 1.1)}${atras}${sombra(250, 702, 95, .2)}${en(250, 698, 1.25, d.leechuzaQuieta)}${sombra(550, 702, 95, .2)}${en(550, 698, 1.25, d.tucuento)}
${sombra(180, 932, 105, .22)}${en(180, 928, 1.2, d.topoemaCon({ boca: 'risa' }))}${sombra(622, 932, 105, .22)}${en(622, 928, 1.2, conGafas({ boca: 'risa' }))}${sombra(400, 982, 125, .25)}${en(395, 978, 1.5, mono({ boca: 'risa' }))}${delante}`);
const p9 = grupo(`<g fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"><path d="M110 330q-24 -8 -34 -30M136 296q-14 -14 -12 -36"/><path d="M690 330q24 -8 34 -30M664 296q14 -14 12 -36"/></g>${estrella(400, 330, 20)}${estrella(330, 290, 13, '#ff9fc0')}${estrella(470, 290, 13, '#fff')}`);
const p10 = grupo(`<ellipse cx="400" cy="1022" rx="180" ry="32" fill="#c98f5e"/><ellipse cx="400" cy="1014" rx="165" ry="25" fill="#e0b07a"/>${banano(320, 1000, 1.15, -8)}${banano(480, 1000, 1.15, 10)}${banano(400, 984, 1.25, 0)}${banano(110, 800, .8, -30)}${banano(695, 800, .8, 20)}`);

d.guardar('banano', '¿Quién se comió el banano?', portada, [
  { t: '¡El banano de Anteojo no está!', d: p1 },
  { t: 'Anónimono saca su lupa: ¡a investigar!', d: p2 },
  { t: 'Las huellas azules son de Tucuento, que come uvas.', d: p3 },
  { t: 'Las rosadas son de Topoema, que come zanahoria.', d: p4 },
  { t: 'Las naranjas son de Leechuza, que come galletas.', d: p5 },
  { t: 'Quedan otras huellas. ¿De quién serán?', d: p6 },
  { t: '¡Llegan hasta la hamaca de Anónimono!', d: p7 },
  { t: '¡Fue él! Se lo comió medio dormido.', d: p8 },
  { t: 'Todos se ríen, y Anónimono también.', d: p9 },
  { t: 'Y ahora comparten muchos bananos.', d: p10 }
]);
