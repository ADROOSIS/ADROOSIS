/*
 * Base común de los simuladores 3D: anatomía, piezas y un paciente acostado en su camilla.
 * El cuerpo se modela con funciones de distancia (SDF): no hay modelos ni texturas externas.
 * Ejes del paciente: +x su izquierda, +y la cabeza, +z adelante.
 */
import * as T from '../vendor/three/three.min.mjs';
export { T };

export const V = (x, y, z) => new T.Vector3(x, y, z);
export const mezcla = (a, b, u) => a + (b - a) * u;
export const suave = (u) => u * u * (3 - 2 * u);
export const GR = Math.PI / 180;

/* ---------- Anatomía como funciones de distancia ---------- */

export const elip = (x, y, z, cx, cy, cz, rx, ry, rz) => {
    const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k0 = Math.sqrt(a * a + b * b + c * c);
    if (k0 < 1e-5) return -Math.min(rx, ry, rz);
    return k0 * (k0 - 1) / Math.sqrt((a / rx) ** 2 + (b / ry) ** 2 + (c / rz) ** 2);
};
export const caps = (x, y, z, a, b, ra, rb) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
    const h = Math.max(0, Math.min(1, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)));
    return Math.hypot(px - dx * h, py - dy * h, pz - dz * h) - mezcla(ra, rb, h);
};
export const une = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
export const corta = (a, b, k) => -une(-a, -b, k);

export const sdTorax = (x, y, z) => une(elip(x, y, z, 0, .35, 0, 1, 1.18, .64), elip(x, y, z, 0, -.8, .02, .84, 1, .55), .35);
export const sdCuerpo = (x, y, z) => {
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
export const sdManta = (x, y, z) => {
    const ax = Math.abs(x);
    const d = une(elip(x, y, z, 0, -1.75, 0, 1.12, .95, .72), caps(ax, y, z, [.4, -2.1, 0], [.42, -4.3, -.1], .5, .4), .4);
    return corta(d, y + 1.08 + .05 * Math.sin(x * 5), .05);
};
export const sdPulmon = (lado) => (x, y, z) => {
    const m = lado * x;
    let d = corta(sdTorax(x, y, z) + .2, .13 - m, .12);
    d = corta(d, -elip(m, y, z, .42, -.8, 0, .8, .92, .75), .1);
    if (lado > 0) d = corta(d, -elip(x, y, z, .16, .18, .24, .4, .42, .34), .12);
    return d;
};
export const sdMano = (x, y, z) => {
    let d = une(elip(x, y, z, 0, -.12, 0, .1, .15, .045), elip(x, y, z, 0, 0, 0, .075, .1, .06), .06);
    for (let i = 0; i < 4; i++) d = une(d, caps(x, y, z, [-.07 + i * .046, -.2, 0], [-.085 + i * .056, -.4 - .03 * (i === 1 || i === 2), .05], .026, .02), .02);
    return une(d, caps(x, y, z, [.07, -.06, .01], [.16, -.2, .06], .034, .024), .04);
};
export const gradiente = (f, p) => {
    const e = .004, { x, y, z } = p;
    return V(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize();
};

/* Malla de una SDF (surface nets). color(x, y, z) devuelve [r, g, b]. */
export function malla(f, [x0, y0, z0], [x1, y1, z1], h, color) {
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
export function enPiel(y, ang, lado = -1, f = sdCuerpo) {
    const dx = lado * Math.sin(ang * GR), dz = -Math.cos(ang * GR);
    let r = 2.2;
    for (let i = 0; i < 80; i++) { const d = f(dx * r, y, dz * r); if (d < .001) break; r -= d * .8; }
    return V(dx * r, y, dz * r);
}
export const yCostilla = (i, ang) => 1.38 - .18 * i - (.1 + .05 * i) * (1 - Math.cos(ang * GR)) / 2;
export const yEspacio = (i, ang) => (yCostilla(i, ang) + yCostilla(i + 1, ang)) / 2;
export const sitio = (esp, ang) => { const p = enPiel(yEspacio(esp, ang), ang); return { p, n: gradiente(sdCuerpo, p) }; };

/* ---------- Materiales y piezas ---------- */

export const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .6, ...o });
export const METAL = mat(0xc9d1d9, { metalness: .85, roughness: .32 });
export const pieza = (geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; return o; };
export const grupo = (...h) => { const g = new T.Group(); g.add(...h); return g; };
/* Cilindro a lo largo de z, entre z0 y z1. */
export const barra = (r0, r1, z0, z1, m, seg = 16) => { const c = pieza(new T.CylinderGeometry(r1, r0, z1 - z0, seg), m, 0, 0, (z0 + z1) / 2); c.rotation.x = Math.PI / 2; return c; };
export const tuboPor = (pts, r, m, seg = 40) => pieza(new T.TubeGeometry(new T.CatmullRomCurve3(pts), seg, r, 10), m);

/* Parche pegado a la piel. borde(u, v) da [altura, ángulo] con u y v entre 0 y 1. */
export function parche(borde, sep, m, n = 16) {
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
/* ---------- Paciente en la camilla ---------- */

let geoCuerpo = null; // tarda cerca de un segundo: se calcula una vez y cada caso lo pinta a su manera
function pintado(tono) {
    geoCuerpo = geoCuerpo || malla(sdCuerpo, [-1.45, -1.55, -.85], [1.75, 2.95, .85], .048);
    const g = geoCuerpo.clone(), p = g.attributes.position.array, c = new Float32Array(p.length);
    for (let i = 0; i < p.length; i += 3) c.set(tono(p[i], p[i + 1], p[i + 2]), i);
    g.setAttribute('color', new T.BufferAttribute(c, 3));
    return g;
}

/* Luces, piso y un grupo vacío para el paciente */
export function crearSala() {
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

    const pac = new T.Group();
    esc.add(pac);
    const aire = Array.from({ length: 16 }, () => { const o = pieza(new T.SphereGeometry(.04, 8, 6), mat(0xffffff, { transparent: true, opacity: 0, depthWrite: false, emissive: 0x9fd8ea, emissiveIntensity: .5 })); o.castShadow = false; o.visible = false; esc.add(o); return o; });
    return { esc, cam, pac, aire };
}
export const plasticoClaro = () => mat(0xcfeef5, { transparent: true, opacity: .42, roughness: .1, depthWrite: false });

export function crearMundo({ raspones = false } = {}) {
    const { esc, cam, pac, aire } = crearSala();
    const piel = mat(0xffffff, { vertexColors: true, roughness: .58 });
    const pelo = [.05, .035, .03], base = [.6, .335, .21];
    const tono = (x, y, z) => {
        if (y > 2.02 && elip(x, y, z, 0, 2.42, -.06, .44, .46, .47) < .05 && z < .42 - (2.8 - y) * .75) return pelo;
        const raspon = raspones && x < -.35 && z > .1 ? Math.max(0, 1 - Math.hypot(x + .78, (y + .12) * 1.4) / .3) * (.5 + .5 * Math.sin(x * 60 + Math.sin(y * 45) * 2)) : 0;
        const v = 1 + .05 * Math.sin(x * 9) * Math.cos(y * 7);
        return [mezcla(base[0] * v, .5, raspon), mezcla(base[1] * v, .09, raspon), mezcla(base[2] * v, .07, raspon)];
    };
    const cuerpo = pieza(pintado(tono), piel);
    cuerpo.receiveShadow = true;
    const manta = pieza(malla(sdManta, [-1.35, -4.8, -.95], [1.35, -.9, .95], .075), mat(0x2f7f86, { roughness: .9 }));
    manta.receiveShadow = true;
    const almohada = pieza(new T.CapsuleGeometry(.24, .9, 6, 16).rotateZ(Math.PI / 2), mat(0xf5f9fa, { roughness: .95 }), 0, 2.25, -.55), cama = grupo(pieza(new T.BoxGeometry(3.9, 8, .3), mat(0xdbe7ea, { roughness: .9 }), 0, -.8, -.86), pieza(new T.BoxGeometry(4.1, 8.2, .1), mat(0x7b8b93, { metalness: .4 }), 0, -.8, -1.06), almohada);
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
    const discos = new T.Group(), cara = new T.Group(); // cara: lo que acompaña a la cabeza si se mueve
    pac.add(discos, cara);
    const disco = (x, y, a, c) => { const m = pieza(new T.SphereGeometry(a, 16, 12), mat(c, { roughness: .7 })); m.position.copy(enCara(x, y)); m.scale.z = .22; m.quaternion.setFromUnitVectors(V(0, 0, 1), gradiente(sdCuerpo, m.position)); discos.add(m); };
    /* Cejas y párpados cerrados */
    disco(-.52, .4, .05, 0x8a5138); disco(.52, .4, .05, 0x8a5138); disco(0, -1, .035, 0x5e3020);
    for (const l of [-1, 1]) {
        cara.add(tuboPor([.07, .13, .19, .25].map((x, i) => enCara(l * x, 2.39 + [0, .02, .02, -.01][i])), .017, mat(0x1c1210), 14));
        cara.add(tuboPor([.08, .13, .18, .23].map((x, i) => enCara(l * x, 2.29 - [0, .018, .018, 0][i])), .008, mat(0x3a1f18), 14));
    }
    hombro.add(codo);
    pac.add(hombro);

    /* Mascarilla de oxígeno */
    const plastico = plasticoClaro();
    const mascara = pieza(new T.SphereGeometry(.25, 24, 18), plastico, 0, 2.07, .4); mascara.scale.set(.95, 1.05, .8);
    const bolsa = pieza(new T.SphereGeometry(.2, 20, 14), plastico, 0, 1.68, .62); bolsa.scale.set(.75, 1.2, .45);
    cara.add(mascara, bolsa);

    /* 0: brazo al lado. 1: detrás de la cabeza. */
    const brazo = (u) => {
        hombro.rotation.set(mezcla(0, .35, u), 0, mezcla(-.2, -2.5, u));
        codo.rotation.set(mezcla(-.25, 0, u), 0, mezcla(0, -1.95, u));
    };
    brazo(0);
    return { esc, cam, pac, piel, pielBrazo, cuerpo, codo, cama, manta, almohada, cara, discos, mascara, bolsa, plastico, enCara, brazo, aire };
}

/* Costillas, clavículas y esternón, para ver el tórax por dentro */
export function costillas(hueso) {
    const g = new T.Group();
    for (const lado of [-1, 1]) {
        for (let i = 1; i <= 10; i++) {
            const pts = [], fin = i <= 7 ? 172 - (i > 5 ? (i - 5) * 6 : 0) : 150 - (i - 8) * 14;
            for (let a = 8; a <= fin; a += 9) { const p = enPiel(yCostilla(i, a), a, lado, sdTorax); p.multiply(V(.87, 1, .84)); pts.push(p); }
            const c = tuboPor(pts, .042, hueso, 36);
            g.add(c);
        }
        g.add(tuboPor([V(lado * .1, 1.17, .36), V(lado * .45, 1.27, .28), V(lado * .95, 1.18, -.02)], .045, hueso, 20));
    }
    const esternon = pieza(new T.CapsuleGeometry(.08, .75, 6, 12), hueso, 0, .72, .5); esternon.scale.z = .45; esternon.rotation.x = -.12;
    g.add(esternon);
    return g;
}

/* Desfibrilador en su carro y sus parches */
export function desfibrilador(pac) {
    /* Parches: bajo la clavícula derecha y bajo la axila izquierda */
    const gel = mat(0xf1f5f9, { roughness: .6, side: T.DoubleSide, emissive: 0x8fd3ff, emissiveIntensity: 0 });
    const parA = parche((u, v) => [.72 + v * .42, 128 + u * 30, -1], .02, gel), parB = parche((u, v) => [-.05 + v * .48, 88 + u * 36], .02, gel);
    parB.scale.x = -1; // se calcula a la derecha, donde el brazo no estorba, y se refleja
    const parches = grupo(parA, parB);
    parches.children.forEach((p) => { p.castShadow = false; });

    /* Desfibrilador en su carro, a la izquierda del paciente */
    const equipo = new T.Group(), gris = mat(0x334155, { roughness: .6 }), claro = mat(0xe2e8f0, { roughness: .55 });
    equipo.position.set(2.75, 1.05, .15); equipo.rotation.z = -.72;
    const onda = (f) => tuboPor(Array.from({ length: 90 }, (_, i) => V(-.52 + i * 1.04 / 89, -.42, 1.02 + f(i / 89))), .012, new T.MeshBasicMaterial({ color: 0x4ade80 }), 260);
    const qrs = (u, x) => .2 * Math.exp(-(((u - x) / .022) ** 2)) + .05 * Math.exp(-(((u - x - .09) / .035) ** 2));
    const lineaFv = onda((u) => .055 * (Math.sin(u * 44) + .7 * Math.sin(u * 63 + 1) + .5 * Math.sin(u * 29))), lineaQrs = onda((u) => qrs(u, .18) + qrs(u, .5) + qrs(u, .82) - .06);
    const luz = pieza(new T.CylinderGeometry(.075, .075, .05, 20), mat(0xf97316, { emissive: 0xf97316, emissiveIntensity: .3 }), .5, -.42, .62);
    const caja = (w, d, h, mt, x, y, z) => pieza(new T.BoxGeometry(w, d, h), mt, x, y, z);
    equipo.add(caja(1.5, .8, 1.1, claro, 0, 0, .9), caja(1.2, .04, .62, mat(0x04121a, { roughness: .3 }), 0, -.4, 1.05), caja(1.6, .95, .12, gris, 0, 0, .28), caja(.18, .18, 2.9, gris, 0, 0, -1.2), caja(1.1, .7, .12, gris, 0, 0, -2.6),
        caja(.16, .05, .1, mat(0x22c55e), -.45, -.42, .62), caja(.16, .05, .1, mat(0xfacc15), 0, -.42, .62), luz, lineaFv, lineaQrs, tuboPor([V(-.55, 0, 1.45), V(-.45, 0, 1.68), V(.45, 0, 1.68), V(.55, 0, 1.45)], .05, gris));
    pac.add(equipo);
    const pA = enPiel(.95, 142, -1), pB = enPiel(.2, 116).multiply(V(-1, 1, 1)), sale = V(2.15, .75, .75), cable = mat(0x94a3b8, { roughness: .6 });
    parches.add(tuboPor([pA.clone().add(V(0, 0, .03)), V(-.2, 1.12, .82), V(.55, 1.22, .72), V(1.3, 1.25, .62), sale], .018, cable, 60), tuboPor([pB.clone().add(V(.03, 0, 0)), V(1.15, .4, .62), V(1.6, .5, .6), sale], .018, cable, 50));
    pac.add(parches);
    return { equipo, parches, gel, lineaFv, lineaQrs, luz };
}

/* Catéter en el antebrazo izquierdo. Devuelve el sitio, para apuntarle la jeringa. */
export function cateter(pac, plastico) {
    const vena = (() => { let z = 1; const x = 1.42, y = -.62; for (let i = 0; i < 60; i++) { const d = sdCuerpo(x, y, z); if (d < .001) break; z -= d * .8; } const p = V(x, y, z); return { p, n: gradiente(sdCuerpo, p) }; })();
    const cat = grupo(barra(.03, .035, .01, .12, mat(0xf472b6, { roughness: .4 })), barra(.02, .02, .12, .17, plastico));
    cat.position.copy(vena.p); cat.quaternion.setFromUnitVectors(V(0, 0, 1), vena.n);
    const parchePuesto = pieza(new T.SphereGeometry(.12, 20, 12), mat(0xffffff, { transparent: true, opacity: .6, roughness: .4 })); parchePuesto.scale.set(1, 1.3, .12);
    parchePuesto.position.copy(vena.p); parchePuesto.quaternion.copy(cat.quaternion);
    pac.add(cat, parchePuesto);
    return vena;
}
export const jeringa = (plastico, color) => grupo(barra(.012, .02, 0, .1, METAL), barra(.03, .07, .1, .16, plastico), barra(.07, .07, .16, .62, mat(0xe2f3fb, { transparent: true, opacity: .6 })), barra(.06, .06, .18, .48, mat(color, { transparent: true, opacity: .85 })), barra(.02, .02, .48, .84, plastico), barra(.075, .075, .82, .85, plastico));

/* Antebrazo y manga de quien reanima, entre dos puntos */
export function brazoDe(a, b, guante, tela) {
    const c = a.clone().lerp(b, .5), d = pieza(new T.CylinderGeometry(.13, .085, a.distanceTo(c), 18), guante), e = pieza(new T.CylinderGeometry(.2, .165, c.distanceTo(b), 18), tela), q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
    d.position.copy(a).lerp(c, .5); e.position.copy(c).lerp(b, .5);
    d.quaternion.copy(q); e.quaternion.copy(q);
    return grupo(d, e);
}

/* Manos con guante y su brazo. dedos: hacia dónde apuntan; palma: hacia dónde mira la palma; brazo: el codo, en los ejes de la mano. */
export function manosDe(guante, tela, escala) {
    const g0 = malla(sdMano, [-.2, -.5, -.12], [.24, .1, .12], .018);
    return (p, dedos, palma, brazo) => {
        const g = grupo(pieza(g0, guante), brazoDe(V(0, .05, 0), brazo, guante, tela)), Y = V(...dedos).normalize().negate(), Z = V(...palma), X = V().crossVectors(Y, Z).normalize();
        Z.crossVectors(X, Y);
        g.quaternion.setFromRotationMatrix(g.matrix.makeBasis(X, Y, Z));
        g.position.set(...p); g.scale.setScalar(escala);
        return g;
    };
}

/* Bata de hospital: cubre el pecho. */
export function ponerBata(m) {
    m.discos.visible = false;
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
    return bata;
}

/* ---------- Bomba de infusión y bolsa de orina ---------- */

/* Número digital de siete segmentos. La versión recortada de three.js no trae texturas para escribir texto. */
const SEGMENTOS = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgcde', 'abc', 'abcdefg', 'abcfgd'];
export function numero(cifras, alto) {
    const m = new T.MeshBasicMaterial({ color: 0x4ade80 }), w = alto * .5, l = alto / 2, g = new T.Group();
    const sitios = { a: [0, l, 1], g: [0, 0, 1], d: [0, -l, 1], f: [-w / 2, l / 2], b: [w / 2, l / 2], e: [-w / 2, -l / 2], c: [w / 2, -l / 2] };
    const digitos = Array.from({ length: cifras }, (_, i) => Object.fromEntries(Object.entries(sitios).map(([k, [x, y, tumbado]]) => {
        const o = pieza(new T.BoxGeometry(...(tumbado ? [w * .8, alto * .11, .01] : [alto * .11, l * .84, .01])), m, x + (i - (cifras - 1) / 2) * alto * .8, y, 0);
        o.castShadow = false; g.add(o);
        return [k, o];
    })));
    g.pon = (n, color) => { m.color.set(color); const t = String(n).padStart(cifras); digitos.forEach((d, i) => { for (const k in d) d[k].visible = t[i] !== ' ' && SEGMENTOS[t[i]].includes(k); }); };
    return g;
}

export function crearBomba() {
    const zona = new T.Group(), gris = mat(0x334155, { roughness: .55 }), plastico = mat(0xe2f3fb, { transparent: true, opacity: .3, roughness: .1, depthWrite: false }), claro = mat(0xbfe6f5, { transparent: true, opacity: .8, roughness: .15 });
    const bolsa = pieza(new T.CapsuleGeometry(.62, .85, 8, 26), plastico, 0, 3.05, 0), liquido = pieza(new T.CapsuleGeometry(.55, .8, 8, 26), claro, 0, 3.0, 0);
    bolsa.scale.z = liquido.scale.z = .42;
    const poste = pieza(new T.CylinderGeometry(.05, .05, 7.6, 14), METAL, 0, .9, -.55), gancho = tuboPor([V(0, 4.65, -.55), V(0, 4.6, -.2), V(0, 4.15, 0)], .04, METAL, 16);
    const camara = pieza(new T.CylinderGeometry(.1, .1, .42, 18), plastico, 0, 1.62, .1), gota = pieza(new T.SphereGeometry(.045, 10, 8), mat(0x7dd3fc, { emissive: 0x38bdf8, emissiveIntensity: .7 }));
    const tubo = mat(0xd8eef7, { roughness: .3 }), linea = grupo(tuboPor([V(0, 2.05, 0), V(0, 1.83, .1)], .03, tubo, 8), tuboPor([V(0, 1.42, .1), V(.02, 1.2, .12), V(0, .95, .1)], .03, tubo, 12), tuboPor([V(0, -.62, .1), V(-.2, -1.1, .25), V(-.8, -1.4, .4), V(-2.2, -1.5, .5)], .03, tubo, 30));
    const caja = pieza(new T.BoxGeometry(2.1, 1.5, .75), gris, 0, .16, 0), marco = pieza(new T.BoxGeometry(1.76, .92, .04), mat(0x0f172a), 0, .32, .38), letras = numero(3, .56), luz = pieza(new T.SphereGeometry(.07, 16, 12), mat(0x22c55e, { emissive: 0x22c55e, emissiveIntensity: .8 }), .78, -.38, .39);
    letras.position.set(0, .32, .405);
    zona.add(poste, gancho, liquido, bolsa, camara, gota, linea, caja, marco, letras, luz);
    [0x64748b, 0x64748b, 0xdc2626].forEach((c, i) => zona.add(pieza(new T.BoxGeometry(.3, .16, .08), mat(c, { roughness: .5 }), -.7 + i * .44, -.38, .39)));
    return { zona, claro, letras, gota, luz };
}

export function crearOrina() {
    const zona = new T.Group(), claro = mat(0xe2f3fb, { transparent: true, opacity: .28, roughness: .1, depthWrite: false }), medidor = pieza(new T.BoxGeometry(1.5, 2.7, .7), claro), orina = pieza(new T.BoxGeometry(1.38, 1, .58), mat(0xc98a12, { transparent: true, opacity: .88, roughness: .2, emissive: 0x6b4500, emissiveIntensity: .35 })), letras = numero(2, .42), fondo = pieza(new T.BoxGeometry(1, .72, .06), mat(0x04121a), 0, -1.85, .31);
    medidor.renderOrder = 2;
    const marca = new T.MeshBasicMaterial({ color: 0xe2f3f5 });
    for (const ml of [10, 20, 30, 40, 50]) { const m = pieza(new T.BoxGeometry(ml === 30 ? 1.5 : .5, ml === 30 ? .035 : .02, .01), ml === 30 ? new T.MeshBasicMaterial({ color: 0xfacc15 }) : marca, ml === 30 ? 0 : -.5, -1.3 + ml * .05, .36), n = numero(2, .13); m.castShadow = false; n.pon(ml, ml === 30 ? 0xfacc15 : 0xe2f3f5); n.position.set(-1.0, -1.3 + ml * .05, .36); zona.add(m, n); }
    letras.position.set(0, -1.85, .36);
    zona.add(orina, medidor, fondo, letras, pieza(new T.BoxGeometry(1.7, .16, .8), mat(0x94a3b8), 0, 1.42, 0), tuboPor([V(0, 1.45, 0), V(.1, 2.1, .1), V(.9, 2.8, 0), V(2.4, 3.0, -.2)], .07, mat(0xf2d98b, { roughness: .4 }), 40));
    zona.position.set(160, 0, 0);
    return { orina: zona, chorro: orina, cuenta: letras };
}

/* ---------- Vía aérea ---------- */

/* Vaso del nebulizador, bajo la mascarilla */
export function crearVaso(plastico) {
    const vaso = grupo(pieza(new T.CylinderGeometry(.09, .06, .26, 20), plastico, 0, 0, 0), pieza(new T.CylinderGeometry(.075, .055, .1, 20), mat(0x7dd3fc, { transparent: true, opacity: .8 }), 0, -.07, 0), tuboPor([V(0, -.13, 0), V(.05, -.4, .05), V(.5, -.7, .1), V(1.3, -.6, -.2)], .018, plastico, 30));
    vaso.position.set(0, 1.76, .62);
    return vaso;
}

/* Tubo en la boca con su bolsa, el capnógrafo y la cinta que lo sujeta */
export function crearVia(enCara) {
    const claro = mat(0xf4f8f6, { roughness: .3 });
    const via = new T.Group(); via.position.copy(enCara(0, 2.075));
    via.add(barra(.042, .042, -.08, .52, mat(0xeaf3f0, { transparent: true, opacity: .85, roughness: .25 })), barra(.055, .055, .5, .62, claro), pieza(new T.SphereGeometry(.075, 16, 12), claro, 0, 0, .68), pieza(new T.CylinderGeometry(.05, .06, .26, 16).rotateZ(Math.PI / 2), claro, -.17, 0, .7),
        pieza(new T.BoxGeometry(.15, .15, .13), mat(0xfacc15, { roughness: .4 }), 0, 0, .56), tuboPor([V(0, .07, .56), V(.12, .4, .62), V(.5, .75, .3), V(1.1, 1.0, -.3)], .012, mat(0xfacc15), 40));
    const bvm = pieza(new T.CapsuleGeometry(.2, .32, 10, 24).rotateZ(Math.PI / 2), mat(0x3b82c4, { transparent: true, opacity: .85, roughness: .35 }), -.62, 0, .74), sujeta = tuboPor([-.24, -.12, 0, .12, .24].map((x) => enCara(x, 2.12).add(V(0, 0, .012))), .018, mat(0xdbe7ea, { roughness: .95 }), 40);
    bvm.castShadow = false; via.add(bvm); // su sombra tapaba la cara
    return { via, bvm, sujeta };
}

/* ---------- Bronquio por dentro: anillos hacia el fondo ---------- */

export function crearBronquio() {
    const azar = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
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

/* El músculo aprieta y la pared se hincha: cierre va de 0 a 1 */
export function moverBronquio(E, cierre, s, dt) {
    const paso = mezcla(1.35, .1, cierre) + .05 * s * (1 - cierre); // radio por donde pasa el aire
    const grueso = mezcla(.27, .52, cierre);
    E.mucosa.forEach((o, i) => { const g = grueso + .03 * Math.sin(i * 1.9), k = (paso + g) / 1.22; o.scale.set(k, k * (1 - .06 * cierre * Math.sin(i * 2.3)), g / .46); });
    E.musculo.forEach((o) => { o.scale.setScalar((paso + 2 * grueso + .1) / 1.72); });
    E.moco.forEach((o) => { const r = paso + .04; o.position.set(Math.cos(o.userData.a) * r, Math.sin(o.userData.a) * r, o.userData.z); o.scale.setScalar(mezcla(.55, 1, cierre)); });
    E.viaje += dt * mezcla(1.7, .35, cierre) * (s >= 0 ? -1 : 1);
    E.soplo.forEach((o, i) => { const f = ((E.viaje + i / 18) % 1 + 1) % 1, r = o.userData.r * paso * .85; o.position.set(Math.cos(o.userData.a) * r, Math.sin(o.userData.a) * r, 1.6 - 5.4 * f); o.visible = i < mezcla(18, 5, cierre); });
}

/* ---------- Dibujo de los cortes ---------- */

export const puntosDe = (pts, cerrada, n) => new T.CatmullRomCurve3(pts.map(([x, y]) => V(x, y, 0)), cerrada, 'centripetal').getPoints(n);
/* Placa con una silueta: z es la cara que se ve. */
export function placa(pts, m, z, grosor = .01) {
    const g = new T.ExtrudeGeometry(new T.Shape(pts.map((p) => new T.Vector2(p.x, p.y))), { depth: grosor, bevelEnabled: false, curveSegments: 1 });
    const o = pieza(g, m, 0, 0, z - grosor);
    o.castShadow = false; o.receiveShadow = true;
    return o;
}
/* Cinta de ancho variable: [x, y, ancho] */
export function cinta(pts, m, z, grosor = .01) {
    const eje = puntosDe(pts, false, 60), a = [], b = [];
    eje.forEach((p, i) => {
        const q = eje[Math.min(60, i + 1)], r = eje[Math.max(0, i - 1)], d = V(q.x - r.x, q.y - r.y, 0).normalize();
        const k = i / 60 * (pts.length - 1), j = Math.min(pts.length - 2, Math.floor(k)), w = mezcla(pts[j][2], pts[j + 1][2], k - j) / 2;
        a.push(V(p.x - d.y * w, p.y + d.x * w, 0)); b.push(V(p.x + d.y * w, p.y - d.x * w, 0));
    });
    return placa([...a, ...b.reverse()], m, z, grosor);
}
export const encoge = (pts, k) => pts.map((p, i) => { const q = pts[(i + 1) % pts.length], r = pts[(i - 1 + pts.length) % pts.length], d = V(q.x - r.x, q.y - r.y, 0).normalize(); return V(p.x + d.y * k, p.y - d.x * k, 0); });
export const ovalo = (x, y, rx, ry, m, z, giro = 0) => { const o = pieza(new T.SphereGeometry(1, 28, 18), m, x, y, z); o.scale.set(rx, ry, .03); o.rotation.z = giro; o.castShadow = false; return o; };
