/*
 * Escena 3D del simulador de tubo de tórax. Todo ocurre en el lado derecho del paciente (-x).
 * Los pasos y el paciente simulado están en js/simulador-datos.js; la ventana, en js/simulador-3d.js.
 */
import { T, V, GR, mezcla, suave, sdTorax, sdCuerpo, sdPulmon, gradiente, malla, enPiel, yCostilla, yEspacio, sitio, mat, METAL, pieza, grupo, barra, tuboPor, parche, crearMundo } from './simulador-cuerpo.js';
import { anima, apuntar, entraSale, soplo, soltar } from './simulador-3d.js';

let E = null;

const VISTAS = {
    general: { t: [0, .55, .1], d: [-.85, -.35, 1], r: 8.2, eje: .45 },
    pecho: { t: [-.4, .45, .2], d: [-.75, -.12, 1], r: 5, eje: .9 },
    costado: { t: [-.62, .3, .05], d: [-1, -.05, .34], r: 4.7, eje: .9 },
    cerca: { t: [-.85, .22, .05], d: [-1, .05, .28], r: 2.5, eje: .9 },
    corte: { t: [-.3, .1, 0], d: [-.22, .16, 1], r: 6, eje: 0, zona: 'corte' },
    dentro: { t: [-.25, .42, 0], d: [-.8, -.02, 1], r: 5, eje: .9 },
    sello: { t: [-1.1, -1.15, .1], d: [-1, .22, .75], r: 10, eje: 0, mundo: 1 }
};
const ROTULOS = { corte: [['Piel', -1.56, 1.45], ['Grasa', -1.27, -1.45], ['Músculo', -.62, 1.55], ['5.ª costilla', -.58, .95], ['Vena, arteria y nervio', .1, .32], ['6.ª costilla', -.58, -.9], ['Pleura', -.1, -1.45], ['Pulmón', 1.2, 0]] };

/* Instrumentos: la punta está en el origen y el mango va hacia +z. */
function instrumentos() {
    const plast = mat(0xf59e0b, { roughness: .4 }), claro = mat(0xe2f3fb, { transparent: true, opacity: .55, roughness: .15 }), azul = mat(0x3b82c4, { roughness: .55 });
    const kelly = () => {
        const g = new T.Group();
        for (const s of [-1, 1]) {
            const m = new T.Group();
            m.add(tuboPor([V(0, .012 * s, 0), V(0, .03 * s, .16), V(0, .02 * s, .42), V(0, -.09 * s, .85)], .02, METAL, 24));
            const aro = pieza(new T.TorusGeometry(.075, .018, 8, 24), METAL, 0, -.15 * s, .9);
            aro.rotation.y = Math.PI / 2;
            m.add(aro);
            m.userData.s = s;
            g.add(m);
        }
        return g;
    };
    const hoja = pieza(new T.CylinderGeometry(.001, .045, .2, 3), METAL, 0, 0, .1);
    hoja.rotation.x = -Math.PI / 2; hoja.scale.x = .12;
    const mango = pieza(new T.BoxGeometry(.028, .07, .62), METAL, 0, 0, .5);
    const dedo = (y, l, r) => { const c = pieza(new T.CapsuleGeometry(r, l, 6, 16), azul, 0, y, l / 2 + r); c.rotation.x = Math.PI / 2; return c; };
    const palma = pieza(new T.SphereGeometry(.2, 20, 16), azul, 0, -.12, .72); palma.scale.set(.5, 1, .9);
    const arco = pieza(new T.TorusGeometry(.09, .01, 8, 20, Math.PI), METAL); arco.rotation.y = Math.PI / 2;
    return {
        aguja: grupo(barra(.006, .014, 0, .5, METAL), barra(.035, .045, .5, .62, plast), barra(.04, .04, .62, .86, claro)),
        lidocaina: grupo(barra(.004, .01, 0, .34, METAL), barra(.03, .065, .34, .4, claro), barra(.065, .065, .4, .82, claro), barra(.055, .055, .42, .62, mat(0xbfe6f5, { transparent: true, opacity: .7 })), barra(.018, .018, .62, 1.02, mat(0xffffff)), barra(.07, .07, 1.0, 1.03, mat(0xffffff))),
        antiseptico: grupo(pieza(new T.SphereGeometry(.11, 20, 14), mat(0xb45309, { roughness: .9 }), 0, 0, .08), barra(.022, .022, .16, .9, METAL)),
        bisturi: grupo(hoja, mango),
        pinza: kelly(),
        dedo: grupo(dedo(0, .5, .06), dedo(-.13, .12, .055).translateY(.0), palma, barra(.13, .16, .8, 1.3, azul)),
        sutura: grupo(arco, kelly())
    };
}

export function crear() {
    const m = crearMundo({ raspones: true }), { esc, pac } = m;

    /* Tórax por dentro */
    const dentro = new T.Group();
    const hueso = mat(0xe9dfc8, { roughness: .7 });
    for (const lado of [-1, 1]) {
        for (let i = 1; i <= 10; i++) {
            const pts = [], fin = i <= 7 ? 172 - (i > 5 ? (i - 5) * 6 : 0) : 150 - (i - 8) * 14;
            for (let a = 8; a <= fin; a += 9) { const p = enPiel(yCostilla(i, a), a, lado, sdTorax); p.multiply(V(.87, 1, .84)); pts.push(p); }
            const c = tuboPor(pts, .042, hueso, 36);
            dentro.add(c);
        }
        dentro.add(tuboPor([V(lado * .1, 1.17, .36), V(lado * .45, 1.27, .28), V(lado * .95, 1.18, -.02)], .045, hueso, 20));
    }
    const esternon = pieza(new T.CapsuleGeometry(.08, .75, 6, 12), hueso, 0, .72, .5); esternon.scale.z = .45; esternon.rotation.x = -.12;
    dentro.add(esternon);
    for (let i = 0; i < 13; i++) dentro.add(pieza(new T.CylinderGeometry(.1, .1, .13, 14), hueso, 0, 1.35 - i * .19, -.4));
    const rosa = (c) => mat(c, { roughness: .55 });
    const pulmon = (lado, eje) => {
        const g = malla(sdPulmon(lado), lado < 0 ? [-1.05, -.65, -.7] : [-.05, -.65, -.7], lado < 0 ? [.05, 1.6, .7] : [1.05, 1.6, .7], .05);
        g.translate(-eje.x, -eje.y, -eje.z);
        const m = pieza(g, rosa(0xe58f93));
        m.position.copy(eje);
        dentro.add(m);
        return m;
    };
    const pulD = pulmon(-1, V(-.2, .42, -.06)), pulI = pulmon(1, V(.2, .42, -.06));
    const corazon = pieza(new T.SphereGeometry(.34, 28, 22), rosa(0xb3343c), .12, .14, .2); corazon.scale.set(.95, 1.1, .85); corazon.rotation.z = .5;
    const traquea = tuboPor([V(0, 1.75, .12), V(0, 1.3, .05), V(0, .72, -.02)], .065, mat(0xd6e4ea), 30);
    const higado = pieza(new T.SphereGeometry(.5, 28, 20), rosa(0x7c2d20), -.26, -.55, .04); higado.scale.set(1.1, .66, .84);
    dentro.add(corazon, traquea, higado);
    dentro.visible = false;
    pac.add(dentro);

    /* Venas del cuello */
    const venas = mat(0x4b6fa8, { transparent: true, opacity: 0, roughness: .5 });
    for (const lado of [-1, 1]) pac.add(tuboPor([1.32, 1.5, 1.7, 1.88].map((y) => enPiel(y, 128, lado).multiplyScalar(1)), .028, venas, 20));

    /* Sitios sobre la piel */
    const P = { aal5: sitio(5, 116), mcl2: sitio(2, 140), ics8: sitio(8, 104), para2: sitio(2, 172), post: sitio(5, 52), tubo5: sitio(5, 97), zona: sitio(5, 97), nudo: sitio(5, 97) };
    const eje = P.tubo5, largo = enPiel(yEspacio(5, 107), 107).sub(enPiel(yEspacio(5, 87), 87)).normalize(); // dirección de la costilla
    const alto = V().crossVectors(eje.n, largo).normalize();
    P.paralela = { p: eje.p.clone().addScaledVector(largo, .2), n: eje.n };
    P.cruzada = { p: eje.p.clone().addScaledVector(alto, .24), n: eje.n };

    const y5 = eje.p.y, transp = (c, o) => mat(c, { transparent: true, opacity: o, side: T.DoubleSide, depthWrite: false, roughness: .7 });
    const yodo = parche((u, v) => [y5 - .36 + v * .78, 62 + u * 74], .008, transp(0x7a3b0c, 0));
    const triangulo = parche((u, v) => { const m = 97, a = mezcla(28, 9, v); return [mezcla(yCostilla(6, m) + .03, .72, v), m - a + u * 2 * a]; }, .016, transp(0x34d399, .5));
    const tela = mat(0x2c8c94, { roughness: .95, side: T.DoubleSide });
    const [a0, a1, b0, b1] = [y5 - .24, y5 + .24, 76, 119];
    const campos = grupo(...[[-.85, a0, 40, 158], [a1, .74, 58, 150], [a0, a1, 40, b0], [a0, a1, b1, 158]].map(([ya, yb, fa, fb]) => parche((u, v) => [mezcla(ya, yb, v), mezcla(fa, fb, u)], .045, tela)));
    const aposito = parche((u, v) => [y5 - .17 + v * .34, 82 + u * 30], .02, mat(0xf4f8f8, { transparent: true, opacity: .92, roughness: .9, side: T.DoubleSide }));
    const herida = pieza(new T.SphereGeometry(.13, 24, 14), mat(0x5e0d10, { roughness: .35 }));
    herida.position.copy(eje.p);
    pac.add(yodo, triangulo, campos, aposito, herida);

    /* Tubo: por dentro sube pegado a la pared; por fuera baja al sello */
    const silicona = mat(0xf1f7f4, { transparent: true, opacity: .85, roughness: .25 });
    const alPared = (y, a) => enPiel(y, a, -1, sdTorax).multiply(V(.8, 1, .76));
    const ruta = [eje.p.clone().addScaledVector(eje.n, .34), eje.p.clone(), eje.p.clone().addScaledVector(eje.n, -.14).setY(y5 + .06), alPared(y5 + .32, 96), alPared(y5 + .6, 92), alPared(y5 + .86, 92)];
    const interno = tuboPor(ruta, .05, silicona, 80);
    for (let i = 0; i < 4; i++) {
        const c = new T.CatmullRomCurve3(ruta), o = pieza(new T.SphereGeometry(.022, 10, 8), mat(0x1f2937), 0, 0, 0), q = c.getPoint(.74 + i * .07);
        o.position.copy(q).addScaledVector(V(-1, 0, .6).normalize(), .042);
        interno.add(o);
    }
    pac.add(interno);

    /* Sello de agua */
    const frasco = new T.Group();
    const vidrio = mat(0xd8f1f7, { transparent: true, opacity: .28, roughness: .08, depthWrite: false }), agua = mat(0x38a3d1, { transparent: true, opacity: .55, roughness: .15 });
    const columna = pieza(new T.CylinderGeometry(.03, .03, 1, 12), mat(0x1d74a0), 0, 0, 0);
    const burbujas = Array.from({ length: 7 }, () => pieza(new T.SphereGeometry(.028, 10, 8), mat(0xffffff, { transparent: true, opacity: .85 })));
    const nivel = pieza(new T.CylinderGeometry(.35, .35, .42, 28), agua, 0, .23, 0);
    frasco.add(pieza(new T.CylinderGeometry(.38, .38, 1, 28), vidrio, 0, .5, 0), nivel, pieza(new T.CylinderGeometry(.4, .4, .07, 28), mat(0x0f766e), 0, 1.02, 0), pieza(new T.CylinderGeometry(.045, .045, .95, 14), vidrio, 0, .56, 0), columna, ...burbujas);
    frasco.children[0].castShadow = false;
    frasco.position.set(-2.35, -2.88, .9);
    esc.add(frasco);

    /* Pared del tórax cortada, en otro lugar de la escena. Afuera a la izquierda, pleura a la derecha. */
    const corte = new T.Group();
    corte.position.set(40, 0, 0);
    const capa = (x0, x1, c, o = {}) => { const b = pieza(new T.BoxGeometry(x1 - x0, 3.4, 1.5), mat(c, o), (x0 + x1) / 2, 0, -.75); b.castShadow = false; b.receiveShadow = true; corte.add(b); return b; };
    capa(-1.62, -1.5, 0xc98a68); capa(-1.5, -1.05, 0xf0c766); capa(-1.05, -.2, 0xa8403f); capa(-.2, -.13, 0xf3d9d2);
    capa(-.13, .75, 0x9cc7d6, { transparent: true, opacity: .16, depthWrite: false });
    const fibras = mat(0x8c2f31);
    for (let i = 0; i < 26; i++) { const f = barra(.012, .012, -.02, .012, fibras, 6); f.scale.set(18, 1, 1); f.position.set(-.62, -1.6 + i * .128, .004); f.rotation.set(Math.PI / 2, 0, 0); corte.add(f); }
    const costilla = (y) => {
        const c = barra(.3, .3, -1.5, .05, hueso, 32); c.scale.set(.62, 1, 1.35); c.position.set(-.58, y, -.72);
        const m = barra(.2, .2, -.02, .062, mat(0xc98f6a, { roughness: 1 }), 28); m.scale.set(.58, 1, 1.32); m.position.set(-.58, y, .02);
        corte.add(c, m);
        [[0x3f63b5, .05, -.49], [0xc62828, .042, -.6], [0xf2d14b, .034, -.7]].forEach(([k, r, dy]) => { const b = barra(r, r, -1.4, .075, mat(k, { roughness: .4 }), 16); b.position.set(-.44, y + dy, 0); corte.add(b); });
    };
    costilla(.95); costilla(-.55);
    const pulmonCorte = pieza(new T.SphereGeometry(1.5, 40, 30), rosa(0xe58f93), 2.15, 0, -.9);
    corte.add(pulmonCorte);
    const tunel = pieza(new T.BoxGeometry(1.52, .2, .02), mat(0x3a0a0c, { roughness: .4 }), -.86, -.03, .012);
    corte.add(tunel);
    esc.add(corte);
    P.sobre6 = { p: V(-.58, -.02, .1), g: corte }; P.bajo5 = { p: V(-.44, .36, .12), g: corte }; P.hueso6 = { p: V(-.58, -.58, .12), g: corte }; P.barrer = P.sobre6;
    P.apice = { p: alPared(y5 + .8, 95) }; P.base = { p: V(-.55, -.12, -.3) };
    P.abajo = { m: V(-2.35, -2.2, .9) }; P.cama = { p: V(-1.25, -.75, -.5) };

    const inst = instrumentos();
    Object.values(inst).forEach((g) => { g.visible = false; esc.add(g); });
    const cateter = grupo(barra(.035, .045, 0, .12, mat(0xf59e0b, { roughness: .4 })), barra(.02, .02, .12, .2, METAL));
    const puntos = grupo(...[-.09, .09].map((d) => { const s = pieza(new T.TorusGeometry(.045, .009, 6, 16), mat(0x111827)); s.position.copy(eje.p).addScaledVector(largo, d).addScaledVector(eje.n, .012); s.quaternion.setFromUnitVectors(V(0, 0, 1), alto); return s; }));
    pac.add(cateter, puntos);

    E = { ...m, dentro, pulD, pulI, corazon, traquea, venas, P, eje, largo, alto, yodo, triangulo, campos, aposito, herida, interno, silicona, frasco, columna, burbujas, corte, tunel, pulmonCorte, inst, cateter, puntos, externo: null, zonas: { corte }, VISTAS, ACCIONES, ROTULOS, reponer, cuadro, alVerDentro, mancha: pieza(new T.SphereGeometry(.022, 10, 8), mat(0x5b21b6)) };
    E.mancha.position.copy(eje.p);
    pac.add(E.mancha);
    return E;
}

/* Deja al paciente como al comienzo. */
function reponer() {
    E.pac.rotation.x = -78 * GR;
    E.brazo(0);
    for (const k of ['triangulo', 'campos', 'aposito', 'herida', 'interno', 'frasco', 'tunel', 'cateter', 'puntos', 'mancha']) E[k].visible = false;
    E.yodo.material.opacity = 0;
    if (E.externo) { E.pac.remove(E.externo); E.externo.geometry.dispose(); E.externo = null; }
    soltar();
}

/* Con el tórax por dentro, la piel se aclara y lo que va encima estorba. */
function alVerDentro(si) {
    E.yodo.visible = E.discos.visible = !si;
    for (const c of E.campos.children) c.visible = !si;
}

function cuadro({ st, s, late, reloj, ocupado }) {
    const t = st.tension, c = st.colapso;
    E.pulI.scale.set((1 - .16 * t) * (1 + .025 * s), 1 + .02 * s, 1 + .025 * s);
    E.pulD.scale.setScalar((1 - .56 * c) * (1 + .025 * s * (1 - c)));
    E.corazon.position.x = .12 + .24 * t; E.corazon.scale.set(.95 - .05 * late, 1.1 - .06 * late, .85 - .05 * late);
    E.traquea.position.x = .1 * t; E.traquea.rotation.z = .1 * t;
    E.venas.opacity = Math.max(0, t - .3) * 1.1;
    E.pulmonCorte.position.x = 2.15 + .02 * s;
    E.piel.color.setRGB(1 - .06 * t, 1 - .02 * t, 1 + .1 * t);
    if (!E.frasco.visible) return;
    const alto = .42 + .1 * s * (st.fin === 'bien' ? .8 : 1);
    E.columna.scale.y = alto; E.columna.position.y = .1 + alto / 2;
    E.burbujas.forEach((b, i) => { const u = (reloj * .9 + i / 7) % 1; b.visible = c > .1 && !!E.externo && !ocupado; b.position.set(.07 * Math.sin(i * 9 + reloj * 3), .1 + u * .36, .07 * Math.cos(i * 5)); });
}

const ACCIONES = {
    async aguja(op) {
        const s = E.P[op];
        await anima(.9, (u) => apuntar(E.inst.aguja, s, mezcla(1, -.42, suave(u))));
        soplo(s, 2.6);
        await anima(1.1, () => {});
        await anima(.6, (u) => apuntar(E.inst.aguja, s, mezcla(-.42, 1.1, suave(u))));
        E.inst.aguja.visible = false;
        E.cateter.position.copy(s.p); E.cateter.quaternion.setFromUnitVectors(V(0, 0, 1), s.n); E.cateter.visible = true;
        await anima(.9, () => {});
    },
    posicion: () => anima(2, (u) => { E.pac.rotation.x = mezcla(-78, -48, suave(u)) * GR; E.brazo(suave(u)); }),
    async asepsia() {
        const s = E.P.tubo5, c = { p: s.p.clone(), n: s.n };
        await anima(2.4, (u) => {
            const a = u * Math.PI * 7, r = .04 + u * .27;
            c.p.copy(s.p).addScaledVector(E.largo, Math.cos(a) * r).addScaledVector(E.alto, Math.sin(a) * r);
            apuntar(E.inst.antiseptico, c, .02);
            E.yodo.material.opacity = .55 * u;
        });
        soltar();
        E.campos.visible = E.triangulo.visible = true;
        E.cateter.visible = false;
        await anima(.8, (u) => { E.campos.scale.setScalar(1); E.triangulo.material.opacity = .5 * u; });
    },
    async anestesia() { E.mancha.visible = true; await entraSale(E.inst.lidocaina, E.P.tubo5, -.22, .9); },
    async incision() {
        const s = E.P.tubo5, c = { p: s.p.clone(), n: s.n };
        E.triangulo.visible = E.mancha.visible = false;
        E.herida.quaternion.setFromUnitVectors(V(1, 0, 0), E.largo);
        await anima(1.3, (u) => {
            c.p.copy(s.p).addScaledVector(E.largo, mezcla(-.13, .13, u));
            apuntar(E.inst.bisturi, c, -.02, Math.PI / 2);
            E.herida.visible = true;
            E.herida.position.copy(s.p).addScaledVector(E.largo, mezcla(-.13, 0, u));
            E.herida.scale.set(Math.max(.05, u), .16, .16);
        });
        soltar();
    },
    async disecar() {
        const s = { p: V(-1.62, .02, .1), g: E.corte }, g = E.inst.pinza;
        const abre = (a) => g.children.forEach((m) => { m.rotation.x = a * m.userData.s; });
        E.tunel.visible = true;
        await anima(1.8, (u) => {
            const x = suave(u) * 1.62;
            apuntar(g, s, -x, 0, 1.6);
            abre(.05 + .05 * Math.abs(Math.sin(u * 9)));
            E.tunel.scale.x = Math.max(.02, x / 1.52); E.tunel.position.x = -1.62 + x / 2;
        });
        await anima(.9, (u) => { abre(.05 + .16 * Math.sin(u * Math.PI)); E.tunel.scale.y = 1 + .3 * suave(u); });
        await anima(.6, (u) => apuntar(g, s, mezcla(-1.62, 1.2, suave(u)), 0, 1.6));
        abre(0);
        soltar();
    },
    async dedo() {
        const s = { p: V(-1.62, .02, .12), g: E.corte }, g = E.inst.dedo;
        await anima(1, (u) => apuntar(g, s, mezcla(1.2, -1.85, suave(u)), 0, 2.1));
        soplo({ p: V(-1.7, .02, .2), g: E.corte }, 2.4);
        await anima(1.6, (u) => { apuntar(g, s, -1.85, 0, 2.1); g.rotateY(.09 * Math.sin(u * 12)); });
        await anima(.7, (u) => apuntar(g, s, mezcla(-1.85, 1.4, suave(u)), 0, 2.1));
        soltar();
    },
    async tubo() {
        E.interno.visible = true;
        const n = E.interno.geometry.index.count, tramo = 60; // índices por segmento: 10 lados, 2 triángulos
        E.interno.children.forEach((o) => { o.visible = false; });
        await anima(2.6, (u) => { E.interno.geometry.setDrawRange(0, Math.max(tramo, Math.floor(suave(u) * n / tramo) * tramo)); });
        E.interno.geometry.setDrawRange(0, Infinity);
        E.interno.children.forEach((o) => { o.visible = true; });
    },
    async sello() {
        E.frasco.visible = true;
        const loc = (v) => E.pac.worldToLocal(v), f = E.frasco.position, ini = E.eje.p.clone().addScaledVector(E.eje.n, .34);
        const iniM = E.pac.localToWorld(ini.clone());
        const curva = [ini, ini.clone().addScaledVector(E.eje.n, .3), loc(V(iniM.x - .75, iniM.y - .7, iniM.z + .35)), loc(V(f.x - .1, f.y + 1.9, f.z + .1)), loc(V(f.x, f.y + 1.03, f.z))];
        E.externo = tuboPor(curva, .05, E.silicona, 90);
        E.pac.add(E.externo);
        const n = E.externo.geometry.index.count;
        await anima(1.8, (u) => { E.externo.geometry.setDrawRange(0, Math.max(60, Math.floor(suave(u) * n / 60) * 60)); });
        E.externo.geometry.setDrawRange(0, Infinity);
    },
    async fijar() {
        const s = E.P.tubo5, c = { p: s.p.clone(), n: s.n };
        for (const d of [-.09, .09]) {
            c.p.copy(s.p).addScaledVector(E.largo, d);
            await anima(.9, (u) => { apuntar(E.inst.sutura, c, .02 + .25 * Math.abs(Math.cos(u * Math.PI)), u * 2); });
            E.puntos.visible = true;
            E.puntos.children[d < 0 ? 0 : 1].visible = true;
            if (d < 0) E.puntos.children[1].visible = false;
        }
        soltar();
        await anima(.7, () => {});
        E.aposito.visible = true;
        E.campos.visible = false;
    }
};
