/*
 * Escena 3D del simulador de parto: la madre en la camilla y un corte lateral de la pelvis donde baja el bebé.
 * Los pasos y la paciente simulada están en js/simulador-datos.js; la ventana, en js/simulador-3d.js.
 */
import { T, V, mezcla, suave, elip, caps, une, corta, sdCuerpo, sdMano, gradiente, malla, mat, METAL, pieza, grupo, barra, tuboPor, crearMundo, cateter, jeringa, brazoDe, ponerBata, puntosDe, placa, cinta, encoge, ovalo } from './simulador-cuerpo.js';
import { anima, entraSale } from './simulador-3d.js';

let E = null;

const VISTAS = {
    general: { t: [0, -.35, .2], d: [-.9, -.75, 1], r: 10.5, eje: .45 },
    pecho: { t: [0, .85, .6], d: [-.7, .1, 1], r: 5.6, eje: .4 },
    brazo: { t: [1.2, .3, .1], d: [.7, -.3, 1], r: 4, eje: .7 },
    vena: { t: [1.3, -.35, .2], d: [.55, -.35, 1], r: 3.8, eje: .7 },
    canal: { t: [.1, .25, 0], d: [.06, .08, 1], r: 12, zona: 'canal' },
    placenta: { t: [.45, 0, 0], d: [0, -.25, 1], r: 6.9, zona: 'placenta' },
    bolsa: { t: [0, .05, 0], d: [0, .12, 1], r: 6, zona: 'bolsa' }
};
/* Nombres sobre los cortes: texto, x, y. En la pelvis cambian cuando nace el bebé. */
const ANTES = [['Útero', -2.4, 2.25], ['Pubis', .85, 1.75], ['Vejiga', -.1, 1.95], ['Sacro', .1, -1.75], ['Placenta', -1.45, 1.35]];
const ROTULOS = {
    get canal() { return E.nacido < 1 ? ANTES : [['Útero', -1.5, 2.1], ['Pubis', 1.1, 1.75], ['Vejiga', -.15, 1.75], ['Sacro', .1, -1.75]]; },
    placenta: [['Lado que estaba pegado al útero', 0, 1.62], ['Membranas', -.95, -1.62], ['Vena', 2.12, .3], ['Arterias', 2.12, -.95]],
    bolsa: [['500 mL', 1.45, .59], ['300 mL', 1.3, .14]]
};

/* ---------- Bebé: x hacia la coronilla, y hacia la espalda ---------- */

const sdCabeza = (x, y, z) => {
    let d = une(elip(x, y, z, .02, .06, 0, .5, .49, .42), elip(x, y, z, -.16, -.2, 0, .32, .33, .29), .16);
    d = une(d, elip(x, y, z, -.1, -.5, 0, .09, .07, .055), .06);
    d = une(d, elip(x, y, z, -.34, -.36, 0, .1, .12, .13), .08);
    return une(d, elip(x, y, Math.abs(z), -.1, .02, .41, .13, .08, .05), .04);
};
const sdTronco = (x, y, z) => {
    const az = Math.abs(z);
    let d = une(elip(x, y, z, -1.25, .05, 0, .72, .42, .44), elip(x, y, z, -1.95, 0, 0, .42, .42, .42), .25);
    d = une(d, caps(x, y, z, [-.25, .05, 0], [-.7, .06, 0], .19, .22), .15);
    d = une(d, caps(x, y, az, [-.78, .04, .12], [-.8, .02, .44], .2, .18), .15);
    d = une(d, une(caps(x, y, az, [-.8, .0, .5], [-1.28, -.36, .5], .15, .12), caps(x, y, az, [-1.28, -.36, .5], [-.88, -.52, .17], .115, .09), .05), .06);
    return une(d, une(caps(x, y, az, [-2.0, -.15, .22], [-1.42, -.62, .33], .22, .16), caps(x, y, az, [-1.42, -.62, .33], [-2.02, -.72, .14], .14, .1), .06), .1);
};
function bebe() {
    const m = mat(0xffffff, { vertexColors: true, roughness: .55 });
    const tono = (x, y, z) => { const v = 1 + .05 * Math.sin(x * 9) * Math.cos(z * 8); return [.74 * v, .4 * v, .31 * v]; };
    const pelo = (x, y, z) => x + y * .75 > .22 + .03 * Math.sin(z * 14) ? [.09, .055, .045] : tono(x, y, z);
    const cabeza = grupo(pieza(malla(sdCabeza, [-.62, -.68, -.56], [.6, .64, .56], .034, pelo), m));
    const en = (x, z) => { let y = -1; for (let i = 0; i < 50; i++) { const d = sdCabeza(x, y, z); if (d < .002) break; y += d * .8; } return V(x, y, z); };
    const linea = mat(0x4a241c);
    for (const l of [-1, 1]) cabeza.add(tuboPor([.09, .14, .19, .23].map((z, i) => en(.02 - [0, .025, .025, 0][i], l * z)), .011, linea, 12), tuboPor([.08, .14, .21].map((z, i) => en(.12 + [0, .015, 0][i], l * z)), .01, mat(0x6b4030), 10));
    cabeza.add(tuboPor([-.09, 0, .09].map((z) => en(-.245, z)), .018, mat(0xa8433f), 10));
    const tronco = pieza(malla(sdTronco, [-2.5, -1, -.78], [-.05, .6, .78], .045, tono), m);
    return Object.assign(grupo(cabeza, tronco), { cabeza, tronco });
}

/* ---------- Corte lateral de la pelvis: la cabeza de la madre a la izquierda, el abdomen arriba ---------- */

const CUELLO = [.1, 0]; // el útero crece y se encoge desde el cuello uterino
const UTERO = [[.1, .72], [-.8, 1.4], [-2.1, 1.85], [-3.3, 1.5], [-3.75, .4], [-3.3, -.75], [-2.0, -1.12], [-.7, -1.0], [.1, -.72]];
const RUTA = new T.CatmullRomCurve3([[-5.2, .5], [-3.4, .4], [-2.0, .32], [-.6, .05], [.5, -.1], [1.25, .08], [1.95, .5], [2.65, .95], [3.7, 1.3], [5.2, 1.55], [7.2, 1.75], [9, 1.8]].map(([x, y]) => V(x, y, .28)));

/* Mano enguantada con su antebrazo. dedos: hacia dónde apuntan; palma: hacia dónde mira. */
function mano(gMano, guante, tela) {
    const g = grupo(pieza(gMano, guante), brazoDe(V(0, .05, 0), V(0, 1.7, .05), guante, tela));
    g.scale.setScalar(2.3);
    g.pon = (x, y, z, dedos, palma) => {
        const Y = V(...dedos).normalize().negate(), Z = V(...palma), X = V().crossVectors(Y, Z).normalize();
        Z.crossVectors(X, Y);
        g.matrix.makeBasis(X, Y, Z);
        g.quaternion.setFromRotationMatrix(g.matrix);
        g.position.set(x, y, z);
        g.visible = true;
        return g;
    };
    return g;
}

function pelvis() {
    const g = new T.Group(), plano = (c, o = {}) => mat(c, { roughness: .75, ...o });
    const hueso = plano(0xe9dfc8), aire = plano(0x35101a), carne = plano(0xd98f86), piel = plano(0xb9795a);
    /* Contorno de la madre, con barriga y después del parto */
    const resto = [[.35, 1.6], [.95, 1.42], [1.5, 1.05], [1.75, .72], [1.95, .1], [2.0, -.5], [1.85, -1.1], [1.45, -1.75], [.2, -2.1], [-1.6, -1.85], [-3.2, -1.95], [-4.9, -2.1]];
    const silueta = (arriba) => { const p = puntosDe([...arriba, ...resto], true, 200); return grupo(placa(p, piel, 0, .9), placa(encoge(p, .07), plano(0xdcab7c), .004), placa(encoge(p, .2), carne, .008)); };
    const conBarriga = silueta([[-4.9, 1.2], [-4.2, 1.85], [-3.0, 2.35], [-1.7, 2.35], [-.5, 1.95]]), sinBarriga = silueta([[-4.9, 1.2], [-4.0, 1.5], [-2.8, 1.72], [-1.6, 1.78], [-.5, 1.68]]);
    g.add(conBarriga, sinBarriga);
    /* Columna, sacro y pubis */
    [[-4.3, -1.5, 0], [-3.7, -1.46, .03], [-3.1, -1.43, .02], [-2.5, -1.42, 0], [-1.9, -1.43, -.04], [-1.3, -1.48, -.1]].forEach(([x, y, r]) => { const v = pieza(new T.BoxGeometry(.48, .34, .03), hueso, x, y, .02); v.rotation.z = r; v.castShadow = false; g.add(v); });
    g.add(cinta([[-1.0, -1.5, .42], [-.3, -1.62, .36], [.4, -1.6, .27], [.95, -1.4, .16], [1.2, -1.2, .06]], hueso, .03));
    const pubis = ovalo(.95, .95, .17, .34, hueso, .06, -.5);
    /* Recto */
    g.add(pubis, cinta([[-1.0, -1.16, .14], [.2, -1.24, .2], [1.0, -1.08, .22], [1.45, -.82, .14], [1.98, -.62, .06]], plano(0x7d4038), .02));
    /* Vagina: abierta en el parto, casi cerrada después */
    const ancha = grupo(cinta([[-.35, .0, 1.35], [.5, -.12, 1.32], [1.2, .05, 1.2], [1.5, .22, 1.05], [1.74, .38, .96]], plano(0xe08a86), .03), cinta([[-.5, .0, 1.16], [.5, -.12, 1.14], [1.2, .05, 1.04], [1.52, .24, .9], [1.78, .41, .84]], aire, .036));
    const cerrada = grupo(cinta([[.0, .0, .5], [.6, -.14, .44], [1.2, -.02, .4], [1.86, .34, .34]], plano(0xe08a86), .03), cinta([[-.1, .0, .16], [.6, -.14, .12], [1.2, -.02, .1], [1.92, .37, .1]], aire, .036));
    g.add(ancha, cerrada);
    const vejiga = pieza(new T.SphereGeometry(1, 28, 18), mat(0xe9c65a, { roughness: .4, transparent: true, opacity: .92 }), .28, 1.12, .05); vejiga.castShadow = false;
    g.add(vejiga);
    /* Útero: pared y cavidad por separado, para verlo contraerse */
    const musculo = plano(0xa63c46), fuera = puntosDe(UTERO.map(([x, y]) => [x - CUELLO[0], y - CUELLO[1]]), true, 140);
    const pared = new T.Group(), cavidad = new T.Group();
    pared.position.set(...CUELLO, 0); cavidad.position.set(...CUELLO, 0);
    pared.add(placa(fuera, musculo, .022, .014));
    cavidad.add(placa(encoge(fuera, .24), aire, .034));
    g.add(pared, cavidad);
    const placenta = pieza(new T.SphereGeometry(1, 30, 18), plano(0x7a1f2b, { roughness: .5 })); placenta.scale.set(.85, .17, .3); placenta.castShadow = false;
    const mCordon = mat(0xc9b2cf, { roughness: .4 }), cordon = pieza(new T.BufferGeometry(), mCordon);
    const circular = pieza(new T.TorusGeometry(.33, .055, 12, 36).rotateY(Math.PI / 2), mCordon);
    const mPinza = mat(0xfacc15, { roughness: .4 }), pinzas = grupo(...[0, .22].map((x) => grupo(pieza(new T.BoxGeometry(.08, .32, .2), mPinza, x, 0, 0), pieza(new T.BoxGeometry(.07, .5, .07), mPinza, x, -.4, .03))));
    const sonda = tuboPor([V(3.4, -.9, .2), V(2.5, .5, .2), V(1.75, .72, .14), V(1.25, .5, .12), V(.75, .55, .12), V(.35, 1.0, .12)], .045, mat(0xf2d98b, { roughness: .4 }), 60);
    const luz = pieza(new T.SphereGeometry(1, 24, 16), new T.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: .32, depthWrite: false }), 1.0, .05, .12); luz.scale.set(1.25, .42, .05); luz.rotation.z = .25; luz.castShadow = false;
    const gotas = Array.from({ length: 12 }, () => { const o = pieza(new T.SphereGeometry(.07, 10, 8), mat(0xb3121f, { roughness: .25 })); g.add(o); return o; });
    g.add(placenta, cordon, circular, pinzas, sonda, luz);
    return Object.assign(g, { conBarriga, sinBarriga, ancha, cerrada, vejiga, musculo, pared, cavidad, placenta, cordon, circular, pinzas, sonda, luz, gotas });
}

/* Placenta vista por el lado materno, con membranas y el corte del cordón */
function placentaSuelta() {
    const lob = [[0, 0]], sitios = [[6, .52, .3], [11, .96, 0]];
    for (const [n, r, a] of sitios) for (let i = 0; i < n; i++) lob.push([r * Math.cos(a + i / n * 6.283), r * Math.sin(a + i / n * 6.283)]);
    const f = (x, y, z) => { let d = elip(x, y, z, 0, 0, -.06, 1.24, 1.24, .16); for (const [a, b] of lob) d = une(d, elip(x, y, z, a, b, .06, .27, .27, .15), .035); return d; };
    const disco = pieza(malla(f, [-1.4, -1.4, -.3], [1.4, 1.4, .3], .035, (x, y, z) => { const v = .75 + Math.max(0, z) * 2.2; return [.42 * v, .05 * v, .075 * v]; }), mat(0xffffff, { vertexColors: true, roughness: .38 }));
    const borde = puntosDe(Array.from({ length: 22 }, (_, i) => { const a = i / 22 * 6.283, r = 1.52 + .14 * Math.sin(i * 2.4); return [r * Math.cos(a), r * Math.sin(a)]; }), true, 160);
    const membrana = placa(borde, mat(0xe6b3ab, { transparent: true, opacity: .6, roughness: .3 }), -.12, .02);
    const gel = mat(0xd9c6dc, { roughness: .35 }), corte = grupo(barra(.34, .34, 0, .3, gel, 32), ...[[0, .13, .1, 0x5a2a6e], [-.13, -.1, .05, 0xc0182c], [.13, -.1, .05, 0xc0182c]].map(([x, y, r, c]) => barra(r, r, .28, .312, mat(c, { roughness: .4 }), 20)).map((o, i) => { o.position.x = [0, -.13, .13][i]; o.position.y = [.13, -.1, -.1][i]; return o; }));
    corte.position.set(2.1, -.35, 0);
    return grupo(disco, membrana, tuboPor([V(-.2, -.4, -.3), V(.8, -1.4, -.35), V(1.7, -1.15, -.2), V(2.1, -.35, 0)], .15, gel, 60), corte);
}

/* Bolsa con medidas: un cono, así que la altura crece con la raíz cúbica del volumen */
const ALTO = 2.6, R = 1.15, altura = (ml) => ALTO * Math.cbrt(ml / 1000);
function bolsaMedida() {
    const g = new T.Group(), y0 = -1.6;
    const vaso = pieza(new T.CylinderGeometry(R, .02, ALTO, 48, 1, true), mat(0xdff3fa, { transparent: true, opacity: .28, roughness: .1, side: T.DoubleSide, depthWrite: false }), 0, y0 + ALTO / 2, 0);
    const sangre = pieza(new T.CylinderGeometry(R * .97, .015, ALTO, 48).translate(0, ALTO / 2, 0), mat(0x9d0f1c, { roughness: .25, emissive: 0x4a060c }), 0, y0, 0);
    vaso.castShadow = false;
    g.add(vaso, sangre, pieza(new T.TorusGeometry(R, .035, 10, 60).rotateX(Math.PI / 2), mat(0x5fa8c9), 0, y0 + ALTO, 0));
    for (const ml of [100, 200, 300, 400, 500, 700, 1000]) {
        const h = altura(ml), fuerte = ml === 300 || ml === 500, a = pieza(new T.TorusGeometry(R * h / ALTO + .012, fuerte ? .02 : .009, 8, 60, fuerte ? Math.PI * 2 : 1.4).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: ml === 300 ? 0xfacc15 : ml === 500 ? 0xfb7185 : 0xe2f3f5 }), 0, y0 + h, 0);
        a.castShadow = false;
        if (!fuerte) a.rotation.y = -.9;
        g.add(a);
    }
    return Object.assign(g, { sangre });
}

/* ---------- Escena ---------- */

const sdPiernas = (x, y, z) => {
    const ax = Math.abs(x);
    let d = une(elip(x, y, z, 0, -1.75, 0, 1.12, .95, .74), caps(ax, y, z, [.48, -2.0, .1], [.82, -3.0, 1.25], .5, .37), .4);
    d = une(d, caps(ax, y, z, [.82, -3.0, 1.25], [.8, -3.75, -.4], .35, .25), .2);
    return corta(d, y + 1.08 + .05 * Math.sin(x * 5), .05);
};

export function crear() {
    const m = crearMundo(), { esc, pac, cuerpo, cara, enCara, plastico } = m;
    const bata = ponerBata(m);
    m.manta.visible = m.mascara.visible = m.bolsa.visible = false;
    const sabana = pieza(malla(sdPiernas, [-1.5, -4.2, -.85], [1.5, -.9, 1.85], .07), mat(0x2f7f86, { roughness: .9 }));
    sabana.receiveShadow = true;
    pac.add(sabana);
    const pb = enCara(0, 2.075), boca = pieza(new T.SphereGeometry(.085, 20, 12), mat(0x9c4a45, { roughness: .45 })); boca.position.copy(pb); boca.scale.set(1.1, .3, .3);
    cara.add(boca);

    /* La barriga es la misma bata y la misma sábana, empujadas hacia adelante */
    const telas = [bata, sabana].map((o) => { const p = o.geometry.attributes.position, z = Float32Array.from({ length: p.count }, (_, i) => p.getZ(i)); return { o, p, z, w: z.map((q, i) => Math.max(0, Math.min(1, (q + .1) / .4)) * Math.exp(-((p.getX(i) / .72) ** 2) - ((p.getY(i) + .78) / .72) ** 2)) }; });
    const barriga = (u) => { for (const { o, p, z, w } of telas) { for (let i = 0; i < p.count; i++) if (w[i] > .01) p.setZ(i, z[i] + .85 * u * w[i]); p.needsUpdate = true; o.geometry.computeVertexNormals(); } };

    /* Bebé sobre el pecho de la madre, con gorro y debajo de la bata */
    const nene = bebe(), enPecho = new T.Group();
    const copia = grupo(...nene.children.map((h) => h.clone()));
    copia.children[0].rotation.x = -1.25; // mira hacia un lado
    const gorro = pieza(new T.SphereGeometry(.56, 28, 16, 0, Math.PI * 2, 0, 1.25).rotateZ(-1.2), mat(0xfde68a, { roughness: .95 }), .0, .05, 0);
    const cobija = pieza(new T.SphereGeometry(1, 32, 20), mat(0xa9cfe0, { roughness: .92 }), -1.45, -.08, 0); cobija.scale.set(1.12, .66, .98); // la bata lo cubre: va piel a piel
    copia.children[0].add(gorro);
    enPecho.add(copia, cobija);
    enPecho.quaternion.set(.5, .5, .5, .5); // coronilla hacia la cabeza de la madre, boca abajo
    enPecho.scale.setScalar(.5);
    enPecho.position.set(-.1, 1.0, .95);
    pac.add(enPecho);

    const corte = pelvis(), suelta = placentaSuelta(), medida = bolsaMedida();
    corte.position.set(200, 0, 0); suelta.position.set(300, 0, 0); medida.position.set(400, 0, 0); // lejos del piso
    nene.scale.setScalar(1.15);
    corte.add(nene);
    const guante = mat(0x5b8fd6, { roughness: .5 }), tela = mat(0x17726f, { roughness: .9 }), gMano = malla(sdMano, [-.2, -.5, -.12], [.24, .1, .12], .018);
    const m1 = mano(gMano, guante, tela), m2 = mano(gMano, guante, tela);
    corte.add(m1, m2);
    esc.add(corte, suelta, medida);

    const vena = cateter(pac, plastico), pd = V(1.33, .2, .4);
    for (let i = 0; i < 60; i++) { const d = sdCuerpo(pd.x, pd.y, pd.z); if (d < .001) break; pd.z -= d * .8; }
    const oxitocina = jeringa(plastico, 0x7dd3fc), tranexamico = jeringa(plastico, 0xfde68a);
    esc.add(oxitocina, tranexamico);
    /* Suero colgado, con su manguera hasta la vena */
    const suero = grupo(pieza(new T.CylinderGeometry(.03, .03, 3.6, 10).rotateX(Math.PI / 2), METAL, 2.35, .2, 1.1), pieza(new T.CapsuleGeometry(.2, .42, 8, 18).rotateX(Math.PI / 2), mat(0xd8eef7, { transparent: true, opacity: .75, roughness: .15 }), 2.2, .2, 2.5), tuboPor([V(2.2, .2, 2.1), V(2.1, .0, 1.2), V(1.8, -.7, .7), vena.p.clone().addScaledVector(vena.n, .15)], .018, mat(0xd8eef7), 40));
    pac.add(suero);

    E = { ...m, P: {}, VISTAS, ACCIONES, ROTULOS, reponer, cuadro, zonas: { canal: corte, placenta: suelta, bolsa: medida }, inst: { oxitocina, tranexamico }, nene, enPecho, corte, medida, m1, m2, suero, barriga, vena, musculo: { p: pd, n: gradiente(sdCuerpo, pd) }, u: 0, giro: 0, nacido: 0, util: null, cord: '' };
    return E;
}

/* Lugares de la cabeza del bebé sobre la ruta, de 0 a 1 */
const enX = (x) => { let a = 0, b = 1; for (let i = 0; i < 20; i++) { const c = (a + b) / 2; if (RUTA.getPointAt(c).x < x) a = c; else b = c; } return a; };
const ASOMA = enX(1.45), FUERA = enX(2.85), LEJOS = enX(7.5);
const TRAS = 1.8 / RUTA.getLength(); // el tronco sigue a la cabeza
function bebeEn(u, giro) {
    E.u = u; E.giro = giro;
    const p = RUTA.getPointAt(u), q = RUTA.getPointAt(Math.max(0, u - TRAS)), a = Math.atan2(p.y - q.y, p.x - q.x), b = RUTA.getTangentAt(u);
    E.nene.position.copy(p);
    E.nene.rotation.set(0, 0, a);
    const mira = Math.atan2(b.y, b.x) - a; // la cabeza se flexiona al bajar y se extiende al salir
    E.nene.cabeza.rotation.set(giro * Math.PI / 2, 0, mira + mezcla(-.25, .3, Math.max(0, Math.min(1, (u - ASOMA) / (FUERA - ASOMA)))));
    E.nene.tronco.rotation.x = Math.max(0, giro * 1.4 - .4) * Math.PI / 2;
    cordon();
}
/* El cordón va de la placenta al ombligo o, si ya nació, sale de la madre */
function cordon() {
    const c = E.corte, a = c.placenta.position, clave = [a.x, a.y, E.u, E.nacido, E.cortado].map((x) => (+x).toFixed(2)).join();
    if (clave === E.cord) return;
    E.cord = clave;
    let pts;
    if (E.nacido === 1) pts = a.x < 1.7 ? [a.clone(), V(mezcla(a.x, .6, .6), mezcla(a.y, -.1, .7), .16), V(1.1, .0, .18), V(1.9, .36, .2), V(2.6, .3, .3), V(E.cortado ? 3.05 : 5.2, E.cortado ? -.1 : 1.2, .3)] : [a.clone(), V(a.x + .5, a.y - .3, .3), V(a.x + .9, a.y - .1, .3)];
    else {
        const o = E.nene.localToWorld(V(-1.4, -.36, .3)).sub(c.position);
        pts = [a.clone().add(V(0, -.1, .1)), V(a.x + .2, a.y - .55, .35), a.clone().lerp(o, .55).add(V(0, .1, .45)), o.add(V(0, 0, .25)), E.nene.localToWorld(V(-1.5, -.2, .1)).sub(c.position)];
    }
    c.cordon.geometry.dispose();
    c.cordon.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 46, .06, 9);
}

/* Tamaño del útero: pared y cavidad. Con el parto se encoge; si no hay tono, queda grande y flojo. */
const utero = (pared, cav) => { E.util = [pared, cav]; E.corte.pared.scale.set(pared, pared, 1); E.corte.cavidad.scale.set(cav, cav, 1); };
const enFondo = (k) => V(CUELLO[0] - 2.55 * k, CUELLO[1] + 1.5 * k, .1);

function reponer() {
    E.pac.rotation.x = -76 * Math.PI / 180;
    E.brazo(0);
    const c = E.corte;
    E.nacido = E.cortado = E.vacio = E.frota = E.suelta = 0; E.cord = '';
    E.nene.visible = c.conBarriga.visible = c.ancha.visible = c.placenta.visible = c.cordon.visible = c.circular.visible = true;
    for (const o of [c.sinBarriga, c.cerrada, c.pinzas, c.sonda, c.luz, E.enPecho, E.suero, E.m1, E.m2, ...c.gotas]) o.visible = false;
    c.vejiga.scale.set(.3, .2, .05);
    utero(1, 1);
    c.placenta.position.copy(enFondo(.98)); c.placenta.rotation.z = .42;
    E.barriga(1);
    bebeEn(ASOMA, 0);
}
const espera = (seg) => anima(seg, () => {});
/* Manos arriba y abajo de la cabeza */
const sostener = () => {
    const p = E.nene.position;
    E.m1.pon(p.x + .22, p.y + .58, .55, [-1, -.12, -.1], [.1, -1, -.5]);
    E.m2.pon(p.x + .3, p.y - .56, .55, [-1, .12, -.1], [.1, 1, -.5]);
};

const ACCIONES = {
    async pujar() {
        await anima(1.1, (u) => bebeEn(ASOMA + .02 * Math.sin(u * Math.PI), 0));
        await anima(1.2, (u) => bebeEn(mezcla(ASOMA, ASOMA + .02, suave(u)), 0));
    },
    async cabeza() {
        E.m2.pon(2.6, -1.0, .5, [-.6, .8, 0], [-.8, -.6, -.5]);
        await anima(3.2, (u) => {
            bebeEn(mezcla(ASOMA + .02, FUERA, suave(u)), 0);
            const p = E.nene.position;
            E.m1.pon(p.x + .42, p.y + .42, .55, [-.85, .3, -.1], [-.4, -1, -.6]);
        });
        await espera(.4);
        E.m1.visible = E.m2.visible = false;
    },
    async circular() {
        const c = E.corte.circular, p0 = c.position.clone(), d = V(1, .5, 0);
        E.m1.pon(p0.x + .7, p0.y + .8, .6, [-.6, -.7, -.2], [-.7, -.6, 0]);
        E.suelta = 1;
        await anima(1.8, (u) => { const v = suave(u); c.position.copy(p0).addScaledVector(d, 1.5 * v).add(V(0, .1 * v, .1 * v)); c.scale.setScalar(1 + .6 * Math.sin(v * Math.PI)); });
        E.suelta = 0;
        c.visible = E.m1.visible = false;
        await anima(1.4, (u) => bebeEn(FUERA, suave(u)));
    },
    async hombros() {
        E.giro = 1;
        const base = RUTA.getPointAt(FUERA).y;
        await anima(1.3, (u) => { bebeEn(FUERA + .012 * u, 1); E.nene.position.y = base - .2 * suave(u); E.nene.rotation.z -= .1 * suave(u); sostener(); });
        await anima(1.1, (u) => { bebeEn(FUERA + .012 + .05 * suave(u), 1); E.nene.position.y += mezcla(-.2, .15, suave(u)); sostener(); });
        await anima(1.6, (u) => {
            const v = suave(u);
            bebeEn(mezcla(FUERA + .062, LEJOS, v), 1); E.nene.position.y += .15 * (1 - v); sostener();
            utero(mezcla(1, .66, v), mezcla(1, .56, v));
            E.corte.placenta.position.copy(enFondo(mezcla(.98, .56, v)));
        });
        await espera(.7);
        const c = E.corte;
        E.nacido = 1;
        E.nene.visible = c.conBarriga.visible = c.ancha.visible = E.m1.visible = E.m2.visible = false;
        c.sinBarriga.visible = c.cerrada.visible = true;
        E.barriga(.32);
    },
    async piel() {
        E.enPecho.visible = true;
        await anima(1.4, (u) => { E.enPecho.position.set(mezcla(-1.2, -.1, suave(u)), 1.0, .95 + .5 * (1 - suave(u))); });
        await espera(.8);
    },
    prevenir: () => entraSale(E.inst.oxitocina, E.musculo, -.06, 1.2),
    async pinzar() {
        const c = E.corte;
        c.pinzas.visible = true;
        await anima(1, (u) => c.pinzas.position.set(2.72, .27 - 1.2 * (1 - suave(u)), .3));
        await espera(.6);
        E.cortado = 1;
        await espera(.8);
    },
    async placenta() {
        const c = E.corte;
        E.m1.pon(.95, 2.55, .45, [-.6, -.8, 0], [-.8, -.6, -.5]);
        E.m2.pon(3.0, .0, .5, [-1, .15, -.2], [.1, 1, .1]);
        const ini = c.placenta.position.clone();
        c.pinzas.visible = false;
        await anima(1.4, (u) => { E.m1.position.set(.95 - .14 * suave(u), 2.55 - .2 * suave(u), .45); utero(.66 - .04 * suave(u), .56 - .14 * suave(u)); });
        const via = new T.CatmullRomCurve3([ini, V(-.3, .1, .16), V(.8, -.1, .2), V(1.8, .3, .25), V(2.8, .0, .35), V(3.9, -.9, .4)]);
        await anima(3, (u) => {
            const v = suave(u), p = via.getPointAt(v), t = via.getTangentAt(v);
            c.placenta.position.copy(p);
            c.placenta.rotation.z = Math.atan2(t.y, t.x);
            const chica = 1 - .3 * Math.max(0, Math.sin(v * Math.PI)); // se dobla al pasar
            c.placenta.scale.set(.85, .17 * (2 - chica), .3);
            E.m2.position.set(3.0 + 1.6 * v, -1.2 * v, .5);
        });
        c.placenta.visible = c.cordon.visible = E.m1.visible = E.m2.visible = false;
        E.vacio = 1;
    },
    medir: () => espera(1.2),
    async masaje() {
        E.frota = 1;
        await espera(4);
        E.frota = 0; E.m1.visible = false;
    },
    async contraer() { await entraSale(E.inst.oxitocina, E.vena, .16, 1.4); E.suero.visible = true; },
    antifibrinolitico: () => entraSale(E.inst.tranexamico, E.vena, .16, 1.6),
    async reponer() { E.suero.visible = true; await espera(1.6); },
    async vejiga() {
        const c = E.corte;
        c.sonda.visible = true;
        const n = c.sonda.geometry.index.count;
        await anima(1.4, (u) => c.sonda.geometry.setDrawRange(0, Math.floor(suave(u) * n / 60) * 60));
        await anima(2, (u) => { const v = suave(u); c.vejiga.scale.set(mezcla(.5, .2, v), mezcla(.4, .1, v), .05); });
    },
    async desgarros() {
        E.corte.luz.visible = true;
        await anima(2.6, (u) => { E.corte.luz.position.x = mezcla(1.6, .5, .5 - .5 * Math.cos(u * Math.PI * 2)); });
        E.corte.luz.visible = false;
    }
};

const FIRME = new T.Color(0xa63c46), FLOJO = new T.Color(0xc4646c);
const GOTEO = new T.CatmullRomCurve3([V(-1.1, .35, .12), V(.0, .0, .12), V(.7, -.13, .12), V(1.3, .0, .12), V(1.95, .36, .16), V(2.3, -.1, .2), V(2.35, -1.6, .2), V(2.35, -3.4, .2)]);
function cuadro({ st, v, dt, reloj }) {
    const c = E.corte, hecho = (id) => window.simHecho(st, id), pasos = window.SIM_CASOS.parto.pasos, id = (pasos[st.paso] || {}).id;
    if (!E.nacido) {
        const k = 1 + .012 * Math.max(0, Math.sin(reloj * 1.1)); // contracción
        c.pared.scale.set(E.util[0], E.util[0] * k, 1);
        if (!E.suelta) { c.circular.position.copy(E.nene.localToWorld(V(-.5, .04, 0)).sub(c.position)); c.circular.rotation.z = E.nene.rotation.z; }
    } else cordon();
    /* Después de la placenta, el útero sigue al tono */
    if (E.vacio) {
        const k = 1 - Math.exp(-dt * 2), t = st.tono, floja = t < .9 ? .02 * Math.sin(reloj * 1.6) : 0;
        utero(mezcla(E.util[0], mezcla(.76, .5, t) + floja, k), mezcla(E.util[1], mezcla(.68, .16, t) + floja, k));
        c.musculo.color.copy(FLOJO).lerp(FIRME, t);
        if (!hecho('vejiga')) c.vejiga.scale.set(mezcla(c.vejiga.scale.x, .5, k), mezcla(c.vejiga.scale.y, .4, k), .05); // se fue llenando
    } else c.musculo.color.copy(FIRME);
    if (E.frota) {
        const y = CUELLO[1] + 1.72 * E.util[0];
        E.m1.pon(CUELLO[0] - 1.95 * E.util[0] + .5 + .22 * Math.cos(reloj * 6), y + .42 + .08 * Math.sin(reloj * 6), .5, [-1, -.25, 0], [.2, -1, 0]);
    }
    const rate = E.vacio && st.fin !== 'bien' ? 1 - st.tono : 0;
    c.gotas.forEach((g, i) => {
        const f = (reloj * .32 + i / 12) % 1;
        g.visible = i < Math.ceil(rate * 12 - .15);
        if (g.visible) { g.position.copy(GOTEO.getPointAt(f)); g.scale.setScalar(.7 + .5 * Math.sin(i * 7) ** 2); }
    });
    /* Nivel de la bolsa */
    const meta = Math.cbrt(Math.max(4, st.sangre) / 1000);
    E.nivel = mezcla(E.nivel || .1, Math.min(1, meta), 1 - Math.exp(-dt * 3));
    E.medida.sangre.scale.setScalar(E.nivel);
}
