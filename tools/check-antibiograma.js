/* Revisa el lector y las decisiones del antibiograma. Uso: node tools/check-antibiograma.js */
const fs = require('fs'), path = require('path'), assert = require('assert');
global.window = {};
new Function(fs.readFileSync(path.join(__dirname, '../js/antibiograma.js'), 'utf8'))();
const { leer, analiza, interpreta, corte, GERMENES, FARMACOS, SITIOS } = window.ABG;
const val = (r, id) => r.res[id] && [r.res[id].op || '', r.res[id].mic, r.res[id].cat].join('|');

/* ---- Lector ---- */
let r = leer(`UROCULTIVO  Muestra: Orina. Agar sangre
Germen: Escherichia coli  >100.000 UFC/mL
BLEE            Pos      +
Ampicilina        ≥32     R
Ampicilina/Sulbactam  16/8  I
Ceftriaxona  >= 64 Resistente
Ciprofloxacina  ≤0,25  S
Trimetoprim/Sulfametoxazol  ≤20  S
Nitrofurantoína | ≤16 | S
Meropenem ≤0.25 S`);
assert.deepStrictEqual([r.germen, r.sitio, r.blee], ['ecoli', 'pielo', true]);
assert.deepStrictEqual(['amp', 'sam', 'cro', 'cip', 'sxt', 'nit', 'mer'].map((x) => val(r, x)), ['>=|32|R', '|16|I', '>=|64|R', '<=|0.25|S', '<=|1|S', '<=|16|S', '<=|0.25|S']);

// Una celda por renglón, con leyenda y numeración
r = leer('S=Sensible I=Intermedio R=Resistente\nHemocultivo\nStaphylococcus aureus\n1. Oxacilina\n>=4\nR\n2. Vancomicina\n1\nS\n3. Clindamicina\n0.25\nS');
assert.deepStrictEqual([r.germen, r.sitio, val(r, 'oxa'), val(r, 'van'), val(r, 'cli')], ['saureus', 'bacteriemia', '>=|4|R', '|1|S', '|0.25|S']);
// Listas
r = leer('K. pneumoniae. Sensible a: meropenem, amikacina. Intermedio a: cefepime. Resistente a: ceftriaxona, ampicilina');
assert.deepStrictEqual(['mer', 'ami', 'fep', 'cro', 'amp'].map((x) => r.res[x].cat), ['S', 'S', 'I', 'R', 'R']);
// Halos y cargas de disco no son CMI
r = leer('Escherichia coli\nCiprofloxacino 5 ug 16 mm R\nGentamicina 10 µg 20 mm S');
assert.deepStrictEqual([val(r, 'cip'), val(r, 'gen')], ['||R', '||S']);
// Columnas: solo si cuadran
r = leer('E. coli\nAmikacina\nGentamicina\nMeropenem\nS\nR\nS');
assert.deepStrictEqual([r.res.ami.cat, r.res.gen.cat, r.res.mer.cat, r.avisos.length], ['S', 'R', 'S', 1]);
r = leer('E. coli\nAmikacina\nGentamicina\nMeropenem\nS\nR');
assert.ok(!Object.keys(r.res).length && r.avisos.length === 1);
// Encabezados sueltos: no adivinar
r = leer('E. coli\nSENSIBLE\nAmikacina\nMeropenem\nErtapenem\nINTERMEDIO\nCefepime\nGentamicina\nRESISTENTE\nCeftriaxona\nAmpicilina');
assert.ok(!Object.keys(r.res).length && r.avisos.length === 1);
// Dos gérmenes, germen sin guía, BLEE con guion, prueba D, duplicado
r = leer('Escherichia coli\nCiprofloxacino R\nEnterococcus faecalis\nCiprofloxacino S\nVancomicina S');
assert.deepStrictEqual([r.germen, r.res.cip.cat, r.res.van, r.avisos.length], ['ecoli', 'R', undefined, 1]);
r = leer('Salmonella spp\nCeftriaxona S'); assert.deepStrictEqual([r.germen, r.germenTexto, r.res.cro.cat], [null, 'salmonella', 'S']);
assert.deepStrictEqual([leer('BLEE - POSITIVO').blee, leer('ESBL: Neg').blee, leer('BLEE -\nAmikacina S').blee, leer('E. coli').blee], [true, false, false, null]);
r = leer('S. aureus\nResistencia inducible a clindamicina: Positivo\nTamizaje cefoxitina NEG\nClindamicina S');
assert.deepStrictEqual([r.dtest, r.res.fox.cat, r.res.cli.cat], [true, 'S', 'S']);
r = leer('E. coli\nCefotaxima 1 S\nCeftriaxona 8 R'); assert.strictEqual(r.res.cro.cat, 'R');
r = leer('E. coli\nAmikacina\nCeftriaxona S\nMeropenem S'); assert.deepStrictEqual(r.sinValor, ['Amikacina']);
assert.ok(!Object.keys(leer('').res).length);

/* ---- CMI ---- */
const c = { s: 1, r: 4 }, I = (m, o) => (interpreta(m, o, c) || {}).cat;
assert.deepStrictEqual([I(1), I(2), I(4), I(8), I(1, '<='), I(2, '<='), I(8, '<='), I(4, '>'), I(4, '>='), I(8, '>='), I(1, '>')], ['S', 'I', 'I', 'R', 'S', undefined, undefined, 'R', undefined, 'R', undefined]);
assert.strictEqual(corte('klebsiella', 'nit', 'cistitis'), null);
assert.strictEqual(corte('ecoli', 'nit', 'pielo'), null);

/* ---- Decisiones ---- */
const caso = (germen, sitio, txt, extra = {}) => analiza(Object.assign({ germen, sitio, res: Object.fromEntries(txt.split(' ').map((p) => { const [k, v] = p.split(':'); return [k, isNaN(v) ? { cat: v } : { mic: +v, op: '' }]; })) }, extra));
const ids = (o) => [o.primera, ...o.otras].filter(Boolean).map((x) => x.id), evita = (o) => o.evita.map((x) => x[0]);

let o = caso('ecoli', 'pielo', 'cro:R fep:S tzp:S ert:S mer:S cip:R sxt:R nit:S fos:S ami:S');
assert.strictEqual(o.titulo, 'Probable BLEE'); assert.strictEqual(o.primera.id, 'ert');
['Piperacilina/tazobactam', 'Cefepime', 'Nitrofurantoína', 'Fosfomicina'].forEach((x) => assert.ok(evita(o).includes(x), x));
o = caso('ecoli', 'cistitis', 'cro:R nit:S sxt:S fos:S'); assert.strictEqual(o.primera.id, 'nit');
o = caso('ecoli', 'cistitis', 'cro:R nit:S sxt:S fos:S', { pac: { renal: true } }); assert.strictEqual(o.primera.id, 'sxt'); assert.strictEqual(o.paciente[0][0], 'Nitrofurantoína');
o = caso('ecoli', 'cistitis', 'cro:S cip:S ami:S', { pac: { embarazo: true } }); assert.strictEqual(o.primera, null); assert.ok(o.remite.length);
assert.strictEqual(caso('ecoli', 'bacteriemia', 'cro:2 mer:S').titulo, 'Sin resistencia preocupante');
assert.strictEqual(caso('ecoli', 'bacteriemia', 'cro:4 mer:S').titulo, 'Probable BLEE');
assert.strictEqual(caso('ecoli', 'bacteriemia', 'cro:R ert:S mer:S', { pac: { grave: true } }).primera.id, 'mer');
assert.strictEqual(caso('ecoli', 'pielo', 'cro:R ert:S mer:S sxt:S', { pac: { grave: true } }).primera.id, 'mer');
assert.deepStrictEqual(ids(caso('klebsiella', 'snc', 'cro:R ert:S mer:S')), ['mer']);
o = caso('klebsiella', 'bacteriemia', 'cro:R ert:R mer:R cza:S ami:S'); assert.strictEqual(o.titulo, 'Resistente a carbapenémicos'); assert.strictEqual(o.primera.id, 'cza'); assert.ok(o.remite.length);
assert.notStrictEqual(caso('proteus', 'pielo', 'imi:R mer:S ert:S cro:S').titulo, 'Resistente a carbapenémicos');
o = caso('klebsiella', 'bacteriemia', 'amp:S cro:S'); assert.ok(o.revisa[0].includes('Ampicilina')); assert.ok(!ids(o).includes('amp'));
o = caso('enterobacter', 'bacteriemia', 'cro:S fep:S mer:S'); assert.strictEqual(o.primera.id, 'fep'); assert.ok(evita(o)[0].includes('Ceftriaxona'));
assert.strictEqual(caso('enterobacter', 'bacteriemia', 'cro:R fep:S mer:S', { blee: true }).primera.id, 'mer');
o = caso('paeruginosa', 'pulmonar', 'fep:8 tzp:S caz:R mer:S cip:S'); assert.strictEqual(o.primera.id, 'fep'); assert.ok(o.primera.notas.includes('Solo con dosis alta')); assert.strictEqual(o.oral[0].id, 'cip');
assert.strictEqual(caso('paeruginosa', 'pulmonar', 'fep:R tzp:R caz:R mer:R cip:R').titulo, 'Pseudomonas de tratamiento difícil');
o = caso('acinetobacter', 'pulmonar', 'mer:R imi:R col:S tig:S'); assert.strictEqual(o.primera, null); assert.ok(o.remite[0].includes('sulbactam'));
o = caso('saureus', 'bacteriemia', 'oxa:S van:S cli:S'); assert.ok(o.titulo.includes('SASM')); assert.strictEqual(o.primera.id, 'oxa'); assert.ok(o.haz.some((x) => x.startsWith('Ecocardiograma'))); assert.ok(evita(o).includes('Clindamicina'));
assert.strictEqual(caso('saureus', 'bacteriemia', 'oxa:S van:S', { pac: { alergia: true } }).primera.id, 'van');
assert.strictEqual(caso('saureus', 'piel', 'fox:S van:S').primera.id, 'oxa');
o = caso('saureus', 'piel', 'oxa:R ery:R cli:S sxt:S'); assert.strictEqual(o.primera.id, 'sxt'); assert.ok(evita(o).includes('Clindamicina'));
assert.strictEqual(caso('saureus', 'piel', 'oxa:R ery:R cli:S sxt:S', { dtest: false }).primera.id, 'cli');
assert.ok(!caso('saureus', 'pulmonar', 'oxa:R dap:S van:S').otras.length);
assert.ok(!caso('sepidermidis', 'bacteriemia', 'oxa:R van:S').titulo.includes('SARM'));
o = caso('efaecalis', 'bacteriemia', 'amp:S van:S cro:S nit:S'); assert.strictEqual(o.primera.id, 'amp'); assert.ok(o.revisa[0].includes('Ceftriaxona'));
assert.strictEqual(caso('efaecium', 'bacteriemia', 'amp:R van:R lzd:S').primera.id, 'lzd');
o = caso('spneumoniae', 'snc', 'pen:0.5 cro:0.25'); assert.strictEqual(o.primera.id, 'cro'); assert.ok(!ids(o).includes('pen'));
assert.ok(caso('spneumoniae', 'snc', 'pen:2 cro:1').remite.some((x) => x.includes('vancomicina')));
assert.strictEqual(caso('spneumoniae', 'pulmonar', 'pen:0.03 cro:0.25').primera.id, 'pen');
assert.strictEqual(analiza({ germen: 'ecoli', res: {} }), null);

/* ---- Barrido: nunca recomendar algo R, vetado o desaconsejado, ni dejar textos rotos ---- */
let n = 0;
for (const g in GERMENES) for (const s in SITIOS) for (const modo of ['S', 'R', 'I', 'SR', 'RS']) for (const p of ['', 'alergia', 'embarazo', 'renal', 'vo', 'grave']) {
  const panel = GERMENES[g].panel.split(' ');
  panel.forEach((id) => assert.ok(FARMACOS[id], id));
  const res = Object.fromEntries(panel.map((id, i) => [id, { cat: modo[i % modo.length] }])), x = analiza({ germen: g, sitio: s, res, pac: p ? { [p]: true } : {} }); n++;
  assert.ok(x.titulo && x.explica && x.dura, g + s);
  assert.ok(!/undefined|null|\[object/.test(JSON.stringify([x.titulo, x.explica, x.haz, x.remite, x.evita, x.revisa, x.primera ? x.primera.notas : ''])));
  const rec = [...ids(x), ...x.oral.map((y) => y.id)], malos = evita(x);
  rec.forEach((id) => {
    assert.ok(res[id].cat !== 'R', `${g} ${s}: ${id} R`);
    assert.ok(!malos.includes(FARMACOS[id][0]), `${g} ${s}: ${id} recomendado y desaconsejado`);
    if (p === 'alergia') assert.notStrictEqual(FARMACOS[id][2], 'bl');
    if (p === 'embarazo') assert.ok(!['fq', 'ag', 'tet'].includes(FARMACOS[id][2]));
    if (s !== 'cistitis') assert.ok(!['nit', 'fos'].includes(id));
  });
  assert.ok(x.primera || x.remite.length);
}
console.log(`OK: lector, cortes y ${n} combinaciones de antibiograma`);
