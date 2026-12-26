/*
 * Simulador de tubo de tórax: escena 3D, monitor y ventana. Módulo ES que se carga al abrirlo.
 * Los pasos y el paciente están en js/simulador-datos.js.
 * El cuerpo se modela con funciones de distancia (SDF): no hay modelos ni texturas externas.
 * Ejes del paciente: +x su izquierda, +y la cabeza, +z adelante. Todo ocurre en su lado derecho (-x).
 */
import * as T from '../vendor/three/three.min.mjs';

const { SIM_TORAX: S, simNuevo, simVitales, simTiempo, simTool, simElige, simNota, simHecho } = window;
const V = (x, y, z) => new T.Vector3(x, y, z);
const mezcla = (a, b, u) => a + (b - a) * u;
const suave = (u) => u * u * (3 - 2 * u);
const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const GR = Math.PI / 180;

/* ---------- Anatomía como funciones de distancia ---------- */

const elip = (x, y, z, cx, cy, cz, rx, ry, rz) => {
    const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k0 = Math.sqrt(a * a + b * b + c * c);
    if (k0 < 1e-5) return -Math.min(rx, ry, rz);
    return k0 * (k0 - 1) / Math.sqrt((a / rx) ** 2 + (b / ry) ** 2 + (c / rz) ** 2);
};
const caps = (x, y, z, a, b, ra, rb) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
    const h = Math.max(0, Math.min(1, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)));
    return Math.hypot(px - dx * h, py - dy * h, pz - dz * h) - mezcla(ra, rb, h);
};
const une = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
const corta = (a, b, k) => -une(-a, -b, k);

const sdTorax = (x, y, z) => une(elip(x, y, z, 0, .35, 0, 1, 1.18, .64), elip(x, y, z, 0, -.8, .02, .84, 1, .55), .35);
const sdCuerpo = (x, y, z) => {
    const ax = Math.abs(x);
    let d = sdTorax(x, y, z);
    d = une(d, elip(x, y, z, 0, -1.7, 0, .95, .7, .6), .35);
    d = une(d, caps(ax, y, z, [0, 1.06, -.08], [.92, 1.0, -.06], .3, .31), .32);
    d = une(d, elip(ax, y, z, .42, .64, .4, .5, .33, .2), .34); // pectoral
    d = une(d, elip(ax, y, z, .8, .3, -.26, .24, .75, .27), .16); // dorsal ancho
    d = une(d, caps(x, y, z, [0, 1.1, -.08], [0, 1.85, .02], .3, .24), .24);
    if (y > 1.4) {
        let c = une(elip(x, y, z, 0, 2.34, .02, .4, .47, .47), elip(x, y, z, 0, 2.06, .16, .29, .3, .3), .18);
        c = une(c, caps(x, y, z, [0, 2.36, .46], [0, 2.2, .53], .045, .07), .06);
        c = une(c, elip(ax, y, z, .41, 2.24, .02, .05, .13, .08), .04);
        d = une(d, c, .1);
    }
    if (x > .6) d = une(d, une(caps(x, y, z, [1.08, .98, -.06], [1.4, -.05, -.02], .25, .19), caps(x, y, z, [1.4, -.05, -.02], [1.42, -1.1, .26], .18, .12), .1), .16);
    return d;
};
const sdManta = (x, y, z) => {
    const ax = Math.abs(x);
    const d = une(elip(x, y, z, 0, -1.75, 0, 1.12, .95, .72), caps(ax, y, z, [.4, -2.1, 0], [.42, -4.3, -.1], .5, .4), .4);
    return corta(d, y + 1.08 + .05 * Math.sin(x * 5), .05);
};
const sdPulmon = (lado) => (x, y, z) => {
    const m = lado * x;
    let d = corta(sdTorax(x, y, z) + .2, .13 - m, .12);
    d = corta(d, -elip(m, y, z, .42, -.8, 0, .8, .92, .75), .1);
    if (lado > 0) d = corta(d, -elip(x, y, z, .16, .18, .24, .4, .42, .34), .12);
    return d;
};
const sdMano = (x, y, z) => {
    let d = une(elip(x, y, z, 0, -.12, 0, .1, .15, .045), elip(x, y, z, 0, 0, 0, .075, .1, .06), .06);
    for (let i = 0; i < 4; i++) d = une(d, caps(x, y, z, [-.07 + i * .046, -.2, 0], [-.085 + i * .056, -.4 - .03 * (i === 1 || i === 2), .05], .026, .02), .02);
    return une(d, caps(x, y, z, [.07, -.06, .01], [.16, -.2, .06], .034, .024), .04);
};
const gradiente = (f, p) => {
    const e = .004, { x, y, z } = p;
    return V(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize();
};

/* Malla de una SDF (surface nets). color(x, y, z) devuelve [r, g, b]. */
function malla(f, [x0, y0, z0], [x1, y1, z1], h, color) {
    const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1;
    const val = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) val[id(i, j, k)] = f(x0 + i * h, y0 + j * h, z0 + k * h);
    const cel = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [], col = [], ind = [];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
        let n = 0, sx = 0, sy = 0, sz = 0;
        for (let e = 0; e < 12; e++) {
            const eje = e >> 2, a = e & 1, b = (e >> 1) & 1;
            const o = eje === 0 ? [0, a, b] : eje === 1 ? [a, 0, b] : [a, b, 0], q = o.slice();
            q[eje] = 1;
            const u = val[id(i + o[0], j + o[1], k + o[2])], v = val[id(i + q[0], j + q[1], k + q[2])];
            if ((u < 0) === (v < 0)) continue;
            const t = u / (u - v);
            n++;
            sx += o[0] + (eje === 0 ? t : 0); sy += o[1] + (eje === 1 ? t : 0); sz += o[2] + (eje === 2 ? t : 0);
        }
        if (!n) continue;
        const p = V(x0 + (i + sx / n) * h, y0 + (j + sy / n) * h, z0 + (k + sz / n) * h), g = gradiente(f, p);
        cel[id(i, j, k)] = pos.length / 3;
        pos.push(p.x, p.y, p.z);
        nor.push(g.x, g.y, g.z);
        if (color) col.push(...color(p.x, p.y, p.z));
    }
    const cara = (a, b, c, d, gira) => {
        if (a < 0 || b < 0 || c < 0 || d < 0) return;
        if (gira) ind.push(a, c, b, a, d, c); else ind.push(a, b, c, a, c, d);
    };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
        const u = val[id(i, j, k)] < 0;
        if (u !== val[id(i + 1, j, k)] < 0) cara(cel[id(i, j - 1, k - 1)], cel[id(i, j, k - 1)], cel[id(i, j, k)], cel[id(i, j - 1, k)], !u);
        if (u !== val[id(i, j + 1, k)] < 0) cara(cel[id(i - 1, j, k - 1)], cel[id(i, j, k - 1)], cel[id(i, j, k)], cel[id(i - 1, j, k)], u);
        if (u !== val[id(i, j, k + 1)] < 0) cara(cel[id(i - 1, j - 1, k)], cel[id(i, j - 1, k)], cel[id(i, j, k)], cel[id(i - 1, j, k)], !u);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3));
    if (color) g.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3));
    g.setIndex(ind);
    return g;
}

/* Punto de la superficie a una altura y un ángulo: 0 en la columna, 90 en la línea axilar media, 180 en el esternón. */
function enPiel(y, ang, lado = -1, f = sdCuerpo) {
    const dx = lado * Math.sin(ang * GR), dz = -Math.cos(ang * GR);
    let r = 2.2;
    for (let i = 0; i < 80; i++) { const d = f(dx * r, y, dz * r); if (d < .001) break; r -= d * .8; }
    return V(dx * r, y, dz * r);
}
const yCostilla = (i, ang) => 1.38 - .18 * i - (.1 + .05 * i) * (1 - Math.cos(ang * GR)) / 2;
const yEspacio = (i, ang) => (yCostilla(i, ang) + yCostilla(i + 1, ang)) / 2;
const sitio = (esp, ang) => { const p = enPiel(yEspacio(esp, ang), ang); return { p, n: gradiente(sdCuerpo, p) }; };

/* ---------- Materiales y piezas ---------- */

const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .6, ...o });
const METAL = mat(0xc9d1d9, { metalness: .85, roughness: .32 });
const pieza = (geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; return o; };
const grupo = (...h) => { const g = new T.Group(); g.add(...h); return g; };
/* Cilindro a lo largo de z, entre z0 y z1. */
const barra = (r0, r1, z0, z1, m, seg = 16) => { const c = pieza(new T.CylinderGeometry(r1, r0, z1 - z0, seg), m, 0, 0, (z0 + z1) / 2); c.rotation.x = Math.PI / 2; return c; };
const tuboPor = (pts, r, m, seg = 40) => pieza(new T.TubeGeometry(new T.CatmullRomCurve3(pts), seg, r, 10), m);

/* Parche pegado a la piel. borde(u, v) da [altura, ángulo] con u y v entre 0 y 1. */
function parche(borde, sep, m, n = 16) {
    const pos = [], nor = [], ind = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
        const p = enPiel(...borde(i / n, j / n)), g = gradiente(sdCuerpo, p);
        p.addScaledVector(g, sep);
        pos.push(p.x, p.y, p.z); nor.push(g.x, g.y, g.z);
        if (i < n && j < n) { const a = j * (n + 1) + i; ind.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3));
    g.setIndex(ind);
    const o = new T.Mesh(g, m);
    o.receiveShadow = true;
    return o;
}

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

/* ---------- Escena ---------- */

let E = null; // escena construida: se reutiliza si se vuelve a abrir

function construir(lienzo) {
    const ren = new T.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
    ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    ren.toneMapping = T.ACESFilmicToneMapping;
    ren.toneMappingExposure = 1;
    ren.shadowMap.enabled = true;
    ren.shadowMap.type = T.PCFShadowMap;
    const esc = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 80);
    esc.background = new T.Color(0x12222b);
    esc.add(new T.HemisphereLight(0xdcebf0, 0x4a3a34, .75));
    const sol = new T.DirectionalLight(0xfff0dc, 2.7);
    sol.position.set(-4, 7, 4);
    sol.castShadow = true;
    sol.shadow.mapSize.set(1024, 1024);
    Object.assign(sol.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 18 });
    sol.shadow.bias = -.0008; sol.shadow.normalBias = .03;
    const relleno = new T.DirectionalLight(0x9fd4e8, .9);
    relleno.position.set(5, 3, -3);
    esc.add(sol, relleno);
    const piso = pieza(new T.PlaneGeometry(60, 60), mat(0x24404a, { roughness: .95 }), 0, -2.9, 0);
    piso.rotation.x = -Math.PI / 2; piso.castShadow = false; piso.receiveShadow = true;
    esc.add(piso);

    /* Paciente */
    const pac = new T.Group();
    esc.add(pac);
    const piel = mat(0xffffff, { vertexColors: true, roughness: .58 });
    const pelo = [.05, .035, .03], base = [.6, .335, .21];
    const tono = (x, y, z) => {
        if (y > 2.02 && elip(x, y, z, 0, 2.42, -.06, .44, .46, .47) < .05 && z < .42 - (2.8 - y) * .75) return pelo;
        const raspon = x < -.35 && z > .1 ? Math.max(0, 1 - Math.hypot(x + .78, (y + .12) * 1.4) / .3) * (.5 + .5 * Math.sin(x * 60 + Math.sin(y * 45) * 2)) : 0;
        const v = 1 + .05 * Math.sin(x * 9) * Math.cos(y * 7);
        return [mezcla(base[0] * v, .5, raspon), mezcla(base[1] * v, .09, raspon), mezcla(base[2] * v, .07, raspon)];
    };
    const cuerpo = pieza(malla(sdCuerpo, [-1.45, -1.55, -.85], [1.75, 2.95, .85], .048, tono), piel);
    cuerpo.receiveShadow = true;
    const manta = pieza(malla(sdManta, [-1.35, -4.8, -.95], [1.35, -.9, .95], .075), mat(0x2f7f86, { roughness: .9 }));
    manta.receiveShadow = true;
    const cama = grupo(pieza(new T.BoxGeometry(3.9, 8, .3), mat(0xdbe7ea, { roughness: .9 }), 0, -.8, -.86), pieza(new T.BoxGeometry(4.1, 8.2, .1), mat(0x7b8b93, { metalness: .4 }), 0, -.8, -1.06), pieza(new T.CapsuleGeometry(.24, .9, 6, 16).rotateZ(Math.PI / 2), mat(0xf5f9fa, { roughness: .95 }), 0, 2.25, -.55));
    cama.children.forEach((c) => { c.receiveShadow = true; });
    pac.add(cuerpo, manta, cama);

    /* Brazo derecho: articulado en hombro y codo */
    const pielBrazo = mat(new T.Color(...base), { roughness: .58 });
    const perfil = (pts) => { const g = new T.LatheGeometry(pts.slice().reverse().map(([r, y]) => new T.Vector2(r, y)), 24); g.computeVertexNormals(); return pieza(g, pielBrazo); };
    const hombro = new T.Group(), codo = new T.Group();
    hombro.position.set(-1.08, .98, -.06);
    hombro.add(perfil([[0, .27], [.15, .24], [.25, .1], [.265, -.1], [.23, -.4], [.22, -.6], [.17, -.95], [.165, -1.05], [.13, -1.17], [0, -1.24]]));
    codo.position.set(0, -1.05, 0);
    codo.add(perfil([[0, .17], [.1, .14], [.155, .05], [.168, -.06], [.18, -.25], [.14, -.6], [.1, -.92], [.09, -1.0], [0, -1.03]]));
    const gMano = malla(sdMano, [-.2, -.5, -.12], [.24, .1, .12], .018);
    const mano = pieza(gMano, pielBrazo, 0, -1.02, 0), manoI = pieza(gMano, pielBrazo, 1.42, -1.14, .28);
    mano.rotation.y = 1.2; manoI.rotation.set(-.25, -1.2, 0);
    codo.add(mano);
    pac.add(manoI);
    const enCara = (x, y) => { let z = 1; for (let i = 0; i < 60; i++) { const d = sdCuerpo(x, y, z); if (d < .001) break; z -= d * .8; } return V(x, y, z); };
    const discos = new T.Group();
    pac.add(discos);
    const disco = (x, y, a, c) => { const m = pieza(new T.SphereGeometry(a, 16, 12), mat(c, { roughness: .7 })); m.position.copy(enCara(x, y)); m.scale.z = .22; m.quaternion.setFromUnitVectors(V(0, 0, 1), gradiente(sdCuerpo, m.position)); discos.add(m); };
    /* Cejas y párpados cerrados */
    disco(-.52, .4, .05, 0x8a5138); disco(.52, .4, .05, 0x8a5138); disco(0, -1, .035, 0x5e3020);
    for (const l of [-1, 1]) {
        pac.add(tuboPor([.07, .13, .19, .25].map((x, i) => enCara(l * x, 2.39 + [0, .02, .02, -.01][i])), .017, mat(0x1c1210), 14));
        pac.add(tuboPor([.08, .13, .18, .23].map((x, i) => enCara(l * x, 2.29 - [0, .018, .018, 0][i])), .008, mat(0x3a1f18), 14));
    }
    hombro.add(codo);
    pac.add(hombro);

    /* Mascarilla de oxígeno */
    const plastico = mat(0xcfeef5, { transparent: true, opacity: .42, roughness: .1, depthWrite: false });
    const mascara = pieza(new T.SphereGeometry(.25, 24, 18), plastico, 0, 2.07, .4); mascara.scale.set(.95, 1.05, .8);
    const bolsa = pieza(new T.SphereGeometry(.2, 20, 14), plastico, 0, 1.68, .62); bolsa.scale.set(.75, 1.2, .45);
    pac.add(mascara, bolsa);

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
    P.sobre6 = { p: V(-.58, -.02, .1), c: 1 }; P.bajo5 = { p: V(-.44, .36, .12), c: 1 }; P.hueso6 = { p: V(-.58, -.58, .12), c: 1 }; P.barrer = P.sobre6;
    P.apice = { p: alPared(y5 + .8, 95) }; P.base = { p: V(-.55, -.12, -.3) };
    P.abajo = { m: V(-2.35, -2.2, .9) }; P.cama = { p: V(-1.25, -.75, -.5) };

    const inst = instrumentos();
    Object.values(inst).forEach((g) => { g.visible = false; esc.add(g); });
    const aire = Array.from({ length: 16 }, () => { const o = pieza(new T.SphereGeometry(.04, 8, 6), mat(0xffffff, { transparent: true, opacity: 0, depthWrite: false, emissive: 0x9fd8ea, emissiveIntensity: .5 })); o.castShadow = false; o.visible = false; esc.add(o); return o; });
    const cateter = grupo(barra(.035, .045, 0, .12, mat(0xf59e0b, { roughness: .4 })), barra(.02, .02, .12, .2, METAL));
    const puntos = grupo(...[-.09, .09].map((d) => { const s = pieza(new T.TorusGeometry(.045, .009, 6, 16), mat(0x111827)); s.position.copy(eje.p).addScaledVector(largo, d).addScaledVector(eje.n, .012); s.quaternion.setFromUnitVectors(V(0, 0, 1), alto); return s; }));
    pac.add(cateter, puntos);

    const e = { discos, ren, esc, cam, pac, piel, pielBrazo, cuerpo, hombro, codo, dentro, pulD, pulI, corazon, traquea, venas, P, eje, largo, alto, yodo, triangulo, campos, aposito, herida, interno, silicona, frasco, columna, burbujas, corte, tunel, pulmonCorte, inst, aire, cateter, puntos, externo: null, mancha: pieza(new T.SphereGeometry(.022, 10, 8), mat(0x5b21b6)) };
    e.mancha.position.copy(eje.p);
    pac.add(e.mancha);
    return e;
}

/* Deja al paciente como al comienzo. */
function reponer() {
    E.pac.rotation.x = -78 * GR;
    brazo(0);
    for (const k of ['triangulo', 'campos', 'aposito', 'herida', 'interno', 'frasco', 'tunel', 'cateter', 'puntos', 'mancha']) E[k].visible = false;
    E.yodo.material.opacity = 0;
    if (E.externo) { E.pac.remove(E.externo); E.externo.geometry.dispose(); E.externo = null; }
    soltar();
}
const brazo = (u) => {
    E.hombro.rotation.set(mezcla(0, .35, u), 0, mezcla(-.2, -2.5, u));
    E.codo.rotation.set(mezcla(-.25, 0, u), 0, mezcla(0, -1.95, u));
};
const soltar = () => [...Object.values(E.inst), ...E.aire].forEach((g) => { g.visible = false; });

/* ---------- Cámara ---------- */

/* t: a dónde mira; d: desde dónde; r: distancia; eje: 1 si la cabeza queda hacia arriba en la pantalla. Sin mundo, son ejes del paciente. */
const VISTAS = {
    general: { t: [0, .55, .1], d: [-.85, -.35, 1], r: 8.2, eje: .45 },
    pecho: { t: [-.4, .45, .2], d: [-.75, -.12, 1], r: 5, eje: .9 },
    costado: { t: [-.62, .3, .05], d: [-1, -.05, .34], r: 4.7, eje: .9 },
    cerca: { t: [-.85, .22, .05], d: [-1, .05, .28], r: 2.5, eje: .9 },
    corte: { t: [-.3, .1, 0], d: [-.22, .16, 1], r: 6, eje: 0, corte: 1 },
    dentro: { t: [-.25, .42, 0], d: [-.8, -.02, 1], r: 5, eje: .9 },
    sello: { t: [-1.1, -1.15, .1], d: [-1, .22, .75], r: 10, eje: 0, mundo: 1 }
};
const cam = { t: V(), d: V(0, 0, 1), u: V(0, 1, 0), r: 9, gx: 0, gy: 0, z: 1, vista: 'general', listo: false };

function metaCamara() {
    const v = VISTAS[cam.vista], q = E.pac.quaternion, fijo = v.corte || v.mundo;
    const t = V(...v.t), d = V(...v.d).normalize(), u = V(0, 1, 0);
    if (v.corte) t.add(E.corte.position);
    if (!fijo) { t.applyQuaternion(q); d.applyQuaternion(q); u.lerp(V(0, 1, 0).applyQuaternion(q), v.eje).normalize(); }
    return { t, d, u, r: v.r };
}
function moverCamara(dt, w, h) {
    const m = metaCamara(), salto = !cam.listo || quieto() || m.t.distanceTo(cam.t) > 12, k = salto ? 1 : 1 - Math.exp(-dt * 4);
    cam.t.lerp(m.t, k); cam.d.lerp(m.d, k).normalize(); cam.u.lerp(m.u, k).normalize(); cam.r = mezcla(cam.r, m.r, k);
    cam.listo = true;
    const asp = w / h, lejos = cam.r * cam.z * (asp < 1 ? Math.pow(1 / asp, .75) : 1);
    const lado = V().crossVectors(cam.u, cam.d).normalize(), arriba = V().crossVectors(cam.d, lado);
    const d = cam.d.clone().applyAxisAngle(arriba, cam.gx).applyAxisAngle(lado.applyAxisAngle(arriba, cam.gx), cam.gy);
    E.cam.position.copy(cam.t).addScaledVector(d, lejos);
    E.cam.up.copy(cam.u);
    E.cam.lookAt(cam.t);
    E.cam.aspect = asp;
    E.cam.updateProjectionMatrix();
}
const irA = (v) => { cam.vista = v; E.corte.visible = v === 'corte'; E.pac.visible = v !== 'corte'; $('sim-dentro').hidden = v === 'corte'; cam.gx = cam.gy = 0; cam.z = 1; };

/* ---------- Animaciones ---------- */

let anims = [];
const anima = (seg, fn) => new Promise((ok) => { anims.push({ t: 0, seg: quieto() ? seg * .35 : seg, fn, ok }); });
function correrAnims(dt) {
    for (const a of anims.slice()) {
        a.t += dt;
        const u = Math.min(1, a.t / a.seg);
        a.fn(u);
        if (u === 1) { anims.splice(anims.indexOf(a), 1); a.ok(); }
    }
}
const enMundo = (s) => s.m ? s.m.clone() : s.c ? s.p.clone().add(E.corte.position) : E.pac.localToWorld(s.p.clone());
const haciaFuera = (s) => s.c ? V(-1, 0, 0) : s.n.clone().applyQuaternion(E.pac.quaternion);

/* Coloca un instrumento con la punta a cierta distancia de la piel. Negativo = adentro. */
function apuntar(g, s, dist, giro = 0, esc = 1) {
    const n = haciaFuera(s);
    g.visible = true;
    g.scale.setScalar(esc);
    g.position.copy(enMundo(s)).addScaledVector(n, dist);
    g.quaternion.setFromUnitVectors(V(0, 0, 1), n).multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), giro));
}
const entraSale = async (g, s, fondo, espera = .5) => {
    await anima(.8, (u) => apuntar(g, s, mezcla(1, fondo, suave(u))));
    await anima(espera, () => {});
    await anima(.6, (u) => apuntar(g, s, mezcla(fondo, 1.1, suave(u))));
    g.visible = false;
};
function soplo(s, seg = 2.2) {
    const o = enMundo(s), n = haciaFuera(s);
    silbido(seg);
    const az = E.aire.map(() => V(Math.random() - .5, Math.random() - .5, Math.random() - .5));
    return anima(seg, (u) => E.aire.forEach((b, i) => {
        const v = (u * 3 + i / E.aire.length) % 1;
        b.visible = u < 1;
        b.position.copy(o).addScaledVector(n, .08 + v * 1.1).addScaledVector(az[i], v * .7);
        b.scale.setScalar(.4 + v * 1.6);
        b.material.opacity = .75 * (1 - v) * (1 - u);
    }));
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
    posicion: () => anima(2, (u) => { E.pac.rotation.x = mezcla(-78, -48, suave(u)) * GR; brazo(suave(u)); }),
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
        const s = { p: V(-1.62, .02, .1), c: 1 }, g = E.inst.pinza;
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
        const s = { p: V(-1.62, .02, .12), c: 1 }, g = E.inst.dedo;
        await anima(1, (u) => apuntar(g, s, mezcla(1.2, -1.85, suave(u)), 0, 2.1));
        soplo({ p: V(-1.7, .02, .2), c: 1 }, 2.4);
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

/* ---------- Ventana ---------- */

const CLAVE = 'adroosis_simulador_torax';
let dlg, st = null, orden = [], ocupado = false, pendiente = null, raf = 0, antes = 0, reloj = 0, respira = 0, verDentro = false, cierre = 0;
const $ = (id) => document.getElementById(id);
const paso = () => S.pasos[st.paso];
const mejor = () => { try { return Number(localStorage.getItem(CLAVE)) || 0; } catch (e) { return 0; } };

function ventana() {
    dlg = document.createElement('dialog');
    dlg.className = 'sim-dlg';
    dlg.setAttribute('aria-labelledby', 'sim-titulo');
    dlg.innerHTML = `
        <header class="sim-top"><div><h3 id="sim-titulo" tabindex="-1" autofocus>${S.titulo}</h3><p id="sim-avance"></p></div>
            <button type="button" id="sim-audio" aria-pressed="false" aria-label="Sonido"><i class="fa-solid fa-volume-xmark"></i></button>
            <button type="button" id="sim-cerrar" aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button></header>
        <section class="sim-mon" aria-label="Monitor"><canvas id="sim-trazo" aria-hidden="true"></canvas>
            <dl><div class="fc"><dt>FC</dt><dd id="sim-fc"></dd></div><div class="pa"><dt>PA</dt><dd id="sim-pa"></dd></div><div class="ox"><dt>SpO₂</dt><dd id="sim-ox"></dd></div><div class="fr"><dt>FR</dt><dd id="sim-fr"></dd></div></dl></section>
        <div class="sim-escena" id="sim-escena"><canvas id="sim-lienzo" role="img" aria-label="Paciente en 3D"></canvas><div id="sim-marcas" aria-hidden="true"></div>
            <div class="sim-ver"><button type="button" id="sim-dentro" aria-pressed="false"><i class="fa-solid fa-lungs"></i> Por dentro</button><button type="button" id="sim-centrar" aria-label="Centrar la vista"><i class="fa-solid fa-arrows-to-dot"></i></button></div>
            <p class="sim-carga" id="sim-carga">Preparando al paciente…</p></div>
        <section class="sim-tutor" id="sim-tutor"></section>
        <nav class="sim-tools" id="sim-tools" aria-label="Instrumentos">${S.herramientas.map((h, i) => `<button type="button" data-tool="${h.id}"><i class="fa-solid ${h.i}"></i><span>${h.t}</span><kbd>${(i + 1) % 10}</kbd></button>`).join('')}</nav>`;
    document.body.appendChild(dlg);
    dlg.addEventListener('close', () => { cancelAnimationFrame(raf); raf = 0; callar(); st = null; document.body.style.overflow = ''; });
    $('sim-cerrar').onclick = () => dlg.close();
    $('sim-audio').onclick = alternarAudio;
    $('sim-centrar').onclick = () => irA(cam.vista);
    $('sim-dentro').onclick = () => { verDentro = !verDentro; pintarDentro(); };
    $('sim-tools').onclick = (ev) => { const b = ev.target.closest('[data-tool]'); if (b) usar(b.dataset.tool); };
    $('sim-tutor').onclick = (ev) => {
        const b = ev.target.closest('button');
        if (!b) return;
        if (b.dataset.op) elegir(b.dataset.op);
        else if (b.dataset.modo) empezar(b.dataset.modo);
        else if (b.id === 'sim-sigue') continuar();
        else if (b.id === 'sim-otra') portada();
    };
    $('sim-marcas').onclick = (ev) => { const b = ev.target.closest('[data-op]'); if (b) elegir(b.dataset.op); };
    dlg.addEventListener('keydown', (ev) => {
        if (/^\d$/.test(ev.key) && st) { ev.preventDefault(); usar(S.herramientas[(Number(ev.key) + 9) % 10].id); }
    });
    girar($('sim-lienzo'));
}

/* Un dedo o el mouse gira; dos dedos o la rueda acercan. */
function girar(c) {
    const dedos = new Map();
    let sep = 0;
    const zoom = (k) => { cam.z = Math.max(.45, Math.min(1.8, cam.z * k)); };
    c.addEventListener('pointerdown', (ev) => { c.setPointerCapture(ev.pointerId); dedos.set(ev.pointerId, [ev.clientX, ev.clientY]); sep = 0; });
    c.addEventListener('pointermove', (ev) => {
        const a = dedos.get(ev.pointerId);
        if (!a) return;
        if (dedos.size === 1) {
            cam.gx -= (ev.clientX - a[0]) * .007;
            cam.gy = Math.max(-1.1, Math.min(1.1, cam.gy - (ev.clientY - a[1]) * .006));
        }
        dedos.set(ev.pointerId, [ev.clientX, ev.clientY]);
        if (dedos.size === 2) {
            const [p, q] = [...dedos.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
            if (sep) zoom(sep / d);
            sep = d;
        }
    });
    for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, (ev) => { dedos.delete(ev.pointerId); sep = 0; });
    c.addEventListener('wheel', (ev) => { ev.preventDefault(); zoom(Math.exp(ev.deltaY * .001)); }, { passive: false });
}

export async function abrir() {
    if (!dlg) ventana();
    if (!dlg.open) { dlg.showModal(); document.body.style.overflow = 'hidden'; }
    if (!E) {
        $('sim-carga').hidden = false;
        $('sim-tutor').innerHTML = '';
        await new Promise((ok) => setTimeout(ok, 60)); // deja pintar el aviso antes de calcular el cuerpo
        try { E = construir($('sim-lienzo')); } catch (err) {
            console.error(err);
            $('sim-carga').textContent = 'Este dispositivo no pudo abrir el 3D. Prueba con otro navegador o actualízalo.';
            return;
        }
    }
    $('sim-carga').hidden = true;
    portada();
    antes = performance.now();
    if (!raf) raf = requestAnimationFrame(cuadro);
}

function portada() {
    cierre++;
    anims = []; ocupado = false; pendiente = null; verDentro = false;
    st = simNuevo('portada');
    reponer(); irA('general'); pintarDentro(); marcas(); pintarTools();
    $('sim-avance').textContent = 'Caso clínico';
    $('sim-tutor').innerHTML = `<h4>El caso</h4><p>${S.caso}</p>
        <div class="sim-modos"><button type="button" class="sim-cta" data-modo="guiado"><b>Modo guiado</b><span>El tutor te lleva paso a paso</span></button>
        <button type="button" data-modo="examen"><b>Modo examen</b><span>Sin ayudas, con reloj y nota${mejor() ? `. Tu mejor nota: ${mejor()}` : ''}</span></button></div>
        <p class="sim-aviso">${S.aviso}</p>`;
}

function empezar(modo) {
    st = simNuevo(modo);
    pintarPaso();
}

function pintarPaso(nota = '') {
    const p = paso(), guia = st.modo === 'guiado';
    pendiente = null;
    if (!nota) {
        irA(p.vista);
        verDentro = !!p.dentro;
        pintarDentro();
        orden = p.ops.map((o) => o[0]);
        for (let i = orden.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [orden[i], orden[j]] = [orden[j], orden[i]]; }
    }
    const lista = p.ops.length > 1 && (!p.tool || st.tool === p.tool), t = guia || lista ? p.t : '¿Qué sigue?'; // en examen, el nombre del paso delata el instrumento
    $('sim-avance').textContent = `Paso ${st.paso + 1} de ${S.pasos.length} · ${t}`;
    const h = p.tool && S.herramientas.find((x) => x.id === p.tool);
    $('sim-tutor').innerHTML = `<h4>${t}</h4>
        ${guia ? `<p>${p.guia}</p>` : !lista ? '<p>Elige el instrumento que sigue.</p>' : ''}
        ${guia && h && !lista ? `<p class="sim-toma"><i class="fa-solid ${h.i}"></i> Toca «${h.t}» en la bandeja.</p>` : ''}
        ${lista ? `<p class="sim-pide">${p.pide}</p><div class="sim-ops">${orden.map((id, i) => `<button type="button" data-op="${id}"><b>${'ABCD'[i]}</b><span>${p.ops.find((o) => o[0] === id)[1]}</span></button>`).join('')}</div>` : ''}
        <p class="sim-nota" role="status">${nota}</p>`;
    $('sim-tutor').scrollTop = 0;
    marcas(lista && p.tool ? orden : []);
    pintarTools();
}

const pintarTools = () => $('sim-tools').querySelectorAll('button').forEach((b) => {
    const jugando = st.modo !== 'portada' && !st.fin, p = paso();
    b.disabled = !jugando || ocupado || !!pendiente;
    b.classList.toggle('is-toca', jugando && !ocupado && !pendiente && st.modo === 'guiado' && !!p && p.tool === b.dataset.tool && st.tool !== p.tool);
    b.setAttribute('aria-pressed', st.tool === b.dataset.tool);
    if (b.classList.contains('is-toca')) { const c = b.parentElement; c.scrollLeft = b.offsetLeft - c.offsetLeft - (c.clientWidth - b.offsetWidth) / 2; }
});

function pintarDentro() {
    $('sim-dentro').setAttribute('aria-pressed', verDentro);
    for (const m of [E.piel, E.pielBrazo]) {
        if (m.transparent !== verDentro) { m.transparent = verDentro; m.needsUpdate = true; }
        m.opacity = verDentro ? .3 : 1;
        m.depthWrite = !verDentro;
    }
    E.dentro.visible = verDentro;
    E.yodo.visible = E.discos.visible = !verDentro;
    for (const c of E.campos.children) c.visible = !verDentro;
    E.cuerpo.castShadow = !verDentro;
}

/* Letras sobre la escena, en el mismo orden que las opciones. En el corte, también los nombres de las capas. */
const ROTULOS = [['Piel', -1.56, 1.45], ['Grasa', -1.27, -1.45], ['Músculo', -.62, 1.55], ['5.ª costilla', -.58, .95], ['Vena, arteria y nervio', .1, .32], ['6.ª costilla', -.58, -.9], ['Pleura', -.1, -1.45], ['Pulmón', 1.2, 0]];
let puestas = [];
function marcas(ids = []) {
    const c = $('sim-marcas');
    c.innerHTML = '';
    puestas = [];
    const pone = (el, s) => { c.appendChild(el); puestas.push({ el, s }); };
    ids.forEach((id, i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.tabIndex = -1; b.className = 'sim-punto'; b.dataset.op = id; b.textContent = 'ABCD'[i];
        pone(b, E.P[id]);
    });
    if (cam.vista === 'corte') for (const [t, x, y] of ROTULOS) {
        const r = document.createElement('span');
        r.className = 'sim-rotulo'; r.textContent = t;
        pone(r, { p: V(x, y, .1), c: 1 });
    }
}
function ubicarMarcas(w, h) {
    for (const { el, s } of puestas) {
        const v = enMundo(s).project(E.cam);
        el.style.transform = `translate(-50%, -50%) translate(${((v.x + 1) / 2 * w).toFixed(1)}px, ${((1 - v.y) / 2 * h).toFixed(1)}px)`;
    }
}

function usar(id) {
    if (!st || st.modo === 'portada' || ocupado || pendiente || st.fin) return;
    const r = simTool(st, id);
    if (!r) return;
    if (r.libre) return aviso(r.m, 'info');
    if (!r.ok) return fallo(r.m);
    if (paso().ops.length === 1) return elegir(paso().ops[0][0]);
    pintarPaso();
}

const aviso = (m, tipo) => { const n = $('sim-tutor').querySelector('.sim-nota'); if (n) { n.className = 'sim-nota ' + tipo; n.textContent = m; n.scrollIntoView({ block: 'nearest' }); } };
function fallo(m) {
    dlg.classList.remove('is-falla'); void dlg.offsetWidth; dlg.classList.add('is-falla');
    if (st.fin) return final();
    aviso(st.modo === 'guiado' ? m : 'No es correcto. El paciente lo siente.', 'mal');
}

async function elegir(op) {
    if (!st || ocupado || pendiente || st.fin) return;
    const r = simElige(st, op), turno = cierre;
    if (!r) return;
    if (!r.ok) {
        [...dlg.querySelectorAll(`[data-op="${op}"]`)].forEach((b) => { b.disabled = true; b.classList.add('mal'); });
        return fallo(r.m);
    }
    const p = S.pasos.find((x) => x.id === r.paso), hacer = ACCIONES[r.paso];
    marcas();
    if (hacer) {
        ocupado = true;
        pintarTools();
        $('sim-tutor').innerHTML = `<h4>${p.t}</h4><p>${p.ops.find((o) => o[0] === op)[1]}…</p>`;
        await hacer(op);
        if (turno !== cierre || !st) return;
        ocupado = false;
    }
    if (st.fin === 'paro') return final();
    if (st.modo === 'examen') return st.fin ? final() : pintarPaso();
    pendiente = r;
    $('sim-tutor').innerHTML = `<h4><i class="fa-solid fa-circle-check"></i> ${p.t}</h4><p>${r.m}</p><button type="button" class="sim-cta" id="sim-sigue">${st.fin ? 'Ver el resultado' : 'Continuar'}</button>`;
    $('sim-sigue').focus({ preventScroll: true });
    pintarTools();
}
const continuar = () => { if (!pendiente) return; pendiente = null; if (st.fin) final(); else pintarPaso(); };

function final() {
    const nota = simNota(st), min = `${Math.floor(st.seg / 60)}:${String(Math.floor(st.seg % 60)).padStart(2, '0')}`, bien = st.fin === 'bien';
    if (bien && st.modo === 'examen' && nota > mejor()) { try { localStorage.setItem(CLAVE, nota); } catch (e) { /* sin almacenamiento, no se guarda */ } }
    marcas();
    pintarTools();
    $('sim-avance').textContent = bien ? 'Terminaste' : 'Caso terminado';
    $('sim-tutor').innerHTML = `
        <h4>${bien ? 'El paciente está estable' : 'El paciente entró en paro'}</h4>
        ${bien ? `<p class="sim-puntaje"><b>${nota}</b><span>de 100 · ${st.errores.length} ${st.errores.length === 1 ? 'error' : 'errores'} · ${min}</span></p>` : '<p>La tensión siguió subiendo y el corazón dejó de llenarse. Descomprime antes de cualquier otra cosa.</p>'}
        ${st.errores.length ? `<h5>Para repasar</h5><ul>${[...new Set(st.errores.map((x) => `<li><b>${x.paso}:</b> ${x.m}</li>`))].join('')}</ul>` : ''}
        ${bien ? `<h5>Después del tubo</h5><ul>${S.despues.map((d) => `<li>${d}</li>`).join('')}</ul>` : ''}
        <button type="button" class="sim-cta" id="sim-otra">Repetir el caso</button>
        <p class="sim-aviso">Fuentes: ${S.fuentes.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`).join('; ')}. Los signos vitales son un modelo didáctico. ${S.aviso}</p>`;
    $('sim-tutor').scrollTop = 0;
}

/* ---------- Sonido: apagado hasta que lo activen ---------- */

let audio = null;
function callar() { if (audio) { audio.close(); audio = null; } if (dlg) { $('sim-audio').setAttribute('aria-pressed', false); $('sim-audio').innerHTML = '<i class="fa-solid fa-volume-xmark"></i>'; } }
function alternarAudio() {
    if (audio) return callar();
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audio = new AC();
    $('sim-audio').setAttribute('aria-pressed', true);
    $('sim-audio').innerHTML = '<i class="fa-solid fa-volume-high"></i>';
}
function pitido(ox) {
    if (!audio) return;
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.frequency.value = 880 * Math.pow(2, (ox - 98) / 24); // más grave cuando baja la saturación
    g.gain.setValueAtTime(.08, t); g.gain.exponentialRampToValueAtTime(.001, t + .09);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .1);
}
function silbido(seg) {
    if (!audio) return;
    const n = Math.floor(audio.sampleRate * seg), b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * .16 * Math.pow(1 - i / n, 1.5);
    const s = audio.createBufferSource(), f = audio.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = 2500;
    s.buffer = b; s.connect(f).connect(audio.destination); s.start();
}

/* ---------- Monitor ---------- */

const campana = (x, c, a) => Math.exp(-(((x - c) / a) ** 2));
const ondaEcg = (f) => .12 * campana(f, .18, .03) - .12 * campana(f, .275, .009) + campana(f, .3, .012) - .25 * campana(f, .33, .011) + .24 * campana(f, .56, .05);
const ondaPulso = (f) => campana(f, .5, .11) + .38 * campana(f, .76, .1);
const trazo = { fase: 0, x: 0, dato: [] };
function monitor(dt) {
    const c = $('sim-trazo'), w = c.clientWidth, h = c.clientHeight, k = Math.min(2, window.devicePixelRatio || 1), v = simVitales(st), paro = st.fin === 'paro';
    if (!w) return v;
    if (c.width !== Math.round(w * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); trazo.dato = []; trazo.x = 0; }
    const nuevos = Math.max(1, Math.round(dt * 70));
    for (let i = 0; i < nuevos; i++) {
        const a = trazo.fase;
        trazo.fase += dt / nuevos * v.fc / 60;
        if (!paro && a % 1 < .3 && trazo.fase % 1 >= .3) pitido(v.spo2);
        const f = trazo.fase % 1;
        // El QRS es más angosto que un píxel: se toma el pico de cada tramo para no perderlo
        let pico = 0;
        for (let q = 0; q < 8; q++) { const y = ondaEcg((a + (trazo.fase - a) * q / 8) % 1); if (Math.abs(y) > Math.abs(pico)) pico = y; }
        trazo.dato[Math.floor(trazo.x) % w] = paro ? [.02 * Math.sin(reloj * 3), 0] : [pico, ondaPulso(f) * Math.max(.18, (v.pas - 50) / 75)];
        trazo.x++;
    }
    const g = c.getContext('2d'), cab = Math.floor(trazo.x) % w;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, w, h);
    g.lineWidth = 1.8; g.lineJoin = 'round';
    [['#4ade80', 0, h * .5, h * .4], ['#38bdf8', 1, h * .95, h * .32]].forEach(([col, j, base, amp]) => {
        g.strokeStyle = col; g.beginPath();
        let sigue = false;
        for (let x = 0; x < w; x++) {
            const p = trazo.dato[x], hueco = (x - cab + w) % w < 10;
            if (!p || hueco) { sigue = false; continue; }
            const y = base - p[j] * amp;
            if (sigue) g.lineTo(x, y); else g.moveTo(x, y);
            sigue = true;
        }
        g.stroke();
    });
    const pon = (id, t, mal) => { const el = $(id); if (el.textContent !== t) el.textContent = t; el.classList.toggle('mal', mal); };
    pon('sim-fc', paro ? '0' : String(v.fc), paro || v.fc > 120);
    pon('sim-pa', paro ? '–/–' : `${v.pas}/${v.pad}`, paro || v.pas < 90);
    pon('sim-ox', paro ? '–' : `${v.spo2}%`, paro || v.spo2 < 90);
    pon('sim-fr', paro ? '0' : String(v.fr), paro || v.fr > 24);
    return v;
}

/* ---------- Cada cuadro ---------- */

function cuadro(ahora) {
    raf = requestAnimationFrame(cuadro);
    const dt = Math.min(.3, (ahora - antes) / 1000), caja = $('sim-escena'), w = caja.clientWidth, h = caja.clientHeight;
    antes = ahora;
    if (!w || !h || !st) return;
    reloj += dt;
    const jugando = st.modo !== 'portada' && !st.fin;
    if (st.modo !== 'portada') simTiempo(st, dt);
    if (st.fin === 'paro' && jugando && !ocupado) final();
    correrAnims(dt);
    const v = monitor(dt), t = st.tension, c = st.colapso;

    respira += dt * v.fr / 60 * Math.PI * 2;
    const s = st.fin === 'paro' ? 0 : Math.sin(respira), late = st.fin === 'paro' ? 0 : campana(trazo.fase % 1, .45, .12);
    E.cuerpo.scale.set(1 + .003 * s, 1, 1 + .01 * s);
    E.pulI.scale.set((1 - .16 * t) * (1 + .025 * s), 1 + .02 * s, 1 + .025 * s);
    E.pulD.scale.setScalar((1 - .56 * c) * (1 + .025 * s * (1 - c)));
    E.corazon.position.x = .12 + .24 * t; E.corazon.scale.set(.95 - .05 * late, 1.1 - .06 * late, .85 - .05 * late);
    E.traquea.position.x = .1 * t; E.traquea.rotation.z = .1 * t;
    E.venas.opacity = Math.max(0, t - .3) * 1.1;
    E.pulmonCorte.position.x = 2.15 + .02 * s;
    E.piel.color.setRGB(1 - .06 * t, 1 - .02 * t, 1 + .1 * t);
    if (E.frasco.visible) {
        const alto = .42 + .1 * s * (st.fin === 'bien' ? .8 : 1);
        E.columna.scale.y = alto; E.columna.position.y = .1 + alto / 2;
        E.burbujas.forEach((b, i) => { const u = (reloj * .9 + i / 7) % 1; b.visible = c > .1 && !!E.externo && !ocupado; b.position.set(.07 * Math.sin(i * 9 + reloj * 3), .1 + u * .36, .07 * Math.cos(i * 5)); });
    }

    const tam = E.ren.domElement, k = E.ren.getPixelRatio();
    if (tam.width !== Math.floor(w * k) || tam.height !== Math.floor(h * k)) E.ren.setSize(w, h, false);
    moverCamara(dt, w, h);
    E.cam.updateMatrixWorld();
    E.pac.updateMatrixWorld();
    ubicarMarcas(w, h);
    E.ren.render(E.esc, E.cam);
    aligerar(ahora);
}

/* Si el equipo va lento, baja la definición por pasos y por último quita las sombras. */
const ritmo = { t: 0, n: 0 };
function aligerar(ahora) {
    ritmo.n++;
    const s = (ahora - ritmo.t) / 1000;
    if (s < 2) return;
    if (s < 4 && ritmo.n / s < 24 && document.hasFocus()) {
        const k = E.ren.getPixelRatio();
        if (k > .8) E.ren.setPixelRatio(Math.max(.8, k - .5));
        else E.ren.shadowMap.autoUpdate = false;
    }
    ritmo.t = ahora; ritmo.n = 0;
}

/* Para pruebas desde la consola. */
export const depurar = () => ({ E, st, cam, usar, elegir, continuar, ocupado: () => ocupado, simHecho });
