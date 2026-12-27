/*
 * Escena 3D del simulador de trauma: xABCDE en un motociclista. La pierna y el tórax heridos son los izquierdos (+x).
 * Los pasos y el paciente simulado están en js/simulador-datos.js; la ventana, en js/simulador-3d.js.
 */
import { T, V, GR, mezcla, suave, elip, caps, une, corta, sdCuerpo, sdPulmon, gradiente, malla, enPiel, mat, METAL, pieza, grupo, barra, tuboPor, parche, crearMundo, cateter, jeringa, manosDe } from './simulador-cuerpo.js';
import { anima, apuntar, entraSale, soplo, soltar } from './simulador-3d.js';

let E = null;

const VISTAS = {
    general: { t: [.1, -1.0, 0], d: [.75, -.6, 1], r: 12.5, eje: .45 },
    muslo: { t: [.35, -2.85, .1], d: [.55, -.55, 1], r: 5.4, eje: .5 },
    cara: { t: [0, 2.0, .2], d: [-.6, -.25, 1], r: 4.4, eje: .6 },
    torax: { t: [.35, .45, .1], d: [.75, -.2, 1], r: 5.4, eje: .8 },
    brazos: { t: [.2, -.1, .3], d: [.1, -.75, 1], r: 8.6, eje: .7 },
    pelvis: { t: [0, -1.7, .1], d: [-.12, -.5, 1], r: 5.8, eje: .7 },
    eco: { t: [0, 0, 0], d: [0, 0, 1], r: 6.4, eje: 0, zona: 'eco' }
};
const ROTULOS = { eco: [['Diafragma', -1.05, -.3], ['Bazo', -.25, .72], ['Riñón', .3, -.72]] };

/* ---------- Pelvis y piernas ---------- */

const sdPiernas = (x, y, z) => {
    const ax = Math.abs(x);
    let d = une(elip(x, y, z, 0, -1.62, 0, .95, .68, .6), caps(ax, y, z, [.42, -1.8, 0], [.47, -3.25, .02], .42, .235), .25);
    d = une(d, elip(ax, y, z, .47, -3.27, .1, .19, .22, .17), .1); // rodilla
    d = une(d, caps(ax, y, z, [.47, -3.25, .02], [.47, -4.5, -.3], .215, .115), .1);
    d = une(d, elip(ax, y, z, .47, -3.72, -.14, .2, .42, .2), .12); // pantorrilla
    return une(d, caps(ax, y, z, [.47, -4.55, -.34], [.54, -4.68, .08], .125, .09), .08);
};
const enFrente = (f, x, y) => { let z = 1.2; for (let i = 0; i < 70; i++) { const d = f(x, y, z); if (d < .001) break; z -= d * .8; } const p = V(x, y, z); return { p, n: gradiente(f, p) }; };
/* Franja que rodea el cuerpo entre dos alturas */
const franja = (f, sep, arriba, abajo) => (x, y, z) => corta(corta(f(x, y, z) - sep, y - arriba, .02), abajo - y, .02);

/* ---------- Imagen de ecografía: una malla con un color por vértice ---------- */

function imagenEco() {
    const n = 260, g = new T.PlaneGeometry(4.6, 3.9, n, n), p = g.attributes.position, c = new Float32Array(p.count * 3);
    const el = (x, y, cx, cy, rx, ry, a) => { const dx = x - cx, dy = y - cy, u = dx * Math.cos(a) + dy * Math.sin(a), w = dy * Math.cos(a) - dx * Math.sin(a); return Math.hypot(u / rx, w / ry); };
    let semilla = 7;
    const azar = () => (semilla = semilla * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), dy = 2.6 - y, r = Math.hypot(x, dy), a = Math.atan2(x, dy);
        let b = .012;
        if (Math.abs(a) < .62 && r > .85 && r < 4.35) {
            const bazo = el(x, y, -.25, .72, 1.05, .52, -.12), rin = el(x, y, .3, -.72, .98, .47, -.12), liquido = el(x, y, .02, .05, 1.35, .3, -.12);
            b = .3 + .08 * Math.sin(r * 9 + x * 3); // tejido
            if (liquido < 1) b = .015;
            if (bazo < 1) b = .36; else if (bazo < 1.05) b = .62;
            if (rin < 1) b = rin < .42 ? .72 : .17; else if (rin < 1.07) b = .7;
            const dia = Math.abs(Math.hypot(x - .5, y - .2) - 2.05);
            if (x < -.9 && y > -.6 && dia < .035) b = .95;
            b *= (.45 + azar() * 1.1) * (1.1 - .13 * r);
        }
        c[i * 3] = b * .92; c[i * 3 + 1] = b * .97; c[i * 3 + 2] = b;
    }
    g.setAttribute('color', new T.BufferAttribute(c, 3));
    const o = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true }));
    const marco = pieza(new T.BoxGeometry(5, 4.3, .2), mat(0x1f2933, { roughness: .5 }), 0, 0, -.12);
    marco.castShadow = false;
    return grupo(marco, o);
}

export function crear() {
    const m = crearMundo({ raspones: true }), { esc, pac, piel, plastico } = m;
    m.manta.visible = false;
    pac.remove(m.manta);

    /* Todo lo del paciente va en un grupo que gira en bloque sobre la camilla */
    const bloque = new T.Group();
    for (const o of pac.children.slice()) if (o !== m.cama) bloque.add(o);
    pac.add(bloque);

    const tono = (x, y) => { const v = 1 + .05 * Math.sin(x * 9) * Math.cos(y * 7), r = x < 0 && y < -3.05 && y > -3.5 ? .5 + .5 * Math.sin(x * 50 + y * 37) : 0; return [mezcla(.6 * v, .45, r), mezcla(.335 * v, .1, r), mezcla(.21 * v, .08, r)]; };
    const piernas = pieza(malla(sdPiernas, [-1.1, -4.9, -.7], [1.1, -1.5, .75], .052, tono), piel);
    const jean = pieza(malla((x, y, z) => corta(corta(Math.min(sdPiernas(x, y, z), sdCuerpo(x, y, z)) - .045, y + 1.3, .03), -2.42 - y + .05 * Math.sin(x * 17), .03), [-1.2, -2.6, -.8], [1.2, -1.15, .8], .055), mat(0x2b3f63, { roughness: .95 }));
    piernas.receiveShadow = jean.receiveShadow = true;
    bloque.add(piernas, jean);

    /* Herida del muslo, chorro y charco */
    const rojo = mat(0x8f0b12, { roughness: .18 }), oscuro = mat(0x4a0508, { roughness: .3 });
    const mus = enFrente(sdPiernas, .42, -3.0), herida = grupo(pieza(new T.SphereGeometry(.1, 20, 14), oscuro), pieza(new T.TorusGeometry(.1, .022, 10, 28), mat(0xb4232a, { roughness: .4 })));
    herida.scale.set(1.25, .75, .5);
    herida.position.copy(mus.p); herida.quaternion.setFromUnitVectors(V(0, 0, 1), mus.n);
    const manchas = grupo(...[[.55, -3.12, .1], [.33, -3.14, .075], [.6, -2.95, .06], [.48, -3.32, .07], [.3, -2.9, .05]].map(([x, y, r]) => { const s = enFrente(sdPiernas, x, y), o = pieza(new T.SphereGeometry(r, 16, 10), rojo); o.position.copy(s.p); o.scale.set(1, 1.5, .16); o.quaternion.setFromUnitVectors(V(0, 0, 1), s.n); return o; }));
    const chorro = Array.from({ length: 34 }, () => pieza(new T.SphereGeometry(.026, 8, 6), rojo));
    bloque.add(herida, manchas, ...chorro);
    const charco = grupo(...[[.95, -3.05, 1], [1.25, -2.75, .6], [1.1, -3.5, .7]].map(([x, y, r]) => { const o = pieza(new T.SphereGeometry(.5 * r, 32, 12), rojo, x, y, -.7); o.scale.z = .03; o.castShadow = false; o.receiveShadow = true; return o; }));
    pac.add(charco);

    /* Torniquete, con su varilla y la hora */
    const negro = mat(0x1b2028, { roughness: .8 }), yT = -2.68, frenteT = enFrente(sdPiernas, .45, yT);
    const torniquete = grupo(pieza(malla(franja((x, y, z) => x < 0 ? 1 : sdPiernas(x, y, z), .035, yT + .085, yT - .085), [-.05, yT - .2, -.6], [1.1, yT + .2, .6], .03), negro));
    const varilla = grupo(pieza(new T.CapsuleGeometry(.024, .38, 6, 12).rotateZ(Math.PI / 2), negro), pieza(new T.BoxGeometry(.13, .15, .03), mat(0xffffff, { roughness: .8 }), 0, 0, -.03));
    varilla.position.copy(frenteT.p).add(V(0, 0, .09));
    torniquete.add(varilla);
    bloque.add(torniquete);

    /* Manos que ayudan */
    const guante = mat(0x5b8fd6, { roughness: .5 }), tela = mat(0x17726f, { roughness: .9 }), mano = manosDe(guante, tela, 1.35);
    const gasa = pieza(new T.BoxGeometry(.34, .3, .07), mat(0xf3e4e2, { roughness: .95 })); gasa.position.copy(mus.p).addScaledVector(mus.n, .05); gasa.quaternion.setFromUnitVectors(V(0, 0, 1), mus.n);
    const aprietan = grupo(gasa, mano([.86, -3.0, .52], [-1, 0, -.3], [-.3, 0, -1], V(.15, 1.7, .9)), mano([.62, -3.42, .6], [-.4, 1, -.3], [-.1, -.3, -1], V(.35, 1.7, .9)));
    const mandibula = grupo(mano([-.5, 2.42, .2], [.25, -1, 0], [1, .2, -.1], V(-.2, 1.6, .5)), mano([.5, 2.42, .2], [-.25, -1, 0], [-1, .2, -.1], V(.2, 1.6, .5)));
    bloque.add(aprietan, mandibula);
    const giran = grupo(mano([.95, 1.0, .55], [.6, -.1, -1], [-.8, 0, -.6], V(.3, 1.9, .5)), mano([.95, -1.7, .6], [.6, 0, -1], [-.8, 0, -.6], V(-.3, 1.9, .5)));
    bloque.add(giran);

    /* Boca con sangre, collar y ojos */
    const boca = enFrente(sdCuerpo, 0, 2.06), sangreBoca = grupo(...[[0, 2.06, .075], [.07, 2.0, .045], [.12, 1.93, .035]].map(([x, y, r]) => { const s = enFrente(sdCuerpo, x, y), o = pieza(new T.SphereGeometry(r, 16, 12), rojo); o.position.copy(s.p); o.scale.z = .4; return o; }));
    const collar = grupo(pieza(malla((x, y, z) => corta(corta(Math.hypot(x, (z - .04 - (y - 1.6) * .25) * .92) - .39, y - 1.8 - .28 * z, .03), 1.4 - y + .1 * z, .03), [-.55, 1.2, -.6], [.55, 2.05, .7], .035), mat(0xf4f1e6, { roughness: .8 })), pieza(new T.BoxGeometry(.2, .16, .02), mat(0x2563eb, { roughness: .7 }), .3, 1.6, .36));
    collar.children[1].rotation.y = .75;
    const abiertos = new T.Group(), pupilas = [];
    for (const l of [-1, 1]) {
        const s = enFrente(sdCuerpo, l * .155, 2.275), ojo = grupo(pieza(new T.SphereGeometry(.075, 22, 14), mat(0xf5f1ea, { roughness: .2 })));
        const iris = pieza(new T.SphereGeometry(.036, 18, 12), mat(0x4a2c17, { roughness: .2 }), 0, 0, .05), pup = pieza(new T.SphereGeometry(.024, 16, 10), mat(0x050505, { roughness: .1 }), 0, 0, .072);
        iris.scale.z = pup.scale.z = .5;
        ojo.add(iris, pup); ojo.position.copy(s.p).add(V(0, 0, -.015)); ojo.scale.set(1.05, .42, .5);
        pupilas.push(pup); abiertos.add(ojo);
    }
    bloque.add(sangreBoca, collar, abiertos);
    const cerrados = [m.cara.children[1], m.cara.children[3]];

    /* Herida del tórax y su apósito: tres lados pegados y el de abajo libre */
    const yH = .42, aH = 128, hp = enPiel(yH, aH, 1), sTorax = { p: hp, n: gradiente(sdCuerpo, hp) };
    const heridaT = grupo(pieza(new T.SphereGeometry(.075, 20, 14), oscuro), pieza(new T.TorusGeometry(.078, .02, 10, 26), mat(0xb4232a, { roughness: .4 })));
    heridaT.position.copy(hp); heridaT.quaternion.setFromUnitVectors(V(0, 0, 1), sTorax.n); heridaT.scale.set(1.2, .8, .5); heridaT.children.forEach((o) => { o.castShadow = false; });
    const lam = (y0, y1, a0, a1, sep, mt) => parche((u, v) => [mezcla(y0, y1, v), mezcla(a1, a0, u), 1], sep, mt); // del lado izquierdo el ángulo va al revés, o la cara queda hacia adentro
    const blanca = mat(0xffffff, { roughness: .9, side: T.DoubleSide });
    const lamina = lam(yH - .24, yH + .24, aH - 17, aH + 17, .03, mat(0xd6f0f7, { transparent: true, opacity: .55, roughness: .15, side: T.DoubleSide, depthWrite: false }));
    const aposito = grupo(lamina, lam(yH + .19, yH + .29, aH - 21, aH + 21, .036, blanca), lam(yH - .24, yH + .24, aH - 21, aH - 14, .036, blanca), lam(yH - .24, yH + .24, aH + 14, aH + 21, .036, blanca));
    const coagulo = lam(yH - .3, yH - .2, aH - 12, aH + 12, .04, mat(0x6d0a10, { roughness: .3, side: T.DoubleSide }));
    const levanta = mano([.95, -.2, .95], [-.35, .9, -.45], [-.2, -.4, -1], V(.6, 1.6, .9));
    bloque.add(heridaT, aposito, coagulo, levanta);

    /* Por dentro: pulmones, corazón y pelvis */
    const dentro = new T.Group(), rosa = (c) => mat(c, { roughness: .55 }), hueso = mat(0xe9dfc8, { roughness: .65 });
    const pulmon = (l) => { const g = malla(sdPulmon(l), l < 0 ? [-1.05, -.65, -.7] : [-.05, -.65, -.7], l < 0 ? [.05, 1.6, .7] : [1.05, 1.6, .7], .055), eje = V(l * .2, .42, -.06); g.translate(-eje.x, -eje.y, -eje.z); const o = pieza(g, rosa(0xe58f93)); o.position.copy(eje); return o; };
    const pulD = pulmon(-1), pulI = pulmon(1);
    const corazon = pieza(new T.SphereGeometry(.34, 28, 22), rosa(0xb3343c), .12, .14, .2); corazon.rotation.z = .5;
    const traquea = tuboPor([V(0, 1.75, .12), V(0, 1.3, .05), V(0, .72, -.02)], .065, mat(0xd6e4ea), 30);
    /* Cada hemipelvis gira sobre su articulación con el sacro: así se abre y se cierra */
    const ala = (l) => {
        const g = new T.Group(), f = (x, y, z) => corta(corta(elip(x, y, z, .36, 0, -.02, .42, .46, .36), -elip(x, y, z, .28, .06, .1, .4, .46, .36), .03), -.3 - y, .05);
        const hoja = pieza(malla((x, y, z) => f(x * l, y, z), l > 0 ? [-.1, -.5, -.45] : [-.9, -.5, -.45], l > 0 ? [.9, .55, .45] : [.1, .55, .45], .035), hueso);
        const p = (x, y, z) => V(l * x, y, z);
        g.add(hoja, tuboPor([p(.52, -.3, 0), p(.3, -.32, .24), p(.02, -.36, .36)], .055, hueso, 20), tuboPor([p(.5, -.42, -.04), p(.34, -.66, .08), p(.12, -.56, .28), p(.03, -.42, .36)], .05, hueso, 24), pieza(new T.SphereGeometry(.12, 20, 14), hueso, l * .56, -.36, 0));
        g.position.set(l * .1, -1.5, -.12);
        return g;
    };
    const alas = [ala(-1), ala(1)], sacro = pieza(new T.CylinderGeometry(.19, .07, .55, 14), hueso, 0, -1.62, -.26);
    sacro.scale.z = .6;
    const femures = [-1, 1].map((l) => grupo(tuboPor([V(l * .67, -1.87, -.1), V(l * .82, -1.98, -.06)], .06, hueso, 10), tuboPor([V(l * .84, -1.9, -.06), V(l * .74, -2.3, -.02), V(l * .5, -3.2, .0)], .065, hueso, 24)));
    const columna = Array.from({ length: 13 }, (_, i) => pieza(new T.CylinderGeometry(.1, .1, .15, 14), hueso, 0, 1.2 - i * .2, -.36));
    const hematoma = pieza(new T.SphereGeometry(.34, 28, 20), mat(0x9b1018, { transparent: true, opacity: .6, roughness: .3 }), 0, -1.78, .02);
    dentro.add(pulD, pulI, corazon, traquea, ...alas, sacro, ...femures, ...columna, hematoma);
    dentro.traverse((o) => { o.castShadow = false; });
    bloque.add(dentro);

    /* Faja pélvica */
    const yF = -1.98, faja = grupo(pieza(malla(franja(sdPiernas, .1, yF + .19, yF - .19), [-1.25, yF - .32, -.85], [1.25, yF + .32, .85], .05), mat(0xf97316, { roughness: .85, transparent: true })), pieza(new T.BoxGeometry(.36, .26, .07), negro, 0, yF, .66));
    faja.children[0].receiveShadow = true;
    bloque.add(faja);

    /* Accesos en los dos brazos, soporte con sangre y su línea */
    const antes = bloque.children.length, vena = cateter(bloque, plastico), accesos = bloque.children.slice(antes);
    const cat2 = grupo(barra(.03, .035, .01, .12, mat(0xf472b6, { roughness: .4 })), pieza(new T.SphereGeometry(.12, 20, 12), mat(0xffffff, { transparent: true, opacity: .6, roughness: .4 })));
    cat2.children[1].scale.set(1, 1.3, .12); cat2.position.set(0, -.5, .165);
    m.codo.add(cat2); accesos.push(cat2);
    const poste = grupo(barra(.035, .035, -2.4, 2.6, METAL), pieza(new T.CapsuleGeometry(.2, .42, 8, 20).rotateX(Math.PI / 2), mat(0x8f0b12, { transparent: true, opacity: .92, roughness: .3 }), .0, -.25, 2.05), pieza(new T.CapsuleGeometry(.2, .42, 8, 20).rotateX(Math.PI / 2), plastico, 0, .28, 2.05));
    poste.position.set(2.45, .2, 0);
    const linea = tuboPor([V(2.45, -.05, 1.62), V(2.4, -.2, .7), V(2.0, -.5, .15), vena.p.clone().add(V(.25, 0, .22)), vena.p.clone().addScaledVector(vena.n, .16)], .018, mat(0xa3121a, { roughness: .3 }), 60);
    poste.visible = linea.visible = false;
    pac.add(poste, linea);

    /* Manta térmica, abierta sobre el torniquete para vigilarlo */
    const oro = pieza(malla((x, y, z) => { const o = .02 * Math.sin(x * 9 + y * 4) * Math.cos(y * 7 - x * 3); const d = une(une(elip(x, y, z, 0, -.5, 0, 1.12, 1.7, .74), elip(x, y, z, 0, -1.9, 0, 1.2, .8, .86), .3), caps(Math.abs(x), y, z, [.36, -2.3, 0], [.4, -4.5, -.1], .62, .42), .4); return corta(corta(d + o, y - .85, .05), .5 - Math.hypot(x - .5, y + 2.85, (z - .3) * .8), .05); }, [-1.35, -5.1, -.95], [1.35, 1.0, .95], .07), mat(0xe2b13c, { metalness: .55, roughness: .34 }));
    oro.receiveShadow = true;
    bloque.add(oro);

    /* Ecografía */
    const eco = imagenEco();
    eco.position.set(40, 0, 0);
    esc.add(eco);

    /* Instrumentos */
    const inst = {
        sonda: tuboPor([V(0, 0, 0), V(0, .02, .3), V(0, .14, .62), V(0, .16, 1.2)], .032, mat(0xe6f4f8, { transparent: true, opacity: .8, roughness: .2 }), 30),
        jeringa: jeringa(plastico, 0x93c5fd),
        linterna: grupo(barra(.05, .05, .0, .75, mat(0x334155, { metalness: .5, roughness: .4 })), pieza(new T.SphereGeometry(.045, 14, 10), new T.MeshBasicMaterial({ color: 0xfff6c8 }))),
        tijera: grupo(...[-1, 1].map((s) => { const h = grupo(tuboPor([V(0, .01 * s, 0), V(0, .035 * s, .3), V(0, -.06 * s, .62)], .022, METAL, 14), pieza(new T.TorusGeometry(.08, .02, 8, 20).rotateY(Math.PI / 2), mat(0xf97316), 0, -.12 * s, .7)); h.userData.s = s; return h; }))
    };
    Object.values(inst).forEach((g) => { g.visible = false; esc.add(g); });

    const P = {
        arriba: { p: V(.2, yT, .42), n: V(0, 0, 1) }, encima: { p: mus.p.clone().add(V(.12, 0, .08)), n: mus.n }, rodilla: enFrente(sdPiernas, .47, -3.36),
        trocanteres: { p: V(-.88, yF, .3), n: V(-1, 0, 1).normalize() }, crestas: { p: V(-.72, -1.38, .42), n: V(-1, 0, 1).normalize() }, cintura: { p: V(-.6, -.85, .5), n: V(-1, 0, 1).normalize() },
        boca: { p: boca.p, n: V(0, -.25, 1).normalize() }, vena: { p: vena.p.clone().addScaledVector(vena.n, .17), n: vena.n }, torax: sTorax,
        ojoD: { p: V(-.155, 2.28, .56), n: V(-.25, .3, 1).normalize() }, ojoI: { p: V(.155, 2.28, .56), n: V(.25, .3, 1).normalize() }, corte: { p: V(.0, -2.35, .5), n: V(0, -.5, 1).normalize() }
    };
    E = {
        ...m, dentro, P, VISTAS, ACCIONES, ROTULOS, reponer, cuadro, inst, zonas: { eco }, alVerDentro: (si) => { E.dentroSi = si; jean.visible = !si; m.discos.visible = !si; const f = faja.children[0]; f.material.opacity = si ? .4 : 1; f.material.depthWrite = !si; faja.children[1].visible = !si; },
        bloque, jean, chorro, charco, mus, gasa, torniquete, varilla, aprietan, mandibula, giran, sangreBoca, collar, abiertos, cerrados, pupilas, heridaT, aposito, coagulo, levanta,
        pulD, pulI, corazon, traquea, alas, hematoma, faja, accesos, poste, linea, oro
    };
    return E;
}

function reponer() {
    E.pac.rotation.x = -82 * GR;
    E.brazo(0);
    E.bloque.rotation.y = 0; E.bloque.position.z = 0;
    for (const k of ['torniquete', 'aprietan', 'mandibula', 'giran', 'collar', 'abiertos', 'aposito', 'coagulo', 'levanta', 'faja', 'poste', 'linea', 'oro', 'mascara', 'bolsa']) E[k].visible = false;
    E.sangreBoca.visible = E.heridaT.visible = true;
    for (const o of E.accesos) o.visible = false;
    for (const o of E.cerrados) o.visible = true;
    E.sangreBoca.scale.setScalar(1);
    E.abre = 1; // pelvis abierta
    soltar();
}
const espera = (seg) => anima(seg, () => {});
const llega = (g, dx, dy, dz, seg = .9) => { g.visible = true; return anima(seg, (u) => { const v = 1 - suave(u); g.position.set(dx * v, dy * v, dz * v); }); };
const sale = async (g, dx, dy, dz, seg = .7) => { await anima(seg, (u) => { const v = suave(u); g.position.set(dx * v, dy * v, dz * v); }); g.visible = false; g.position.set(0, 0, 0); };

const ACCIONES = {
    async presion() { await llega(E.aprietan, .9, -.4, 1.4); await espera(1.3); },
    async torniquete() {
        E.torniquete.visible = true;
        await anima(1, (u) => { E.torniquete.position.set(0, -2.3 * (1 - suave(u)), .12 * Math.sin(u * Math.PI)); });
        await anima(1.8, (u) => { E.varilla.rotation.z = -suave(u) * Math.PI * 5; });
        await espera(.4);
        await sale(E.aprietan, .9, -.4, 1.4);
    },
    async mandibula() {
        await llega(E.mandibula, 0, 1.4, .5);
        await anima(1.2, (u) => { E.mandibula.position.z = .07 * suave(u); });
        await espera(.6);
        E.collar.visible = true;
        await anima(.8, (u) => { E.collar.position.set(0, 0, .9 * (1 - suave(u))); });
        await sale(E.mandibula, 0, 1.4, .5);
    },
    async succion() {
        const s = E.P.boca;
        await anima(.8, (u) => apuntar(E.inst.sonda, s, mezcla(1, -.02, suave(u))));
        await anima(1.2, (u) => { E.sangreBoca.scale.setScalar(1); E.sangreBoca.children.forEach((o, i) => { const k = Math.max(.01, 1 - u * (1.4 - i * .1)); o.scale.set(k, k, .4 * k); }); });
        E.sangreBoca.visible = false;
        await anima(.6, (u) => apuntar(E.inst.sonda, s, 1.1 * suave(u)));
        E.inst.sonda.visible = false;
        E.mascara.visible = E.bolsa.visible = true;
        await espera(.9);
    },
    async aposito() {
        E.aposito.visible = true;
        await anima(1, (u) => { E.aposito.position.copy(E.P.torax.n).multiplyScalar(.9 * (1 - suave(u))); });
        await espera(1.5);
    },
    async tension() {
        await llega(E.levanta, .6, -.7, .8);
        E.coagulo.visible = false;
        soplo(E.P.torax, 2.4);
        await espera(2.4);
        await sale(E.levanta, .6, -.7, .8);
    },
    async accesos() {
        for (const o of E.accesos) o.visible = true;
        await anima(1, (u) => { for (const o of E.accesos) if (o.material) o.material.opacity = .6 * u; });
        await espera(.8);
    },
    async sangre() {
        E.poste.visible = E.linea.visible = true;
        const n = E.linea.geometry.index.count;
        await anima(1.6, (u) => E.linea.geometry.setDrawRange(0, Math.max(60, Math.floor(suave(u) * n / 60) * 60)));
        E.linea.geometry.setDrawRange(0, Infinity);
        await espera(.6);
    },
    tranexamico: () => entraSale(E.inst.jeringa, E.P.vena, 0, 1.4),
    async faja() {
        E.faja.visible = true;
        await anima(1, (u) => { const v = 1 - suave(u); E.faja.position.set(0, -.7 * v, .1 * v); E.faja.scale.set(1 + .1, 1, 1 + .08); });
        await anima(1.6, (u) => { const v = 1 - suave(u); E.faja.scale.set(1 + .1 * v, 1, 1 + .08 * v); E.abre = v; });
        await espera(.7);
    },
    eco: () => espera(1.2),
    async glasgow() {
        E.abiertos.visible = true;
        for (const o of E.cerrados) o.visible = false;
        await espera(.5);
        for (const [i, k] of [[0, 'ojoD'], [1, 'ojoI']]) {
            const s = E.P[k];
            await anima(.6, (u) => apuntar(E.inst.linterna, s, mezcla(.9, .32, suave(u))));
            await anima(.7, (u) => { for (const p of E.pupilas) p.scale.set(1 - .5 * suave(u), 1 - .5 * suave(u), .5); });
            await anima(.5, (u) => { apuntar(E.inst.linterna, s, mezcla(.32, .9, suave(u))); for (const p of E.pupilas) p.scale.set(.5 + .5 * u, .5 + .5 * u, .5); });
        }
        E.inst.linterna.visible = false;
    },
    async exponer() {
        const t = E.inst.tijera, s = { p: V(-.45, -2.4, .5), n: E.P.corte.n };
        await anima(1.5, (u) => { s.p.y = mezcla(-2.45, -1.4, u); apuntar(t, s, .05); t.children.forEach((h) => { h.rotation.x = h.userData.s * (.08 + .1 * Math.abs(Math.sin(u * 14))); }); });
        t.visible = false;
        E.linea.visible = false;
        await llega(E.giran, .5, 0, 1.4, .7);
        const gira = (a) => { E.bloque.rotation.y = -a; E.bloque.position.z = .5 * a; E.bloque.position.x = -.25 * a; };
        await anima(1.2, (u) => gira(.8 * suave(u)));
        await espera(1.1);
        await anima(1.1, (u) => gira(.8 * (1 - suave(u))));
        await sale(E.giran, .5, 0, 1.4, .5);
        E.linea.visible = true;
        E.oro.visible = true;
        await anima(1.2, (u) => { const v = 1 - suave(u); E.oro.position.set(0, -2.2 * v, 1.2 * v); });
    },
    remitir: () => espera(1)
};

function cuadro({ st, s, late, reloj }) {
    const hecho = (id) => window.simHecho(st, id), sangra = !hecho('torniquete') && st.fin !== 'paro' && !(E.torniquete.visible && E.varilla.rotation.z < -8), fuerza = hecho('presion') ? .35 : 1;
    /* Chorro que late con el pulso y cae en la camilla */
    E.chorro.forEach((o, i) => {
        const u = (reloj * 1.25 + i / E.chorro.length) % 1, k = fuerza * (.65 + .35 * Math.sin((reloj - u * .8) * 14 + (i % 3)));
        o.visible = sangra && u < .92;
        o.position.copy(E.mus.p).add(V((.75 * u + .1 * Math.sin(i * 7)) * k * 1.1, .12 * Math.cos(i * 5) * u, (2.1 * u - 2.6 * u * u) * k - (1 - k) * u * .5));
        o.scale.set(1, 1, 1 + .8 * (1 - u));
    });
    const total = Math.min(1, (st.sangre - 700) / 900);
    E.charco.scale.set(.55 + .45 * total, .55 + .45 * total, 1); E.charco.position.set(.95 * (.45 - .45 * total), -3.05 * (.45 - .45 * total), 0);
    E.gasa.material.color.setRGB(.95, .85 - .6 * Math.min(1, total * 2), .84 - .62 * Math.min(1, total * 2));
    /* Tórax */
    const c = st.colapso;
    E.pulI.scale.setScalar((1 - .62 * c) * (1 + .03 * s * (1 - c)));
    E.pulD.scale.setScalar((1 - .12 * st.apretado) * (1 + .03 * s));
    E.corazon.position.x = .12 - .22 * st.apretado; E.corazon.scale.set(.95 - .05 * late, 1.1 - .06 * late, .85 - .05 * late);
    E.traquea.rotation.z = -.08 * st.apretado;
    E.coagulo.visible = hecho('aposito') && !hecho('tension') && !E.levanta.visible;
    if (E.heridaT.visible && !hecho('aposito') && !E.aposito.visible) E.heridaT.children[0].scale.setScalar(1 + .12 * s);
    /* Pelvis */
    E.alas.forEach((a, i) => { a.rotation.y = (i ? -1 : 1) * -.3 * E.abre; });
    E.hematoma.scale.setScalar(.75 + .4 * E.abre);
    /* Palidez por la sangre perdida */
    const p = Math.max(0, Math.min(1, (110 - st.pas) / 60));
    E.piel.color.setRGB(1 + .04 * p, 1 + .16 * p, 1 + .28 * p);
    E.pielBrazo.color.setRGB(.6 * (1 + .04 * p), .335 * (1 + .16 * p), .21 * (1 + .28 * p));
}
