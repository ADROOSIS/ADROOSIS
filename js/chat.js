/* ADROOSIS · chat. Busca en el contenido de la app y la IA (servidor/worker.js) redacta solo con lo encontrado. */
(function () {
  'use strict';
  const SERVIDOR = 'https://adroosis-chat.adroosis.workers.dev';

  /* ---------- Fichas: el índice del buscador, más algoritmos y lecciones ---------- */
  // Mismos de tools/guias-publicas.js (lo vigila tools/check-chat.js). Los demás tienen dosis sin contrastar.
  const ALG_REVISADOS = ['anafilaxia', 'estatus', 'deshidratacion', 'hipo_cad', 'preeclampsia', 'hpp',
    'dolor_toracico', 'fiebre_lactante', 'ofidismo', 'organofosforados', 'rabia_tetanos', 'hiperpotasemia'];
  const SOLO_ABRIR = 'Contenido sin contrastar todavía con sus fuentes: solo se puede abrir la ficha, no citarla.';
  const LECCION = 'Lección didáctica: solo se puede abrir. No sirve para indicar conductas en un paciente.';
  const linea = (k, v) => (v && v.length ? `${k}: ${Array.isArray(v) ? v.join('; ') : v}` : '');
  // Quita etiquetas sin tocar los «< 65» del texto clínico (gsPlain sí los borraría)
  const plano = (s) => String(s ?? '').replace(/<\/?[a-z][^>]*>/gi, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&[a-z]+;/gi, ' ').replace(/\s+/g, ' ').trim();
  const junta = (...l) => l.filter(Boolean).join('\n');

  const textoFarmaco = (v) => (v.verificado === false
    ? junta(linea('Indicaciones', v.indicaciones), SOLO_ABRIR)
    : junta(linea('Indicaciones', v.indicaciones), linea('Dosis en ADULTOS', v.adult), linea('Dosis en NIÑOS', v.ped),
      linea('Falla renal', v.renal), linea('Embarazo', v.embarazo), linea('Alertas', v.warning),
      linea('Interacciones', v.interacciones), linea('Presentación', v.presentacion), linea('Alcance de la revisión', v.alcance)));

  const POB = { adulto: 'ADULTOS', pediatrico: 'NIÑOS', gestante: 'GESTANTES' };
  function textoAlgoritmo(a) {
    if (!ALG_REVISADOS.includes(a.id)) return junta(a.alcance, SOLO_ABRIR);
    const pob = (d) => (Array.isArray(d) || typeof d === 'string' ? [].concat(d).join('. ')
      : d ? Object.entries(d).map(([k, x]) => `${POB[k]}: ${[].concat(x).join('. ')}`).join('\n') : '');
    const ir = (id) => `«${a.nodos[id].corto}»`;
    const dosis = (d) => `Dosis de ${d.n}: ${d.fijo ? a.pob.map((p) => `${POB[p]}: ${plano(d.f(0, p))}`).join('; ') : 'la app la calcula con el peso'}. ${d.nota || ''}`;
    return junta(a.alcance, ...Object.values(a.nodos).map((n) => junta(`» «${n.corto}»: ${pob(n.t)}`, pob(n.det), ...(n.dosis || []).map(dosis),
      ...(n.opts || []).map((o) => `- Si «${plano(o.t)}»: sigue en ${ir(o.to)}`), n.sig && `Después: ${ir(n.sig)}`)));
  }

  let fichas = null;
  function todas() {
    if (fichas) return fichas;
    if (!_gsIndex) gsBuildIndex();
    const farmacos = new Map(vademecumData.map((v) => [v.name, v]));
    fichas = _gsIndex.filter((e) => !/^(Módulo|Perla): /.test(e.title)).map((e) => ({
      titulo: e.title, tipo: GS_GROUPS[e.g].label, clave: e.keys, abrir: e.go,
      texto: e.g === 'vad' ? textoFarmaco(farmacos.get(e.title)) : plano(junta(e.sub, e.body)),
    }));
    ALG_DATA.forEach((a) => fichas.push({
      titulo: a.titulo, tipo: 'Algoritmo', clave: a.kw, texto: textoAlgoritmo(a),
      abrir: () => { switchTab('algoritmos'); algOpen(a.id); },
    }));
    (window.ESTUDIO_LECCIONES || []).forEach((l) => {
      const r = l.lee(Object.fromEntries(l.controles.map((c) => [c.k, c.val])));
      fichas.push({
        titulo: `Lección: ${l.titulo}`, tipo: 'Estudio', clave: '',
        texto: plano(junta(l.gancho, r.n, ...l.quiz.map((q) => `${q[0]} ${q[1][0]}. ${q[2] || ''}`))),
        abrir: () => { switchTab('estudio'); estudioLeccion(l.id); },
      });
    });
    fichas.forEach((f) => { f.t = ` ${gsNorm(f.titulo)}`; f.k = ` ${gsNorm(f.clave)}`; f.b = ` ${gsNorm(f.texto)}`; });
    return fichas;
  }

  /* ---------- Búsqueda: basta con que coincidan algunas palabras; pesan más las poco comunes ---------- */
  const VACIAS = new Set(('que cual cuales como cuando donde quien cuanto cuanta para por con sin los las del una uno unos unas este esta esto ese esa eso '
    + 'tiene tengo hay ser son esta estan fue puedo puede debo debe hago hacer hace dar doy darle dan le les me mi su sus se si no muy mas pero '
    + 'paciente pacientes persona llega llego necesito quiero saber dime favor gracias hola tratamiento manejo dosis').split(' '));
  const raiz = (w) => (w.length > 5 ? w.replace(/(es|s|as|os|a|o)$/, '') : w);

  function buscar(q, max = 5) {
    const palabras = [...new Set(gsNorm(q).split(' ').filter((w) => w.length > 2 && !VACIAS.has(w) && !/^\d+$/.test(w)).map(raiz))];
    const F = todas(), puntos = new Map();
    for (const w of palabras) {
      const p = ` ${w}`, con = F.filter((f) => f.t.includes(p) || f.k.includes(p) || f.b.includes(p));
      const rareza = Math.log(1 + F.length / (con.length || 1));
      for (const f of con) puntos.set(f, (puntos.get(f) || 0) + rareza * (f.t.includes(p) ? 5 : f.k.includes(p) ? 2.5 : 1));
    }
    const orden = [...puntos].sort((a, b) => b[1] - a[1]);
    return orden.filter((o) => o[1] >= orden[0][1] * 0.3).slice(0, max).map((o) => o[0]);
  }

  /* ---------- Control de la respuesta ---------- */
  const CITA = /\[\d+(?:\s*,\s*\d+)*\]/g; // [1] o [1, 2]
  const numeros = (s) => (s.replace(CITA, ' ').match(/\d+(?:[.,]\d+)*/g) || []).map((n) => n.replace(/,/g, '.'));
  // Válida solo si cita fichas que existen y todas sus cifras están en las fichas citadas o en la pregunta.
  function valida(resp, pregunta, usadas) {
    const citas = [...new Set((resp.match(CITA) || []).flatMap((c) => c.match(/\d+/g).map(Number)))];
    if (!citas.length || citas.some((c) => !usadas[c - 1])) return null;
    const hay = new Set(numeros([pregunta, ...citas.map((c) => `${usadas[c - 1].titulo} ${usadas[c - 1].texto}`)].join(' ')));
    // Un rango (22 a 28) debe estar completo en la ficha: así no se arma uno nuevo con la cifra de la pregunta
    const rangos = (s) => [...s.replace(CITA, ' ').replace(/,/g, '.').matchAll(/(\d+(?:\.\d+)?)\s*(?:-|–|a)\s*(\d+(?:\.\d+)?)/g)].map((m) => `${m[1]}-${m[2]}`);
    const hayRango = new Set(rangos(citas.map((c) => usadas[c - 1].texto).join(' \n ')));
    return numeros(resp.replace(/^\s*\d+[.)]\s/gm, '')).every((n) => hay.has(n)) && rangos(resp).every((r) => hayRango.has(r)) ? citas : null;
  }
  // Documentos y teléfonos no salen del dispositivo
  const sinDocumentos = (s) => s.replace(/\d(?:[ .-]?\d){7,}/g, '[número omitido]');

  /* ---------- Servidor ---------- */
  async function pedir(datos) {
    const r = await fetch(SERVIDOR, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos), signal: AbortSignal.timeout(25000),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || 'ia');
    return j.texto;
  }

  const CORTE = 12000;
  async function contestar(pregunta, previas) {
    const limpia = sinDocumentos(pregunta);
    let entendida = {};
    const cruda = await pedir({ accion: 'entender', pregunta: limpia, previas });
    try { entendida = JSON.parse(cruda.match(/\{[\s\S]*\}/)[0]); } catch { /* se busca con las palabras originales */ }
    if (entendida.tipo === 'saludo') return { t: '¡Hola! Pregúntame como le dirías a un compañero de turno: un síntoma, un fármaco, una escala o un algoritmo.' };
    if (entendida.tipo === 'otro') return { t: 'Solo respondo temas clínicos que estén en ADROOSIS.' };
    const usadas = buscar(`${limpia} ${entendida.terminos || ''}`);
    if (!usadas.length) return { t: 'Eso no lo tengo en ADROOSIS. Prueba con otras palabras.' };
    const texto = (f) => (f.tipo === 'Estudio' && entendida.tipo !== 'estudio' ? LECCION
      : f.texto.length > CORTE ? `${f.texto.slice(0, CORTE)}… (texto cortado)` : f.texto);
    const resp = await pedir({
      accion: 'responder', pregunta: limpia, previas,
      fichas: usadas.map((f) => ({ titulo: `${f.titulo} (${f.tipo})`, texto: texto(f) })),
    });
    if (/NO_ESTA/.test(resp)) return { t: 'No encontré esa respuesta en ADROOSIS. Esto es lo más cercano:', f: usadas };
    const citas = valida(resp, limpia, usadas);
    if (!citas) return { t: 'No pude confirmar la respuesta con las fichas, así que no te la muestro. Revísalas directamente:', f: usadas };
    return { t: resp, f: usadas, citas };
  }

  window.CHAT = { buscar, valida, sinDocumentos, todas, contestar, ALG_REVISADOS };

  /* ---------- Ventana ---------- */
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const formato = (s) => esc(s).replace(/\$\s*\\(leq?|geq?)\s*\$/g, (_, x) => (x[0] === 'l' ? '≤' : '≥')).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^\s*[-*]\s+/gm, '• ').replace(/\n+/g, '<br>');
  const ERRORES = {
    limite: 'Vas muy rápido: espera un minuto. Mientras tanto, esto encontré:',
    red: 'No pude conectar con el asistente. Esto encontré con el buscador, que funciona sin internet:',
    ia: 'El asistente no está disponible ahora o llegó a su tope del día. Esto encontré con el buscador:',
  };
  const previas = [];
  let ocupado = false;

  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'chat-btn';
  boton.setAttribute('aria-label', 'Abrir el asistente');
  boton.innerHTML = '<i class="fa-solid fa-comment-medical" aria-hidden="true"></i>';
  const dlg = document.createElement('dialog');
  dlg.className = 'chat-dlg';
  dlg.setAttribute('aria-labelledby', 'chat-titulo');
  dlg.innerHTML = `
    <header><h2 id="chat-titulo"><i class="fa-solid fa-comment-medical" aria-hidden="true"></i> Pregúntale a ADROOSIS</h2>
      <button type="button" class="chat-x" aria-label="Cerrar"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></header>
    <div class="chat-msgs" role="log" aria-live="polite" tabindex="0">
      <div class="chat-m">Escribe con tus palabras. Respondo solo con lo que hay en ADROOSIS y te muestro de dónde sale.</div>
      <div class="chat-ej">${['Niño con diarrea y ojos hundidos, ¿qué hago?', '¿Cuánta adrenalina en anafilaxia?', 'Me mordió un perro callejero'].map((e) => `<button type="button">${e}</button>`).join('')}</div>
    </div>
    <form><label class="sr-only" for="chat-in">Tu pregunta</label>
      <input id="chat-in" maxlength="500" autocomplete="off" placeholder="Escribe tu pregunta…" required>
      <button type="submit" aria-label="Enviar"><i class="fa-solid fa-paper-plane" aria-hidden="true"></i></button></form>
    <p class="chat-nota">No escribas nombres ni documentos de pacientes: la pregunta se envía a un servicio de IA. Puede equivocarse; confirma siempre en la ficha.</p>`;
  document.body.append(boton, dlg);
  const msgs = dlg.querySelector('.chat-msgs'), entrada = dlg.querySelector('#chat-in');

  function mensaje(html, clase = '') {
    const m = document.createElement('div');
    m.className = `chat-m ${clase}`;
    m.innerHTML = html;
    msgs.append(m);
    m.scrollIntoView({ block: 'nearest' });
    return m;
  }

  function pintar(m, { t, f = [], citas }) {
    m.classList.remove('is-pensando');
    const orden = citas || f.map((_, i) => i + 1);
    m.innerHTML = formato(t) + (orden.length && f.length ? `<div class="chat-fichas">${orden.map((n) => `<button type="button" data-n="${n}"><b>${n}</b><span>${esc(f[n - 1].titulo)}<small>${esc(f[n - 1].tipo)}</small></span></button>`).join('')}</div>` : '');
    m.querySelectorAll('[data-n]').forEach((b) => b.addEventListener('click', () => { dlg.close(); f[b.dataset.n - 1].abrir(); }));
    m.scrollIntoView({ block: 'nearest' });
  }

  async function enviar(pregunta) {
    if (ocupado || !pregunta) return;
    ocupado = true;
    entrada.value = '';
    mensaje(esc(pregunta), 'is-yo');
    const m = mensaje('Buscando en ADROOSIS…', 'is-pensando');
    try {
      pintar(m, await contestar(pregunta, previas.slice(-2)));
      previas.push(sinDocumentos(pregunta));
    } catch (e) {
      const f = buscar(pregunta);
      const motivo = ERRORES[e.message] || (e instanceof TypeError || e.name === 'TimeoutError' ? ERRORES.red : ERRORES.ia);
      pintar(m, f.length ? { t: motivo, f } : { t: `${motivo.split(/[.:]/)[0]}, y el buscador no encontró nada con esas palabras.` });
    } finally { ocupado = false; }
  }

  boton.addEventListener('click', () => { dlg.showModal(); entrada.focus(); });
  dlg.querySelector('.chat-x').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); enviar(entrada.value.trim()); });
  dlg.querySelectorAll('.chat-ej button').forEach((b) => b.addEventListener('click', () => enviar(b.textContent)));
})();
