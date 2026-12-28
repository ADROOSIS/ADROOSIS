// Autoprueba de la calculadora de dosis pediátrica: node tools/check-dosis-ped.js
const assert = require('assert');
const { PED_MEDS, pedDose } = require('../js/dosis-ped.js');
const med = id => PED_MEDS.find(m => m.id === id);

// Acetaminofén 15 mg/kg, 14 kg, jarabe 30 mg/mL → 210 mg = 7 mL
let d = pedDose(med('acetaminofen'), 14, 15, 30);
assert.strictEqual(d.mgDosis, 210);
assert.strictEqual(d.ml, 7);
assert.strictEqual(d.topado, false);

// Ibuprofeno 10 mg/kg, 50 kg → 500 mg, topado a 400 mg por toma = 10 mL de 40 mg/mL
d = pedDose(med('ibuprofeno'), 50, 10, 40);
assert.strictEqual(d.mgDosis, 400);
assert.strictEqual(d.ml, 10);
assert.strictEqual(d.motivoTope, 'dosis');

// Acetaminofén 20 mg/kg × 4 tomas pasaría 75 mg/kg/día → tope diario: 10 kg × 75 / 4 = 187,5 mg
d = pedDose(med('acetaminofen'), 10, 20, 30);
assert.strictEqual(d.mgDosis, 187.5);
assert.strictEqual(d.motivoTope, 'dia');
assert.strictEqual(d.ml, 6.3);

// Dexametasona crup 0,6 mg/kg, 30 kg → 18 mg, tope 10 mg = 2,5 mL de 4 mg/mL
d = pedDose(med('dexametasona_crup'), 30, 0.6, 4);
assert.strictEqual(d.mgDosis, 10);
assert.strictEqual(d.ml, 2.5);

// Volúmenes < 1 mL conservan centésimas: dexametasona 0,15 mg/kg, 2 kg → 0,3 mg = 0,075 mL
d = pedDose(med('dexametasona_crup'), 2, 0.15, 4);
assert.strictEqual(d.ml, 0.08);

// Metronidazol: 500 mg por toma en general, 750 mg en amebiasis
assert.strictEqual(pedDose(med('metronidazol'), 60, 10, 50).mgDosis, 500);
assert.strictEqual(pedDose(med('metronidazol_ameb'), 60, 15, 50).mgDosis, 750);

// Ningún medicamento por defecto debe topar ya con su propia dosis habitual en un niño de 10 kg
for (const m of PED_MEDS) {
    assert.ok(m.mgkg >= m.mgkgMin && m.mgkg <= m.mgkgMax, m.id + ': mgkg fuera de su rango');
    assert.ok(m.mgkgMax * m.dosisDia <= m.maxDiaMgKg + 1e-9, m.id + ': el rango supera su máximo diario');
    assert.ok(m.presentaciones.length > 0 && m.presentaciones.every(p => p.mgPorMl > 0), m.id + ': presentación inválida');
    assert.strictEqual(pedDose(m, 10, m.mgkg, m.presentaciones[0].mgPorMl).topado, false, m.id + ': topa a 10 kg');
}

// La dexametasona es mucho más potente que la prednisona: 40-60 mg al día no es una dosis de asma
assert(/Crisis asmática: 12 - 16 mg VO c\/24h x 1 - 2 días/.test(require('fs').readFileSync(__dirname + '/../js/app.js', 'utf8')), 'dexametasona en asma');

console.log('OK: ' + PED_MEDS.length + ' medicamentos, cálculo de dosis pediátrica correcto');
