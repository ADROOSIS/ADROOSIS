/*
 * Escena 3D del simulador de quemadura grave: el paciente con el frente del tronco y el brazo derecho quemados, el tubo, la bomba, la orina y la escarotomía.
 * Los pasos y el paciente simulado están en js/simulador-datos.js; la ventana, en js/simulador-3d.js.
 */
import { T, V, mezcla, suave, sdCuerpo, gradiente, enPiel, mat, METAL, pieza, grupo, barra, tuboPor, crearMundo, cateter, jeringa, ponerBata, crearBomba, crearOrina } from './simulador-cuerpo.js';
import { anima, apuntar, entraSale, irA } from './simulador-3d.js';

let E = null;

const VISTAS = {
    general: { t: [-.1, .1, .2], d: [-.25, -.6, 1], r: 10.2, eje: .8 },
    pecho: { t: [0, 1.4, .4], d: [-.25, -.5, 1], r: 5.6, eje: .8 },
    cara: { t: [0, 1.95, .5], d: [-.55, -.25, 1], r: 4.4, eje: .75 },
    cuerpo: { t: [-.4, .5, .3], d: [-.35, -.4, 1], r: 7.6, eje: .85 },
    vena: { t: [1.3, -.35, .2], d: [.55, -.35, 1], r: 3.8, eje: .8 },
    brazo: { t: [-1.55, .1, .4], d: [-.75, -.3, 1], r: 5.6, eje: .85 },
    codo: { t: [-1.42, -.02, .6], d: [-.3, -.3, 1], r: 3.9, eje: .85 },
    corte: { t: [-1.6, -.15, .55], d: [-1, -.2, .75], r: 3.4, eje: .85 },
    bomba: { t: [.1, .85, 0], d: [.12, .1, 1], r: 10.2, eje: 0, zona: 'bomba' },
    orina: { t: [0, -.12, 0], d: [.1, .1, 1], r: 8.4, eje: 0, zona: 'orina' }
};
const ROTULOS = {
    bomba: [['Lactato de Ringer', 0, 3.05], ['mL por hora', -.35, -.78]],
    orina: [['Orina de la última hora, en mL', 0, 1.9]]
};
const espera = (s) => anima(s, () => {});
const lim = (u) => Math.max(0, Math.min(1, u));

/* ---------- La piel quemada ---------- */

const ruido = (x, y, z) => .5 + .25 * Math.sin(x * 7.3 + 1.7 * Math.sin(y * 5.1)) + .25 * Math.sin(y * 8.7 + 1.9 * Math.sin(z * 6.3 + x * 4.1));
/* 1 en el frente del tronco, hasta el cuello, y en el hombro derecho */
const quemado = (x, y, z) => {
    const b = .13 * (ruido(x * 1.7, y * 1.7, z) - .5), frente = lim((z + .02 + b) / .1), hombro = x < -.72 ? 1 : 0;
    return Math.max(frente, hombro) * lim((1.13 + b - y) / .08) * lim((.88 + b - x) / .08);
};
const ROSA = [.62, .135, .1], VIVO = [.72, .3, .22], CUERO = [.62, .47, .33], CARBON = [.07, .045, .035];
const entre = (a, b, u) => a.map((v, i) => mezcla(v, b[i], u));
/* Piel dura: parches blancos, cafés y negros */
const dura = (x, y, z) => { const n = ruido(x * 2.2, y * 1.5, z * 2.2), m = ruido(z * 3.1 + 2, x * 2.7, y * 1.9); return entre(entre(CUERO, [.36, .19, .1], lim((n - .35) * 2.2)), CARBON, lim((m - .66) * 5)); };
const pintar = (geo, f) => {
    const p = geo.attributes.position, c = geo.attributes.color, q = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) q.set(f(p.getX(i), p.getY(i), p.getZ(i), c && [c.getX(i), c.getY(i), c.getZ(i)]), i * 3);
    geo.setAttribute('color', new T.BufferAttribute(q, 3));
};
/* Capa pegada al cuerpo, solo sobre lo quemado */
function capa(cuerpo, sep, m) {
    const g = cuerpo.geometry.clone(), p = g.attributes.position, n = g.attributes.normal, ind = g.index.array, usa = [], si = (i) => quemado(p.getX(i), p.getY(i), p.getZ(i)) > .5;
    for (let i = 0; i < ind.length; i += 3) if (si(ind[i]) && si(ind[i + 1]) && si(ind[i + 2])) usa.push(ind[i], ind[i + 1], ind[i + 2]);
    g.deleteAttribute('color'); g.setIndex(usa);
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * sep, p.getY(i) + n.getY(i) * sep, p.getZ(i) + n.getZ(i) * sep);
    const o = new T.Mesh(g, m); o.visible = false; cuerpo.add(o);
    return o;
}

/* ---------- El brazo derecho: radio a cada altura, igual al de la base común ---------- */

const ALTO = [[.25, .1], [.265, -.1], [.23, -.4], [.22, -.6], [.17, -.95], [.165, -1.05]], BAJO = [[.155, .05], [.168, -.06], [.18, -.25], [.14, -.6], [.1, -.92], [.09, -1]];
const radio = (perfil, y) => { let i = 0; while (i < perfil.length - 2 && y < perfil[i + 1][1]) i++; const [a, b] = [perfil[i], perfil[i + 1]]; return mezcla(a[0], b[0], lim((a[1] - y) / (a[1] - b[1]))); };
/* Tira a lo largo del borde del pulgar. pon(largo, ancho) la abre. */
function tira(perfil, y0, y1, sep, ancho, m) {
    const n = 40, g = new T.BufferGeometry(), pos = new Float32Array((n + 1) * 9), nor = new Float32Array((n + 1) * 9), ind = [];
    for (let i = 0; i < n; i++) for (const k of [0, 1]) { const a = i * 3 + k; ind.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setIndex(ind);
    const o = new T.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true;
    o.pon = (largo, abre) => {
        for (let i = 0; i <= n; i++) {
            const u = i / n * largo, y = mezcla(y0, y1, u), r = radio(perfil, y) + sep, w = ancho * mezcla(.22, 1, abre) * (.85 + .15 * Math.sin(y * 31));
            for (const k of [-1, 0, 1]) { const a = Math.PI + k * w / r, j = (i * 3 + k + 1) * 3; pos.set([Math.cos(a) * r, y, Math.sin(a) * r], j); nor.set([Math.cos(a), 0, Math.sin(a)], j); }
        }
        g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
        o.visible = largo > .01;
    };
    return o;
}
/* Media caña de película plástica sobre el brazo: deja libre la parte de atrás */
const media = (perfil, m) => { const g = new T.LatheGeometry(perfil.slice().reverse().map(([r, y]) => new T.Vector2(r + .025, y)), 24, -Math.PI * .62, Math.PI * 1.24); g.computeVertexNormals(); const o = new T.Mesh(g, m); o.visible = false; return o; };

/* ---------- Escena ---------- */

export function crear() {
    const m = crearMundo(), { esc, pac, cara, cuerpo, codo, manta, enCara, mascara, plastico } = m, hombro = codo.parent;
    m.discos.visible = false;

    /* Tronco de espesor parcial, cara roja y con hollín */
    pintar(cuerpo.geometry, (x, y, z, c) => {
        if (y > 1.75) {
            if (c[0] < .1) return c; // pelo
            const hollin = z > .2 ? Math.max(0, 1 - Math.hypot(x * 1.1, (y - 2.13) * .95) / .27) * (.9 + .7 * ruido(x * 9, y * 9, z)) : 0;
            return entre(entre(c, [.66, .2, .14], z > .12 ? .5 : .15), [.05, .04, .035], .9 * lim(hollin));
        }
        const q = quemado(x, y, z), n = ruido(x, y, z);
        return entre(c, x < -.86 ? dura(x, y, z) : entre(ROSA, VIVO, lim((n - .3) * 1.8)), q);
    });
    m.piel.roughness = .46;
    const agua = mat(0xffd9b0, { transparent: true, opacity: .55, roughness: .08, depthWrite: false }), ampollas = grupo(...[[.72, 158, -1, .1], [.5, 172, 1, .075], [.25, 150, 1, .12], [.05, 166, -1, .09], [-.18, 140, -1, .11], [-.3, 172, 1, .13], [-.55, 152, 1, .09], [-.62, 165, -1, .12], [.86, 176, 1, .06], [.38, 138, -1, .08], [-.85, 176, 1, .08], [.1, 134, 1, .07], [-.02, 178, -1, .05], [.62, 140, 1, .09]].map(([y, a, l, r]) => {
        const p = enPiel(y, a, l), o = pieza(new T.SphereGeometry(r, 20, 14), agua, p.x, p.y, p.z); o.scale.set(1, .8 + r, .34); o.quaternion.setFromUnitVectors(V(0, 0, 1), gradiente(sdCuerpo, p)); return o;
    }));
    cuerpo.add(ampollas);

    /* Brazo derecho: piel dura en toda la vuelta; la mano cambia de color con la circulación */
    const duro = mat(0xffffff, { vertexColors: true, roughness: .72 }), mano = codo.children[codo.children.length - 1], pielMano = mat(0xb06a4c, { roughness: .5 });
    for (const o of [hombro.children[0], codo.children[0]]) { pintar(o.geometry, (x, y, z) => dura(x, y + (o.parent === codo ? 2.3 : 0), z)); o.material = duro; o.receiveShadow = true; }
    mano.material = pielMano; mano.scale.x = -1; // la base trae la forma de una mano izquierda
    const reloj = grupo(pieza(new T.TorusGeometry(.115, .024, 10, 30).rotateX(Math.PI / 2), mat(0x1f2937), 0, -.9, 0), pieza(new T.CylinderGeometry(.075, .075, .035, 24).rotateX(Math.PI / 2), METAL, 0, -.9, .125)), anillo = pieza(new T.TorusGeometry(.03, .008, 8, 20).rotateX(Math.PI / 2), mat(0xf5c542, { metalness: .8, roughness: .3 }), .024, -.27, .012);
    codo.add(reloj); mano.add(anillo);

    /* Camisa quemada, película plástica y resalte de las zonas */
    const camisa = ponerBata(m), tela = mat(0x3b3f45, { vertexColors: true, roughness: 1, transparent: true });
    pintar(camisa.geometry, (x, y, z) => entre([.13, .17, .22], [.018, .015, .013], lim((ruido(x * 1.8, y * 1.8, z) - .3) * 2.2) * (z > 0 ? 1 : .3)));
    tela.color.set(0xffffff); camisa.material = tela;
    const manga = pieza(new T.CapsuleGeometry(.29, .34, 8, 24), tela, 0, -.12, 0); pintar(manga.geometry, (x, y, z) => entre([.13, .17, .22], [.018, .015, .013], lim((ruido(x * 3, y * 3, z * 3) - .3) * 2)));
    hombro.add(manga);
    const film = mat(0xe8f8ff, { transparent: true, opacity: .3, roughness: .06, metalness: .15, side: T.DoubleSide, depthWrite: false }), brillo = new T.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0, depthWrite: false });
    const peliculas = [capa(cuerpo, .05, film), media(ALTO, film), media(BAJO, film)], resalte = [capa(cuerpo, .03, brillo), media(ALTO, brillo.clone()), media(BAJO, brillo)];
    resalte[2].material = resalte[1].material;
    hombro.add(peliculas[1], resalte[1]); codo.add(peliculas[2], resalte[2]);

    /* Escarotomía: borde rojo y grasa amarilla en el fondo */
    const sangre = mat(0x8f1d1a, { roughness: .35 }), grasa = mat(0xe9bb55, { roughness: .4, emissive: 0x4a3000, emissiveIntensity: .4 });
    const cortes = [[ALTO, -.12, -1.04, hombro], [BAJO, .03, -.97, codo]].map(([p, a, b, g]) => { const r = tira(p, a, b, .006, .075, sangre), f = tira(p, a - .02, b + .03, .012, .05, grasa); g.add(r, f); return { r, f }; });
    /* Cojines para elevar el brazo */
    const cojines = grupo(...[0, 1, 2].map((i) => { const o = pieza(new T.CapsuleGeometry(.3, .35, 8, 20).rotateZ(Math.PI / 2), mat(i % 2 ? 0xbfe3e6 : 0xf5f9fa, { roughness: .95 }), -1.5, -.5, -.55 + i * .56); o.scale.y = 1.4; o.receiveShadow = true; return o; }));
    pac.add(cojines);

    /* Boca, tubo con su bolsa y capnógrafo */
    const pb = enCara(0, 2.075), claro = mat(0xf4f8f6, { roughness: .3 });
    cara.add(tuboPor([-.12, -.06, 0, .06, .12].map((x) => enCara(x, 2.075)), .022, mat(0x7c3a34, { roughness: .45 }), 14));
    const via = new T.Group(); via.position.copy(pb);
    via.add(barra(.042, .042, -.08, .52, mat(0xeaf3f0, { transparent: true, opacity: .85, roughness: .25 })), barra(.055, .055, .5, .62, claro), pieza(new T.SphereGeometry(.075, 16, 12), claro, 0, 0, .68), pieza(new T.CylinderGeometry(.05, .06, .26, 16).rotateZ(Math.PI / 2), claro, -.17, 0, .7),
        pieza(new T.BoxGeometry(.15, .15, .13), mat(0xfacc15, { roughness: .4 }), 0, 0, .56), tuboPor([V(0, .07, .56), V(.12, .4, .62), V(.5, .75, .3), V(1.1, 1.0, -.3)], .012, mat(0xfacc15), 40));
    const bvm = pieza(new T.CapsuleGeometry(.2, .32, 10, 24).rotateZ(Math.PI / 2), mat(0x3b82c4, { transparent: true, opacity: .85, roughness: .35 }), -.62, 0, .74), sujeta = tuboPor([-.24, -.12, 0, .12, .24].map((x) => enCara(x, 2.12).add(V(0, 0, .012))), .018, mat(0xdbe7ea, { roughness: .95 }), 40);
    bvm.castShadow = false; via.add(bvm); cara.add(via, sujeta); // su sombra tapaba la cara

    const n0 = pac.children.length, vena = cateter(pac, plastico), cat = pac.children.slice(n0);
    const inst = { morfina: jeringa(plastico, 0xf9a8d4), dedo: pieza(new T.CapsuleGeometry(.075, .7, 8, 18).translate(0, .42, 0).rotateX(Math.PI / 2), mat(0x3b82c4, { roughness: .5 })), bisturi: grupo(pieza(new T.CylinderGeometry(.006, .034, .2, 4).rotateX(-Math.PI / 2), METAL, 0, 0, .1), barra(.03, .038, .2, 1.1, mat(0x94a3b8, { metalness: .6, roughness: .35 }))) };
    inst.bisturi.children[0].scale.x = .3;
    esc.add(...Object.values(inst));

    /* Sitios. Los del brazo se mueven con él */
    const enBrazo = (g, x, y, z, n) => ({ get p() { return pac.worldToLocal(g.localToWorld(V(x, y, z))); }, get n() { return V(...n).normalize().applyQuaternion(g === codo ? hombro.quaternion.clone().multiply(codo.quaternion) : g.quaternion); } });
    const piel = (y, a, l) => { const p = enPiel(y, a, l); return { p, n: gradiente(sdCuerpo, p) }; }, mejilla = enCara(-.24, 2.12);
    const P = { pecho: piel(.35, 160, -1), brazo: enBrazo(hombro, -.1, -.6, .2, [-.4, 0, 1]), cara: { p: mejilla, n: gradiente(sdCuerpo, mejilla) }, borde: enBrazo(codo, -.15, -.6, .04, [-1, 0, .4]), pliegue: enBrazo(codo, 0, .02, .17, [0, 0, 1]), cubital: enBrazo(codo, .27, .14, -.06, [1, 0, .2]) };
    const blanco = pieza(new T.SphereGeometry(.13, 20, 12), mat(0xffe9dc, { transparent: true, opacity: 0, depthWrite: false })); blanco.castShadow = false; blanco.scale.z = .16; blanco.position.copy(P.pecho.p); blanco.quaternion.setFromUnitVectors(V(0, 0, 1), P.pecho.n); cuerpo.add(blanco);

    const { zona, ...bomba } = crearBomba(), orina = crearOrina();
    zona.position.set(130, 0, 0);
    esc.add(zona, orina.orina);
    E = { ...m, ...bomba, ...orina, P, hombro, mano, pielMano, reloj, anillo, camisa, manga, tela, peliculas, film, resalte, cortes, cojines, via, sujeta, bvm, vena, cat, blanco, inst, ampollas, telaManta: manta.material, dorada: mat(0xd8b45a, { metalness: .45, roughness: .55 }), zonas: { bomba: zona, orina: orina.orina }, VISTAS, ACCIONES, ROTULOS, reponer, cuadro, alVerDentro: () => {}, alza: 0, ritmo: 0 };
    return E;
}

/* 0: al lado del cuerpo. 1: sobre los cojines, a unos 30 grados. */
function subirBrazo(u) {
    E.hombro.rotation.set(mezcla(0, -.6, u), 0, mezcla(-.26, -.3, u));
    E.codo.rotation.set(-.12, 0, 0);
    E.mano.rotation.set(0, 0, 0);
    E.cojines.visible = u > .5;
}
const abrir = (largo, abre, grasa) => E.cortes.forEach(({ r, f }, i) => { const u = lim(largo * 2 - i); r.pon(u, abre); f.pon(grasa ? u : 0, abre); });

function reponer() {
    E.pac.rotation.x = -68 * Math.PI / 180;
    E.alza = E.ritmo = 0; E.ampollas.visible = false;
    subirBrazo(0); abrir(0, 0, 0);
    E.camisa.visible = E.manga.visible = E.reloj.visible = E.anillo.visible = true; E.tela.opacity = 1;
    E.mascara.visible = E.bolsa.visible = E.via.visible = E.sujeta.visible = false;
    [...E.cat, ...E.peliculas, ...E.resalte].forEach((o) => { o.visible = false; });
    E.manta.material = E.telaManta; E.blanco.material.opacity = 0;
}

/* El bisturí recorre el borde del brazo, del hombro a la muñeca */
const enCorte = (u) => { const i = u < .5 ? 0 : 1, k = lim(u * 2 - i), y = i ? mezcla(.03, -.97, k) : mezcla(-.12, -1.04, k), g = i ? E.codo : E.hombro; return g.localToWorld(V(-radio(i ? BAJO : ALTO, y), y, 0)); };
const cortar = (seg, fn) => anima(seg, (u) => {
    fn(u);
    E.pac.updateMatrixWorld();
    const b = E.inst.bisturi; b.visible = u < 1; b.scale.setScalar(.8); b.position.copy(enCorte(u)); b.quaternion.setFromUnitVectors(V(0, 0, 1), V(-.75, .5, .55).normalize().applyQuaternion(E.pac.quaternion));
});
const ACCIONES = {
    async ropa() {
        E.ampollas.visible = true;
        await anima(1.4, (u) => { E.tela.opacity = 1 - u; });
        E.camisa.visible = E.manga.visible = E.reloj.visible = E.anillo.visible = false;
        await espera(.8);
    },
    async aire() { E.mascara.visible = E.bolsa.visible = true; await anima(1, (u) => { E.mascara.position.z = mezcla(1.4, .4, suave(u)); E.bolsa.position.set(0, 1.74, mezcla(1.6, .55, suave(u))); }); await espera(1.5); },
    async tubo() {
        E.mascara.visible = E.bolsa.visible = false; E.via.visible = true;
        await anima(1.6, (u) => { E.via.position.z = E.zBoca + mezcla(1.1, 0, suave(u)); });
        E.sujeta.visible = true;
        await espera(3);
    },
    async via() { E.cat.forEach((o) => { o.visible = true; }); await espera(1.3); },
    async profunda() {
        /* El pecho palidece al presionar; el brazo no cambia */
        const toca = async (s, f) => { await anima(.7, (u) => apuntar(E.inst.dedo, s, mezcla(1, .02, suave(u)))); await espera(.5); f && f(); await anima(.5, (u) => apuntar(E.inst.dedo, s, mezcla(.02, 1, suave(u)))); E.inst.dedo.visible = false; };
        await toca(E.P.pecho, () => { anima(1.8, (u) => { E.blanco.material.opacity = .85 * (1 - u); }); });
        await espera(.9);
        await toca(E.P.brazo);
        await espera(.5);
    },
    async cuanto() {
        const [t, a, b] = E.resalte;
        for (const g of [[t], [a, b]]) { g.forEach((o) => { o.visible = true; }); await anima(1.7, (u) => { g[0].material.opacity = .62 * Math.sin(Math.PI * u); }); g.forEach((o) => { o.visible = false; }); }
    },
    liquidos: () => espera(2.2),
    dolor: () => entraSale(E.inst.morfina, E.vena, .16, 1.4),
    async frio() { E.manta.material = E.dorada; await espera(2.4); },
    async orina() { irA('bomba'); await espera(.7); await anima(1.8, (u) => { E.ritmo = Math.round(mezcla(270, 360, u)); }); await espera(1); },
    async mano() { await anima(1.6, (u) => { E.alza = suave(u); }); await espera(1.2); },
    async corte() { await cortar(4, (u) => abrir(u, 0, 0)); await espera(.5); },
    async fondo() { await cortar(3, (u) => abrir(1, .35 * u, 0)); await anima(1.4, (u) => abrir(1, mezcla(.35, 1, suave(u)), 1)); await espera(2.4); },
    async cubrir() { E.peliculas.forEach((o) => { o.visible = true; }); await anima(1.6, (u) => { E.film.opacity = .3 * u; }); await espera(1); }
};

const PALIDA = new T.Color(0x9c93a3), VIVA = new T.Color(0xb06a4c);
function cuadro({ st, s }) {
    const hecho = (k) => window.simHecho(st, k);
    E.zBoca = E.zBoca || E.via.position.z;
    subirBrazo(E.alza);
    E.pielMano.color.copy(PALIDA).lerp(VIVA, st.mano);
    E.bvm.scale.set(1, 1 - .13 * (1 + s), 1 - .13 * (1 + s));

    /* Bomba y orina */
    const pasa = E.ritmo || (hecho('liquidos') ? 270 : 0);
    E.luz.material.color.set(pasa ? 0x22c55e : 0xef4444);
    E.luz.material.emissive.copy(E.luz.material.color);
    E.letras.pon(pasa, pasa ? 0x4ade80 : 0xf87171);
    const f = performance.now() / 420 % 1;
    E.gota.visible = !!pasa; E.gota.position.set(0, 1.76 - .26 * f * f, .1);
    const ml = hecho('orina') ? 40 : st.tool === 'sonda' ? 20 : 0;
    E.chorro.visible = ml > 0; E.chorro.scale.y = Math.max(.01, ml * .05); E.chorro.position.y = -1.33 + ml * .025;
    E.cuenta.pon(ml, ml < 30 ? 0xf87171 : 0xfacc15);
}
