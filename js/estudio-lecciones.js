/* =========================================================
   ADROOSIS | Lecciones animadas del módulo Estudio (motor)
   Simulador interactivo, preguntas y repaso espaciado.
   El progreso se guarda solo en este dispositivo.
   Depende de js/estudio-lecciones-data.js
   ========================================================= */
(function () {
  'use strict';

  const L = window.ESTUDIO_LECCIONES || [];
  const CLAVE = 'adroosis_estudio_repaso';
  const DIAS = [0, 1, 3, 7, 16, 35]; // días hasta el siguiente repaso, según la caja
  const DIA = 86400000;

  let prog = {};
  try { prog = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { prog = {}; }
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(prog)); } catch (e) {} };

  let dlg, lec, st, pausa = false, anim = 0, auto = 0, audio = null, espera = 0;
  let cola = [], pos = 0, aciertos = 0;

  const $ = (id) => document.getElementById(id);
  const num = (c, v) => Number(v).toFixed(c.d || 0).replace('.', ',') + (c.u ? ' ' + c.u : '');
  const sabidas = (l) => l.quiz.filter((q, i) => (prog[l.id + ':' + i] || {}).caja > 0).length;
  const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Tarjetas en la pestaña Estudio ---------- */

  const preguntas = () => L.flatMap((l) => l.quiz.map((q, i) => ({ l, q, id: l.id + ':' + i })));

  const tarjeta = (l) => {
    const n = sabidas(l);
    return `<button type="button" class="lec-card" onclick="estudioLeccion('${l.id}')">
        <span class="lec-card-ico"><i class="fa-solid ${l.icono}"></i></span>
        <span class="lec-card-txt"><b>${l.titulo}</b><span>${l.gancho}</span>
        <span class="lec-card-prog" role="img" aria-label="${n} de ${l.quiz.length} preguntas dominadas">${l.quiz.map((q, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span></span>
        <i class="fa-solid fa-play lec-card-play"></i></button>`;
  };

  /* Llena cada contenedor data-lecciones="id id…" que haya en la app */
  window.estudioLecTarjetas = () => document.querySelectorAll('[data-lecciones]').forEach((box) => {
    box.innerHTML = box.dataset.lecciones.split(' ').map((id) => tarjeta(L.find((l) => l.id === id))).join('');
  });

  window.estudioLeccionesPintar = function (area) {
    const box = $('estudio-lecciones');
    if (!box) return;
    box.innerHTML = L.filter((l) => l.area === area).map(tarjeta).join('');
    const todas = preguntas(), ok = L.reduce((a, l) => a + sabidas(l), 0);
    const v = todas.filter((p) => prog[p.id] && prog[p.id].vence <= Date.now()).length;
    $('estudio-repaso-txt').textContent = v ? `${v} ${v === 1 ? 'pregunta te toca' : 'preguntas te tocan'} hoy` : `${ok} de ${todas.length} preguntas dominadas`;
    $('estudio-repaso-barra').style.width = (100 * ok / todas.length) + '%';
  };

  /* ---------- Ventana ---------- */

  function ventana() {
    if (dlg) return;
    dlg = document.createElement('dialog');
    dlg.className = 'lec-dlg';
    dlg.setAttribute('aria-labelledby', 'lec-titulo');
    dlg.innerHTML = '<header class="lec-top"><h3 id="lec-titulo"></h3><button type="button" class="lec-x" onclick="estudioLeccionCerrar()" aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button></header><div id="lec-cuerpo" class="lec-cuerpo"></div>';
    document.body.appendChild(dlg);
    dlg.addEventListener('close', () => {
      detener();
      document.body.style.overflow = '';
      if (window.renderEstudio) window.renderEstudio();
      window.estudioLecTarjetas();
    });
  }

  function abrir(titulo) {
    ventana();
    detener();
    $('lec-titulo').textContent = titulo;
    if (!dlg.open) { dlg.showModal(); document.body.style.overflow = 'hidden'; }
    $('lec-cuerpo').scrollTop = 0;
  }

  function detener() {
    pararAuto();
    callar();
  }

  window.estudioLeccionCerrar = () => dlg && dlg.close();

  /* ---------- Simulador ---------- */

  window.estudioLeccion = function (id) {
    lec = L.find((l) => l.id === id);
    if (!lec) return;
    st = {};
    lec.controles.forEach((c) => { st[c.k] = c.val; });
    pausa = quieto();
    abrir(lec.titulo);
    $('lec-cuerpo').innerHTML = `
      <div class="lec-escena"><svg id="lec-svg" viewBox="0 0 400 230" role="img"></svg></div>
      <div class="lec-barra">
        <button type="button" id="lec-pausa" onclick="estudioLecPausa()"></button>
        ${lec.auto ? '<button type="button" id="lec-auto" onclick="estudioLecAuto()"><i class="fa-solid fa-forward"></i> Recorrer</button>' : ''}
        ${lec.sonido ? '<button type="button" id="lec-audio" onclick="estudioLecAudio()"><i class="fa-solid fa-volume-high"></i> Escuchar</button>' : ''}
      </div>
      ${lec.presets ? `<div class="lec-chips" role="group" aria-label="Escenarios">${lec.presets.map((p, i) => `<button type="button" onclick="estudioLecPreset(${i})">${p[0]}</button>`).join('')}</div>` : ''}
      <div class="lec-controles">${lec.controles.map((c, i) => c.ops
        ? `<div><p id="lec-l${i}">${c.label}</p><div class="lec-chips" role="group" aria-labelledby="lec-l${i}">${c.ops.map((o, j) => `<button type="button" id="lec-o${i}-${j}" onclick="estudioLecOpcion(${i},${j})">${o[1]}</button>`).join('')}</div></div>`
        : `<div><label for="lec-c${i}">${c.label}<output id="lec-v${i}"></output></label><input type="range" id="lec-c${i}" min="${c.min}" max="${c.max}" step="${c.step}" oninput="estudioLecMover(${i},this.value)"></div>`).join('')}</div>
      <div id="lec-lee" class="lec-lee"></div>
      <button type="button" class="lec-cta" onclick="estudioLecQuiz()"><i class="fa-solid fa-graduation-cap"></i> Ponme a prueba</button>
      <p class="lec-fuente">Fuente: ${lec.fuente}. Modelo didáctico: no lo uses para decidir conductas en un paciente.</p>`;
    pintar();
    pintarPausa();
  };

  function pintar() {
    const svg = $('lec-svg');
    if (!svg) return;
    // Retraso negativo: al redibujar, la animación sigue donde iba en vez de reiniciarse
    svg.style.setProperty('--t0', -(performance.now() / 1000).toFixed(2) + 's');
    svg.innerHTML = lec.dibuja(st);
    lec.controles.forEach((c, i) => {
      if (c.ops) c.ops.forEach((o, j) => $(`lec-o${i}-${j}`).setAttribute('aria-pressed', o[0] === st[c.k]));
      else {
        $('lec-c' + i).value = st[c.k];
        $('lec-c' + i).setAttribute('aria-valuetext', num(c, st[c.k]));
        $('lec-v' + i).textContent = num(c, st[c.k]);
      }
    });
    const r = lec.lee(st);
    svg.setAttribute('aria-label', lec.titulo + ': ' + r.t);
    $('lec-lee').innerHTML = `<h4 aria-live="polite">${r.t}</h4><dl>${r.f.map((f) => `<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join('')}</dl><p>${r.n}</p>`;
  }

  function pintarPausa() {
    const svg = $('lec-svg');
    svg.classList.toggle('is-pausa', pausa);
    if (pausa) svg.pauseAnimations(); else svg.unpauseAnimations();
    $('lec-pausa').innerHTML = pausa ? '<i class="fa-solid fa-play"></i> Animar' : '<i class="fa-solid fa-pause"></i> Pausar';
  }

  function pararAuto() {
    clearInterval(auto);
    auto = 0;
    cancelAnimationFrame(anim);
    const b = $('lec-auto');
    if (b) b.innerHTML = '<i class="fa-solid fa-forward"></i> Recorrer';
  }

  window.estudioLecPausa = () => { pausa = !pausa; if (pausa) pararAuto(); pintarPausa(); };
  window.estudioLecMover = (i, v) => {
    pararAuto();
    st[lec.controles[i].k] = Number(v);
    pintar();
    resonar();
  };
  window.estudioLecOpcion = (i, j) => {
    pararAuto();
    const c = lec.controles[i];
    st[c.k] = c.ops[j][0];
    pintar();
    resonar();
  };

  window.estudioLecPreset = function (i) {
    pararAuto();
    const fin = lec.presets[i][1], ini = Object.assign({}, st), t0 = performance.now(), dur = quieto() ? 1 : 700;
    (function paso(t) {
      const p = Math.min(1, Math.max(0, (t - t0) / dur)), e = 1 - Math.pow(1 - p, 3);
      lec.controles.forEach((c) => {
        if (!(c.k in fin)) return;
        if (c.ops || p === 1) st[c.k] = fin[c.k];
        else st[c.k] = Math.round((ini[c.k] + (fin[c.k] - ini[c.k]) * e) / c.step) * c.step;
      });
      pintar();
      if (p < 1) anim = requestAnimationFrame(paso);
      else resonar();
    })(t0);
  };

  window.estudioLecAuto = function () {
    if (auto) return pararAuto();
    pararAuto();
    const c = lec.controles.find((x) => x.k === lec.auto);
    if (st[c.k] >= c.max) st[c.k] = c.min;
    $('lec-auto').innerHTML = '<i class="fa-solid fa-stop"></i> Detener';
    auto = setInterval(() => {
      st[c.k] = Math.min(c.max, st[c.k] + c.step);
      pintar();
      if (st[c.k] >= c.max) pararAuto();
    }, 9000 / ((c.max - c.min) / c.step));
  };

  /* ---------- Sonido: un ciclo sintetizado con la misma envolvente del dibujo ---------- */

  /* Si ya suena, rehace el ciclo con el nuevo estado cuando el control se queda quieto */
  function resonar() {
    clearTimeout(espera);
    if (audio) espera = setTimeout(() => { if (audio) { callar(); sonar(); } }, 150);
  }

  function callar() {
    if (audio) { audio.close(); audio = null; }
    const b = $('lec-audio');
    if (b) b.innerHTML = '<i class="fa-solid fa-volume-high"></i> Escuchar';
  }

  function sonar() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audio = new AC();
    const sr = audio.sampleRate, n = Math.round(sr * (lec.ciclo ? lec.ciclo(st) : 1));
    const buf = audio.createBuffer(1, n, sr), d = buf.getChannelData(0), hz = lec.hz ? lec.hz(st) : 0;
    const r = 0.985, k = 2 * r * Math.cos(2 * Math.PI * hz / sr); // resonador: ruido filtrado alrededor de hz
    const ruido = new Float32Array(n);
    let a = 0, b = 0, max = 1e-6;
    for (let i = 0; i < n; i++) {
      const y = Math.random() * 2 - 1 + k * a - r * r * b;
      b = a; a = y; ruido[i] = y;
      max = Math.max(max, Math.abs(y));
    }
    for (let i = 0; i < n; i++) {
      const t = i / sr, e = lec.sonido(st, t);
      d[i] = Math.max(-1, Math.min(1, (e.s1 * Math.sin(2 * Math.PI * 62 * t) + e.s2 * Math.sin(2 * Math.PI * 88 * t) + e.clic * Math.sin(2 * Math.PI * 320 * t)) * .9 + (hz ? e.soplo * ruido[i] / max : 0)));
    }
    const src = audio.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(audio.destination);
    src.start();
    $('lec-audio').innerHTML = '<i class="fa-solid fa-volume-xmark"></i> Silenciar';
  }

  window.estudioLecAudio = () => { if (audio) callar(); else sonar(); };

  /* ---------- Preguntas y repaso espaciado ---------- */

  const barajar = (a) => {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };

  window.estudioLecQuiz = () => empezar(preguntas().filter((p) => p.l === lec), lec.titulo + ' · prueba');

  /* Primero lo vencido, después lo nuevo y al final lo más próximo a vencer. Con ids, solo esas lecciones. */
  window.estudioRepaso = function (ids) {
    const ahora = Date.now(), peso = (p) => prog[p.id] ? prog[p.id].vence : ahora;
    empezar(barajar(preguntas().filter((p) => !ids || ids.includes(p.l.id))).sort((x, y) => peso(x) - peso(y)).slice(0, 10), ids ? 'Repaso de cardiología' : 'Repaso del día');
  };

  function empezar(lista, titulo) {
    cola = lista;
    pos = 0;
    aciertos = 0;
    abrir(titulo);
    preguntar();
  }

  function preguntar() {
    const p = cola[pos];
    if (!p) return resumen();
    const orden = barajar(p.q[1].map((o, i) => i));
    $('lec-cuerpo').innerHTML = `
      <div class="lec-avance"><i style="width:${100 * pos / cola.length}%"></i></div>
      <p class="lec-meta">${pos + 1} de ${cola.length} · ${p.l.titulo}</p>
      <h4 class="lec-preg" id="lec-preg" tabindex="-1">${p.q[0]}</h4>
      <div class="lec-resp">${orden.map((i) => `<button type="button" data-i="${i}" onclick="estudioLecResponder(this)">${p.q[1][i]}</button>`).join('')}</div>
      <div id="lec-explica" aria-live="polite"></div>`;
    $('lec-preg').focus({ preventScroll: true });
  }

  window.estudioLecResponder = function (btn) {
    const p = cola[pos], ok = btn.dataset.i === '0', antes = prog[p.id] || { caja: 0, vence: 0 };
    if (ok) aciertos++;
    // Acertar antes de tiempo no adelanta la caja: lo que fija la memoria es esperar
    if (!ok || antes.vence <= Date.now()) {
      const caja = ok ? Math.min(antes.caja + 1, DIAS.length - 1) : 0;
      prog[p.id] = { caja, vence: Date.now() + DIAS[caja] * DIA };
      guardar();
    }
    document.querySelectorAll('.lec-resp button').forEach((b) => {
      b.disabled = true;
      if (b.dataset.i === '0') { b.classList.add('ok'); b.insertAdjacentHTML('beforeend', ' <i class="fa-solid fa-check" aria-label="correcta"></i>'); }
      else if (b === btn) { b.classList.add('mal'); b.insertAdjacentHTML('beforeend', ' <i class="fa-solid fa-xmark" aria-label="incorrecta"></i>'); }
    });
    $('lec-explica').innerHTML = `<div class="lec-lee"><h4>${ok ? '¡Correcto!' : 'Casi. Vuelve a salir pronto.'}</h4><p>${p.q[2]}</p></div>
      <div class="lec-barra"><button type="button" class="lec-cta" id="lec-sig" onclick="estudioLecSiguiente()">${pos + 1 < cola.length ? 'Siguiente' : 'Ver resultado'}</button>${ok ? '' : `<button type="button" onclick="estudioLeccion('${p.l.id}')"><i class="fa-solid fa-play"></i> Ver la lección</button>`}</div>`;
    $('lec-sig').focus();
  };

  window.estudioLecSiguiente = () => { pos++; preguntar(); };

  function resumen() {
    const n = cola.length, pct = aciertos / n;
    $('lec-cuerpo').innerHTML = `<div class="lec-fin">
      <svg viewBox="0 0 120 120" role="img" aria-label="${aciertos} de ${n}"><circle cx="60" cy="60" r="50" class="lec-aro"/>${aciertos ? `<circle cx="60" cy="60" r="50" class="lec-aro on" style="--p:${314 * (1 - pct)}"/>` : ''}<text x="60" y="68" text-anchor="middle">${aciertos}/${n}</text></svg>
      <h4>${pct === 1 ? '¡Dominado!' : pct >= .6 ? 'Vas muy bien' : 'Buen comienzo: repásalo otra vez'}</h4>
      <p>Lo que acertaste volverá en unos días, cada vez más espaciado. Lo que fallaste sale en el próximo repaso.</p>
      <button type="button" class="lec-cta" onclick="estudioLeccionCerrar()">Terminar</button></div>`;
  }
})();
