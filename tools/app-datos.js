/*
 * Algoritmos y calculadoras tal como los muestra la app. Ejecuta los scripts
 * reales con un DOM simulado. Lo usan build-guias.js y check-guias.js.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const nada = () => {};
// Cualquier propiedad o llamada devuelve otro objeto igual: alcanza para que la app arranque sin navegador.
const falso = () => new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => '' : k === Symbol.iterator ? function* () {} : k === 'then' ? undefined : k === 'length' ? 0 : falso()),
  apply: falso, construct: falso, set: () => true,
});

const ctx = {
  navigator: { userAgent: '' }, localStorage: { getItem: () => null, setItem: nada, removeItem: nada },
  console: { log: nada, warn: nada, error: console.error }, location: { hash: '', search: '', href: '' },
  setTimeout: nada, setInterval: nada, clearTimeout: nada, clearInterval: nada, requestAnimationFrame: nada,
  addEventListener: nada, alert: nada, matchMedia: falso, URLSearchParams, URL,
};
const documento = (getElementById, querySelectorAll) => new Proxy(falso(), {
  get: (t, k) => (k === 'getElementById' ? getElementById : k === 'querySelectorAll' ? querySelectorAll : t[k]),
});
ctx.window = ctx;
ctx.document = documento((id) => (id === 'calc-search-input' ? { value: '' } : falso()), () => []);
vm.createContext(ctx);
for (const f of ['data.js', 'dosis-ped.js', 'oms-datos.js', 'pediatria.js', 'salud-publica.js', 'obstetricia.js', 'app.js', 'antibiograma.js', 'infecto.js', 'plantillas-datos.js', 'algo-live.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), ctx, { filename: f, timeout: 15000 });
}
vm.runInContext('renderCalculators(); window.algoritmosApp = ALG_DATA;', ctx);

/* Texto por líneas: una por bloque HTML. Deja intactos los «< 90» sin escapar. */
const lineas = (html) => String(html)
  .replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ')
  .replace(/<\/?(p|div|li|ul|ol|br|label|h\d|button|select|option)\b[^>]*>/gi, '\n')
  .replace(/<\/?[a-z][^>]*>/gi, '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  .split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);

const atributo = (tag, n) => (tag.match(new RegExp(`\\b${n}="([^"]*)"`)) || [])[1];

/* Criterios que se marcan o eligen en la calculadora. */
function criterios(calc) {
  const out = [];
  const b = calc.body;
  for (const m of b.matchAll(/<label\b[^>]*>((?:(?!<\/label>)[\s\S])*type="checkbox"(?:(?!<\/label>)[\s\S])*)<\/label>/g)) {
    out.push({ pos: m.index, t: lineas(m[1]).join(' ') });
  }
  for (const m of b.matchAll(/<label\b[^>]*>([^<]*)<\/label>\s*<select\b[^>]*>([\s\S]*?)<\/select>/g)) {
    const ops = [...m[2].matchAll(/<option\b([^>]*)>([\s\S]*?)<\/option>/g)].filter((o) => atributo(o[1], 'value') !== '').map((o) => lineas(o[2]).join(' '));
    out.push({ pos: m.index, t: m[1].replace(/:\s*$/, '').trim(), ops });
  }
  return out.sort((x, y) => x.pos - y.pos);
}

/* Ejecuta la calculadora con todas las combinaciones posibles. `fijos` da los valores de los campos numéricos o acota una lista. */
function ejecutar(calc, fijos = {}) {
  const campos = [];
  for (const m of calc.body.matchAll(/<input\b([^>]*)>|<select\b([^>]*)>([\s\S]*?)<\/select>/g)) {
    const tag = m[1] || m[2];
    const c = { id: atributo(tag, 'id'), clases: (atributo(tag, 'class') || '').split(/\s+/), value: atributo(tag, 'value') };
    c.check = /type="checkbox"/.test(tag);
    c.vals = fijos[c.id] || (c.check ? [false, true] : m[3] ? [...m[3].matchAll(/<option\b([^>]*)>/g)].map((o) => atributo(o[1], 'value')).filter((v) => v !== '') : null);
    if (!c.vals) throw new Error(`${calc.id}: faltan valores para «${c.id}»`);
    campos.push(c);
  }
  const fn = calc.body.match(/<button\b[^>]*onclick="(\w+)\(\)"/)[1];
  const total = campos.reduce((n, c) => n * c.vals.length, 1);
  const antes = ctx.document;
  const salidas = [];
  for (let i = 0; i < total; i++) {
    let r = i;
    const el = campos.map((c) => {
      const v = c.vals[r % c.vals.length];
      r = Math.floor(r / c.vals.length);
      return { ...c, checked: c.check && v, value: c.check ? c.value || 'on' : String(v), getAttribute: () => c.value };
    });
    const res = { innerHTML: '', classList: { add: nada, remove: nada }, style: {} };
    ctx.document = documento(
      (id) => el.find((e) => e.id === id) || res,
      (q) => { const [, cl, on] = q.match(/^\.([\w-]+)(:checked)?$/); return el.filter((e) => e.clases.includes(cl) && (!on || e.checked)); }
    );
    ctx[fn]();
    salidas.push(lineas(res.innerHTML));
  }
  ctx.document = antes;
  return salidas;
}

/* Ejecuta más scripts de js/ en la misma app simulada y devuelve la expresión pedida. */
const ejecutaEnApp = (archivos, expresion) => {
  for (const f of archivos) vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), ctx, { filename: f });
  return vm.runInContext(expresion, ctx);
};

module.exports = { ejecutaEnApp, algoritmos: ctx.algoritmosApp, vivos: ctx.ALGO_LIVE.data, calculadoras: ctx.calcsData, criterios, ejecutar };
