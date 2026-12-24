import * as p from './piezas.mjs'; import * as q from './personajes.mjs';
await p.abrir();
const L = p.luz('L1', { de: [1, -1] });
const s = p.vineta(1180, `<rect width="800" height="1180" fill="#2a2160"/>${p.con('L1', q.en(200, 500, 1.1, q.draculaSentado()))}${q.lampara(370, 500, 1)}${p.con('L1', q.en(580, 500, .95, q.draculaDePie({ tapa: .15, boca: 'feliz', cejas: 6 })))}
${p.con('L1', q.en(130, 780, 1, q.borrador()))}${p.con('L1', q.en(400, 780, 1.15, q.borrador({ pagina: true, manos: [[-30, -40], [34, -36]] })))}${p.con('L1', q.en(660, 780, 1, q.borrador({ ojos: 'sorpresa', boca: 'grita', manos: [[-100, -150], [100, -150]] })))}
${p.con('L1', q.en(95, 960, .5, q.leechuza({ ojos: 'sorpresa', pico: 'abierto', alas: ['vuela', 'vuela'] })))}${p.con('L1', q.en(300, 960, .5, q.leechuza({ cejas: 'enojo', pico: 'abierto', alas: ['abajo', 'senala'] })))}${p.con('L1', q.en(450, 960, .5, q.tucuento({ pico: 'abierto', alas: ['frente', 'arriba'] })))}${p.con('L1', q.en(570, 960, .5, q.tucuento({ ojos: 'aburrido', mira: [-1, 0] })))}${p.con('L1', q.en(700, 960, .5, q.anonimono({ boca: 'serio', tapa: .35, mira: [-1, .5], manos: [[-20, -60, -80, -60], [20, -60, 80, -60]] })))}
${p.globo(230, 1080, ['Él tiene final.', '¿Por qué yo no?'], { cola: [330, 1000] })}${p.globo(600, 1080, ['¡Devuélvela!'], { cola: [560, 1000], tipo: 'grito', z: 50 })}`, { propias: L });
await p.pintar(s, '/tmp/h/prueba.png'); await p.cerrar();
