/* Revisa la ruta por motivo de consulta y la redacción de las plantillas. Uso: node tools/check-plantillas.js */
const fs = require('fs'), path = require('path'), assert = require('assert');
const { algoritmos, calculadoras } = require('./app-datos.js');
global.window = {};
new Function(fs.readFileSync(path.join(__dirname, '../js/plantillas-datos.js'), 'utf8'))();
const P = window.PLT, { MOTIVOS, NOTAS, EF, ruta, pistas, redacta, avisosVitales, sint } = P;

/* ---- Ruta: la primera opción para frases como las dice la gente ---- */
const FRASES = {
  deficit_neuro: ['se le torció la boca', 'no puede hablar desde hace 1 hora', 'se le durmió el lado derecho', 'perdió la fuerza en el brazo'],
  convulsion: ['le dio un ataque y botó espuma', 'convulsionó en la casa', 'mi hijo con fiebre convulsionó'],
  alergia: ['le salieron ronchas y le falta el aire', 'se le hincharon los labios', 'rasquiña en todo el cuerpo'],
  suicida: ['se tomó unas pastillas para matarse', 'dice que no quiere vivir'],
  mordedura: ['me mordió un perro', 'lo picó una culebra', 'picadura de alacrán'],
  trauma: ['se cayó de la moto', 'me torcí el tobillo', 'dolor de cabeza después de un golpe', 'herida en la mano'],
  dolor_toracico: ['me duele el pecho desde hace 2 horas', 'presión en el pecho', 'fiebre, tos, flema y dolor en el pecho', 'siento una punzada en el corazón'],
  sincope: ['se desmayó en misa', 'perdió el conocimiento'],
  disnea: ['me falta el aire', 'se ahoga al caminar', 'no puede respirar bien', 'crisis de asma'],
  sangrado_digestivo: ['vomitó sangre', 'popó negro hace 3 días', 'sangre al defecar'],
  sangrado_vaginal: ['embarazada de 10 semanas con sangrado', 'la regla no se le quita'],
  cefalea: ['dolor de cabeza y presión alta', 'migraña', 'me duele mucho la cabeza'],
  fiebre_ped: ['mi hijo de 3 años tiene fiebre', 'niña con calentura y tos'],
  urinario: ['ardor al orinar', 'orina con sangre', 'infección de orina'],
  abdomen: ['me duele la barriga', 'dolor en la boca del estómago', 'cólico y diarrea'],
  palpitaciones: ['el corazón se me acelera'], pa_alta: ['tengo la presión alta 190/110', 'se me subió la presión'],
  fiebre: ['fiebre y dolor en los huesos', 'escalofríos desde ayer'], lumbar: ['dolor en la cintura', 'me duele la espalda, necesito incapacidad'],
  vomito_diarrea: ['vómito y diarrea', 'tiene churrias'], mareo: ['todo me da vueltas'], edema: ['se me hinchó la pierna'],
  articular: ['me duele la rodilla'], garganta: ['me duele al tragar', 'dolor de garganta'], tos: ['tos hace 20 días', 'gripa'],
  rcv: ['control de presión', 'control de hipertensión y diabetes', 'renovar fórmula'], prenatal: ['control prenatal', 'control del embarazo'], evolucion: ['nota de evolución'], egreso: ['egreso'], sutura: ['sutura'], incapacidad: ['incapacidad']
};
for (const [id, fs_] of Object.entries(FRASES)) fs_.forEach((f) => assert.strictEqual(ruta(f)[0], id, `«${f}» fue a ${ruta(f)}`));
[...Object.keys(MOTIVOS), ...Object.keys(NOTAS)].filter((x) => x !== 'general').forEach((x) => assert(FRASES[x], 'Sin frase de prueba: ' + x));
assert.deepStrictEqual(ruta('no tiene fiebre'), []);
assert.deepStrictEqual(ruta('caída del cabello'), []);
assert(ruta('fiebre y dolor de cabeza').includes('fiebre'), 'las demás quejas se ofrecen');
assert.strictEqual(ruta('fiebre', 4)[0], 'fiebre_ped');
assert.strictEqual(ruta('fiebre', 40)[0], 'fiebre');

/* ---- Datos que se leen de la frase ---- */
assert.deepStrictEqual(pistas('Mujer de 62 años con dolor en el pecho hace dos horas, de repente'), { edad: '62', edadu: 'años', tiempo: '2 horas', inicio: 'súbito', sexo: 'F' });
assert.deepStrictEqual(pistas('embarazada de 10 semanas con sangrado desde ayer'), { sem: '10', tiempo: '1 día', sexo: 'F', emb: 'embarazada' });
assert.strictEqual(pistas('dolor de 3 días').edad, undefined);

/* ---- Redacción ---- */
const sec = (id, V, doc) => Object.fromEntries(redacta(id, V, doc).map((s) => [s[0], s[2]]));
const V = { motivo: 'Me duele el pecho', sexo: 'F', edad: '62', tiempo: '2 horas', inicio: 'súbito', tipo: ['opresivo'], irr: ['brazo izquierdo'], sin: { diaforesis: 1, disnea: -1, síncope: -1 } };
assert.strictEqual(sec('dolor_toracico', V).ea, 'Paciente femenina de 62 años, con cuadro clínico de 2 horas de evolución, de inicio súbito, consistente en dolor torácico, de carácter opresivo, con irradiación a brazo izquierdo. Presenta además diaforesis. Niega disnea y síncope.');
assert(!('ef' in sec('dolor_toracico', V)) && !('sv' in sec('dolor_toracico', V)), 'lo no examinado no aparece');
assert.strictEqual(sec('dolor_toracico', { ...V, pas: '120' }).sv, undefined, 'una PA incompleta no se escribe');
assert.strictEqual(sec('cefalea', { tipo: ['desgarrante'] }).ea, undefined, 'no se cuelan respuestas de otra ruta');
assert.strictEqual(sec('fiebre_ped', { edad: '1', edadu: 'meses' }).ea, 'Paciente de 1 mes, quien consulta por fiebre.');

const hombre = { sexo: 'M', edad: '40', sin: { 'sangrado vaginal': -1, fiebre: -1 }, est: ['prueba de embarazo', 'lipasa'], e_gine: ['cérvix cerrado'] };
assert(!/vaginal|embarazo|cérvix/.test(JSON.stringify(redacta('abdomen', hombre))), 'un hombre no lleva datos ginecológicos');

/* ---- La nota no lleva siglas; el motivo queda como lo dijo el paciente ---- */
const sg = sec('dolor_toracico', { motivo: 'PA alta', pas: '120', pad: '80', fc: '80', est: ['ECG de 12 derivaciones'], est_t: 'TAC de tórax', dx_t: 'ACV isquémico' });
assert.deepStrictEqual([sg.mc, sg.sv, sg.ay, sg.dx], ['«PA alta»', 'Presión arterial 120/80 mmHg, frecuencia cardíaca 80 lpm.', 'Se solicita electrocardiograma de 12 derivaciones y tomografía de tórax.', '1. Ataque cerebrovascular isquémico']);

/* ---- Signos vitales ---- */
assert.deepStrictEqual(avisosVitales({ edad: '62', pas: '120', pad: '80', fc: '80', fr: '16', sat: '96', temp: '36.5' }), []);
assert(avisosVitales({ sat: '980' })[0].startsWith('Revisa el dato'));
assert(avisosVitales({ pas: '80', pad: '120' })[0].includes('mayor'));
assert(avisosVitales({ edad: '30', sexo: 'F', emb: 'embarazada', pas: '165', pad: '100' })[0].includes('preeclampsia'));
assert(avisosVitales({ edad: '10', edadu: 'días', temp: '38,2' })[0].includes('28 días'));
assert.deepStrictEqual(avisosVitales({ edad: '2', fr: '28', fc: '135' }), [], 'los umbrales de adulto no se aplican a niños');

/* ---- Todas las plantillas llenas y vacías: sin huecos ni valores rotos ---- */
const alg = new Set((Array.isArray(algoritmos) ? algoritmos : Object.values(algoritmos)).map((a) => a.id)), cal = new Set((Array.isArray(calculadoras) ? calculadoras : Object.values(calculadoras)).map((c) => c.id));
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const roto = /undefined|null|NaN|\[object|\{v\}|\*|  |: \.|, ,|\.\.|,\./;
let n = 0;
for (const [id, m] of Object.entries({ ...MOTIVOS, ...NOTAS })) {
  // Un síntoma con verbo daría «Niega no tolera líquidos»: siempre van como sustantivo.
  (m.sin || m.secs.flatMap((s) => s.tri || [])).forEach((x) => assert(!/(^| o )(no|tiene|es|se|duró|orina(?! )|siente|puede) /.test(x), `${id}: «${x}» debe ser un sustantivo`));
  (m.link || []).forEach(([t, x]) => assert(t === 'a' ? alg.has(x) : t === 'c' ? cal.has(x) : t === 'p' ? NOTAS[x] : t === 't' ? html.includes(`id="tab-${x}"`) : true, `${id}: enlace roto ${t} ${x}`));
  assert(id === 'general' || m.src || (m.fue || []).length, id + ' sin fuente');
  (m.fue || []).forEach(([t, u]) => assert(t && /^https:\/\/\S+$/.test(u), id + ': fuente mal escrita ' + u));
  assert(!m.est || id === 'general' || m.cu, id + ' no dice cuándo pedir los exámenes');
  const sis = m.ef || m.secs.flatMap((s) => s.ef || []);
  sis.forEach((k) => assert(EF[k], `${id}: examen ${k}`));
  assert.deepStrictEqual(redacta(id, {}).filter((s) => s[2]), [], id + ' vacía no debe escribir nada');
  const L = { motivo: 'x', sexo: 'F', edad: '30', edadu: 'años', emb: 'embarazada', sem: '20', tiempo: '1 día', eva: '5', curso: 'continuo', inicio: 'súbito', pas: '120', pad: '80', fc: '80', sat: '95', o2: 'oxígeno', a_pat: ['asma'], a_ale_t: 'látex', t_queja: 'astenia', sin: {}, est: m.est, dx: m.dx, des: m.no.map((x) => x[0]), plan: P.PLAN, res: 'ok' };
  ['loc', 'tipo', 'irr', 'emp', 'mej'].forEach((k) => { L[k] = m[k]; });
  (m.ask || []).forEach((q, i) => { L['q' + i] = q[1]; }); (m.txt || []).forEach(([k]) => { L['t_' + k] = L['t_' + k] || 'dato'; });
  (m.sin || m.secs.flatMap((s) => s.tri || [])).forEach((x, i) => { L.sin[sint(x)] = i % 2 ? 1 : -1; });
  sis.forEach((k) => { L['e_' + k] = EF[k][1].map((f) => f[0]); });
  [...(m.secs || []).flatMap((s) => [...(s.c || []), ...(s.extra || [])]), ...Object.values(P.EXTRA).flat()].forEach(([k, , t, , o]) => { L['c_' + k] = t === 'm' ? o : t === 'u' ? o[0] : 'dato'; });
  for (const d of m.secs ? ['nota'] : P.DOCS.map((x) => x[0])) {
    const r = redacta(id, L, d); n++;
    assert(r.length, id + ' ' + d);
    r.forEach(([k, t, x]) => { assert(!roto.test(x), `${id}/${d}/${t}: ${x}`); assert(k === 'mc' || !/\b(PA|FC|FR|SatO|TAC|ECG|ACV|EPOC|VIH|ITS|IECA|AINE|VSG|PCR|BNP|TSH|UCI)\b/.test(x), `${id}/${d}/${t} lleva siglas: ${x}`); });
  }
  if (process.argv[2] === id) console.log(redacta(id, L).map((s) => s[1].toUpperCase() + '\n' + s[2]).join('\n\n'));
}
console.log(`OK: ${Object.values(FRASES).flat().length} frases y ${n} notas de ${Object.keys(MOTIVOS).length + Object.keys(NOTAS).length} plantillas.`);
