/*
 * Escena 3D del simulador de infarto: electrodos sobre las costillas, papel del electrocardiograma y corazón con sus coronarias.
 * Los pasos y el paciente simulado están en js/simulador-datos.js; la ventana, en js/simulador-3d.js.
 */
import { T, V, mezcla, suave, sdCuerpo, gradiente, malla, enPiel, elip, caps, une, sitio, costillas, mat, METAL, pieza, grupo, barra, tuboPor, crearMundo, cateter, jeringa, desfibrilador } from './simulador-cuerpo.js';
import { anima, entraSale, descarga } from './simulador-3d.js';

let E = null;

const VISTAS = {
    general: { t: [.3, .6, .2], d: [-.7, -.6, 1], r: 9.4, eje: .45 },
    pecho: { t: [.15, .45, .3], d: [-.12, -.3, 1], r: 5, eje: .95 },
    derecha: { t: [-.25, .4, .3], d: [-.5, -.25, 1], r: 4.8, eje: .95 },
    cabeza: { t: [0, 1.75, .3], d: [-.8, -.35, 1], r: 5.4, eje: .4 },
    vena: { t: [1.65, -.1, .6], d: [-.15, -1, .75], r: 7, eje: .5 },
    papel: { t: [0, 0, 0], d: [0, 0, 1], r: 7.4, eje: 0, zona: 'papel' },
    papelv4r: { t: [-.55, -.75, 0], d: [0, 0, 1], r: 4.4, eje: 0, zona: 'papel' },
    corazon: { t: [0, .1, 0], d: [-.35, -.72, 1], r: 5.4, eje: 0, zona: 'corazon' },
    arteria: { t: [-.4, .1, .3], d: [-.6, -.35, 1], r: 3.1, eje: 0, zona: 'corazon' }
};
const ROTULOS = { corazon: [['Coronaria derecha', -1.25, .1], ['Descendente anterior', 1.2, -.3], ['Circunfleja', 1.05, .72], ['Aorta', -.12, 1.35]] };
const limita = (u) => Math.min(1, Math.max(0, u));

/* ---------- Papel del electrocardiograma ---------- */

const MM = .035, COL = 31, FILA = 26; // milímetros del papel
/* Cada derivación en mV: onda q, R, S, ST y T */
const DERIVACIONES = [
    ['I', 0, .6, 0, -.1, .1], ['II', 0, .8, 0, .22, .3], ['III', -.15, .7, 0, .34, .32],
    ['aVR', 0, -.7, 0, -.06, -.2], ['aVL', 0, .5, 0, -.24, -.2], ['aVF', -.1, .75, 0, .28, .3],
    ['V1', 0, .2, -.7, .08, .1], ['V2', 0, .35, -.9, -.05, .3], ['V3', 0, .6, -.7, 0, .32],
    ['V4', 0, .95, -.35, 0, .3], ['V5', 0, .95, -.15, 0, .28], ['V6', 0, .8, 0, 0, .22]
];
const V4R = ['V4R', -.05, .2, -.3, .2, .15];
const LETRAS = {
    I: [[[.1, 0], [.1, 1]]], V: [[[0, 1], [.3, 0], [.6, 1]]], a: [[[.5, .6], [.12, .6], [0, .3], [.12, 0], [.5, .1]], [[.5, .65], [.5, 0]]],
    R: [[[0, 0], [0, 1], [.42, 1], [.55, .76], [.42, .5], [0, .5]], [[.25, .5], [.55, 0]]], L: [[[0, 1], [0, 0], [.5, 0]]], F: [[[.5, 1], [0, 1], [0, 0]], [[0, .5], [.4, .5]]],
    1: [[[.1, .75], [.35, 1], [.35, 0]]], 2: [[[0, .8], [.15, 1], [.42, 1], [.55, .78], [.48, .52], [0, 0], [.55, 0]]], 3: [[[0, 1], [.52, 1], [.25, .6], [.48, .52], [.55, .26], [.4, 0], [0, .04]]],
    4: [[[.45, 0], [.45, 1], [0, .3], [.62, .3]]], 5: [[[.5, 1], [.05, 1], [0, .55], [.38, .6], [.55, .32], [.4, 0], [0, .04]]], 6: [[[.48, 1], [.14, .7], [0, .3], [.15, 0], [.42, 0], [.55, .28], [.4, .55], [.05, .42]]]
};
/* Varias líneas quebradas en una sola malla. Puntos y ancho en milímetros. */
function lineas(caminos, ancho, color, z) {
    const pos = [], ind = [];
    for (const c of caminos) for (let i = 1; i < c.length; i++) {
        const [a, b] = [c[i - 1], c[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l * ancho / 2, uy = (b[1] - a[1]) / l * ancho / 2, n = pos.length / 3;
        for (const [p, s, t] of [[a, -.5, 1], [a, -.5, -1], [b, .5, 1], [b, .5, -1]]) pos.push((p[0] + s * ux - t * uy) * MM, (p[1] + s * uy + t * ux) * MM, z);
        ind.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
    g.setIndex(ind);
    return new T.Mesh(g, new T.MeshBasicMaterial({ color, side: T.DoubleSide, toneMapped: false }));
}
const joroba = (x, c, a) => Math.exp(-(((x - c) / a) ** 2));
/* mV a d milímetros del QRS (25 mm = 1 s) */
const onda = ([, q, r, s, st, t], d, cuanto) => (r < 0 ? -.1 : .1) * joroba(d, -4, 1) + q * joroba(d, -.9, .4) + r * joroba(d, 0, .45) + s * joroba(d, .95, .45)
    + st * cuanto * suave(limita(d - .8)) * (1 - suave(limita((d - 6) / 4))) + t * joroba(d, 7.5, 1.7);

function crearPapel() {
    const papel = new T.Group(), x0 = -COL * 2, y0 = FILA * 2, lisa = (color, o = {}) => new T.MeshBasicMaterial({ color, toneMapped: false, ...o });
    const hoja = pieza(new T.PlaneGeometry((COL * 4 + 6) * MM, (FILA * 4 + 6) * MM), lisa(0xfff8f5), 0, 0, -.01);
    const reja = (cada, ancho, color, z) => {
        const l = [];
        for (let x = x0; x <= -x0; x += cada) l.push([[x, -y0], [x, y0]]);
        for (let y = -y0; y <= y0; y += cada) l.push([[x0, y], [-x0, y]]);
        return lineas(l, ancho, color, z);
    };
    papel.add(hoja, reja(1, .1, 0xf9d3cd, 0), reja(5, .2, 0xeea79d, .002));
    const lugar = (i) => [x0 + Math.floor(i / 3) * COL, y0 - (i % 3 + .58) * FILA], abajo = y0 - 3.58 * FILA;
    const tramo = (deriv, x, y, largo, primero, cada, cuanto) => Array.from({ length: Math.round(largo * 6) + 1 }, (_, i) => {
        const a = i / 6;
        let v = 0;
        for (let q = primero; q < largo + 8; q += cada) v += onda(deriv, a - q, cuanto);
        return [x + a, y + v * 10];
    });
    const nombre = (t, x, y) => {
        let k = x;
        const r = [];
        for (const l of t) { for (const c of LETRAS[l]) r.push(c.map(([a, b]) => [k + a * 3.4, y + b * 3.4])); k += l === 'I' ? 1.5 : 2.9; }
        return r;
    };
    const tinta = 0x16202c, tira = (cuanto) => lineas([...DERIVACIONES.map((d, i) => tramo(d, ...lugar(i), COL - 1.5, 9, 27, cuanto)), tramo(DERIVACIONES[1], x0 + COL + 1, abajo, COL * 3 - 7, 9, 27, cuanto)], .5, tinta, .008);
    const antes = tira(1), despues = tira(.2);
    const v4r = grupo(lineas([tramo(V4R, x0, abajo, COL - 1.5, 9, 27, 1)], .5, tinta, .008), lineas(nombre('V4R', x0 + 1.5, abajo + 8.5), .5, 0x0f766e, .009));
    papel.add(antes, despues, v4r, lineas([...DERIVACIONES.flatMap(([t], i) => nombre(t, lugar(i)[0] + 1.5, lugar(i)[1] + 9.5)), ...nombre('II', x0 + COL + 2.5, abajo + 8.5)], .5, 0x0f766e, .009));
    const fondo = (ids, color) => grupo(...ids.map((i) => { const [x, y] = lugar(i); return pieza(new T.PlaneGeometry((COL - 1) * MM, (FILA - 1) * MM), lisa(color, { transparent: true, opacity: .2, depthWrite: false }), (x + COL / 2) * MM, (y + .08 * FILA) * MM, .005); }));
    const sube = fondo([1, 2, 5], 0xdc2626), baja = fondo([0, 4], 0x2563eb), marca = grupo(sube, baja);
    papel.add(marca);
    papel.position.set(130, 0, 0);
    return { papel, antes, despues, v4r, marca };
}

/* ---------- Corazón ---------- */

const sdAuricula = (x, y, z) => elip(x, y, z, -.66, .5, -.08, .36, .46, .38); // la derecha
const sdCorazon = (x, y, z) => {
    let d = caps(x, y, z, [.22, .18, -.08], [.6, -.56, .2], .6, .36); // ventrículo izquierdo
    d = une(d, caps(x, y, z, [-.36, .12, .16], [.34, -.5, .3], .48, .3), .1); // ventrículo derecho
    d = une(d, sdAuricula(x, y, z), .08); // aurículas
    return une(d, elip(x, y, z, .42, .68, -.32, .46, .3, .34), .08);
};
const SANO = [.62, .13, .12], GRASA = [.86, .55, .26], SIN_SANGRE = [.13, .06, .2];

function crearCorazon() {
    const zona = new T.Group(), late = new T.Group();
    zona.position.set(100, 0, 0);
    zona.add(late);
    const luz = new T.DirectionalLight(0xffe4dc, 1.7); // la cara inferior queda a contraluz
    luz.position.set(-1.5, -4, 3);
    zona.add(luz, luz.target);
    const g = malla(sdCorazon, [-1.2, -1.15, -.85], [1.2, 1.15, .85], .045, () => SANO), p = g.attributes.position, n = g.attributes.normal, sufre = new Float32Array(p.count), grasa = new Float32Array(p.count);
    /* Territorio de la coronaria derecha: pared libre del ventrículo derecho y cara inferior */
    for (let i = 0; i < p.count; i++) {
        const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], bajo = suave(limita((-n.getY(i) - .1) / .4)) * suave(limita((.8 - x) / .3)), libre = suave(limita((.12 - x - .3 * y) / .4)) * suave(limita((.3 - y) / .2));
        sufre[i] = Math.max(bajo, libre) * suave(limita((.4 - y) / .2)) * suave(limita(sdAuricula(x, y, z) / .12));
    }
    const musculo = pieza(g, mat(0xffffff, { vertexColors: true, roughness: .42 }));
    late.add(musculo);
    const vaso = (pts, r, c) => { const o = tuboPor(pts, r, mat(c, { roughness: .45 }), 40); late.add(o); if (r < .1) late.add(pieza(new T.SphereGeometry(r, 14, 10), o.material, ...pts[pts.length - 1].toArray())); };
    vaso([V(-.05, .45, -.05), V(-.14, .85, .02), V(-.05, 1.2, -.05), V(.25, 1.32, -.25), V(.5, 1.1, -.5)], .19, 0xc2473f);
    vaso([V(.05, .4, .28), V(.14, .72, .28), V(.3, .98, .08), V(.62, 1.05, -.1)], .17, 0x6f83b8);
    vaso([V(-.66, .8, -.1), V(-.64, 1.3, -.12)], .15, 0x5b6fa6);

    /* Las coronarias van pegadas a la superficie */
    const pega = (o, dir) => { for (let i = 0; i < 90; i++) { const d = sdCorazon(o.x, o.y, o.z); if (d < .002) break; o.addScaledVector(dir, d * .7); } return o.addScaledVector(gradiente(sdCorazon, o), .025); };
    const frente = (x, y) => pega(V(x, y, 2), V(0, 0, -1)), abajo = (x, z) => pega(V(x, -2, z), V(0, 1, 0));
    const ruta = new T.CatmullRomCurve3([V(-.12, .6, .3), frente(-.3, .5), frente(-.46, .32), frente(-.62, .1), frente(-.66, -.14), ...[[-.52, .02], [-.38, -.08], [-.2, -.12], [0, -.1], [.16, -.05], [.32, .02], [.46, .08]].map(([x, z]) => abajo(x, z))]);
    const parte = (a, b) => Array.from({ length: 24 }, (_, i) => ruta.getPoint(mezcla(a, b, i / 23)));
    /* Grasa amarilla junto a las arterias */
    const cerca = [...parte(0, 1), ...[[.16, .38], [.26, .05], [.42, -.32], [.6, -.62]].map(([x, y]) => frente(x, y))];
    for (let i = 0; i < p.count; i++) { let d = 9; for (const c of cerca) d = Math.min(d, Math.hypot(p.getX(i) - c.x, p.getY(i) - c.y, p.getZ(i) - c.z)); grasa[i] = .75 * (1 - suave(limita((d - .06 - .03 * Math.sin(p.getX(i) * 23 + p.getY(i) * 31)) / .13))); }
    const SITIO = .175, claro = (c) => mat(c, { transparent: true, opacity: .55, roughness: .2, depthWrite: false });
    const sangreSeca = claro(0xd43a34);
    late.add(tuboPor(parte(0, SITIO), .062, claro(0xd43a34), 24), tuboPor(parte(SITIO, 1), .056, sangreSeca, 60));
    vaso([V(.05, .6, .34), frente(.16, .38), frente(.26, .05), frente(.42, -.32), frente(.68, -.66)], .045, 0xd43a34);
    vaso([frente(.26, .05), frente(.5, 0), frente(.72, -.18)], .032, 0xd43a34);
    vaso([V(.1, .6, .32), frente(.42, .42), frente(.68, .34), V(.9, .3, -.2)], .04, 0xd43a34);
    const trombo = new T.Group(), centro = ruta.getPoint(SITIO);
    const coagulo = mat(0x4a0b14, { roughness: .8 });
    [[0, 0, 0, .068], [.018, -.075, .008, .056], [-.012, .07, 0, .054], [.02, .03, .02, .05], [-.02, -.03, .024, .05]].forEach(([x, y, z, r]) => trombo.add(pieza(new T.SphereGeometry(r, 18, 14), coagulo, x, y, z)));
    trombo.position.copy(centro); trombo.quaternion.setFromUnitVectors(V(0, 1, 0), ruta.getTangent(SITIO));
    late.add(trombo);
    const globulos = Array.from({ length: 34 }, () => { const o = pieza(new T.SphereGeometry(.026, 10, 8), mat(0xff6257, { emissive: 0x7a1010, emissiveIntensity: .6 })); o.scale.z = .6; late.add(o); return o; });
    let puesto = -1;
    const pintar = (u) => {
        if (Math.abs(u - puesto) < .01) return;
        puesto = u;
        const c = g.attributes.color;
        for (let i = 0; i < p.count; i++) c.setXYZ(i, ...SANO.map((s, k) => mezcla(mezcla(s, SIN_SANGRE[k], sufre[i] * u), GRASA[k], grasa[i])));
        c.needsUpdate = true;
        sangreSeca.color.setHex(0xd43a34).lerp(new T.Color(0x57506e), u);
    };
    return { corazon: zona, late, geo: g, trombo, globulos, ruta, SITIO, pintar };
}

/* ---------- Escena ---------- */

export function crear() {
    const m = crearMundo(), { esc, pac, codo, enCara, plastico } = m;
    m.mascara.visible = m.bolsa.visible = false;
    const papel = crearPapel(), cor = crearCorazon();
    esc.add(papel.papel, cor.corazon);

    /* Costillas y corazón, para contar los espacios */
    const dentro = grupo(costillas(mat(0xe9dfc8, { roughness: .7 })));
    const chico = pieza(cor.geo.clone(), mat(0xb3343c, { roughness: .5 }), .14, .2, .16); chico.scale.setScalar(.44);
    chico.geometry.deleteAttribute('color');
    dentro.add(chico); dentro.visible = false;
    pac.add(dentro);

    /* Electrodos: se ubican a la derecha, donde el brazo no estorba, y se reflejan */
    const zurdo = (s) => ({ p: s.p.clone().multiply(V(-1, 1, 1)), n: s.n.clone().multiply(V(-1, 1, 1)) });
    const P = { cuarto: sitio(4, 169), segundo: sitio(2, 169), medio: sitio(4, 140), v4r: sitio(5, 140), arriba: sitio(2, 140), axila: sitio(5, 97) };
    const v2 = zurdo(P.cuarto), v4 = zurdo(P.v4r), en = (p) => ({ p, n: gradiente(sdCuerpo, p) }), v3 = en(enCara((v2.p.x + v4.p.x) / 2, (v2.p.y + v4.p.y) / 2));
    const lado = (ang) => zurdo(en(enPiel(v4.p.y, ang)));
    const COLORES = [0xdc2626, 0xfacc15, 0x16a34a, 0x7c4a21, 0x1f2937, 0x7c3aed], gris = mat(0xcbd5e1, { roughness: .5 }), sale = V(2.15, .75, .75);
    const electrodo = (s, c) => {
        const o = grupo(barra(.075, .075, 0, .012, mat(0xf8fafc, { roughness: .8 }), 20), barra(.036, .03, .012, .06, mat(c, { roughness: .4 }), 16));
        o.position.copy(s.p); o.quaternion.setFromUnitVectors(V(0, 0, 1), s.n);
        const a = s.p.clone().addScaledVector(s.n, .06);
        return grupo(o, tuboPor([a, a.clone().addScaledVector(s.n, .16).add(V(.1, .08, 0)), a.clone().lerp(sale, .55).add(V(0, .1, .22)), sale], .011, gris, 40));
    };
    const electrodos = grupo(...[P.cuarto, v2, v3, v4, lado(116), lado(92)].map((s, i) => electrodo(s, COLORES[i])));
    const extra = electrodo(P.v4r, COLORES[3]);
    pac.add(electrodos, extra);
    const muneca = pieza(new T.SphereGeometry(.06, 14, 10), mat(0xdc2626), 0, -.9, .1); muneca.scale.z = .5;
    codo.add(muneca);
    const otra = pieza(new T.SphereGeometry(.06, 14, 10), mat(0xfacc15)); otra.position.copy(enCara(1.42, -.95)); otra.scale.z = .5;
    pac.add(otra);

    /* Boca y gotas de sudor */
    m.cara.add(tuboPor([-.13, -.06, 0, .06, .13].map((x) => enCara(x, 2.075 + .012 * Math.cos(x * 24))), .02, mat(0x8a4a55, { roughness: .45 }), 16));
    const sudor = grupo(...[[-.2, 2.56], [.02, 2.62], [.2, 2.55], [-.1, 2.5], [.12, 2.49], [.28, 2.44], [-.29, 2.45], [-.2, 2.12], [.21, 2.14]].map(([x, y]) => { const o = pieza(new T.SphereGeometry(.014, 10, 8), mat(0xe8f6fb, { roughness: .05, transparent: true, opacity: .8 })); o.position.copy(enCara(x, y)); return o; }));
    m.cara.add(sudor);

    const vena = cateter(pac, plastico), equipo = desfibrilador(pac);
    /* Bolsa de solución salina en su poste */
    const liquido = pieza(new T.BoxGeometry(.36, .1, .5), mat(0x9fd8ea, { transparent: true, opacity: .85, roughness: .15, emissive: 0x2f7f9c, emissiveIntensity: .5 }), 2.9, -.9, 1.75);
    const suero = grupo(barra(.025, .025, -2.8, 2.35, METAL), liquido, pieza(new T.BoxGeometry(.4, .13, .62), mat(0xe2f3fb, { transparent: true, opacity: .35, roughness: .1, depthWrite: false }), 0, 0, 0));
    suero.children[0].position.x = 2.9; suero.children[0].position.y = -.78;
    suero.children[2].position.copy(liquido.position);
    suero.add(tuboPor([V(2.9, -.9, 1.45), V(2.88, -.95, .9), V(2.3, -.95, .5), vena.p.clone().addScaledVector(vena.n, .3), vena.p.clone().addScaledVector(vena.n, .15)], .014, plastico, 40));
    pac.add(suero);

    const pastilla = barra(.075, .075, 0, .035, mat(0xffffff, { roughness: .8 }), 24), enoxa = jeringa(plastico, 0xfde68a);
    const inst = { pastilla: grupo(pastilla), enoxa };
    esc.add(inst.pastilla, enoxa);
    E = { ...m, ...papel, ...cor, ...equipo, dentro, electrodos, extra, sudor, vena, suero, liquido, inst, P, boca: { p: enCara(0, 2.075), n: V(0, -.2, 1).normalize() }, abdomen: en(enCara(-.32, -.95)), zonas: { papel: papel.papel, corazon: cor.corazon }, VISTAS, ACCIONES, ROTULOS, reponer, cuadro, alVerDentro: () => {}, revela: 0 };
    return E;
}

function reponer() {
    E.pac.rotation.x = -80 * Math.PI / 180;
    E.pac.position.set(0, 0, 0);
    E.brazo(0);
    for (const k of ['electrodos', 'extra', 'suero', 'parches', 'marca', 'despues', 'v4r']) E[k].visible = false;
    E.antes.visible = E.equipo.visible = E.sudor.visible = true;
    E.gel.emissiveIntensity = 0;
    E.revela = 0;
}
const espera = (s) => anima(s, () => {});

const ACCIONES = {
    async electrodos() {
        E.electrodos.visible = true;
        E.electrodos.children.forEach((o) => { o.visible = false; });
        for (const o of E.electrodos.children) { o.visible = true; await espera(.3); }
        await espera(.6);
    },
    async leer() { E.marca.visible = true; await espera(1.2); },
    async derecho() { E.extra.visible = true; await espera(1.2); },
    arteria: () => anima(2.6, (u) => { E.revela = suave(u); }),
    aspirina: () => entraSale(E.inst.pastilla, E.boca, .02, .4),
    async suero() { E.suero.visible = true; await anima(2.4, (u) => { E.liquido.scale.z = 1 - .35 * u; E.liquido.position.z = 1.75 - .0875 * u; }); },
    tnk: () => espera(3.4),
    async anti() {
        E.st.quieto = 1;
        await entraSale(E.inst.pastilla, E.boca, .02, .3);
        await entraSale(E.inst.enoxa, E.vena, .16, .8);
        await entraSale(E.inst.enoxa, E.abdomen, -.06, .8);
        E.st.quieto = 0;
    },
    async choque() {
        E.st.quieto = 1;
        E.parches.visible = true;
        await espera(.8);
        await descarga();
    }
};

function cuadro({ st, v, late, reloj }) {
    const pasos = window.SIM_CASOS.infarto.pasos, id = pasos[Math.min(st.paso, pasos.length - 1)].id, hecho = (k) => st.paso > pasos.findIndex((p) => p.id === k), jugando = st.modo !== 'portada';
    const fv = v.ritmo === 'fv' && st.fin !== 'paro';
    E.lineaFv.visible = fv;
    E.lineaQrs.visible = !fv && st.fin !== 'paro' && jugando;
    E.st = st;
    /* Papel: el último paso que lo usa muestra el trazado de control */
    const control = id === 'control' || hecho('control');
    E.antes.visible = !control; E.despues.visible = control;
    E.v4r.visible = hecho('derecho') && !control;
    if (control) E.marca.visible = false;
    E.sudor.visible = !hecho('riva');
    /* Corazón */
    const tapa = st.trombo, u = E.revela;
    E.late.scale.setScalar(fv ? 1 + .006 * Math.sin(reloj * 41) : 1 - .035 * late);
    E.trombo.visible = u > .02;
    E.trombo.scale.setScalar(Math.cbrt(tapa) * u + .001);
    E.pintar(Math.round(u * (.15 + .85 * tapa) * 50) / 50);
    const pasa = u < .5 ? 1 : 1 - tapa;
    E.globulos.forEach((o, i) => {
        const k = (i / E.globulos.length + reloj * .07) % 1, antes = k < E.SITIO, w = antes || pasa > .3;
        o.visible = w;
        if (w) o.position.copy(E.ruta.getPoint(antes && pasa <= .3 ? k * .72 : k));
    });
}
