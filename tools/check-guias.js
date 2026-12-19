// Las fichas públicas de guias/vademecum dicen lo mismo que la app. Uso: node tools/check-guias.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const drugs = require('./vademecum')();

const dir = path.join(__dirname, '../guias/vademecum');
const texto = (h) => h.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const fichas = new Map(fs.readdirSync(dir).filter((f) => f !== 'index.html').map((f) => {
  const h = texto(fs.readFileSync(path.join(dir, f), 'utf8'));
  return [h.match(/<h1>(.*?): dosis, indicaciones y precauciones<\/h1>/)[1], h];
}));

const nombres = new Set(drugs.map((d) => d.name));
assert.deepStrictEqual([...fichas.keys()].filter((n) => !nombres.has(n)), [], 'fichas que ya no están en la app');
for (const d of drugs) {
  const h = fichas.get(d.name);
  assert(h, 'sin ficha: ' + d.name);
  for (const k of ['adult', 'ped', 'renal', 'warning']) {
    if (d[k]) assert(h.includes(String(d[k]).replace(/\s+/g, ' ').trim()), `${d.name}: «${k}» no coincide con la app. Ejecuta: node tools/build-guias.js`);
  }
  assert(h.includes(d.verificado ? 'Fuente:' : 'Pendiente de verificar'), d.name + ': falta la fuente o el aviso');
}
console.log(`OK: ${drugs.length} fichas públicas iguales a la app (${drugs.filter((d) => d.verificado).length} con fuente)`);
