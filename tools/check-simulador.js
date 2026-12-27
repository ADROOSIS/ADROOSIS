/* Comprueba los pasos y el paciente simulado de los simuladores 3D. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { SIM_CASOS, SIM_TORAX: S, SIM_INTUBACION: I, simNuevo, simVitales, simTiempo, simTool, simElige, simNota } = require('../js/simulador-datos.js');

const bien = (p) => p.ops.find((o) => o[2])[0];
const correr = (e, s) => { for (let i = 0; i < s * 10; i++) simTiempo(e, .1); };
const recorrer = (caso, modo, pausa, hasta) => {
    const e = simNuevo(modo, caso);
    for (const p of caso.pasos.slice(0, hasta)) { correr(e, pausa); if (p.tool) assert(simTool(e, p.tool).ok); assert(simElige(e, bien(p)).ok, p.id); }
    return e;
};

/* Datos y camino correcto de cada caso */
for (const [id, c] of Object.entries(SIM_CASOS)) {
    assert.strictEqual(c.id, id);
    const tools = new Set(c.herramientas.map((h) => h.id));
    for (const p of c.pasos) {
        assert(!p.tool || tools.has(p.tool), `${p.id}: instrumento desconocido`);
        assert.strictEqual(p.ops.filter((o) => o[2]).length > 0, true, `${p.id}: sin respuesta correcta`);
        assert(p.guia && p.ops.every((o) => o[1] && o[3]), `${p.id}: falta texto`);
        assert(p.ops.length === 1 || p.pide, `${p.id}: falta la pregunta`);
    }
    for (const h of c.herramientas) assert(h.libre || (h.no && c.pasos.some((p) => p.tool === h.id)), `${h.id}: no se usa`);
    for (const modo of ['guiado', 'examen']) {
        const e = recorrer(c, modo, 5);
        assert.strictEqual(e.fin, 'bien', `${id} ${modo}`);
        assert.strictEqual(simNota(e), 100);
    }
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

/* Intubación: la reserva sube con el oxígeno, se gasta en apnea y la bolsa la recupera */
const i0 = simVitales(simNuevo('examen', I));
assert(i0.spo2 >= 83 && i0.spo2 <= 87 && i0.fr === 34 && i0.co2 === null, JSON.stringify(i0));
const k = recorrer(I, 'examen', 12, 4);
assert(simVitales(k).fr === 0 && simVitales(k).spo2 >= 94, 'bien oxigenada al empezar la apnea');
correr(k, 80);
const bajo = simVitales(k).spo2;
assert(bajo < 90, 'en apnea debe desaturarse');
assert(simTool(k, 'bolsa').libre && !k.errores.length);
assert(simVitales(k).spo2 > bajo + 5, 'la bolsa sube la saturación');
correr(k, 200);
assert.strictEqual(k.fin, 'paro');
const guiada = recorrer(I, 'guiado', 5, 4);
for (let n = 0; n < 20; n++) simTool(guiada, 'cinta');
correr(guiada, 900);
assert.strictEqual(guiada.fin, null, 'en guiado nunca hay paro');
const lista = recorrer(I, 'guiado', 5);
correr(lista, 30);
assert(simVitales(lista).spo2 >= 95 && simVitales(lista).co2 >= 35, 'al final oxigena y marca CO₂');

/* Archivos: guardados para usar sin conexión y con todos los sitios dibujados */
const lee = (a) => fs.readFileSync(path.join(__dirname, '..', a), 'utf8');
const sw = lee('service-worker.js');
for (const a of ['js/simulador-datos.js', 'js/simulador-3d.js', 'js/simulador-cuerpo.js', 'vendor/three/three.min.mjs']) assert(sw.includes(`"./${a}"`), `${a} no se guarda sin conexión`);
for (const c of Object.values(SIM_CASOS)) {
    const archivo = `js/simulador-${c.id}.js`, escena = lee(archivo);
    assert(sw.includes(`"./${archivo}"`), `${archivo} no se guarda sin conexión`);
    for (const p of c.pasos) {
        assert(new RegExp(`\\b${p.vista}: `).test(escena), `falta la vista ${p.vista}`);
        if (p.tool && p.puntos !== 0 && p.ops.length > 1) for (const o of p.ops) assert(new RegExp(`\\b${o[0]}(: | = )`).test(escena), `falta el punto ${o[0]}`);
    }
}

console.log(`OK: ${Object.values(SIM_CASOS).map((c) => `${c.id} (${c.pasos.length} pasos)`).join(', ')}`);
