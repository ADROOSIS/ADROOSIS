/*
 * Escena 3D del simulador de asma: el paciente sentado que hunde el cuello, el bronquio por dentro, los alvéolos con aire atrapado y la curva del ventilador.
 * Los pasos y el paciente simulado están en js/simulador-datos.js; la ventana, en js/simulador-3d.js.
 */
import { T, V, mezcla, suave, sdCuerpo, gradiente, enPiel, yEspacio, mat, METAL, pieza, grupo, tuboPor, parche, crearMundo, cateter, jeringa, numero, crearBomba, crearBronquio, moverBronquio, crearVaso, crearVia } from './simulador-cuerpo.js';
import { anima, entraSale, irA } from './simulador-3d.js';

let E = null;

const VISTAS = {
    general: { t: [0, -.25, .5], d: [-.85, .22, .8], r: 11, eje: 1, mundo: 1 },
    pecho: { t: [0, 1.0, .4], d: [-.25, -.45, 1], r: 6, eje: .8 },
    cara: { t: [0, 1.85, .5], d: [-.4, -.35, 1], r: 5, eje: .75 },
    vena: { t: [1.25, -.4, .2], d: [.5, -.35, 1], r: 4.2, eje: .8 },
    muneca: { t: [1.35, -.85, .3], d: [.5, -.35, 1], r: 4, eje: .8 },
    bronquio: { t: [0, 0, 0], d: [.1, .06, 1], r: 8.2, eje: 0, zona: 'bronquio' },
    alveolos: { t: [0, .35, 0], d: [.12, .1, 1], r: 9.6, eje: 0, zona: 'alveolos' },
    ventilador: { t: [0, 0, 0], d: [.1, .08, 1], r: 8.6, eje: 0, zona: 'ventilador' },
    bomba: { t: [.1, .85, 0], d: [.12, .1, 1], r: 10.2, eje: 0, zona: 'bomba' }
};
const ROTULOS = {
    bronquio: [['Músculo apretado', 0, 1.95], ['Pared hinchada y moco', 0, -1.95]],
    get alveolos() { const salio = window.simHecho(E.st, 'desconectar'); return [[salio ? 'Bronquiolo todavía estrecho' : 'Bronquiolo cerrado', 0, 2.75], [salio ? 'El aire ya salió' : 'Aire atrapado en los alvéolos', 0, -2.15]]; },
    get ventilador() { return [['Volumen en cada respiración', 0, 1.62], [window.simHecho(E.st, 'frecuencia') ? 'La curva llega abajo' : 'Naranja: aire que no salió', 0, -.62], ['Respiraciones por minuto', 0, -1.72]]; },
    get bomba() { return [[window.simHecho(E.st, 'magnesio') ? 'Magnesio: 2 g en 100 mL' : 'Solución salina', 0, 3.05], ['mL por hora', -.35, -.78]]; }
};
const espera = (s) => anima(s, () => {});
const lim = (u) => Math.max(0, Math.min(1, u));
const azar = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

/* ---------- Alvéolos: bronquiolo con su músculo y un racimo que se infla ---------- */

function crearAlveolos() {
    const zona = new T.Group(), pared = mat(0xe58f86, { transparent: true, opacity: .55, roughness: .35, depthWrite: false }), musculo = mat(0x9b2c2c, { roughness: .55 });
    const anillos = Array.from({ length: 14 }, (_, i) => { const o = pieza(new T.TorusGeometry(.42, .13, 12, 36).rotateX(Math.PI / 2), pared, 0, 2.5 - i * .15, 0); o.castShadow = false; zona.add(o); return o; });
    const fajas = [2, 4, 6, 8, 10].map((i) => { const o = pieza(new T.TorusGeometry(.56, .06, 10, 40).rotateX(Math.PI / 2), musculo, 0, 2.5 - i * .15, 0); o.userData.i = i; o.rotation.z = .1 * (i % 4 ? 1 : -1); zona.add(o); return o; });
    const racimo = new T.Group(), saco = mat(0xf2a49b, { transparent: true, opacity: .42, roughness: .2, depthWrite: false }), roja = mat(0xc62828, { roughness: .4 }), azul = mat(0x3b5bb5, { roughness: .4 });
    racimo.position.y = -.62;
    /* Sacos repartidos sobre una esfera, con sus capilares */
    for (let i = 0; i < 20; i++) {
        const y = 1 - 2 * (i + .5) / 20, r = Math.sqrt(1 - y * y), a = i * 2.4, n = V(Math.cos(a) * r, y, Math.sin(a) * r);
        const o = pieza(new T.SphereGeometry(.44 + .06 * azar(i), 24, 18), saco, n.x * .72, n.y * .66, n.z * .72); o.castShadow = false; racimo.add(o);
        if (n.z > -.1) { const c = tuboPor([-1, -.4, .3, 1].map((k) => n.clone().add(V(k * .42, .16 * Math.sin(k * 3 + i), 0)).normalize().multiply(V(1.13, 1.08, 1.13))), .022, i % 2 ? azul : roja, 14); racimo.add(c); }
    }
    const aire = Array.from({ length: 60 }, (_, i) => { const o = pieza(new T.SphereGeometry(.05, 8, 6), mat(0x9fd8ea, { transparent: true, opacity: .95, emissive: 0x7dd3fc, emissiveIntensity: .8 })), y = 1 - 2 * azar(i + 5), a = i * 2.4, r = Math.sqrt(1 - y * y), k = .95 * Math.cbrt(azar(i + 40)); o.userData.n = V(Math.cos(a) * r * k, y * k, Math.sin(a) * r * k); o.castShadow = false; zona.add(o); return o; });
    zona.add(racimo); zona.position.set(100, 0, 0);
    return { alveolos: zona, anillos, fajas, racimo, burbujas: aire };
}

/* ---------- Ventilador: volumen contra tiempo ---------- */

const N = 110, VENTANA = 10, INSP = .85, TAU = 1.5; // barras, segundos en pantalla, inspiración y lo que tarda en vaciarse
/* Volumen t segundos después de empezar una respiración, y lo que queda atrapado, en volúmenes corrientes */
export function volumen(fr, t) {
    const T0 = 60 / fr, q = Math.exp(-(T0 - INSP) / TAU), base = q / (1 - q), k = ((t % T0) + T0) % T0;
    return { base, v: k < INSP ? base + k / INSP : (base + 1) * Math.exp(-(k - INSP) / TAU) };
}
function crearVentilador() {
    const zona = new T.Group(), luz = (c) => new T.MeshBasicMaterial({ color: c }), azul = luz(0x38bdf8), naranja = luz(0xf59e0b), ancho = 3.7 / N;
    zona.add(pieza(new T.BoxGeometry(4.5, 3.9, .7), mat(0xdbe4e8, { roughness: .5 }), 0, -.1, -.4), pieza(new T.BoxGeometry(4.1, 2.35, .06), mat(0x06141c, { roughness: .4 }), 0, .55, -.04), pieza(new T.BoxGeometry(1.5, .78, .06), mat(0x06141c, { roughness: .4 }), 0, -1.22, -.04));
    [-1.55, 1.55].forEach((x) => { const k = pieza(new T.CylinderGeometry(.24, .27, .2, 28).rotateX(Math.PI / 2), mat(0x475569, { roughness: .5 }), x, -1.2, .05); zona.add(k, pieza(new T.BoxGeometry(.04, .2, .02), luz(0xe2e8f0), x, -1.12, .16)); });
    const barras = Array.from({ length: N }, (_, i) => [azul, naranja].map((m) => { const o = pieza(new T.BoxGeometry(ancho * 1.02, 1, .01), m, -1.85 + (i + .5) * ancho, 0, m === azul ? .01 : .02); o.castShadow = false; zona.add(o); return o; }));
    const cifra = numero(2, .5); cifra.position.set(0, -1.22, .01); zona.add(cifra);
    zona.position.set(190, 0, 0);
    return { ventilador: zona, barras, cifra };
}

/* ---------- Escena ---------- */

export function crear() {
    const m = crearMundo(), { esc, pac, cara, cuerpo, enCara, plastico } = m;
    /* Labios que se ponen morados y sudor en la frente */
    const labio = mat(0xa8483f, { roughness: .4 }); cara.add(...[2.098, 2.052].map((y) => tuboPor([-.13, -.07, 0, .07, .13].map((x) => enCara(x, y)), .026, labio, 16)));
    const gotas = mat(0xe8f8ff, { transparent: true, opacity: .75, roughness: .05 });
    for (let i = 0; i < 16; i++) { const p = enCara(-.27 + .54 * azar(i + 2), 2.42 + .1 * azar(i + 30)), o = pieza(new T.SphereGeometry(.011 + .008 * azar(i), 10, 8), gotas, p.x, p.y, p.z); o.castShadow = false; cara.add(o); }
    /* Músculos del cuello que se marcan, y piel que se hunde sobre las clavículas y entre las costillas */
    const cordones = grupo(...[-1, 1].map((l) => tuboPor([[.27, 1.98], [.22, 1.8], [.15, 1.6], [.09, 1.4], [.05, 1.25]].map(([x, y]) => enCara(l * x, y).add(V(0, 0, -.035))), .045, m.pielBrazo, 30)));
    pac.add(cordones);
    /* Sombra que se desvanece hacia el borde: fn da la intensidad de cada vértice */
    const difusa = (o, fn) => { const n = o.geometry.attributes.position.count, c = new Float32Array(n * 4).fill(1); for (let i = 0; i < n; i++) c[i * 4 + 3] = fn(i); o.geometry.setAttribute('color', new T.BufferAttribute(c, 4)); o.castShadow = false; return o; };
    const sombra = mat(0x4a1f14, { vertexColors: true, transparent: true, opacity: 0, depthWrite: false, roughness: .9, side: T.DoubleSide }), hueco = (x, y, rx, ry) => { const p = enCara(x, y), o = pieza(new T.SphereGeometry(1, 24, 14), sombra, p.x, p.y, p.z); o.scale.set(rx, ry, .012); o.quaternion.setFromUnitVectors(V(0, 0, 1), gradiente(sdCuerpo, p)); const g = o.geometry.attributes.position; return difusa(o, (i) => g.getZ(i) > 0 ? Math.max(0, 1 - g.getX(i) ** 2 - g.getY(i) ** 2) : 0); };
    const huecos = grupo(hueco(0, 1.27, .11, .09), ...[-1, 1].map((l) => hueco(l * .38, 1.3, .25, .085)), ...[-1, 1].flatMap((l) => [5, 6, 7].map((i) => { const y = (a) => yEspacio(i, a), o = parche((u, v) => { const a = 118 + 38 * u; return [y(a) + (v - .5) * .12, a, l]; }, .008, sombra); return difusa(o, (i) => Math.sin(Math.PI * (i % 17) / 16) * Math.sin(Math.PI * Math.floor(i / 17) / 16) ** 2); })));
    cuerpo.add(huecos);

    const vaso = crearVaso(plastico), { via, bvm, sujeta } = crearVia(enCara), canula = tuboPor([-.39, -.3, -.18, -.06, .06, .18, .3, .39].map((x) => enCara(x, 2.165 + .5 * x * x).add(V(0, 0, .012))), .014, mat(0xbfeaf2, { roughness: .2 }), 40);
    cara.add(vaso, via, sujeta, canula);
    /* Mangueras y ventilador al lado de la cama */
    const manga = mat(0xbfeaf2, { transparent: true, opacity: .8, roughness: .3 }), equipo = grupo(tuboPor([V(-.3, 2.075, 1.22), V(-.7, 2.2, 1.3), V(-1.3, 2.3, .9), V(-2.1, 2.1, .7)], .045, manga), tuboPor([V(-.3, 2.02, 1.2), V(-.7, 2.05, 1.2), V(-1.3, 2.1, .75), V(-2.1, 1.95, .5)], .045, manga),
        pieza(new T.BoxGeometry(.8, .7, .9), mat(0xdbe4e8, { roughness: .5 }), -2.5, 2.05, .6), pieza(new T.BoxGeometry(.62, .02, .42), new T.MeshBasicMaterial({ color: 0x0e7490 }), -2.5, 1.69, .72), pieza(new T.BoxGeometry(.12, .12, 2.6), METAL, -2.5, 2.1, -1.1));
    pac.add(equipo);

    const n0 = pac.children.length, vena = cateter(pac, plastico), cat = pac.children.slice(n0);
    const inst = { ketamina: jeringa(plastico, 0xfde68a), rocuronio: jeringa(plastico, 0xfca5a5), sangre: jeringa(plastico, 0x991b1b) };
    esc.add(...Object.values(inst));
    const pulso = (() => { let z = 1; for (let i = 0; i < 60; i++) { const d = sdCuerpo(1.4, -1.0, z); if (d < .001) break; z -= d * .8; } const p = V(1.4, -1.0, z); return { p, n: gradiente(sdCuerpo, p) }; })();

    const { zona, ...bomba } = crearBomba(), bronquio = crearBronquio(), alveolos = crearAlveolos(), ventilador = crearVentilador();
    zona.position.set(160, 0, 0);
    esc.add(zona, bronquio.bronquio, alveolos.alveolos, ventilador.ventilador);
    E = { ...m, ...bomba, ...bronquio, ...alveolos, ...ventilador, P: {}, labio, cordones, sombra, vaso, via, bvm, sujeta, canula, equipo, vena, cat, pulso, inst, zonas: { bronquio: bronquio.bronquio, alveolos: alveolos.alveolos, ventilador: ventilador.ventilador, bomba: zona }, VISTAS, ACCIONES, ROTULOS, reponer, cuadro, alVerDentro: () => {}, zBoca: via.position.z, acuesta: 0, fr: 28, suelta: 0, st: null };
    return E;
}

/* 0: sentada. 1: medio acostada, con el tubo. */
const CADERA = V(0, -1.25, -.35);
function posicion(u) {
    E.pac.rotation.x = mezcla(-38, -62, u) * Math.PI / 180;
    E.manta.rotation.x = mezcla(-.32, -.08, u);
    E.manta.position.copy(CADERA).sub(CADERA.clone().applyQuaternion(E.manta.quaternion));
}
function reponer() {
    E.acuesta = 0; E.fr = 28; E.suelta = 0; posicion(0);
    for (const k of ['mascara', 'bolsa', 'vaso', 'canula', 'via', 'sujeta', 'equipo']) E[k].visible = false;
    E.bvm.visible = true;
    E.cat.forEach((o) => { o.visible = false; });
}

const ACCIONES = {
    gravedad: () => espera(.4),
    async oxigeno() { E.canula.visible = true; await espera(2); },
    async nebulizar() {
        E.canula.visible = false; E.mascara.visible = E.vaso.visible = true;
        await anima(1, (u) => { E.mascara.position.z = mezcla(1.4, .4, suave(u)); E.vaso.position.z = mezcla(1.62, .62, suave(u)); });
        await espera(3);
    },
    corticoide: () => espera(1.2),
    async via() { E.cat.forEach((o) => { o.visible = true; }); await espera(1.3); },
    magnesio: () => espera(2.4),
    silencio: () => espera(.8),
    gases: () => entraSale(E.inst.sangre, E.pulso, .04, 1.4),
    neumotorax: () => espera(1.2),
    decidir: () => espera(.6),
    async farmacos() {
        await entraSale(E.inst.ketamina, E.vena, .16, .9);
        await entraSale(E.inst.rocuronio, E.vena, .16, .9);
        irA('cara'); E.mascara.visible = E.vaso.visible = false;
        await anima(1.4, (u) => { E.acuesta = suave(u); });
        E.via.visible = true;
        await anima(1.6, (u) => { E.via.position.z = E.zBoca + mezcla(1.1, 0, suave(u)); });
        E.sujeta.visible = true;
        await espera(1.6);
        E.bvm.visible = false; E.equipo.visible = true;
        await espera(.9);
    },
    async frecuencia() { await anima(2, (u) => { E.fr = Math.round(mezcla(28, 12, suave(u))); }); await espera(3.5); },
    co2: async () => { E.equipo.visible = false; E.bvm.visible = true; await espera(.8); },
    async desconectar() { await anima(5.5, (u) => { E.suelta = u < 1 ? 1 : 0; }); E.bvm.visible = false; E.equipo.visible = true; },
    remitir: () => espera(.8)
};

const LABIOS = [new T.Color(0xa8483f), new T.Color(0x54406b)];
function cuadro({ st, s, dt, reloj }) {
    const hecho = (k) => window.simHecho(st, k);
    E.st = st;
    posicion(E.acuesta);
    E.labio.color.copy(LABIOS[0]).lerp(LABIOS[1], lim((94 - st.spo2) / 9));
    /* Al tomar aire se marcan los músculos y se hunde la piel */
    const jala = st.esfuerzo * lim(.5 + .5 * s);
    E.cordones.position.z = mezcla(-.05, .03, jala); E.sombra.opacity = .08 * st.esfuerzo + .62 * jala;
    E.bvm.scale.set(1, 1 - .13 * (1 + s), 1 - .13 * (1 + s));
    moverBronquio(E, st.cierre, s, dt);

    /* Alvéolos: el aire se acumula y, al soltar el tubo, sale en chorro */
    const angosto = (i) => mezcla(1, mezcla(.92, .2, st.cierre), Math.sin(Math.PI * lim((i - 1) / 11)));
    E.anillos.forEach((o, i) => { const k = angosto(i); o.scale.set(k, 1, k); });
    E.fajas.forEach((o) => { const k = angosto(o.userData.i) * .96 + .06; o.scale.set(k, 1, k); });
    const grande = mezcla(.72, 1.2, st.atrapa) + .025 * s * (1 - st.atrapa * .7);
    E.racimo.scale.setScalar(grande); E.racimo.position.y = .62 - 1.24 * grande;
    const dentro = 60 * mezcla(.3, .9, st.atrapa), sale = E.suelta ? 22 : 4;
    E.burbujas.forEach((o, i) => {
        if (i >= 60 - sale) { // las que pasan por el bronquiolo
            const f = (reloj * (E.suelta ? 1.1 : .16) + i / sale) % 1, a = i * 2.4, r = .22 * angosto((1 - f) * 13);
            o.visible = true; o.position.set(Math.cos(a) * r, mezcla(.3, E.suelta ? 3.1 : 2.5, f), Math.sin(a) * r);
        } else { o.visible = i < dentro; o.position.copy(o.userData.n).multiplyScalar(grande * 1.02).add(E.racimo.position); o.position.x += .02 * Math.sin(reloj * 1.7 + i); o.position.y += .02 * Math.cos(reloj * 1.3 + i * 2); }
    });

    /* Curva del ventilador: corre de derecha a izquierda */
    const alto = .95;
    E.barras.forEach(([azul, naranja], i) => {
        const { base, v } = volumen(E.fr, reloj + i / N * VENTANA), a = Math.max(.01, v * alto), b = Math.max(.001, Math.min(v, base) * alto);
        azul.scale.y = a; azul.position.y = -.42 + a / 2; naranja.scale.y = b; naranja.position.y = -.42 + b / 2; naranja.visible = base > .12;
    });
    E.cifra.pon(E.fr, E.fr > 20 ? 0xf87171 : 0x4ade80);
    /* Niebla del nebulizador */
    E.aire.forEach((o, i) => { const f = (reloj * .35 + i / 16) % 1, a = i * 2.4; o.visible = E.vaso.visible; if (o.visible) { o.position.copy(E.pac.localToWorld(V(Math.cos(a) * .3 * f, 2.05 + Math.sin(a) * .2 * f, .6 + .5 * f))); o.scale.setScalar(1 + 2 * f); o.material.opacity = .4 * (1 - f); } });

    /* Bomba */
    const pasa = hecho('magnesio') ? 300 : 0, f = reloj * 1.6 % 1;
    E.letras.pon(pasa, pasa ? 0x4ade80 : 0xf87171);
    E.luz.material.color.set(pasa ? 0x22c55e : 0xef4444); E.luz.material.emissive.copy(E.luz.material.color);
    E.gota.visible = !!pasa; E.gota.position.set(0, 1.76 - .26 * f * f, .1);
}
