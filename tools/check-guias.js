// Las fichas públicas de guias/vademecum dicen lo mismo que la app. Uso: node tools/check-guias.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const drugs = require('./vademecum')();

const dir = path.join(__dirname, '../guias/vademecum');
const texto = (h) => h.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const fichas = new Map(fs.readdirSync(dir).filter((f) => f !== 'index.html').map((f) => {
  const h = texto(fs.readFileSync(path.join(dir, f), 'utf8'));
  const t = h.match(/<h1>(.*?): dosis, indicaciones y precauciones<\/h1>/);
  assert(t, f + ': no es una ficha de medicamento');
  return [t[1], h];
}));

const CAMPOS = [
  ['adult', 'Adultos</th><td>', '</td>'], ['ped', 'Pediatría</th><td>', '</td>'],
  ['renal', 'Ajuste renal</th><td>', '</td>'], ['warning', 'Precaución:</strong> ', '</div>'],
];

// Contraindicaciones que un lote nuevo no puede borrar al reemplazar la advertencia
const IMPRESCINDIBLE = {
  'Metoprolol': ['bloqueo AV', 'asma'], 'Carvedilol': ['bloqueo AV', 'asma', 'descompensada'], 'Verapamilo': ['bloqueo AV', 'WPW'],
  'Enalapril': ['embarazo', 'estenosis bilateral'], 'Captopril': ['embarazo', 'estenosis bilateral'], 'Losartán': ['embarazo'],
  'Ibuprofeno': ['dengue', 'deshidratación'], 'Diclofenaco': ['dengue', 'cardiopatía isquémica'], 'Ketorolaco': ['dengue', 'asma'],
  'Amoxicilina': ['alergia a penicilinas'], 'Amoxicilina / Ácido clavulánico': ['alergia a penicilinas'], 'Ciprofloxacino': ['miastenia'],
  'Metformina': ['contraste', 'falla renal aguda'], 'Insulina glargina': ['vía IV'], 'Metoclopramida': ['epilepsia', 'perforación', 'feocromocitoma'],
  'Loperamida': ['< 2 años', 'sanguinolenta'], 'Gluconato de calcio': ['lento', 'ceftriaxona'], 'Carbón activado': ['cáusticos', 'íleo'],
  'Atorvastatina': ['embarazo', 'hepática'], 'Tenecteplasa': ['sangrado activo', 'ACV'],
};
for (const [n, claves] of Object.entries(IMPRESCINDIBLE)) {
  const d = drugs.find((x) => x.name === n);
  assert(d, 'no está en la app: ' + n);
  for (const c of claves) assert(d.warning.includes(c), `${n}: la advertencia perdió «${c}»`);
}

const nombres = new Set(drugs.map((d) => d.name));
assert.deepStrictEqual([...fichas.keys()].filter((n) => !nombres.has(n)), [], 'fichas que ya no están en la app');
for (const d of drugs) {
  const h = fichas.get(d.name);
  assert(h, 'sin ficha: ' + d.name);
  for (const [k, abre, cierra] of CAMPOS) {
    if (d[k]) assert(h.includes(abre + String(d[k]).replace(/\s+/g, ' ').trim() + cierra), `${d.name}: «${k}» no coincide con la app. Ejecuta: node tools/build-guias.js`);
  }
  assert(!d.verificado || (d.fuente && d.fuente.url && d.alcance && d.revisado), d.name + ': verificado sin fuente, alcance o fecha');
  assert(h.includes(d.verificado ? 'Fuente:' : 'Pendiente de verificar'), d.name + ': falta la fuente o el aviso');
}
console.log(`OK: ${drugs.length} fichas públicas iguales a la app (${drugs.filter((d) => d.verificado).length} con fuente)`);

// Algoritmos y calculadoras: el texto, las dosis y los resultados salen de la app
const app = require('./app-datos');
const { ALGORITMOS, CALCULADORAS } = require('./guias-publicas');
const leer = (c, marca) => fs.readdirSync(path.join(__dirname, '../guias', c)).filter((f) => f !== 'index.html')
  .map((f) => texto(fs.readFileSync(path.join(__dirname, '../guias', c, f), 'utf8')).replace(/<\/?strong>/g, ''))
  .reduce((m, h) => { const id = h.match(new RegExp(`abrir=${marca}&q=([\\w-]+)`))[1]; return m.set(id, h); }, new Map());
const tiene = (h, s, donde) => assert(h.includes(String(s).replace(/\*\*/g, '').replace(/\s+/g, ' ').trim()), `${donde}: falta «${s}». Ejecuta: node tools/build-guias.js`);

const algos = leer('algoritmos', 'algoritmos');
assert.deepStrictEqual([...algos.keys()].sort(), [...ALGORITMOS].sort());
for (const [id, h] of algos) {
  const vivo = app.vivos[id];
  const alg = vivo || app.algoritmos.find((a) => a.id === id);
  tiene(h, alg.fuente.url, id);
  assert(!/NaN|undefined|\[object/.test(h), id + ': texto roto');
  for (const n of vivo ? vivo.nodes : Object.values(alg.nodos)) {
    [n.title, n.t, n.dose && n.dose.text, ...Object.values(n.bullets || n.det || []).flat(), ...(n.opts || []).map((o) => o.t || o.label)].filter(Boolean).forEach((s) => tiene(h, s, id));
    for (const d of n.dosis || []) { tiene(h, d.n, id); if (d.nota) tiene(h, d.nota, id); }
    for (const o of n.opts || []) assert(h.includes(`id="${o.to}"`), `${id}: el paso «${o.to}» no existe`);
  }
}

const calcs = leer('calculadoras', 'calculadoras');
assert.deepStrictEqual([...calcs.keys()].sort(), Object.keys(CALCULADORAS).sort());
const corre = (id, fijos) => app.ejecutar(app.calculadoras.find((c) => c.id === id), fijos);
for (const [id, h] of calcs) {
  for (const c of app.criterios(app.calculadoras.find((x) => x.id === id))) [c.t, ...(c.ops || [])].forEach((s) => tiene(h, s, id));
  const lineas = new Set(corre(id, CALCULADORAS[id].fijos).flatMap((l) => l.slice(1)).filter((l) => !/^(Componentes:|CHA₂DS₂-VA)/.test(l)));
  lineas.forEach((l) => tiene(h, l, id));
}
// Puntos que la página explica a mano: edad en CHA₂DS₂-VASc y cintura en FINDRISC
const puntos = (l) => Number(l.join(' ').match(/: (\d+)/)[1]);
const no = [false];
const edad = (e, s) => corre('chads', { 'ch-edad': [e], 'ch-sexo': [s], 'ch-c': no, 'ch-h': no, 'ch-d': no, 'ch-s': no, 'ch-v': no })[0].join(' ').match(/: (\d+) puntos.*: (\d+) puntos/).slice(1).map(Number);
assert.deepStrictEqual([edad(64, 'm'), edad(65, 'm'), edad(74, 'm'), edad(75, 'm'), edad(50, 'f')], [[0, 0], [1, 1], [1, 1], [2, 2], [0, 1]]);
const cintura = (sexo, cm) => Math.min(...corre('findrisc', { 'fd-sexo': [sexo], 'fd-perim': [cm] }).map(puntos));
assert.deepStrictEqual([93, 94, 102, 103].map((c) => cintura('h', c)), [0, 3, 3, 4]);
assert.deepStrictEqual([79, 80, 88, 89].map((c) => cintura('m', c)), [0, 3, 3, 4]);
console.log(`OK: ${algos.size} algoritmos y ${calcs.size} calculadoras iguales a la app`);
