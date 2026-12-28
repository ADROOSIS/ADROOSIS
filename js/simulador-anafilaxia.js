/*
 * Escena 3D del simulador de anafilaxia: el paciente con ronchas, el corte del muslo con la aguja, el bronquio por dentro y la bomba de adrenalina.
 * Los pasos y el paciente simulado están en js/simulador-datos.js; la ventana, en js/simulador-3d.js.
 */
import { T, V, mezcla, suave, sdCuerpo, gradiente, enPiel, mat, METAL, pieza, grupo, barra, tuboPor, crearMundo, cateter, jeringa, crearBomba } from './simulador-cuerpo.js';
import { anima, entraSale } from './simulador-3d.js';

let E = null;

const VISTAS = {
    general: { t: [0, -.3, .2], d: [-.25, -.6, 1], r: 11, eje: .8 },
    pecho: { t: [0, 1.2, .4], d: [-.25, -.5, 1], r: 6, eje: .8 },
    cara: { t: [0, 1.95, .5], d: [-.4, -.35, 1], r: 4.6, eje: .75 },
    cuerpo: { t: [0, -.5, .3], d: [-.3, -.5, 1], r: 10, eje: .85 },
    lado: { t: [0, -1.1, .1], d: [-1, -.3, .42], r: 12.5, eje: .8 },
    picadura: { t: [-1.38, -.3, .2], d: [-.4, -.25, 1], r: 3.3, eje: .8 },
    vena: { t: [1.25, -.4, .2], d: [.5, -.35, 1], r: 4.2, eje: .8 },
    aguja: { t: [0, .55, 0], d: [.16, .22, 1], r: 8.6, eje: 0, zona: 'corte' },
    bronquio: { t: [0, 0, 0], d: [.1, .06, 1], r: 8.2, eje: 0, zona: 'bronquio' },
    bomba: { t: [.1, .85, 0], d: [.12, .1, 1], r: 10.2, eje: 0, zona: 'bomba' }
};
const ROTULOS = {
    corte: [['Piel', -1.15, .93], ['Grasa', -1.1, .45], ['Músculo', -1.0, -.75]],
    get bronquio() { return [['Músculo del bronquio', 0, 1.95], [window.simHecho(E.st, 'pito') ? 'Se abre' : 'Paso del aire, muy estrecho', 0, -1.95]]; },
    get bomba() { return [[window.simHecho(E.st, 'goteo') ? 'Adrenalina: 1 mg en 100 mL' : 'Solución salina', 0, 3.05], ['mL por hora', -.35, -.78]]; }
};
const espera = (s) => anima(s, () => {});
const lim = (u) => Math.max(0, Math.min(1, u));
const azar = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

/* ---------- Ronchas: capa sobre la piel, pálida en el centro y roja en el borde ---------- */

const RONCHAS = [...Array.from({ length: 46 }, (_, i) => { const p = enPiel(-.75 + 2.1 * azar(i + 1), 112 + 66 * azar(i + 60), i % 2 ? 1 : -1); return [p.x, p.y, p.z, .07 + .11 * azar(i + 130)]; }),
    [-.24, 2.2, .4, .09], [.27, 2.08, .36, .08], [-.2, 1.72, .22, .1], [.16, 1.58, .22, .12], [1.2, .3, .1, .12], [1.3, 0, .15, .1], [1.42, -.3, .2, .1], [1.24, .62, .1, .13]];
function crearRonchas(cuerpo) {
    const g = cuerpo.geometry.clone(), p = g.attributes.position, n = g.attributes.normal, ind = g.index.array, c = new Float32Array(p.count * 4), usa = [];
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), borde = .025 * Math.sin(x * 23 + y * 11) + .02 * Math.sin(y * 31 + z * 17);
        let d = 1;
        for (const [a, b, e, r] of RONCHAS) d = Math.min(d, Math.hypot(x - a, y - b, z - e) - r + borde);
        const alto = lim(.5 - d / .05), centro = lim(-d / .07);
        c.set([mezcla(.74, .82, centro), mezcla(.13, .44, centro), mezcla(.1, .32, centro), Math.max(alto * .95, .5 * lim(1 - d / .13))], i * 4);
        const s = .006 + .022 * alto;
        p.setXYZ(i, x + n.getX(i) * s, y + n.getY(i) * s, z + n.getZ(i) * s);
    }
    for (let i = 0; i < ind.length; i += 3) if (c[ind[i] * 4 + 3] + c[ind[i + 1] * 4 + 3] + c[ind[i + 2] * 4 + 3] > 0) usa.push(ind[i], ind[i + 1], ind[i + 2]);
    g.setIndex(usa); g.setAttribute('color', new T.BufferAttribute(c, 4));
    const o = new T.Mesh(g, mat(0xffffff, { vertexColors: true, transparent: true, depthWrite: false, roughness: .5 }));
    o.receiveShadow = true; cuerpo.add(o);
    return o;
}

/* ---------- Corte del muslo: piel, grasa y músculo ---------- */

function crearCorte(plastico) {
    const zona = new T.Group(), capa = (y0, y1, m) => { const o = pieza(new T.BoxGeometry(3.4, y1 - y0, 1.3), m, 0, (y0 + y1) / 2, 0); o.receiveShadow = true; return o; };
    zona.add(capa(-1.9, .1, mat(0x9d2f2b, { roughness: .55 })), capa(.1, .82, mat(0xe9bb55, { roughness: .6 })), capa(.82, 1.02, mat(0xc98a66, { roughness: .6 })));
    /* Fibras del músculo, lóbulos de grasa y vasos pequeños */
    const fibra = mat(0xb9443c, { roughness: .5 }), lobulo = mat(0xf3cf73, { roughness: .5 }), vaso = mat(0xdc2626, { roughness: .4 });
    for (let i = 0; i < 9; i++) { const y = -.06 - i * .21; zona.add(tuboPor([-1.69, -.85, 0, .85, 1.69].map((x, k) => V(x, y + .03 * Math.sin(i * 2 + k), .65)), .075, fibra, 24)); }
    for (let i = 0; i < 22; i++) { const o = pieza(new T.SphereGeometry(.13 + .04 * azar(i), 14, 10), lobulo, -1.56 + (i % 11) * .312, i < 11 ? .3 : .6, .62); o.scale.z = .35; o.castShadow = false; zona.add(o); }
    for (const y of [-.36, -.98, -1.55]) zona.add(tuboPor([V(-1.68, y, .7), V(-.9, y + .1, .73), V(-.1, y - .08, .73), V(.8, y + .08, .73), V(1.68, y - .04, .7)], .035, vaso, 40));
    /* Jeringa con aguja larga: el origen es la punta y apunta hacia abajo */
    const claro = mat(0xe2f3fb, { transparent: true, opacity: .5, roughness: .1, depthWrite: false }), liquido = pieza(new T.CylinderGeometry(.14, .14, .7, 20).translate(0, .35, 0), mat(0xfde68a, { transparent: true, opacity: .9 }), 0, 1.98, 0), embolo = pieza(new T.CylinderGeometry(.15, .15, .06, 20), mat(0x1f2937), 0, 2.7, 0), vara = pieza(new T.CylinderGeometry(.045, .045, 1, 12), plastico, 0, 3.2, 0), pulgar = pieza(new T.CylinderGeometry(.19, .19, .06, 20), claro, 0, 3.7, 0);
    const aguja = grupo(pieza(new T.CylinderGeometry(.026, .012, 1.72, 12), METAL, 0, .86, 0), pieza(new T.CylinderGeometry(.13, .06, .24, 16), mat(0x2563eb, { roughness: .4 }), 0, 1.83, 0), pieza(new T.CylinderGeometry(.17, .17, 1.35, 24), claro, 0, 2.63, 0), liquido, embolo, vara, pulgar);
    aguja.position.z = .74; zona.add(aguja);
    /* El medicamento se riega entre las fibras */
    const nube = Array.from({ length: 16 }, (_, i) => { const o = pieza(new T.SphereGeometry(.1, 12, 8), mat(0xfde68a, { transparent: true, opacity: 0, depthWrite: false, emissive: 0xfacc15, emissiveIntensity: .35 }), 0, 0, .78); o.castShadow = false; zona.add(o); return o; });
    const empuja = (u) => { liquido.scale.y = Math.max(.02, 1 - u); embolo.position.y = 2.7 - .69 * u; vara.position.y = 3.2 - .69 * u; pulgar.position.y = 3.7 - .69 * u; };
    zona.position.set(100, 0, 0);
    return { corte: zona, aguja, nube, empuja };
}

/* ---------- Bronquio por dentro: anillos hacia el fondo ---------- */

function crearBronquio() {
    const zona = new T.Group(), n = 11, mucosa = [], musculo = [];
    for (let i = 0; i < n; i++) {
        const k = 1 - .8 * i / n, c = (r, g, b) => new T.Color(r * k, g * k, b * k);
        const a = pieza(new T.TorusGeometry(1.22, .46, 18, 56), mat(c(.86, .38, .36), { roughness: .32 }), 0, 0, -i * .42), b = pieza(new T.TorusGeometry(1.72, .17, 12, 56), mat(c(.55, .12, .12), { roughness: .6 }), 0, 0, -i * .42 + .12);
        for (const o of [a, b]) o.receiveShadow = true;
        mucosa.push(a); musculo.push(b); zona.add(a, b);
    }
    const fondo = pieza(new T.SphereGeometry(1.7, 24, 16), new T.MeshBasicMaterial({ color: 0x12060a }), 0, 0, -6.2); zona.add(fondo);
    const moco = [0, 1, 2, 3, 4].map((i) => { const o = pieza(new T.SphereGeometry(.15 + .05 * azar(i + 3), 16, 12), mat(0xe8e6b0, { transparent: true, opacity: .75, roughness: .15 })); o.userData.a = i * 1.35 + .5; o.userData.z = .25 - i * .5; zona.add(o); return o; });
    const aire = Array.from({ length: 18 }, (_, i) => { const o = pieza(new T.SphereGeometry(.05, 8, 6), mat(0x9fd8ea, { transparent: true, opacity: .9, emissive: 0x7dd3fc, emissiveIntensity: .8 })); o.userData.a = i * 2.4; o.userData.r = .25 + .65 * azar(i + 9); o.castShadow = false; zona.add(o); return o; });
    zona.position.set(130, 0, 0);
    return { bronquio: zona, mucosa, musculo, moco, soplo: aire, viaje: 0 };
}

/* ---------- Escena ---------- */

export function crear() {
    const m = crearMundo(), { esc, pac, cara, cuerpo, codo, manta, enCara, plastico } = m, hombro = codo.parent;
    m.discos.children[0].position.y = m.discos.children[1].position.y = .4;
    const piel = crearRonchas(cuerpo);
    /* Ronchas del brazo derecho, que es otra pieza */
    const rojo = mat(0xc9563f, { transparent: true, depthWrite: false, roughness: .5 }), claro = mat(0xdfa085, { transparent: true, depthWrite: false, roughness: .5 }), delBrazo = [];
    for (const [g, y, a, r, l] of [[hombro, -.18, .5, .262, .13], [hombro, -.5, 1.2, .225, .1], [hombro, -.75, .1, .2, .11], [codo, -.62, .9, .137, .08], [codo, -.72, -.1, .125, .07], [codo, -.12, -.2, .172, .08]]) {
        const h = grupo(...[[rojo, 1.3], [claro, .95]].map(([mt, e], i) => { const o = pieza(new T.SphereGeometry(l * e, 18, 12), mt); o.scale.set(1, 1.2, i ? .26 : .14); o.castShadow = false; return o; }));
        const n = V(-Math.sin(a), 0, Math.cos(a)); h.position.set(n.x * r, y, n.z * r); h.quaternion.setFromUnitVectors(V(0, 0, 1), n); g.add(h); delBrazo.push(h);
    }
    /* Labios y párpados que se hinchan */
    const labio = mat(0xa8483f, { roughness: .4 }), labios = grupo(...[2.098, 2.052].map((y) => tuboPor([-.13, -.07, 0, .07, .13].map((x) => enCara(x, y)), .026, labio, 16)));
    const parpados = [-1, 1].map((l) => { const p = enCara(l * .155, 2.29), o = pieza(new T.SphereGeometry(.082, 20, 14), mat(new T.Color(.62, .27, .18), { roughness: .5 }), p.x, p.y + .014, p.z - .025); cara.add(o); return o; });
    cara.add(labios);
    /* Picadura con el aguijón y su bolsita de veneno, y la tarjeta que lo raspa */
    const aguijon = grupo(barra(.004, .012, 0, .05, mat(0x1c1210)), pieza(new T.SphereGeometry(.022, 14, 10), mat(0xc79a4b, { roughness: .4 }), 0, 0, .065)), bulto = pieza(new T.SphereGeometry(.13, 24, 16), mat(0xc85a45, { roughness: .45 }), 0, 0, 0), sitio = grupo(bulto, aguijon);
    bulto.scale.z = .3; aguijon.position.z = .035; sitio.position.set(-.02, -.36, .168); codo.add(sitio);
    const tarjeta = pieza(new T.BoxGeometry(.34, .5, .012), mat(0x2dd4bf, { roughness: .4 })); codo.add(tarjeta);
    /* Vaso del nebulizador bajo la mascarilla */
    const vaso = grupo(pieza(new T.CylinderGeometry(.09, .06, .26, 20), plastico, 0, 0, 0), pieza(new T.CylinderGeometry(.075, .055, .1, 20), mat(0x7dd3fc, { transparent: true, opacity: .8 }), 0, -.07, 0), tuboPor([V(0, -.13, 0), V(.05, -.4, .05), V(.5, -.7, .1), V(1.3, -.6, -.2)], .018, plastico, 30));
    vaso.position.set(0, 1.76, .62); cara.add(vaso);
    /* Cojines bajo las piernas */
    const cojin = grupo(...[0, 1].map((i) => { const o = pieza(new T.CapsuleGeometry(.24, 1.7, 8, 20).rotateZ(Math.PI / 2), mat(i ? 0xbfe3e6 : 0xf5f9fa, { roughness: .95 }), 0, -4.0, -.5 + i * .36); o.scale.y = 1.8; o.receiveShadow = true; return o; }));
    pac.add(cojin);

    const n0 = pac.children.length, vena = cateter(pac, plastico), cat = pac.children.slice(n0);
    const inst = { adrenalina: jeringa(plastico, 0xfde68a), tubo: jeringa(plastico, 0x991b1b) };
    esc.add(...Object.values(inst));
    const enMuslo = { p: V(-.74, -2.5, .4), n: V(-.62, 0, .73).normalize() }, enHombro = V(1.12, .72, .2), panza = enPiel(-.45, 160, 1);
    const P = { muslo: enMuslo, hombro: { p: enHombro, n: gradiente(sdCuerpo, enHombro) }, barriga: { p: panza, n: gradiente(sdCuerpo, panza) } };

    const { zona, ...bomba } = crearBomba(), corte = crearCorte(plastico), bronquio = crearBronquio();
    zona.position.set(160, 0, 0);
    esc.add(zona, corte.corte, bronquio.bronquio);
    E = { ...m, ...bomba, ...corte, ...bronquio, P, ronchas: piel, delBrazo, rojo, claroR: claro, labios, parpados, aguijon, bulto, tarjeta, vaso, cojin, vena, cat, inst, zonas: { corte: corte.corte, bronquio: bronquio.bronquio, bomba: zona }, VISTAS, ACCIONES, ROTULOS, reponer, cuadro, alVerDentro: () => {}, echado: 0, st: null };
    return E;
}

/* 0: medio sentado. 1: acostado y con las piernas en alto. */
const CADERA = V(0, -1.25, -.35);
function posicion(u) {
    E.pac.rotation.x = mezcla(-54, -74, u) * Math.PI / 180;
    E.manta.rotation.x = -.2 * u;
    E.manta.position.copy(CADERA).sub(CADERA.clone().applyQuaternion(E.manta.quaternion));
    E.cojin.visible = u > .5;
}
function reponer() {
    E.echado = 0; posicion(0); E.brazo(0);
    E.mascara.visible = E.bolsa.visible = E.vaso.visible = E.tarjeta.visible = false;
    E.aguijon.visible = true;
    E.cat.forEach((o) => { o.visible = false; });
    E.aguja.position.y = 1.5; E.empuja(0);
    E.nube.forEach((o) => { o.material.opacity = 0; });
}

const inyecta = () => entraSale(E.inst.adrenalina, E.P.muslo, -.06, 1);
const ACCIONES = {
    sitio: () => espera(.4),
    async hondo() {
        await anima(1.1, (u) => { E.aguja.position.y = mezcla(1.5, -.62, suave(u)); });
        await anima(1.8, (u) => {
            E.empuja(u);
            E.nube.forEach((o, i) => { const k = lim(u * 1.6 - i * .03), a = i * 2.4; o.position.set(Math.cos(a) * k * .72 * Math.sqrt(i / 16), -.66 + Math.sin(a) * k * .5 * Math.sqrt(i / 16), .8); o.scale.setScalar(.5 + 1.3 * k); o.material.opacity = .6 * k; });
        });
        await anima(.9, (u) => { E.aguja.position.y = mezcla(-.62, 1.5, suave(u)); });
        await anima(1.6, (u) => E.nube.forEach((o, i) => { o.position.x += .012 * Math.sign(Math.cos(i * 2.4)); o.material.opacity = .6 * (1 - u); }));
    },
    async acostar() { await anima(1.6, (u) => { E.echado = suave(u); }); await espera(.8); },
    async aguijon() {
        E.tarjeta.visible = true;
        await anima(1.2, (u) => { E.tarjeta.position.set(mezcla(.42, -.36, suave(u)), -.36, .4); E.tarjeta.rotation.set(0, .9, 0); if (u > .5) E.aguijon.visible = false; });
        E.tarjeta.visible = false; await espera(.6);
    },
    async aire() { E.mascara.visible = E.bolsa.visible = true; await anima(1, (u) => { E.mascara.position.z = mezcla(1.4, .4, suave(u)); E.bolsa.position.z = mezcla(1.6, .62, suave(u)); }); await espera(1.2); },
    async via() { E.cat.forEach((o) => { o.visible = true; }); await espera(1.3); },
    suero: () => espera(1.8),
    segunda: inyecta,
    async pito() { E.bolsa.visible = false; E.vaso.visible = true; await espera(5); },
    goteo: () => espera(1.8),
    exceso: () => espera(2.4),
    triptasa: () => entraSale(E.inst.tubo, E.vena, .16, 1.3),
    parar: () => espera(.6),
    remitir: () => espera(.8)
};

const calma = window.matchMedia('(prefers-reduced-motion: reduce)');
const LABIOS = [new T.Color(0xa8483f), new T.Color(0x54406b)];
function cuadro({ st, s, dt, reloj }) {
    const hecho = (k) => window.simHecho(st, k);
    E.st = st;
    posicion(E.echado);
    /* Piel, labios y párpados */
    E.ronchas.material.opacity = st.ronchas; E.rojo.opacity = .4 * st.ronchas; E.claroR.opacity = .8 * st.ronchas;
    E.labios.position.z = -.012 * (1 - st.ronchas);
    E.labios.children.forEach((o) => { o.material.color.copy(LABIOS[0]).lerp(LABIOS[1], lim((88 - st.spo2) / 10)); });
    E.labios.scale.set(1, 1, 1 + .045 * st.ronchas);
    E.parpados.forEach((o) => { o.scale.set(1.15, .3 + .4 * st.ronchas, .25 + .45 * st.ronchas); });
    E.bulto.scale.set(1, 1, .14 + .2 * st.ronchas);
    /* Temblor por exceso de adrenalina */
    const tiembla = hecho('goteo') && !hecho('exceso') && !calma.matches ? 1 : 0;
    E.codo.rotation.z = tiembla * .03 * Math.sin(reloj * 48);

    /* Bronquio: el músculo aprieta y la pared se hincha */
    const paso = mezcla(1.35, .1, st.cierre) + .05 * s * (1 - st.cierre); // radio por donde pasa el aire
    const grueso = mezcla(.27, .52, st.cierre);
    E.mucosa.forEach((o, i) => { const g = grueso + .03 * Math.sin(i * 1.9), k = (paso + g) / 1.22; o.scale.set(k, k * (1 - .06 * st.cierre * Math.sin(i * 2.3)), g / .46); });
    E.musculo.forEach((o) => { o.scale.setScalar((paso + 2 * grueso + .1) / 1.72); });
    E.moco.forEach((o) => { const r = paso + .04; o.position.set(Math.cos(o.userData.a) * r, Math.sin(o.userData.a) * r, o.userData.z); o.scale.setScalar(mezcla(.55, 1, st.cierre)); });
    E.viaje += dt * mezcla(1.7, .35, st.cierre) * (s >= 0 ? -1 : 1);
    E.soplo.forEach((o, i) => { const f = ((E.viaje + i / 18) % 1 + 1) % 1, r = o.userData.r * paso * .85; o.position.set(Math.cos(o.userData.a) * r, Math.sin(o.userData.a) * r, 1.6 - 5.4 * f); o.visible = i < mezcla(18, 5, st.cierre); });
    /* Niebla del nebulizador frente a la mascarilla */
    E.aire.forEach((o, i) => { const f = (reloj * .35 + i / 16) % 1, a = i * 2.4; o.visible = E.vaso.visible && !hecho('goteo'); if (o.visible) { o.position.copy(E.pac.localToWorld(V(Math.cos(a) * .3 * f, 2.05 + Math.sin(a) * .2 * f, .6 + .5 * f))); o.scale.setScalar(1 + 2 * f); o.material.opacity = .4 * (1 - f); } });

    /* Bomba */
    const pasa = hecho('exceso') ? 20 : hecho('goteo') ? 35 : 0;
    E.letras.pon(pasa, pasa ? 0x4ade80 : 0xf87171);
    E.luz.material.color.set(pasa ? 0x22c55e : 0xef4444); E.luz.material.emissive.copy(E.luz.material.color);
    const f = reloj * .9 % 1;
    E.gota.visible = !!pasa; E.gota.position.set(0, 1.76 - .26 * f * f, .1);
}
