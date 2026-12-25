// Crecimiento OMS, ficha por edad y peso, escalas y enlaces de Pediatría. Uso: node tools/check-pediatria.js
const assert = require('assert');
const { OMS } = require('../js/oms-datos.js');
const { pedZ, pedCrecer, pedFicha, PED_ESCALAS, PED_GUIAS, PED_ACCESOS } = require('../js/pediatria.js');
const app = require('./app-datos');

// Tablas completas y valores impresos por la OMS (niñas y niños)
for (const [k, n] of Object.entries({ pe: 61, le: 25, te: 37, te5: 168, pl: 131, pt: 111, pc: 61, imc: 168 })) for (const s of ['m', 'f']) assert.strictEqual(OMS[k][s].length, n, k + s);
const cerca = (tabla, sexo, x, valor, z, tol = 0.06) => assert(Math.abs(pedZ(tabla, sexo, x, valor) - z) < tol, `${tabla} ${sexo} ${x}: ${pedZ(tabla, sexo, x, valor)}`);
cerca('pe', 'f', 9, 6.5, -2); cerca('pe', 'f', 9, 8.2, 0); cerca('pe', 'f', 12, 11.5, 2); cerca('pe', 'f', 24, 9.0, -2);
cerca('le', 'f', 0, 45.4, -2); cerca('te', 'f', 24, 79.3, -2); cerca('te', 'f', 60, 109.4, 0); cerca('pc', 'f', 0, 31.5, -2);
cerca('pl', 'f', 59.5, 7.7, 3); cerca('imc', 'f', 61, 12.7, -2); cerca('te5', 'm', 61, 110.3, 0);

const ind = (d, nombre) => pedCrecer(d).ind.find((i) => i.nombre.startsWith(nombre));
assert.strictEqual(ind({ sexo: 'f', meses: 9, peso: 6.7 }, 'Peso para la edad').txt, 'Riesgo de desnutrición global'); // antes salía «desnutrición moderada»
assert.strictEqual(ind({ sexo: 'm', meses: 120, peso: 32, talla: 138 }, 'IMC').txt, 'IMC adecuado para la edad'); // antes salía «obesidad»
assert.strictEqual(ind({ sexo: 'm', meses: 0, peso: 3.3, talla: 50 }, 'Peso para la edad').txt, 'Peso adecuado para la edad'); // antes rechazaba la edad 0
assert.strictEqual(ind({ sexo: 'f', meses: 18, peso: 6.5, talla: 75 }, 'Peso para la talla').txt, 'Desnutrición aguda severa');
assert.strictEqual(ind({ sexo: 'f', meses: 60.5, peso: 18, talla: 109 }, 'Talla').txt, 'Talla adecuada para la edad');
assert.match(pedCrecer({ sexo: 'f', meses: 12, mb: 11 }).avisos[0], /ruta de desnutrición/);
assert.match(pedCrecer({ sexo: 'f', meses: 6, eg: 32, peso: 6 }).avisos[0], /4,2 meses/);
assert(pedCrecer({ sexo: 'f', meses: 1, eg: 30, peso: 2 }).error && pedCrecer({ sexo: 'f', meses: 216, peso: 50 }).error);

// Ficha
const f = pedFicha(36, null), dato = (r, g, t) => r[g].find(([a]) => a.startsWith(t))[1];
assert(f.estimado && f.peso === 14);
assert.strictEqual(dato(f, 'signos', 'Hipotensión'), '< 76 mmHg');
assert.strictEqual(dato(f, 'liquidos', 'Mantenimiento'), '1200 mL/día (50 mL/h)');
assert.strictEqual(dato(f, 'paro', 'Adrenalina'), '0,14 mg = 1,4 mL de 0,1 mg/mL');
assert.strictEqual(dato(f, 'paro', 'Desfibrilación'), '28 J, luego 56 J');
assert.strictEqual(dato(pedFicha(200, 120), 'paro', 'Adrenalina'), '1 mg = 10 mL de 0,1 mg/mL');
assert.strictEqual(dato(pedFicha(168, 50), 'signos', 'Hipotensión'), '< 90 mmHg');
assert(pedFicha(5, null).error && pedFicha(156, null).error);

// Escalas: [resp, vasoactivos, lactato, edad, PAM, plaquetas, INR, dímero, fibrinógeno, neuro]
const e = (id, v) => PED_ESCALAS.find((x) => x.id === id).calc(v);
assert.strictEqual(e('phoenix', [0, 0, 0, 0, null, 0, 0, 0, 0, 0])[0], 0);
assert.match(e('phoenix', [1, 0, 0, 3, 60, 0, 0, 0, 0, 1])[1], /: sepsis/);
assert.match(e('phoenix', [1, 0, 0, 3, 44, 0, 0, 0, 0, 0])[1], /choque séptico/);
assert.deepStrictEqual([45, 44, 32, 31].map((p) => e('phoenix', [0, 0, 0, 3, p, 0, 0, 0, 0, 0])[0]), [0, 1, 1, 2]);
assert.strictEqual(e('phoenix', [3, 2, 2, 5, 37, 1, 1, 1, 1, 2])[0], 13);
assert.deepStrictEqual([[0, 1, 1, 0, 0], [1, 1, 1, 0, 0], [2, 2, 1, 0, 0], [2, 3, 2, 5, 0]].map((v) => e('westley', v).slice(0, 2)), [[2, 'Crup leve'], [3, 'Crup moderado'], [5, 'Suele necesitar observación u hospitalización'], [12, 'Falla respiratoria inminente']]);
const maximo = (id) => PED_ESCALAS.find((x) => x.id === id).campos.reduce((s, c) => s + (c.c || Math.max(...c.o.map((o) => o[0]))), 0);
assert.deepStrictEqual(['westley', 'glasgow-lactante', 'pews', 'pecarn-menor', 'pecarn-mayor'].map(maximo), [17, 15, 11, 6, 6]);
assert.match(e('pews', [0, 3, 0, 0])[1], /valóralo ya/);
assert.match(e('pecarn-menor', [0, 0, 0, 0, 0, 0])[1], /muy bajo/);
assert.strictEqual(e('schwartz', [110, 0.5])[0], 91);
assert.deepStrictEqual([[98, 97, 0], [95, 95, 1], [94, 96, 0], [94, 96, 1], [99, 95, 0], [89, 95, 0]].map((v) => e('tamizaje-cardiaco', v)[0]), ['Negativo', 'Negativo', 'Repetir', 'Positivo', 'Repetir', 'Positivo']);
for (const x of PED_ESCALAS) for (const c of x.campos) for (const [v, t] of c.o || []) if (/\(\d+\)$/.test(t)) assert(t.endsWith(`(${v})`), t);

// Enlaces, calculadoras retiradas y casos sin repetir
const calc = app.calculadoras.map((c) => c.id), alg = app.algoritmos.map((a) => a.id);
assert.strictEqual(new Set(calc).size, calc.length, 'calculadoras repetidas');
assert(!calc.includes('psofa') && !calc.includes('pim3'));
for (const [t, id] of [...PED_GUIAS.flatMap((g) => g.link || []), ...Object.values(PED_ACCESOS).flat()]) assert((t === 'c' ? calc : alg).includes(id), id);
const datos = require('fs').readFileSync(__dirname + '/../js/data.js', 'utf8');
for (const [, id] of datos.matchAll(/calcId: '([^']+)'/g)) assert(calc.includes(id), 'caso con calculadora inexistente: ' + id);
const casos = [...datos.matchAll(/\{ id: '(\w+)', title: '\d+\. /g)].map((m) => m[1]);
assert.strictEqual(new Set(casos).size, casos.length, 'casos repetidos');
const html = require('fs').readFileSync(__dirname + '/../index.html', 'utf8');
for (const g of ['urgencias', 'hospital', 'neonato', 'sano']) assert(html.includes(`id="ped-view-${g}"`) && html.includes(`id="ped-guias-${g}"`), g);
console.log(`OK: crecimiento OMS, ficha, ${PED_ESCALAS.length} escalas y ${PED_GUIAS.length} guías de Pediatría correctas`);
