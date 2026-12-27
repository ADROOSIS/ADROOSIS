/*
 * Escena 3D del simulador de reanimación neonatal: un recién nacido en la cuna de calor.
 * Los pasos y el paciente simulado están en js/simulador-datos.js; la ventana, en js/simulador-3d.js.
 * Escala: una unidad son cerca de 10 cm.
 */
import { T, V, mezcla, suave, elip, caps, une, corta, sdMano, gradiente, malla, mat, METAL, pieza, grupo, barra, tuboPor, crearSala, plasticoClaro, jeringa, brazoDe } from './simulador-cuerpo.js';
import { anima, apuntar, soplo } from './simulador-3d.js';

let E = null;

const VISTAS = {
    general: { t: [0, -.15, 0], d: [-.7, -.6, 1], r: 9.4, eje: .5 },
    cabeza: { t: [0, 1.35, .45], d: [-.95, -.25, .75], r: 6, eje: .3 },
    perfil: { t: [0, .95, .15], d: [-1, 0, .22], r: 6.2, eje: .12 },
    pecho: { t: [0, .15, .4], d: [-.3, -.55, 1], r: 6, eje: .6 },
    ombligo: { t: [0, -.4, .85], d: [-.12, -.55, 1], r: 2.7, eje: .7 }
};
const CUELLO = V(0, 1.0, -.12); // eje de giro de la cabeza
const PRESION = [0, .2]; // tercio inferior del esternón
const HONDO = .28; // un tercio del grosor del tórax

/* ---------- Recién nacido: +x su izquierda, +y la cabeza, +z adelante ---------- */

const sdTronco = (x, y, z) => {
    const ax = Math.abs(x);
    let d = une(elip(x, y, z, 0, .32, 0, .56, .66, .43), elip(x, y, z, 0, -.42, .05, .57, .62, .46), .3);
    d = une(d, elip(x, y, z, 0, -.98, -.02, .47, .38, .36), .25);
    d = une(d, caps(ax, y, z, [0, .74, -.06], [.5, .7, -.08], .2, .19), .2);
    d = une(d, caps(x, y, z, [0, .8, -.1], [0, 1.12, -.1], .23, .2), .16);
    d = une(d, caps(ax, y, z, [.56, .68, -.08], [1.04, .2, -.12], .165, .135), .1);
    d = une(d, caps(ax, y, z, [1.04, .2, -.12], [1.3, -.32, -.05], .13, .09), .04);
    if (ax > 1) {
        d = une(d, elip(ax, y, z, 1.35, -.47, -.03, .085, .13, .06), .05);
        for (let i = 0; i < 4; i++) d = une(d, caps(ax, y, z, [1.29 + i * .043, -.56, -.02], [1.3 + i * .052, -.7 - .02 * (i === 1 || i === 2), .06], .026, .021), .02);
        d = une(d, caps(ax, y, z, [1.28, -.42, 0], [1.2, -.53, .08], .032, .024), .03);
    }
    d = une(d, caps(ax, y, z, [.28, -1.02, .0], [.86, -1.6, .2], .27, .185), .14);
    d = une(d, caps(ax, y, z, [.86, -1.6, .2], [.8, -2.3, -.16], .17, .11), .06);
    return une(d, caps(ax, y, z, [.8, -2.34, -.16], [.9, -2.46, .14], .1, .085), .06);
};
const sdCabeza = (x, y, z) => { // con el origen en el cuello
    const ax = Math.abs(x);
    let d = une(elip(x, y, z, 0, .74, .0, .46, .5, .56), elip(x, y, z, 0, .43, .24, .36, .36, .35), .2);
    d = une(d, elip(ax, y, z, .19, .36, .42, .15, .15, .13), .1);
    d = une(d, elip(x, y, z, 0, .16, .41, .11, .09, .1), .08);
    d = une(d, elip(x, y, z, 0, .46, .61, .055, .05, .055), .06);
    d = une(d, elip(ax, y, z, .46, .5, .06, .045, .13, .085), .035);
    return une(d, caps(x, y, z, [0, -.05, 0], [0, .35, .02], .2, .22), .14);
};
const sdPanal = (x, y, z) => corta(corta(sdTronco(x, y, z) - .045, y + .76 + .1 * Math.abs(x), .03), -(y + 1.42 - .35 * Math.abs(x)), .03);
const enBebe = (f, x, y, desde = 1.2) => { let z = desde; for (let i = 0; i < 70; i++) { const d = f(x, y, z); if (d < .001) break; z -= d * .8; } const p = V(x, y, z); return { p, n: gradiente(f, p) }; };

/* Dos pulgares sobre el esternón y las manos rodeando el tórax */
const sdPulgares = (x, y, z) => {
    const ax = Math.abs(x);
    let d = une(caps(ax, y, z, [.1, .2, .54], [.42, .02, .62], .1, .13), caps(ax, y, z, [.42, .02, .62], [.76, -.14, .36], .14, .2), .08);
    for (let i = 0; i < 4; i++) d = une(d, une(caps(ax, y, z, [.74, -.14 + i * .17, .3], [.76, -.06 + i * .19, -.1], .12, .1), caps(ax, y, z, [.76, -.06 + i * .19, -.1], [.45, .0 + i * .19, -.46], .1, .085), .05), .05);
    return d;
};

function cuna(pac) {
    const caja = (w, h, d, m, x, y, z) => { const o = pieza(new T.BoxGeometry(w, h, d), m, x, y, z); o.receiveShadow = true; return o; };
    const claro = mat(0xe8eef1, { roughness: .7 }), gris = mat(0x7b8b93, { metalness: .4 });
    const acril = mat(0xbfe3ee, { transparent: true, opacity: .22, roughness: .1, depthWrite: false });
    const g = grupo(caja(5, 7, .3, mat(0xf7fafb, { roughness: .95 }), 0, -.3, -.79), caja(5.3, 7.3, .3, claro, 0, -.3, -1.0), caja(1.2, 1.2, 2.2, gris, 0, -.3, -2.2),
        ...[[-2.62, -.3, .06, 7.2], [2.62, -.3, .06, 7.2]].map(([x, y, w, h]) => caja(w, h, .7, acril, x, y, -.5)), caja(5.2, .06, .7, acril, 0, -3.92, -.5),
        caja(.3, .3, 5.2, gris, 0, 3.6, 1.2), caja(3.2, 2.2, .3, claro, 0, 2.75, 4.0));
    const luz = pieza(new T.BoxGeometry(2.6, 1.5, .05), new T.MeshBasicMaterial({ color: 0xff9d5c }), 0, 2.75, 3.83);
    luz.castShadow = false;
    g.children.forEach((c) => { if (c.material === acril) c.castShadow = false; });
    g.children[g.children.length - 1].castShadow = g.children[g.children.length - 2].castShadow = false; // si no, la cabeza queda en sombra
    g.add(luz);
    pac.add(g);
    return g;
}

const M_CORDON = mat(0xd3c3d8, { roughness: .35 });

export function crear() {
    const { esc, cam, pac, aire } = crearSala(), plastico = plasticoClaro();
    cuna(pac);
    const calor = new T.SpotLight(0xffb27a, 26, 12, .7, .8, 1.6);
    calor.position.set(0, 2.2, 4.4); calor.target.position.set(0, 0, 0);
    pac.add(calor, calor.target);

    const piel = mat(0xffffff, { vertexColors: true, roughness: .5 }), pielBrazo = piel;
    const base = [.72, .36, .26];
    const tono = (x, y, z) => { const v = 1 + .05 * Math.sin(x * 8) * Math.cos(y * 7 + z * 5); return base.map((c) => c * v); };
    const tonoTronco = (x, y, z) => { const c = tono(x, y, z), k = Math.exp(-(((Math.abs(x) - .3) / .045) ** 2) - ((y - .42) / .045) ** 2) * (z > 0); return [c[0] * (1 - .25 * k), c[1] * (1 - .5 * k), c[2] * (1 - .45 * k)]; };
    const tonoCabeza = (x, y, z) => {
        const borde = y - .72 + (.5 - z) * .5 + .05 * Math.sin(x * 26) * Math.sin(z * 21);
        if (borde > .27 && Math.abs(x) < .6) { const v = .8 + .4 * Math.sin(x * 60 + y * 20); return [.06 * v, .036 * v, .03 * v]; }
        return tono(x, y, z);
    };
    const cuerpo = new T.Group(), cabeza = new T.Group();
    const tronco = pieza(malla(sdTronco, [-1.6, -2.7, -.65], [1.6, 1.4, .7], .042, tonoTronco), piel), craneo = pieza(malla(sdCabeza, [-.6, -.35, -.65], [.6, 1.35, .8], .036, tonoCabeza), piel);
    tronco.receiveShadow = craneo.receiveShadow = true;
    const panal = pieza(malla(sdPanal, [-1, -1.6, -.6], [1, -.6, .65], .045), mat(0xf4f7f8, { roughness: .95 }));
    panal.receiveShadow = true;
    cuerpo.add(tronco, panal);
    cabeza.position.copy(CUELLO);
    cabeza.add(craneo);
    pac.add(cuerpo, cabeza);

    /* Cara */
    const cara = (x, y) => enBebe(sdCabeza, x, y).p, trazoOscuro = mat(0x5a2c22), labio = mat(0xffffff, { roughness: .4 });
    const cerrados = new T.Group(), abiertos = new T.Group();
    for (const l of [-1, 1]) {
        cerrados.add(tuboPor([.1, .15, .21, .26].map((x, i) => cara(l * x, .53 - [0, .022, .022, 0][i])), .01, trazoOscuro, 14));
        cabeza.add(tuboPor([.1, .17, .25].map((x, i) => cara(l * x, .66 + [0, .015, -.01][i])), .008, mat(0x6b4030), 10));
        const o = pieza(new T.SphereGeometry(.07, 18, 12), mat(0x1d1410, { roughness: .15 })); o.position.copy(cara(l * .18, .53)); o.scale.set(1, .6, .3); abiertos.add(o);
    }
    const bocaP = cara(0, .3), boca = pieza(new T.TorusGeometry(.075, .02, 10, 28), labio), hueco = pieza(new T.SphereGeometry(.075, 18, 12), mat(0x2a0a0d, { roughness: 1 }));
    boca.position.copy(bocaP); boca.scale.set(1.15, .5, .5); hueco.position.copy(bocaP); hueco.scale.set(1.05, .3, .14);
    cabeza.add(cerrados, abiertos, boca, hueco);
    const gorro = pieza(malla((x, y, z) => corta(sdCabeza(x, y, z) - .05, .64 - y + z * .5, .04), [-.7, .1, -.75], [.7, 1.45, .8], .045), mat(0xf6c945, { roughness: .95 }));
    cabeza.add(gorro);

    /* Muñón del cordón con sus tres vasos, y el cordón largo del comienzo */
    const omb = enBebe(sdTronco, 0, -.42).p, sale = omb.clone().add(V(0, .06, .42));
    const munon = new T.Group(), carne = mat(0xe7dcea, { roughness: .4 });
    munon.add(tuboPor([omb.clone().add(V(0, 0, -.08)), omb.clone().add(V(0, 0, .15)), sale], .1, M_CORDON, 30));
    const tapa = grupo(barra(.108, .108, -.02, .012, carne, 30));
    const vasos = { vena: [0, .035, .042, 0x4a1d5e], a1: [-.045, -.04, .017, 0xb91c1c], a2: [.045, -.04, .017, 0xb91c1c] };
    for (const [x, y, r, c] of Object.values(vasos)) { const b = barra(r, r, 0, .016, mat(c, { roughness: .4 }), 20), aro = pieza(new T.TorusGeometry(r + .008, .008, 8, 24), mat(0xf6eef8, { roughness: .4 })); b.position.x = aro.position.x = x; b.position.y = aro.position.y = y; aro.position.z = .015; tapa.add(b, aro); }
    tapa.position.copy(sale);
    munon.add(tapa);
    const cinta = pieza(new T.TorusGeometry(.115, .022, 10, 28), mat(0xffffff, { roughness: .8 })); cinta.position.copy(omb).add(V(0, .005, .12));
    munon.add(cinta);
    const largo = tuboPor([sale, sale.clone().add(V(-.15, -.2, .15)), V(-.9, -1.0, .75), V(-1.5, -2.2, .1), V(-1.9, -3.6, -.3), V(-2.1, -5.5, -.4)], .1, M_CORDON, 90);
    const pinza = grupo(...[0, .2].map((d) => pieza(new T.BoxGeometry(.5, .07, .12), mat(0xfacc15, { roughness: .4 }), 0, d, 0)));
    pinza.position.set(-.42, -.62, 1.02); pinza.rotation.z = -.9;
    pac.add(munon, largo, pinza);

    /* Toalla debajo, rollo de los hombros y toalla que seca */
    const verde = mat(0x6fb7a8, { roughness: .98 }), azul = mat(0x9cc5e8, { roughness: .98 });
    const tela = (w, h, m, al) => { const g = new T.PlaneGeometry(w, h, 40, 50), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, al(p.getX(i), p.getY(i))); g.computeVertexNormals(); const o = pieza(g, m); o.material.side = T.DoubleSide; o.receiveShadow = true; return o; };
    const pliegue = (x, y) => .018 * Math.sin(x * 5 + Math.sin(y * 3)) + .015 * Math.sin(y * 7 + x);
    const mojada = tela(3.7, 5.2, verde, pliegue), seca = tela(3.7, 5.2, azul, pliegue);
    mojada.position.set(0, -.5, -.53); seca.position.set(0, -.5, -.57);
    const rollo = pieza(new T.CapsuleGeometry(.13, .9, 8, 16).rotateZ(Math.PI / 2), azul, 0, .72, -.47);
    const frota = tela(1.3, 1.1, verde, (x, y) => .5 * Math.cos(x * 1.9) - .42 + .03 * Math.sin(x * 11) * Math.cos(y * 9));
    /* Sensor de temperatura de la cuna, pegado a la piel */
    const cobre = enBebe(sdTronco, -.27, -.3), sonda = grupo(tuboPor([cobre.p.clone().addScaledVector(cobre.n, .03), cobre.p.clone().add(V(-.3, -.12, .08)), V(-.95, -.9, -.1), V(-1.7, -2.2, -.4), V(-2.4, -3.2, -.4)], .014, mat(0xe8590c, { roughness: .6 }), 40));
    const parcheT = pieza(new T.SphereGeometry(.12, 20, 12), mat(0xf5c542, { metalness: .5, roughness: .35 })); parcheT.position.copy(cobre.p); parcheT.scale.z = .18; parcheT.quaternion.setFromUnitVectors(V(0, 0, 1), cobre.n);
    sonda.add(parcheT);
    pac.add(mojada, seca, rollo, frota, sonda);

    /* Por dentro: vía aérea, pulmones y corazón */
    const dentro = new T.Group(), mPulmon = mat(0x8a3b52, { roughness: .6 }), mAire = mat(0x7dd3fc, { emissive: 0x38bdf8, emissiveIntensity: .5 });
    const pulmones = [-1, 1].map((l) => { const o = pieza(malla((x, y, z) => corta(elip(x, y, z, 0, 0, 0, .2, .44, .27), -elip(x, y, z, -l * .16, -.12, .18, .16, .2, .2), .06), [-.3, -.55, -.35], [.3, .55, .35], .04), mPulmon); o.position.set(l * .27, .42, -.03); return o; });
    const corazon = pieza(new T.SphereGeometry(.17, 24, 18), mat(0xc1272d, { roughness: .45 }), .07, .3, .16); corazon.scale.set(1, 1.15, .9); corazon.rotation.z = .5;
    const via = pieza(new T.BufferGeometry(), mAire), bronquios = [-1, 1].map((l) => tuboPor([V(0, .72, -.1), V(l * .12, .6, -.09), V(l * .25, .46, -.05)], .035, mAire, 16));
    const tapon = pieza(new T.TorusGeometry(.1, .03, 10, 24), mat(0xef4444, { emissive: 0xef4444, emissiveIntensity: .7 }));
    const moco = grupo(...[[0, 0, 0, .07], [.04, .05, -.05, .05], [-.03, -.04, .05, .055]].map(([x, y, z, r]) => pieza(new T.SphereGeometry(r, 14, 10), mat(0x7a8f2a, { roughness: .3, emissive: 0x3f4d10 }), x, y, z)));
    dentro.add(...pulmones, corazon, via, ...bronquios, tapon, moco);
    dentro.traverse((o) => { o.castShadow = false; });
    pac.add(dentro);

    /* Mascarilla y bolsa, que acompañan a la cabeza */
    const guante = mat(0x5b8fd6, { roughness: .5 }), manga = mat(0x17726f, { roughness: .9 }), gMano = malla(sdMano, [-.2, -.5, -.12], [.24, .1, .12], .018);
    const manoEn = (p, dedos, palma, brazo) => { const g = grupo(pieza(gMano, guante), brazoDe(V(0, .05, 0), brazo, guante, manga)), Y = V(...dedos).normalize().negate(), Z = V(...palma), X = V().crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y); g.quaternion.setFromRotationMatrix(g.matrix.makeBasis(X, Y, Z)); g.position.set(...p); g.scale.setScalar(2.4); return g; };
    const cy = .36, cz = .6; // centro de la mascarilla sobre boca y nariz
    const copa = grupo(barra(.27, .09, 0, .24, plastico, 32), pieza(new T.TorusGeometry(.27, .04, 12, 36), mat(0xe6f6fa, { transparent: true, opacity: .75, roughness: .3 })), barra(.08, .08, .24, .4, mat(0xf4f8f6, { roughness: .3 })));
    copa.position.set(0, cy, cz);
    const valvula = grupo(barra(.1, .1, .38, .58, mat(0xf4f8f6, { roughness: .3 })), pieza(new T.SphereGeometry(.07, 14, 10), mat(0xfacc15, { roughness: .4 }), 0, 0, .62)); valvula.position.set(0, cy, cz);
    const globo = pieza(new T.CapsuleGeometry(.29, .42, 12, 28), mat(0x3b82c4, { transparent: true, opacity: .9, roughness: .35 }), 0, cy + .62, cz + .5);
    const cola = tuboPor([V(0, cy + 1.05, cz + .5), V(.2, cy + 1.6, cz + .5), V(1.6, cy + 2, cz + .1), V(2.4, cy + 1.2, -.4)], .025, mat(0xa7f3d0, { transparent: true, opacity: .8 }), 50);
    const sella = manoEn([.85, cy + .15, cz + .25], [-1, -.05, -.22], [-.25, 0, -1], V(.35, 1.5, .5)), aprieta = manoEn([-.55, cy + .95, cz + .85], [1, -.35, -.15], [.1, -.2, -1], V(-.35, 1.7, .55));
    const ambu = grupo(copa, valvula, globo, cola, sella, aprieta);
    cabeza.add(ambu);

    /* Mano que coloca la cabeza, perilla y tubo */
    frota.add(manoEn([.05, .55, .26], [0, -1, -.1], [0, 0, -1], V(.2, 1.7, .9)));
    const guia = manoEn([-.05, 1.35, .72], [0, -1, -.35], [0, -.35, -1], V(-.3, 1.6, .7));
    cabeza.add(guia);
    const perilla = grupo(barra(.02, .05, 0, .34, mat(0x93c5fd, { roughness: .4 })), pieza(new T.SphereGeometry(.22, 24, 18), mat(0x2563eb, { roughness: .45 }), 0, 0, .54));
    const tubo = grupo(tuboPor([V(0, .3, .45), V(0, .33, .66), V(0, .38, .84), V(0, .4, .98)], .038, mat(0xdff3f8, { transparent: true, opacity: .8, roughness: .2 }), 24), pieza(new T.BoxGeometry(.36, .06, .03), mat(0xffffff, { roughness: .9 }), 0, .375, .6));
    cabeza.add(tubo);
    esc.add(perilla);

    /* Sensor de la mano derecha y electrodos */
    const muneca = V(-1.33, -.42, -.03), rojo = mat(0xff3b30, { emissive: 0xff2010, emissiveIntensity: 1.4 }), cable = mat(0x94a3b8, { roughness: .6 });
    const vuelta = pieza(new T.TorusGeometry(.115, .045, 12, 28), mat(0xf5f7fa, { roughness: .8 })); vuelta.position.copy(muneca); vuelta.rotation.x = Math.PI / 2; vuelta.scale.y = .8;
    const sensor = grupo(vuelta, pieza(new T.SphereGeometry(.05, 14, 10), rojo, muneca.x, muneca.y, muneca.z + .12), tuboPor([muneca.clone().add(V(-.1, 0, .05)), V(-1.75, -.6, -.35), V(-2.2, -1.6, -.4), V(-2.5, -3, -.3)], .02, cable, 40));
    for (const [x, y] of [[-.38, .68], [.38, .68], [.36, -.2]]) { const s = enBebe(sdTronco, x, y), d = pieza(new T.SphereGeometry(.085, 18, 12), mat(0xf8fafc)); d.position.copy(s.p); d.scale.z = .25; d.quaternion.setFromUnitVectors(V(0, 0, 1), s.n); sensor.add(d, tuboPor([s.p.clone().addScaledVector(s.n, .02), s.p.clone().add(V(x * .9, -.3, .1)), V(Math.sign(x) * 1.0, -1.0, -.1), V(1.7, -2.4, -.4), V(2.4, -3.4, -.35)], .012, cable, 40)); }
    pac.add(sensor);

    /* Compresiones */
    const pulgares = grupo(pieza(malla(sdPulgares, [-1.05, -.5, -.6], [1.05, .75, .85], .042), guante), brazoDe(V(.82, -.2, .2), V(1.5, -3.1, 1.9), guante, manga), brazoDe(V(-.82, -.2, .2), V(-1.5, -3.1, 1.9), guante, manga));
    for (const b of pulgares.children.slice(1)) for (const c of b.children) c.scale.set(1.45, 1, 1.45);
    pac.add(pulgares);
    const zona = [], pos = tronco.geometry.attributes.position, reposo = Float32Array.from(pos.array);
    for (let i = 0; i < pos.count; i++) {
        const x = reposo[i * 3], y = reposo[i * 3 + 1], z = reposo[i * 3 + 2], w = Math.exp(-(((x - PRESION[0]) / .3) ** 2) - ((y - PRESION[1]) / .3) ** 2), a = Math.exp(-((x / .5) ** 4) - ((y - .35) / .5) ** 4);
        if (z > 0 && (w > .02 || a > .02)) zona.push([i, z, w, a]);
    }
    let previo = '';
    /* El pecho sube con el aire y se hunde con los pulgares */
    const pecho = (aireDentro, hondo) => { const c = aireDentro.toFixed(3) + hondo.toFixed(3); if (c === previo) return; previo = c; for (const [i, z, w, a] of zona) pos.setZ(i, z + .13 * aireDentro * a - HONDO * hondo * w); pos.needsUpdate = true; };

    /* Catéter por la vena umbilical y jeringa */
    const venaP = sale.clone().add(V(vasos.vena[0], vasos.vena[1], .02)), cat = tuboPor([V(0, 0, -.3), V(0, 0, .2), V(.12, .12, .55), V(.5, .3, .75)], .022, mat(0xf8fafc, { roughness: .3 }), 40), cono = barra(.03, .055, 0, .14, mat(0x60a5fa, { roughness: .4 }));
    cono.position.set(.5, .3, .75); cono.quaternion.setFromUnitVectors(V(0, 0, 1), V(.88, .42, .22).normalize());
    const cateter = grupo(cat, cono);
    pac.add(cateter);
    const adrenalina = jeringa(plastico, 0xf87171);
    esc.add(adrenalina);
    const boton = { p: venaP.clone().add(V(.6, .36, .78)), n: V(.88, .42, .22).normalize() };

    const P = {
        derecha: { p: V(-1.42, -.45, .1), n: V(0, 0, 1) }, izquierda: { p: V(1.42, -.45, .1), n: V(0, 0, 1) }, pie: { p: V(-.92, -2.42, .2), n: V(0, 0, 1) },
        vena: { p: sale.clone().add(V(0, .16, .05)), n: V(0, 0, 1) }, arteria: { p: sale.clone().add(V(-.1, -.12, .05)), n: V(0, 0, 1) }
    };
    E = {
        esc, cam, pac, piel, pielBrazo, cuerpo, aire, dentro, P, VISTAS, ACCIONES, ROTULOS: {}, reponer, cuadro, golpe, zonas: {}, inst: { adrenalina, perilla }, alVerDentro: (si) => { E.dentroSi = si; },
        cabeza, cerrados, abiertos, labio, boca, hueco, gorro, munon, largo, pinza, mojada, rollo, frota, sonda, mPulmon, pulmones, corazon, via, tapon, moco, ambu, copa, valvula, sella, globo, guia, tubo, sensor, rojo, pulgares, pecho, cateter, venaP, boton,
        toque: 9, comp: 9
    };
    return E;
}

/* La cabeza gira sobre el cuello. Doblada cierra la vía aérea. */
const DOBLADA = .42;
function ponerCabeza(a) {
    E.cabeza.rotation.x = a;
    E.cabeza.updateMatrix();
    const enCabeza = (x, y, z) => V(x, y, z).applyMatrix4(E.cabeza.matrix), pts = [enCabeza(0, .42, .6), enCabeza(0, .42, .3), enCabeza(0, .3, .08), enCabeza(0, .06, .02), V(0, .9, -.1), V(0, .72, -.1)];
    const cierra = Math.max(0, a / DOBLADA);
    E.via.geometry.dispose();
    E.via.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 50, mezcla(.055, .026, cierra), 12);
    E.tapon.position.copy(enCabeza(0, .1, .04));
    E.tapon.rotation.x = Math.PI / 2 + a;
    E.tapon.visible = cierra > .3;
    E.moco.position.copy(enCabeza(0, .36, .3));
}

function reponer() {
    E.pac.rotation.x = -80 * Math.PI / 180;
    E.pac.position.set(0, 0, 0);
    for (const k of ['cerrados', 'largo', 'mojada', 'moco']) E[k].visible = true;
    for (const k of ['abiertos', 'gorro', 'munon', 'pinza', 'rollo', 'frota', 'sonda', 'ambu', 'guia', 'tubo', 'sensor', 'pulgares', 'cateter']) E[k].visible = false;
    for (const k of ['copa', 'sella', 'valvula']) E[k].visible = true;
    E.ambu.position.set(0, 0, 0); E.ambu.rotation.set(0, 0, 0);
    E.piel.roughness = .22; // mojado
    E.infla = E.fuerte = E.fase = 0; E.moco.scale.setScalar(1); E.toque = E.comp = 9;
    E.pecho(0, 0);
    ponerCabeza(DOBLADA);
}
const espera = (seg) => anima(seg, () => {});
/* Con cada toque se aprieta la bolsa; en el 3 a 1, solo en el cuarto tiempo */
function golpe(n) {
    if (E.paso === 'tresuno' && n % 4) E.comp = 0; else E.toque = 0;
}
const fuga = () => soplo({ p: V(-.3, .36, .62).applyMatrix4(E.cabeza.matrix), n: V(-1, .1, .3).normalize() }, 1.2);

const ACCIONES = {
    async nacer() {
        E.pinza.visible = true;
        await anima(1, (u) => { E.pinza.position.z = 1.02 + 1.2 * (1 - suave(u)); });
        await espera(.5);
        E.largo.visible = false; E.munon.visible = true;
        await anima(.9, (u) => { E.pinza.position.x = -.42 - 2.2 * suave(u); E.pinza.position.z = 1.02 + suave(u); });
        E.pinza.visible = false; E.pinza.position.x = -.42;
    },
    async secar() {
        E.frota.visible = true;
        await anima(3.6, (u) => {
            const y = u < .65 ? .35 + .3 * Math.sin(u * 12) : 1.9, z = u < .65 ? .56 : .62; // el tronco y después la cabeza
            E.frota.position.set(.16 * Math.sin(u * 40), y, z);
            E.frota.rotation.z = .2 * Math.sin(u * 22);
            E.piel.roughness = mezcla(.22, .55, u);
        });
        E.frota.visible = E.mojada.visible = false;
        await espera(.6);
    },
    async posicion() {
        E.guia.visible = true;
        await espera(.4);
        E.rollo.visible = true;
        await anima(1.7, (u) => ponerCabeza(mezcla(DOBLADA, 0, suave(u))));
        await espera(.7);
        E.guia.visible = false;
    },
    async mascarilla() {
        E.ambu.visible = true;
        await anima(1.2, (u) => { const v = 1 - suave(u); E.ambu.position.set(0, .7 * v, 1.6 * v); });
        await espera(.4);
    },
    async sensor() { E.sensor.visible = true; await espera(1.4); },
    async corregir() {
        await anima(.8, (u) => { const v = suave(u); E.ambu.position.set(0, .15 * v, .4 * v); E.ambu.rotation.x = -.15 * v; });
        await anima(.9, (u) => { const v = 1 - suave(u); E.ambu.position.set(0, .15 * v, .4 * v); E.ambu.rotation.x = -.15 * v; });
        await espera(1.4);
    },
    async aspirar() {
        const n = V(0, .1, 1).normalize(), boca = { p: V(0, .3, .5), n }, nariz = { p: V(-.03, .43, .62), n };
        const lleva = async (s, fondo) => { const q = { p: s.p.clone().applyMatrix4(E.cabeza.matrix), n: s.n }; await anima(.7, (u) => apuntar(E.inst.perilla, q, mezcla(.9, fondo, suave(u)))); return q; };
        await anima(.6, (u) => { E.ambu.position.set(0, .9 * suave(u), 1.1 * suave(u)); });
        let q = await lleva(boca, 0);
        await anima(.8, (u) => { E.inst.perilla.children[1].scale.setScalar(mezcla(.75, 1, u)); E.moco.scale.setScalar(Math.max(.01, 1 - u)); });
        E.moco.visible = false;
        await anima(.4, (u) => apuntar(E.inst.perilla, q, .6 * suave(u)));
        q = await lleva(nariz, .02);
        await espera(.4);
        await anima(.5, (u) => apuntar(E.inst.perilla, q, 1.2 * suave(u)));
        E.inst.perilla.visible = false;
        await anima(.7, (u) => { const v = 1 - suave(u); E.ambu.position.set(0, .9 * v, 1.1 * v); });
        await espera(1);
    },
    async presion() { E.fuerte = 1; await espera(4.2); },
    async via() {
        await anima(.7, (u) => { E.ambu.position.set(0, .9 * suave(u), 1.1 * suave(u)); });
        E.tubo.visible = true;
        await anima(1.2, (u) => { E.tubo.position.set(0, .25 * (1 - suave(u)), .9 * (1 - suave(u))); });
        E.copa.visible = E.sella.visible = false;
        await anima(.8, (u) => { const v = 1 - suave(u); E.ambu.position.set(0, mezcla(.04, .9, v), mezcla(-.02, 1.1, v)); });
        await espera(1.2);
    },
    async pulgares() {
        E.pulgares.visible = true;
        await anima(1.1, (u) => E.pulgares.position.set(0, -.6 * (1 - suave(u)), 1.4 * (1 - suave(u))));
        await espera(.4);
    },
    async acceso() {
        E.cateter.visible = true;
        await anima(1.8, (u) => E.cateter.position.copy(E.venaP).add(V(0, 0, .5 * (1 - suave(u)))));
        await espera(.6);
    },
    async adrenalina() {
        const g = E.inst.adrenalina, liquido = g.children[3];
        await anima(.8, (u) => apuntar(g, E.boton, mezcla(1, 0, suave(u))));
        await anima(1.4, (u) => { liquido.scale.y = 1 - .92 * u; liquido.position.z = .33 - .14 * u; });
        await anima(.6, (u) => apuntar(g, E.boton, 1.1 * suave(u)));
        g.visible = false; liquido.scale.y = 1; liquido.position.z = .33;
    },
    async suspender() {
        await anima(1, (u) => E.pulgares.position.set(0, -.9 * suave(u), 1.8 * suave(u)));
        E.pulgares.visible = false;
        await espera(1.4);
    },
    async oxigeno() {
        await espera(1.6);
        await anima(.8, (u) => { E.ambu.position.set(0, 1.1 * suave(u), 1.4 * suave(u)); });
        E.ambu.visible = E.tubo.visible = false;
        E.cerrados.visible = false; E.abiertos.visible = true;
        await espera(1);
    },
    async cuidar() {
        E.sonda.visible = true;
        await anima(1, (u) => { E.sonda.position.set(0, 0, .8 * (1 - suave(u))); });
        await espera(1.2);
    }
};

const AZUL = new T.Color(.46, .66, 1.12), ROSA = new T.Color(1, 1, 1), VACIO = new T.Color(0x7a3048), LLENO = new T.Color(0xf2a3b3);
function cuadro({ st, v, s, late, dt, reloj, ocupado }) {
    const hecho = (id) => window.simHecho(st, id), p = window.SIM_CASOS.neonatal.pasos[st.paso], marca = !!(p && p.compas) && !st.fin && !ocupado;
    E.paso = p ? p.id : '';
    E.toque += dt; E.comp += dt;
    /* Ventilación: con el botón va al toque; después, la enfermera sigue sola a 40 por minuto, o entre compresiones */
    const lista = E.ambu.visible && E.ambu.position.z < .1 && st.fin !== 'paro', ciclo = v.rcp ? 2 : 1.5;
    if (lista && !marca && hecho('ritmo')) {
        const f = reloj % ciclo / ciclo;
        if (f < E.fase) E.toque = 0;
        if (v.rcp) { const k = f * 4; if (k < 3) E.comp = (k % 1) * .5; }
        E.fase = f;
    }
    const aprieta = E.toque < .35 ? Math.sin(E.toque / .35 * Math.PI / 2) : Math.max(0, 1 - (E.toque - .35) / .45);
    E.globo.scale.set(1 - .35 * aprieta, 1 - .08 * aprieta, 1 - .35 * aprieta);
    if (lista && E.toque < dt && !hecho('corregir') && !quietoFuga()) fuga();
    const util = E.fuerte && hecho('presion') || E.fuerte && ocupado, solo = hecho('oxigeno');
    E.infla = solo ? .45 + .45 * s : util && lista ? aprieta : lista ? .06 * aprieta : 0;
    if (st.fin === 'paro') E.infla = 0;
    const hondo = E.comp < .26 ? Math.sin(E.comp / .26 * Math.PI) : 0;
    E.pecho(E.infla, E.pulgares.visible ? hondo : 0);
    if (E.pulgares.visible && !ocupado) E.pulgares.position.set(0, 0, -HONDO * .9 * hondo);
    /* Pulmones: se abren cuando entra el aire */
    const abre = util || solo ? .82 + .3 * E.infla : .55 + .05 * E.infla;
    for (const o of E.pulmones) o.scale.setScalar(mezcla(o.scale.x, abre, .5));
    E.mPulmon.color.copy(VACIO).lerp(LLENO, Math.max(0, (E.pulmones[0].scale.x - .55) / .5));
    E.corazon.scale.setScalar(1 + .12 * late);
    /* Color: sigue a la oxigenación */
    const rosa = st.fin === 'paro' ? 0 : Math.max(0, Math.min(1, (st.ox - 40) / 45));
    E.piel.color.copy(AZUL).lerp(ROSA, rosa);
    E.labio.color.setRGB(mezcla(.3, .68, rosa), mezcla(.2, .2, rosa), mezcla(.42, .2, rosa));
    E.gorro.visible = hecho('secar') && !E.dentroSi; // si no, tapa la cabeza transparente
    E.rojo.emissiveIntensity = .7 + 1.2 * late;
    const abierta = solo ? .5 + .4 * Math.max(0, Math.sin(reloj * .9)) : .6;
    E.boca.scale.y = abierta; E.hueco.scale.y = abierta * .7;
    if (solo && !ocupado) E.cabeza.rotation.y = .14 * Math.sin(reloj * .5); else E.cabeza.rotation.y = 0;
}
const quietoFuga = () => E.aire.some((b) => b.visible);
