/* =========================================================
   ADROOSIS | Plantillas: pantalla. Los datos y la redacción viven en js/plantillas-datos.js.
   Nada de lo que se escribe aquí se guarda ni sale del equipo.
   ========================================================= */
(function () {
  'use strict';
  const P = window.PLT, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const FREC = ['dolor_toracico', 'disnea', 'abdomen', 'cefalea', 'fiebre', 'fiebre_ped', 'vomito_diarrea', 'trauma', 'urinario', 'tos', 'garganta', 'lumbar', 'pa_alta', 'mareo'];
  const COMUN = ['motivo', 'sexo', 'edad', 'edadu', 'emb', 'sem', 'fum', 'tiempo', 'inicio', 'pas', 'pad', 'fc', 'fr', 'sat', 'o2', 'temp', 'glu', 'peso', 'talla'];
  const ficha = (id) => P.MOTIVOS[id] || P.NOTAS[id];

  let V = {}, R = null, doc = 'nota', MANO = {}, elegida = false, puestos = {}, porRuta = [];

  /* ---------- Piezas del formulario ---------- */
  const chip = (k, v, tipo, mal) => `<button type="button" class="plt-chip${mal ? ' plt-mal' : ''}" data-k="${k}" data-v="${esc(v)}" data-t="${tipo}" aria-pressed="false">${esc(v)}</button>`;
  const chips = (k, ops, tipo) => `<div class="plt-chips">${ops.map((o) => chip(k, o, tipo)).join('')}</div>`;
  const texto = (k, l, ph, attr) => `<label class="plt-campo"><span>${esc(l)}</span><input type="text" data-k="${k}" data-t="t" placeholder="${esc(ph || '')}" autocomplete="off" ${attr || ''}></label>`;
  const area = (k, l, ph) => `<label class="plt-campo plt-ancho"><span>${esc(l)}</span><textarea rows="2" data-k="${k}" data-t="t" placeholder="${esc(ph || '')}"></textarea></label>`;
  const grupo = (l, h, id) => `<div class="plt-ancho" role="group" aria-label="${esc(l)}"${id ? ` id="${id}"` : ''}><span class="plt-lbl">${esc(l)}</span>${h}</div>`;
  const paso = (t, h, abierto) => `<details class="plt-paso" ${abierto ? 'open' : ''}><summary>${esc(t)}</summary><div class="plt-cuerpo">${h}</div></details>`;
  const campo = ([k, l, t, , ops]) => (t === 'a' ? area('c_' + k, l) : t === 't' ? texto('c_' + k, l) : grupo(l, chips('c_' + k, ops, t)));

  const datos = () => `${grupo('Sexo', `<div class="plt-chips"><button type="button" class="plt-chip" data-k="sexo" data-v="F" data-t="u">Femenino</button><button type="button" class="plt-chip" data-k="sexo" data-v="M" data-t="u">Masculino</button></div>`)}
    ${texto('edad', 'Edad', '62', 'inputmode="decimal"')}
    <label class="plt-campo"><span>Unidad</span><select data-k="edadu" data-t="t"><option>años</option><option>meses</option><option>días</option></select></label>
    <div id="plt-emb" class="plt-ancho plt-cuerpo" style="padding:0">${grupo('Embarazo', chips('emb', ['descartado con prueba', 'posible, falta prueba', 'embarazada'], 'u'))}${texto('fum', 'Última menstruación', 'fecha')}${texto('sem', 'Semanas de embarazo', '', 'inputmode="numeric"')}</div>`;

  const triada = (ls) => `<div class="plt-ancho"><div class="plt-fila-t"><span class="plt-lbl">¿Tiene o niega?</span><button type="button" class="plt-mini" data-acc="niega">Pregunté el resto: lo niega</button></div>
    ${ls.map((x) => { const n = P.sint(x); return `<div class="plt-tri${P.alarma(x) ? ' plt-alarma' : ''}" role="group" aria-label="${esc(n)}"><span>${P.alarma(x) ? '<i class="fa-solid fa-triangle-exclamation" title="Signo de alarma"></i> ' : ''}${esc(n[0].toUpperCase() + n.slice(1))}</span><button type="button" data-s="${esc(n)}" data-n="1" aria-pressed="false">Sí</button><button type="button" data-s="${esc(n)}" data-n="-1" aria-pressed="false">No</button></div>`; }).join('')}</div>`;

  const signos = (extra) => `<div class="plt-ancho plt-vit">${P.SV.map(([k, l, u]) => `<label class="plt-campo"><span>${l}${u ? ` (${u})` : ''}</span><input type="text" inputmode="decimal" data-k="${k}" data-t="t" autocomplete="off"></label>`).join('')}</div>
    ${grupo('La saturación se tomó con', chips('o2', ['aire ambiente', 'oxígeno'], 'u'))}${(extra || []).map(campo).join('')}<div class="plt-avisos plt-ancho" aria-live="polite"></div>`;

  const sistema = (k) => `<div class="plt-sis plt-ancho" data-sis="${k}"><div class="plt-fila-t"><b>${esc(P.EF[k][0])}</b><button type="button" class="plt-mini" data-acc="normal" data-sis="${k}">Lo examiné: normal</button></div>
    ${P.EF[k][1].map((f, i) => `<div class="plt-chips">${f.map((o, j) => `<button type="button" class="plt-chip ${j ? 'plt-mal' : 'plt-bien'}" data-e="${k}" data-f="${i}" data-v="${esc(o)}" aria-pressed="false">${esc(o)}</button>`).join('')}</div>`).join('')}
    <input type="text" data-k="e_${k}_t" data-t="t" placeholder="Otro hallazgo" aria-label="Otro hallazgo: ${esc(P.EF[k][0])}" autocomplete="off"></div>`;
  const examen = (sis) => { const otros = Object.keys(P.EF).filter((k) => !sis.includes(k)); return `<p class="plt-ayuda plt-ancho">Toca «normal» solo en lo que examinaste. Si algo está alterado, tócalo y reemplaza esa parte.</p>${sis.map(sistema).join('')}<div class="plt-ancho" id="plt-efx"></div>${grupo('Añadir otro sistema', `<div class="plt-chips">${otros.map((k) => `<button type="button" class="plt-chip" data-sis-mas="${k}">+ ${esc(P.EF[k][0])}</button>`).join('')}</div>`)}`; };

  function formulario() {
    const m = P.MOTIVOS[R];
    if (!m) {
      return P.NOTAS[R].secs.map((s, i) => paso(s.t, (i ? '' : datos()) + (s.sv ? signos(s.extra) : s.ef ? examen(s.ef) : (s.tri ? triada(s.tri) : '') + (s.c || []).map(campo).join('')), i < 2)).join('');
    }
    const dolor = !m.dolor ? '' : (m.loc.length ? grupo('Dónde', chips('loc', m.loc, 'm')) : '') + grupo('Cómo es', chips('tipo', m.tipo, 'm')) + (m.irr.length ? grupo('A dónde se va', chips('irr', [...m.irr, 'sin irradiación'], 'm')) : '') + texto('eva', 'Intensidad de 0 a 10', '', 'inputmode="numeric"') + grupo('Empeora con', chips('emp', m.emp, 'm')) + grupo('Mejora con', chips('mej', m.mej, 'm'));
    const extra = P.EXTRA[doc];
    return (extra.length ? `<div class="plt-extra">${paso('Lo que falta para: ' + P.DOCS.find((d) => d[0] === doc)[1], extra.map(campo).join(''), true)}</div>` : '')
      + paso('1. Paciente', datos(), true)
      + paso('2. Enfermedad actual', (m.fr ? '' : area('t_queja', 'Síntoma principal, en palabras médicas')) + texto('tiempo', 'Hace cuánto empezó', '2 horas') + grupo('Cómo empezó', chips('inicio', ['súbito', 'progresivo'], 'u')) + grupo('Cómo ha seguido', chips('curso', ['continuo', 'intermitente', 'en aumento', 'con mejoría'], 'u')) + dolor
        + (m.txt || []).filter((x) => x[2]).map(([k, l]) => texto('t_' + k, l)).join('') + triada(m.sin) + m.ask.map(([l, ops, sinN], i) => grupo(l, chips('q' + i, sinN ? ops : [...ops, 'ninguno'], 'm'))).join('') + texto('previo', 'Episodios previos') + texto('manejo', 'Qué ha tomado o le han hecho'), true)
      + paso('3. Antecedentes', P.ANT.map(([k, l, ops]) => (ops ? grupo(l, chips('a_' + k, [...ops, 'niega'], 'm') + `<input type="text" data-k="a_${k}_t" data-t="t" placeholder="Otro" aria-label="${l}: otro" autocomplete="off">`) : grupo(l, chips('a_' + k, ['niega'], 'm') + `<input type="text" data-k="a_${k}_t" data-t="t" placeholder="Escríbelos" aria-label="${l}" autocomplete="off">`))).join(''))
      + paso('4. Signos vitales', signos(), true)
      + paso('5. Examen físico', examen(m.ef))
      + paso('6. Ayudas diagnósticas', grupo('Pide solo lo que cambie tu conducta', chips('est', m.est, 'm')) + (m.cu ? `<p class="plt-ayuda plt-ancho">${esc(m.cu)}.</p>` : '') + texto('est_t', 'Otra ayuda') + area('res', 'Resultados'))
      + paso('7. Análisis y diagnóstico', area('ana', 'Tu análisis') + (m.dx.length ? grupo('Impresión diagnóstica', chips('dx', m.dx, 'm')) : '') + area('dx_t', 'Otro diagnóstico (uno por línea)') + (P.descarta(m).length ? grupo('Por descartar', chips('des', P.descarta(m), 'm')) : ''))
      + paso('8. Plan', grupo('Conducta', chips('plan', P.PLAN, 'm')) + area('plan_t', 'Órdenes en detalle'));
  }

  /* ---------- Pintar ---------- */
  function pinta() {
    const m = ficha(R), src = [...(m.src ? [['Manual MSD para profesionales', P.MSD + m.src]] : []), ...(m.fue || [])].map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${esc(n)}</a>`).join('; ');
    $('plt-pienso').innerHTML = `<details class="plt-paso plt-pienso" ${matchMedia('(min-width:1024px)').matches ? 'open' : ''}><summary><i class="fa-solid fa-shield-heart"></i> Que no se te pase</summary><ul>${m.no.map(([a, b]) => `<li><b>${esc(a)}:</b> ${esc(b)}.</li>`).join('')}</ul>
      <div class="plt-chips">${(m.link || []).map((x, i) => `<button type="button" class="plt-chip plt-ir" data-ir="${i}"><i class="fa-solid fa-arrow-up-right-from-square"></i> ${esc(x[2])}</button>`).join('')}</div><p class="plt-ayuda">Esto no se copia.${src ? ' Fuentes: ' + src + '.' : ''}</p></details>`;
    $('plt-docs').innerHTML = P.MOTIVOS[R] ? P.DOCS.map(([k, l]) => `<button type="button" class="plt-chip" data-doc="${k}" aria-pressed="${k === doc}">${l}</button>`).join('') : '';
    $('plt-form').innerHTML = formulario();
    (V.efx || []).forEach((k) => $('plt-efx')?.insertAdjacentHTML('beforeend', sistema(k)));
    $('plt-nota').innerHTML = ''; $('plt-cuerpo').hidden = false;
    marca(); redacta();
  }

  function marca() {
    document.querySelectorAll('#plt-form [data-k]').forEach((e) => {
      const v = V[e.dataset.k];
      if (e.dataset.t === 't') { if (e !== document.activeElement) e.value = v || (e.tagName === 'SELECT' ? 'años' : ''); } else e.setAttribute('aria-pressed', e.dataset.t === 'm' ? (v || []).includes(e.dataset.v) : v === e.dataset.v);
    });
    document.querySelectorAll('#plt-form [data-s]').forEach((e) => e.setAttribute('aria-pressed', (V.sin || {})[e.dataset.s] === Number(e.dataset.n)));
    document.querySelectorAll('#plt-form [data-e]').forEach((e) => e.setAttribute('aria-pressed', (V['e_' + e.dataset.e] || []).includes(e.dataset.v)));
    document.querySelectorAll('#plt-form [data-sis-mas]').forEach((e) => { e.hidden = (V.efx || []).includes(e.dataset.sisMas); });
    document.querySelectorAll('#plt-form [data-v][data-t="m"]').forEach((e) => { e.hidden = !P.aplica(V, e.dataset.v); });
    document.querySelectorAll('#plt-form .plt-tri').forEach((e) => { e.hidden = !P.aplica(V, e.getAttribute('aria-label')); });
    document.querySelectorAll('#plt-form .plt-sis').forEach((e) => { e.hidden = (V.sexo === 'M' && e.dataset.sis === 'gine') || (V.sexo === 'F' && e.dataset.sis === 'genital'); });
    if ($('plt-emb')) $('plt-emb').hidden = !P.fertil(V) || R === 'prenatal';
    const av = P.avisosVitales(V);
    document.querySelectorAll('.plt-avisos').forEach((e) => { e.innerHTML = av.map((x) => `<p><i class="fa-solid fa-triangle-exclamation"></i> ${esc(x)}</p>`).join(''); });
  }

  const alto = (t) => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
  function redacta() {
    const mano = MANO[doc] || {}, secs = P.redacta(R, V, doc), caja = $('plt-nota');
    // Una sección corregida a mano se queda aunque su origen quede vacío.
    Object.keys(mano).forEach((id) => { if (!secs.some((s) => s[0] === id)) secs.push([id, mano[id].t, '']); });
    const orden = secs.map((s) => s[0]).join();
    if (caja.dataset.orden !== orden || !caja.children.length) {
      caja.dataset.orden = orden;
      caja.innerHTML = secs.map(([id, t]) => `<div class="plt-sec" data-id="${id}"><div class="plt-fila-t"><b>${esc(t)}</b><span><button type="button" class="plt-mini" data-acc="auto" hidden>Volver a la automática</button><button type="button" class="plt-mini" data-acc="copia" aria-label="Copiar ${esc(t)}"><i class="fa-regular fa-copy"></i> Copiar</button></span></div><textarea aria-label="${esc(t)}" data-t="${esc(t)}" spellcheck="true"></textarea></div>`).join('') || '<p class="plt-ayuda">La nota se escribe aquí a medida que tocas opciones.</p>';
    }
    secs.forEach(([id, , x]) => {
      const e = caja.querySelector(`[data-id="${id}"]`), t = e.querySelector('textarea');
      e.querySelector('[data-acc="auto"]').hidden = !(id in mano);
      if (t !== document.activeElement) { t.value = id in mano ? mano[id].v : x; alto(t); }
    });
    const f = P.faltantes(R, V);
    $('plt-falta').innerHTML = f.length ? `<b>Aún falta:</b> ${esc(f.join(', '))}.` : '<b>Completa.</b> Léela una vez antes de copiarla.';
  }

  /* ---------- Copiar ---------- */
  function copia(x) {
    if (!x.trim()) return hcToast('Todavía no hay nada para copiar');
    const viejo = () => { const t = document.createElement('textarea'); t.value = x; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); hcToast(ok ? 'Copiado ✓' : 'No se pudo copiar: selecciona el texto'); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(x).then(() => hcToast('Copiado ✓'), viejo); else viejo();
  }
  const todo = () => [...document.querySelectorAll('#plt-nota .plt-sec')].map((e) => [e.querySelector('b').textContent, e.querySelector('textarea').value.trim()]).filter((s) => s[1]).map(([t, x]) => `${t.toUpperCase()}\n${x}`).join('\n\n');

  /* ---------- Ruta ---------- */
  const avanzado = () => Object.keys(V).some((k) => !COMUN.includes(k) && (typeof V[k] === 'string' ? V[k].trim() : Object.keys(V[k] || {}).length)) || Object.keys(MANO).some((d) => Object.keys(MANO[d]).length);
  function rutas(ids) {
    const otras = ids.filter((x) => x !== R), b = (id) => `<button type="button" class="plt-chip" data-ruta="${id}"><i class="fa-solid ${ficha(id).ic}"></i> ${esc(ficha(id).n)}</button>`;
    $('plt-ruta').innerHTML = R ? `<p class="plt-va"><i class="fa-solid fa-route"></i> <span>Ruta: <b>${esc(ficha(R).n)}</b></span></p>${otras.length ? `<div class="plt-chips"><span class="plt-lbl">También mencionas:</span>${otras.map(b).join('')}</div>` : ''}${R === 'general' && (V.motivo || '').trim() ? '<p class="plt-ayuda">No reconocí ese motivo. Usa esta guía general o elige otro en «Ver todos».</p>' : ''}`
      : `<div class="plt-chips"><span class="plt-lbl">Frecuentes:</span>${FREC.map(b).join('')}</div>`;
    $('plt-elige').value = R || '';
  }
  function va(id, conservar) {
    if (R && R !== id && !conservar && avanzado() && !confirm('Al cambiar de ruta se borran las respuestas de la anterior. Los datos del paciente y los signos vitales se conservan. ¿Cambiar?')) { $('plt-elige').value = R; return; }
    if (R !== id) { const n = {}; COMUN.concat(Object.keys(V).filter((k) => /^a_/.test(k))).forEach((k) => { if (k in V) n[k] = V[k]; }); V = n; MANO = {}; doc = 'nota'; }
    // Lo que supuso la ruta anterior (sexo, embarazo) no pasa a la siguiente.
    if (R !== id) { porRuta.forEach((k) => delete V[k]); porRuta = []; }
    [['sexo', ficha(id).sexo], ['emb', id === 'prenatal' && 'embarazada']].forEach(([k, v]) => { if (v && V[k] !== v) { V[k] = v; porRuta.push(k); } });
    R = id; rutas(P.ruta(V.motivo || '', P.edadAnos(V))); pinta();
  }
  // Rellena edad, sexo y tiempo desde la frase, sin pisar lo que se escribió en su casilla.
  function lee() {
    const h = P.pistas(V.motivo);
    ['edad', 'edadu', 'sexo', 'tiempo', 'inicio', 'emb', 'sem'].forEach((k) => { if (V[k] === undefined || V[k] === '' || V[k] === puestos[k]) { if (h[k]) V[k] = puestos[k] = h[k]; else if (puestos[k]) { delete V[k]; delete puestos[k]; } } });
  }
  function escribe() {
    V.motivo = $('plt-motivo').value; lee();
    const ids = P.ruta(V.motivo, P.edadAnos(V));
    const id = ids[0] || (V.motivo.trim().length > 7 ? 'general' : null);
    // Solo cambia sola mientras no haya respuestas que perder.
    if (id && id !== R && !elegida && !avanzado()) return va(id, true);
    if (!V.motivo.trim() && !elegida && !avanzado()) { R = null; $('plt-cuerpo').hidden = true; }
    rutas(ids); if (R) { marca(); redacta(); }
  }
  function abre(id, texto) { V = {}; MANO = {}; puestos = {}; porRuta = []; doc = 'nota'; R = null; elegida = !!id; $('plt-motivo').value = texto || ''; $('plt-cuerpo').hidden = true; if (id) va(id, true); else rutas([]); }
  function abrir(id) { if (R && avanzado() && R !== id) return va(id); if (R !== id) { elegida = true; va(id, true); } }

  function ir([t, x]) {
    if (t === 'p') return abrir(x);
    if (t === 'a') { switchTab('algoritmos'); algOpen(x); return; }
    if (t === 'c') return openCalc(x);
    if (t === 'i') { switchTab('infectologia'); switchInfectoSubTab('sindrome'); const i = $('inf-sindrome-search'); if (i) i.value = x; renderInfectoSindromes(); return; }
    switchTab(x);
  }

  /* ---------- Eventos ---------- */
  function clic(ev) {
    const b = ev.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.ruta) { elegida = true; return va(d.ruta); }
    if (d.ir) return ir(ficha(R).link[d.ir]);
    if (d.doc) { doc = d.doc; pinta(); return; }
    if (d.acc === 'nueva') { if (!avanzado() || confirm('Se borra todo lo escrito. ¿Empezar otra nota?')) { abre(); $('plt-motivo').focus(); } return; }
    if (d.acc === 'todo') return copia(todo());
    if (d.acc === 'ver') return $('plt-panel').scrollIntoView({ behavior: 'smooth' });
    if (d.acc === 'copia') return copia(b.closest('.plt-sec').querySelector('textarea').value);
    if (d.acc === 'auto') { delete MANO[doc][b.closest('.plt-sec').dataset.id]; return redacta(); }
    if (d.acc === 'niega') { const m = P.MOTIVOS[R], ls = m ? m.sin : P.NOTAS[R].secs.find((s) => s.tri).tri; V.sin = V.sin || {}; ls.forEach((x) => { if (!V.sin[P.sint(x)]) V.sin[P.sint(x)] = -1; }); }
    else if (d.acc === 'normal') { const k = 'e_' + d.sis, filas = P.EF[d.sis][1], v = V[k] || []; V[k] = filas.flatMap((f) => { const x = f.filter((o) => v.includes(o)); return x.length ? x : [f[0]]; }); }
    else if (d.sisMas) { (V.efx = V.efx || []).push(d.sisMas); $('plt-efx').insertAdjacentHTML('beforeend', sistema(d.sisMas)); }
    else if (d.s) { V.sin = V.sin || {}; const n = Number(d.n); if (V.sin[d.s] === n) delete V.sin[d.s]; else V.sin[d.s] = n; }
    else if (d.e) {
      const k = 'e_' + d.e, f = P.EF[d.e][1][d.f]; let v = V[k] || [];
      if (v.includes(d.v)) v = v.filter((x) => x !== d.v); else v = (d.v === f[0] ? v.filter((x) => !f.includes(x)) : v.filter((x) => x !== f[0])).concat(d.v);
      V[k] = v;
    } else if (d.t === 'u') { if (V[d.k] === d.v) delete V[d.k]; else V[d.k] = d.v; delete puestos[d.k]; porRuta = porRuta.filter((k) => k !== d.k); }
    else if (d.t === 'm') {
      // «Niega», «ninguno» y similares no conviven con otra opción.
      const nada = (x) => /^(?:ninguno|niega|sin irradiación)/.test(x), v = V[d.k] || [];
      V[d.k] = v.includes(d.v) ? v.filter((x) => x !== d.v) : nada(d.v) ? [d.v] : v.filter((x) => !nada(x)).concat(d.v);
    } else return;
    marca(); redacta();
  }
  function entra(ev) {
    const e = ev.target;
    if (e.id === 'plt-motivo') return escribe();
    const s = e.closest('.plt-sec');
    if (s) { (MANO[doc] = MANO[doc] || {})[s.dataset.id] = { t: e.dataset.t, v: e.value }; s.querySelector('[data-acc="auto"]').hidden = false; alto(e); return; }
    if (e.dataset.t === 't' && e.dataset.k) { V[e.dataset.k] = e.value; delete puestos[e.dataset.k]; if (e.dataset.k === 'edad' || e.dataset.k === 'edadu') rutas(P.ruta(V.motivo || '', P.edadAnos(V))); marca(); redacta(); }
  }

  const tab = $('tab-plantillas');
  $('plt-elige').innerHTML = `<option value="">Ver todos los motivos y notas</option><optgroup label="Por motivo de consulta">${Object.entries(P.MOTIVOS).map(([k, m]) => `<option value="${k}">${esc(m.n)}</option>`).join('')}</optgroup><optgroup label="Otras notas">${Object.entries(P.NOTAS).map(([k, m]) => `<option value="${k}">${esc(m.n)}</option>`).join('')}</optgroup>`;
  $('plt-otras').innerHTML = `<span class="plt-lbl">Otras notas:</span>${Object.entries(P.NOTAS).map(([k, m]) => `<button type="button" class="plt-chip" data-ruta="${k}"><i class="fa-solid ${m.ic}"></i> ${esc(m.n)}</button>`).join('')}`;
  tab.addEventListener('click', clic); tab.addEventListener('input', entra);
  $('plt-elige').addEventListener('change', (e) => { if (e.target.value) { elegida = true; va(e.target.value); } else e.target.value = R || ''; });
  window.addEventListener('resize', () => document.querySelectorAll('#plt-nota textarea').forEach(alto));
  window.addEventListener('beforeunload', (e) => { if (avanzado()) e.preventDefault(); });
  rutas([]);
  window.pltAbrir = (id) => { switchTab('plantillas'); abrir(id); };
})();
