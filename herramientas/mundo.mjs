/* Arma data/mundo.json, el mapa del globo de «Tu cielo» (js/cielo.js), con los países de world-atlas (Natural Earth, dominio público).
   Uso, en una carpeta aparte: npm i world-atlas topojson-client topojson-simplify   y luego   node <repo>/herramientas/mundo.mjs <esa carpeta>
   Cada país: anillos de coordenadas en décimas de grado, guardadas como diferencias con el punto anterior.
   `lugares`: país como sale en el catálogo → [longitud, latitud del punto de luz, países del mapa que se iluminan]. */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire(process.argv[2] + '/x.js');
const { feature } = req('topojson-client'), { presimplify, simplify } = req('topojson-simplify');
const LUGARES = {
  'Argentina': [-64, -35, 'Argentina'], 'Bolivia': [-64.7, -16.5, 'Bolivia'], 'Brasil': [-52, -10, 'Brazil'], 'Chile': [-71, -33.5, 'Chile'], 'Colombia': [-74, 4.6, 'Colombia'],
  'Costa Rica': [-84, 9.9, 'Costa Rica'], 'Cuba': [-79.5, 22, 'Cuba'], 'Ecuador': [-78.5, -1.2, 'Ecuador'], 'El Salvador': [-88.9, 13.7, 'El Salvador'], 'Guatemala': [-90.4, 15.5, 'Guatemala'],
  'Honduras': [-86.8, 14.8, 'Honduras'], 'México': [-102, 23.5, 'Mexico'], 'Nicaragua': [-85, 12.8, 'Nicaragua'], 'Panamá': [-80.1, 8.5, 'Panama'], 'Paraguay': [-58.4, -23.4, 'Paraguay'],
  'Perú': [-75, -9.5, 'Peru'], 'Puerto Rico': [-66.4, 18.2, 'Puerto Rico'], 'República Dominicana': [-70.5, 18.9, 'Dominican Rep.'], 'Uruguay': [-56, -32.8, 'Uruguay'], 'Venezuela': [-66, 7.5, 'Venezuela'],
  'Estados Unidos': [-98, 39, 'United States of America'], 'Canadá': [-106, 56, 'Canada'],
  'España': [-3.7, 40.2, 'Spain'], 'Portugal': [-8.2, 39.6, 'Portugal'], 'Francia': [2.4, 46.7, 'France'], 'Italia': [12.6, 42.8, 'Italy'], 'Grecia': [22.3, 39.2, 'Greece'],
  'Reino Unido': [-1.6, 52.8, 'United Kingdom'], 'Irlanda': [-8, 53.2, 'Ireland'], 'Alemania': [10.4, 51.1, 'Germany'], 'Austria': [14.2, 47.6, 'Austria'], 'Bélgica': [4.6, 50.6, 'Belgium'], 'Países Bajos': [5.5, 52.2, 'Netherlands'], 'Suiza': [8.2, 46.8, 'Switzerland'],
  'Dinamarca': [9.3, 56, 'Denmark'], 'Noruega': [9, 61.5, 'Norway'], 'Suecia': [15.5, 61.5, 'Sweden'], 'Finlandia': [26, 63, 'Finland'], 'Polonia': [19.3, 52, 'Poland'], 'Rusia': [40, 56, 'Russia'],
  // Kafka era de Praga: se iluminan los países de hoy que quedaban dentro del imperio
  'Austria-Hungría': [14.4, 50, 'Austria', 'Hungary', 'Czechia', 'Slovakia', 'Slovenia', 'Croatia', 'Bosnia and Herz.'],
  'Japón': [138, 36.2, 'Japan'], 'China': [104, 35, 'China'], 'Corea del Sur': [127.8, 36.3, 'South Korea'], 'India': [79, 22, 'India'], 'Tailandia': [101, 15.5, 'Thailand'], 'Turquía': [35, 39, 'Turkey'], 'Irán': [54, 32.5, 'Iran'], 'Egipto': [30, 26.5, 'Egypt'],
  'Australia': [134, -25, 'Australia']
};
const topo = JSON.parse(readFileSync(process.argv[2] + '/node_modules/world-atlas/countries-50m.json'));
const s = simplify(presimplify(topo), 0.12), usados = new Set(Object.values(LUGARES).flatMap(l => l.slice(2)));
const area = r => Math.abs(r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const paises = {}; let n = 0;
for (const f of feature(s, s.objects.countries).features) {
  const polis = f.geometry?.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry?.coordinates || [];
  const rs = polis.map(p => p[0]).map(r => ({ r, a: area(r) })).sort((a, b) => b.a - a.a).filter(({ a }, i) => a > (usados.has(f.properties.name) ? (i ? .25 : 0) : .6));
  const anillos = rs.map(({ r }) => { let x = 0, y = 0; const o = []; for (const p of r) { const X = Math.round(p[0] * 10), Y = Math.round(p[1] * 10); if (o.length && X === x && Y === y) continue; o.push(X - x, Y - y); x = X; y = Y; } n += o.length / 2; return o; }).filter(o => o.length >= 6);
  if (anillos.length) paises[f.properties.name] = anillos;
}
for (const u of usados) if (!paises[u]) throw new Error('No está en el mapa: ' + u);
const out = JSON.stringify({ lugares: LUGARES, paises });
writeFileSync(new URL('../data/mundo.json', import.meta.url), out);
console.log(Object.keys(paises).length, 'países,', n, 'puntos,', Math.round(out.length / 1024), 'KB');
