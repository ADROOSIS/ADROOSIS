// Wells TEP, NEWS2 (RCP 2017) y rutas de rabia y ofidismo. Uso: node tools/check-escalas.js
const assert = require('assert');
const app = require('./app-datos');
const corre = (id, fijos) => app.ejecutar(app.calculadoras.find((c) => c.id === id), fijos).map((l) => l.join(' '));

const N = { 'news2-fr': ['0'], 'news2-sat': ['0'], 'news2-o2': ['0'], 'news2-t': ['0'], 'news2-pas': ['0'], 'news2-fc': ['0'], 'news2-avpu': ['0'] };
const news = (o) => corre('news2', { ...N, ...Object.fromEntries(Object.entries(o).map(([k, v]) => ['news2-' + k, [v]])) })[0];
assert.match(news({}), /: 0 pts — Riesgo BAJO —/);
assert.match(news({ o2: '2' }), /: 2 pts — Riesgo BAJO —/);
assert.match(news({ avpu: '3' }), /: 3 pts — Riesgo BAJO-MEDIO/);
assert.match(news({ o2: '2', fr: '2' }), /: 4 pts — Riesgo BAJO —/);
assert.match(news({ o2: '2', fr: '3' }), /: 5 pts — Riesgo MEDIO/);
assert.match(news({ o2: '2', fr: '3', sat: '2' }), /: 7 pts — Riesgo ALTO/);

const opciones = Object.fromEntries(app.calculadoras.find((c) => c.id === 'news2').body.split('<select id="news2-').slice(1)
  .map((s) => [s.slice(0, s.indexOf('"')), [...s.split('</select>')[0].matchAll(/value="(\d)">([^<]*)/g)].map((m) => { assert(m[2].endsWith(`(${m[1]})`), m[2]); return m[2]; })]));
assert.deepStrictEqual(opciones.fr, ['12-20 (0)', '9-11 (1)', '21-24 (2)', '≤ 8 o ≥ 25 (3)']);
assert.deepStrictEqual(opciones.t, ['36.1-38.0 (0)', '35.1-36.0 o 38.1-39.0 (1)', '≥ 39.1 (2)', '≤ 35.0 (3)']);
assert.deepStrictEqual(opciones.pas, ['111-219 (0)', '101-110 (1)', '91-100 (2)', '≤ 90 o ≥ 220 (3)']);
assert.deepStrictEqual(opciones.fc, ['51-90 (0)', '41-50 o 91-110 (1)', '111-130 (2)', '≤ 40 o ≥ 131 (3)']);
assert.strictEqual(opciones.sat.length, 8);

// PESI, sPESI y Ginebra revisado (AHA/ACC 2026)
const pesi = (o = {}) => corre('pesi', Object.fromEntries(Object.entries({ edad: 50, fc: 80, pas: 120, sat: 96, fr: 16, temp: 37, sexo: false, mental: false, can: false, ic: false, enf: false, ...o }).map(([k, v]) => ['pesi-' + k, [v]])))[0];
assert.match(pesi(), /PESI: 50 pts — Clase I, .*sPESI: 0 — riesgo bajo/);
assert.match(pesi({ sexo: true, fc: 110, fr: 30 }), /PESI: 100 pts — Clase III, .*sPESI: 1 /);
assert.match(pesi({ edad: 81, sexo: true, mental: true, can: true, ic: true, enf: true, fc: 120, pas: 90, sat: 85, fr: 32, temp: 35 }), /PESI: 311 pts — Clase V, .*sPESI: 6 /);
assert.match(pesi({ pas: '' }), /Completa/);
assert(corre('geneva', {}).some((t) => t.includes('Geneva: 22 pts')), 'Ginebra revisado: máximo 22');

for (const [id, p] of [['wells-tep', 'wtep'], ['wells-pe', 'wpe']]) {
  const todas = corre(id, {});
  assert.strictEqual(todas.length, 128);
  assert(todas.some((t) => t.includes(': 12.5 pts')), id + ': el máximo debe ser 12.5');
  const solo = (...si) => corre(id, Object.fromEntries(['tvp', 'alt', 'fc', 'inm', 'prev', 'hem', 'can'].map((k) => [`${p}-${k}`, [si.includes(k)]])))[0];
  assert.match(solo('prev'), /: 1.5 pts — TEP improbable/);
  assert.match(solo('alt', 'can'), /: 4 pts — TEP improbable/);
  assert.match(solo('alt', 'prev'), /: 4.5 pts — TEP probable/);
}
// Barthel: máximos por ítem y cortes de Shah; Zarit: cortes 46/47 y 55/56
const barthel = (v) => corre('barthel', Object.fromEntries(v.map((x, i) => ['barthel-' + (i + 1), [String(x)]])))[0];
const maximos = [...app.calculadoras.find((c) => c.id === 'barthel').body.matchAll(/<select[\s\S]*?<\/select>/g)].map((m) => [...m[0].matchAll(/value="(\d+)">(\d+) —/g)].map((o) => { assert.strictEqual(o[1], o[2]); return +o[1]; }));
assert.deepStrictEqual(maximos.map((o) => Math.max(...o)), [10, 5, 10, 5, 10, 10, 10, 15, 15, 10]);
[[[0, 0, 0, 0, 0, 0, 0, 0, 0, 0], /: 0\/100 — Dependencia total/], [[10, 0, 0, 0, 10, 0, 0, 0, 0, 0], /: 20\/100 — Dependencia total/], [[10, 5, 0, 0, 10, 0, 0, 0, 0, 0], /: 25\/100 — Dependencia severa/],
 [[10, 5, 10, 5, 10, 10, 10, 0, 0, 0], /: 60\/100 — Dependencia severa/], [[10, 5, 10, 5, 10, 10, 10, 5, 0, 0], /: 65\/100 — Dependencia moderada/], [[10, 5, 10, 5, 10, 10, 10, 15, 15, 0], /: 90\/100 — Dependencia moderada/],
 [[10, 5, 10, 5, 10, 10, 10, 15, 15, 5], /: 95\/100 — Dependencia escasa/], [[10, 5, 10, 5, 10, 10, 10, 15, 15, 10], /: 100\/100 — Independiente/], [['', 5, 10, 5, 10, 10, 10, 15, 15, 10], /Completa las diez/]]
  .forEach(([v, r]) => assert.match(barthel(v), r));
[[22, /Sin sobrecarga/], [46, /Sin sobrecarga/], [47, /ligera/], [55, /ligera/], [56, /intensa/], [110, /intensa/], [21, /entre 22 y 110/], [111, /entre 22 y 110/], ['', /entre 22 y 110/], [50.5, /entre 22 y 110/]]
  .forEach(([v, r]) => assert.match(corre('zarit', { 'zarit-total': [v] })[0], r, String(v)));
// Quemaduras: 4 mL (Parkland) o 2 mL por kg y por %
const quema = (f) => corre('parkland', { 'parkland-peso': [70], 'parkland-sctq': [30], 'parkland-factor': [f] })[0];
assert.match(quema('4'), /: 8400 mL.*4200 mL \(525 mL\/h\).*\(263 mL\/h\)/s);
assert.match(quema('2'), /: 4200 mL.*2100 mL \(263 mL\/h\)/s);
// Murciélago siempre con inmunoglobulina; laquésico nunca con las dosis del botrópico
const nodos = (id) => app.algoritmos.find((a) => a.id === id).nodos;
const destino = (n, texto) => n.opts.find((o) => o.t.toLowerCase().includes(texto)).to;
assert.strictEqual(destino(nodos('rabia_tetanos').animal2, 'murciélago'), 'v3');
assert.strictEqual(destino(nodos('rabia_tetanos').animal3, 'murciélago'), 'v3');
assert.strictEqual(destino(nodos('ofidismo').tipo, 'laquésico'), 'lachesis');
// Tabla 92 de la guía: frascos por tipo de accidente y laboratorio
const suero = (nodo) => nodos('ofidismo')[nodo].dosis.map((d) => d.n + ': ' + d.f()).join(' | ');
[['sb1', 2, 4], ['sb2', 4, 8], ['sb3', 6, 12]].forEach(([n, ins, otros]) => assert.match(suero(n), new RegExp(`INS\\): ${ins} frascos.*Probiol, Bioclon.*: ${otros} frascos`)));
assert.match(suero('repetir'), /INS\): 2 frascos.*Probiol.*: 2 a 4 frascos/);
assert.match(suero('lachesis'), /Probiol, Bioclon.*: 12 frascos.*INS.*: 6 a 12 frascos/);
assert.strictEqual(destino(nodos('ofidismo').tipo, 'crotálico'), 'crotalus');
assert.match(suero('sc1'), /INS: 12 frascos IV \(rango 10 a 15\).*Probiol.*: 12 frascos/);
assert.match(suero('sc2'), /INS.*: 20 frascos IV \(rango 20 a 30\).*Clodomiro Picado: 20 frascos/);
assert.match(suero('micrurus'), /anticoral del INS: 5 frascos.*10 si.*Probiol: 10 frascos/);
// Potasio alto: calcio solo con ECG alterado, dosis adulto y pediátrica con sus topes
const hk = nodos('hiperpotasemia');
const dosisHk = (nodo, i, kg, pob) => hk[nodo].dosis[i].f(kg, pob);
assert.strictEqual(destino(hk.inicio, 'con cambios'), 'calcio');
assert.strictEqual(destino(hk.nivel, 'grave'), 'bajar');
assert.match(dosisHk('calcio', 0, 70, 'adulto'), /^30 mL/);
assert.match(dosisHk('calcio', 0, 10, 'pediatrico'), /^5 mL/);
assert.match(dosisHk('calcio', 0, 60, 'pediatrico'), /^20 mL/);
assert.strictEqual(dosisHk('bajar', 0, 25, 'pediatrico'), '2.5 mg');
assert.strictEqual(dosisHk('bajar', 0, 26, 'pediatrico'), '5 mg');
assert.strictEqual(dosisHk('bajar', 1, 20, 'pediatrico'), '2 UI, con 100 mL de dextrosa al 10%');
assert.strictEqual(dosisHk('paro', 0, 60, 'pediatrico'), '10 mL');
console.log('OK: NEWS2, Wells para TEP, Barthel, Zarit, quemaduras, rabia, ofidismo y potasio alto');
