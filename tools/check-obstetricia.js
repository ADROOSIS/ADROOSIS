// Calculadoras y fichas de obstetricia y ginecología. Uso: node tools/check-obstetricia.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { OBS_FICHAS, OBS_FUENTES, obsDia, obsEdad, obsTolera, obsChoque, obsSangre, obsGoteo, obsAltura } = require('../js/obstetricia.js');

// Edad gestacional: FPP = FUM + 280 días, sin corrimiento por zona horaria
const hoy = obsDia('2026-03-26');
const fecha = (d) => new Date(d * 864e5).toISOString().slice(0, 10);
let r = obsEdad({ fum: '2026-01-01', hoy });
assert.deepStrictEqual([r.dias, fecha(r.fpp), r.base], [84, '2026-10-08', 'FUM']);
// Límites de ACOG 700, en el último y el primer día de cada rango
assert.deepStrictEqual([62, 63, 111, 112, 153, 154, 195, 196].map(obsTolera), [5, 7, 7, 10, 10, 14, 14, 21]);
// 12+0 por FUM: 7 días de diferencia conserva la FUM; 8 días la cambia
r = obsEdad({ fum: '2026-01-01', eco: '2026-03-26', ecoSem: 11, ecoDias: 0, hoy });
assert.deepStrictEqual([r.base, r.dif, r.dias], ['FUM', 7, 84]);
r = obsEdad({ fum: '2026-01-01', eco: '2026-03-26', ecoSem: 10, ecoDias: 6, hoy });
assert.deepStrictEqual([r.base, r.dif, r.dias, fecha(r.fpp)], ['ecografía', 8, 76, '2026-10-16']);
r = obsEdad({ eco: '2026-03-12', ecoSem: 10, ecoDias: 0, hoy });
assert.deepStrictEqual([r.base, r.dias, r.tardia], ['ecografía', 84, false]);
[{}, { fum: '2026-03-27' }, { fum: '2025-01-01' }, { eco: '2026-03-12' }, { ecoSem: 10 }, { fum: '2026-01-01', eco: '2025-12-01', ecoSem: 8 }, { eco: '2026-03-12', ecoSem: 10, ecoDias: 7 }, { eco: '2026-03-12', ecoSem: 10.5 }]
  .forEach((x) => assert(obsEdad({ ...x, hoy }).error, JSON.stringify(x)));

assert.deepStrictEqual([[89, 100], [90, 100], [139, 100], [140, 100], [170, 100]].map(([f, p]) => obsChoque(f, p).n), ['ok', 'mal', 'mal', 'crit', 'crit']);
assert.strictEqual(obsChoque(100, 0), null);
assert.deepStrictEqual(obsSangre({ humedas: 650, secas: 200, medida: 100 }), { ml: 550, hpp: true });
assert.deepStrictEqual([[499, false], [500, false], [299, true], [300, true]].map(([medida, signos]) => obsSangre({ medida, signos }).hpp), [false, true, false, true]);
assert.strictEqual(obsSangre({ humedas: 100, secas: 200 }), null);
assert.strictEqual(obsGoteo(8, 540, 1), 67.5); // mezcla de la 3280: 67 mL/h = 1 g/h
assert.strictEqual(obsGoteo(0, 540, 1), null);
assert.deepStrictEqual([[30, 27], [30, 33], [30, 26], [30, 34], [23, 23], [39, 39]].map(([s, c]) => obsAltura(s, c).ok), [true, true, false, false, undefined, undefined]);

// Fichas: fuentes que existen, y botones que llevan a algo real
const app = require('./app-datos');
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const sp = require('../js/salud-publica.js');
const plantillas = fs.readFileSync(path.join(__dirname, '../js/plantillas-datos.js'), 'utf8');
const usadas = new Set();
let n = 0;
for (const [sub, fichas] of Object.entries(OBS_FICHAS)) {
  assert(html.includes(`id="obs-fichas-${sub}"`) && html.includes(`id="obs-view-${sub}"`), sub);
  for (const f of fichas) {
    n++;
    assert(f.l.length > 1, f.t);
    (f.s || []).forEach((k) => { assert(OBS_FUENTES[k], `${f.t}: ${k}`); usadas.add(k); });
    // Una dosis nunca va sin fuente
    if (/\d\s*(mg|mcg|UI)\b/.test(f.l.join(' '))) assert(f.s, `Dosis sin fuente: ${f.t}`);
    (f.b || []).forEach(([, a]) => {
      for (const [, t] of a.matchAll(/switchTab\('(\w+)'\)/g)) assert(html.includes(`id="tab-${t}"`), t);
      for (const [, id] of a.matchAll(/algOpen\('(\w+)'\)/g)) assert(app.algoritmos.some((x) => x.id === id), id);
      for (const [, v, id] of a.matchAll(/spAbrir\('(\w+)', '(\w+)'\)/g)) assert(JSON.stringify(v === 'materna' ? sp.SP_MATERNA : sp.SP_RESULTADOS).includes(`"${id}"`), id);
      for (const [, id] of a.matchAll(/pltAbrir\('(\w+)'\)/g)) assert(plantillas.includes(id), id);
    });
  }
}
Object.entries(OBS_FUENTES).forEach(([k, [, u]]) => { assert(usadas.has(k), `Fuente sin usar: ${k}`); assert(u.startsWith('https://'), k); });
console.log(`Obstetricia: ${n} fichas y calculadoras correctas.`);
