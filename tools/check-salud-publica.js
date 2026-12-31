// Resolución 3280 y codificación Sivigila 2026. Uso: node tools/check-salud-publica.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spPlan, spResumen, spTexto, SP_CONSULTAS, SP_ATENCIONES, riasLifecycles, SP_MATERNA, SP_RESULTADOS } = require('../js/salud-publica.js');
const app = require('./app-datos');

// Consultas: sin huecos ni cruces, de 1 mes en adelante
SP_CONSULTAS.forEach((c, i) => i && assert.strictEqual(c[0], SP_CONSULTAS[i - 1][1], c[3]));
const quien = (m) => spPlan(m, 'F').consulta?.[2];
assert.strictEqual(quien(0), undefined);
[[1, /Medicina/], [2, /Enf/], [5, /Medicina/], [9, /Enf/], [12, /Medicina/], [18, /Enf/], [60, /Medicina/], [84, /Enf/], [96, /Medicina/], [156, /Enf/], [168, /Medicina/], [420, /Medicina/]].forEach(([m, r]) => assert.match(quien(m), r, String(m)));
assert.deepStrictEqual([71, 72, 143, 144, 215, 216, 347, 348, 719, 720].map((m) => spPlan(m, 'M').etapa),
  ['primera_infancia', 'infancia', 'infancia', 'adolescencia', 'adolescencia', 'juventud', 'juventud', 'adultez', 'adultez', 'vejez']);
[-1, NaN, 1452].forEach((m) => assert.strictEqual(spPlan(m, 'F'), null));

// Atenciones en los límites de edad (años)
const tiene = (anios, sexo, n) => spPlan(anios * 12, sexo).items.some((i) => i.n.startsWith(n));
[['Citología de cuello', 'F', 25, 29], ['ADN-VPH', 'F', 30, 65], ['Mamografía', 'F', 50, 69], ['Examen clínico de la mama', 'F', 40, 69], ['PSA', 'M', 50, 75], ['Sangre oculta', 'M', 50, 75], ['Sangre oculta', 'F', 50, 75]]
  .forEach(([n, s, a, b]) => assert.deepStrictEqual([a - 1, a, b, b + 1].map((e) => tiene(e, s, n)), [false, true, true, false], n));
assert(!tiene(55, 'M', 'Mamografía') && !tiene(55, 'F', 'PSA') && !tiene(40, 'M', 'ADN'));
assert(tiene(1, 'F', 'Albendazol 200') && tiene(2, 'F', 'Albendazol 400') && !tiene(5, 'F', 'Albendazol'));
assert(tiene(10, 'F', 'Hemoglobina') && !tiene(10, 'M', 'Hemoglobina') && !tiene(9, 'F', 'Hemoglobina'));
assert.strictEqual(spPlan(240, 'F').items.find((i) => i.n.startsWith('Riesgo cardiovascular')).k, 'riesgo');
assert.strictEqual(spPlan(360, 'F').items.find((i) => i.n.startsWith('Riesgo cardiovascular')).k, undefined);
assert.match(spResumen(360, 'F'), /29 a 34 años, medicina[\s\S]*ADN-VPH: De 30 a 65 años, esquema 1-5-5/);

// Enlaces: calculadoras y fichas que existen
const ids = new Set(app.calculadoras.map((c) => c.id));
SP_ATENCIONES.forEach((a) => { assert(a.d < a.h, a.n); if (a.c) assert(ids.has(a.c), a.c); if (a.r) assert(SP_RESULTADOS[a.r], a.r); });
for (const r of [...Object.values(riasLifecycles), ...Object.values(SP_MATERNA)]) { r.calculators.forEach((c) => assert(ids.has(c.id), c.id)); assert(spTexto(r).length > 100, r.title); }
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
for (const s of ['tamizaje', 'rias', 'materna', 'resultados', 'sivigila']) assert(html.includes(`id="sp-view-${s}"`) && html.includes(`id="btn-spsub-${s}"`), s);
assert(html.indexOf('js/salud-publica.js') < html.indexOf('js/app.js'));

// SIVIGILA: códigos únicos y periodicidad del Anexo 2 del INS
const ev = require('vm').runInNewContext(fs.readFileSync(path.join(__dirname, '../js/data.js'), 'utf8') + ';sivigilaDirectory');
assert.strictEqual(new Set(ev.map((e) => e.code)).size, ev.length);
ev.forEach((e) => assert(/^\d{3}$/.test(e.code) && e.name && e.desde && ['Inmediata', 'Semanal'].includes(e.urgency), e.name));
const inmediatos = '113 200 220 230 235 250 270 275 290 295 298 310 342 346 348 349 355 356 440 452 535 549 550 580 591 607 610 630 670 710 720 730 739 770 800 875 880 900 957'.split(' ');
assert.deepStrictEqual([...ev.filter((e) => e.urgency === 'Inmediata').map((e) => e.code)].sort(), inmediatos);
// Dengue: la carga inicial va antes del goteo de mantenimiento (OPS, CDC 2024 y MinSalud 2026)
const dengue = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8').split('id="dengue-view-dengue"')[1].split('id="dengue-view-zika"')[0];
[/10 mL\/kg en 1 h\. Si mejora, baja a 5-7/, /comorbilidad:<\/strong> 5 mL\/kg en 1 h/, /Choque:<\/strong> 20 mL\/kg en 15-30 min/, /restrictiva, 5-10 mL\/kg/].forEach((r) => assert.match(dengue, r));
console.log(`Salud pública: ${SP_CONSULTAS.length} consultas, ${SP_ATENCIONES.length} atenciones y ${ev.length} eventos, sin errores.`);
