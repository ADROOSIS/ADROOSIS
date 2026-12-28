/*
 * Ventana de los simuladores 3D: cámara, animaciones, monitor, tutor y sonido. Módulo ES que se carga al abrir uno.
 * Los pasos y el paciente simulado están en js/simulador-datos.js; cada caso tiene su escena en js/simulador-<caso>.js.
 */
import { T, V, mezcla, suave } from './simulador-cuerpo.js';

const { simNuevo, simVitales, simTiempo, simTool, simElige, simCompas, simNota, simHecho } = window;
const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Cámara ---------- */

/* Cada caso trae sus VISTAS. t: a dónde mira; d: desde dónde; r: distancia; eje: 1 si la cabeza queda hacia arriba en la pantalla. Son ejes del paciente, salvo con mundo o con zona (un corte aparte). */

const cam = { t: V(), d: V(0, 0, 1), u: V(0, 1, 0), r: 9, gx: 0, gy: 0, z: 1, vista: 'general', listo: false };

function metaCamara() {
    const v = E.VISTAS[cam.vista], q = E.pac.quaternion, fijo = v.zona || v.mundo;
    const t = V(...v.t), d = V(...v.d).normalize(), u = V(0, 1, 0);
    if (v.zona) t.add(E.zonas[v.zona].position);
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
export const irA = (v) => {
    const zona = E.VISTAS[v].zona;
    cam.vista = v;
    for (const k in E.zonas) E.zonas[k].visible = k === zona;
    E.pac.visible = !zona; $('sim-dentro').hidden = !!zona || !E.dentro;
    cam.gx = cam.gy = 0; cam.z = 1; };

/* ---------- Animaciones ---------- */

let anims = [];
export const anima = (seg, fn) => new Promise((ok) => { anims.push({ t: 0, seg: quieto() ? seg * .35 : seg, fn, ok }); });
function correrAnims(dt) {
    for (const a of anims.slice()) {
        a.t += dt;
        const u = Math.min(1, a.t / a.seg);
        a.fn(u);
        if (u === 1) { anims.splice(anims.indexOf(a), 1); a.ok(); }
    }
}
const enMundo = (s) => s.m ? s.m.clone() : s.g ? s.p.clone().add(s.g.position) : E.pac.localToWorld(s.p.clone());
const haciaFuera = (s) => s.g ? (s.n || V(-1, 0, 0)).clone() : s.n.clone().applyQuaternion(E.pac.quaternion);

/* Coloca un instrumento con la punta a cierta distancia de la piel. Negativo = adentro. */
export function apuntar(g, s, dist, giro = 0, esc = 1) {
    const n = haciaFuera(s);
    g.visible = true;
    g.scale.setScalar(esc);
    g.position.copy(enMundo(s)).addScaledVector(n, dist);
    g.quaternion.setFromUnitVectors(V(0, 0, 1), n).multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), giro));
}
export const entraSale = async (g, s, fondo, espera = .5) => {
    await anima(.8, (u) => apuntar(g, s, mezcla(1, fondo, suave(u))));
    await anima(espera, () => {});
    await anima(.6, (u) => apuntar(g, s, mezcla(fondo, 1.1, suave(u))));
    g.visible = false;
};
/* Todos se alejan, descarga y salto del cuerpo */
export async function descarga() {
    st.quieto = 1;
    await anima(1.2, (u) => { E.luz.material.emissiveIntensity = .3 + 2 * Math.abs(Math.sin(u * 12)); });
    await anima(.7, (u) => {
        const g = Math.max(0, 1 - u * 2.2);
        E.gel.emissiveIntensity = 3 * g;
        E.pac.position.y = .11 * Math.sin(Math.min(1, u * 2) * Math.PI);
    });
    E.luz.material.emissiveIntensity = .3;
    await anima(.5, () => {});
    st.quieto = 0;
}
export const soltar = () => [...Object.values(E.inst), ...E.aire].forEach((g) => { g.visible = false; });
export function soplo(s, seg = 2.2) {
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

/* ---------- Ventana ---------- */

let S = null, E = null, ren = null; // caso, escena en pantalla y dibujante, que comparten todos los casos
const escenas = {};
let dlg, st = null, orden = [], ocupado = false, pendiente = null, raf = 0, antes = 0, reloj = 0, respira = 0, verDentro = false, cierre = 0;
const $ = (id) => document.getElementById(id);
const paso = () => S.pasos[st.paso];
const mejor = () => { try { return Number(localStorage.getItem('adroosis_simulador_' + S.id)) || 0; } catch (e) { return 0; } };

function ventana() {
    dlg = document.createElement('dialog');
    dlg.className = 'sim-dlg';
    dlg.setAttribute('aria-labelledby', 'sim-titulo');
    dlg.innerHTML = `
        <header class="sim-top"><div><h3 id="sim-titulo" tabindex="-1" autofocus></h3><p id="sim-avance"></p></div>
            <button type="button" id="sim-audio" aria-pressed="false" aria-label="Sonido"><i class="fa-solid fa-volume-xmark"></i></button>
            <button type="button" id="sim-cerrar" aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button></header>
        <section class="sim-mon" aria-label="Monitor"><canvas id="sim-trazo" aria-hidden="true"></canvas>
            <dl><div class="fc"><dt>FC</dt><dd id="sim-fc"></dd></div><div class="pa"><dt id="sim-pa-t">PA</dt><dd id="sim-pa"></dd></div><div class="ox"><dt>SpO₂</dt><dd id="sim-ox"></dd></div><div class="fr"><dt id="sim-fr-t">FR</dt><dd id="sim-fr"></dd></div></dl></section>
        <div class="sim-escena" id="sim-escena"><canvas id="sim-lienzo" role="img" aria-label="Paciente en 3D"></canvas><div id="sim-marcas" aria-hidden="true"></div>
            <div class="sim-ver"><button type="button" id="sim-dentro" aria-pressed="false"><i class="fa-solid fa-lungs"></i> Por dentro</button><button type="button" id="sim-centrar" aria-label="Centrar la vista"><i class="fa-solid fa-arrows-to-dot"></i></button></div>
            <div class="sim-foto" id="sim-foto" hidden></div>
            <p class="sim-carga" id="sim-carga">Preparando al paciente…</p></div>
        <section class="sim-tutor" id="sim-tutor"></section>
        <nav class="sim-tools" id="sim-tools" aria-label="Instrumentos"></nav>`;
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
        else if (b.id === 'sim-comparar') galeria();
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

function dibujante() {
    ren = new T.WebGLRenderer({ canvas: $('sim-lienzo'), antialias: true, powerPreference: 'high-performance' });
    ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    ren.toneMapping = T.ACESFilmicToneMapping;
    ren.toneMappingExposure = 1;
    ren.shadowMap.enabled = true;
    ren.shadowMap.type = T.PCFShadowMap;
}

export async function abrir(id = 'torax') {
    if (!dlg) ventana();
    S = window.SIM_CASOS[id];
    st = null;
    $('sim-titulo').textContent = S.titulo;
    $('sim-avance').textContent = '';
    $('sim-tutor').innerHTML = $('sim-marcas').innerHTML = '';
    $('sim-tools').innerHTML = S.herramientas.map((h, i) => `<button type="button" data-tool="${h.id}"><i class="fa-solid ${h.i}"></i><span>${h.t}</span><kbd>${(i + 1) % 10}</kbd></button>`).join('');
    if (!dlg.open) { dlg.showModal(); document.body.style.overflow = 'hidden'; }
    $('sim-carga').hidden = false;
    if (!escenas[id]) {
        await new Promise((ok) => setTimeout(ok, 60)); // deja pintar el aviso antes de calcular el cuerpo
        try {
            if (!ren) dibujante();
            escenas[id] = (await import(`./simulador-${id}.js`)).crear();
        } catch (err) {
            console.error(err);
            $('sim-carga').textContent = 'Este dispositivo no pudo abrir el 3D. Prueba con otro navegador o actualízalo.';
            return;
        }
    }
    if (!dlg.open) return; // lo cerraron mientras cargaba
    E = escenas[id];
    cam.listo = false;
    $('sim-carga').hidden = true;
    portada();
    antes = performance.now();
    if (!raf) raf = requestAnimationFrame(cuadro);
}

/* Fotos reales: las del paso tapan la escena, y la galería las muestra todas para practicar. */
const imagen = (id, alt) => `<img src="assets/serpientes/${id}.jpg" alt="${alt}" loading="lazy">`;
const credito = (f) => `<small>Foto: <a href="https://www.inaturalist.org/observations/${f.obs}" target="_blank" rel="noopener">${f.autor}</a>, ${f.lugar}, <a href="https://creativecommons.org/licenses/by/4.0/deed.es" target="_blank" rel="noopener">CC BY</a>, recortada</small>`;
function fotos(ids) {
    $('sim-foto').hidden = !ids;
    $('sim-foto').innerHTML = (ids || []).map((id, i) => `<figure>${imagen(id, `La serpiente que trajeron, foto ${i + 1} de ${ids.length}`)}<figcaption>${credito(S.fotos[id])}</figcaption></figure>`).join('');
}
const BOTON_FOTOS = '<button type="button" class="sim-comparar" id="sim-comparar"><i class="fa-solid fa-images"></i> Practica: ¿venenosa o no?</button>';
function galeria() {
    const g = document.createElement('dialog');
    g.className = 'sim-galeria';
    g.setAttribute('aria-labelledby', 'sim-galeria-t');
    g.innerHTML = `<header><div><h3 id="sim-galeria-t">¿Venenosa o no?</h3><p>Mira la foto, decide y toca para comprobar.</p></div><button type="button" aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button></header>
        <div>${Object.entries(S.fotos).map(([id, f], i) => `<details class="${f.veneno ? 'si' : 'no'}"><summary>${imagen(id, `Serpiente ${i + 1}`)}<span>Serpiente ${i + 1}: ver respuesta</span></summary><p><b>${f.veneno ? 'Venenosa' : 'No venenosa'}: ${f.n}</b> <i>${f.sp}</i></p><p>${f.d}</p>${credito(f)}</details>`).join('')}</div>
        <p class="sim-aviso">Una foto no descarta el veneno. Si hay hinchazón, sangrado, párpados caídos o la sangre no coagula, trata según los signos.</p>`;
    document.body.appendChild(g);
    g.addEventListener('close', () => g.remove());
    g.querySelector('header button').onclick = () => g.close();
    g.showModal();
}

function portada() {
    cierre++;
    anims = []; ocupado = false; pendiente = null; verDentro = false;
    st = simNuevo('portada', S);
    soltar(); E.reponer(); irA('general'); fotos(); pintarDentro(); marcas(); pintarTools();
    $('sim-avance').textContent = 'Caso clínico';
    $('sim-tutor').innerHTML = `<h4>El caso</h4><p>${S.caso}</p>
        <div class="sim-modos"><button type="button" class="sim-cta" data-modo="guiado"><b>Modo guiado</b><span>El tutor te lleva paso a paso</span></button>
        <button type="button" data-modo="examen"><b>Modo examen</b><span>Sin ayudas, con reloj y nota${mejor() ? `. Tu mejor nota: ${mejor()}` : ''}</span></button></div>
        ${S.fotos ? BOTON_FOTOS : ''}
        <p class="sim-aviso">${S.aviso}</p>`;
}

function empezar(modo) {
    st = simNuevo(modo, S);
    pintarPaso();
}

function pintarPaso(nota = '') {
    const p = paso(), guia = st.modo === 'guiado';
    pendiente = null;
    if (!nota) {
        irA(p.vista);
        fotos(p.foto);
        verDentro = !!p.dentro;
        pintarDentro();
        orden = p.ops.map((o) => o[0]);
        for (let i = orden.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [orden[i], orden[j]] = [orden[j], orden[i]]; }
    }
    const lista = p.ops.length > 1 && (!p.tool || st.tool === p.tool), t = guia || lista || p.compas ? p.t : '¿Qué sigue?'; // en examen, el nombre del paso delata el instrumento
    $('sim-avance').textContent = `Paso ${st.paso + 1} de ${S.pasos.length} · ${t}`;
    const h = p.tool && S.herramientas.find((x) => x.id === p.tool);
    $('sim-tutor').innerHTML = `<h4>${t}</h4>
        ${guia ? `<p>${p.guia}</p>` : p.compas ? `<p>Haz ${p.compas.n} ${p.compas.que} al ritmo correcto.</p>` : !lista ? '<p>Elige el instrumento que sigue.</p>' : ''}
        ${guia && h && !lista ? `<p class="sim-toma"><i class="fa-solid ${h.i}"></i> Toca «${h.t}» en la bandeja.</p>` : ''}
        ${lista ? `<p class="sim-pide">${p.pide}</p><div class="sim-ops">${orden.map((id, i) => `<button type="button" data-op="${id}"><b>${'ABCD'[i]}</b><span>${p.ops.find((o) => o[0] === id)[1]}</span></button>`).join('')}</div>` : ''}
        <p class="sim-nota" role="status">${nota}</p>`;
    $('sim-tutor').scrollTop = 0;
    if (p.compas) pintarCompas(guia);
    marcas(lista && p.tool ? orden : []);
    pintarTools();
}

/* Ritmo: un toque por cada compresión o ventilación. El ritmo sale del tiempo entre la primera y la última. */
let toques = [];
function pintarCompas(guia) {
    const { n, boton } = paso().compas;
    toques = [];
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'sim-compas'; b.innerHTML = `<b>${boton}</b><span id="sim-cuenta">0 de ${n}</span>`;
    if (guia) { b.classList.add('is-guia'); b.style.animationDuration = `${120 / (paso().compas.min + paso().compas.max)}s`; }
    b.onpointerdown = comprimir;
    b.onclick = (ev) => { if (!ev.detail) comprimir(); }; // con teclado no hay pointerdown
    b.onkeydown = (ev) => { if (ev.repeat) ev.preventDefault(); };
    $('sim-tutor').querySelector('.sim-nota').before(b);
    b.focus({ preventScroll: true });
}
function comprimir() {
    if (!st || st.fin || ocupado || !paso().compas) return;
    const { n: total, min, max, cuenta, boton } = paso().compas;
    toques.push(performance.now());
    E.golpe(toques.length);
    const n = toques.length, desde = Math.max(0, n - 7), fpm = (a) => Math.round(60000 * (n - 1 - a) / (toques[n - 1] - toques[a]));
    const ahora = n > (max < 100 ? 2 : 4) ? fpm(desde) : 0;
    if (cuenta) $('sim-tutor').querySelector('.sim-compas b').textContent = n < total ? cuenta[n % cuenta.length] : boton; // lo que toca ahora
    $('sim-cuenta').textContent = `${n} de ${total}` + (ahora && st.modo === 'guiado' ? ` · ${ahora} por minuto, ${ahora < min ? 'más rápido' : ahora > max ? 'más despacio' : 'bien'}` : '');
    if (n === total) resolver(simCompas(st, fpm(0)), 'listo');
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
    if (E.dentro) { E.dentro.visible = verDentro; E.alVerDentro(verDentro); }
    E.cuerpo.castShadow = !verDentro;
}

/* Letras sobre la escena, en el mismo orden que las opciones. En los cortes, también los nombres de las partes. */
let puestas = [];
function marcas(ids = []) {
    const c = $('sim-marcas');
    c.innerHTML = '';
    puestas = [];
    const pone = (el, s) => { c.appendChild(el); puestas.push({ el, s }); };
    ids.forEach((id, i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.tabIndex = -1; b.className = 'sim-punto'; b.dataset.op = id; b.textContent = 'ABCD'[i];
        if (E.P[id]) pone(b, E.P[id]);
    });
    const zona = E.VISTAS[cam.vista].zona;
    for (const [t, x, y] of (st.modo === 'guiado' && E.ROTULOS[zona]) || []) {
        const r = document.createElement('span');
        r.className = 'sim-rotulo'; r.textContent = t;
        pone(r, { p: V(x, y, .1), g: E.zonas[zona] });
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

function elegir(op) {
    if (!st || ocupado || pendiente || st.fin) return;
    return resolver(simElige(st, op), op);
}
async function resolver(r, op) {
    const turno = cierre;
    if (!r) return;
    if (!r.ok) {
        [...dlg.querySelectorAll(`[data-op="${op}"]`)].forEach((b) => { b.disabled = true; b.classList.add('mal'); });
        if (!st.fin && paso().compas) pintarPaso(' ');
        return fallo(r.m);
    }
    const p = S.pasos.find((x) => x.id === r.paso), hacer = E.ACCIONES[r.paso];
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
    pendiente = r; st.leyendo = 1;
    $('sim-tutor').innerHTML = `<h4><i class="fa-solid fa-circle-check"></i> ${p.t}</h4><p>${r.m}</p><button type="button" class="sim-cta" id="sim-sigue">${st.fin ? 'Ver el resultado' : 'Continuar'}</button>`;
    $('sim-sigue').focus({ preventScroll: true });
    pintarTools();
}
const continuar = () => { if (!pendiente) return; pendiente = null; st.leyendo = 0; if (st.fin) final(); else pintarPaso(); };

function final() {
    const nota = simNota(st), min = `${Math.floor(st.seg / 60)}:${String(Math.floor(st.seg % 60)).padStart(2, '0')}`, bien = st.fin === 'bien';
    if (bien && st.modo === 'examen' && nota > mejor()) { try { localStorage.setItem('adroosis_simulador_' + S.id, nota); } catch (e) { /* sin almacenamiento, no se guarda */ } }
    marcas();
    pintarTools();
    $('sim-avance').textContent = bien ? 'Terminaste' : 'Caso terminado';
    $('sim-tutor').innerHTML = `
        <h4>${bien ? S.exito || 'El paciente está estable' : S.fracaso || 'El paciente entró en paro'}</h4>
        ${bien ? `<p class="sim-puntaje"><b>${nota}</b><span>de 100 · ${st.errores.length} ${st.errores.length === 1 ? 'error' : 'errores'} · ${min}</span></p>` : `<p>${S.paro}</p>`}
        ${st.errores.length ? `<h5>Para repasar</h5><ul>${[...new Set(st.errores.map((x) => `<li><b>${x.paso}:</b> ${x.m}</li>`))].join('')}</ul>` : ''}
        ${bien ? `<h5>${S.despuesT || 'Después del tubo'}</h5><ul>${S.despues.map((d) => `<li>${d}</li>`).join('')}</ul>` : ''}
        <button type="button" class="sim-cta" id="sim-otra">Repetir el caso</button>
        ${S.fotos ? BOTON_FOTOS : ''}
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
const ondaSt = (f) => ondaEcg(f) + .3 * campana(f, .4, .07); // elevación del ST
const ondaAesp = (f) => .55 * campana(f, .3, .03) - .22 * campana(f, .55, .07);
const ondaFv = (s) => (.3 + .12 * Math.sin(s * 2.1)) * (Math.sin(s * 27) + .6 * Math.sin(s * 37.7 + 1) + .5 * Math.sin(s * 19.3 + 2));
const ondaPulso = (f) => campana(f, .5, .11) + .38 * campana(f, .76, .1);
const ondaCo2 = (f) => f < .5 ? 0 : f < .56 ? (f - .5) / .06 * .85 : f < .94 ? .85 + .15 * (f - .56) / .38 : (1 - f) / .06; // sube al botar el aire
const trazo = { fase: 0, x: 0, dato: [] };
function monitor(dt) {
    const c = $('sim-trazo'), w = c.clientWidth, h = c.clientHeight, k = Math.min(2, window.devicePixelRatio || 1), v = simVitales(st), paro = st.fin === 'paro';
    if (!w) return v;
    if (c.width !== Math.round(w * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); trazo.dato = []; trazo.x = 0; }
    const onda = v.ritmo === 'st' ? ondaSt : v.ritmo === 'aesp' ? ondaAesp : ondaEcg;
    const nuevos = Math.max(1, Math.round(dt * 70));
    for (let i = 0; i < nuevos; i++) {
        const a = trazo.fase;
        trazo.fase += dt / nuevos * v.fc / 60;
        if (!paro && v.spo2 !== null && a % 1 < .3 && trazo.fase % 1 >= .3) pitido(v.spo2);
        const f = trazo.fase % 1;
        // El QRS es más angosto que un píxel: se toma el pico de cada tramo para no perderlo
        let pico = 0;
        for (let q = 0; q < 8; q++) { const y = onda((a + (trazo.fase - a) * q / 8) % 1); if (Math.abs(y) > Math.abs(pico)) pico = y; }
        const seg = reloj + dt * i / nuevos, empuje = v.rcp ? Math.sin(seg * v.rcp / 60 * Math.PI * 2) : 0;
        if (v.ritmo === 'fv') pico = ondaFv(seg);
        pico += .22 * empuje;
        trazo.dato[Math.floor(trazo.x) % w] = paro ? [.02 * Math.sin(reloj * 3), 0, 0] : [pico, v.spo2 === null ? .16 + .16 * empuje : ondaPulso(f) * Math.max(.18, ((v.pas ?? 105) - 50) / 75), ondaCo2((respira / Math.PI / 2 + dt * v.fr / 60 * i / nuevos) % 1)];
        trazo.x++;
    }
    const g = c.getContext('2d'), cab = Math.floor(trazo.x) % w;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, w, h);
    g.lineWidth = 1.8; g.lineJoin = 'round';
    const filas = v.co2 == null ? [['#4ade80', 0, h * .5, h * .4], ['#38bdf8', 1, h * .95, h * .32]] : [['#4ade80', 0, h * .36, h * .28], ['#38bdf8', 1, h * .66, h * .22], ['#fde68a', 2, h * .96, h * .22]];
    filas.forEach(([col, j, base, amp]) => {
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
    pon('sim-fc', paro ? '0' : v.fc === null ? '–' : String(v.fc), paro || (v.fc === null ? !v.sinMonitor : v.spo2Min ? v.fc < 100 : v.fc > 120));
    const nada = paro || v.pas === null, sinOx = paro || v.spo2 === null;
    pon('sim-pa-t', v.pa ? v.pa[0] : 'PA', false);
    pon('sim-pa', v.pa ? v.pa[1] : nada ? '–/–' : `${v.pas}/${v.pad}`, !v.pa && (nada || v.pas < 90));
    pon('sim-ox', sinOx ? '–' : `${v.spo2}%`, !v.sinMonitor && (sinOx || v.spo2 < (v.spo2Min || 90)));
    const [nom, val, mal] = v.extra || (v.co2 != null ? ['CO₂', String(v.co2), false] : ['FR', String(v.fr), v.fr > 24 || !v.fr]);
    pon('sim-fr-t', nom, false);
    pon('sim-fr', paro && !v.extra ? '0' : val, paro || mal);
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
    const v = monitor(dt);

    respira += dt * v.fr / 60 * Math.PI * 2;
    const s = st.fin === 'paro' ? 0 : Math.sin(respira), late = st.fin === 'paro' ? 0 : campana(trazo.fase % 1, .45, .12);
    E.cuerpo.scale.set(1 + .003 * s, 1, 1 + .01 * s);
    E.cuadro({ st, v, s, late, dt, reloj, ocupado });

    const tam = ren.domElement, k = ren.getPixelRatio();
    if (tam.width !== Math.floor(w * k) || tam.height !== Math.floor(h * k)) ren.setSize(w, h, false);
    moverCamara(dt, w, h);
    E.cam.updateMatrixWorld();
    E.pac.updateMatrixWorld();
    ubicarMarcas(w, h);
    ren.render(E.esc, E.cam);
    aligerar(ahora);
}

/* Si el equipo va lento, baja la definición por pasos y por último quita las sombras. */
const ritmo = { t: 0, n: 0 };
function aligerar(ahora) {
    ritmo.n++;
    const s = (ahora - ritmo.t) / 1000;
    if (s < 2) return;
    if (s < 4 && ritmo.n / s < 24 && document.hasFocus()) {
        const k = ren.getPixelRatio();
        if (k > .8) ren.setPixelRatio(Math.max(.8, k - .5));
        else ren.shadowMap.autoUpdate = false;
    }
    ritmo.t = ahora; ritmo.n = 0;
}

/* Para pruebas desde la consola. */
export const depurar = () => ({ E, st, cam, usar, elegir, continuar, ocupado: () => ocupado, simHecho });
