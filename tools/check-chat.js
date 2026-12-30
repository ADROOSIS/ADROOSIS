// Autocomprobación del chat: node tools/check-chat.js   (con --ver muestra las fichas halladas)
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { ejecutaEnApp } = require('./app-datos.js');
const { ALGORITMOS } = require('./guias-publicas.js');

const lecciones = fs.readdirSync(path.join(__dirname, '../js')).filter((f) => /lecciones-data\.js$/.test(f) && f !== 'estudio-lecciones-data.js');
const { CHAT, vademecumData } = ejecutaEnApp(['estudio-data.js', 'estudio-lecciones-data.js', ...lecciones, 'chat.js'], '({ CHAT, vademecumData })');

// Preguntas como las escribe un interno; la segunda parte simula las palabras clave que agrega la IA
const CASOS = [
  ['niño con la barriga suelta y ojos hundidos', 'diarrea aguda deshidratación pediatría rehidratación', /deshidrataci/i],
  ['cuanta adrenalina en anafilaxia', '', /anafilaxia/i],
  ['me mordio un perro callejero', 'mordedura rabia profilaxis', /rabia/i],
  ['lo pico una culebra', 'accidente ofídico serpiente mordedura', /ofídico|serpiente/i],
  ['bebe de 1 mes con calentura', 'fiebre lactante menor 90 días', /lactante/i],
  ['embarazada con presion alta y ve lucecitas', 'preeclampsia severa eclampsia embarazo', /preeclampsia/i],
  ['sangra mucho despues del parto', 'hemorragia posparto código rojo', /posparto/i],
  ['se tomo un veneno de fumigar y esta babeando', 'intoxicación organofosforados carbamatos atropina', /organofosforad|atropina/i],
  ['esta convulsionando hace 10 minutos', 'estado epiléptico convulsión benzodiacepina', /epiléptico/i],
  ['azucar en 40 y sudoroso', 'hipoglucemia dextrosa', /hipogluc/i],
  ['amoxicilina para otitis', '', /amoxicilina/i],
  ['escala para neumonia', 'CURB-65 neumonía gravedad', /curb/i],
  ['como calculo el glasgow', '', /glasgow/i],
  ['potasio en 7 que hago', 'hiperpotasemia hiperkalemia gluconato calcio', /potas|kalemia/i],
];
for (const [q, ia, espera] of CASOS) {
  const f = CHAT.buscar(`${q} ${ia}`);
  if (process.argv.includes('--ver')) console.log(q, '->', f.map((x) => x.titulo).join(' | '));
  assert(f.some((x) => espera.test(x.titulo)), `«${q}» no encontró ${espera}: ${f.map((x) => x.titulo).join(' | ')}`);
}
assert.strictEqual(CHAT.buscar('xyzxyz').length, 0);

// Lo no contrastado se abre pero no se cita, y las dosis llevan su etiqueta
assert.deepStrictEqual([...CHAT.ALG_REVISADOS].sort(), [...ALGORITMOS].sort());
const T = CHAT.todas(), de = (t, tipo) => T.find((f) => f.titulo === t && f.tipo === tipo).texto;
for (const v of vademecumData) {
  const t = de(v.name, 'Vademécum');
  if (v.verificado === false) assert(/solo se puede abrir/.test(t) && !/Dosis en/.test(t), v.name);
  else assert(!v.adult || t.includes(`Dosis en ADULTOS: ${v.adult}`), v.name);
}
const fiebre = de('Fiebre en el lactante menor de 90 días', 'Algoritmo');
assert(/Si «8 a 21 días[^»]*»: sigue en «/.test(fiebre), 'faltan las opciones de cada paso');
assert(/Dosis de Oxitocina: GESTANTES: \d/.test(T.find((f) => /Código Rojo/.test(f.titulo) && f.tipo === 'Algoritmo').texto), 'faltan las dosis de la app');
for (const f of T) assert(f.texto.length <= 12000, `${f.titulo}: ${f.texto.length}, se cortaría`);
assert(!/mL\/kg/.test(de('Sepsis y choque séptico', 'Algoritmo')));
assert(/ADULTOS: [\s\S]*NIÑOS: /.test(de('Anafilaxia', 'Algoritmo')));
for (const f of T) assert(f.texto.trim() && !/undefined|\[object/.test(f.texto), f.titulo);

// Control de cifras y citas
const U = [{ titulo: 'Anafilaxia', texto: 'ADULTOS: 0.01 mg/kg, máximo 0.5 mg' }, { titulo: 'Otra', texto: '300 mg' }];
assert.deepStrictEqual([...CHAT.valida('Da 0,01 mg/kg, máximo 0,5 mg [1].', 'q', U)], [1]);
assert(CHAT.valida('En 12 kg son 0.01 mg/kg [1].', 'pesa 12 kg', U));
assert.deepStrictEqual([...CHAT.valida('Hasta 0.5 mg o 300 mg [1, 2].', 'q', U)], [1, 2]);
assert.strictEqual(CHAT.valida('Da 0.5 mg [1, 3].', 'q', U), null);
const E = [{ titulo: 'Fiebre', texto: '22 a 28 días: observar' }];
assert(CHAT.valida('De 22-28 días se observa [1].', 'tiene 20 dias', E));
assert.strictEqual(CHAT.valida('De 20 a 28 días se observa [1].', 'tiene 20 dias', E), null); // rango inventado
assert.strictEqual(CHAT.valida('Da 0.12 mg [1].', 'pesa 12 kg', U), null); // calculó
assert.strictEqual(CHAT.valida('Da 300 mg [1].', 'q', U), null);           // cifra de otra ficha
assert.strictEqual(CHAT.valida('Da 0.5 mg.', 'q', U), null);               // sin cita
assert.strictEqual(CHAT.valida('Da 0.5 mg [7].', 'q', U), null);           // cita inexistente
assert.strictEqual(CHAT.sinDocumentos('CC 1.053.812.345 con 250.000 plaquetas'), 'CC [número omitido] con 250.000 plaquetas');

// Servidor, con una IA simulada
(async () => {
  const w = await import(`data:text/javascript;base64,${fs.readFileSync(path.join(__dirname, '../servidor/worker.js')).toString('base64')}`);
  let visto, ia = async () => ({ choices: [{ message: { content: ' hola ' }, finish_reason: 'stop' }] }), libre = true;
  const env = { LIMITE: { limit: async () => ({ success: libre }) }, AI: { run: async (m, o) => { visto = o; return ia(); } } };
  const pide = (body, origen = 'https://adroosis.github.io', method = 'POST') => w.default.fetch(new Request('https://x.dev/', {
    method, headers: { Origin: origen }, body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined }), env);
  const q = { accion: 'entender', pregunta: 'hola' }, fichas = [{ titulo: 'A', texto: 'b' }];
  const error = console.error; console.error = () => {};
  let r = await pide(q);
  assert.deepStrictEqual([r.status, await r.json(), r.headers.get('Access-Control-Allow-Origin')], [200, { texto: 'hola' }, 'https://adroosis.github.io']);
  r = await pide({ accion: 'responder', pregunta: 'x', previas: ['y'], fichas });
  assert.strictEqual(r.status, 200);
  assert(visto.messages[1].content.includes('[1] A\nb'));
  assert.strictEqual((await pide(null, undefined, 'OPTIONS')).status, 204);
  assert.strictEqual((await pide(q, 'https://adroosis.com')).headers.get('Access-Control-Allow-Origin'), 'https://adroosis.com');
  assert.strictEqual((await pide(q, 'https://otra.com')).status, 403);
  for (const malo of ['{', 'null', {}, { ...q, pregunta: 'x'.repeat(501) }, { ...q, previas: ['a', 'b', 'c'] }, { ...q, accion: 'otra', fichas },
    { accion: 'responder', pregunta: 'x', fichas: [] }, { accion: 'responder', pregunta: 'x', fichas: [null] }, 'x'.repeat(70001)]) {
    assert.strictEqual((await pide(malo)).status, 400, JSON.stringify(malo).slice(0, 60));
  }
  ia = async () => ({ response: 'forma antigua' });
  assert.deepStrictEqual(await (await pide(q)).json(), { texto: 'forma antigua' });
  for (const mala of [async () => { throw new Error('cupo'); }, async () => ({ choices: [{ message: { content: 'cort' }, finish_reason: 'length' }] }), async () => ({})]) {
    ia = mala; assert.strictEqual((await pide(q)).status, 503);
  }
  libre = false; assert.strictEqual((await pide(q)).status, 429);
  console.error = error;
  console.log(`OK: chat (${T.length} fichas, ${CASOS.length} preguntas de prueba, servidor)`);
})().catch((e) => { console.error(e); process.exit(1); });
