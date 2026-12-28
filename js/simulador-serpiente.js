/*
 * Escena 3D del simulador de mordedura de serpiente: el paciente, sus dos piernas, el frasco con la serpiente y la prueba de coagulación.
 * Los pasos y el paciente simulado están en js/simulador-datos.js; la ventana, en js/simulador-3d.js.
 * Ejes de las piernas: +y la cadera, +z adelante, -x el lado de afuera de la derecha.
 */
import { T, V, mezcla, suave, sdCuerpo, gradiente, malla, elip, caps, une, mat, METAL, pieza, grupo, barra, tuboPor, crearMundo, plasticoClaro, cateter, jeringa } from './simulador-cuerpo.js';
import { anima, entraSale, irA } from './simulador-3d.js';

let E = null;

const VISTAS = {
    general: { t: [.5, .55, .2], d: [-.7, -.6, 1], r: 9.6, eje: .45 },
    pecho: { t: [0, 1.25, .3], d: [-.25, -.35, 1], r: 5.6, eje: .9 },
    vena: { t: [1.5, -.35, .4], d: [-.15, -.8, 1], r: 4.6, eje: .5 },
    pierna: { t: [-.1, -1.7, .2], d: [-.75, -.4, 1], r: 13.5, eje: 1, zona: 'piernas' },
    piernas: { t: [1.2, -1.2, .1], d: [-.1, -.35, 1], r: 15, eje: 1, zona: 'piernas' },
    muslo: { t: [2.5, 1.1, .3], d: [.35, -.5, 1], r: 10, eje: 1, zona: 'piernas' },
    frasco: { t: [0, .05, 0], d: [.15, .32, 1], r: 6.2, eje: 0, zona: 'frasco' },
    tubo: { t: [0, .75, 0], d: [0, .12, 1], r: 8, eje: 0, zona: 'prueba' },
    mesa: { t: [0, .1, 0], d: [0, .45, 1], r: 6.8, eje: 0, zona: 'mesa' }
};
const ROTULOS = { piernas: [['Mordida', -1.35, -3.9], ['Derecha', -.1, -6.6], ['Izquierda', 2.6, -6.6]], prueba: [['Paciente', -.85, -1.45], ['Persona sana', .85, -1.45]] };
const limita = (u) => Math.min(1, Math.max(0, u));

/* ---------- Piernas ---------- */

const BORDE = .55, MORDIDA = [-.55, -3.9]; // altura donde termina la hinchazón y sitio de los colmillos
const sdPierna = (x, y, z) => {
    let d = caps(x, y, z, [.1, 5.6, -.05], [0, 1, 0], 1.3, .8);
    d = une(d, elip(x, y, z, 0, .75, .34, .5, .62, .5), .3); // rótula
    d = une(d, caps(x, y, z, [0, .6, -.05], [0, -4.2, -.02], .68, .4), .3);
    d = une(d, elip(x, y, z, .16, -1.05, -.36, .58, 1.6, .56), .3); // gemelos
    d = une(d, elip(x, y, z, -.2, -.9, -.32, .5, 1.45, .52), .3);
    if (y > -3) return d;
    d = une(d, elip(x, y, z, .38, -4.3, .02, .17, .24, .22), .16); // tobillos
    d = une(d, elip(x, y, z, -.38, -4.45, -.04, .17, .24, .22), .16);
    d = une(d, elip(x, y, z, 0, -4.8, -.38, .4, .5, .5), .3); // talón
    d = une(d, caps(x, y, z, [0, -4.75, .1], [-.02, -5.1, 1.55], .42, .36), .3);
    d = une(d, elip(x, y, z, -.02, -5.12, 1.6, .6, .26, .5), .25);
    for (const [a, l, r] of [[.42, 2.45, .17], [.14, 2.42, .125], [-.1, 2.33, .115], [-.31, 2.22, .11], [-.5, 2.08, .105]]) d = une(d, caps(x, y, z, [a * .95, -5.12, 1.75], [a, -5.14, l], r, r * .9), .07);
    return d;
};
const enFrente = (x, y) => { let z = 3; for (let i = 0; i < 120; i++) { const d = sdPierna(x, y, z); if (d < .001) break; z -= d * .7; } return V(x, y, z); };
/* Cuánto crece la piel hinchada en cada altura */
const crece = (y) => .27 * suave(limita((BORDE - y) / .5)) * mezcla(1, .5, suave(limita((-3.2 - y) / 1.6)));
const PIEL = [.6, .335, .21], MORADO = [.2, .05, .12];
const color = (hinchada) => (x, y, z) => {
    const v = 1 + .045 * Math.sin(x * 5 + 1) * Math.cos(y * 3.1), h = hinchada ? suave(limita((BORDE - y) / .4)) : 0;
    let c = PIEL.map((p, i) => mezcla(p * v, [.66, .25, .2][i], .5 * h));
    if (hinchada) {
        const d = Math.hypot(x - MORDIDA[0], (y - MORDIDA[1]) * .55, z - .2), m = suave(limita((1.05 + .18 * Math.sin(y * 7 + x * 5) - d) / .8)) * .85;
        c = c.map((p, i) => mezcla(p, MORADO[i], m));
    }
    return c;
};

function crearPiernas() {
    const zona = new T.Group(), piel = mat(0xffffff, { vertexColors: true, roughness: .5 }), LIM = [[-1.55, -5.65, -1.5], [1.65, 4.6, 2.75], .085];
    const sana = pieza(malla(sdPierna, ...LIM, color(false)), piel, 2.7, 0, 0);
    /* La izquierda es el reflejo: se voltean los triángulos para que mire hacia afuera */
    { const g = sana.geometry, p = g.attributes.position, n = g.attributes.normal, k = g.index.array; for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)); } for (let i = 0; i < k.length; i += 3) [k[i], k[i + 1]] = [k[i + 1], k[i]]; }
    const mala = pieza(malla(sdPierna, ...LIM, color(true)), piel);
    { const g = mala.geometry, p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const k = crece(p.getY(i)); p.setXYZ(i, p.getX(i) + n.getX(i) * k, p.getY(i) + n.getY(i) * k * .4, p.getZ(i) + n.getZ(i) * k); } g.computeVertexNormals(); }
    for (const o of [sana, mala]) o.receiveShadow = true;
    const sabana = pieza(new T.BoxGeometry(9, 13, .3), mat(0xdbe7ea, { roughness: .95 }), 1.3, -.6, -1.75), manta = pieza(new T.CapsuleGeometry(1.75, 3.4, 8, 24).rotateZ(Math.PI / 2), mat(0x2f7f86, { roughness: .9, emissive: 0x174046, emissiveIntensity: .6 }), 1.3, 4.35, -.25);
    const apoyo = pieza(new T.BoxGeometry(2.2, 5, .55), mat(0xc4d7dd, { roughness: .95 }), 0, -2.2, -1.35);
    sabana.receiveShadow = manta.receiveShadow = apoyo.receiveShadow = true;
    zona.add(sana, mala, sabana, manta);

    /* Dos puntos de colmillo con su gota */
    const afuera = (x, y) => { const p = enFrente(x, y), n = gradiente(sdPierna, p); return { p: p.addScaledVector(n, crece(y)), n }; };
    const enTorno = (y, a) => { const c = V(Math.cos(a * Math.PI / 180), 0, Math.sin(a * Math.PI / 180)); let r = 2.2; for (let k = 0; k < 90; k++) { const d = sdPierna(c.x * r, y, c.z * r); if (d < .001) break; r -= d * .7; } const p = V(c.x * r, y, c.z * r), n = gradiente(sdPierna, p); return { p: p.addScaledVector(n, crece(y)), n }; };
    const colmillos = grupo(...[-3.8, -4.05].flatMap((y) => {
        const s = enTorno(y, 140), o = pieza(new T.SphereGeometry(.05, 14, 10), mat(0x2a0408, { roughness: .4 })), gota = tuboPor([140, 150, 162, 176].map((a, i) => { const q = enTorno(y - i * .05, a); return q.p.addScaledVector(q.n, .008); }), .022, mat(0x8f1119, { roughness: .25, emissive: 0x7a0a10, emissiveIntensity: .5 }), 16);
        o.position.copy(s.p); o.scale.z = .5; o.quaternion.setFromUnitVectors(V(0, 0, 1), s.n);
        return [o, gota];
    }));

    /* Una vuelta de tinta o de cinta alrededor de la pierna. a0 y a1: ángulos, con 90 al frente. */
    const vuelta = (y, a0, a1, sep, radio, m, dx = 0, lado = 1, hinchada = 1) => tuboPor(Array.from({ length: 40 }, (_, i) => {
        const a = mezcla(a0, a1, i / 39) * Math.PI / 180, c = V(Math.cos(a), 0, Math.sin(a));
        let r = 2.2;
        for (let k = 0; k < 90; k++) { const d = sdPierna(c.x * r, y, c.z * r); if (d < .001) break; r -= d * .7; }
        r += sep + (hinchada ? crece(y) : 0);
        return V(lado * c.x * r + dx, y, c.z * r);
    }), radio, m, 80);
    const tinta = vuelta(BORDE, 200, -20, .012, .028, mat(0x1d4ed8, { roughness: .5 }));
    const amarilla = mat(0xfacc15, { roughness: .6 }), cinta = grupo(vuelta(-1.05, 215, -35, .03, .05, amarilla), vuelta(-1.05, 215, -35, .03, .05, amarilla, 2.7, -1, 0));

    /* Férula floja: tablilla por detrás y tres vendas */
    const venda = mat(0xf5f1e6, { roughness: .95 }), ferula = grupo(apoyo, ...[-.35, -2.5, -3.3].map((y) => vuelta(y, 235, -55, -.03, .085, venda)));
    zona.add(colmillos, tinta, cinta, ferula);
    zona.position.set(100, 0, 0);
    const punto = (x, y) => ({ ...afuera(x, y), g: zona });
    const muslo = (() => { const p = enFrente(-.25, 1.75), n = gradiente(sdPierna, p); return { p: V(2.7 - p.x, p.y, p.z), n: V(-n.x, n.y, n.z), g: zona }; })();
    return { piernas: zona, tinta, cinta, ferula, P: { borde: punto(-.3, BORDE), mordida: { ...enTorno(-3.92, 140), g: zona }, muslo: punto(-.3, 2.1) }, inyeccion: muslo };
}

/* ---------- Frasco con la serpiente ---------- */

function crearFrasco() {
    const zona = new T.Group(), vueltas = 2.4, N = 900, R = 28, pts = Array.from({ length: 60 }, (_, i) => { const u = i / 59, a = u * vueltas * Math.PI * 2, r = mezcla(.86, .5, u); return V(Math.cos(a) * r, -.98 + u * .95 + .03 * Math.sin(a * 3), Math.sin(a) * r); });
    const eje = new T.CatmullRomCurve3(pts), g = new T.TubeGeometry(eje, N, .2, R), p = g.attributes.position, c = new Float32Array(p.count * 3);
    /* El tubo se afina hacia la cola y lleva triángulos oscuros a los lados */
    for (let i = 0; i <= N; i++) {
        const u = i / N, o = eje.getPointAt(u), grueso = Math.min(1, .16 + u * 3.2) * (u > .93 ? mezcla(1, .62, (u - .93) / .07) : 1);
        for (let j = 0; j <= R; j++) {
            const k = i * (R + 1) + j, q = V().fromBufferAttribute(p, k).sub(o).multiplyScalar(grueso).add(o), alto = (q.y - o.y) / (.2 * grueso);
            p.setXYZ(k, q.x, q.y, q.z);
            const f = Math.abs((u * 34) % 1 - .5) * 2, tri = limita((alto + .75) / 1.6), oscuro = f < 1 - tri * .85 && alto > -.75 ? 1 : 0, filo = Math.abs(f - (1 - tri * .85)) < .13 && alto > -.75;
            c.set(alto < -.72 ? [.42, .35, .2] : filo ? [.42, .33, .17] : oscuro ? [.035, .02, .01] : [.15, .085, .04], k * 3);
        }
    }
    g.setAttribute('color', new T.BufferAttribute(c, 3));
    g.computeVertexNormals();
    const cuerpo = pieza(g, mat(0xffffff, { vertexColors: true, roughness: .55 }));
    /* Cabeza en punta de lanza */
    const sdCabeza = (x, y, z) => { const ax = Math.abs(x); let d = une(caps(x, y, z, [0, 0, -.2], [0, 0, .2], .13, .1), elip(ax, y, z, .12, 0, -.08, .13, .1, .17), .08); return une(d, elip(ax, y, z, .085, .06, .1, .035, .035, .06), .03); };
    const cabeza = grupo(pieza(malla(sdCabeza, [-.36, -.2, -.42], [.36, .22, .4], .024, (x, y, z) => y < -.03 ? [.42, .35, .2] : Math.abs(y - .01 + z * .05) < .025 && z < .08 ? [.03, .018, .01] : [.15, .085, .04]), mat(0xffffff, { vertexColors: true, roughness: .5 })));
    for (const l of [-1, 1]) cabeza.add(pieza(new T.SphereGeometry(.028, 12, 10), mat(0xd6a62c, { roughness: .2 }), l * .125, .055, .1), pieza(new T.BoxGeometry(.008, .042, .012), mat(0x050505), l * .152, .055, .1), pieza(new T.SphereGeometry(.013, 8, 6), mat(0x050302), l * .105, .015, .2));
    const fin = eje.getPointAt(1), dir = eje.getTangentAt(1);
    cabeza.position.copy(fin).addScaledVector(dir, .14); cabeza.quaternion.setFromUnitVectors(V(0, 0, 1), V(dir.x, .12, dir.z).normalize());
    const claro = mat(0xd7f0f5, { transparent: true, opacity: .16, roughness: .05, depthWrite: false, side: T.DoubleSide });
    const pared = pieza(new T.LatheGeometry([[0, -1.3], [1.08, -1.3], [1.18, -1.2], [1.18, .85], [1.0, 1.1], [.92, 1.16], [.92, 1.32]].map(([r, y]) => new T.Vector2(r, y)), 48), claro);
    const tapa = pieza(new T.CylinderGeometry(1, 1, .24, 40), mat(0xb4552d, { roughness: .5, metalness: .2 }), 0, 1.4, 0), mesa = pieza(new T.CylinderGeometry(3.4, 3.4, .12, 64), mat(0x7a5a3c, { roughness: .9 }), 0, -1.4, 0);
    pared.castShadow = false; mesa.receiveShadow = true;
    const brillo = pieza(new T.PlaneGeometry(.07, 1.7), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .35, depthWrite: false }), -.72, -.15, .95); brillo.rotation.y = -.65; brillo.castShadow = false;
    zona.add(mesa, cuerpo, cabeza, pared, brillo, tapa);
    zona.position.set(130, 0, 0);
    return zona;
}

/* ---------- Prueba de coagulación ---------- */

function crearPrueba() {
    const zona = new T.Group(), RT = .26, ALTO = 2.1, NIVEL = -.25, madera = mat(0xb08a5e, { roughness: .8 });
    const vidrio = mat(0xe2f6fa, { transparent: true, opacity: .24, roughness: .04, depthWrite: false, side: T.DoubleSide });
    const tubo = (x, c) => {
        const g = new T.Group(), v = pieza(new T.LatheGeometry([...Array.from({ length: 9 }, (_, i) => { const a = -Math.PI / 2 + i / 8 * Math.PI / 2; return [Math.cos(a) * .32, -1.0 + .32 + Math.sin(a) * .32]; }), [.32, ALTO - 1], [.37, ALTO - .97], [.37, ALTO - .92]].map(([r, y]) => new T.Vector2(r, y)), 32), vidrio);
        const s = pieza(new T.SphereGeometry(1, 32, 16), mat(c, { roughness: .3 }));
        v.castShadow = false; v.renderOrder = 2;
        g.add(s, v);
        g.position.set(x, .25, 0);
        /* Al inclinarlo, la superficie líquida queda horizontal: cada columna de sangre sube o baja según su lado. Un coágulo no cambia. */
        const inclina = (a, llena, liquida) => {
            g.rotation.z = a; g.position.y = .25 + .9 * Math.min(1, Math.abs(a) * 3); // sale de la gradilla para inclinarlo
            const p = s.geometry.attributes.position, t = liquida ? Math.tan(a) : 0, tope = mezcla(-.99, NIVEL, llena);
            for (let i = 0; i < p.count; i++) {
                /* Anillos 0 a 7: la superficie. 8 a 16: el fondo redondo. */
                const j = Math.floor(i / 33), f = i % 33 / 32 * Math.PI * 2, r = j < 8 ? j / 7 : Math.sin((16 - j) / 8 * Math.PI / 2), x = -Math.cos(f) * r * RT, fondo = -.68 - .28 * Math.sqrt(Math.max(0, 1 - r * r));
                p.setXYZ(i, x, j < 8 ? Math.max(fondo, tope - x * t) : fondo, Math.sin(f) * r * RT);
            }
            p.needsUpdate = true;
            s.geometry.computeVertexNormals();
            s.visible = llena > .02;
        };
        zona.add(g);
        return { g, inclina };
    };
    const paciente = tubo(-.85, 0x8e0f18), sano = tubo(.85, 0x4d0a10);
    const gradilla = grupo(pieza(new T.BoxGeometry(3.3, .14, 1), madera, 0, -1.02, 0), pieza(new T.BoxGeometry(3.3, .1, .14), madera, 0, -.35, -.5), pieza(new T.BoxGeometry(.12, 1.4, .5), madera, -1.6, -.4, -.35), pieza(new T.BoxGeometry(.12, 1.4, .5), madera, 1.6, -.4, -.35));
    gradilla.children.forEach((o) => { o.receiveShadow = true; });
    /* Reloj: la aguja larga recorre los 20 minutos */
    const reloj = new T.Group(), aguja = grupo(pieza(new T.BoxGeometry(.045, .5, .02), mat(0x0f172a), 0, .23, .08));
    reloj.add(pieza(new T.CylinderGeometry(.72, .72, .1, 48).rotateX(Math.PI / 2), mat(0x0f766e)), pieza(new T.CylinderGeometry(.64, .64, .12, 48).rotateX(Math.PI / 2), mat(0xf8fafc)), aguja);
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, m = pieza(new T.BoxGeometry(.03, i % 3 ? .06 : .12, .02), mat(0x334155), Math.sin(a) * .54, Math.cos(a) * .54, .065); m.rotation.z = -a; reloj.add(m); }
    const corta = pieza(new T.BoxGeometry(.06, .32, .02), mat(0x0f172a), .11, -.09, .075); corta.rotation.z = -2.2;
    reloj.add(corta);
    reloj.position.set(0, 2.45, -.9);
    zona.add(gradilla, reloj);
    zona.position.set(160, 0, 0);
    return { prueba: zona, paciente, sano, aguja };
}

/* ---------- Mesa con los frascos de suero ---------- */

function crearMesa(vidrio) {
    const zona = new T.Group(), mesa = pieza(new T.BoxGeometry(7, .14, 3.4), mat(0xcfdde2, { roughness: .6 }), 0, -.72, 0);
    mesa.receiveShadow = true;
    const frascos = Array.from({ length: 6 }, (_, i) => {
        const g = grupo(pieza(new T.CylinderGeometry(.2, .2, .62, 28), vidrio, 0, 0, 0), pieza(new T.CylinderGeometry(.17, .17, .46, 28), mat(0xf0dfa0, { transparent: true, opacity: .75, roughness: .2 }), 0, -.05, 0), pieza(new T.CylinderGeometry(.205, .205, .3, 28, 1, true), mat(0xf8fafc, { roughness: .8 }), 0, -.05, 0),
            pieza(new T.CylinderGeometry(.207, .207, .07, 28, 1, true), mat(0x0f766e, { roughness: .7 }), 0, .04, 0), pieza(new T.CylinderGeometry(.1, .15, .1, 24), vidrio, 0, .36, 0), pieza(new T.CylinderGeometry(.13, .13, .11, 24), mat(0xb91c1c, { roughness: .4, metalness: .3 }), 0, .45, 0));
        g.userData.x = -1.55 + (i % 6) * .62;
        zona.add(g);
        return g;
    });
    zona.add(mesa);
    zona.position.set(190, 0, 0);
    return { mesa: zona, frascos };
}

/* ---------- Escena ---------- */

export function crear() {
    const m = crearMundo(), { esc, pac, enCara, plastico } = m;
    m.bolsa.visible = false;
    const vidrio = plasticoClaro(), piernas = crearPiernas(), frasco = crearFrasco(), prueba = crearPrueba(), mesa = crearMesa(vidrio);
    esc.add(piernas.piernas, frasco, prueba.prueba, mesa.mesa);

    /* Boca, encías que sangran y ronchas */
    m.cara.add(tuboPor([-.13, -.06, 0, .06, .13].map((x) => enCara(x, 2.075 + .012 * Math.cos(x * 24))), .02, mat(0x8a4a55, { roughness: .45 }), 16));
    const sangre = mat(0xb01020, { roughness: .2 }), encias = grupo(tuboPor([-.09, -.03, .03, .09].map((x) => enCara(x, 2.077).add(V(0, 0, .013))), .012, sangre, 14), tuboPor([[.09, 2.07], [.105, 2.03], [.1, 1.98], [.108, 1.945]].map(([x, y]) => enCara(x, y).add(V(0, 0, .006))), .01, sangre, 14));
    m.cara.add(encias);
    const ronchaM = mat(0xe2606a, { roughness: .6, transparent: true, opacity: 0 }), ronchas = new T.Group();
    let semilla = 7;
    const azar = () => (semilla = semilla * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 46; i++) {
        const x = mezcla(-.8, .8, azar()), y = mezcla(.1, 1.5, azar()), p = enCara(x, y), o = pieza(new T.SphereGeometry(.05 + .06 * azar(), 14, 10), ronchaM);
        if (Math.abs(x) > .25 && y > 1.2) continue;
        o.position.copy(p); o.quaternion.setFromUnitVectors(V(0, 0, 1), gradiente(sdCuerpo, p)); o.scale.set(1.3, 1, .16); o.castShadow = false;
        ronchas.add(o);
    }
    pac.add(ronchas);

    /* Vía en el antebrazo izquierdo y suero en su poste */
    const antes = pac.children.length, vena = cateter(pac, plastico), via = pac.children.slice(antes);
    const lugar = V(2.75, -.9, 1.75);
    const liquido = pieza(new T.BoxGeometry(.36, .1, .5), mat(0xf3d774, { transparent: true, opacity: .85, roughness: .15, emissive: 0x8a6a1c, emissiveIntensity: .3 })), funda = pieza(new T.BoxGeometry(.4, .13, .62), mat(0xe2f3fb, { transparent: true, opacity: .35, roughness: .1, depthWrite: false })), palo = barra(.025, .025, -2.8, 2.35, METAL);
    liquido.position.copy(lugar); funda.position.copy(lugar); palo.position.set(lugar.x, lugar.y + .12, -.2);
    const goteo = pieza(new T.SphereGeometry(.03, 10, 8), mat(0xf3d774, { emissive: 0xb78a1c, emissiveIntensity: .6 }));
    const suero = grupo(palo, liquido, funda, goteo, barra(.05, .05, 1.15, 1.42, plastico), tuboPor([V(lugar.x, lugar.y, 1.15), V(2.72, -.95, .8), V(2.2, -.95, .5), vena.p.clone().addScaledVector(vena.n, .3), vena.p.clone().addScaledVector(vena.n, .15)], .014, plastico, 40));
    suero.children[4].position.x = lugar.x; suero.children[4].position.y = lugar.y;
    pac.add(suero);

    const inst = { adrenalina: grupo(jeringa(plastico, 0xfca5a5)) };
    inst.adrenalina.children[0].scale.setScalar(2.4); // las piernas están a mayor escala que el cuerpo
    esc.add(inst.adrenalina);
    E = { ...m, ...piernas, ...prueba, ...mesa, frasco, encias, ronchas, ronchaM, via, suero, liquido, goteo, lugar, inst, zonas: { piernas: piernas.piernas, frasco, prueba: prueba.prueba, mesa: mesa.mesa }, VISTAS, ACCIONES, ROTULOS, reponer, cuadro, alVerDentro: () => {}, llena: 0, gira: 0, usados: 0, resta: 1 };
    return E;
}

function reponer() {
    E.pac.rotation.x = -72 * Math.PI / 180;
    E.pac.position.set(0, 0, 0);
    E.brazo(0);
    for (const k of ['tinta', 'ferula', 'suero', 'mascara']) E[k].visible = false;
    E.via.forEach((o) => { o.visible = false; });
    E.llena = E.gira = E.usados = 0;
    E.resta = 1;
}
const espera = (s) => anima(s, () => {});

const ACCIONES = {
    async auxilios() { E.ferula.visible = true; await espera(1.4); },
    async marcar() { E.tinta.visible = true; const n = E.tinta.geometry.index.count; await anima(1.4, (u) => E.tinta.geometry.setDrawRange(0, Math.floor(n * u))); },
    medir: () => espera(1.6),
    async via() { E.via.forEach((o) => { o.visible = true; }); await espera(1.2); },
    async tubo() {
        await anima(1.4, (u) => { E.llena = suave(u); });
        await anima(2.4, (u) => { E.gira = suave(u); });
    },
    async dosis() { await anima(1.8, (u) => { E.usados = suave(u); }); },
    async pasar() { E.st.quieto = 1; E.suero.visible = true; await anima(2.6, (u) => { E.resta = 1 - .15 * u; }); E.st.quieto = 0; },
    async reaccion() {
        E.st.quieto = 1;
        irA('muslo');
        await espera(.9);
        await entraSale(E.inst.adrenalina, E.inyeccion, -.2, .9);
        irA('pecho');
        E.mascara.visible = true;
        await espera(1.6);
        E.st.quieto = 0;
    },
    async seguir() { await anima(2.6, (u) => { E.resta = mezcla(.85, .08, u); }); E.mascara.visible = false; },
    async control() { E.resta = 1; await espera(1.4); },
    async remitir() { await anima(1.4, (u) => { E.resta = mezcla(1, .1, u); }); }
};

function cuadro({ st, reloj, ocupado }) {
    const pasos = window.SIM_CASOS.serpiente.pasos, id = pasos[Math.min(st.paso, pasos.length - 1)].id, hecho = (k) => st.paso > pasos.findIndex((p) => p.id === k), jugando = st.modo !== 'portada';
    E.st = st;
    E.cinta.visible = hecho('medir') && !hecho('gravedad');
    E.encias.visible = st.sangra > .5;
    E.ronchaM.opacity = .8 * st.ronchas;
    E.ronchas.visible = st.ronchas > .02;
    /* Los tubos solo se inclinan cuando toca leerlos */
    const lee = jugando && (st.paso && hecho('tubo') && !ocupado), va = lee ? .95 * suave(limita(Math.sin(reloj * 1.1) * .8 + .5)) : 0;
    E.paciente.inclina(-va, E.llena, true);
    E.sano.inclina(-va, E.llena, false);
    E.aguja.rotation.z = -E.gira * Math.PI * 2 / 3;
    /* Los 4 frascos elegidos se adelantan */
    E.frascos.forEach((f, i) => { const k = i < 4 ? E.usados : 0; f.position.set(f.userData.x, -.34 + .1 * Math.sin(Math.PI * k), .1 + .85 * k); });
    /* Bolsa: baja el nivel y caen gotas */
    E.liquido.scale.z = E.resta; E.liquido.position.z = E.lugar.z - .25 * (1 - E.resta);
    const pasa = !st.leyendo || !window.SIM_CASOS.serpiente.reacciona(st), parado = hecho('pasar') && !hecho('seguir') && (id !== 'reaccion' || !pasa), c = (reloj * 1.6) % 1;
    E.goteo.visible = !parado && c < .7;
    E.goteo.position.set(E.lugar.x, E.lugar.y, 1.4 - .2 * c);
}
