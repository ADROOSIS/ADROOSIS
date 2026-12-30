/* Comprueba la lógica de js/notas.js que no necesita pantalla: node tools/check-notas.js */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');

// DOM mínimo: cada elemento acepta lo que le pidan; el texto mide 10 por letra
const nodo = () => ({ dataset: {}, style: {}, setAttribute() {}, append() {}, addEventListener() {}, querySelectorAll: () => [], querySelector: () => nodo(), getContext: () => ({ measureText: (t) => ({ width: t.length * 10 }) }) });
const refs = 'titulo estado mesa papel fijo vivo pagina opciones cuantas aviso pasadas busca lista'.split(' ').map((r) => ({ ...nodo(), dataset: { r } }));
const conRefs = () => ({ ...nodo(), querySelectorAll: (q) => (q === '[data-r]' ? refs : []) });
const ventana = { addEventListener() {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/notas.js'), 'utf8'), {
  window: ventana, document: { createElement: conRefs, getElementById: conRefs, body: nodo(), addEventListener() {} }, TextEncoder, console, location: { hostname: 'localhost' },
});
const { une, CLAVES, limpia, armaPdf, toca, caja, escalar, mover, tope, dentro, lineas, nueva, PAPELES } = ventana.NOTAS;
const igual = (a, b) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b);

// Archivo editable: lo válido vuelve igual y lo peligroso se queda fuera
const trazo = { k: 'p', c: '#0f172a', w: 3, d: [1, 2, 0.5, 3, 4, 0.5] };
const buenos = [trazo, { k: 'f', c: '#dc2626', w: 3, x: 1, y: 2, f: 'flecha', x2: 9, y2: 9 }, { k: 't', c: '#0f172a', w: 200, x: 5, y: 5, t: '<b>hola</b>', s: 22 },
  { k: 'i', w: 10, x: 0, y: 0, src: 'data:image/png;base64,AAAA', h: 10 }, { k: 's', c: '#0f172a', w: 50, x: 1, y: 1, s: 'torax' }];
const malos = [null, 7, { ...trazo, c: 'red;}' }, { ...trazo, d: [1, 2] }, { ...trazo, d: [1, 'x', 1] }, { ...buenos[1], f: 'constructor' }, { ...buenos[2], x: null },
  { ...buenos[3], src: 'https://malo.example/x.png' }, { ...buenos[3], src: 'data:image/svg+xml;base64,AAAA' }, { ...buenos[4], s: '__proto__' }, { k: 'z', c: '#000000', w: 1 }];
const n = limpia({ app: 'adroosis-notas', id: 'ajeno', titulo: 'x'.repeat(500), color: 'url(x)', paginas: [{ papel: 'soap', alto: 9e9, fondo: 'javascript:1', items: [...buenos, ...malos] }, null] });
igual(n.paginas[0].items, buenos);
assert(n.id !== 'ajeno' && n.titulo.length === 120 && /^#[0-9a-f]{6}$/.test(n.color));
assert(n.paginas[0].alto === 3000 && !('fondo' in n.paginas[0]) && n.paginas[1].papel === 'blanco');
for (const x of [null, {}, { app: 'adroosis-notas', paginas: [] }, { app: 'otra', paginas: [{}] }]) assert.strictEqual(limpia(x), null);

// Copia de todo: une sin perder, descarta lo inválido y deja fuera los exámenes de pacientes
igual(une('adroosis_favs', ['a', 'b'], ['b', 'c', 7, null]), ['a', 'b', 'c']);
igual(une('adroosis_favs', null, 'x'), []);
igual(une('adroosis_orden_modulos', ['z'], ['a']), ['z']);
igual(une('adroosis_orden_modulos', null, ['a']), ['a']);
igual([une('adroosis_simulador_paro', 80, 60), une('adroosis_simulador_paro', null, 9e9), une('adroosis_simulador_paro', 5, '<b>')], [80, 100, 5]);
igual(une('adroosis_estudio_repaso', { 'a:0': { caja: 3, vence: 9 } }, { 'a:0': { caja: 1, vence: 1 }, 'b:1': { caja: 2, vence: 5, x: 1 }, 'c:0': { caja: 99, vence: 1 }, malo: { caja: 1, vence: 1 } }),
  { 'a:0': { caja: 3, vence: 9 }, 'b:1': { caja: 2, vence: 5 } });
assert(CLAVES.test('adroosis_favs') && !CLAVES.test('adroosis_neuro_exam_v1') && !CLAVES.test('adroosis_neuro_quick_v1'));

// Geometría
assert(toca(trazo, 2, 3, 1) && !toca(trazo, 60, 60, 5));
assert(toca({ k: 'f', f: 'rect', w: 2, x: 0, y: 0, x2: 100, y2: 100 }, 50, 0, 2) && !toca({ k: 'f', f: 'rect', w: 2, x: 0, y: 0, x2: 100, y2: 100 }, 50, 50, 2));
igual(caja({ k: 'f', f: 'linea', w: 2, x: 10, y: 30, x2: 0, y2: 0 }), [-1, -1, 11, 31]);
igual(mover(trazo, 10, 20).d, [11, 22, 0.5, 13, 24, 0.5]);
igual(escalar(buenos[4], 2, 1, 1), { ...buenos[4], w: 100 });
igual(trazo.d, [1, 2, 0.5, 3, 4, 0.5]);
igual([tope([100, 100, 200, 200], 5000, -5000, 1123), tope([100, 100, 200, 200], 10, 20, 1123)], [[654, -160], [10, 20]]); // nada se pierde fuera de la hoja
assert(caja({ k: 't', t: 'hola', s: 10, w: 500, x: 0, y: 0 })[2] === 40);
assert(dentro([5, 5], [[0, 0], [10, 0], [10, 10], [0, 10]]) && !dentro([15, 5], [[0, 0], [10, 0], [10, 10], [0, 10]]));
igual(lineas({ t: 'uno dos tres\n\nabcdefghijkl', s: 10, w: 80 }), ['uno dos', 'tres', '', 'abcdefgh', 'ijkl']);

// PDF: cada posición de la tabla xref apunta a su objeto y las longitudes cuadran
const jpg = Uint8Array.from([255, 216, 10, 13, 0, 255, 217]);
const pdf = Buffer.from(armaPdf([{ ancho: 794, alto: 1123, jpg }, { ancho: 1000, alto: 500, jpg }], 'Ronda ñ (1)')), txt = pdf.toString('latin1');
const xref = +txt.match(/startxref\n(\d+)\n%%EOF$/)[1];
assert(txt.startsWith('%PDF-1.4') && txt.slice(xref, xref + 7) === 'xref\n0 ');
const filas = txt.slice(xref).match(/\d{10} 00000 n \n/g);
assert.strictEqual(filas.length, 9);
filas.forEach((f, i) => assert(txt.slice(+f.slice(0, 10)).startsWith(`${i + 1} 0 obj\n`)));
for (const m of txt.matchAll(/\/Length (\d+) >>\nstream\n/g)) assert.strictEqual(txt.substr(m.index + m[0].length + +m[1], 11), '\nendstream\n');
assert(txt.includes('/Count 2') && txt.includes('/MediaBox [0 0 595.28 297.64]') && txt.includes('00f10020002800310029>'));

// Conexiones con la app
const lee = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
assert(lee('service-worker.js').includes('"./js/notas.js"') && lee('index.html').includes('id="notas-raiz"'));
for (const f of ['pdf.min.mjs', 'pdf.worker.min.mjs', 'LICENSE']) assert(fs.existsSync(path.join(__dirname, '../vendor/pdfjs', f)), f);
assert(nueva('a', 'soap', '#0f766e').paginas[0].papel === 'soap');
console.log(`OK: notas (${Object.keys(PAPELES).length} hojas, archivo editable, geometría y PDF)`);
