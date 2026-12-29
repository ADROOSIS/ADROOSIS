// Dosis pediátricas de paro, asma y cetoacidosis. Uso: node tools/check-algoritmos-ped.js
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');

const lee = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8').replace(/\r\n/g, '\n');
const src = lee('app.js');
const ini = src.indexOf('const algPick'), fin = src.indexOf('\n];\n', src.indexOf('const ALG_DATA = ['));
const ALG_DATA = vm.runInNewContext(lee('data.js') + '\n' + src.slice(ini, fin) + '\n]; ALG_DATA;');

const dosis = (alg, nodo, nombre, kg, pob = 'pediatrico') =>
    ALG_DATA.find(a => a.id === alg).nodos[nodo].dosis.find(d => d.n.startsWith(nombre)).f(kg, pob);
const empieza = (texto, esperado) => assert.ok(texto.startsWith(esperado), `"${texto}" no empieza por "${esperado}"`);

// Trauma (ATLS 11, guía europea 2023)
assert.strictEqual(dosis('atls', 'choque', 'Ácido tranexámico', 20), '300 mg IV en 10 min');
empieza(dosis('atls', 'choque', 'Ácido tranexámico', 90), '1000 mg IV');
empieza(dosis('atls', 'choque', 'Ácido tranexámico', NaN), 'Ingresa el peso');
assert.strictEqual(dosis('atls', 'choque', 'Ácido tranexámico', NaN, 'adulto'), '1 g IV en 10 min');
assert.ok(dosis('atls', 'choque', 'Cristaloide', 20).includes('400 mL'));
for (const a of ALG_DATA.filter(a => a.id === 'atls'))
    for (const [id, n] of Object.entries(a.nodos)) assert.ok(!(n.opts || []).some(o => o.to === id), id + ': vuelve a sí mismo');

// Embolia pulmonar (AHA/ACC 2026)
assert.strictEqual(dosis('tep', 'trombolisis', 'Alteplasa', 50, 'adulto'), '100 mg IV en 2 horas');
assert.strictEqual(dosis('tep', 'hosp', 'Enoxaparina', 70, 'adulto'), '70 mg SC c/12h');
assert.strictEqual(dosis('tep', 'hosp', 'Heparina', 70, 'adulto'), 'Bolo 5600 UI IV; luego 1260 UI/h');
assert.ok(!ALG_DATA.find(a => a.id === 'tep').nodos.hosp.opts.some(o => o.to === 'trombolisis'), 'categoría C no va directo a trombólisis');

// Arritmias (AHA 2025)
assert.strictEqual(dosis('arritmias', 'fa', 'Diltiazem', 70, 'adulto'), '17.5 mg IV');
assert.ok(dosis('arritmias', 'tv', 'Procainamida', 70, 'adulto').includes('máx 1190 mg'));
assert.strictEqual(dosis('arritmias', 'cardioversion', 'Fibrilación', NaN, 'adulto'), '200 J');
const preexc = ALG_DATA.find(a => a.id === 'arritmias').nodos.preexc.dosis.map(d => d.n).join();
assert.strictEqual(preexc, 'Procainamida', 'preexcitación: nada que frene el nodo AV');

// EPOC (GOLD 2027): sin dosis altas de salbutamol
for (const nodo of ['leve', 'moderada', 'grave', 'vital'])
    empieza(dosis('epoc', nodo, 'Salbutamol', NaN, 'adulto'), '1-2 inhalaciones de 100 mcg');
empieza(dosis('epoc', 'grave', 'Corticoide', NaN, 'adulto'), 'Prednisona o prednisolona 40 mg');

for (const nodo of ['desfib', 'asistolia', 'aesps']) {
    empieza(dosis('paro', nodo, 'Adrenalina', 3), '0.03 mg = 0.3 mL');
    empieza(dosis('paro', nodo, 'Adrenalina', 10), '0.1 mg = 1 mL');
    empieza(dosis('paro', nodo, 'Adrenalina', 120), '1 mg = 10 mL');
    empieza(dosis('paro', nodo, 'Adrenalina', NaN), 'Ingresa el peso');
    assert.strictEqual(dosis('paro', nodo, 'Adrenalina', 70, 'adulto'), '1 mg IV/IO');
}
empieza(dosis('paro', 'desfib', 'Amiodarona', 10), '50 mg');
empieza(dosis('paro', 'desfib', 'Amiodarona', 80), '300 mg');
assert.ok(dosis('paro', 'desfib', 'Amiodarona', 40).includes('las siguientes, 150 mg'));
assert.strictEqual(dosis('paro', 'desfib', 'Amiodarona', 70, 'adulto'), '300 mg IV/IO después del 3.er choque; 150 mg después del 5.º');
empieza(dosis('paro', 'desfib', 'Desfibrilación', 10), '1.er choque 20 J (2 J/kg) · 2.º choque 40 J');

empieza(dosis('asma', 'grave', 'Sulfato de magnesio', 10), '500 mg');
empieza(dosis('asma', 'grave', 'Sulfato de magnesio', 60), '2000 mg');
// GINA 2026: el salbutamol va por edad y gravedad, igual con peso o sin él
for (const [nodo, chico, grande] of [['leve', '4 inhalaciones', '4 inhalaciones'], ['moderada', '4-6 inhalaciones, o 2.5 mg', '4-6 inhalaciones, o 2.5 mg'], ['grave', '4-6 inhalaciones, o 2.5 mg', '6-10 inhalaciones, o 5 mg'], ['vital', '2.5 mg', '5 mg']]) {
    const ped = dosis('asma', nodo, 'Salbutamol', NaN);
    empieza(ped, `5 años o menos: ${chico}`);
    assert.ok(ped.includes(`desde 6 años: ${grande}`), ped);
    empieza(dosis('asma', nodo, 'Salbutamol', 70, 'adulto'), grande);
}
// GINA 2026: tope de prednisolona 40 mg/día en niños
empieza(dosis('asma', 'grave', 'Corticoide', 20), 'Prednisolona o prednisona 20 mg');
empieza(dosis('asma', 'grave', 'Corticoide', 55), 'Prednisolona o prednisona 40 mg');
assert.strictEqual(dosis('asma', 'grave', 'Sulfato de magnesio', 70, 'adulto'), '2 g IV');

empieza(dosis('cetoacidosis', 'reanimar', 'Potasio', 10), 'K⁺ < 3.0: máximo 5 mEq/h');
empieza(dosis('cetoacidosis', 'reanimar', 'Bolo', 10), '100 - 200 mL');
empieza(dosis('cetoacidosis', 'insulina', 'Insulina', 10), 'Infusión: 0.5 - 1 UI/h');
assert.ok(dosis('cetoacidosis', 'insulina', 'Insulina', 10).includes('SIN bolo'));

for (const nodo of ['grave', 'vital']) {
    empieza(dosis('asma', nodo, 'Adrenalina IM', 15), '0.15 mg');
    empieza(dosis('asma', nodo, 'Adrenalina IM', 80), '0.3 mg');
    empieza(dosis('asma', nodo, 'Adrenalina IM', NaN), 'Ingresa el peso');
    assert.strictEqual(dosis('asma', nodo, 'Adrenalina IM', 70, 'adulto'), '0.3-0.5 mg');
}

// Anafilaxia: tope por edad, bolo e infusión de 1 mg en 100 mL
assert.strictEqual(dosis('anafilaxia', 'repetir', 'Adrenalina IM', 70, 'adulto'), '0.5 mg = 0.5 mL (dosis máxima)');
empieza(dosis('anafilaxia', 'repetir', 'Adrenalina IM', 40), '0.3 mg = 0.3 mL');
assert.strictEqual(dosis('anafilaxia', 'repetir', 'Bolo', 20), '200 mL');
assert.strictEqual(dosis('anafilaxia', 'repetir', 'Bolo', NaN, 'adulto'), '500 - 1000 mL a chorro');
assert.strictEqual(dosis('anafilaxia', 'remitir', 'Infusión', 70, 'adulto'), '35 mL/h (moderada) · 70 mL/h (grave)');

// Un id repetido deja un algoritmo que no se puede abrir
const ids = [...src.matchAll(/^    id: '(\w+)', titulo:/gm)].map(m => m[1]);
assert.ok(ids.length > 20);
assert.deepStrictEqual(ids.filter((x, i) => ids.indexOf(x) !== i), [], 'algoritmos con id repetido');

console.log('OK: dosis pediátricas de paro, asma y cetoacidosis');

// Adulto: potasio según ADA/EASD 2024 y atropina según AHA 2025
empieza(dosis('cetoacidosis', 'reanimar', 'Potasio', 70, 'adulto'), 'K⁺ < 3.5: 10 mEq/h IV y sin insulina');
assert.strictEqual(dosis('arritmias', 'bradi_trat', 'Atropina', 70, 'adulto'), '1 mg IV en bolo');
