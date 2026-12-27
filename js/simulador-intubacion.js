/*
 * Escena 3D del simulador de intubación: la paciente, la cabeza cortada por la mitad y la laringe vista desde la boca.
 * Los pasos y la paciente simulada están en js/simulador-datos.js; la ventana, en js/simulador-3d.js.
 */
import { T, V, mezcla, suave, sdCuerpo, gradiente, mat, METAL, pieza, grupo, barra, tuboPor, crearMundo } from './simulador-cuerpo.js';
import { anima, apuntar, entraSale } from './simulador-3d.js';

let E = null;

const VISTAS = {
    general: { t: [0, .75, .1], d: [-.85, -.35, 1], r: 8, eje: .45 },
    lado: { t: [-.1, 1.75, .3], d: [-1, .1, .42], r: 4.3, eje: 0 },
    via: { t: [-.1, 1.85, .62], d: [-1, .12, .5], r: 5.4, eje: 0 },
    vena: { t: [1.3, -.35, .2], d: [.55, -.35, 1], r: 3.6, eje: .7 },
    boca: { t: [0, 2.02, .4], d: [0, .75, 1], r: 2.7, eje: -.35 },
    corte: { t: [.25, .72, 0], d: [-.08, .06, 1], r: 9.4, zona: 'corte' },
    glotis: { t: [0, .1, 0], d: [0, 0, 1], r: 5.6, zona: 'glotis' }
};
/* Nombres sobre los cortes: texto, x, y */
const ROTULOS = {
    corte: [['Lengua', .95, 2.2], ['Epiglotis', 1.3, 1.62], ['Cuerdas vocales', 2.25, 1.3], ['Tráquea', 2.6, .1], ['Esófago', 2.45, -1.0], ['Paladar', -.62, 1.02]],
    glotis: [['Lengua', 1.05, 1.45], ['Epiglotis', -.82, .78], ['Cuerdas vocales', .85, .12], ['Esófago', .72, -1.02]]
};

/* ---------- Dibujo de los cortes ---------- */

const puntosDe = (pts, cerrada, n) => new T.CatmullRomCurve3(pts.map(([x, y]) => V(x, y, 0)), cerrada, 'centripetal').getPoints(n);
/* Placa con una silueta: z es la cara que se ve. */
function placa(pts, m, z, grosor = .01) {
    const g = new T.ExtrudeGeometry(new T.Shape(pts.map((p) => new T.Vector2(p.x, p.y))), { depth: grosor, bevelEnabled: false, curveSegments: 1 });
    const o = pieza(g, m, 0, 0, z - grosor);
    o.castShadow = false; o.receiveShadow = true;
    return o;
}
/* Cinta de ancho variable: [x, y, ancho] */
function cinta(pts, m, z, grosor = .01) {
    const eje = puntosDe(pts, false, 60), a = [], b = [];
    eje.forEach((p, i) => {
        const q = eje[Math.min(60, i + 1)], r = eje[Math.max(0, i - 1)], d = V(q.x - r.x, q.y - r.y, 0).normalize();
        const k = i / 60 * (pts.length - 1), j = Math.min(pts.length - 2, Math.floor(k)), w = mezcla(pts[j][2], pts[j + 1][2], k - j) / 2;
        a.push(V(p.x - d.y * w, p.y + d.x * w, 0)); b.push(V(p.x + d.y * w, p.y - d.x * w, 0));
    });
    return placa([...a, ...b.reverse()], m, z, grosor);
}
const encoge = (pts, k) => pts.map((p, i) => { const q = pts[(i + 1) % pts.length], r = pts[(i - 1 + pts.length) % pts.length], d = V(q.x - r.x, q.y - r.y, 0).normalize(); return V(p.x + d.y * k, p.y - d.x * k, 0); });
const ovalo = (x, y, rx, ry, m, z, giro = 0) => { const o = pieza(new T.SphereGeometry(1, 28, 18), m, x, y, z); o.scale.set(rx, ry, .03); o.rotation.z = giro; o.castShadow = false; return o; };

/* Laringoscopio de hoja curva: el origen es el talón de la hoja, en la boca. x hacia los pies, y hacia el techo. */
function laringoscopio() {
    const hoja = cinta([[0, 0, .1], [.08, -.5, .09], [.3, -1.02, .08], [.63, -1.4, .07], [.98, -1.57, .06], [1.22, -1.6, .05]], METAL, .13, .26);
    const mango = cinta([[-.05, -.05, .16], [.2, .52, .24], [.52, 1.22, .24]], mat(0x8296ab, { metalness: .4, roughness: .45 }), .14, .28);
    const luz = pieza(new T.SphereGeometry(.035, 12, 10), new T.MeshBasicMaterial({ color: 0xfffbe0 }), .72, -1.44, .14);
    hoja.castShadow = mango.castShadow = true;
    return grupo(hoja, mango, luz);
}

/* Cabeza cortada por la mitad, acostada: coronilla a la izquierda, cara hacia arriba. */
function cabezaCortada() {
    const g = new T.Group(), plano = (c, o = {}) => mat(c, { roughness: .75, ...o });
    const hueso = plano(0xe9dfc8), aire = plano(0x2a0d12), rosa = plano(0xd98a86), cartilago = plano(0xb9d3dc);
    const piel = puntosDe([[-2.55, .05], [-2.4, .85], [-1.85, 1.42], [-1.35, 1.52], [-1.1, 1.58], [-.72, 2.0], [-.58, 1.98], [-.52, 1.74], [-.4, 1.86], [-.27, 1.74], [-.12, 1.6], [.02, 1.78], [.14, 1.74], [.24, 1.62], [.42, 1.72], [.62, 1.55], [.82, 1.08], [1.1, .86], [1.4, .84], [1.9, .66], [2.6, .66], [3.3, .95], [3.35, -.4], [3.3, -1.7], [2.3, -1.42], [1.1, -1.22], [.2, -1.12], [-.6, -1.42], [-1.6, -1.42], [-2.3, -.85]], true, 220);
    g.add(placa(piel, plano(0xb9795a), 0, .9), placa(encoge(piel, .07), plano(0xc9696a), .006));
    /* Cráneo y encéfalo */
    g.add(ovalo(-1.42, .0, 1.02, 1.2, hueso, .0), ovalo(-1.42, .02, .92, 1.09, plano(0xdcb0ab), .008), ovalo(-.75, -.72, .4, .32, plano(0xcf9d98), .014));
    /* Columna */
    for (let i = 0; i < 8; i++) { const v = pieza(new T.BoxGeometry(.33, .4, .03), hueso, -.02 + i * .42, -.62 - .03 * Math.abs(i - 3), .012); v.castShadow = false; g.add(v); }
    g.add(cinta([[-.45, -.75, .2], [.3, -1.0, .15], [1.7, -1.0, .13], [3.3, -1.12, .13]], plano(0xf0dcae), .012));
    /* Paladar, dientes y mandíbula */
    g.add(cinta([[-.42, 1.5, .16], [-.52, 1.05, .1], [-.5, .75, .09]], hueso, .03), cinta([[-.5, .78, .12], [-.38, .48, .12], [-.16, .3, .05]], rosa, .03));
    g.add(ovalo(.38, 1.42, .17, .24, hueso, .02, -.3));
    const diente = plano(0xfaf7ee, { roughness: .3 });
    for (const [x, y, r] of [[-.31, 1.62, .12], [.06, 1.62, -.12]]) { const d = pieza(new T.BoxGeometry(.09, .24, .06), diente, x, y, .05); d.rotation.z = r; g.add(d); }
    /* Vía aérea y esófago */
    g.add(cinta([[-.7, 1.72, .12], [-.88, 1.1, .34], [-.68, .5, .3], [-.18, .2, .26]], aire, .016));
    g.add(cinta([[-.13, 1.85, .22], [-.14, 1.3, .3], [-.06, .8, .34], [.18, .34, .4], [.65, .1, .42], [1.05, .08, .36]], aire, .018));
    g.add(cinta([[1.0, .1, .34], [1.34, .16, .24], [1.62, .16, .3], [2.4, .12, .32], [3.32, .0, .32]], aire, .02));
    g.add(cinta([[.95, -.14, .14], [1.35, -.24, .2], [2.2, -.3, .2], [3.32, -.42, .2]], plano(0xb4595c), .014), cinta([[.9, -.1, .14], [1.35, -.24, .06], [2.2, -.3, .05], [3.32, -.42, .05]], aire, .022));
    /* Cartílagos de la laringe, hioides y anillos de la tráquea */
    g.add(cinta([[1.12, .7, .07], [1.3, .66, .09], [1.52, .48, .07]], cartilago, .024), ovalo(1.68, .4, .07, .08, cartilago, .02), ovalo(1.66, -.07, .08, .08, cartilago, .02), ovalo(.98, .72, .1, .07, hueso, .02));
    for (let i = 0; i < 9; i++) g.add(ovalo(1.92 + i * .16, .35 - .015 * i, .05, .045, cartilago, .02));
    const cuerda = plano(0xfdfbf2, { roughness: .35 });
    g.add(ovalo(1.36, .27, .07, .05, cuerda, .05, -.4), ovalo(1.36, .06, .07, .05, cuerda, .05, .4));
    /* Lengua y epiglotis: caen hacia atrás al dormirse y suben con la hoja */
    const lengua = placa(puntosDe([[.0, 1.5], [.02, 1.1], [.12, .72], [.36, .46], [.7, .37], [.9, .46], [.9, .66], [.68, .95], [.42, 1.18], [.16, 1.42]], true, 80), plano(0xc2484e), .07, .05);
    const epiglotis = new T.Group();
    epiglotis.position.set(1.04, .47, 0);
    epiglotis.add(cinta([[0, 0, .1], [-.18, -.06, .1], [-.36, -.18, .09], [-.5, -.34, .04]], plano(0xf0b28e), .09, .05));
    g.add(lengua, epiglotis);
    /* Líneas de cada nombre a su estructura */
    const lineas = new T.Group();
    g.add(lineas);
    for (const [a, b, x, y] of [[.92, 2.08, .5, .85], [1.3, 1.5, .93, .42], [2.2, 1.18, 1.38, .28], [2.45, -.88, 2.4, -.33]]) { const l = tuboPor([V(a, b, .2), V(x, y, .2)], .008, new T.MeshBasicMaterial({ color: 0xe2f3f5 }), 1); l.castShadow = false; lineas.add(l); }
    return Object.assign(g, { lengua, epiglotis, lineas });
}

/* La laringe vista desde la boca: adelante queda arriba. */
function laringe() {
    const g = new T.Group(), hum = (c) => mat(c, { roughness: .32, side: T.DoubleSide }), rosa = hum(0xd4686a), claro = hum(0xe58d88);
    const bola = (x, y, z, rx, ry, rz, m) => { const o = pieza(new T.SphereGeometry(1, 32, 24), m, x, y, z); o.scale.set(rx, ry, rz); return o; };
    const tubo = new T.LatheGeometry([[2.6, 1.2], [1.9, .8], [1.45, .3], [1.2, -.3], [1.05, -.6], [0, -.62]].map(([r, z]) => new T.Vector2(r, z)), 48).rotateX(Math.PI / 2);
    g.add(pieza(tubo, rosa));
    g.add(bola(0, 2.0, .2, 1.35, .82, .7, hum(0xc4525a)));
    /* Entrada de la laringe, tráquea y cuerdas */
    const aro = pieza(new T.TorusGeometry(.56, .17, 18, 48), claro, 0, .05, -.3); aro.scale.set(.95, 1.12, 1);
    const fondo = pieza(new T.SphereGeometry(.5, 32, 20), mat(0x1a0608, { roughness: 1 }), 0, .06, -.42); fondo.scale.set(1, 1.15, .1);
    g.add(aro, fondo);
    for (let i = 0; i < 3; i++) { const a = pieza(new T.TorusGeometry(.17 - i * .035, .012, 6, 30, Math.PI), hum(0x7a3a3c), 0, -.02 + i * .03, -.35 + i * .004); g.add(a); }
    const banda = mat(0xfffcf2, { roughness: .25 });
    for (const l of [-1, 1]) {
        g.add(placa([V(l * .02, .48, 0), V(l * .1, .46, 0), V(l * .38, -.2, 0), V(l * .3, -.34, 0), V(l * .2, -.32, 0)], banda, -.28, .05));
        g.add(bola(l * .2, -.5, -.18, .16, .15, .15, claro));
    }
    /* Epiglotis: tapa la entrada hasta que se levanta */
    const epiglotis = new T.Group();
    epiglotis.position.set(0, .92, .02);
    const borde = pieza(new T.TorusGeometry(.5, .15, 16, 40, Math.PI), hum(0xf0a68c), 0, -.32, .08); borde.scale.set(1.05, .75, .9);
    epiglotis.add(borde, ...[-1, 1].map((l) => bola(l * .525, -.32, .08, .157, .15, .135, hum(0xf0a68c))));
    g.add(epiglotis);
    /* Esófago */
    const boca = pieza(new T.TorusGeometry(.2, .075, 14, 36), claro, 0, -1.0, -.32); boca.scale.set(1.55, .72, 1);
    const hueco = pieza(new T.SphereGeometry(.2, 20, 14), mat(0x24070a, { roughness: 1 }), 0, -1.0, -.38); hueco.scale.set(1.5, .55, .25);
    g.add(boca, hueco);
    const hoja = pieza(new T.TubeGeometry(new T.CatmullRomCurve3([V(-.55, 2.7, 2.2), V(-.32, 2.0, 1.15), V(-.1, 1.42, .62), V(0, 1.12, .3)]), 30, .2, 12), METAL); hoja.scale.x = 1.15;
    g.add(hoja);
    return g;
}

/* ---------- Escena ---------- */

const MUEVE = [-.16, .2]; // cabeza plana y en olfateo

export function crear() {
    const m = crearMundo(), { esc, pac, cara, mascara, bolsa, enCara } = m;
    const plastico = mat(0xf4f8f6, { roughness: .3 });
    m.discos.visible = false; // la bata cubre el pecho
    const bata = pieza(m.cuerpo.geometry.clone(), mat(0xa9cfe0, { roughness: .92 }));
    {
        /* La bata es el mismo cuerpo, un poco más ancho y sin cabeza ni antebrazo */
        const p = bata.geometry.attributes.position, n = bata.geometry.attributes.normal, ind = bata.geometry.index.array, usa = [];
        const cuello = (x) => 1.12 - .12 * Math.max(0, 1 - Math.abs(x) / .35), manga = (i) => p.getX(i) > 1.05 && p.getY(i) < .35;
        const dentro = (i) => p.getY(i) < cuello(p.getX(i)) && !manga(i);
        for (let i = 0; i < ind.length; i += 3) if (dentro(ind[i]) || dentro(ind[i + 1]) || dentro(ind[i + 2])) usa.push(ind[i], ind[i + 1], ind[i + 2]);
        bata.geometry.deleteAttribute('color');
        bata.geometry.setIndex(usa);
        for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * .022, p.getY(i) + n.getY(i) * .022, p.getZ(i) + n.getZ(i) * .022);
        for (const i of new Set(usa)) if (manga(i)) p.setY(i, .35); else p.setY(i, Math.min(p.getY(i), cuello(p.getX(i)))); // borde parejo
    }
    bata.receiveShadow = true;
    m.cuerpo.add(bata);

    /* La cabeza se eleva moviendo sus puntos: la cara sigue mirando al techo */
    const pos = m.cuerpo.geometry.attributes.position, z0 = Float32Array.from({ length: pos.count }, (_, i) => pos.getZ(i));
    const peso = Float32Array.from({ length: pos.count }, (_, i) => suave(Math.max(0, Math.min(1, (pos.getY(i) - 1.15) / .7))));
    const cabeza = (u) => {
        const d = mezcla(MUEVE[0], MUEVE[1], u);
        for (let i = 0; i < pos.count; i++) pos.setZ(i, z0[i] + d * peso[i]);
        pos.needsUpdate = true;
        cara.position.z = d;
        toallas.position.z = mezcla(-.4, 0, u);
        toallas.visible = u > 0;
    };

    /* Toallas y línea que une oreja y esternón */
    const toallas = grupo(...[0xf3f6f7, 0xbfe3e6, 0xf3f6f7].map((c, i) => { const g = new T.CapsuleGeometry(.075, 1.0, 6, 14).rotateZ(Math.PI / 2); g.scale(1, 4.6, 1); return pieza(g, mat(c, { roughness: .95 }), 0, 2.3, -.63 + i * .14); }));
    const linea = barra(.012, .012, 0, 1.35, new T.MeshBasicMaterial({ color: 0x34d399 })); linea.rotation.x = 0; linea.position.set(-.62, 1.72, .3);
    pac.add(toallas, linea);

    /* Boca: labios, dientes y hueco que se abre */
    const boca = new T.Group(), pb = enCara(0, 2.075);
    boca.position.copy(pb);
    const labios = pieza(new T.TorusGeometry(.085, .024, 12, 32), mat(0x9c4a45, { roughness: .45 })); labios.scale.set(1.15, .5, .45); labios.position.z = -.006;
    const hueco = pieza(new T.SphereGeometry(.085, 22, 14), mat(0x2a0a0d, { roughness: 1 })); hueco.scale.set(1.1, .3, .16);
    const dientes = pieza(new T.BoxGeometry(.11, .022, .02), mat(0xfaf7ee, { roughness: .3 }), 0, .03, .012);
    boca.add(labios, hueco, dientes);
    cara.add(boca);
    const abrir = (u) => { labios.scale.y = mezcla(.42, 1.15, u); hueco.scale.y = mezcla(.12, 1.05, u); dientes.position.y = mezcla(.008, .068, u); dientes.visible = u > .1; };
    /* Cánula nasal */
    const canula = grupo(tuboPor([-.39, -.33, -.26, -.18, -.09, 0, .09, .18, .26, .33, .39].map((x) => enCara(x, 2.155 + .5 * x * x).add(V(0, 0, .012))), .013, mat(0xbfeaf2, { roughness: .2 }), 40));
    cara.add(canula);

    /* Tubo, capnógrafo y bolsa, saliendo de la boca */
    const via = new T.Group();
    via.position.copy(pb);
    const bvm = pieza(new T.CapsuleGeometry(.2, .32, 10, 24).rotateZ(Math.PI / 2), mat(0x3b82c4, { transparent: true, opacity: .85, roughness: .35 }), -.62, .0, .74);
    const codo = grupo(barra(.055, .055, .5, .62, plastico), pieza(new T.SphereGeometry(.075, 16, 12), plastico, 0, 0, .68), pieza(new T.CylinderGeometry(.05, .06, .26, 16).rotateZ(Math.PI / 2), plastico, -.17, 0, .7));
    const sensor = grupo(pieza(new T.BoxGeometry(.15, .15, .13), mat(0xfacc15, { roughness: .4 }), 0, 0, .56), tuboPor([V(0, .07, .56), V(.12, .4, .62), V(.5, .75, .3), V(1.1, 1.0, -.3)], .012, mat(0xfacc15), 40));
    const manguera = tuboPor([V(-1.0, 0, .74), V(-1.15, .6, .95), V(-.85, 1.4, .75), V(-.6, 2.2, -.3)], .03, mat(0xbfeaf2, { transparent: true, opacity: .8 }), 40);
    via.add(barra(.042, .042, -.12, .52, mat(0xeaf3f0, { transparent: true, opacity: .85, roughness: .25 })), codo, bvm, sensor, manguera);
    cara.add(via);
    const tira = (y) => { const c = tuboPor([-.36, -.24, -.1, 0, .1, .24, .36].map((x) => enCara(x, y + .012 * Math.cos(x * 9)).add(V(0, 0, .012))), .032, mat(0xfafafa, { roughness: .95 }), 50); return c; };
    const cinta2 = grupo(tira(2.135), pieza(new T.TorusGeometry(.05, .02, 8, 20), mat(0xfafafa, { roughness: .95 }), 0, 2.09, pb.z + .06));
    cara.add(cinta2);

    /* Catéter en el antebrazo izquierdo */
    const vena = (() => { let z = 1; const x = 1.42, y = -.62; for (let i = 0; i < 60; i++) { const d = sdCuerpo(x, y, z); if (d < .001) break; z -= d * .8; } const p = V(x, y, z); return { p, n: gradiente(sdCuerpo, p) }; })();
    const cat = grupo(barra(.03, .035, .01, .12, mat(0xf472b6, { roughness: .4 })), barra(.02, .02, .12, .17, plastico));
    cat.position.copy(vena.p); cat.quaternion.setFromUnitVectors(V(0, 0, 1), vena.n);
    const parchePuesto = pieza(new T.SphereGeometry(.12, 20, 12), mat(0xffffff, { transparent: true, opacity: .6, roughness: .4 })); parchePuesto.scale.set(1, 1.3, .12);
    parchePuesto.position.copy(vena.p); parchePuesto.quaternion.copy(cat.quaternion);
    pac.add(cat, parchePuesto);

    /* Cortes */
    const corte = cabezaCortada(), glotis = laringe();
    corte.position.set(200, 0, 0); glotis.position.set(300, 0, 0); // lejos del piso
    const lar = laringoscopio();
    const silicona = mat(0xf3f8f6, { roughness: .25 });
    const ruta = [[-.72, 3.0], [-.36, 2.0], [-.16, 1.25], [.08, .66], [.48, .28], [.95, .12], [1.36, .165], [1.8, .17], [2.45, .12]].map(([x, y]) => V(x, y, .1));
    const tubo = tuboPor(ruta, .068, silicona, 120);
    const globo = pieza(new T.SphereGeometry(1, 26, 18), mat(0x7dd3fc, { transparent: true, opacity: .75, roughness: .2 }), 1.93, .16, .1);
    corte.add(lar, tubo, globo);
    const tuboG = tuboPor([V(1.7, -2.2, 3.2), V(.95, -1.05, 1.5), V(.3, -.3, .4), V(0, .02, -.3), V(0, .05, -.6)], .15, silicona, 90);
    glotis.add(tuboG);
    esc.add(corte, glotis);

    const seringa = grupo(barra(.012, .02, 0, .1, METAL), barra(.03, .07, .1, .16, plastico), barra(.07, .07, .16, .62, mat(0xe2f3fb, { transparent: true, opacity: .6 })), barra(.06, .06, .18, .48, mat(0xfde68a, { transparent: true, opacity: .85 })), barra(.02, .02, .48, .84, plastico), barra(.075, .075, .82, .85, plastico));
    const larP = laringoscopio(); larP.scale.setScalar(.3);
    larP.quaternion.set(.5, -.5, -.5, .5); // x hacia los pies, y hacia el techo
    const larPac = grupo(larP); // dentro de la cara: se mueve con ella
    cara.add(larPac);
    seringa.visible = false;
    esc.add(seringa);

    const enBoca = (x) => ({ get p() { return V(x, 2.075, pb.z + .03 + cara.position.z); }, n: V(0, 0, 1) });
    const P = {
        derecha: enBoca(-.13), izquierda: enBoca(.13),
        valecula: { p: V(.97, .5, .2), g: corte }, lengua: { p: V(.1, .82, .2), g: corte }, esofago: { p: V(1.28, -.22, .2), g: corte },
        cuerdas: { p: V(0, .05, .1), g: glotis }, atras: { p: V(0, -1.0, 0), g: glotis }, arriba: { p: V(0, 1.12, .4), g: glotis }
    };
    E = { ...m, P, VISTAS, ACCIONES, ROTULOS, reponer, cuadro, zonas: { corte, glotis }, inst: { seringa }, cabeza, linea, abrir, boca, labios, canula, via, bvm, sensor, cinta2, vena, corte, glotis, lar, larPac, tubo, tuboG, globo, pb, toma: 0 };
    return E;
}

const trozo = (malla, u) => { const n = malla.geometry.index.count; malla.visible = u > 0; malla.geometry.setDrawRange(0, Math.floor(u * n / 60) * 60); };
/* 0: lengua y epiglotis caídas. 1: levantadas por la hoja. */
const levanta = (u) => {
    E.corte.lengua.position.set(mezcla(-.1, .03, u), mezcla(-.17, .07, u), 0);
    E.corte.epiglotis.rotation.z = mezcla(.42, -.42, u);
    E.lar.position.set(mezcla(-.28, -.25, u), mezcla(1.9, 2.08, u), 0);
    E.lar.rotation.z = 0;
};

function reponer() {
    E.pac.rotation.x = -82 * Math.PI / 180;
    E.brazo(0);
    E.almohada.visible = false;
    E.cabeza(0);
    E.abrir(0);
    E.toma = 0;
    E.canula.visible = E.boca.visible = true;
    for (const k of ['linea', 'mascara', 'bolsa', 'via', 'sensor', 'cinta2', 'larPac', 'lar', 'globo']) E[k].visible = false;
    trozo(E.tubo, 0); trozo(E.tuboG, 0);
    levanta(0);
    E.globo.scale.set(.2, .075, .09);
}

const ACCIONES = {
    async posicion() {
        await anima(1.8, (u) => E.cabeza(suave(u)));
        E.linea.visible = true;
    },
    async oxigenar() {
        E.linea.visible = false;
        E.canula.visible = false;
        E.mascara.visible = E.bolsa.visible = true;
        await anima(1, (u) => { E.mascara.position.z = mezcla(1.4, .4, suave(u)); E.bolsa.position.set(0, 1.74, mezcla(1.6, .5, suave(u))); });
        await anima(3.4, () => {});
    },
    async farmacos() {
        await entraSale(E.inst.seringa, E.vena, .16, 1);
        await entraSale(E.inst.seringa, E.vena, .16, 1);
    },
    async hoja() {
        E.mascara.visible = E.bolsa.visible = false;
        await anima(.7, (u) => E.abrir(suave(u)));
        E.larPac.visible = true;
        await anima(1.7, (u) => {
            const a = suave(Math.min(1, u * 1.5)), b = suave(Math.max(0, u * 3 - 2));
            E.larPac.position.set(mezcla(-.075, 0, b), 2.1, E.pb.z + mezcla(1.0, .06, a));
        });
        await anima(.5, () => {});
    },
    async valecula() {
        E.lar.visible = true;
        await anima(1.8, (u) => { const v = suave(u); levanta(0); E.lar.position.x += mezcla(-.45, 0, v); E.lar.position.y += mezcla(1.75, 0, v); E.lar.rotation.z = mezcla(-.35, 0, v); });
    },
    async levantar() {
        await anima(1.4, (u) => levanta(suave(u)));
        await anima(.5, () => {});
    },
    async tubo() {
        await anima(2.4, (u) => trozo(E.tuboG, Math.max(.02, suave(u))));
        await anima(.6, () => {});
        trozo(E.tubo, .7);
    },
    async profundidad() {
        await anima(1.5, (u) => trozo(E.tubo, mezcla(.7, 1, suave(u))));
        E.globo.visible = true;
        await anima(1.3, (u) => { const v = suave(u); levanta(1 - v * .5); E.lar.position.set(-.25 - .5 * v, 2.08 + 2.4 * v, 0); });
        E.lar.visible = E.larPac.visible = false;
    },
    async inflar() {
        await anima(1.3, (u) => { const v = suave(u); E.globo.scale.set(mezcla(.2, .24, v), mezcla(.075, .155, v), mezcla(.09, .16, v)); });
        E.via.visible = true;
        E.abrir(.45);
        await anima(1.4, () => {});
    },
    async confirmar() {
        E.sensor.visible = true;
        await anima(3, () => {});
    },
    async fijar() {
        E.cinta2.visible = true;
        await anima(1.2, (u) => { E.cinta2.position.z = mezcla(.5, 0, suave(u)); });
    }
};

const ROSADO = new T.Color(0x9c4a45), MORADO = new T.Color(0x5b4a78);
function cuadro({ st, v, s }) {
    E.corte.lineas.visible = st.modo === 'guiado'; // en examen no hay nombres
    E.labios.material.color.copy(ROSADO).lerp(MORADO, Math.max(0, Math.min(1, (92 - v.spo2) / 14)));
    E.bvm.scale.set(1, 1 - .13 * (1 + s), 1 - .13 * (1 + s)); // se aprieta al meter el aire
}
