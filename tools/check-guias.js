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
