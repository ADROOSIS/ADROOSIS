// Autocomprobación de las lecciones animadas: node tools/check-lecciones.js
const assert = require('assert');
global.window = {};
require('../js/estudio-data.js');
require('../js/estudio-lecciones-data.js');
require('../js/cardio-lecciones-data.js');
require('../js/resp-lecciones-data.js');
require('../js/neuro-lecciones-data.js');
require('../js/obst-lecciones-data.js');
require('../js/ped-lecciones-data.js');
require('../js/cir-lecciones-data.js');
require('../js/int-lecciones-data.js');
require('../js/far-lecciones-data.js');
require('../js/sem-lecciones-data.js');
require('../js/fis-lecciones-data.js');
const L = window.ESTUDIO_LECCIONES, lec = (id) => L.find((l) => l.id === id);
const val = (r, k) => r.f.find((f) => f[0] === k)[1];
const base = (l) => Object.fromEntries(l.controles.map((c) => [c.k, c.val]));

for (const a of window.ESTUDIO_AREAS) assert(L.some((l) => l.area === a.id), 'área sin lecciones: ' + a.id);
assert.strictEqual(new Set(L.map((l) => l.id)).size, L.length, 'id repetido');

// Todos los estados alcanzables dibujan y explican algo válido
for (const l of L) {
  let estados = [base(l)];
  for (const c of l.controles) {
    const vs = c.ops ? c.ops.map((o) => o[0]) : Array.from({ length: Math.round((c.max - c.min) / c.step) + 1 }, (_, i) => c.min + i * c.step);
    const pocos = vs.length > 30 ? vs.filter((v, i) => i % 3 === 0 || i === vs.length - 1) : vs;
    estados = estados.flatMap((s) => pocos.map((v) => ({ ...s, [c.k]: v })));
  }
  if (estados.length > 300) estados = estados.filter((s, i) => i % Math.ceil(estados.length / 300) === 0);
  for (const s of [...estados, ...(l.presets || []).map((p) => ({ ...base(l), ...p[1] }))]) {
    const r = l.lee(s), todo = l.dibuja(s) + JSON.stringify(r);
    assert(r.t && r.n && r.f.length, l.id);
    assert(!/NaN|undefined|Infinity/.test(todo), l.id + ' ' + JSON.stringify(s));
  }
  // Un ciclo de audio: sin NaN ni saturación, y empieza y termina en silencio para repetirse sin chasquidos
  if (l.onda) for (const [v] of l.controles[0].ops) {
    const s = { ...base(l), [l.controles[0].k]: v }, T = l.ciclo(s), m = Array.from({ length: 48000 * T }, (_, i) => Math.abs(l.onda(s, i / 48000, i % 2 ? 1 : -1)));
    assert(m.every((y) => y <= 1.3), l.id + ' audio ' + v);
    assert(m[0] < .01 && m[m.length - 1] < .01, l.id + ' chasquido ' + v);
  }
  for (const [q, o, e] of l.quiz) assert(q && e && o.length === 4 && new Set(o).size === 4, l.id + ': ' + q);
}

const gas = (co2, hco3) => lec('acido-base').lee({ co2, hco3 });
assert.strictEqual(val(gas(40, 24), 'pH'), '7,40');
assert(/Equilibrio/.test(gas(40, 24).t));
assert(/Compensa bien/.test(gas(20, 8).n));
assert(/agota/.test(gas(38, 10).n));
assert(/mixta/.test(gas(70, 14).t));
assert(/respiratoria/.test(gas(25, 22).t));

const hb = (o) => lec('curva-hemoglobina').lee({ ph: 7.4, temp: 37, dpg: 'normal', ...o });
assert.strictEqual(val(hb({}), 'SatO₂ con PO₂ 40'), '75 %');
assert(/derecha/.test(hb({ ph: 7.2 }).t) && /derecha/.test(hb({ temp: 40 }).t) && /izquierda/.test(hb({ dpg: 'bajo' }).t));

const h = (p) => lec('choque-hemorragico').lee({ p, kg: 70 }).t.split(' ·')[0];
assert.deepStrictEqual([14, 15, 30, 31, 40, 41].map(h), ['Clase I', 'Clase II', 'Clase II', 'Clase III', 'Clase III', 'Clase IV']);
// Los enlaces del módulo de Cardiología apuntan a lecciones que existen
const html = require('fs').readFileSync(__dirname + '/../index.html', 'utf8');
const enlaces = [...html.matchAll(/data-lecciones="([^"]+)"/g)].flatMap((m) => m[1].split(' '));
for (const id of enlaces) assert(lec(id), 'lección inexistente: ' + id);
for (const l of L.filter((x) => x.area === 'cardio')) assert(enlaces.includes(l.id), 'sin enlace en Cardiología: ' + l.id);

const pv = (o) => lec('bucle-pv').lee({ vtd: 120, con: 2.8, post: 1.7, rig: 'normal', ...o });
assert.strictEqual(pv({}).t, 'Bomba eficiente');
assert(/reducida \(≤ 40/.test(pv({ vtd: 200, con: 0.7, post: 1.9, rig: 'dilatado' }).t));
assert(/preservada/.test(pv({ vtd: 110, con: 3, post: 2.1, rig: 'rigido' }).t));
// La categoría coincide siempre con la FE que se muestra
for (let vtd = 60; vtd <= 230; vtd += 5) for (let con = 5; con <= 40; con++) for (let post = 8; post <= 35; post++) {
  const r = pv({ vtd, con: con / 10, post: post / 10 }), fe = parseInt(val(r, 'FE'), 10);
  assert.strictEqual(/^FE reducida/.test(r.t), fe <= 40, 'FE ' + fe);
  assert.strictEqual(/^FE levemente/.test(r.t), fe > 40 && fe < 50, 'FE ' + fe);
}
const iv = (o) => lec('ecg-intervalos').lee({ pr: 160, qrs: 90, qt: 400, fc: 60, ...o });
assert.strictEqual(val(iv({}), 'QTc Bazett'), '400 ms');
assert(/torsades/.test(iv({ qt: 500 }).n));
const eje = (a) => lec('ecg-eje').lee({ a }).t;
assert.deepStrictEqual([-30, 90, -35, 95, -95].map(eje), ['Eje normal', 'Eje normal', 'Desviación a la izquierda', 'Desviación a la derecha', 'Eje extremo']);
const vm = (o) => lec('ventilador').lee({ ...base(lec('ventilador')), ...o });
assert.strictEqual(vm({}).t, 'Presiones seguras');
assert.strictEqual(val(vm({}), 'Meseta'), '13 cmH₂O');
assert.deepStrictEqual(lec('ventilador').presets.map((p) => vm(p[1]).t), ['Presiones seguras', 'Pulmón sobredistendido', 'Presiones seguras', 'Atrapa aire', 'Resistencia alta']);
const iam = (h, icp) => lec('sca-tiempo').lee({ h, icp }).t;
assert.deepStrictEqual([iam(2, 120), iam(2, 130), iam(13, 60)], ['Lleva a ICP primaria', 'Fibrinólisis y traslado', 'Más de 12 horas']);
// Cuadrantes ciegos (entre los dos ojos) según dónde se corta la vía visual
const ciegos = (x) => lec('neuro-campos').dibuja({ x }).split('lec-cuadrante ciego').length - 1;
assert.deepStrictEqual(['normal', 'nervio', 'quiasma', 'cintilla', 'meyer', 'parietal', 'occipital'].map(ciegos), [0, 4, 4, 4, 2, 2, 4]);
// Obstetricia: categorías NICHD, alertas de la OMS y conducta en preeclampsia
const cat = (x, v) => lec('obs-monitoreo').lee({ x, v }).t.match(/categoría (I+)$/)[1].length;
assert.deepStrictEqual([['normal', 'moderada'], ['temprana', 'moderada'], ['temprana', 'minima'], ['normal', 'ausente'], ['tardia', 'moderada'], ['bradi', 'minima'], ['tardia', 'ausente'], ['variable', 'ausente'], ['bradi', 'ausente'], ['sinusoidal', 'moderada']].map((p) => cat(...p)), [1, 1, 2, 2, 2, 2, 3, 3, 3, 3]);
const parto = (d, h, p = 'nuli') => /^Alerta/.test(lec('obs-curva').lee({ d, h, p }).t);
assert.deepStrictEqual([parto(4, 8), parto(5, 5.5), parto(5, 6), parto(6, 5), parto(7, 2.5), parto(7, 3), parto(8, 2.5), parto(9, 2), parto(10, 2), parto(10, 2, 'multi')], [false, false, true, true, false, true, true, true, false, true]);
const pe = (o) => lec('obs-preeclampsia').lee({ pas: 120, pad: 75, sem: 32, pr: 'no', g: 'no', ...o });
assert.deepStrictEqual([{}, { pas: 140 }, { pad: 90, pr: 'si' }, { pas: 160 }, { pas: 140, g: 'higado' }, { g: 'convulsion' }].map((o) => [pe(o).t, /^Sí/.test(val(pe(o), 'Magnesio'))].join()), ['Presión normal,false', 'Hipertensión gestacional,false', 'Preeclampsia sin signos de gravedad,false', 'Hipertensión gestacional grave,true', 'Preeclampsia con signos de gravedad,true', 'Eclampsia,true']);
assert(/^Sí/.test(val(pe({ pas: 160, sem: 34 }), 'Parto')) && !/^Sí/.test(val(pe({ pas: 160, sem: 33 }), 'Parto')) && /^Sí/.test(val(pe({ pas: 140, sem: 37 }), 'Parto')));

// Pediatría: pasos de la reanimación, planes de hidratación (con los mismos volúmenes de la guía clínica), AIEPI, ictericia, hitos y crecimiento
const ped = (id, o) => lec(id).lee({ ...base(lec(id)), ...o });
assert.deepStrictEqual([['inicio', 'si', 100], ['inicio', 'si', 90], ['inicio', 'no', 140], ['vpp', 'no', 60], ['vpp', 'no', 50], ['vpp', 'si', 100], ['comp', 'no', 50], ['comp', 'no', 60]].map(([e, r, fc]) => ped('ped-reanimacion', { e, r, fc }).t.split(' ')[0]),
  ['Con', 'Ventila', 'Ventila', 'Sigue', 'Compresiones', 'Retira', 'Adrenalina', 'Suspende']);
const plan = (e, o, b, p) => ped('ped-hidratacion', { e, o, b, p }).t.slice(-1);
assert.deepStrictEqual([plan(0, 'si', 0, 0), plan(2, 'no', 0, 0), plan(1, 'si', 0, 0), plan(2, 'no', 1, 1), plan(0, 'si', 0, 2), plan(2, 'no', 2, 0)], ['A', 'A', 'B', 'B', 'C', 'C']);
const grave = { e: 2, o: 'si', b: 2, p: 2 };
assert.strictEqual(val(ped('ped-hidratacion', { ...grave, m: 'no', kg: 8 }), 'Primero (30 mL/kg)'), '240 mL en 1 hora');
assert.strictEqual(val(ped('ped-hidratacion', { ...grave, m: 'si', kg: 20 }), 'Después (70 mL/kg)'), '1.400 mL en 2,5 horas');
assert.strictEqual(val(ped('ped-hidratacion', { e: 1, o: 'si', b: 1, p: 1, kg: 10 }), 'Suero oral (75 mL/kg)'), '750 mL en 4 horas');
const tos = (m, fr, t = 'no', g = 'no') => ped('ped-respiracion', { m, fr, t, g }).t;
assert.deepStrictEqual([tos(1, 58), tos(1, 60), tos(2, 50), tos(11, 48), tos(12, 40), tos(12, 38), tos(24, 30, 'si'), tos(24, 30, 'no', 'si')],
  ['Sin respiración rápida', 'Posible infección grave', 'Neumonía', 'Tos o resfriado', 'Neumonía', 'Tos o resfriado', 'Neumonía grave: remite', 'Neumonía grave: remite']);
const ict = (d, b, u, k = 'no') => ped('ped-ictericia', { d, b, u, k }).t.split(' ').slice(0, 2).join(' ');
assert.deepStrictEqual([ict(0.5, 6, 0), ict(1, 8, 1.6), ict(1, 8, 1.8), ict(2, 9, 1), ict(2, 9, 1.2), ict(5, 20.5, 0), ict(14, 9, 0), ict(5, 9, 0, 'si')],
  ['Ictericia en', 'Puede ser', 'Sube demasiado', 'Puede ser', 'Sube demasiado', 'Bilirrubina muy', 'Ictericia prolongada', 'Colestasis: siempre']);
const hito = (m, l) => /^Necesita/.test(ped('ped-desarrollo', { m, l }).t);
assert.deepStrictEqual([hito(9, 0), hito(9.5, 0), hito(17.5, 4), hito(18, 4), hito(18, 5)], [false, true, false, true, false]);
const nut = (w, h = 0, e = 'no') => ped('ped-crecimiento', { w, h, e }).t;
assert.deepStrictEqual([nut(-3.5), nut(-3), nut(-2), nut(-1), nut(1), nut(2), nut(3), nut(3.5), nut(0, 0, 'si'), nut(0, -2.5)],
  ['Desnutrición aguda severa', 'Desnutrición aguda moderada', 'Riesgo de desnutrición aguda', 'Peso adecuado para la talla', 'Peso adecuado para la talla', 'Riesgo de sobrepeso', 'Sobrepeso', 'Obesidad', 'Desnutrición aguda severa', 'Peso adecuado para la talla y retraso en talla']);

// Cirugía: líquidos en quemados, tope de lidocaína, tétanos y cierre de heridas
const q9 = (o) => ped('cir-quemaduras', { c: 'no', t: 'no', e: 'no', b: 0, l: 0, ...o });
assert(lec('cir-quemaduras').dibuja({ ed: 'nino', c: 'si', t: 'si', e: 'si', b: 2, l: 2, kg: 14, h: 0 }).includes('>100 %<'));
assert.strictEqual(q9({ t: 'si', b: 1, kg: 70 }).f[0][1], '3.780 mL');
assert.strictEqual(q9({ ed: 'nino', c: 'si', kg: 10 }).f[0][1], '540 mL');
assert(lec('cir-quemaduras').dibuja({ ed: 'adulto', c: 'no', t: 'si', e: 'no', b: 1, l: 0, kg: 70, h: 5 }).includes('630 mL/h'));
assert.deepStrictEqual([q9({ l: 1 }), q9({ t: 'si', b: 1 }), q9({ ed: 'nino', b: 1 }), q9({ ed: 'nino', l: 1 })].map((r) => /extensa/.test(r.t)), [false, true, false, true]);
const tope = (c, e, kg) => val(ped('cir-anestesia', { c, e, kg, v: 1 }), 'Tope');
assert.deepStrictEqual([tope(1, 'no', 60), tope(2, 'no', 10), tope(1, 'no', 100), tope(1, 'si', 60), tope(2, 'si', 100)], ['27,0 mL', '2,2 mL', '30,0 mL', '42,0 mL', '25,0 mL']);
assert.deepStrictEqual([27, 28].map((v) => /tope: no|dentro/.test(ped('cir-anestesia', { kg: 60, v }).t)), [true, false]);
const tet = (w, d, y, i = 'no') => ped('cir-tetanos', { w, d, y, i }).t;
assert.deepStrictEqual([tet('limpia', 'si', 9), tet('limpia', 'si', 10), tet('sucia', 'si', 4), tet('sucia', 'si', 5), tet('limpia', 'ns', 0), tet('sucia', 'no', 0), tet('sucia', 'si', 2, 'si')],
  ['Nada hoy: está protegido', 'Solo vacuna', 'Nada hoy: está protegido', 'Solo vacuna', 'Solo vacuna', 'Vacuna e inmunoglobulina', 'Solo inmunoglobulina']);
const her = (z, w, h) => ped('cir-heridas', { z, w, h }).t;
assert.deepStrictEqual([her('brazo', 'limpia', 18), her('brazo', 'limpia', 19), her('cara', 'limpia', 24), her('cara', 'limpia', 25), her('mano', 'mord', 2), her('cara', 'inf', 2)].map((t) => t.split(' ')[0]), ['Cierre', 'Pasó', 'Cierre', 'Pasó', 'Mordedura:', 'No']);

// Interna: cetoacidosis, sodio, brecha, KDIGO, sepsis, ascitis, ferritina e insulina
const cet = (o) => ped('int-cad', o);
assert.deepStrictEqual([{ k: 3.4 }, { k: 3.5 }, { g: 240 }, { c: .5, b: 18 }, { c: .6, b: 18 }].map((o) => val(cet(o), 'Insulina IV')), ['Espera', '0,1 U/kg/h', '0,05 U/kg/h', 'Pasa a SC', '0,1 U/kg/h']);
assert.deepStrictEqual([{ k: 3.4 }, { k: 4.9 }, { k: 5 }].map((o) => val(cet(o), 'Potasio')), ['10 mmol/h ya', '20-30 mmol/L', 'Aún no']);
assert.deepStrictEqual([9, 14, 17].map((b) => cet({ b }).t.split(' ')[1]), ['grave', 'moderada', 'leve']);
const nat = (o) => ped('int-sodio', o).t.split(' ')[0];
assert.deepStrictEqual([nat({ d: 10 }), nat({ d: 11 }), nat({ d: 8, r: 'si' }), nat({ d: 9, r: 'si' }), nat({ d: 11, t: 'aguda' }), nat({ s: 'si' })], ['Meta', 'Te', 'Meta', 'Te', 'Subió', 'Emergencia:']);
const bre = (na, cl, b, alb) => ped('int-brecha', { na, cl, b, alb });
assert.strictEqual(val(bre(138, 108, 18, 1.8), 'Corregida por albúmina'), '17,5');
assert.deepStrictEqual([bre(140, 105, 24, 4), bre(138, 100, 12, 4), bre(138, 115, 13, 4), bre(140, 90, 22, 4), bre(140, 110, 10, 4)].map((r) => r.t), ['Brecha normal', 'Acidosis de brecha alta', 'Bicarbonato bajo con brecha normal', 'Brecha alta con alcalosis metabólica escondida', 'Brecha alta más acidosis hiperclorémica']);
const kd = (cr, o, h) => (ped('int-renal', { cr, o, h }).t.match(/KDIGO (\d)/) || [0, '0'])[1];
assert.deepStrictEqual([kd(1.4, 1, 6), kd(1.5, 1, 6), kd(2, 1, 6), kd(3, 1, 6), kd(1, .4, 6), kd(1, .4, 12), kd(1, .2, 24), kd(1, 0, 12), kd(1, .3, 24)].join(''), '012312332');
assert.deepStrictEqual(['joven', 'mayor'].map((ed) => val(ped('int-sepsis', { ed }), 'Meta de PAM')), ['65', '60 a 65']);
const asc = (as, aa, pr, pmn) => ped('int-ascitis', { as, aa, pr, pmn }).t;
assert.deepStrictEqual([asc(2.8, 1.7, 1, 0), asc(2.8, 1.8, 3, 0), asc(3.6, 2.1, 2.5, 0), asc(2.8, .8, 1, 250), asc(2.8, .8, 1, 300)], ['Hipertensión portal: cirrosis', 'Sin hipertensión portal: peritoneo', 'Hipertensión portal: piensa en el corazón', 'Hipertensión portal: cirrosis', 'Peritonitis bacteriana: trata ya']);
const ane = (v, f, i, r = 'no') => ped('int-anemia', { v, f, i, r }).t;
assert.deepStrictEqual([ane(90, 40, 'no'), ane(90, 45, 'no'), ane(90, 95, 'si'), ane(90, 100, 'si'), ane(79, 200, 'no'), ane(101, 200, 'no'), ane(72, 10, 'no', 'si')].map((t) => t.split(' ')[0]), ['Falta', 'Normocítica', 'Falta', 'Normocítica', 'Microcítica', 'Macrocítica', 'La']);
assert.deepStrictEqual(['no', 'si'].map((fr) => val(ped('int-insulinas', { kg: 60, fr }), 'Dosis total de inicio en hospital')), ['24 a 30 U al día', '12 a 18 U al día']);

// Farmacología: acumulación, ajuste renal, línea del paracetamol, cobertura, PK/PD e INR
assert.strictEqual(val(ped('far-acumula', { th: 24, tau: '24' }), 'Carga frente a mantenimiento'), '2,0 veces');
assert.strictEqual(val(ped('far-acumula', { th: 24 }), 'Estado estable'), 'unas 4,0 días a 5,0 días');
const ren = (e, o) => ped('far-renal', { cl: 25, fe: 90, e, ...o });
assert.deepStrictEqual([val(ren('baja'), 'Dosis'), val(ren('baja'), 'Intervalo'), val(ren('alarga'), 'Dosis'), val(ren('alarga'), 'Intervalo')], ['29 % de la usual', 'cada 8 h', '100 % de la usual', 'cada 28 h']);
assert.deepStrictEqual([ren('igual', { fe: 10 }), ren('igual', { cl: 120 }), ren('igual')].map((r) => r.t.split(' ')[0]), ['Este', 'Este', 'Misma']);
const pcm = (h, c, r = 'una') => ped('far-paracetamol', { h, c, r }).t.split(' ')[0];
assert.deepStrictEqual([pcm(3.5, 500), pcm(4, 145), pcm(4, 150), pcm(8, 70), pcm(8, 75), pcm(12, 35), pcm(12, 40), pcm(12, 20, 'rep'), pcm(12, 25, 'rep')], ['Muy', 'Bajo', 'Sobre', 'Bajo', 'Sobre', 'Bajo', 'Trata', 'Repetido:', 'Repetido']);
const abx = (x, g) => ped('far-antibioticos', { x, g }).t.split(': ')[1];
assert.deepStrictEqual([abx('vanco', 'neg'), abx('beta', 'ati'), abx('amino', 'ana'), abx('metro', 'ana'), abx('macro', 'ati'), abx('amino', 'neg')], ['no cubre', 'no cubre', 'no cubre', 'suele cubrir', 'suele cubrir', 'suele cubrir']);
const pk = (p, e, m) => ped('far-pkpd', { p, e, m });
assert(['una', 'tres', 'ext'].every((e) => val(pk('auc', e, 1), 'Logras') === '502'));
assert.deepStrictEqual([pk('tiempo', 'una', 8), pk('tiempo', 'tres', 16), pk('tiempo', 'ext', 16), pk('pico', 'una', 2), pk('pico', 'tres', 2), pk('auc', 'tres', 2), pk('auc', 'tres', .5)].map((r) => r.t.split(' ')[0]), ['Se', 'Se', 'Alcanza', 'Alcanza', 'Se', 'No', 'Más']);
const war = (x, d, a = 'no') => ped('far-interacciones', { x, d, a }).t.split(' ')[1];
assert.deepStrictEqual([war('metro', 0), war('metro', 7), war('metro', 42, 'si'), war('rifa', 21), war('rifa', 21, 'si')], ['no', 'alto:', 'en', 'bajo:', 'en']);

// Semiología: yugular, presión, edema, cianosis y percusión
const yug = (p, a) => ped('sem-yugular', { p, a }).t.split(' ').slice(0, 3).join(' ');
assert.deepStrictEqual([yug(8, 30), yug(9, 30), yug(19, 45), yug(19, 90), yug(6, 45), yug(3, 0)], ['Presión venosa normal', 'Presión venosa alta', 'Sube la cabecera:', 'Presión venosa alta', 'Baja la cabecera', 'Vena vacía']);
const pa = (o) => ped('sem-presion', { m: 'ok', b: 'ok', g: 'no', x: 80, ...o });
assert.deepStrictEqual([pa({}), pa({ m: 'peque' }), pa({ m: 'grande' }), pa({ b: 'bajo' }), pa({ b: 'alto' })].map((r) => val(r, 'Diferencia en la sistólica')), ['0 mmHg', '+5 mmHg', '−4 mmHg', '+7 mmHg', '−8 mmHg']);
assert.deepStrictEqual([pa({}), pa({ m: 'peque' }), pa({ b: 'bajo' }), pa({ b: 'alto' })].map((r) => val(r, 'Lo que anotarías')), ['134/84', '139 de sistólica', '141/88', '126/76']);
// Colgando se oye entre 141 y 88: justo fuera de esos límites hay silencio
const oye = (x) => Array.from({ length: 80 }, (_, i) => Math.abs(lec('sem-presion').onda({ m: 'ok', b: 'bajo', g: 'no', x }, i / 100))).some((y) => y > .01);
assert.deepStrictEqual([58, 60, 110, 112].map(oye), [false, true, true, false]);
assert.deepStrictEqual([pa({ x: 66 }), pa({ x: 68 }), pa({ x: 116 }), pa({ g: 'si', x: 60 })].map((r) => r.t.split(' ').slice(0, 2).join(' ')), ['Arteria cerrada:', 'La arteria', 'Arteria abierta:', 'Silencio auscultatorio:']);
assert.deepStrictEqual([0, 2, 4, 6, 8].map((f) => val(ped('sem-edema', { f, l: 'uno', c: 'agudo' }), 'Huella')), ['No deja', '+ (2 mm)', '++ (4 mm)', '+++ (6 mm)', '++++ (8 mm)']);
const col = (o) => ped('sem-color', { hb: 15, sat: 98, bil: .5, frio: 'no', ...o }).t.split(' ')[0];
assert.deepStrictEqual([col({}), col({ sat: 79 }), col({ sat: 80 }), col({ hb: 7, sat: 75 }), col({ frio: 'si' }), col({ bil: 2.5 }), col({ hb: 6 })], ['Color', 'Cianosis', 'Está', 'Está', 'Cianosis', 'Ictericia:', 'Palidez:']);
const per = (pos, x, L = 4) => val(ped('sem-ascitis', { pos, x, L }), 'Sonido');
assert.deepStrictEqual([per('sup', 6), per('sup', 50), per('lat', 6), per('lat', 94), per('sup', 6, 0)], ['Mate', 'Timpánico', 'Timpánico', 'Mate', 'Timpánico']);

// Fisiología: ejes hormonales
const tir = (g, h = 'no') => ped('fis-tiroides', { g, h }).t.split(':')[0];
assert.deepStrictEqual([tir(100), tir(70), tir(25), tir(0), tir(100, 'si'), tir(250)], ['Eje en equilibrio', 'Hipotiroidismo subclínico', 'Hipotiroidismo primario', 'Hipotiroidismo primario', 'Hipotiroidismo central', 'Hipertiroidismo']);
const cor = (x) => /^Crisis/.test(ped('fis-cortisol', { x, e: 'si' }).t);
assert.deepStrictEqual(['normal', 'addison', 'hipof', 'pasti', 'cushh', 'cushs'].map(cor), [false, true, true, true, false, false]);
const glu = (g, x = 'sano') => ped('fis-glucosa', { g, x });
assert.deepStrictEqual([52, 54, 70, 102, 182].map((g) => glu(g).t.split(' ')[0]), ['Hipoglucemia', 'Suenan', 'Ayuno:', 'Después', 'Muy']);
assert.strictEqual(val(glu(280, 'dm'), 'Insulina'), '0 %');

console.log(`OK: ${L.length} lecciones, ${L.length * 3} preguntas`);
