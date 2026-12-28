/* Comprueba los pasos y el paciente simulado de los simuladores 3D. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { SIM_CASOS, SIM_TORAX: S, SIM_INTUBACION: I, SIM_PARO: R, SIM_PARTO: B, SIM_NEONATAL: N, SIM_TRAUMA: A, SIM_SUTURA: H, SIM_INFARTO: C, SIM_SERPIENTE: O, SIM_ECLAMPSIA: L, SIM_QUEMADURA: Q, SIM_ANAFILAXIA: X, SIM_ASMA: Z, simCompas, simNuevo, simVitales, simTiempo, simTool, simElige, simNota } = require('../js/simulador-datos.js');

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

/* Paro: el monitor sigue al ritmo, las compresiones cuentan solo entre 100 y 120 y sin ellas no se recupera */
const r0 = simVitales(simNuevo('examen', R));
assert(r0.ritmo === 'fv' && r0.pas === null && r0.rcp === 0);
for (const [fpm, ok] of [[99, false], [100, true], [120, true], [121, false]]) assert.strictEqual(simCompas(recorrer(R, 'examen', 1, 2), fpm).ok, ok, `${fpm} por minuto`);
const c2 = recorrer(R, 'examen', 1, 2);
simCompas(c2, 80);
assert(simCompas(c2, 140).ok && c2.errores.length === 2 && c2.paso === 3, 'a la segunda sigue, con los errores anotados');
assert.strictEqual(simCompas(c2, 110), null, 'fuera de su paso no cuenta');
const en = (n) => simVitales(recorrer(R, 'examen', 1, R.pasos.findIndex((p) => p.id === n)));
assert(en('parches').rcp === 110 && en('leer').rcp === 0 && en('adrenalina').rcp === 110);
assert(en('aesp').ritmo === 'aesp' && en('aesp').co2 < 20 && en('volver').co2 > 35 && en('volver').rcp === 110 && en('cuidar').rcp === 0);
const solo = simNuevo('examen', R);
correr(solo, 200);
assert.strictEqual(solo.fin, 'paro');
const larga = recorrer(R, 'guiado', 1, 6);
correr(larga, 900);
assert.strictEqual(larga.fin, null);
const viva = recorrer(R, 'examen', 5);
assert(simVitales(viva).pas >= 90 && simVitales(viva).ritmo === 'st');

/* Parto: sangra si el útero no se contrae, el paquete lo detiene y adelantarse dentro del paquete no es error */
const hasta = (id, modo = 'examen') => recorrer(B, modo, 1, B.pasos.findIndex((p) => p.id === id));
assert.strictEqual(simVitales(simNuevo('examen', B)).extra[0], 'Bebé');
const p0 = hasta('medir');
correr(p0, 6);
const pv = simVitales(p0);
assert(p0.sangre >= 300 && p0.sangre < 500 && pv.fc > 100 && pv.extra[2], 'al medir cumple el criterio por signos vitales: ' + JSON.stringify(pv));
const p1 = hasta('masaje');
assert(simTool(p1, 'sonda').libre && !p1.errores.length);
simElige(p1, 'masaje'); simTool(p1, 'manos'); simElige(p1, 'masaje');
assert(simTool(p1, 'manos').libre && !p1.errores.length, 'repetir una medida del paquete no es error');
assert.strictEqual(simTool(p1, 'pinza').ok, false);
correr(p0, 600);
assert.strictEqual(p0.fin, 'paro');
const p2 = hasta('masaje', 'guiado');
correr(p2, 900);
assert(p2.fin === null && p2.sangre <= 850);
const p3 = recorrer(B, 'examen', 6), s3 = p3.sangre;
correr(p3, 60);
assert(p3.sangre === s3 && simVitales(p3).pas >= 100 && simVitales(p3).fc < 115 && p3.tono === 1, JSON.stringify(simVitales(p3)));

/* Recién nacido: sin ventilar se agota, el monitor aparece con el sensor y cada ritmo tiene su rango */
const alPaso = (id, modo = 'examen') => recorrer(N, modo, 5, N.pasos.findIndex((p) => p.id === id));
const n0 = simVitales(simNuevo('examen', N));
assert(n0.fc === null && n0.spo2 === null && n0.sinMonitor && n0.pa[1] === '0:05', JSON.stringify(n0));
const nn = simNuevo('examen', N);
correr(nn, 210);
assert.strictEqual(nn.fin, 'paro', 'sin ventilar no se recupera');
for (const [id, fpm, ok] of [['ritmo', 29, false], ['ritmo', 45, true], ['ritmo', 61, false], ['tresuno', 104, false], ['tresuno', 120, true], ['tresuno', 136, false]]) assert.strictEqual(simCompas(alPaso(id), fpm).ok, ok, id + ' ' + fpm);
const fcEn = (id) => { const e = alPaso(id); correr(e, 5); return simVitales(e); };
assert(fcEn('via').fc < 60 && fcEn('acceso').fc < 60 && fcEn('suspender').fc >= 60 && fcEn('suspender').fc < 100, 'la frecuencia acompaña cada decisión');
const n5 = fcEn('oxigeno');
assert(n5.fc > 100 && n5.spo2 === 97 && n5.pa[1] === '5:00', JSON.stringify(n5));
const nf = recorrer(N, 'examen', 5);
correr(nf, 10);
assert(simVitales(nf).fr > 0 && simVitales(nf).spo2 >= 85 && simVitales(nf).spo2 <= 95);

/* Trauma: sin detener el sangrado hay paro; el torniquete lo frena y la presión llega a la meta de 80 a 90 */
const a0 = simVitales(simNuevo('examen', A));
assert(a0.pas < 90 && a0.fc > 120 && a0.spo2 < 90, JSON.stringify(a0));
const an = simNuevo('examen', A);
correr(an, 200);
assert.strictEqual(an.fin, 'paro', 'sin comprimir se desangra');
const pierde = (n) => { const e = recorrer(A, 'examen', 1, n), s = e.sangre; correr(e, 10); return e.sangre - s; };
assert(pierde(0) > pierde(1) && pierde(1) > pierde(2) && pierde(2) > pierde(10), 'cada medida reduce el sangrado');
const enA = (id) => { const e = recorrer(A, 'examen', 3, A.pasos.findIndex((p) => p.id === id)); correr(e, 8); return simVitales(e); };
assert(enA('tension').spo2 < enA('aposito').spo2 && enA('tension').pas < enA('accesos').pas, 'el apósito tapado lo empeora');
assert(enA('tranexamico').pas >= 80 && enA('tranexamico').pas <= 90, 'hipotensión permisiva');
const ag = simNuevo('guiado', A);
correr(ag, 900);
assert.strictEqual(ag.fin, null, 'en guiado nunca hay paro');

/* Sutura: la dosis es la correcta, la anestesia quita el dolor, los errores lo suben y nunca hay paro */
const op = (id, k) => H.pasos.find((p) => p.id === id).ops.find((o) => o[0] === k), peso = Number(H.caso.match(/(\d+) kg/)[1]);
assert.strictEqual(parseInt(op('dosis', 'trece')[1], 10), Math.floor(Math.min(4.5 * peso, 300) / 20));
assert.strictEqual(op('lavar', 'presion2')[1].startsWith(`${5 * 50} a ${5 * 100} mL`), true, '50 a 100 mL por centímetro');
const h0 = simNuevo('examen', H);
correr(h0, 5);
simElige(Object.assign(h0, { tool: 'gasas' }), 'pinzar');
assert(h0.dolor === 8 && simVitales(h0).extra[1] === '8/10' && simVitales(h0).pas >= 90);
correr(h0, 900);
assert.strictEqual(h0.fin, null);
const h1 = recorrer(H, 'examen', 5, H.pasos.findIndex((p) => p.id === 'lavar'));
correr(h1, 6);
assert.strictEqual(simVitales(h1).extra[1], '0/10');

/* Infarto: dosis por peso, la nitroglicerina baja la presión, fibrila si no se descarga y el ST baja más de la mitad */
const opC = (id) => C.pasos.find((p) => p.id === id).ops.find((o) => o[2])[1], kg = Number(C.caso.match(/(\d+) kg/)[1]);
assert.strictEqual(parseInt(opC('tnk'), 10), [30, 35, 40, 45, 50][Math.max(0, Math.min(4, Math.floor(kg / 10) - 5))]);
assert(opC('anti').includes(`30 mg IV, más ${kg} mg`));
const hastaC = (id, modo = 'examen') => recorrer(C, modo, 3, C.pasos.findIndex((p) => p.id === id));
const cn = hastaC('evitar'), pas0 = simVitales(cn).pas;
simElige(cn, 'nitro');
assert(pas0 < 100 && simVitales(cn).pas <= pas0 - 20, 'los nitratos le bajan la presión');
const cf = hastaC('choque');
assert.strictEqual(simVitales(cf).ritmo, 'fv');
correr(cf, 90);
assert.strictEqual(cf.fin, 'paro', 'sin descarga no sobrevive');
const cr = hastaC('control');
correr(cr, 6);
assert(cr.st <= .5 && simVitales(cr).ritmo === 'normal' && simVitales(cr).pas > 100, 'la arteria se abrió');
const cg = simNuevo('guiado', C);
correr(cg, 900);
assert.strictEqual(cg.fin, null);

/* Serpiente: dosis del INS, reacción al suero y daño si no se trata */
const opO = (id) => O.pasos.find((p) => p.id === id).ops.find((o) => o[2])[1], hastaO = (id, modo = 'examen') => recorrer(O, modo, 3, O.pasos.findIndex((p) => p.id === id));
assert(opO('dosis') === '4 frascos' && opO('control') === 'Dar 2 frascos más');
assert.strictEqual(parseFloat(opO('reaccion').match(/([\d,]+) mg/)[1].replace(',', '.')), Math.min(.5, Number(O.caso.match(/(\d+) kg/)[1]) * .01));
const or = hastaO('reaccion');
assert(simVitales(or).pas > 100);
correr(or, 8);
assert(simVitales(or).pas < 90 && simVitales(or).spo2 < 90 && or.ronchas === 1, 'el suero da anafilaxia');
correr(or, 110);
assert.strictEqual(or.fin, 'paro', 'sin adrenalina no sobrevive');
const om = hastaO('tension');
correr(om, 15);
assert(simVitales(om).pas > 110 && !om.ronchas);
const og = simNuevo('guiado', O);
correr(og, 1200);
assert.strictEqual(og.fin, null);
for (const p of O.pasos) for (const f of p.foto || []) assert(O.fotos[f]);
for (const f of Object.values(O.fotos)) assert(f.veneno ? ['Botrópico', 'Laquésico', 'Crotálico', 'Elapídico'].includes(f.tipo) : !f.tipo, `${f.n}: tipo de accidente`);

/* Eclampsia: preparación de la Resolución 3280, intoxicación por magnesio y daño si no se trata */
const opL = (id) => L.pasos.find((p) => p.id === id).ops.find((o) => o[2])[1], hastaL = (id, modo = 'examen') => recorrer(L, modo, 3, L.pasos.findIndex((p) => p.id === id));
assert(/^4 g: 2 ampollas en 150 mL .* 10 a 15 minutos$/.test(opL('carga')) && /^4 ampollas en 500 mL .* 67 mL por hora$/.test(opL('goteo')));
assert.strictEqual(Math.round(67 * 8 / 540), 1, '4 ampollas de 2 g y 10 mL en 500 mL dan 1 g por hora');
assert(opL('liquidos').includes(`${L.caso.match(/(\d+) kg/)[1]} mL por hora`), '1 mL por kilo por hora');
const l0 = simVitales(simNuevo('examen', L));
assert(l0.pas >= 160 && l0.pad >= 110 && l0.spo2 < 90);
const lp = hastaL('laboratorio');
correr(lp, 10);
assert(simVitales(lp).pas >= 140 && simVitales(lp).pas <= 150 && simVitales(lp).pad >= 90 && simVitales(lp).pad <= 100, 'meta de presión');
const lt = hastaL('toxica');
correr(lt, 8);
assert(simVitales(lt).fr < 12 && lt.mg === 1 && simVitales(lt).extra[2], 'el magnesio se acumula');
correr(lt, 200);
assert.strictEqual(lt.fin, 'paro', 'sin parar el magnesio no sobrevive');
const lr = hastaL('remitir');
correr(lr, 10);
assert(simVitales(lr).fr === 16 && !lr.mg);
const lg = simNuevo('guiado', L);
correr(lg, 1200);
assert.strictEqual(lg.fin, null);

/* Quemadura: 2 mL por kilo y por porcentaje, la mitad en las 8 horas desde la quemadura, orina, frío y mano sin circulación */
const opQ = (id) => Q.pasos.find((p) => p.id === id).ops.find((o) => o[2])[1], hastaQ = (id, modo = 'examen') => recorrer(Q, modo, 3, Q.pasos.findIndex((p) => p.id === id));
const kgQ = Number(Q.caso.match(/(\d+) kg/)[1]), sctq = parseInt(opQ('cuanto'), 10), dia = 2 * kgQ * sctq, gotQ = dia / 2 / 7;
assert(sctq === 18 + 9 && dia === 3780 && gotQ === 270 && /una hora/.test(Q.caso));
assert(opQ('liquidos').includes(`${gotQ} mL por hora`) && Q.pasos.find((p) => p.id === 'liquidos').pide.includes('3.780 mL'));
assert(opQ('orina').includes(`de ${gotQ} a ${gotQ * 4 / 3} mL`) && Q.pasos.find((p) => p.id === 'orina').guia.includes(`aquí, ${kgQ / 2}.`));
const q0 = simNuevo('examen', Q);
assert.strictEqual(simVitales(q0).spo2, 98, 'el monóxido engaña al sensor');
correr(q0, 400);
assert.strictEqual(q0.fin, 'paro', 'sin vía aérea no sobrevive');
const qf = hastaQ('frio');
correr(qf, 20);
assert(simVitales(qf).extra[2] && qf.temp < 35);
const qm = hastaQ('fondo');
correr(qm, 8);
assert(simVitales(qm).extra[0] === 'Mano' && simVitales(qm).extra[1] === '86%');
const qc = hastaQ('cubrir');
correr(qc, 8);
assert(simVitales(qc).extra[1] === '97%' && !simVitales(qc).extra[2]);
const qg = simNuevo('guiado', Q);
correr(qg, 1200);
assert.strictEqual(qg.fin, null);

/* Anafilaxia: adrenalina en el músculo, infusión por peso, exceso de adrenalina y bronquio que se abre */
const opX = (id) => X.pasos.find((p) => p.id === id).ops.find((o) => o[2])[1], hastaX = (id, modo = 'examen') => recorrer(X, modo, 3, X.pasos.findIndex((p) => p.id === id));
const kgX = Number(X.caso.match(/(\d+) kg/)[1]);
assert(Math.min(.5, kgX * .01) === .5 && /0,5 mg en el músculo/.test(opX('adrenalina')) && /0,5 mg en el músculo/.test(opX('segunda')));
assert(opX('goteo').includes(`a ${kgX * .5} mL por hora`), '0,5 mL por kilo por hora');
const x0 = simNuevo('examen', X);
correr(x0, 200);
assert.strictEqual(x0.fin, 'paro', 'sin adrenalina no sobrevive');
const xe = hastaX('exceso');
correr(xe, 12);
assert(simVitales(xe).pas > 170 && simVitales(xe).fc > 140 && xe.cierre < .2, 'exceso de adrenalina');
const xf = hastaX('remitir');
correr(xf, 25);
assert(simVitales(xf).pas === 122 && simVitales(xf).spo2 === 97 && simVitales(xf).fc < 100);
const xg = simNuevo('guiado', X);
correr(xg, 1200);
assert.strictEqual(xg.fin, null);

/* Asma: dosis por peso, agotamiento, caída de presión por aire atrapado y cómo se recupera */
const opZ = (id) => Z.pasos.find((p) => p.id === id).ops.find((o) => o[2])[1], hastaZ = (id, modo = 'examen') => recorrer(Z, modo, 3, Z.pasos.findIndex((p) => p.id === id));
const kgZ = Number(Z.caso.match(/(\d+) kg/)[1]);
assert.strictEqual(opZ('farmacos'), `Ketamina ${kgZ} mg y rocuronio ${Math.round(kgZ * 1.2)} mg`);
assert(/300 mL por hora/.test(Z.pasos.find((p) => p.id === 'magnesio').ops[0][3]) && 100 / 20 * 60 === 300);
const z0 = simNuevo('examen', Z);
correr(z0, 200);
assert.strictEqual(z0.fin, 'paro', 'sin nebulizar no sobrevive');
const zs = hastaZ('silencio');
correr(zs, 15);
assert(simVitales(zs).fr === 14 && simVitales(zs).spo2 < 91 && zs.atrapa > .9, 'se agota y atrapa aire');
const zc = hastaZ('co2');
correr(zc, 20);
assert(simVitales(zc).fr === 12 && simVitales(zc).pas > 100 && simVitales(zc).spo2 === 95);
const zd = hastaZ('desconectar');
correr(zd, 15);
assert(simVitales(zd).pas === 64 && zd.atrapa > .9, 'el aire atrapado tumba la presión');
const zf = hastaZ('remitir');
correr(zf, 20);
assert(simVitales(zf).pas === 110 && simVitales(zf).spo2 === 95 && zf.atrapa < .3);
const zg = simNuevo('guiado', Z);
correr(zg, 1200);
assert.strictEqual(zg.fin, null);

/* Archivos: guardados para usar sin conexión y con todos los sitios dibujados */
const lee = (a) => fs.readFileSync(path.join(__dirname, '..', a), 'utf8');
const sw = lee('service-worker.js');
/* Todos los casos se abren desde el módulo Simulador 3D y ninguno desde Estudio */
const html = lee('index.html'), modulo = html.slice(html.indexOf('id="tab-simulador"'), html.indexOf('id="tab-estudio"'));
for (const id of Object.keys(SIM_CASOS)) assert(modulo.includes(id === 'torax' ? 'simuladorAbrir(this)' : `simuladorAbrir(this, '${id}')`), `${id} no está en el módulo Simulador 3D`);
assert.strictEqual(html.split('simuladorAbrir(').length - 1, Object.keys(SIM_CASOS).length);
for (const a of ['js/simulador-datos.js', 'js/simulador-3d.js', 'js/simulador-cuerpo.js', 'vendor/three/three.min.mjs']) assert(sw.includes(`"./${a}"`), `${a} no se guarda sin conexión`);
for (const f of Object.keys(O.fotos)) assert(sw.includes(`"./assets/serpientes/${f}.jpg"`) && fs.existsSync(path.join(__dirname, '..', 'assets/serpientes', `${f}.jpg`)), `falta la foto ${f}`);
for (const c of Object.values(SIM_CASOS)) {
    const archivo = `js/simulador-${c.id}.js`, escena = lee(archivo);
    assert(sw.includes(`"./${archivo}"`), `${archivo} no se guarda sin conexión`);
    for (const p of c.pasos) {
        assert(new RegExp(`\\b${p.vista}: `).test(escena), `falta la vista ${p.vista}`);
        if (p.tool && p.puntos !== 0 && p.ops.length > 1) for (const o of p.ops) assert(new RegExp(`\\b${o[0]}(: | = )`).test(escena), `falta el punto ${o[0]}`);
    }
}

console.log(`OK: ${Object.values(SIM_CASOS).map((c) => `${c.id} (${c.pasos.length} pasos)`).join(', ')}`);
