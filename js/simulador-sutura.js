/*
 * Escena 3D del simulador de sutura: un antebrazo derecho con la palma hacia arriba. La herida es una malla aparte que se cierra con cada punto.
 * Los pasos y el paciente simulado están en js/simulador-datos.js; la ventana, en js/simulador-3d.js.
 * Ejes del brazo: +x el pulgar, +y los dedos, +z la palma. Una unidad son unos 4 cm.
 */
import { T, V, mezcla, suave, elip, caps, une, corta, gradiente, malla, mat, METAL, pieza, grupo, barra, tuboPor, crearSala, plasticoClaro, jeringa, manosDe, placa } from './simulador-cuerpo.js';
import { anima, apuntar, entraSale, soltar } from './simulador-3d.js';

let E = null;
const ACERO = mat(0xd3dbe2, { metalness: .3, roughness: .28 });

const YH = -2.4, L = .625, W = .2, MORDIDA = .175, PASO = .172; // herida de 5 cm; cada punto entra a 7 mm del borde
const VISTAS = {
    general: { t: [.1, -1.2, 0], d: [.3, -.55, 1], r: 20, eje: 1 },
    mano: { t: [.25, 1.3, -.2], d: [.55, -.35, 1], r: 11.5, eje: 1 },
    herida: { t: [0, YH + .1, .3], d: [.25, -.5, 1], r: 6.4, eje: 1 },
    fondo: { t: [0, YH, .35], d: [.12, -.35, 1], r: 3.5, eje: 1 },
    radio: { t: [0, 0, 0], d: [0, 0, 1], r: 9.4, eje: 0, zona: 'radio' },
    corte: { t: [0, -.35, 0], d: [0, .05, 1], r: 6.6, eje: 0, zona: 'corte' },
    hombro: { t: [.1, .1, 0], d: [.25, .1, 1], r: 9, eje: 0, zona: 'hombro' }
};
const ROTULOS = { radio: [['Radio', 1.05, .9], ['Cúbito', -1.0, .9]], corte: [['Epidermis', -2.0, .02], ['Dermis', -2.0, -.36], ['Grasa', -2.0, -1.05], ['Músculo', -2.0, -1.95]] };

/* ---------- Brazo ---------- */

const DEDOS = [[.66, 2.15, 1.72, .2], [.24, 2.3, 1.95, .205], [-.2, 2.2, 1.8, .195], [-.6, 1.95, 1.4, .17]]; // x, nudillo, largo y grosor
const sdBrazo = (x, y, z) => {
    let d = caps(x * .78, y, z, [0, -6.4, 0], [0, .1, -.42], 1.02, .5);
    d = une(d, elip(x, y, z, .5, -4.7, .1, .78, 1.7, .82), .3); // vientres musculares
    d = une(d, elip(x, y, z, -.5, -4.4, .05, .72, 1.8, .8), .3);
    if (y < -.6) return d;
    d = une(d, elip(x, y, z, .02, 1.15, -.5, .96, 1.3, .36), .35);
    d = une(d, elip(x, y, z, .6, .8, -.28, .42, .8, .36), .2); // eminencias tenar e hipotenar
    d = une(d, elip(x, y, z, -.62, .75, -.32, .32, .85, .32), .2);
    for (const [a, k, l, r] of DEDOS) {
        const m = [a * 1.13, k + l * .48, -.4], f = [a * 1.2, k + l, -.24];
        d = une(d, Math.min(caps(x, y, z, [a, k - .5, -.5], m, r * 1.08, r), caps(x, y, z, m, f, r, r * .84)), .1);
    }
    return une(d, une(caps(x, y, z, [.72, .5, -.35], [1.3, 1.5, -.2], .32, .23), caps(x, y, z, [1.3, 1.5, -.2], [1.62, 2.4, -.08], .23, .19), .08), .2);
};
const enFrente = (f, x, y) => { let z = 2.2; for (let i = 0; i < 90; i++) { const d = f(x, y, z); if (d < .0005) break; z -= d * .8; } const p = V(x, y, z); return { p, n: gradiente(f, p) }; };
const piel = (x, y, z) => {
    const v = 1 + .045 * Math.sin(x * 5 + 1) * Math.cos(y * 3.1), palma = suave(Math.max(0, Math.min(1, (y - .1) / .9))) * suave(Math.max(0, Math.min(1, (z + .75) / .4))), yema = Math.max(0, Math.min(1, (y - 3.1) / .6)) * .5;
    const linea = (d) => Math.max(0, 1 - Math.abs(d) / .05), pliegue = palma && y < 2.2 ? Math.max(linea(y - 1.75 - .25 * Math.sin(x * 1.6 + .6)), linea(y - 1.4 + .22 * x), linea(Math.hypot(x - .85, y - .55) - .78)) * (y < 1.95 ? 1 : 0) : 0, muneca = Math.max(linea(y - .02), linea(y - .16));
    const o = 1 - .22 * Math.max(pliegue, muneca);
    return [mezcla(.6, .68, palma + yema * .3) * v * o, mezcla(.335, .38, palma) * v * o * (1 - yema * .15), mezcla(.21, .27, palma) * v * o * (1 - yema * .1)];
};

/* ---------- Herida ---------- */

/* Piel alrededor de la herida: dos solapas que se abren, más la pared de dermis y grasa. */
function crearHerida(material) {
    const N = 22, M = 72, AN = .6, LA = 1.05, X = 60, z0 = [], n0 = [];
    for (let j = 0; j <= M; j++) for (let i = 0; i <= X; i++) { const s = enFrente(sdBrazo, mezcla(-1.1, 1.1, i / X), YH + mezcla(-LA, LA, j / M)); z0.push(s.p.z); n0.push(s.n); }
    const en = (x, j) => { const u = Math.max(0, Math.min(X - 1e-4, (x + 1.1) / 2.2 * X)), i = Math.floor(u), k = j * (X + 1) + i; return [mezcla(z0[k], z0[k + 1], u - i), n0[u - i < .5 ? k : k + 1]]; };
    const e = { abre: 1, habon: 0, k: Array(7).fill(0) }, PARED = [[0, [.62, .3, .24]], [.07, [.78, .5, .42]], [.13, [.8, .56, .26]], [.24, [.8, .5, .16]], [.34, [.42, .06, .06]]];
    const ys = (i) => YH + (i - 3) * PASO, fila = (j) => YH + mezcla(-LA, LA, j / M);
    const ancho = (y) => { const u = (y - YH) / L; let w = Math.abs(u) < 1 ? W * Math.sqrt(1 - u * u) * e.abre : 0; e.k.forEach((k, i) => { w *= 1 - k * Math.exp(-(((y - ys(i)) / .15) ** 2)); }); return w; };
    const tenso = (y) => Math.min(1, e.k.reduce((s, k, i) => s + k * Math.exp(-(((y - ys(i)) / .1) ** 2)), 0));
    const hecha = (cols, filas) => { const g = new T.BufferGeometry(), n = cols * filas * 2, ind = []; for (const q of ['position', 'normal', 'color']) g.setAttribute(q, new T.BufferAttribute(new Float32Array(n * 3), 3)); for (let l = 0; l < 2; l++) for (let j = 0; j < filas - 1; j++) for (let i = 0; i < cols - 1; i++) { const a = l * cols * filas + j * cols + i, b = a + 1, c = a + cols, d = c + 1; if (l) ind.push(a, b, d, a, d, c); else ind.push(a, d, b, a, c, d); } g.setIndex(ind); return g; };
    const g = hecha(N + 1, M + 1), w = hecha(PARED.length, M + 1), p = g.attributes.position, c = g.attributes.color, q = w.attributes.position, h = w.attributes.color, v = V();
    const pinta = () => {
        for (let l = 0; l < 2; l++) for (let j = 0; j <= M; j++) {
            const s = l ? 1 : -1, y = fila(j), a = ancho(y), te = tenso(y), dentro = Math.max(0, 1 - ((y - YH) / (L + .16)) ** 2);
            for (let i = 0; i <= N; i++) {
                const t = (i / N) ** 1.5, x = s * (t * AN + a * (1 - t) ** 2), k = l * (N + 1) * (M + 1) + j * (N + 1) + i, z = en(x, j)[0];
                p.setXYZ(k, x, y, z + .01 + .035 * te * Math.exp(-((t / .1) ** 2)) + .07 * e.habon * dentro * Math.exp(-(((t - .22) / .2) ** 2)));
                const col = piel(x, y, z), roja = dentro * Math.exp(-((t / .12) ** 2)) * .45, palida = e.habon * dentro * Math.exp(-(((t - .22) / .22) ** 2)) * .25;
                c.setXYZ(k, mezcla(mezcla(col[0], .72, roja), .8, palida), mezcla(mezcla(col[1], .2, roja), .56, palida), mezcla(mezcla(col[2], .16, roja), .45, palida));
            }
            PARED.forEach(([f, col], i) => {
                const k = l * PARED.length * (M + 1) + j * PARED.length + i, onda = .012 * Math.sin(y * 60 + i * 2 + l);
                q.setXYZ(k, s * (a + (i ? onda * (a / W) : 0)), y, en(s * a, j)[0] + .01 + (i ? 0 : .035 * te) - f);
                h.setXYZ(k, ...col);
            });
        }
        for (const o of [g, w]) { for (const n of ['position', 'color']) o.attributes[n].needsUpdate = true; o.computeVertexNormals(); }
        /* En la orilla exterior la normal es la del brazo: no se ve la unión */
        const nn = g.attributes.normal;
        for (let l = 0; l < 2; l++) for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
            const k = l * (N + 1) * (M + 1) + j * (N + 1) + i, t = i / N, orilla = Math.max(suave(Math.max(0, Math.min(1, (t - .55) / .35))), Math.abs((fila(j) - YH) / LA) > .9 ? 1 : 0);
            v.fromBufferAttribute(nn, k).lerp(en(p.getX(k), j)[1], orilla).normalize(); nn.setXYZ(k, v.x, v.y, v.z);
        }
        g.computeBoundingSphere(); w.computeBoundingSphere();
    };
    pinta();
    const solapas = pieza(g, material), pared = pieza(w, mat(0xffffff, { vertexColors: true, roughness: .4, side: T.DoubleSide, emissive: 0x7a2a18, emissiveIntensity: .45 }));
    solapas.receiveShadow = pared.receiveShadow = true; solapas.castShadow = pared.castShadow = false;
    const alto = (x, y) => en(x, Math.max(0, Math.min(M, Math.round((y - YH + LA) / (2 * LA) * M))))[0] + .01;
    return { g: grupo(solapas, pared), e, pinta, ys, alto };
}

/* Un punto simple: asa sobre la piel, nudo a un lado y dos cabos. */
function crearPunto(H, i, hilo) {
    const g = new T.Group(), y = H.ys(i), nx = MORDIDA * .82;
    const asa = tuboPor([V(0, 0, 0), V(0, .1, 0)], .011, hilo, 22);
    const z = H.alto(nx, y), nudo = grupo(...[0, 1, 2].map((k) => { const o = pieza(new T.TorusGeometry(.022, .011, 8, 16), hilo, nx, y, z + .02 + k * .014); o.rotation.set(1.2 * (k % 2 ? 1 : -1), .3, 0); return o; }),
        tuboPor([V(nx, y, z + .04), V(nx + .07, y + .05, z + .09), V(nx + .2, y + .08, z + .06)], .009, hilo, 12), tuboPor([V(nx, y, z + .04), V(nx + .08, y - .03, z + .1), V(nx + .19, y - .07, z + .08)], .009, hilo, 12));
    g.add(asa, nudo);
    g.visible = false;
    const tira = (k) => {
        const a = H.alto(-MORDIDA, y), b = H.alto(MORDIDA, y), alto = mezcla(.24, .05, k);
        asa.geometry.dispose();
        asa.geometry = new T.TubeGeometry(new T.CatmullRomCurve3([V(-MORDIDA, y, a - .03), V(-MORDIDA * .92, y, a + alto * .5), V(0, y, Math.max(a, b) + alto), V(MORDIDA * .92, y, b + alto * .5), V(MORDIDA, y, b - .03)]), 22, .011, 8);
        nudo.visible = k > .6;
        H.e.k[i] = k; H.pinta();
    };
    return { g, y, tira };
}

/* ---------- Radiografía: una malla con un color por vértice ---------- */

function placaRadio() {
    const n = 340, g = new T.PlaneGeometry(4.4, 5.6, n, n), p = g.attributes.position, c = new Float32Array(p.count * 3), VID = [[-.02, -.42], [.17, -.12], [.05, .1], [-.1, -.1]];
    let semilla = 11;
    const azar = () => (semilla = semilla * 16807 % 2147483647) / 2147483647;
    const tope = (v) => suave(Math.max(0, Math.min(1, v)));
    const hueso = (x, cx, r) => { const d = Math.abs(x - cx) / r; return r < .01 ? 0 : tope((1 - d) / .12) * (.3 + .34 * tope((d - .45) / .25)); }; // corteza clara, médula más oscura
    const enVidrio = (x, y) => VID.every(([a, b], i) => { const [d, e] = VID[(i + 1) % 4]; return (d - a) * (y - b) - (e - b) * (x - a) > 0; });
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), ancho = mezcla(1.5, 1.12, (y + 2.8) / 5.6);
        let b = .015;
        const m = Math.abs(x) / ancho;
        if (m < 1) b += tope((1 - m) / .05) * (.1 + .12 * Math.sqrt(1 - m * m));
        const cr = .62 + .1 * Math.cos(y * .55), cu = -.62 - .05 * Math.cos(y * .5), rr = mezcla(.22, .4, Math.max(0, (y - .9) / 1.9) ** 2), ru = mezcla(.27, .17, (y + 2.8) / 5.6);
        b += hueso(x, cr, rr) + hueso(x, cu, y < 2 ? ru : ru * Math.sqrt(Math.max(0, 1 - ((y - 2) / .4) ** 2)));
        b *= 1 - .32 * tope(1.4 - 1.4 * Math.hypot((x + .02) / .13, (y + .15) / .85)); // aire dentro de la herida
        if (enVidrio(x, y)) b = 1.02;
        b *= .93 + .14 * azar();
        c[i * 3] = b * .9; c[i * 3 + 1] = b * .97; c[i * 3 + 2] = b * 1.03;
    }
    g.setAttribute('color', new T.BufferAttribute(c, 3));
    const marco = pieza(new T.BoxGeometry(4.8, 6, .2), mat(0x1f2933, { roughness: .5 }), 0, 0, -.12);
    marco.castShadow = false;
    return grupo(marco, new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true })));
}

/* ---------- Corte de la piel ---------- */

const RUTA = new T.CatmullRomCurve3([[-.82, 1.05], [-.8, .35], [-.82, -.05], [-.9, -.62], [-.62, -1.12], [0, -1.32], [.62, -1.12], [.9, -.62], [.82, -.05], [.8, .35], [.82, 1.05]].map(([x, y]) => V(x, y, .16)), false, 'centripetal');
const tramo = (a, b, r, n = 34) => new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 14 }, (_, i) => RUTA.getPoint(mezcla(a, b, i / 13)))), n, r, 8);
function crearCorte(hilo) {
    const g = new T.Group(), plano = (c) => mat(c, { roughness: .75, side: T.DoubleSide }), capas = [[.06, -.08, 0xa96a45], [-.08, -.62, 0xe8a48e], [-.62, -1.5, 0xf0cc62]];
    g.add(placa([V(-3, -1.5, 0), V(3, -1.5, 0), V(3, -2.5, 0), V(-3, -2.5, 0)], plano(0xa63a36), 0), placa([V(-3, -.16, 0), V(-.5, -.02, 0), V(.5, -.02, 0), V(3, -.16, 0), V(3, -1.6, 0), V(-3, -1.6, 0)], plano(0x5a0d10), -.14));
    for (let i = 0; i < 26; i++) g.add(Object.assign(pieza(new T.BoxGeometry(.42, .018, .01), plano(0x7d2322), -2.8 + (i % 13) * .46, -1.72 - .42 * (i % 2) - .1 * (i % 3), .01), { castShadow: false }));
    const lado = (s) => {
        const o = new T.Group();
        for (const [a, b, c] of capas) {
            const arriba = (x) => a + (a > -.5 ? .02 * Math.sin(x * 7) : .05 * Math.sin(x * 4)), abajo = (x) => b + (b > -1.4 ? (b > -.5 ? .035 * Math.sin(x * 14) : .05 * Math.sin(x * 4)) : 0), xs = Array.from({ length: 40 }, (_, i) => i / 39 * 3);
            o.add(placa([...xs.map((x) => V(s * x, arriba(x), 0)), ...xs.slice().reverse().map((x) => V(s * x, abajo(x), 0))], plano(c), .05));
        }
        for (let i = 0; i < 22; i++) { const r = .11 + .05 * ((i * 7) % 3), e = pieza(new T.TorusGeometry(r, .012, 6, 20), plano(0xc99a35), s * (.18 + (i % 11) * .26), -.82 - .4 * (i % 2) - .06 * (i % 3), .055); e.castShadow = false; o.add(e); }
        g.add(o);
        return o;
    };
    const izq = lado(-1), der = lado(1), aguja = pieza(tramo(0, .2, .035), METAL), hebra = pieza(tramo(0, .05, .022), hilo);
    const nudo = grupo(tuboPor([V(-.8, .0, .16), V(-.5, .2, .16), V(0, .27, .16), V(.5, .2, .16), V(.8, .0, .16)], .022, hilo, 24), ...[0, 1].map((k) => { const o = pieza(new T.TorusGeometry(.055, .024, 8, 18), hilo, .5, .23 + k * .04, .17); o.rotation.y = k ? .5 : -.5; return o; }), tuboPor([V(.5, .25, .17), V(.7, .5, .2), V(1.0, .55, .2)], .018, hilo, 12), tuboPor([V(.5, .25, .17), V(.6, .55, .2), V(.72, .8, .2)], .018, hilo, 12));
    g.add(aguja, hebra, nudo);
    const cambia = (o, geo) => { o.geometry.dispose(); o.geometry = geo; };
    return {
        g, reponer() { izq.position.x = -.3; der.position.x = .3; izq.rotation.z = der.rotation.z = 0; aguja.visible = hebra.visible = nudo.visible = false; },
        pasa(u) { const b = mezcla(.04, 1, u), a = Math.max(0, b - .24); aguja.visible = u < 1; cambia(aguja, tramo(a, b, .035)); hebra.visible = a > .02; if (a > .02) cambia(hebra, tramo(0, a, .022)); },
        cierra(u) { izq.position.x = -.3 * (1 - u); der.position.x = .3 * (1 - u); izq.rotation.z = .04 * u; der.rotation.z = -.04 * u; // los bordes quedan levantados
            if (u > .5) { cambia(hebra, tramo(.2, .8, .022)); nudo.visible = true; } }
    };
}

/* ---------- Escena ---------- */

export function crear() {
    const sala = crearSala(), { esc, pac } = sala, plastico = plasticoClaro();
    for (const l of esc.children) if (l.castShadow && l.shadow) { Object.assign(l.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 }); l.shadow.camera.updateProjectionMatrix(); l.shadow.mapSize.set(2048, 2048); }
    const mPiel = mat(0xffffff, { vertexColors: true, roughness: .56 }), rojo = mat(0x8f0b12, { roughness: .16 }), hilo = mat(0x1d4ed8, { roughness: .35 }), blanca = mat(0xffffff, { roughness: .95 });

    const centro = enFrente(sdBrazo, 0, YH), zH = centro.p.z;
    const hueco = (x, y, z) => corta(sdBrazo(x, y, z), -elip(x, y, z, 0, YH, zH, .4, .78, .42), .03);
    const brazo = pieza(malla(hueco, [-1.6, -6.9, -1.2], [2, 4.6, 1.3], .058, (x, y, z) => sdBrazo(x, y, z) < -.035 && Math.abs(y - YH) < 1 ? [.4, .05, .05] : piel(x, y, z)), mPiel);
    brazo.receiveShadow = true;
    const H = crearHerida(mPiel), puntos = Array.from({ length: 7 }, (_, i) => crearPunto(H, i, hilo));

    /* Fondo: grasa, músculo y un tendón */
    const grasa = mat(0xe0ad3c, { roughness: .35 }), fondo = new T.Group();
    for (let i = 0; i < 34; i++) { const u = (i % 17) / 16 * 2 - 1, s = i < 17 ? -1 : 1, o = pieza(new T.SphereGeometry(.045 + .02 * ((i * 5) % 3) / 2, 12, 9), grasa, s * (.19 * Math.sqrt(1 - u * u * .92) + .02), YH + u * L * .93, zH - .24 - .03 * (i % 3)); fondo.add(o); }
    const tendon = pieza(new T.CapsuleGeometry(.062, 1.3, 8, 18), mat(0xe9e4d6, { roughness: .22 }), -.035, YH, zH - .36);
    const musculo = pieza(new T.SphereGeometry(1, 28, 18), mat(0x8c2320, { roughness: .4 }), 0, YH, zH - .46); musculo.scale.set(.32, .72, .12);
    fondo.add(tendon, musculo);
    fondo.children.forEach((o) => { o.castShadow = false; o.receiveShadow = true; });
    const pozo = pieza(new T.SphereGeometry(1, 30, 16), rojo, 0, YH, zH - .13); pozo.scale.set(.2, .58, .08);
    const hiloSangre = tuboPor([[.17, -2.6], [.3, -2.7], [.45, -2.78], [.6, -2.9], [.76, -3.0], [.88, -3.1]].map(([x, y]) => enFrente(sdBrazo, x, y).p.add(V(0, 0, -.012))), .05, rojo, 40);
    const enPielB = (x, y, r, largo) => { const s = enFrente(sdBrazo, x, y), o = pieza(new T.SphereGeometry(r, 16, 10), rojo); o.position.copy(s.p); o.scale.set(1, largo, .14); o.quaternion.setFromUnitVectors(V(0, 0, 1), s.n); o.castShadow = false; return o; };
    const manchas = grupo(...[[.22, -2.62, .11, 1.3], [.88, -3.12, .075, 1.3], [-.3, -2.15, .08, 1], [-.36, -2.5, .05, 1], [.36, -2.1, .05, 1]].map((a) => enPielB(...a)), hiloSangre);
    const tierra = grupo(...Array.from({ length: 44 }, (_, i) => { const a = i * 2.4, r = .05 + .5 * ((i * 7) % 44) / 44, x = Math.cos(a) * r * .8, y = YH + Math.sin(a) * r * 1.3, dentro = Math.abs(x) < .16 && Math.abs(y - YH) < .5, o = pieza(new T.SphereGeometry(.007 + .005 * (i % 3), 6, 5), mat(0x3b2616, { roughness: 1 })); if (dentro) o.position.set(x, y, zH - .2); else o.position.copy(enFrente(sdBrazo, x, y).p).add(V(0, 0, .015)); o.castShadow = false; return o; }));
    const vidrio = pieza(new T.CylinderGeometry(.09, .03, .26, 3), mat(0xa9f0dc, { transparent: true, opacity: .72, roughness: .05, metalness: .1, emissive: 0x2f8f7a, emissiveIntensity: .25 }), .05, YH + .16, zH - .2);
    vidrio.rotation.set(.5, .3, .9); vidrio.scale.z = .35;

    /* Mesa, campo y manga */
    const mesa = grupo(pieza(new T.BoxGeometry(6.4, 13.6, .3), mat(0x3c8c92, { roughness: .95 }), .2, -1.1, -1.27), pieza(new T.BoxGeometry(6.7, 13.9, .14), mat(0x7b8b93, { metalness: .4 }), .2, -1.1, -1.47));
    mesa.children.forEach((o) => { o.receiveShadow = true; });
    const manga = pieza(malla((x, y, z) => corta(corta(caps(x * .78, y, z, [0, -7.6, .05], [0, -5.5, .03], 1.3, 1.16) + .03 * Math.sin(y * 9 + x * 2), y + 5.45, .1), -7.75 - y, .1), [-2.1, -7.9, -1.6], [2.1, -5.2, 1.6], .085), mat(0x6b7f99, { roughness: .95 }));

    /* Mano que comprime */
    const guante = mat(0x5b8fd6, { roughness: .5 }), tela = mat(0x17726f, { roughness: .9 }), mano = manosDe(guante, tela, 6.4);
    const gasa = pieza(new T.BoxGeometry(1.05, 1.5, .16), mat(0xffffff, { roughness: .95 }), 0, YH, zH + .1);
    const aprieta = grupo(gasa, mano([2.55, YH - .35, zH + .62], [-1, .12, -.12], [0, 0, -1], V(.1, 1.2, .55)));

    /* Agua, apósito y todo lo que se mueve con el brazo */
    const agua = Array.from({ length: 46 }, () => { const o = pieza(new T.SphereGeometry(.035, 8, 6), mat(0xbfe9ff, { transparent: true, opacity: .7, roughness: .05 })); o.castShadow = false; return o; });
    const lamina = (x0, x1, y0, y1, sep, m) => { const n = 14, g = new T.PlaneGeometry(1, 1, n, n), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const s = enFrente(sdBrazo, mezcla(x0, x1, p.getX(i) + .5), YH + mezcla(y0, y1, p.getY(i) + .5)); s.p.addScaledVector(s.n, sep); p.setXYZ(i, s.p.x, s.p.y, s.p.z); } g.computeVertexNormals(); const o = pieza(g, m); o.receiveShadow = true; return o; };
    const apoyo = lamina(-.42, .42, -.9, .9, .17, blanca), cinta = mat(0xf3e3c8, { roughness: .9, side: T.DoubleSide });
    const aposito = grupo(apoyo, lamina(-.55, .55, .7, .96, .18, cinta), lamina(-.62, .62, -.96, -.7, .18, cinta));
    const bloque = grupo(brazo, H.g, fondo, pozo, manchas, tierra, vidrio, manga, aprieta, aposito, ...agua, ...puntos.map((p) => p.g));
    pac.add(mesa, bloque);
    pac.rotation.x = -Math.PI / 2;

    /* Hombro para la vacuna */
    const sdHombro = (x, y, z) => une(caps(x, y, z, [-.25, 1.5, 0], [.2, -3.4, .05], .98, .68), elip(x, y, z, .05, .55, .05, .95, 1.35, .95), .3);
    const camisa = pieza(malla((x, y, z) => Math.min(corta(sdHombro(x, y, z) - .1 + .02 * Math.sin(y * 11), 1.05 - y, .12), une(elip(x, y, z, -2.75, -.3, -.5, 1.6, 3.4, 1.25), caps(x, y, z, [-1.9, 1.75, -.2], [-.3, 1.8, 0], .75, .85), .4)), [-4.5, -3.9, -1.9], [1.4, 3, 1.5], .08), mat(0x6b7f99, { roughness: .95 }));
    const pielH = pieza(malla(sdHombro, [-1.4, -4.2, -1.2], [1.3, 2.6, 1.2], .08, () => [.68, .42, .29]), mPiel), del = enFrente(sdHombro, .1, .05), cura = pieza(new T.SphereGeometry(.17, 22, 12), blanca);
    cura.position.copy(del.p); cura.scale.z = .12; cura.quaternion.setFromUnitVectors(V(0, 0, 1), del.n);
    const hombro = grupo(pielH, camisa, cura);
    hombro.position.set(150, 0, 0);
    const radio = placaRadio(), corte = crearCorte(hilo);
    radio.position.set(90, 0, 0); corte.g.position.set(120, 0, 0);
    esc.add(radio, corte.g, hombro);

    /* Instrumentos, con la punta en el origen */
    const agranda = (g, k) => { g.scale.setScalar(k); return grupo(g); };
    const curva = tuboPor(Array.from({ length: 9 }, (_, i) => V(-.17 + .17 * Math.cos(i / 8 * 2.5), .17 * Math.sin(i / 8 * 2.5), 0)), .014, ACERO, 20);
    const inst = {
        hisopo: grupo(barra(.03, .03, .15, 3, mat(0xe5cfa0, { roughness: .8 })), pieza(new T.CapsuleGeometry(.075, .16, 8, 14).rotateX(Math.PI / 2), blanca, 0, 0, .12)),
        jeringa: agranda(jeringa(plastico, 0xdbeafe), 3.2),
        vacuna: agranda(jeringa(plastico, 0xfde68a), 3.2),
        lavado: agranda(jeringa(plastico, 0x93c5fd), 4.6),
        pinza: grupo(...[-1, 1].map((s) => tuboPor([V(.012 * s, 0, 0), V(.05 * s, 0, .5), V(.15 * s, 0, 1.6), V(.02 * s, 0, 2.9)], .035, ACERO, 26))),
        porta: grupo(...[-1, 1].map((s) => grupo(tuboPor([V(.02 * s, 0, 0), V(.045 * s, 0, .55), V(-.1 * s, 0, 1.7), V(-.24 * s, 0, 2.9)], .05, ACERO, 26), pieza(new T.TorusGeometry(.2, .045, 10, 26).rotateX(Math.PI / 2), ACERO, -.42 * s, 0, 3.05))), curva, tuboPor([V(-.31, .1, 0), V(-.5, .3, .3), V(-.75, .2, .9), V(-.9, -.4, 1.2)], .011, hilo, 30))
    };
    Object.values(inst).forEach((g) => { g.visible = false; esc.add(g); });

    const cerca = (x, y, n) => { const s = enFrente(sdBrazo, x, y); return { p: s.p, n: n ? V(...n).normalize() : s.n }; }, z = hombro;
    const P = {
        indice: cerca(.79, 3.7), menique: cerca(-.71, 3.2), dorso: { p: V(1.12, 1.75, -.55), n: V(1, .4, -.15).normalize() },
        mitad: { p: centro.p, n: centro.n }, punta: { p: V(0, YH - L, zH), n: centro.n }, lejos: cerca(.78, YH),
        bordeI: cerca(-.21, YH - .1, [.5, -.75, .75]), bordeD: cerca(.21, YH + .1, [.75, .25, .75]), chorro: { p: centro.p.clone().add(V(0, 0, .05)), n: V(.75, -.7, .9).normalize() },
        vidrio: { p: vidrio.position.clone(), n: V(.45, -.35, 1).normalize() }, deltoides: { p: del.p, n: V(.35, .25, 1).normalize(), g: z }
    };
    E = {
        ...sala, piel: mPiel, pielBrazo: mPiel, cuerpo: brazo, dentro: null, alVerDentro() {}, P, VISTAS, ACCIONES, ROTULOS, reponer, cuadro, inst, zonas: { radio, corte: corte.g, hombro },
        bloque, H, puntos, pozo, manchas, tierra, vidrio, aprieta, gasa, aposito, agua, corte, cura, tendon, vidrio0: vidrio.position.clone(), brazo, ...dedosMoviles(brazo)
    };
    return E;
}

/* Dobla los dedos en dos nudillos, moviendo los vértices */
function dedosMoviles(o) {
    const p = o.geometry.attributes.position, n = o.geometry.attributes.normal, p0 = p.array.slice(), n0 = n.array.slice(), van = [];
    for (let i = 0; i < p.count; i++) if (p0[i * 3 + 1] > 1.75 && p0[i * 3] < 1.02 - Math.max(0, 2.2 - p0[i * 3 + 1]) * .5) van.push(i);
    const gira = (v, m, y, z, a) => { const c = Math.cos(a), s = Math.sin(a), dy = v.y - y, dz = v.z - z; v.set(v.x, y + dy * c - dz * s, z + dy * s + dz * c); m.set(m.x, m.y * c - m.z * s, m.y * s + m.z * c); };
    return { flexiona(u) {
        const v = V(), m = V();
        for (const i of van) {
            v.fromArray(p0, i * 3); m.fromArray(n0, i * 3);
            const y = v.y, x = v.x, d = DEDOS.reduce((a, b) => Math.abs(b[0] * 1.13 - x) < Math.abs(a[0] * 1.13 - x) ? b : a), y2 = d[1] + d[2] * .48, y1 = d[1] - .1;
            gira(v, m, y2, -.4, 1.35 * u * suave(Math.max(0, Math.min(1, (y - y2 + .15) / .3))));
            gira(v, m, y1, -.45, 1.1 * u * suave(Math.max(0, Math.min(1, (y - y1 + .2) / .4))));
            p.setXYZ(i, v.x, v.y, v.z); n.setXYZ(i, m.x, m.y, m.z);
        }
        p.needsUpdate = n.needsUpdate = true;
    } };
}

function reponer() {
    E.bloque.rotation.x = 0; E.bloque.position.set(0, 0, 0);
    for (const o of [E.aprieta, E.aposito, E.cura, ...E.agua, ...E.puntos.map((p) => p.g)]) o.visible = false;
    for (const o of [E.pozo, E.manchas, E.tierra, E.vidrio]) o.visible = true;
    for (const o of [...E.manchas.children, ...E.tierra.children]) o.visible = true;
    E.aprieta.position.set(0, 0, 0); E.vidrio.position.copy(E.vidrio0); E.vidrio.scale.set(1, 1, .35);
    E.pozo.scale.set(.2, .58, .08); E.gasa.material.color.setRGB(1, 1, 1);
    E.H.e.habon = 0; E.H.e.k.fill(0); E.H.pinta();
    E.flexiona(0);
    E.corte.reponer();
    soltar();
}
const espera = (seg) => anima(seg, () => {});
const alza = (a) => { const y = -6; E.bloque.rotation.x = a; E.bloque.position.set(0, y - y * Math.cos(a), -y * Math.sin(a)); }; // gira en el codo
/* El portaagujas gira la muñeca de un lado al otro de la herida */
async function pasaPunto(i, seg) {
    const p = E.puntos[i], s = { p: V(), n: V() };
    await anima(seg, (u) => {
        const v = suave(u), x = mezcla(-MORDIDA, MORDIDA, v);
        s.p.set(x, p.y, E.H.alto(x, p.y) + .02 + .55 * Math.max(0, 1 - u * 5) + .5 * Math.max(0, u * 5 - 4)); s.n.set(mezcla(.75, 1.1, v), -.5, 1).normalize();
        apuntar(E.inst.porta, s, 0, -1.2 + 2.4 * v);
        if (u > .6 && !p.g.visible) { p.tira(0); p.g.visible = true; }
    });
    E.inst.porta.visible = false;
}

const ACCIONES = {
    async comprimir() {
        E.aprieta.visible = true;
        await anima(.9, (u) => { const v = 1 - suave(u); E.aprieta.position.set(1.6 * v, 0, 1.6 * v); });
        E.manchas.children.forEach((o, i) => { o.visible = i > 2 && i < 5; });
        await anima(1.6, (u) => { alza(.32 * suave(Math.min(1, u * 1.6))); E.gasa.material.color.setRGB(1, 1 - .45 * u, 1 - .48 * u); });
        E.pozo.scale.set(.12, .34, .03);
        await anima(.8, (u) => alza(.32 * (1 - suave(u))));
        await anima(.7, (u) => { const v = suave(u); E.aprieta.position.set(1.8 * v, 0, 1.8 * v); });
        E.aprieta.visible = false;
    },
    antes: () => espera(.5),
    async nervio() { for (const k of ['indice', 'menique', 'dorso']) await entraSale(E.inst.hisopo, E.P[k], .02, .35); },
    async tendon() { for (let i = 0; i < 2; i++) { await anima(.9, (u) => E.flexiona(suave(u))); await espera(.3); await anima(.8, (u) => E.flexiona(1 - suave(u))); } },
    placa: () => espera(.8),
    async dosis() { await anima(.9, (u) => apuntar(E.inst.jeringa, E.P.bordeI, mezcla(2, .7, suave(u)))); await espera(.6); },
    async infiltrar() {
        const pon = async (k, a, b) => {
            await anima(.8, (u) => apuntar(E.inst.jeringa, E.P[k], mezcla(.7, -.12, suave(u))));
            await anima(1.4, (u) => { E.H.e.habon = mezcla(a, b, u); E.H.pinta(); });
            await anima(.4, (u) => apuntar(E.inst.jeringa, E.P[k], mezcla(-.12, .7, suave(u))));
        };
        await pon('bordeI', 0, .5); await pon('bordeD', .5, 1);
        E.inst.jeringa.visible = false;
    },
    async lavar() {
        const s = E.P.chorro, n = s.n, fuera = E.agua.map((_, i) => V(Math.cos(i * 2.4), Math.sin(i * 2.4), .55 + .4 * ((i * 7) % 5) / 5));
        await anima(.8, (u) => apuntar(E.inst.lavado, s, mezcla(2.2, .75, suave(u))));
        await anima(3.4, (u) => {
            E.agua.forEach((o, i) => {
                const f = (u * 9 + i / E.agua.length) % 1;
                o.visible = u < .97;
                if (f < .3) o.position.copy(s.p).addScaledVector(n, .75 * (1 - f / .3)); // chorro
                else { const t = (f - .3) / .7; o.position.copy(s.p).addScaledVector(fuera[i], 1.1 * t).add(V(0, 0, .1 - 1.3 * t * t)); }
            });
            E.tierra.children.forEach((o, i) => { o.visible = i / 44 > u * 1.15; });
            E.manchas.children.forEach((o, i) => { if (i > 2 && i < 5) o.visible = u < .5; });
            E.H.e.habon = 1 - .5 * u; E.pozo.scale.set(.12 * (1 - u) + .01, .34 * (1 - u) + .01, .03 * (1 - u) + .005);
        });
        E.pozo.visible = E.tierra.visible = E.manchas.visible = false;
        for (const o of E.agua) o.visible = false;
        E.H.pinta();
        await anima(.5, (u) => apuntar(E.inst.lavado, s, mezcla(.75, 2.4, suave(u))));
        E.inst.lavado.visible = false;
    },
    async explorar() {
        const s = E.P.vidrio;
        await anima(1, (u) => apuntar(E.inst.pinza, s, mezcla(1.6, .02, suave(u))));
        await espera(.3);
        await anima(1.2, (u) => { const d = 1.9 * suave(u); apuntar(E.inst.pinza, s, d + .02); E.vidrio.position.copy(E.vidrio0).addScaledVector(s.n, d); });
        E.inst.pinza.visible = E.vidrio.visible = false;
        const y = E.tendon.position.y;
        await anima(1.8, (u) => { E.tendon.position.y = y + .09 * Math.sin(u * Math.PI * 4); });
        E.tendon.position.y = y;
    },
    async hilo() { await anima(1, (u) => apuntar(E.inst.porta, E.P.mitad, mezcla(2.4, .8, suave(u)), 1.2 * u)); await espera(.9); E.inst.porta.visible = false; },
    primero: () => pasaPunto(3, 2.6),
    async aguja() { await anima(3, (u) => E.corte.pasa(suave(u))); await anima(1.3, (u) => E.corte.cierra(suave(u))); await espera(.7); },
    async nudo() { const p = E.puntos[3]; await anima(1.8, (u) => p.tira(suave(u))); await espera(.7); },
    async resto() { for (const i of [1, 5, 0, 2, 4, 6]) { await pasaPunto(i, .95); await anima(.35, (u) => E.puntos[i].tira(suave(u))); } await espera(.5); },
    async tetanos() { await entraSale(E.inst.vacuna, E.P.deltoides, -.25, .9); E.cura.visible = true; await espera(.5); },
    async cubrir() { E.aposito.visible = true; await anima(1.1, (u) => { E.aposito.position.z = 1.5 * (1 - suave(u)); }); await espera(.5); }
};

function cuadro({ st, reloj }) {
    /* Mientras sangra, la herida se llena despacio */
    if (!window.simHecho(st, 'comprimir') && !E.aprieta.visible) { const k = 1 + .05 * Math.sin(reloj * 2.2); E.pozo.scale.set(.2 * k, .58 * k, .08 * k); }
}
