/* =========================================================
   ADROOSIS - Motor de algoritmos vivos
   Etapa A: motor de datos + vista "Referencia" (diagrama,
   estilo, notas, modo oscuro).
   Etapa B (pendiente): modo en vivo guiado.

   Sin dependencias externas. Funciona offline.
   ========================================================= */
(function () {
  'use strict';

  /* ---------------------------------------------------------
     DATOS
     Cada algoritmo es un objeto independiente. Agregar uno nuevo
     solo requiere añadir una entrada aquí; el motor no cambia.
     Estructura:
     {
       id, num, titulo, subtitulo, area, pob,
       fuente:{t,url}, revisado, alcance, aviso,
       phases:[{id,name,time,crit}],
       timeMarks:[{min,label,src}],
       nodes:[{id,phase,col,row,step,tipo,kicker,title,bullets,dose,
               note|notes,repeat,opts,flag}],
       edges:[{from,to,label,kind}],
       notes:{n:{title,body}},
       abbr:[[sigla, significado]]
     }
     tipo: inicio | act | q | reassess | fin
     --------------------------------------------------------- */

  var DATA = {
    sepsis: {
      id: 'sepsis',
      num: '01',
      titulo: 'Sepsis y choque séptico',
      subtitulo: 'Detección, reanimación y escalamiento',
      area: 'Urgencias',
      pob: ['adulto', 'pediatrico'],
      fuente: {
        t: 'Surviving Sepsis Campaign 2026 · IDSA',
        url: 'https://www.sccm.org/clinical-resources/guidelines/guidelines/surviving-sepsis-campaign-international-guidelines-for-management-of-sepsis-and-septic-shock-2026'
      },
      revisado: '26 nov 2026',
      alcance: 'Reconocimiento (qSOFA/SOFA), reanimación inicial, antibióticos empíricos, vasopresores y metas de perfusión.',
      aviso: 'Herramienta de apoyo: no sustituye el juicio clínico.',
      pendientes: [
        'Dosis y titulación de noradrenalina (0.05–1.0 mcg/kg/min) — confirmar con la fuente institucional.',
        'Intervalo exacto de repetición del lactato (2–4 h) — el texto de origen lo expresa como rango.'
      ],
      phases: [
        { id: 'recon', name: 'Reconocimiento', time: '0–60 min' },
        { id: 'reanim', name: 'Reanimación inicial', time: '0–3 h' },
        { id: 'reeval', name: 'Reevaluación', time: '2–4 h' },
        { id: 'destino', name: 'Destino', time: '' }
      ],
      timeMarks: [
        { min: 0, label: "0'", src: 'fuente' },
        { min: 60, label: '1 h', src: 'fuente' },
        { min: 180, label: '3 h', src: 'fuente' },
        { min: 240, label: '4 h', src: 'fuente' }
      ],
      nodes: [
        {
          id: 'inicio', phase: 'recon', col: 0, row: 0, step: 1,
          tipo: 'inicio', kicker: 'RECONOCIMIENTO', time: "0'",
          title: '¿Sospecha de infección con disfunción orgánica?',
          bullets: [
            '**qSOFA:** FR ≥ 22, alteración del estado mental (Glasgow < 15), PAS ≤ 100 mmHg',
            '**SOFA:** cambios en respiración, coagulación, hígado, cardiovascular, SNC, riñón',
            '**Hipoperfusión:** lactato > 2 mmol/L, oliguria, mala perfusión capilar, alteración del estado mental'
          ],
          notes: [1],
          opts: [
            { label: 'Sí: sepsis', to: 'reanimar', kind: 'yes' },
            { label: 'Sepsis probable con choque', to: 'choque', kind: 'alt' },
            { label: 'No: infección sin disfunción', to: 'infeccion', kind: 'no' }
          ]
        },
        {
          id: 'infeccion', phase: 'recon', col: 0, row: 1, step: 2,
          tipo: 'fin', tono: 'ok', kicker: 'INFECCIÓN SIN SEPSIS',
          title: 'Infección sin disfunción orgánica: manejo estándar',
          bullets: [
            'Trata la infección según el foco (ver guías por síndrome)',
            'Reevalúa si aparecen signos de sepsis (qSOFA, lactato)',
            'Antibiótico empírico según el foco y la resistencia local'
          ]
        },
        {
          id: 'reanimar', phase: 'reanim', col: 1, row: 0, step: 3,
          tipo: 'act', kicker: 'REANIMACIÓN', time: "0'",
          title: 'Reanimación dirigida por metas en las primeras 3 horas',
          bullets: [
            'Obtén hemocultivos (2 pares) y urocultivo ANTES del antibiótico si no retrasa el tratamiento',
            'Antibiótico IV de amplio espectro en ≤ 1 hora (ver antibiograma)',
            'Bolo de cristaloide: al menos 30 mL/kg en las primeras 3 h si hay hipoperfusión o choque (usar peso ajustado si IMC > 30)',
            'Meta inicial: PAM > 65 mmHg (en > 65 años se sugiere 60-65)',
            'Mide lactato; si > 2 mmol/L, repite a las 2-4 h',
            'Reevalúa la respuesta a los líquidos (presión, lactato, perfusión capilar)'
          ],
          dose: {
            label: 'Bolo de cristaloide (SSN 0.9% o Ringer)',
            text: 'Adulto: 30 mL/kg en las primeras 3 h. Niño: 20 mL/kg en bolo.'
          },
          notes: [2, 3],
          opts: [
            { label: 'Estable', to: 'control', kind: 'yes' },
            { label: 'Persiste hipotensión', to: 'choque', kind: 'no' }
          ]
        },
        {
          id: 'choque', phase: 'reeval', col: 2, row: 0, step: 4,
          tipo: 'act', crit: true, kicker: 'CHOQUE SÉPTICO', time: '1 h',
          title: 'Choque séptico: inicia vasopresor y escala el soporte',
          bullets: [
            'Noradrenalina es el vasopresor de primera línea (iniciar si PAM < 65 a pesar de líquidos)',
            'Meta: PAM > 65 mmHg',
            'Infusión prolongada de betalactámicos (recomendación fuerte tras la dosis de carga)',
            'Desescalar el antibiótico cuando se conozca el germen y la sensibilidad',
            'Si no hay respuesta a noradrenalina: agregar vasopresina o adrenalina',
            'Considera hidrocortisona 200 mg/día si hay choque refractario',
            'Monitoreo continuo: PA invasiva, lactato, diuresis (meta > 0.5 mL/kg/h)'
          ],
          dose: {
            label: 'Noradrenalina',
            text: '0.05 - 1.0 mcg/kg/min IV en infusión continua. Titular a PAM > 65.',
            flag: true // <!-- VERIFICAR: dosis y titulación -->
          },
          notes: [4],
          flag: true,
          opts: [
            { label: 'Estable', to: 'control', kind: 'yes' },
            { label: 'Deterioro progresivo', to: 'uci', kind: 'no' }
          ]
        },
        {
          id: 'control', phase: 'reeval', col: 2, row: 1, step: 5,
          tipo: 'reassess', kicker: 'REEVALUACIÓN', time: '2 h',
          title: 'Reevaluación de la respuesta y repetición de lactato',
          bullets: [
            'Reevalúa perfusión, diuresis y estado mental',
            'Repite lactato a las 2-4 h si el inicial fue > 2 mmol/L',
            'Ajusta líquidos y vasopresor según la PAM objetivo'
          ],
          repeat: { min: 120, label: '2–4 h (según fuente)' }, // <!-- VERIFICAR: intervalo exacto -->
          notes: [7],
          flag: true,
          opts: [{ label: 'Estable', to: 'estable', kind: 'yes' }]
        },
        {
          id: 'uci', phase: 'destino', col: 3, row: 0, step: 6,
          tipo: 'fin', tono: 'crit', kicker: 'SEPSIS REFRACTARIA',
          title: 'Remisión urgente a UCI',
          bullets: [
            'Ventilación mecánica si hay falla respiratoria',
            'Terapia de reemplazo renal si hay falla renal',
            'Monitoreo hemodinámico invasivo',
            'Considera ECMO en casos refractarios',
            'Entrega al receptor: hora de inicio de antibióticos, dosis de vasopresor, balance hídrico'
          ],
          notes: [8]
        },
        {
          id: 'estable', phase: 'destino', col: 3, row: 1, step: 7,
          tipo: 'fin', tono: 'ok', kicker: 'ESTABILIZADO',
          title: 'Paciente estabilizado: continuar manejo y reevaluar',
          bullets: [
            'Continua el antibiótico según el foco y la sensibilidad',
            'Reevalúa cada 24 h: desescalar si es posible',
            'Duración: 7 días en pacientes con resolución clínica completa y fuente controlada',
            'No se recomienda urocultivo de control post-tratamiento en asintomáticos',
            'Profilaxis de TVP y úlceras por presión',
            'Nutrición enteral temprana si es posible'
          ]
        }
      ],
      edges: [
        { from: 'inicio', to: 'reanimar', label: 'Sí', kind: 'yes' },
        { from: 'inicio', to: 'infeccion', label: 'No', kind: 'no' },
        { from: 'reanimar', to: 'choque', label: 'Hipotensión', kind: 'no' },
        { from: 'reanimar', to: 'control', label: 'Estable', kind: 'yes' },
        { from: 'choque', to: 'control', label: 'Estable', kind: 'yes' },
        { from: 'choque', to: 'uci', label: 'Deterioro', kind: 'no' },
        { from: 'control', to: 'estable', label: 'Estable', kind: 'yes' }
      ],
      notes: {
        1: {
          title: 'Reconocimiento (SSC 2026)',
          body: 'qSOFA: FR ≥ 22, alteración del estado mental (Glasgow < 15), PAS ≤ 100 mmHg. SOFA: cambios en respiración, coagulación, hígado, cardiovascular, SNC, riñón. Signos de hipoperfusión: lactato > 2 mmol/L, oliguria, mala perfusión capilar, alteración del estado mental.'
        },
        2: {
          title: 'Antibiótico empírico (primera hora)',
          body: 'Antibiótico IV de amplio espectro en ≤ 1 hora. Obtén hemocultivos (2 pares) y urocultivo ANTES del antibiótico si no retrasa el tratamiento. Infusión prolongada de betalactámicos tras la dosis de carga. Desescalar cuando se conozca el germen.'
        },
        3: {
          title: 'Fluidos (30 mL/kg)',
          body: 'Bolo de cristaloide: al menos 30 mL/kg en las primeras 3 h si hay hipoperfusión o choque. Usar peso ajustado si IMC > 30. Niño: 20 mL/kg en bolo. Reevaluar respuesta (presión, lactato, perfusión capilar).'
        },
        4: {
          title: 'Vasopresor (noradrenalina)',
          body: 'Noradrenalina es el vasopresor de primera línea. Iniciar si PAM < 65 a pesar de líquidos. Meta: PAM > 65 mmHg. Titular 0.05-1.0 mcg/kg/min. Si no hay respuesta: agregar vasopresina o adrenalina. Hidrocortisona 200 mg/día si choque refractario.'
        },
        7: {
          title: 'Control de foco',
          body: 'Identificar y controlar el foco de infección: drenaje de abscesos, remoción de catéteres, cirugía si es necesario. Reevaluar cada 24 h. Duración del antibiótico: 7 días con resolución clínica y fuente controlada.'
        },
        8: {
          title: 'Criterios de UCI',
          body: 'Ventilación mecánica si falla respiratoria. Terapia de reemplazo renal si falla renal. Monitoreo hemodinámico invasivo. Considerar ECMO en casos refractarios. Entrega al receptor: hora de inicio de antibióticos, dosis de vasopresor, balance hídrico.'
        }
      },
      abbr: [
        ['PAM', 'presión arterial media'],
        ['qSOFA', 'quick SOFA'],
        ['SOFA', 'Sequential Organ Failure Assessment'],
        ['SSN', 'solución salina normal'],
        ['UCI', 'unidad de cuidados intensivos'],
        ['TVP', 'trombosis venosa profunda'],
        ['IMC', 'índice de masa corporal'],
        ['FR', 'frecuencia respiratoria'],
        ['PAS', 'presión arterial sistólica'],
        ['SNC', 'sistema nervioso central']
      ]
    }
  };

  /* ---------------------------------------------------------
     ESTADO Y UTILIDADES
     --------------------------------------------------------- */

  var state = {
    id: null,
    scale: 1,
    pinch: null,
    pinchScale: 1
  };

  var GEO = {
    cardW: 250,
    gapX: 88,
    gapY: 34,
    pad: 22,
    bandH: 40
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmt(s) {
    return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  }

  function byId(nodes, id) {
    for (var i = 0; i < nodes.length; i++) if (nodes[i].id === id) return nodes[i];
    return null;
  }

  function hasFlag(alg) {
    return alg.nodes.some(function (n) { return n.flag || (n.dose && n.dose.flag); });
  }

  function notesOf(n) {
    if (n.notes) return n.notes;
    if (n.note) return [n.note];
    return [];
  }

  /* ---------------------------------------------------------
     RENDER: VISTA REFERENCIA
     --------------------------------------------------------- */

  function render(id) {
    var alg = DATA[id];
    var host = document.getElementById('algo-container');
    if (!alg || !host) return;

    document.getElementById('alg-list-view')?.classList.add('hidden');
    document.getElementById('alg-run-view')?.classList.add('hidden');
    host.classList.remove('hidden');
    state.id = id;

    host.innerHTML = shellHTML(alg);
    buildCanvas(alg);

    var vp = document.getElementById('alv-vp');
    if (vp) {
      vp.addEventListener('touchstart', onTouchStart, { passive: false });
      vp.addEventListener('touchmove', onTouchMove, { passive: false });
      vp.addEventListener('wheel', onWheel, { passive: false });
    }
    if (!host.dataset.alvBound) {
      host.addEventListener('click', onClick);
      host.dataset.alvBound = '1';
    }

    requestAnimationFrame(function () {
      fit(true);
    });
  }

  function shellHTML(alg) {
    var pending = 0;
    alg.nodes.forEach(function (n) {
      if (n.flag || (n.dose && n.dose.flag)) pending++;
    });

    var marks = alg.timeMarks.map(function (tm) {
      return '<span class="alv-pill" title="' + (tm.src === 'demo' ? 'Tiempo de demostración' : 'Tomado de la fuente') + '">'
        + '<i class="fa-regular fa-clock" aria-hidden="true"></i>' + esc(tm.label)
        + (tm.src === 'demo' ? ' <b>DEMO</b>' : '') + '</span>';
    }).join('');

    return '' +
      '<div class="alv-root" id="alv-root">' +
        '<div class="alv-banner">' +
          '<span class="alv-banner-num">' + esc(alg.num) + '</span>' +
          '<div class="alv-banner-txt">' +
            '<span class="alv-kicker">ALGORITMO · ' + esc(alg.area.toUpperCase()) + '</span>' +
            '<h2>' + esc(alg.titulo.toUpperCase()) + '</h2>' +
            '<p>' + esc(alg.subtitulo) + '</p>' +
          '</div>' +
          '<span class="alv-banner-tag">REFERENCIA</span>' +
        '</div>' +

        '<div class="alv-bar">' +
          '<button type="button" class="alv-btn" data-act="back">' +
            '<i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Todos' +
          '</button>' +
          '<div class="alv-toggle" role="group" aria-label="Vista">' +
            '<button type="button" class="alv-toggle-btn on" data-act="view-ref" aria-pressed="true">Referencia</button>' +
            '<button type="button" class="alv-toggle-btn" disabled aria-disabled="true" title="Disponible en la etapa 2">En vivo <span>etapa 2</span></button>' +
          '</div>' +
          '<div class="alv-zoomctl">' +
            '<button type="button" class="alv-zbtn" data-act="zoom-out" aria-label="Alejar">−</button>' +
            '<output id="alv-zoom-out" aria-live="off">100%</output>' +
            '<button type="button" class="alv-zbtn" data-act="zoom-in" aria-label="Acercar">+</button>' +
            '<button type="button" class="alv-zbtn alv-zfit" data-act="zoom-fit">Ajustar</button>' +
          '</div>' +
        '</div>' +

        '<p class="alv-disclaimer"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> ' + esc(alg.aviso) + '</p>' +

        '<div class="alv-meta">' +
          '<div class="alv-meta-i"><span>Fuente y fecha de revisión</span>' +
            '<a href="' + esc(alg.fuente.url) + '" target="_blank" rel="noopener">' + esc(alg.fuente.t) + '</a>' +
            '<b>revisado ' + esc(alg.revisado) + '</b></div>' +
          '<div class="alv-meta-i"><span>Alcance</span><p>' + esc(alg.alcance) + '</p></div>' +
          (pending
            ? '<span class="alv-flag"><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i> ' + pending + ' pendiente' + (pending === 1 ? '' : 's') + ' de verificar</span>'
            : '<span class="alv-okflag"><i class="fa-solid fa-circle-check" aria-hidden="true"></i> Verificado</span>') +
        '</div>' +

        ((alg.pendientes && alg.pendientes.length)
          ? '<div class="alv-pending"><b><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i> Pendiente de verificar</b><ul>' +
            alg.pendientes.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') +
            '</ul></div>'
          : '') +

        '<div class="alv-times">' +
          '<span class="alv-times-lab">Marcas de tiempo</span>' + marks +
          '<span class="alv-times-src">según fuente</span>' +
        '</div>' +

        '<div class="alv-viewport" id="alv-vp" tabindex="0" aria-label="Diagrama de flujo. Usa los botones para ampliar o arrastra para mover.">' +
          '<div class="alv-zoom" id="alv-zoom">' +
            '<div class="alv-canvas" id="alv-canvas"></div>' +
          '</div>' +
        '</div>' +
        '<p class="alv-hint"><i class="fa-solid fa-hand-pointer" aria-hidden="true"></i> Arrastra para mover · pellizca o usa − / + para ampliar</p>' +

        '<div class="alv-foot">' +
          '<div class="alv-abbr"><h4>Abreviaturas</h4><ul>' +
            alg.abbr.map(function (a) {
              return '<li><b>' + esc(a[0]) + '</b> = ' + esc(a[1]) + '</li>';
            }).join('') +
          '</ul></div>' +
        '</div>' +

        '<div class="alv-sheet-wrap" id="alv-sheet-wrap" hidden>' +
          '<div class="alv-sheet-bg" data-act="sheet-close"></div>' +
          '<div class="alv-sheet" role="dialog" aria-modal="true" aria-labelledby="alv-sheet-t">' +
            '<div class="alv-sheet-grab" aria-hidden="true"></div>' +
            '<div class="alv-sheet-h"><h3 id="alv-sheet-t"></h3>' +
              '<button type="button" class="alv-sheet-x" data-act="sheet-close" aria-label="Cerrar nota">' +
                '<i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div>' +
            '<div class="alv-sheet-b" id="alv-sheet-b"></div>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function cardHTML(alg, n) {
    var phase = null;
    for (var i = 0; i < alg.phases.length; i++) if (alg.phases[i].id === n.phase) phase = alg.phases[i];
    var isFin = n.tipo === 'fin';
    var cls = 'alv-card alv-card--' + (isFin ? (n.tono === 'crit' ? 'crit' : n.tono === 'warn' ? 'warn' : 'ok') : n.tipo);
    if (n.crit) cls += ' alv-card--crit';
    if (n.tipo === 'q' || n.tipo === 'inicio') cls += ' alv-card--decision';

    var notes = notesOf(n);
    var noteBtns = notes.map(function (num) {
      return '<button type="button" class="alv-note" data-note="' + num + '" aria-label="Abrir nota ' + num + '">' + num + '</button>';
    }).join('');

    var bullets = (n.bullets || []).length
      ? '<ul class="alv-list">' + n.bullets.map(function (b) { return '<li>' + fmt(b) + '</li>'; }).join('') + '</ul>'
      : '';

    var dose = n.dose
      ? '<div class="alv-dose"><span class="alv-dose-lab">Dosis</span><b>' + esc(n.dose.label) + '</b>' +
        '<span>' + fmt(n.dose.text) + '</span>' +
        (n.dose.flag ? '<span class="alv-flag alv-flag--mini">Pendiente de verificar</span>' : '') + '</div>'
      : '';

    var repeat = n.repeat
      ? '<div class="alv-repeat"><i class="fa-solid fa-rotate" aria-hidden="true"></i> Repetir en ' + esc(n.repeat.label) + '</div>'
      : '';

    var branches = '';
    if (n.opts && n.opts.length) {
      branches = '<div class="alv-branches">' + n.opts.map(function (o) {
        var dest = byId(alg.nodes, o.to);
        return '<span class="alv-branch alv-branch--' + esc(o.kind || 'yes') + '">' +
          '<b>' + esc(o.label) + '</b>' +
          '<i class="fa-solid fa-arrow-right" aria-hidden="true"></i>' +
          '<span>' + esc(dest ? dest.kicker || dest.title : o.to) + '</span></span>';
      }).join('') + '</div>';
    }

    var flag = n.flag ? '<span class="alv-flag alv-flag--card">Pendiente de verificar</span>' : '';

    return '<article class="' + cls + '" data-node="' + esc(n.id) + '">' +
      '<header class="alv-card-h">' +
        '<span class="alv-card-step">' + (n.step ? 'PASO ' + n.step : '') + (n.step && n.kicker ? ' · ' : '') + esc(n.kicker || (phase ? phase.name.toUpperCase() : '')) + '</span>' +
        (n.time ? '<span class="alv-pill alv-pill--card">' + esc(n.time) + '</span>' : '') +
        noteBtns +
      '</header>' +
      '<h3 class="alv-card-t">' + esc(n.title) + '</h3>' +
      flag + bullets + dose + repeat + branches +
      '</article>';
  }

  function buildCanvas(alg) {
    var canvas = document.getElementById('alv-canvas');
    if (!canvas) return;

    canvas.innerHTML = alg.nodes.map(function (n) { return cardHTML(alg, n); }).join('');

    var cards = Array.prototype.slice.call(canvas.querySelectorAll('.alv-card'));
    var maxCol = 0, maxRow = 0;

    // medir alturas
    var heights = {};
    cards.forEach(function (c) {
      var n = byId(alg.nodes, c.getAttribute('data-node'));
      heights[n.id] = c.offsetHeight;
      if (n.col > maxCol) maxCol = n.col;
      if (n.row > maxRow) maxRow = n.row;
    });

    var rowH = [];
    alg.nodes.forEach(function (n) {
      rowH[n.row] = Math.max(rowH[n.row] || 0, heights[n.id] || 0);
    });

    var rowY = [];
    var acc = 0;
    for (var r = 0; r <= maxRow; r++) {
      rowY[r] = acc;
      acc += (rowH[r] || 0) + GEO.gapY;
    }

    function xOf(col) { return GEO.pad + col * (GEO.cardW + GEO.gapX); }
    function yOf(row) { return GEO.pad + GEO.bandH + rowY[row]; }

    cards.forEach(function (c) {
      var n = byId(alg.nodes, c.getAttribute('data-node'));
      c.style.left = xOf(n.col) + 'px';
      c.style.top = yOf(n.row) + 'px';
    });

    var width = GEO.pad * 2 + maxCol * (GEO.cardW + GEO.gapX) + GEO.cardW;
    var height = GEO.pad * 2 + GEO.bandH + rowY[maxRow] + (rowH[maxRow] || 0);

    // franjas de fase
    var bands = '';
    alg.phases.forEach(function (ph) {
      var nodes = alg.nodes.filter(function (n) { return n.phase === ph.id; });
      if (!nodes.length) return;
      var c0 = Math.min.apply(null, nodes.map(function (n) { return n.col; }));
      var c1 = Math.max.apply(null, nodes.map(function (n) { return n.col; }));
      var bx = xOf(c0) - 10;
      var bw = xOf(c1) + GEO.cardW + 10 - bx;
      bands += '<div class="alv-band' + (ph.crit ? ' alv-band--crit' : '') + '" style="left:' + bx + 'px;width:' + bw + 'px;height:' + (height - GEO.pad) + 'px">' +
        '<span class="alv-band-lab">' + esc(ph.name) + (ph.time ? '<b>' + esc(ph.time) + '</b>' : '') + '</span></div>';
    });

    // flechas
    var paths = '';
    var labels = '';
    (alg.edges || []).forEach(function (e) {
      var s = byId(alg.nodes, e.from), t = byId(alg.nodes, e.to);
      if (!s || !t) return;
      var sx = xOf(s.col), sy = yOf(s.row), sh = heights[s.id];
      var tx = xOf(t.col), ty = yOf(t.row), th = heights[t.id];
      var geo;
      if (t.col > s.col) {
        var a = sy + Math.min(sh / 2, 40);
        var b = ty + Math.min(th / 2, 40);
        var mx = sx + GEO.cardW + GEO.gapX / 2;
        geo = { d: 'M ' + (sx + GEO.cardW) + ' ' + a + ' H ' + mx + ' V ' + b + ' H ' + tx, lx: mx, ly: (a + b) / 2 };
      } else if (t.col === s.col) {
        var cx = sx + GEO.cardW / 2, my = sy + sh + GEO.gapY / 2;
        geo = { d: 'M ' + cx + ' ' + (sy + sh) + ' V ' + my + ' H ' + (tx + GEO.cardW / 2) + ' V ' + ty, lx: cx + GEO.cardW / 2 + 4, ly: my };
      } else {
        var sxx = sx + GEO.cardW, syy = sy + sh - 18;
        var txx = tx, tyy = ty + th - 18;
        var mxx = sxx + GEO.gapX / 2;
        geo = { d: 'M ' + sxx + ' ' + syy + ' H ' + mxx + ' V ' + tyy + ' H ' + txx, lx: mxx, ly: (syy + tyy) / 2 };
      }
      paths += '<path class="alv-edge alv-edge--' + esc(e.kind || 'yes') + '" d="' + geo.d + '" marker-end="url(#alv-arrow)"/>';
      if (e.label) {
        labels += '<text class="alv-edge-lab" text-anchor="middle" x="' + geo.lx + '" y="' + (geo.ly - 6) + '">' + esc(e.label) + '</text>';
      }
    });

    var svg = '<svg class="alv-svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '" aria-hidden="true">' +
      '<defs><marker id="alv-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
      '<path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor"/></marker></defs>' + paths + labels + '</svg>';

    canvas.insertAdjacentHTML('afterbegin', bands + svg);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';

    state.dims = { w: width, h: height };
    setScale(1, true);
  }

  /* ---------------------------------------------------------
     ZOOM / PAN
     --------------------------------------------------------- */

  function fit(initial) {
    var vp = document.getElementById('alv-vp');
    if (!vp || !state.dims) return;
    var s = Math.min(1, (vp.clientWidth - 12) / state.dims.w);
    if (initial) s = Math.max(s, 0.42);
    s = Math.max(0.3, Math.min(1.6, s));
    state.scale = s;
    applyScale();
  }

  function setScale(s, silent) {
    state.scale = Math.max(0.3, Math.min(1.8, s));
    applyScale(silent);
  }

  function applyScale() {
    var canvas = document.getElementById('alv-canvas');
    var vp = document.getElementById('alv-vp');
    var zoom = document.getElementById('alv-zoom');
    var out = document.getElementById('alv-zoom-out');
    if (!canvas || !state.dims) return;
    var s = state.scale;
    canvas.style.transform = 'scale(' + s + ')';
    if (zoom) {
      zoom.style.width = (state.dims.w * s) + 'px';
      zoom.style.height = (state.dims.h * s) + 'px';
    }
    if (out) out.textContent = Math.round(s * 100) + '%';
    if (vp) vp.classList.toggle('is-zoomed', s > 1.02);
  }

  function zoomBy(factor) {
    var vp = document.getElementById('alv-vp');
    var old = state.scale;
    var next = Math.max(0.3, Math.min(1.8, old * factor));
    if (!vp) { state.scale = next; applyScale(); return; }
    var cx = vp.scrollLeft + vp.clientWidth / 2;
    var cy = vp.scrollTop + vp.clientHeight / 2;
    var ratio = next / old;
    state.scale = next;
    applyScale();
    vp.scrollLeft = cx * ratio - vp.clientWidth / 2;
    vp.scrollTop = cy * ratio - vp.clientHeight / 2;
  }

  function touchDist(e) {
    var dx = e.touches[0].clientX - e.touches[1].clientX;
    var dy = e.touches[0].clientY - e.touches[1].clientY;
    return Math.hypot(dx, dy);
  }

  function onTouchStart(e) {
    if (e.touches.length === 2) {
      state.pinch = touchDist(e);
      state.pinchScale = state.scale;
      e.preventDefault();
    }
  }

  function onTouchMove(e) {
    if (e.touches.length === 2 && state.pinch) {
      e.preventDefault();
      var d = touchDist(e);
      if (d > 0) setScale(state.pinchScale * (d / state.pinch));
    }
  }

  function onWheel(e) {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    zoomBy(e.deltaY < 0 ? 1.12 : 0.89);
  }

  /* ---------------------------------------------------------
     NOTAS (bottom sheet)
     --------------------------------------------------------- */

  function openNote(alg, num) {
    var note = alg.notes[num];
    var wrap = document.getElementById('alv-sheet-wrap');
    if (!note || !wrap) return;
    document.getElementById('alv-sheet-t').textContent = 'Nota ' + num + ' · ' + note.title;
    document.getElementById('alv-sheet-b').textContent = note.body;
    wrap.hidden = false;
    requestAnimationFrame(function () { wrap.classList.add('open'); });
  }

  function closeNote() {
    var wrap = document.getElementById('alv-sheet-wrap');
    if (!wrap) return;
    wrap.classList.remove('open');
    setTimeout(function () { wrap.hidden = true; }, 180);
  }

  /* ---------------------------------------------------------
     EVENTOS
     --------------------------------------------------------- */

  function onClick(e) {
    var t = e.target.closest ? e.target.closest('[data-act],[data-note]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    var note = t.getAttribute('data-note');
    var alg = DATA[state.id];
    if (note && alg) { openNote(alg, note); return; }
    if (!act) return;
    if (act === 'back') back();
    else if (act === 'zoom-in') zoomBy(1.18);
    else if (act === 'zoom-out') zoomBy(0.85);
    else if (act === 'zoom-fit') fit(true);
    else if (act === 'sheet-close') closeNote();
  }

  /* ---------------------------------------------------------
     INTEGRACION CON EL MODULO EXISTENTE
     (sin tocar los demas algoritmos)
     --------------------------------------------------------- */

  var prev = {
    algOpen: window.algOpen,
    algShowList: window.algShowList,
    algBack: window.algBack,
    algInit: window.algInit,
    algRestart: window.algRestart,
    algShowRun: window.algShowRun,
    algSetPob: window.algSetPob,
    algPeso: window.algPeso
  };

  function closeLive() {
    state.id = null;
    var host = document.getElementById('algo-container');
    if (host) host.classList.add('hidden');
    if (typeof ALG !== 'undefined') { ALG.cur = null; ALG.path = []; }
  }

  function back() {
    closeLive();
    if (prev.algBack) prev.algBack();
  }

  window.ALGO_LIVE = {
    data: DATA,
    has: function (id) { return !!DATA[id]; },
    open: render,
    back: back,
    prev: prev,
    note: function (num) { if (DATA[state.id]) openNote(DATA[state.id], num); },
    closeNote: closeNote,
    get state() { return state; }
  };

  window.algOpen = function (id) {
    if (DATA[id]) {
      if (typeof ALG !== 'undefined') { ALG.path = []; }
      render(id);
      return;
    }
    // Algoritmos sin motor vivo: cerrar el estado vivo antes de delegar,
    // para que algShowRun no vuelva a pintar el algoritmo anterior.
    closeLive();
    if (prev.algOpen) prev.algOpen(id);
  };

  window.algShowList = function () {
    closeLive();
    if (prev.algShowList) prev.algShowList();
  };

  window.algBack = function () { back(); };

  window.algInit = function () {
    if (state.id) { render(state.id); return; }
    if (prev.algInit) prev.algInit();
  };

  window.algRestart = function () {
    if (state.id) { render(state.id); return; }
    if (prev.algRestart) prev.algRestart();
  };

  window.algShowRun = function () {
    if (state.id) { render(state.id); return; }
    if (prev.algShowRun) prev.algShowRun();
  };

  window.algSetPob = function (p) {
    if (state.id) return;
    if (prev.algSetPob) prev.algSetPob(p);
  };

  window.algPeso = function (v) {
    if (state.id) return;
    if (prev.algPeso) prev.algPeso(v);
  };

  // Esc cierra la nota
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeNote();
  });
})();

