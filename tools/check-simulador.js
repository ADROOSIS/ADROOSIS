/* Comprueba los pasos y el paciente simulado del simulador de tubo de tórax. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { SIM_TORAX: S, simNuevo, simVitales, simTiempo, simTool, simElige, simNota } = require('../js/simulador-datos.js');

const bien = (p) => p.ops.find((o) => o[2])[0];
const correr = (e, s) => { for (let i = 0; i < s * 10; i++) simTiempo(e, .1); };
const recorrer = (modo, pausa) => {
    const e = simNuevo(modo);
    for (const p of S.pasos) { correr(e, pausa); if (p.tool) assert(simTool(e, p.tool).ok); assert(simElige(e, bien(p)).ok, p.id); }
    return e;
};

/* Datos */
const tools = new Set(S.herramientas.map((h) => h.id));
for (const p of S.pasos) {
    assert(!p.tool || tools.has(p.tool), `${p.id}: instrumento desconocido`);
    assert(p.ops.some((o) => o[2]), `${p.id}: sin respuesta correcta`);
    assert(p.guia && p.ops.every((o) => o[1] && o[3]), `${p.id}: falta texto`);
    assert(p.ops.length === 1 || p.pide, `${p.id}: falta la pregunta`);
}
for (const h of S.herramientas) assert(h.id === 'fonendo' || (h.no && S.pasos.some((p) => p.tool === h.id)), `${h.id}: no se usa`);

/* Camino correcto */
for (const modo of ['guiado', 'examen']) {
    const e = recorrer(modo, 5);
    assert.strictEqual(e.fin, 'bien');
    assert.strictEqual(simNota(e), 100);
}

/* El paciente mejora con la aguja y se normaliza con el tubo */
const e = simNuevo('guiado'), v0 = simVitales(e);
assert(v0.pas < 90 && v0.spo2 < 90 && v0.fc > 120, 'el caso debe empezar en choque');
simElige(e, 'ya'); simTool(e, 'aguja'); simElige(e, 'aal5'); correr(e, 5);
assert(simVitales(e).pas > 100);
const f = simNuevo('examen');
for (const p of S.pasos.slice(0, -1)) { if (p.tool) simTool(f, p.tool); simElige(f, bien(p)); }
correr(f, 30);
const v1 = simVitales(f);
assert(v1.pas > 115 && v1.spo2 >= 97 && v1.fc < 95, JSON.stringify(v1));

/* Errores, orden y paro */
const g = simNuevo('guiado');
assert(simTool(g, 'tubo').libre && !g.errores.length, 'en una pregunta, tocar un instrumento no es un error');
assert.strictEqual(simElige(g, 'rx').ok, false);
assert.strictEqual(g.paso, 0);
simElige(g, 'ya');
assert.strictEqual(simTool(g, 'tubo').ok, false);
assert.strictEqual(g.errores.length, 2);
assert.strictEqual(simElige(g, 'aal5'), null, 'sin instrumento no se puede avanzar');
for (let i = 0; i < 20; i++) simTool(g, 'tubo');
correr(g, 900);
assert.strictEqual(g.fin, null, 'en guiado nunca hay paro');
const x = simNuevo('examen');
correr(x, 200);
assert.strictEqual(x.fin, 'paro', 'en examen, no hacer nada termina en paro');
assert.strictEqual(simNota(x), 0);
const y = simNuevo('examen');
assert(simTool(y, 'fonendo').libre && !y.errores.length, 'auscultar no es un error');

/* Archivos: guardados para usar sin conexión y con todos los sitios dibujados */
const lee = (a) => fs.readFileSync(path.join(__dirname, '..', a), 'utf8');
const sw = lee('service-worker.js'), escena = lee('js/simulador-3d.js');
for (const a of ['js/simulador-datos.js', 'js/simulador-3d.js', 'vendor/three/three.min.mjs']) assert(sw.includes(`"./${a}"`), `${a} no se guarda sin conexión`);
for (const p of S.pasos) {
    assert(new RegExp(`\\b${p.vista}: `).test(escena), `falta la vista ${p.vista}`);
    if (p.tool && p.ops.length > 1) for (const o of p.ops) assert(new RegExp(`\\b${o[0]}(: | = )`).test(escena), `falta el punto ${o[0]}`);
}

console.log(`OK: simulador (${S.pasos.length} pasos, ${S.herramientas.length} instrumentos)`);
