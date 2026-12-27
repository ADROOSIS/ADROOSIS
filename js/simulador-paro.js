/*
 * Escena 3D del simulador de paro cardíaco: compresiones que hunden el pecho, desfibrilador, bolsa y medicamentos.
 * Los pasos y el paciente simulado están en js/simulador-datos.js; la ventana, en js/simulador-3d.js.
 */
import { T, V, mezcla, suave, sdCuerpo, sdMano, gradiente, malla, enPiel, mat, pieza, grupo, barra, tuboPor, parche, crearMundo, cateter, jeringa } from './simulador-cuerpo.js';
import { anima, entraSale } from './simulador-3d.js';

let E = null;

const VISTAS = {
    general: { t: [.2, .6, .2], d: [-.75, -.55, 1], r: 9, eje: .45 },
    pecho: { t: [-.1, .5, .35], d: [-.55, -.75, 1], r: 5.6, eje: .5 },
    parches: { t: [.15, .5, .2], d: [.45, -.5, 1], r: 5.4, eje: .7 },
    equipo: { t: [1.15, .75, .35], d: [-.6, -.9, .85], r: 7.6, eje: .55 },
    cabeza: { t: [-.05, 1.75, .4], d: [-1, -.1, .75], r: 5.2, eje: .25 },
    vena: { t: [1.3, -.35, .2], d: [.55, -.35, 1], r: 3.6, eje: .7 }
};
const FONDO = .3; // cuánto se hunde el pecho: cerca de 5,5 cm a la escala del cuerpo
const SITIO = [0, .38]; // mitad inferior del esternón

/* Antebrazo y manga de quien reanima, entre dos puntos */
function brazoDe(a, b, guante, tela) {
    const c = a.clone().lerp(b, .5), d = pieza(new T.CylinderGeometry(.13, .085, a.distanceTo(c), 18), guante), e = pieza(new T.CylinderGeometry(.2, .165, c.distanceTo(b), 18), tela), q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
    d.position.copy(a).lerp(c, .5); e.position.copy(c).lerp(b, .5);
    d.quaternion.copy(q); e.quaternion.copy(q);
    return grupo(d, e);
}

export function crear() {
    const m = crearMundo(), { esc, pac, cuerpo, cara, enCara, plastico, mascara } = m;
    const en = (x, y) => { const p = enCara(x, y); return { p, n: gradiente(sdCuerpo, p) }; };

    /* El pecho se hunde moviendo los puntos cercanos al sitio de compresión */
    const pos = cuerpo.geometry.attributes.position, zona = [];
    for (let i = 0; i < pos.count; i++) {
        const w = Math.exp(-(((pos.getX(i) - SITIO[0]) / .42) ** 2) - ((pos.getY(i) - SITIO[1]) / .4) ** 2);
        if (pos.getZ(i) > 0 && w > .02) zona.push([i, pos.getZ(i), w]);
    }
    const hundir = (u) => { for (const [i, z, w] of zona) pos.setZ(i, z - FONDO * u * w); pos.needsUpdate = true; };

    /* Boca, que se abre con las bocanadas */
    const boca = pieza(new T.TorusGeometry(.085, .022, 12, 32), mat(0x8a4a55, { roughness: .45 })), hueco = pieza(new T.SphereGeometry(.085, 20, 12), mat(0x2a0a0d, { roughness: 1 }));
    boca.position.copy(enCara(0, 2.075)); boca.scale.set(1.15, .4, .45);
    hueco.position.copy(boca.position); hueco.scale.set(1.05, .2, .14);
    cara.add(boca, hueco);

    /* Quien comprime, desde el lado derecho del paciente */
    const guante = mat(0x5b8fd6, { roughness: .5 }), tela = mat(0x17726f, { roughness: .9 }), gMano = malla(sdMano, [-.2, -.5, -.12], [.24, .1, .12], .018);
    const centro = en(...SITIO), manos = new T.Group();
    for (const [i, giro] of [[0, 1.5], [1, 1.75]]) {
        const h = pieza(gMano, guante, .06, 0, .07 + i * .085); h.scale.setScalar(1.12); h.rotation.z = giro;
        manos.add(h, brazoDe(V(-.04, i ? -.05 : .03, .15 + i * .07), V(-.42, i ? -.52 : .48, 2.3), guante, tela));
    }
    pac.add(manos);

    /* Mano que busca el pulso en el cuello */
    const cuello = enPiel(1.66, 118), nc = gradiente(sdCuerpo, cuello), dedos = grupo(pieza(gMano, guante), brazoDe(V(0, .06, .02), V(-.1, 1.15, .75), guante, tela));
    dedos.position.copy(cuello).addScaledVector(nc, .08);
    dedos.quaternion.setFromUnitVectors(V(0, 0, 1), nc).multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), .9));
    dedos.children[0].position.y = .3;
    dedos.children[1].position.y = .3;
    pac.add(dedos);

    /* Parches: bajo la clavícula derecha y bajo la axila izquierda */
    const gel = mat(0xf1f5f9, { roughness: .6, side: T.DoubleSide, emissive: 0x8fd3ff, emissiveIntensity: 0 });
    const parA = parche((u, v) => [.72 + v * .42, 128 + u * 30, -1], .02, gel), parB = parche((u, v) => [-.05 + v * .48, 88 + u * 36], .02, gel);
    parB.scale.x = -1; // se calcula a la derecha, donde el brazo no estorba, y se refleja
    const parches = grupo(parA, parB);
    parches.children.forEach((p) => { p.castShadow = false; });

    /* Desfibrilador en su carro, a la izquierda del paciente */
    const equipo = new T.Group(), gris = mat(0x334155, { roughness: .6 }), claro = mat(0xe2e8f0, { roughness: .55 });
    equipo.position.set(2.75, 1.05, .15); equipo.rotation.z = -.72;
    const onda = (f) => tuboPor(Array.from({ length: 90 }, (_, i) => V(-.52 + i * 1.04 / 89, -.42, 1.02 + f(i / 89))), .012, new T.MeshBasicMaterial({ color: 0x4ade80 }), 260);
    const qrs = (u, x) => .2 * Math.exp(-(((u - x) / .022) ** 2)) + .05 * Math.exp(-(((u - x - .09) / .035) ** 2));
    const lineaFv = onda((u) => .055 * (Math.sin(u * 44) + .7 * Math.sin(u * 63 + 1) + .5 * Math.sin(u * 29))), lineaQrs = onda((u) => qrs(u, .18) + qrs(u, .5) + qrs(u, .82) - .06);
    const luz = pieza(new T.CylinderGeometry(.075, .075, .05, 20), mat(0xf97316, { emissive: 0xf97316, emissiveIntensity: .3 }), .5, -.42, .62);
    const caja = (w, d, h, mt, x, y, z) => pieza(new T.BoxGeometry(w, d, h), mt, x, y, z);
    equipo.add(caja(1.5, .8, 1.1, claro, 0, 0, .9), caja(1.2, .04, .62, mat(0x04121a, { roughness: .3 }), 0, -.4, 1.05), caja(1.6, .95, .12, gris, 0, 0, .28), caja(.18, .18, 2.9, gris, 0, 0, -1.2), caja(1.1, .7, .12, gris, 0, 0, -2.6),
        caja(.16, .05, .1, mat(0x22c55e), -.45, -.42, .62), caja(.16, .05, .1, mat(0xfacc15), 0, -.42, .62), luz, lineaFv, lineaQrs, tuboPor([V(-.55, 0, 1.45), V(-.45, 0, 1.68), V(.45, 0, 1.68), V(.55, 0, 1.45)], .05, gris));
    pac.add(equipo);
    const pA = enPiel(.95, 142, -1), pB = enPiel(.2, 116).multiply(V(-1, 1, 1)), sale = V(2.15, .75, .75), cable = mat(0x94a3b8, { roughness: .6 });
    parches.add(tuboPor([pA.clone().add(V(0, 0, .03)), V(-.2, 1.12, .82), V(.55, 1.22, .72), V(1.3, 1.25, .62), sale], .018, cable, 60), tuboPor([pB.clone().add(V(.03, 0, 0)), V(1.15, .4, .62), V(1.6, .5, .6), sale], .018, cable, 50));
    pac.add(parches);

    /* Bolsa y capnógrafo sobre la mascarilla */
    m.bolsa.visible = false;
    const amb = pieza(new T.CapsuleGeometry(.21, .34, 10, 24).rotateZ(Math.PI / 2), mat(0x3b82c4, { transparent: true, opacity: .88, roughness: .35 }), -.5, 2.07, 1.0);
    const bolsa = grupo(barra(.07, .06, .55, .95, mat(0xf4f8f6, { roughness: .3 })), pieza(new T.BoxGeometry(.17, .17, .13), mat(0xfacc15, { roughness: .4 }), 0, 0, .78), pieza(new T.SphereGeometry(.09, 16, 12), mat(0xf4f8f6, { roughness: .3 }), 0, 0, 1), tuboPor([V(0, .08, .78), V(.2, .5, .85), V(.9, .6, .8), V(2.0, -.9, .9)], .013, mat(0xfacc15), 50));
    bolsa.position.y = 2.07;
    const ambu = grupo(bolsa, amb);
    cara.add(ambu);

    /* Electrodos del electrocardiograma */
    const electrodos = new T.Group();
    for (const [x, y] of [[-.14, .62], [.14, .62], [.3, .5], [.44, .36], [.62, .3], [.78, .26]]) { const s = en(x, y), d = pieza(new T.SphereGeometry(.05, 14, 10), mat(0xf8fafc)); d.position.copy(s.p); d.scale.z = .35; d.quaternion.setFromUnitVectors(V(0, 0, 1), s.n); electrodos.add(d); }
    pac.add(electrodos);

    const vena = cateter(pac, plastico), adrenalina = jeringa(plastico, 0xf87171), amiodarona = jeringa(plastico, 0xfde68a);
    esc.add(adrenalina, amiodarona);
    const P = { centro, corazon: en(.5, .42), abdomen: en(0, -.42) };
    E = { ...m, P, VISTAS, ACCIONES, ROTULOS: {}, reponer, cuadro, golpe, zonas: {}, inst: { adrenalina, amiodarona }, hundir, manos, centro, dedos, parches, gel, equipo, lineaFv, lineaQrs, luz, ambu, amb, electrodos, boca, hueco, vena, hondo: 0, toque: 9, st: null };
    return E;
}

function reponer() {
    E.pac.rotation.x = -86 * Math.PI / 180;
    E.pac.position.set(0, 0, 0);
    E.brazo(0);
    for (const k of ['manos', 'dedos', 'parches', 'equipo', 'ambu', 'mascara', 'electrodos']) E[k].visible = false;
    E.gel.emissiveIntensity = 0;
    E.hondo = 0; E.toque = 9;
    E.hundir(0);
}
const golpe = () => { E.toque = 0; };

/* Todos se alejan, descarga y salto del cuerpo */
async function descarga() {
    E.st.quieto = 1;
    await anima(1.2, (u) => { E.luz.material.emissiveIntensity = .3 + 2 * Math.abs(Math.sin(u * 12)); });
    await anima(.7, (u) => {
        const g = Math.max(0, 1 - u * 2.2);
        E.gel.emissiveIntensity = 3 * g;
        E.pac.position.y = .11 * Math.sin(Math.min(1, u * 2) * Math.PI);
    });
    E.luz.material.emissiveIntensity = .3;
    await anima(.5, () => {});
    E.st.quieto = 0;
}
const pasar = (j) => entraSale(E.inst[j], E.vena, .16, 1.2);

const ACCIONES = {
    async sitio() {
        E.manos.visible = true;
        await anima(1.1, (u) => { E.manos.position.copy(E.centro.p).add(V(-.12, 0, mezcla(1.3, 0, suave(u)))); });
    },
    async parches() {
        E.equipo.visible = true;
        await anima(1, () => {});
        E.parches.visible = true;
        await anima(1.4, () => {});
    },
    choque1: descarga,
    async ventilar() {
        E.ambu.visible = E.mascara.visible = true;
        await anima(.9, (u) => { E.ambu.position.z = E.cara.position.z + mezcla(1.2, 0, suave(u)); });
        await anima(1.6, () => {});
    },
    choque2: descarga,
    adrenalina: () => pasar('adrenalina'),
    choque3: descarga,
    amiodarona: () => pasar('amiodarona'),
    async volver() {
        E.brazo(0);
        E.dedos.visible = true;
        await anima(2.2, () => {});
    },
    async cuidar() {
        E.dedos.visible = false;
        E.electrodos.visible = true;
        await anima(1.8, () => {});
    }
};

function cuadro({ st, v, s, dt, reloj, ocupado }) {
    E.st = st;
    const paso = window.SIM_CASOS.paro.pasos[st.paso], marca = paso && paso.compas && !st.fin;
    E.toque += dt;
    /* Con compas, el pecho baja con cada toque; después, comprime el compañero */
    E.hondo = marca ? Math.max(0, 1 - Math.abs(E.toque - .11) / .13) * (E.toque < .24 ? 1 : 0) : v.rcp ? .5 - .5 * Math.cos(reloj * v.rcp / 60 * Math.PI * 2) : 0;
    E.hundir(E.hondo);
    if (st.paso > 1 && !(ocupado && paso && paso.compas)) {
        const lejos = marca || v.rcp ? 0 : 1; // en las pausas se retira
        E.lejos = mezcla(E.lejos || 0, lejos, Math.min(1, dt * 7));
        E.manos.position.copy(E.centro.p).add(V(-.12 - 1.7 * E.lejos, 0, .8 * E.lejos - FONDO * E.hondo));
        E.manos.visible = !(st.fin || v.pas !== null && !v.rcp);
    }
    E.lineaFv.visible = v.ritmo === 'fv' && st.fin !== 'paro';
    E.lineaQrs.visible = v.ritmo !== 'fv' && st.fin !== 'paro';
    const jadeo = st.paso === 0 && !st.fin ? Math.max(0, Math.sin(reloj * 1.3)) ** 6 : .15;
    E.boca.scale.y = .4 + .6 * jadeo; E.hueco.scale.y = .2 + .7 * jadeo;
    E.amb.scale.set(1, 1 - .13 * (1 + s), 1 - .13 * (1 + s));
    if (paso && paso.id === 'volver' && !ocupado && !st.fin) E.brazo(.05 + .05 * Math.sin(reloj * 3)); // mueve la mano
}
