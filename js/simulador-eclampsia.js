/*
 * Escena 3D del simulador de eclampsia: la embarazada en la camilla, la bomba de magnesio, la rodilla para el reflejo y la bolsa de orina.
 * Los pasos y la paciente simulada están en js/simulador-datos.js; la ventana, en js/simulador-3d.js.
 */
import { T, V, mezcla, suave, sdCuerpo, gradiente, malla, elip, caps, une, mat, METAL, pieza, grupo, barra, tuboPor, crearMundo, cateter, jeringa, ponerBata } from './simulador-cuerpo.js';
import { anima, entraSale, irA } from './simulador-3d.js';

let E = null;

const VISTAS = {
    general: { t: [.25, -.1, .3], d: [-.12, -.6, 1], r: 10.6, eje: .8 },
    pecho: { t: [.3, 1.3, .6], d: [.15, -.4, 1], r: 6.2, eje: .85 },
    vena: { t: [.95, -.45, .1], d: [.6, -.35, 1], r: 5, eje: .85 },
    brazo: { t: [.85, -.2, .2], d: [.5, -.4, 1], r: 6, eje: .85 },
    barriga: { t: [.7, -.5, .7], d: [.15, -.5, 1], r: 6.4, eje: .85 },
    muslo: { t: [-.2, -1.7, .9], d: [-.2, -.7, 1], r: 6.4, eje: .6 },
    rodilla: { t: [0, -.5, .1], d: [-1, .12, .42], r: 11.5, eje: 0, zona: 'pierna' },
    bomba: { t: [.1, .85, 0], d: [.12, .1, 1], r: 10.2, eje: 0, zona: 'magnesio' },
    orina: { t: [0, -.12, 0], d: [.1, .1, 1], r: 8.4, eje: 0, zona: 'orina' }
};
const ROTULOS = {
    get magnesio() {
        const m = marcha(E.st), bolsa = m === 'goteo' ? '8 g en 500 mL' : m === 'carga' ? '4 g en 150 mL' : window.simHecho(E.st, 'toxica') ? 'Detenida' : 'Solución salina';
        return [['Ampollas al 20 %: 2 g cada una', 0, -1.85], ['mL por hora', -.35, -.78], [bolsa, 0, 3.05]];
    },
    orina: [['Orina de la última hora, en mL', 0, 1.9]]
};
/* Lo que está pasando por la bomba. Mientras se prepara la bolsa, nada. */
const marcha = (st) => { if (E.usa) return ''; const h = (k) => window.simHecho(st, k); return h('goteo') && !h('toxica') ? 'goteo' : h('carga') && !h('goteo') ? 'carga' : ''; };
const LADO = 1.08; // giro hacia la izquierda, en radianes
const espera = (s) => anima(s, () => {});

/* Número digital de siete segmentos. La versión recortada de three.js no trae texturas para escribir texto. */
const SEGMENTOS = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgcde', 'abc', 'abcdefg', 'abcfgd'];
function numero(cifras, alto) {
    const m = new T.MeshBasicMaterial({ color: 0x4ade80 }), w = alto * .5, l = alto / 2, g = new T.Group();
    const sitios = { a: [0, l, 1], g: [0, 0, 1], d: [0, -l, 1], f: [-w / 2, l / 2], b: [w / 2, l / 2], e: [-w / 2, -l / 2], c: [w / 2, -l / 2] };
    const digitos = Array.from({ length: cifras }, (_, i) => Object.fromEntries(Object.entries(sitios).map(([k, [x, y, tumbado]]) => {
        const o = pieza(new T.BoxGeometry(...(tumbado ? [w * .8, alto * .11, .01] : [alto * .11, l * .84, .01])), m, x + (i - (cifras - 1) / 2) * alto * .8, y, 0);
        o.castShadow = false; g.add(o);
        return [k, o];
    })));
    g.pon = (n, color) => { m.color.set(color); const t = String(n).padStart(cifras); digitos.forEach((d, i) => { for (const k in d) d[k].visible = t[i] !== ' ' && SEGMENTOS[t[i]].includes(k); }); };
    return g;
}

/* ---------- Rodilla: +z adelante, +y arriba. La pierna cuelga del borde. ---------- */

const sdMuslo = (x, y, z) => une(caps(x, y, z, [0, .75, -4.6], [0, .08, -.35], 1.25, .72), elip(x, y, z, 0, .12, .3, .5, .55, .42), .3);
const sdCanilla = (x, y, z) => {
    let d = caps(x, y, z, [0, -.1, -.08], [0, -4.4, -.1], .66, .38);
    d = une(d, elip(x, y, z, 0, -.72, .4, .2, .3, .2), .25);
    d = une(d, elip(x, y, z, .1, -1.6, -.42, .56, 1.45, .5), .3);
    if (y > -3) return d;
    d = une(d, elip(x, y, z, .36, -4.4, -.08, .16, .22, .2), .16);
    d = une(d, elip(x, y, z, -.36, -4.5, -.12, .16, .22, .2), .16);
    d = une(d, elip(x, y, z, 0, -4.85, -.45, .4, .46, .5), .3);
    d = une(d, caps(x, y, z, [0, -4.8, 0], [0, -5.1, 1.5], .42, .34), .3);
    for (const [a, l, r] of [[.42, 2.3, .17], [.14, 2.26, .125], [-.1, 2.18, .115], [-.31, 2.07, .11], [-.5, 1.94, .105]]) d = une(d, caps(x, y, z, [a * .95, -5.1, 1.6], [a, -5.12, l], r, r * .9), .07);
    return d;
};
function crearPierna() {
    const zona = new T.Group(), piel = mat(0xffffff, { vertexColors: true, roughness: .5 }), tono = (x, y, z) => { const v = 1 + .045 * Math.sin(x * 5 + 1) * Math.cos((y + z) * 3.1); return [.6 * v, .335 * v, .21 * v]; };
    const muslo = pieza(malla(sdMuslo, [-1.4, -1.2, -5.2], [1.4, 2.2, .9], .085, tono), piel), canilla = grupo(pieza(malla(sdCanilla, [-1.1, -5.7, -1.4], [1.1, .8, 2.7], .085, tono), piel));
    const apoyo = pieza(new T.BoxGeometry(3.6, .7, 4.6), mat(0xdbe7ea, { roughness: .95 }), 0, -1.25, -3.4), sabana = pieza(new T.CapsuleGeometry(1.72, 1.6, 8, 28).rotateX(Math.PI / 2), mat(0x2f7f86, { roughness: .9 }), 0, .75, -4.6);
    for (const o of [muslo, canilla.children[0], apoyo, sabana]) o.receiveShadow = true;
    /* Martillo: el origen es la punta de goma, y golpea hacia -z */
    const goma = mat(0xd9480f, { roughness: .6 }), martillo = grupo(pieza(new T.CylinderGeometry(.03, .3, .75, 24).rotateX(-Math.PI / 2), goma, 0, 0, .38), pieza(new T.CylinderGeometry(.3, .3, .16, 24).rotateX(Math.PI / 2), METAL, 0, 0, .82), pieza(new T.CylinderGeometry(.075, .075, 4.2, 16), METAL, 0, 2.1, .6), pieza(new T.CylinderGeometry(.15, .13, 1.5, 18), mat(0x1f2937, { roughness: .6 }), 0, 3.7, .6));
    const mango = new T.Group(); // gira desde la mano
    martillo.position.set(0, -3.9, -.6); mango.add(martillo); mango.position.set(0, 3.42, 1.42); mango.visible = false;
    zona.add(muslo, canilla, apoyo, sabana, mango);
    zona.position.set(100, 0, 0);
    const punto = (y, z) => ({ p: V(-.15, y, z), n: V(0, 0, 1), g: zona });
    return { pierna: zona, canilla, mango, puntos: { tendon: punto(-.56, .7), rotula: punto(.36, .72), cuadriceps: punto(1.15, -1.7) } };
}
/* golpes con el martillo; la pierna salta solo si el reflejo está */
async function golpear(responde) {
    const { mango, canilla } = E;
    mango.visible = true;
    for (let i = 0; i < 2; i++) {
        await anima(.55, (u) => { mango.rotation.x = -.45 * suave(u); });
        await anima(.16, (u) => { mango.rotation.x = -.45 * (1 - u * u); });
        if (responde) anima(1.1, (u) => { canilla.rotation.x = -.5 * Math.sin(Math.PI * Math.min(1, u * 1.25)) * (1 - u * .3); });
        await anima(1.1, (u) => { mango.rotation.x = -.16 * Math.sin(Math.min(1, u * 3) * Math.PI / 2); });
    }
    mango.visible = false; canilla.rotation.x = 0;
}

/* ---------- Bomba de infusión, bolsa y ampollas de magnesio ---------- */

function crearMagnesio() {
    const zona = new T.Group(), gris = mat(0x334155, { roughness: .55 }), plastico = mat(0xe2f3fb, { transparent: true, opacity: .3, roughness: .1, depthWrite: false }), claro = mat(0xbfe6f5, { transparent: true, opacity: .8, roughness: .15 });
    const bolsa = pieza(new T.CapsuleGeometry(.62, .85, 8, 26), plastico, 0, 3.05, 0), liquido = pieza(new T.CapsuleGeometry(.55, .8, 8, 26), claro, 0, 3.0, 0);
    bolsa.scale.z = liquido.scale.z = .42;
    const poste = pieza(new T.CylinderGeometry(.05, .05, 7.6, 14), METAL, 0, .9, -.55), gancho = tuboPor([V(0, 4.65, -.55), V(0, 4.6, -.2), V(0, 4.15, 0)], .04, METAL, 16);
    const camara = pieza(new T.CylinderGeometry(.1, .1, .42, 18), plastico, 0, 1.62, .1), gota = pieza(new T.SphereGeometry(.045, 10, 8), mat(0x7dd3fc, { emissive: 0x38bdf8, emissiveIntensity: .7 }));
    const tubo = mat(0xd8eef7, { roughness: .3 }), linea = grupo(tuboPor([V(0, 2.05, 0), V(0, 1.83, .1)], .03, tubo, 8), tuboPor([V(0, 1.42, .1), V(.02, 1.2, .12), V(0, .95, .1)], .03, tubo, 12), tuboPor([V(0, -.62, .1), V(-.2, -1.1, .25), V(-.8, -1.4, .4), V(-2.2, -1.5, .5)], .03, tubo, 30));
    const caja = pieza(new T.BoxGeometry(2.1, 1.5, .75), gris, 0, .16, 0), marco = pieza(new T.BoxGeometry(1.76, .92, .04), mat(0x0f172a), 0, .32, .38), letras = numero(3, .56), luz = pieza(new T.SphereGeometry(.07, 16, 12), mat(0x22c55e, { emissive: 0x22c55e, emissiveIntensity: .8 }), .78, -.38, .39);
    letras.position.set(0, .32, .405);
    zona.add(poste, gancho, liquido, bolsa, camara, gota, linea, caja, marco, letras, luz);
    [0x64748b, 0x64748b, 0xdc2626].forEach((c, i) => zona.add(pieza(new T.BoxGeometry(.3, .16, .08), mat(c, { roughness: .5 }), -.7 + i * .44, -.38, .39)));
    /* Ampollas sobre su bandeja: suben a la bolsa las que se usan */
    const vidrio = mat(0xcdeef8, { transparent: true, opacity: .5, roughness: .08 }), bandeja = pieza(new T.BoxGeometry(2.7, .08, 1.1), mat(0xcfdde2, { roughness: .6 }), 1.0, -1.35, .5);
    bandeja.receiveShadow = true;
    const ampollas = [0, 1, 2, 3].map((i) => { const g = grupo(pieza(new T.CylinderGeometry(.14, .14, .5, 20), vidrio, 0, 0, 0), pieza(new T.CylinderGeometry(.12, .12, .36, 20), claro, 0, -.04, 0), pieza(new T.CylinderGeometry(.055, .12, .16, 16), vidrio, 0, .33, 0), pieza(new T.SphereGeometry(.085, 14, 10), vidrio, 0, .46, 0), pieza(new T.CylinderGeometry(.143, .143, .16, 20, 1, true), mat(0x0f766e), 0, 0, 0)); g.userData.x = .22 + i * .52; zona.add(g); return g; });
    zona.add(bandeja);
    zona.position.set(130, 0, 0);
    return { magnesio: zona, letras, liquido, gota, luz, ampollas };
}

/* ---------- Bolsa de orina con medidor ---------- */

function crearOrina() {
    const zona = new T.Group(), claro = mat(0xe2f3fb, { transparent: true, opacity: .28, roughness: .1, depthWrite: false }), medidor = pieza(new T.BoxGeometry(1.5, 2.7, .7), claro), orina = pieza(new T.BoxGeometry(1.38, 1, .58), mat(0xc98a12, { transparent: true, opacity: .88, roughness: .2, emissive: 0x6b4500, emissiveIntensity: .35 })), letras = numero(2, .42), fondo = pieza(new T.BoxGeometry(1, .72, .06), mat(0x04121a), 0, -1.85, .31);
    medidor.renderOrder = 2;
    const marca = new T.MeshBasicMaterial({ color: 0xe2f3f5 });
    for (const ml of [10, 20, 30, 40, 50]) { const m = pieza(new T.BoxGeometry(ml === 30 ? 1.5 : .5, ml === 30 ? .035 : .02, .01), ml === 30 ? new T.MeshBasicMaterial({ color: 0xfacc15 }) : marca, ml === 30 ? 0 : -.5, -1.3 + ml * .05, .36), n = numero(2, .13); m.castShadow = false; n.pon(ml, ml === 30 ? 0xfacc15 : 0xe2f3f5); n.position.set(-1.0, -1.3 + ml * .05, .36); zona.add(m, n); }
    letras.position.set(0, -1.85, .36);
    zona.add(orina, medidor, fondo, letras, pieza(new T.BoxGeometry(1.7, .16, .8), mat(0x94a3b8), 0, 1.42, 0), tuboPor([V(0, 1.45, 0), V(.1, 2.1, .1), V(.9, 2.8, 0), V(2.4, 3.0, -.2)], .07, mat(0xf2d98b, { roughness: .4 }), 40));
    zona.position.set(160, 0, 0);
    return { orina: zona, chorro: orina, cuenta: letras };
}

/* ---------- Escena ---------- */

export function crear() {
    const m = crearMundo(), { esc, pac, cama, enCara, cara, plastico, manta } = m;
    const bata = ponerBata(m), mujer = new T.Group();
    m.bolsa.visible = false;
    /* La barriga es la misma bata y la misma manta, empujadas hacia adelante */
    for (const o of [bata, manta]) {
        const p = o.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) { const z = p.getZ(i), w = Math.max(0, Math.min(1, (z + .1) / .4)) * Math.exp(-(((p.getX(i) / .78) ** 2 + ((p.getY(i) + .72) / .8) ** 2) ** 1.5)); if (w > .01) p.setZ(i, z + .92 * w); }
        o.geometry.computeVertexNormals();
    }
    const boca = tuboPor([-.12, -.06, 0, .06, .12].map((x) => enCara(x, 2.075)), .022, mat(0x9c4a45, { roughness: .45 }), 14);
    /* Pelo recogido en una trenza, y la manga derecha de la bata */
    const pelo = mat(0x1a100c, { roughness: .8 }), casco = pieza(new T.SphereGeometry(1, 36, 24), pelo, 0, 2.5, -.12), trenza = grupo(...Array.from({ length: 9 }, (_, i) => { const o = pieza(new T.SphereGeometry(.13 - i * .006, 16, 12), pelo, .36 + .1 * Math.sin(i * .5) + (i % 2 ? .02 : -.02), 2.2 - i * .15, -.12 + .5 * Math.sin(Math.min(1, i / 6) * Math.PI / 2)); o.scale.y = 1.15; return o; }));
    casco.scale.set(.485, .47, .45);
    cara.add(casco, trenza, boca);
    m.codo.parent.add(pieza(new T.CapsuleGeometry(.3, .4, 8, 24), mat(0xa9cfe0, { roughness: .92 }), 0, -.16, 0));
    const n0 = pac.children.length, vena = cateter(pac, plastico), via = pac.children.slice(n0);

    /* Todo lo que se voltea con ella va en un grupo; la cama queda fija */
    mujer.add(...pac.children.filter((o) => o !== cama));
    pac.add(mujer);
    const acolchado = mat(0x5fa8c9, { roughness: .9 }), barandas = grupo(...[-1.98, 1.98].flatMap((x) => [-.1, .3].map((z) => pieza(new T.CapsuleGeometry(.09, 4.6, 6, 12), acolchado, x, -.6, z)).concat([-2.6, -.6, 1.4].map((y) => pieza(new T.CylinderGeometry(.045, .045, 1.1, 10).rotateX(Math.PI / 2), METAL, x, y, -.25)))));
    const cuna = pieza(new T.CapsuleGeometry(.36, 2.2, 8, 18), mat(0xf5f9fa, { roughness: .95 }), -1.0, .1, -.36);
    barandas.children.concat(cuna).forEach((o) => { o.receiveShadow = true; });
    pac.add(barandas, cuna);

    /* Lugares sobre ella, ya de lado */
    const dePie = (s) => { mujer.updateMatrix(); return { p: s.p.clone().applyMatrix4(mujer.matrix), n: s.n.clone().applyQuaternion(mujer.quaternion) }; };
    acostar(mujer, 1);
    const enVena = dePie(vena), enBarriga = dePie({ p: V(.12, -.72, 1.54), n: V(.1, 0, 1).normalize() }), enMuslo = dePie({ p: V(-.55, -1.95, .62), n: V(-.35, 0, 1).normalize() });
    const goma = mat(0xe2e8f0, { roughness: .5 }), inst = { doppler: grupo(barra(.17, .17, 0, .1, mat(0x7dd3fc, { roughness: .3 })), barra(.1, .15, .1, .62, goma)), labetalol: jeringa(plastico, 0xa7f3d0), betametasona: jeringa(plastico, 0xfde68a), calcio: jeringa(plastico, 0x93c5fd) };
    esc.add(...Object.values(inst));
    const ondas = [0, 1, 2].map(() => { const o = pieza(new T.TorusGeometry(.2, .012, 8, 40), new T.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, depthWrite: false })); o.castShadow = false; o.position.copy(enBarriga.p); o.quaternion.setFromUnitVectors(V(0, 0, 1), enBarriga.n); pac.add(o); return o; });

    const pierna = crearPierna(), magnesio = crearMagnesio(), orina = crearOrina();
    esc.add(pierna.pierna, magnesio.magnesio, orina.orina);
    E = { ...m, ...pierna, ...magnesio, ...orina, P: pierna.puntos, mujer, barandas, cuna, via, enVena, enBarriga, enMuslo, ondas, inst, zonas: { pierna: pierna.pierna, magnesio: magnesio.magnesio, orina: orina.orina }, VISTAS, ACCIONES, ROTULOS, reponer, cuadro, alVerDentro: () => {}, giro: 0, sube: 0, usa: 0, escucha: 0, ml: 0 };
    return E;
}

/* 0: boca arriba. 1: sobre el lado izquierdo, con una cuña en la espalda. */
function acostar(g, u) { g.rotation.set(0, LADO * u, 0); g.position.set(-.25 * u, 0, .42 * u); }

function reponer() {
    E.pac.rotation.x = -74 * Math.PI / 180;
    E.brazo(0);
    E.giro = E.sube = E.usa = E.escucha = E.ml = 0;
    E.mascara.visible = E.mango.visible = false;
    E.canilla.rotation.x = 0;
    E.via.forEach((o) => { o.visible = false; });
}

/* Pasa n ampollas de la bandeja a la bolsa */
async function preparar(n) {
    E.usa = n;
    await anima(1.8, (u) => { E.sube = suave(u); });
    await espera(1.2);
    E.usa = E.sube = 0;
}
const ACCIONES = {
    async lado() { await anima(1.5, (u) => { E.giro = suave(u); }); await espera(.8); },
    async aire() { E.mascara.visible = true; await espera(2.2); },
    async via() { E.via.forEach((o) => { o.visible = true; }); await espera(1.3); },
    carga: () => preparar(2),
    async bebe() { E.escucha = 1; await espera(5); E.escucha = 0; E.inst.doppler.visible = false; },
    async sonda() { await anima(2.4, (u) => { E.ml = 40 * suave(u); }); },
    goteo: () => preparar(4),
    presion: () => entraSale(E.inst.labetalol, E.enVena, .16, 1.6),
    segunda: () => entraSale(E.inst.labetalol, E.enVena, .16, 1.6),
    pulmones: () => entraSale(E.inst.betametasona, E.enMuslo, -.06, 1.2),
    reflejo: () => golpear(false),
    toxica: () => espera(1.8),
    async antidoto() { await entraSale(E.inst.calcio, E.enVena, .16, 2); irA('rodilla'); await espera(.7); await golpear(true); },
    liquidos: () => espera(1),
    remitir: () => espera(1)
};

const calma = window.matchMedia('(prefers-reduced-motion: reduce)');
const LABIOS = [new T.Color(0x9c4a45), new T.Color(0x4a3a6b)];
function cuadro({ st, reloj, late }) {
    const hecho = (k) => window.simHecho(st, k), pasa = marcha(st);
    E.st = st;
    /* Convulsión: sacudidas de todo el cuerpo, con los brazos doblados */
    const c = st.fin === 'paro' ? 0 : st.conv * (calma.matches ? .3 : 1), s = Math.sin(reloj * 25) * (.7 + .3 * Math.sin(reloj * 4.3));
    acostar(E.mujer, E.giro);
    E.mujer.rotation.y += .028 * c * s; E.mujer.rotation.x += .012 * c * Math.sin(reloj * 23 + 1); E.mujer.position.z += .02 * c * Math.abs(s);
    E.brazo(0);
    E.codo.rotation.x = mezcla(mezcla(-.25, -.7, E.giro), -1.7 + .16 * s, st.conv);
    E.codo.parent.rotation.x = mezcla(mezcla(0, -.35, E.giro), -.4 + .1 * s, st.conv);
    E.almohada.position.z = mezcla(-.55, -.22, E.giro); E.almohada.scale.set(1, mezcla(1, 1.5, E.giro), mezcla(1, 1.7, E.giro));
    E.barandas.visible = E.cuna.visible = E.giro > .3;
    E.cara.children[E.cara.children.length - 1].material.color.copy(LABIOS[0]).lerp(LABIOS[1], Math.max(0, Math.min(1, (95 - st.spo2) / 12)));

    /* Doppler: ondas al ritmo del corazón del bebé */
    const busca = E.escucha || st.tool === 'doppler';
    E.inst.doppler.visible = !!busca;
    if (busca) { E.pac.updateMatrixWorld(); E.inst.doppler.position.copy(E.pac.localToWorld(E.enBarriga.p.clone())); E.inst.doppler.quaternion.setFromUnitVectors(V(0, 0, 1), E.enBarriga.n.clone().applyQuaternion(E.pac.quaternion)); }
    E.fase = (E.fase || 0) + (reloj - (E.antes || reloj)) * st.fcf / 60; E.antes = reloj;
    E.ondas.forEach((o, i) => { const f = (E.fase / 3 + i / 3) % 1; o.visible = !!busca; o.scale.setScalar(1 + f * 2.4); o.material.opacity = .8 * (1 - f); });

    /* Bomba */
    E.letras.pon(pasa === 'goteo' ? 67 : pasa ? 680 : 0, pasa === 'goteo' ? 0x4ade80 : pasa ? 0xfacc15 : 0xf87171);
    E.luz.material.color.set(pasa ? 0x22c55e : 0xef4444); E.luz.material.emissive.copy(E.luz.material.color);
    const f = reloj * (pasa === 'carga' ? 2.4 : 1.1) % 1;
    E.gota.visible = !!pasa; E.gota.position.set(0, 1.76 - .26 * f * f, .1);
    E.ampollas.forEach((a, i) => { const k = i < E.usa ? E.sube : 0; a.visible = k < .98; a.position.set(mezcla(a.userData.x, 0, k), mezcla(-1.06, 2.6, k) + .5 * Math.sin(Math.PI * k), mezcla(.5, .6, k)); a.scale.setScalar(1 - .5 * k); });

    /* Orina: 40 mL al comienzo y 20 mL cuando el riñón falla */
    const ml = hecho('pulmones') ? 20 : hecho('sonda') ? 40 : E.ml;
    E.chorro.visible = ml > .5; E.chorro.scale.y = Math.max(.01, ml * .05); E.chorro.position.y = -1.33 + ml * .025;
    E.cuenta.pon(Math.round(ml), ml < 30 ? 0xf87171 : 0xfacc15);
}
