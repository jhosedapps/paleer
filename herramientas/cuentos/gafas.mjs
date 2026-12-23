// Cuento 1 de Peques: «¿Dónde están mis gafas?». Arma data/cuentos/gafas.json y la portada (gafas.svg).
// Regla del cuento: las gafas se ven SIEMPRE en la cabeza de Anteojo, desde la portada.
import * as d from './dibujos.mjs';
const { en, escena, anteojo, estrella, brillo, sombra, flor, nube, pasto, degradado, cielo } = d;

/* ---------- portada ---------- */
const portada = escena(`<rect width="800" height="1066" fill="url(#f0)"/>
${[[150, 250, 120], [690, 190, 90], [90, 640, 70], [720, 620, 120]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".13"/>`).join('')}
<path d="M-20 900Q400 780 820 900V1080H-20Z" fill="#5a3fd0"/><path d="M-20 960Q400 860 820 960V1080H-20Z" fill="#4a31b8"/>
${sombra(400, 950, 220, .35)}${en(400, 945, 2.55, anteojo({ mira: [1, .1], manos: [[-116, -60], [98, -196, 142, -120]] }))}
${brillo(608, 262, 34, '#fff6c9')}${brillo(660, 322, 18, '#fff6c9')}${brillo(196, 292, 22, '#fff6c9')}`, degradado('f0', '#b9a3ff', '#8f6dff'));

/* ---------- 1. la sala ---------- */
const sala = escena(`<rect width="800" height="1066" fill="#ffe9c9"/>${[60, 180, 300, 420, 540, 660, 780].map(x => `<rect x="${x - 22}" width="44" height="800" fill="#ffe0b3"/>`).join('')}
<rect y="800" width="800" height="270" fill="#c98f5e"/><path d="M0 862H800M0 940H800M0 1020H800" stroke="#b47c4d" stroke-width="5"/><rect y="786" width="800" height="20" fill="#fff6e6"/>
<g><rect x="112" y="150" width="250" height="270" rx="20" fill="#fff6e6"/><rect x="130" y="168" width="214" height="234" rx="10" fill="#9adcf5"/><clipPath id="v1"><rect x="130" y="168" width="214" height="234" rx="10"/></clipPath><g clip-path="url(#v1)"><circle cx="300" cy="215" r="30" fill="#ffd95e"/>${nube(210, 270, .8)}<path d="M120 370Q240 300 360 372V420H120Z" fill="#67c99a"/></g><path d="M237 168V402M130 285H344" stroke="#fff6e6" stroke-width="12"/><rect x="98" y="408" width="278" height="22" rx="10" fill="#f3d6a6"/></g>
<g><rect x="455" y="330" width="250" height="18" rx="8" fill="#a86d3f"/>${[[470, 82, '#7c5cff'], [500, 100, '#38bfa7'], [532, 74, '#ffb03b'], [562, 94, '#ff9fc0'], [594, 86, '#4a6bd6']].map(([x, h, c]) => `<rect x="${x}" y="${330 - h}" width="27" height="${h}" rx="5" fill="${c}"/><rect x="${x + 5}" y="${344 - h}" width="17" height="6" rx="3" fill="#fff" opacity=".7"/>`).join('')}<rect x="634" y="300" width="50" height="30" rx="6" fill="#e98f4f"/><path d="M659 300q-30 -30 -22 -54q22 14 22 44q2 -40 26 -54q6 34 -26 64Z" fill="#3fb487"/></g>
<g><path d="M118 560Q118 470 220 470H580Q682 470 682 560V860H118Z" fill="#38bfa7"/><path d="M160 600Q160 512 236 512H564Q640 512 640 600V780H160Z" fill="#5fd4be"/><rect x="80" y="630" width="104" height="260" rx="50" fill="#2da592"/><rect x="616" y="630" width="104" height="260" rx="50" fill="#2da592"/><rect x="150" y="780" width="500" height="106" rx="30" fill="#49cbb4"/></g>
<ellipse cx="400" cy="965" rx="370" ry="72" fill="#8f6dff"/><ellipse cx="400" cy="965" rx="315" ry="54" fill="none" stroke="#d9ceff" stroke-width="7" stroke-dasharray="20 16"/>
${sombra(400, 964, 180, .3)}${en(400, 960, 2.05, anteojo({ mira: [-.3, .4], boca: 'duda', manos: [[-122, -124, -112, -66], [122, -124, 112, -66]] }))}
<g transform="translate(618 985) rotate(8)"><path d="M0 14Q-40 -4 -84 8L-74 -34Q-36 -44 0 -26Q36 -44 74 -34L84 8Q40 -4 0 14Z" fill="#5a3fd0"/><path d="M0 4Q-38 -12 -76 0L-68 -36Q-34 -46 0 -30Z" fill="#fff6e6"/><path d="M0 4Q38 -12 76 0L68 -36Q34 -46 0 -30Z" fill="#f1e4cd"/><path d="M-60 -24L-16 -22M-62 -13L-14 -11M60 -24L16 -22M62 -13L14 -11" stroke="#b9a3c9" stroke-width="4" stroke-linecap="round"/></g>`);

/* ---------- 2. la cama ---------- */
const zapato = `<path d="M-62 -52Q-34 -40 -14 -52Q14 -26 52 -20Q76 -14 74 8H-64Q-74 -20 -62 -52Z" fill="#ffc04d"/><path d="M-68 4H76Q78 22 64 22H-56Q-70 22 -68 4Z" fill="#fff6e6"/><path d="M-4 -44L-18 -30M12 -34L-2 -20M28 -27L16 -13" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="-44" cy="-16" r="9" fill="#fff" opacity=".8"/>`;
const cuadros = ['#8f6dff', '#ffb8d2', '#5fd4be', '#ffd166'];
const cama = escena(`<rect width="800" height="1066" fill="#cfe3ff"/>${[[90, 150], [250, 230], [420, 140], [330, 340], [90, 370], [560, 300], [640, 130], [730, 260]].map(([x, y]) => estrella(x, y, 15, '#fff', .8)).join('')}
<rect y="800" width="800" height="270" fill="#d9a877"/><path d="M0 880H800M0 970H800" stroke="#c49060" stroke-width="5"/><rect y="786" width="800" height="18" fill="#fff"/>
<g><rect x="610" y="330" width="210" height="560" rx="40" fill="#a86d3f"/><rect x="250" y="620" width="600" height="110" fill="#fff6e6"/><rect x="248" y="720" width="600" height="46" rx="12" fill="#a86d3f"/><rect x="258" y="740" width="34" height="190" rx="12" fill="#8f5a32"/>
<rect x="292" y="766" width="520" height="150" fill="#3a2a5e"/><path d="M292 916H812V880H292Z" fill="#54407c"/>
<path d="M520 560Q528 510 600 506H790V640H520Z" fill="#fff"/><path d="M548 566Q560 536 604 534" fill="none" stroke="#d5dcf2" stroke-width="7" stroke-linecap="round"/>
<clipPath id="cb"><path d="M238 640Q250 584 330 588H640V770Q615 796 590 770Q565 796 540 770Q515 796 490 770Q465 796 440 770Q415 790 392 752Q330 690 238 700Z"/></clipPath><g clip-path="url(#cb)">${Array.from({ length: 30 }, (_, i) => `<rect x="${230 + i % 6 * 72}" y="${580 + (i / 6 | 0) * 54}" width="72" height="54" fill="${cuadros[(i % 6 + (i / 6 | 0) * 3) % 4]}"/><circle cx="${266 + i % 6 * 72}" cy="${607 + (i / 6 | 0) * 54}" r="8" fill="#fff" opacity=".6"/>`).join('')}</g></g>
${en(560, 888, 1.25, zapato)}
<path d="M430 850q-10 -16 0 -32M682 850q10 -16 0 -32" stroke="#b9a3ff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".7"/>
${sombra(235, 1000, 170, .28)}${en(225, 995, 1.95, anteojo({ mira: [1, .9], boca: 'oh', manos: [[-92, -52], [96, -126, 108, -92]] }), 7)}`);

/* ---------- 3. la olla ---------- */
const cocina = escena(`<rect width="800" height="1066" fill="#c8f2e6"/>${Array.from({ length: 48 }, (_, i) => `<rect x="${i % 6 * 136 - 4}" y="${(i / 6 | 0) * 106 - 6}" width="128" height="98" rx="12" fill="#daf8ef"/>`).join('')}
<rect x="80" y="236" width="640" height="20" rx="9" fill="#a86d3f"/>${[[130, '#ff9fc0'], [560, '#ffc04d'], [640, '#8f6dff']].map(([x, c]) => `<path d="M${x} 178h54v40q0 18 -18 18h-18q-18 0 -18 -18Z" fill="${c}"/><path d="M${x + 54} 190q22 0 18 18q-4 12 -20 12" fill="none" stroke="${c}" stroke-width="8"/>`).join('')}
${en(400, 900, 2.15, anteojo({ mira: [0, 1], boca: 'oh', manos: [[-104, -92], [122, -168, 128, -104]] }))}
<g transform="translate(668 520) rotate(24)"><path d="M-92 10Q-86 -46 0 -46Q86 -46 92 10Z" fill="#8f6dff"/><rect x="-100" y="4" width="200" height="18" rx="9" fill="#6a4ee0"/><circle cx="0" cy="-54" r="15" fill="#ffc04d"/><path d="M-62 -6Q-52 -28 -22 -32" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".6"/></g>
<rect y="880" width="800" height="190" fill="#ffb87a"/><rect y="866" width="800" height="26" rx="10" fill="#fff1dc"/>${[110, 400, 690].map(x => `<rect x="${x - 125}" y="920" width="250" height="170" rx="18" fill="#ffa861"/><circle cx="${x}" cy="968" r="11" fill="#fff1dc"/>`).join('')}
<g><rect x="150" y="712" width="66" height="34" rx="17" fill="#5a3fd0"/><rect x="584" y="712" width="66" height="34" rx="17" fill="#5a3fd0"/><path d="M196 684H604V800Q604 872 530 872H270Q196 872 196 800Z" fill="#8f6dff"/><path d="M232 730V796Q234 832 262 840" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity=".5"/>
<ellipse cx="400" cy="686" rx="212" ry="46" fill="#6a4ee0"/><ellipse cx="400" cy="690" rx="190" ry="35" fill="#ffb03b"/><ellipse cx="400" cy="696" rx="166" ry="26" fill="#ffc55e"/>
<circle cx="310" cy="694" r="15" fill="#ff8f3f"/><circle cx="310" cy="694" r="6" fill="#ffb46e"/><circle cx="478" cy="704" r="15" fill="#ff8f3f"/><circle cx="478" cy="704" r="6" fill="#ffb46e"/><circle cx="430" cy="686" r="8" fill="#5cc47e"/><circle cx="366" cy="708" r="8" fill="#5cc47e"/><circle cx="530" cy="690" r="7" fill="#5cc47e"/>${estrella(398, 700, 13, '#fff6e6')}${estrella(270, 690, 10, '#fff6e6')}</g>
<g fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round" opacity=".85"><path d="M150 640q-28 -34 0 -68t0 -68"/><path d="M212 616q-20 -26 0 -52"/><path d="M596 640q-16 -20 0 -40"/></g>`);

/* ---------- 4. las flores ---------- */
const mariposa = `<g><path d="M0 0C-14 -48 -66 -56 -62 -16C-60 8 -30 12 0 4C-22 14 -44 26 -34 42C-22 54 -4 28 0 8Z" fill="#ff9fc0"/><path d="M0 0C14 -48 66 -56 62 -16C60 8 30 12 0 4C22 14 44 26 34 42C22 54 4 28 0 8Z" fill="#ff9fc0"/><circle cx="-40" cy="-20" r="9" fill="#fff1a8"/><circle cx="40" cy="-20" r="9" fill="#fff1a8"/><circle cx="-24" cy="30" r="6" fill="#fff1a8"/><circle cx="24" cy="30" r="6" fill="#fff1a8"/><rect x="-5" y="-22" width="10" height="54" rx="5" fill="#4a31b8"/><path d="M-2 -20Q-8 -42 -20 -44M2 -20Q8 -42 20 -44" fill="none" stroke="#4a31b8" stroke-width="4" stroke-linecap="round"/></g>`;
const jardin = escena(`<rect width="800" height="1066" fill="url(#c4)"/><circle cx="640" cy="230" r="74" fill="#ffe27a"/><circle cx="640" cy="230" r="108" fill="#ffe27a" opacity=".3"/>${nube(210, 220, 1.3)}${nube(480, 330, .8)}
<path d="M-20 620Q200 460 440 600T820 560V1080H-20Z" fill="#8fdca8"/><path d="M-20 720Q260 600 820 720V1080H-20Z" fill="#6bcb93"/>
<g><rect x="96" y="470" width="36" height="150" fill="#a86d3f"/><circle cx="112" cy="440" r="88" fill="#4db884"/><circle cx="64" cy="480" r="56" fill="#4db884"/><circle cx="160" cy="480" r="56" fill="#43aa79"/></g>
${en(400, 985, 2.1, anteojo({ mira: [0, -1], boca: 'sonrisa', manos: [[-118, -112, -112, -70], [118, -112, 112, -70]] }))}
${en(440, 418, 1.05, mariposa, 12)}
<g fill="#3fae7c">${[40, 170, 300, 430, 560, 690, 800].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 905 : 880}" r="98"/>`).join('')}<rect y="900" width="800" height="180"/></g>
${flor(128, 742, 44, '#8f6dff', 150)}${flor(236, 826, 36, '#ffb03b', 130, '#fff')}${flor(344, 868, 42, '#fff', 120)}${flor(462, 838, 36, '#ff9fc0', 130)}${flor(566, 872, 44, '#8f6dff', 120)}${flor(668, 760, 44, '#fff', 160)}${flor(60, 900, 38, '#ff9fc0', 110)}${flor(752, 890, 38, '#ffb03b', 110, '#fff')}
${[180, 290, 408, 520, 620].map(x => pasto(x, 1066, 1.8, '#2f9a6b')).join('')}`, degradado('c4', '#8fdcff', '#dff6ff'));

/* ---------- 5. el túnel de Topoema ---------- */
const tunel = escena(`<rect width="800" height="1066" fill="#bfeaff"/>${nube(600, 190, 1.1)}${nube(170, 150, .8)}<path d="M-20 560Q300 430 820 540V700H-20Z" fill="#8fdca8"/>
<path d="M0 640H800V1066H0Z" fill="#a8714a"/>
<path d="M452 640H668Q676 760 610 800Q640 800 660 850Q690 1000 500 1010H250Q110 1010 112 900Q116 790 250 792H400Q456 780 452 640Z" fill="#5b3a2a"/><path d="M476 640H646Q654 750 590 796Q574 818 606 826Q640 836 640 870Q650 986 500 988H250Q136 988 136 900Q136 814 250 814H410Q480 806 476 640Z" fill="#4a2e22"/>
${[[60, 720, 16], [330, 720, 11], [740, 760, 18], [740, 960, 12], [50, 1010, 13], [200, 730, 8]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r * 1.4}" ry="${r}" fill="#c08a60"/>`).join('')}
<path d="M0 612Q90 590 180 612T380 612Q420 604 450 640V668Q300 652 150 666T0 662ZM670 640Q700 604 740 614T800 610V664Q730 654 670 668Z" fill="#4fbb84"/>
<clipPath id="ht"><path d="M380 100H760V660H662Q560 706 458 660H380Z"/></clipPath><g clip-path="url(#ht)">${en(560, 770, 1.55, d.topoema)}</g>
<path d="M444 646Q486 610 530 654Q560 676 596 654Q640 612 678 646Q690 690 640 690Q560 712 480 690Q434 690 444 646Z" fill="#8f5c3a"/>
${[478, 642].map(x => `<ellipse cx="${x}" cy="650" rx="27" ry="21" fill="#f7a3bf"/><path d="M${x - 14} 636v-14M${x} 632v-16M${x + 14} 636v-14" stroke="#fbd0de" stroke-width="9" stroke-linecap="round"/>`).join('')}
${sombra(235, 634, 130, .22)}${en(235, 634, 1.55, anteojo({ mira: [.5, 1], boca: 'oh', manos: [[-94, -52], [114, -66]] }))}
<g><rect x="196" y="944" width="120" height="14" rx="6" fill="#c98f5e"/><rect x="212" y="956" width="12" height="28" fill="#a86d3f"/><rect x="288" y="956" width="12" height="28" fill="#a86d3f"/><rect x="214" y="928" width="60" height="15" rx="4" fill="#38bfa7"/><rect x="222" y="914" width="54" height="14" rx="4" fill="#ffb03b"/><circle cx="246" cy="858" r="46" fill="#ffe08a" opacity=".22"/><path d="M246 816V838" stroke="#c98f5e" stroke-width="5"/><path d="M226 866L236 838H256L266 866Z" fill="#ffd166"/></g>
<g fill="none" stroke-linecap="round"><path d="M560 968Q500 984 470 950T400 950Q384 966 384 900" stroke="#d9779b" stroke-width="42"/><path d="M560 966Q500 982 470 948T400 948Q384 964 384 900" stroke="#ffa9c4" stroke-width="34"/><path d="M536 956l4 22M500 956l-6 20M464 930l-14 14M424 930l2 24" stroke="#e88fae" stroke-width="5"/></g>
<circle cx="384" cy="886" r="34" fill="#ffa9c4"/><circle cx="372" cy="880" r="8" fill="#17112b"/><circle cx="397" cy="880" r="8" fill="#17112b"/><circle cx="370" cy="877" r="3" fill="#fff"/><circle cx="395" cy="877" r="3" fill="#fff"/><path d="M376 896q9 9 18 0" fill="none" stroke="#7d2f50" stroke-width="4" stroke-linecap="round"/>
<path d="M358 912Q384 930 412 912L414 926Q384 944 356 926Z" fill="#8f6dff"/><path d="M396 922l16 34l-18 4l-10 -32Z" fill="#7c5cff"/>`);

/* ---------- 6. la mochila de Tucuento ---------- */
const letra = (t, x, y, z, g, c) => `<text transform="translate(${x} ${y}) rotate(${g})" font-family="Outfit,system-ui,sans-serif" font-size="${z}" font-weight="800" fill="${c}" stroke="#fff" stroke-width="${z * .16}" paint-order="stroke" stroke-linejoin="round" text-anchor="middle">${t}</text>`;
const mochila = escena(`<rect width="800" height="1066" fill="url(#c6)"/>${nube(130, 330, .9)}${nube(660, 190, 1.1)}
<path d="M-20 700Q220 560 460 680T820 640V1080H-20Z" fill="#7fd3a0"/><path d="M-20 800Q300 700 820 790V1080H-20Z" fill="#5cc48b"/>${pasto(90, 850, 1.5, '#43aa79')}${pasto(700, 1030, 1.7, '#43aa79')}${pasto(110, 1040, 1.6, '#43aa79')}
${sombra(222, 922, 150, .22)}${en(222, 918, 1.62, anteojo({ mira: [.7, -.9], boca: 'oh', manos: [[-104, -62], [98, -112, 108, -74]] }))}
${sombra(580, 922, 150, .22)}${en(580, 918, 1.62, d.tucuento.replace('<path d="M-88 -146C-110 -104 -100 -52 -68 -34C-54 -64 -60 -112 -88 -146Z"', '<path d="M-86 -140C-122 -120 -140 -80 -132 -44C-98 -54 -72 -84 -66 -118Z"'))}
<g transform="translate(400 850) scale(2.5)">${d.mochila.replace(/<g><rect x="-25".*?<\/g>/s, '<ellipse cx="0" cy="-7" rx="37" ry="9" fill="#33208a"/>')}</g>
<g fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".75"><path d="M388 846Q380 760 330 700"/><path d="M412 846Q424 740 414 620"/><path d="M430 850Q452 800 486 772"/></g>
${letra('A', 410, 540, 120, -8, '#7c5cff')}${letra('m', 300, 420, 104, -16, '#ff8fb3')}${letra('o', 486, 420, 104, 12, '#ff9f2e')}${letra('e', 398, 296, 104, -6, '#1fa893')}${letra('ñ', 560, 288, 96, 14, '#7c5cff')}${letra('L', 236, 262, 96, -14, '#3f7be0')}
${estrella(330, 640, 13, '#fff1a8')}${estrella(486, 512, 13, '#fff1a8')}${estrella(478, 220, 14, '#fff1a8')}${estrella(312, 190, 11, '#fff1a8')}`, degradado('c6', '#ffd9a8', '#fff1d6'));

/* ---------- 7. la lupa de Anónimono ---------- */
const lupa = escena(`<rect width="800" height="1066" fill="url(#c7)"/><circle cx="150" cy="560" r="86" fill="#ffd95e"/><circle cx="150" cy="560" r="130" fill="#ffd95e" opacity=".3"/>${nube(600, 200, 1.1, '#fff', .7)}
<path d="M-20 700Q200 590 430 690T820 650V1080H-20Z" fill="#7a9fe0"/><path d="M-20 810Q340 720 820 800V1080H-20Z" fill="#4f9f93"/>${pasto(70, 880, 1.5, '#3c867c')}${pasto(390, 1040, 1.6, '#3c867c')}${pasto(740, 1030, 1.6, '#3c867c')}
${sombra(236, 962, 155, .25)}${en(236, 958, 1.75, anteojo({ mira: [1, .1], boca: 'duda', manos: [[-104, -60], [112, -122, 112, -70]] }))}
${sombra(572, 962, 155, .25)}${en(572, 958, 1.75, d.anonimonoLupa)}
${brillo(322, 470, 26, '#fff6c9')}${brillo(120, 440, 20, '#fff6c9')}`, degradado('c7', '#b99cff', '#ffc7a6', '#ffe3b8'));

/* ---------- 8. la rama de Leechuza ---------- */
const hoja = (x, y, r, g, c) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .5}" transform="rotate(${g} ${x} ${y})" fill="${c}"/>`;
const rama = escena(`<rect width="800" height="1066" fill="url(#c8)"/>${cielo(34, 420)}
<path d="M-20 820Q220 700 500 810T820 780V1080H-20Z" fill="#4a56b0"/><path d="M-20 920Q340 830 820 910V1080H-20Z" fill="#38439a"/>
<path d="M690 1080Q730 760 690 500Q670 300 720 -10H820V1080Z" fill="#5f4590"/><g transform="translate(0 -100)"><path d="M720 640Q560 600 330 636Q320 660 340 662Q560 650 722 704Z" fill="#5f4590"/>
${[[700, 90, 90], [600, 60, 70], [780, 200, 80], [520, 20, 60]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#3f8f8a"/>`).join('')}</g>${hoja(650, 510, 28, -34, '#4aa39a')}
${en(510, 540, 1.5, d.leechuza)}
${sombra(252, 1016, 150, .35)}${en(252, 1012, 1.75, anteojo({ mira: [.8, -1], boca: 'oh', manos: [[-106, -60], [104, -84]] }))}`, degradado('c8', '#33307f', '#7a56c4', '#f0a5c0'));

/* ---------- 9. las estrellas (dibujan unas gafas) ---------- */
const aro = (x, y, r, a0) => Array.from({ length: 8 }, (_, i) => { const a = a0 + i * Math.PI / 4; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
const A1 = aro(252, 360, 100, 0), A2 = aro(548, 360, 100, 0), traz = p => p.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(0) + ' ' + q[1].toFixed(0)).join('');
const noche = escena(`<rect width="800" height="1066" fill="url(#c9)"/>${cielo(120, 760)}
<g fill="none" stroke="#cbbcff" stroke-width="5" stroke-linejoin="round" opacity=".75"><path d="${traz(A1)}Z"/><path d="${traz(A2)}Z"/><path d="M352 360L400 330L448 360"/></g>
${[...A1, ...A2].map((p, i) => estrella(p[0], p[1], i % 3 ? 15 : 20)).join('')}${estrella(400, 330, 15)}
<path d="M-20 880Q180 780 420 850T820 830V1080H-20Z" fill="#2b2a78"/><path d="M-20 960Q400 850 820 960V1080H-20Z" fill="#3b3a96"/>${pasto(120, 950, 1.4, '#4f4db0')}${pasto(670, 946, 1.5, '#4f4db0')}
${sombra(400, 994, 150, .4)}${en(400, 990, 1.72, anteojo({ mira: [0, -1.1], boca: 'oh', manos: [[-112, -84], [112, -84]] }))}`, degradado('c9', '#120d33', '#2c2170', '#5a43b0'));

/* ---------- 10. ¡en la cabeza! ---------- */
const rayos = Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, b = a + Math.PI / 16; const p = t => `${(400 + 1100 * Math.cos(t)).toFixed(0)} ${(420 + 1100 * Math.sin(t)).toFixed(0)}`; return `<path d="M400 420L${p(a)}L${p(b)}Z" fill="#ffe9a3"/>`; }).join('');
const cabeza = escena(`<rect width="800" height="1066" fill="#ffcf5c"/>${rayos}<circle cx="400" cy="420" r="300" fill="#fff6d6" opacity=".7"/>
${en(400, 1085, 2.7, anteojo({ ojos: d.ojosEstrella, boca: 'risa', manos: [[-88, -254, -168, -150], [88, -254, 168, -150]] }))}
${brillo(400, 238, 46, '#fff')}${brillo(252, 268, 28, '#fff')}${brillo(556, 262, 30, '#fff')}${estrella(130, 330, 24, '#8f6dff')}${estrella(672, 340, 24, '#38bfa7')}${estrella(170, 190, 17, '#ff8fb3')}${estrella(622, 180, 18, '#8f6dff')}`);

/* ---------- 11. todos a leer ---------- */
const farol = (x, y, c) => `<circle cx="${x}" cy="${y + 26}" r="52" fill="${c}" opacity=".25"/><path d="M${x - 9} ${y}h18v7h-18Z" fill="#fff1dc"/><circle cx="${x}" cy="${y + 27}" r="22" fill="${c}"/>`;
const juntos = escena(`<rect width="800" height="1066" fill="url(#c9)"/>${cielo(80, 560)}
<path d="M-20 660Q200 560 430 640T820 600V1080H-20Z" fill="#2f6f86"/><path d="M-20 760Q400 680 820 760V1080H-20Z" fill="#2a8a7c"/>
<path d="M-20 150Q180 300 400 240T820 170" fill="none" stroke="#e8dcff" stroke-width="5"/>${farol(120, 222, '#ffd166')}${farol(262, 260, '#ff9fc0')}${farol(404, 240, '#7fe0cb')}${farol(548, 204, '#ffd166')}${farol(690, 184, '#b9a3ff')}
<ellipse cx="400" cy="940" rx="400" ry="110" fill="#ffb87a"/><ellipse cx="400" cy="940" rx="345" ry="86" fill="none" stroke="#fff1dc" stroke-width="8" stroke-dasharray="26 18"/>
${sombra(244, 690, 100, .3)}${en(244, 686, 1.25, d.leechuza)}${sombra(552, 690, 100, .3)}${en(552, 686, 1.25, d.tucuentoMochila)}
${sombra(182, 944, 105, .3)}${en(182, 940, 1.18, d.topoema)}${sombra(622, 944, 105, .3)}${en(622, 940, 1.18, d.anonimono)}
${sombra(400, 984, 125, .3)}${en(400, 980, 1.38, d.anteojoLee)}`, degradado('c9', '#120d33', '#2c2170', '#5a43b0'));

d.guardar('gafas', '¿Dónde están mis gafas?', portada, [
  { t: 'Anteojo quiere leer, pero no encuentra sus gafas.', d: sala },
  { t: 'Debajo de la cama solo hay un zapato.', d: cama },
  { t: 'En la olla solo hay sopa.', d: cocina },
  { t: 'Entre las flores solo hay una mariposa.', d: jardin },
  { t: 'En el túnel de Topoema solo hay una lombriz.', d: tunel },
  { t: 'En la mochila de Tucuento solo hay letras.', d: mochila },
  { t: 'Anónimono mira con su lupa y se ríe.', d: lupa },
  { t: 'Leechuza dice: «¡Mira hacia arriba!».', d: rama },
  { t: 'Anteojo mira hacia arriba y solo ve estrellas.', d: noche },
  { t: '¡Las gafas estaban en su cabeza!', d: cabeza },
  { t: 'Ahora sí, ¡a leer todos juntos!', d: juntos }
]);
