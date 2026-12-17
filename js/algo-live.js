/* =========================================================
   ADROOSIS - Motor de algoritmos vivos
   Etapa A: motor de datos + vista "Referencia" (diagrama,
   estilo, notas, modo oscuro).
   Etapa B: modo en vivo guiado (cronómetro, decisiones, alertas, resumen).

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
        { min: 60, label: '1 h', src: 'fuente', node: 'reanimar' },
        { min: 180, label: '3 h', src: 'fuente', node: 'reanimar' },
        { min: 240, label: '4 h', src: 'fuente', node: 'control' }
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
    },

    preeclampsia: {
      id: 'preeclampsia',
      num: '02',
      titulo: 'Preeclampsia y eclampsia',
      subtitulo: 'Reconocimiento, gravedad y control inicial',
      area: 'Obstetricia',
      pob: ['gestante'],
      fuente: {
        t: 'ACOG Practice Bulletin 222 · Hipertensión gestacional y preeclampsia; ACOG/OMS (sulfato de magnesio)',
        url: 'https://www.acog.org/clinical/clinical-guidance/practice-bulletin/articles/2020/06/gestational-hypertension-and-preeclampsia'
      },
      revisado: '1 nov 2026',
      alcance: 'Reconocimiento, criterios de gravedad, eclampsia, control de la PA en 30–60 minutos y sulfato de magnesio. No cubre el momento ni la vía del parto.',
      aviso: 'Herramienta de apoyo: no sustituye el juicio clínico.',
      phases: [
        { id: 'recon', name: 'Reconocimiento', time: '0–15 min' },
        { id: 'trat', name: 'Tratamiento', time: '30–60 min' },
        { id: 'destino', name: 'Destino', time: '' }
      ],
      timeMarks: [
        { min: 0, label: "0'", src: 'fuente' },
        { min: 60, label: '60 min', src: 'fuente', node: 'severa' },
        { min: 1440, label: '24 h', src: 'fuente', node: 'estable' }
      ],
      nodes: [
        {
          id: 'inicio', phase: 'recon', col: 0, row: 0, step: 1,
          tipo: 'inicio', kicker: 'RECONOCIMIENTO', time: "0'",
          title: 'Gestante o puérpera con PA ≥ 140/90: ¿qué encuentras?',
          bullets: [
            'Confirma la PA con una segunda toma. La proteinuria no es obligatoria si hay signos de gravedad o disfunción orgánica',
            '**Signos de gravedad:** PA ≥ 160/110 sostenida ≥ 15 min, cefalea intensa, visión borrosa, dolor epigástrico o en hipocondrio derecho, disnea, oliguria, alteración del estado mental',
            '**Laboratorio de gravedad:** plaquetas < 100 000, creatinina > 1.1 mg/dL o duplicada, transaminasas > 2 veces el límite, LDH elevada, edema pulmonar'
          ],
          notes: [1],
          opts: [
            { label: 'Convulsión (eclampsia)', to: 'eclampsia', kind: 'no' },
            { label: 'PA ≥ 160/110 o signos de gravedad', to: 'severa', kind: 'yes' },
            { label: 'PA 140–159/90–109 sin gravedad', to: 'leve', kind: 'alt' }
          ]
        },
        {
          id: 'eclampsia', phase: 'trat', col: 1, row: 0, step: 2,
          tipo: 'act', crit: true, kicker: 'ECLAMPSIA', time: "0'",
          title: 'Eclampsia: protege la vía aérea y administra sulfato de magnesio',
          bullets: [
            'Decúbito lateral izquierdo, oxígeno y acceso IV; protege a la paciente de lesiones durante la convulsión',
            'Sulfato de magnesio: anticonvulsivante de elección (no benzodiacepinas ni fenitoína como primera línea)',
            'Controla la PA si es ≥ 160/110 (pasa al paso de hipertensión grave)',
            'Estabiliza y remite: la eclampsia requiere interrupción del embarazo en un centro con capacidad obstétrica'
          ],
          dose: {
            label: 'Sulfato de magnesio',
            text: 'Carga 4–6 g IV en 20–30 min; mantenimiento 1–2 g/h. Sin vía IV: 10 g IM (5 g en cada glúteo), luego 5 g IM cada 4 h. Convulsión recurrente: 2 g IV adicionales en 5 min.'
          },
          notes: [2, 3],
          opts: [
            { label: 'Convulsión controlada', to: 'severa', kind: 'yes' }
          ]
        },
        {
          id: 'severa', phase: 'trat', col: 1, row: 1, step: 3,
          tipo: 'act', crit: true, kicker: 'HIPERTENSIÓN GRAVE', time: '30–60 min',
          title: 'Hipertensión grave: baja la PA en 30–60 minutos y añade magnesio',
          bullets: [
            'Trata dentro de 30–60 minutos desde que confirmas la PA ≥ 160/110',
            'Elige UN esquema: labetalol, hidralazina o nifedipino de liberación inmediata; no los combines',
            'Meta: PA 140–150/90–100 mmHg. Evita las caídas bruscas por hipoperfusión uteroplacentaria',
            'Sulfato de magnesio para prevenir la eclampsia en preeclampsia grave',
            'Solicita hemograma con plaquetas, creatinina, transaminasas y LDH; monitorea al feto y descarta HELLP o edema pulmonar',
            'Si convulsiona en cualquier momento, vuelve al paso de eclampsia. Remite con acompañamiento si no hay capacidad obstétrica y neonatal'
          ],
          dose: {
            label: 'Labetalol IV',
            text: '20 mg en 2 min → 40 mg a los 10 min → 80 mg a los 10 min (máximo 300 mg acumulados). Alternativas: hidralazina 5–10 mg IV; nifedipino de liberación inmediata 10 mg VO.'
          },
          notes: [2, 3, 4],
          opts: [
            { label: 'PA controlada', to: 'estable', kind: 'yes' },
            { label: 'Persiste la PA grave', to: 'refr', kind: 'no' },
            { label: 'Convulsión', to: 'eclampsia', kind: 'no' }
          ]
        },
        {
          id: 'leve', phase: 'trat', col: 1, row: 2, step: 4,
          tipo: 'q', kicker: 'SIN CRITERIOS DE GRAVEDAD', time: '0–24 h',
          title: 'PA 140–159/90–109 sin criterios de gravedad: ¿cómo evoluciona?',
          bullets: [
            'Confirma la PA y solicita hemograma con plaquetas, creatinina, transaminasas y proteinuria',
            'Explica los signos de alarma: cefalea intensa, visión borrosa, dolor epigástrico, disnea, convulsión o disminución de movimientos fetales',
            'Control en 24–72 horas o remisión según la edad gestacional y los hallazgos'
          ],
          notes: [1],
          opts: [
            { label: 'Se mantiene estable', to: 'seguimiento', kind: 'yes' },
            { label: 'Aparece un criterio de gravedad', to: 'severa', kind: 'no' }
          ]
        },
        {
          id: 'estable', phase: 'destino', col: 2, row: 0, step: 5,
          tipo: 'fin', tono: 'warn', kicker: 'PA CONTROLADA',
          title: 'PA controlada: hospitaliza o remite para vigilancia y plan del parto',
          bullets: [
            'Mantén el sulfato de magnesio hasta 24 horas después del parto',
            'Monitoreo materno y fetal; el momento y la vía del parto los define obstetricia según la edad gestacional y la gravedad',
            'Si la gestación es menor de 34 semanas, considera el corticoide antenatal para maduración pulmonar fetal',
            'Posparto: la PA puede elevarse hasta 6 semanas después; mantén la vigilancia y explica los signos de alarma'
          ],
          notes: [2, 5]
        },
        {
          id: 'refr', phase: 'destino', col: 2, row: 1, step: 6,
          tipo: 'fin', tono: 'crit', kicker: 'PA REFRACTARIA',
          title: 'PA grave refractaria: cambia de fármaco y remite',
          bullets: [
            'Si agotaste un esquema sin control, cambia a otro antihipertensivo de acción rápida y busca ayuda urgente',
            'Descarta edema pulmonar, HELLP, hemorragia intracraneal y desprendimiento de placenta',
            'Remite a un centro con UCI obstétrica manteniendo el magnesio y el monitoreo'
          ],
          notes: [3, 4]
        },
        {
          id: 'seguimiento', phase: 'destino', col: 2, row: 2, step: 7,
          tipo: 'fin', tono: 'ok', kicker: 'VIGILANCIA ESTRECHA',
          title: 'Sin criterios de gravedad: seguimiento ambulatorio',
          bullets: [
            'Control en 24–72 horas con toma de PA y laboratorio según evolución',
            'Educa sobre signos de alarma y la importancia de volver de inmediato si aparecen',
            'Si la PA alcanza 160/110 o aparece cualquier criterio de gravedad, vuelve a este algoritmo'
          ],
          notes: [1]
        }
      ],
      edges: [
        { from: 'inicio', to: 'eclampsia', label: 'Convulsión', kind: 'no' },
        { from: 'inicio', to: 'severa', label: 'PA ≥ 160/110 o gravedad', kind: 'yes' },
        { from: 'inicio', to: 'leve', label: 'Sin gravedad', kind: 'alt' },
        { from: 'eclampsia', to: 'severa', label: 'Controlada', kind: 'yes' },
        { from: 'severa', to: 'estable', label: 'PA controlada', kind: 'yes' },
        { from: 'severa', to: 'refr', label: 'Persiste', kind: 'no' },
        { from: 'leve', to: 'seguimiento', label: 'Estable', kind: 'yes' }
      ],
      notes: {
        1: {
          title: 'Criterios de gravedad (ACOG)',
          body: 'PA ≥ 160/110 mmHg sostenida por al menos 15 minutos. Síntomas: cefalea intensa, alteraciones visuales, dolor epigástrico o en hipocondrio derecho, disnea, oliguria o alteración del estado mental. Laboratorio: plaquetas < 100 000, creatinina > 1.1 mg/dL o duplicada, transaminasas > 2 veces el límite, LDH elevada. Edema pulmonar. La proteinuria no es obligatoria si hay disfunción orgánica.'
        },
        2: {
          title: 'Sulfato de magnesio y toxicidad',
          body: 'Carga 4–6 g IV en 20–30 min; mantenimiento 1–2 g/h hasta 24 horas después del parto. Continúa solo si la FR es ≥ 16/min, los reflejos rotulianos están presentes y la diuresis es ≥ 30 mL/h. Toxicidad: suspende la infusión, da oxígeno y administra gluconato de calcio 1 g (10 mL al 10%) IV lento.'
        },
        3: {
          title: 'Antihipertensivos de acción rápida',
          body: 'Labetalol IV: 20 mg en 2 min → 40 mg a los 10 min → 80 mg a los 10 min (máximo 300 mg acumulados). Evítalo en asma, bradicardia, bloqueo AV o insuficiencia cardíaca descompensada. Hidralazina IV: 5–10 mg en 2 min; si no responde a los 20 min, 10 mg. Nifedipino de liberación inmediata VO: 10 mg → 20 mg a los 20 min → 20 mg cada 20 min. Evita la vía sublingual. Con magnesio vigila la hipotensión y la debilidad neuromuscular.'
        },
        4: {
          title: 'HELLP y diagnósticos diferenciales',
          body: 'HELLP: hemólisis, enzimas hepáticas elevadas y plaquetas bajas. Ante PA refractaria o deterioro descarta edema pulmonar, hemorragia intracraneal, desprendimiento de placenta y otras causas de dolor abdominal o alteración hepática.'
        },
        5: {
          title: 'Posparto',
          body: 'La preeclampsia puede aparecer o empeorar después del parto. Mantén la vigilancia de la PA y los signos de alarma hasta 6 semanas posparto. Continúa el magnesio hasta 24 horas después del parto según la gravedad.'
        }
      },
      abbr: [
        ['PA', 'presión arterial'],
        ['PAS', 'presión arterial sistólica'],
        ['PAD', 'presión arterial diastólica'],
        ['HELLP', 'hemólisis, enzimas hepáticas elevadas y plaquetas bajas'],
        ['LDH', 'lactato deshidrogenasa'],
        ['UCI', 'unidad de cuidados intensivos'],
        ['IV', 'intravenoso'],
        ['IM', 'intramuscular'],
        ['VO', 'vía oral'],
        ['FR', 'frecuencia respiratoria']
      ]
    }
  };

  /* ---------------------------------------------------------
     ESTADO Y UTILIDADES
     --------------------------------------------------------- */

  var state = {
    id: null,
    view: 'reference',
    scale: 1,
    pinch: null,
    pinchScale: 1,
    live: null,
    tick: null,
    scrollNext: false
  };

  function freshLive() {
    return {
      started: false,
      startedAt: 0,
      frozen: null,
      running: false,
      finishedAt: null,
      actions: [],
      path: [{ id: 'inicio', at: 0 }],
      current: 'inicio',
      done: {},
      choice: {}
    };
  }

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

    if (state.id !== id) {
      stopTick();
      releaseWake();
      state.id = id;
      state.view = 'reference';
      state.live = freshLive();
    } else if (!state.live) {
      state.live = freshLive();
    }
    state.scrollNext = false;
    paint();
  }

  function paint() {
    var alg = DATA[state.id];
    var host = document.getElementById('algo-container');
    if (!alg || !host) return;

    host.innerHTML = shellHTML(alg);

    if (!host.dataset.alvBound) {
      host.addEventListener('click', onClick);
      host.dataset.alvBound = '1';
    }

    if (state.view === 'reference') {
      stopTick();
      buildCanvas(alg);
      var vp = document.getElementById('alv-vp');
      if (vp) {
        vp.addEventListener('touchstart', onTouchStart, { passive: false });
        vp.addEventListener('touchmove', onTouchMove, { passive: false });
        vp.addEventListener('wheel', onWheel, { passive: false });
      }
      requestAnimationFrame(function () { fit(true); });
      return;
    }

    // Vista en vivo
    if (state.live.running) {
      startTick();
      acquireWake();
    } else {
      stopTick();
    }
    if (state.scrollNext) {
      state.scrollNext = false;
      requestAnimationFrame(scrollToCurrent);
    }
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

    var liveView = state.view === 'live';
    var L = state.live || freshLive();
    var tag = liveView
      ? (!L.started ? 'MODO EN VIVO' : (L.finishedAt != null ? 'RESUMEN' : 'EN VIVO'))
      : 'REFERENCIA';
    var zoom = liveView ? '' :
      '<div class="alv-zoomctl">' +
        '<button type="button" class="alv-zbtn" data-act="zoom-out" aria-label="Alejar">−</button>' +
        '<output id="alv-zoom-out" aria-live="off">100%</output>' +
        '<button type="button" class="alv-zbtn" data-act="zoom-in" aria-label="Acercar">+</button>' +
        '<button type="button" class="alv-zbtn alv-zfit" data-act="zoom-fit">Ajustar</button>' +
      '</div>';

    var content = liveView ? liveContentHTML(alg) : referenceContentHTML(alg, marks);
    var liveClass = (liveView && L.started && L.finishedAt == null) ? ' alv-root--live' : '';

    return '' +
      '<div class="alv-root' + liveClass + '" id="alv-root">' +
        '<div class="alv-banner">' +
          '<span class="alv-banner-num">' + esc(alg.num) + '</span>' +
          '<div class="alv-banner-txt">' +
            '<span class="alv-kicker">ALGORITMO · ' + esc(alg.area.toUpperCase()) + '</span>' +
            '<h2>' + esc(alg.titulo.toUpperCase()) + '</h2>' +
            '<p>' + esc(alg.subtitulo) + '</p>' +
          '</div>' +
          '<span class="alv-banner-tag">' + tag + '</span>' +
        '</div>' +

        '<div class="alv-bar">' +
          '<button type="button" class="alv-btn" data-act="back">' +
            '<i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Todos' +
          '</button>' +
          '<div class="alv-toggle" role="group" aria-label="Vista">' +
            '<button type="button" class="alv-toggle-btn' + (!liveView ? ' on' : '') + '" data-act="view-ref" aria-pressed="' + (!liveView) + '">Referencia</button>' +
            '<button type="button" class="alv-toggle-btn' + (liveView ? ' on' : '') + '" data-act="view-live" aria-pressed="' + liveView + '">En vivo</button>' +
          '</div>' +
          zoom +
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

        content +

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

  function referenceContentHTML(alg, marks) {
    return '' +
      '<div class="alv-times">' +
        '<span class="alv-times-lab">Marcas de tiempo</span>' + marks +
        '<span class="alv-times-src">según fuente</span>' +
      '</div>' +

      '<div class="alv-viewport" id="alv-vp" tabindex="0" aria-label="Diagrama de flujo. Usa los botones para ampliar o arrastra para mover.">' +
        '<div class="alv-zoom" id="alv-zoom">' +
          '<div class="alv-canvas" id="alv-canvas"></div>' +
        '</div>' +
      '</div>' +
      '<p class="alv-hint"><i class="fa-solid fa-hand-pointer" aria-hidden="true"></i> Arrastra para mover · pellizca o usa − / + para ampliar</p>';
  }

  /* ---------------------------------------------------------
     MODO EN VIVO
     --------------------------------------------------------- */

  function phaseOf(alg, id) {
    for (var i = 0; i < alg.phases.length; i++) if (alg.phases[i].id === id) return alg.phases[i];
    return null;
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function fmtClock(ms) {
    var t = Math.max(0, Math.floor((ms || 0) / 1000));
    var h = Math.floor(t / 3600);
    var m = Math.floor((t % 3600) / 60);
    var s = t % 60;
    return (h > 0 ? h + ':' + pad2(m) : pad2(m)) + ':' + pad2(s);
  }

  function liveElapsed() {
    var L = state.live;
    if (!L) return 0;
    if (L.frozen != null) return L.frozen;
    if (!L.startedAt) return 0;
    return Math.max(0, Date.now() - L.startedAt);
  }

  function edgeNext(alg, id) {
    var out = (alg.edges || []).filter(function (e) { return e.from === id; });
    if (!out.length) return null;
    for (var i = 0; i < out.length; i++) if (out[i].kind === 'yes') return out[i].to;
    return out[0].to;
  }

  // Reconstruye el recorrido a partir de las acciones (permite deshacer exacto).
  function replay(alg) {
    var L = state.live;
    L.path = [{ id: 'inicio', at: 0 }];
    L.current = 'inicio';
    L.done = {};
    L.choice = {};

    L.actions.forEach(function (a) {
      var n = byId(alg.nodes, a.node);
      if (!n) return;
      L.done[a.node] = a.at;
      var to = null;
      if (a.kind === 'choice' && n.opts && n.opts[a.opt]) {
        L.choice[a.node] = a.opt;
        to = n.opts[a.opt].to;
      } else if (n.tipo !== 'fin') {
        to = edgeNext(alg, a.node);
      }
      if (to) {
        L.current = to;
        L.path.push({ id: to, at: a.at });
      } else {
        L.current = a.node;
      }
    });
  }

  function liveContentHTML(alg) {
    var L = state.live || freshLive();
    if (!L.started) return liveStartHTML(alg);
    if (L.finishedAt != null) return liveSummaryHTML(alg);
    return liveRunHTML(alg);
  }

  function liveStartHTML(alg) {
    return '' +
      '<div class="alv-start">' +
        '<div class="alv-start-clock"><span>Tiempo</span><b id="alv-clock">00:00</b></div>' +
        '<p class="alv-start-txt">Guía paso a paso para usar durante la atención. Marca cada acción al realizarla y el algoritmo te llevará al siguiente paso.</p>' +
        '<button type="button" class="alv-start-btn" data-act="live-start">' +
          '<i class="fa-solid fa-play" aria-hidden="true"></i> Iniciar' +
        '</button>' +
        '<ul class="alv-start-list">' +
          '<li><i class="fa-solid fa-clock" aria-hidden="true"></i> El cronómetro se calcula con la hora del dispositivo: sigue contando si bloqueas la pantalla.</li>' +
          '<li><i class="fa-solid fa-mobile-screen" aria-hidden="true"></i> En el celular tendrás una barra fija con Hecho / Sí / No / Deshacer.</li>' +
          '<li><i class="fa-solid fa-moon" aria-hidden="true"></i> Mantiene la pantalla encendida mientras está activo, si el navegador lo permite.</li>' +
          '<li><i class="fa-solid fa-lock" aria-hidden="true"></i> No guarda ni envía datos. Al finalizar puedes copiar el resumen.</li>' +
        '</ul>' +
      '</div>';
  }

  function liveMarksHTML(alg) {
    return alg.timeMarks.map(function (tm) {
      return '<span class="alv-pill alv-pill--live" data-mark="' + tm.min + '"' +
        (tm.node ? ' data-mark-node="' + esc(tm.node) + '"' : '') +
        ' title="' + (tm.src === 'demo' ? 'Tiempo de demostración' : 'Tomado de la fuente') + '">' +
        '<i class="fa-regular fa-clock" aria-hidden="true"></i>' + esc(tm.label) + (tm.src === 'demo' ? ' <b>DEMO</b>' : '') + '</span>';
    }).join('');
  }

  function liveRunHTML(alg) {
    var L = state.live;
    var cur = byId(alg.nodes, L.current);
    if (!cur) return '<p class="alv-live-error">No se encontró el paso actual.</p>';

    var ph = phaseOf(alg, cur.phase);
    var trail = L.path.map(function (p) {
      var n = byId(alg.nodes, p.id);
      if (!n) return '';
      var isCur = p.id === L.current;
      var ch = L.choice[p.id] != null && n.opts ? n.opts[L.choice[p.id]] : null;
      var t = L.done[p.id] != null ? L.done[p.id] : p.at;
      return '<span class="alv-trail-i ' + (isCur ? 'now' : 'done') + '">' +
        (isCur ? '<i class="fa-solid fa-location-dot" aria-hidden="true"></i>' : '<i class="fa-solid fa-check" aria-hidden="true"></i>') +
        '<b>' + fmtClock(t) + '</b> ' + esc(n.kicker || n.title) +
        (ch ? ' · ' + esc(ch.label) : '') + '</span>';
    }).join('<span class="alv-trail-sep" aria-hidden="true"></span>');

    var futures = '';
    if (cur.opts) {
      futures = cur.opts.map(function (o) {
        var d = byId(alg.nodes, o.to);
        return '<span class="alv-trail-sep future" aria-hidden="true"></span>' +
          '<span class="alv-trail-i future">' + esc(d ? d.kicker || d.title : o.to) + '</span>';
      }).join('');
    }

    var stepKicker = 'PASO ' + (cur.step || '') + (cur.kicker ? (cur.step ? ' · ' : '') + cur.kicker : '');

    return '' +
      '<div class="alv-clockbar" id="alv-clockbar">' +
        '<div class="alv-clockbox"><span>Tiempo</span><b id="alv-clock">' + fmtClock(liveElapsed()) + '</b></div>' +
        '<div class="alv-clockmarks">' + liveMarksHTML(alg) + '</div>' +
        '<div class="alv-clockacts">' +
          '<button type="button" class="alv-btn alv-btn--ghost" data-act="live-finish" title="Terminar y ver el resumen">' +
            '<i class="fa-solid fa-flag-checkered" aria-hidden="true"></i> Finalizar</button>' +
          '<button type="button" class="alv-btn alv-btn--ghost" data-act="live-restart" title="Volver al inicio">' +
            '<i class="fa-solid fa-rotate-left" aria-hidden="true"></i> Reiniciar</button>' +
        '</div>' +
        '<p class="alv-alert" id="alv-alert" role="status"></p>' +
      '</div>' +

      '<div class="alv-trail" aria-label="Recorrido">' + trail + futures + '</div>' +

      '<div class="alv-flowlink" aria-hidden="true"><svg viewBox="0 0 20 34" width="20" height="34">' +
        '<path d="M10 1 V25" /><path class="head" d="M5 22 L10 29 L15 22" /></svg></div>' +

      liveCardHTML(alg, cur, stepKicker, ph) +
      liveMobileHTML(alg, cur);

      // Trigger reflow to enable transition
      var liveCard = document.getElementById('alv-live-current');
      if (liveCard) { void liveCard.offsetWidth; liveCard.style.opacity = '1'; }
  }

  function liveCardHTML(alg, n, kicker, ph) {
    var L = state.live;
    var done = L.done[n.id] != null;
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

    var countdown = n.repeat
      ? '<div class="alv-countdown" id="alv-countdown"><i class="fa-solid fa-hourglass-half" aria-hidden="true"></i> <span>Repetir en ' + fmtClock(n.repeat.min * 60000) + '</span></div>' +
        '<p class="alv-countdown-src">Cuenta regresiva ' + esc(n.repeat.label) + '.</p>'
      : '';
    cardStyle = 'style="opacity:0;"';

    var flag = n.flag ? '<span class="alv-flag alv-flag--card">Pendiente de verificar</span>' : '';

    var cardCls = 'alv-livecard alv-livecard--' + esc(n.tipo) + (n.crit ? ' alv-livecard--crit' : '') + (done ? ' is-done' : '') + ' alv-livecard--step';
    return '<div class="' + cardCls + '" id="alv-live-current" data-node="' + esc(n.id) + '" style="opacity:0;">' +
      '<div class="alv-livecard-h">' +
        '<span class="alv-livecard-step">' + esc(kicker) + '</span>' +
        (ph ? '<span class="alv-livecard-phase">' + esc(ph.name) + (ph.time ? ' · ' + esc(ph.time) : '') + '</span>' : '') +
        (n.time ? '<span class="alv-pill alv-pill--card">' + esc(n.time) + '</span>' : '') +
        noteBtns +
      '</div>' +
      '<h3 class="alv-livecard-t">' + esc(n.title) + '</h3>' +
      flag + bullets + dose + countdown +
      '<div class="alv-livecard-actions">' + liveActionsHTML(alg, n, done) + '</div>' +
      (state.live.actions.length
        ? '<button type="button" class="alv-linkbtn" data-act="live-undo"><i class="fa-solid fa-rotate-left" aria-hidden="true"></i> Deshacer último paso</button>'
        : '') +
      '</div>';
  }

  function liveActionsHTML(alg, n, done) {
    var L = state.live;
    if (L.finishedAt != null) return '';

    // Cualquier paso con opciones se resuelve eligiendo la rama:
    // así el recorrido siempre queda registrado (Sí / No / alternativas).
    if (n.opts && n.opts.length) {
      return '<div class="alv-decisions">' + n.opts.map(function (o, i) {
        var d = byId(alg.nodes, o.to);
        return '<button type="button" class="alv-big alv-big--' + esc(o.kind || 'yes') + '" data-act="live-opt" data-opt="' + i + '">' +
          '<b>' + esc(o.label) + '</b>' +
          (d ? '<span>' + esc(d.kicker || d.title) + '</span>' : '') +
        '</button>';
      }).join('') + '</div>';
    }

    if (done) return '';

    if (n.tipo === 'fin') {
      return '<button type="button" class="alv-big alv-big--primary" data-act="live-finish">' +
        '<i class="fa-solid fa-flag-checkered" aria-hidden="true"></i> Finalizar atención</button>';
    }

    return '<button type="button" class="alv-big alv-big--primary" data-act="live-done">' +
      '<i class="fa-solid fa-check" aria-hidden="true"></i> Hecha</button>';
  }

  function liveMobileHTML(alg, cur) {
    var L = state.live;
    if (L.finishedAt != null) return '';
    var done = L.done[cur.id] != null;
    var btns = '<button type="button" class="alv-mbtn alv-mbtn--undo" data-act="live-undo"' + (L.actions.length ? '' : ' disabled') + '>' +
      '<i class="fa-solid fa-rotate-left" aria-hidden="true"></i> Deshacer</button>';

    if (cur.opts && cur.opts.length) {
      cur.opts.forEach(function (o, i) {
        btns += '<button type="button" class="alv-mbtn alv-mbtn--' + esc(o.kind || 'yes') + '" data-act="live-opt" data-opt="' + i + '">' + esc(o.label) + '</button>';
      });
    } else if (cur.tipo === 'fin') {
      btns += '<button type="button" class="alv-mbtn alv-mbtn--ok" data-act="live-finish">Finalizar</button>';
    } else if (!done) {
      btns += '<button type="button" class="alv-mbtn alv-mbtn--ok" data-act="live-done"><i class="fa-solid fa-check" aria-hidden="true"></i> Hecho</button>';
    }

    return '<div class="alv-mobile" id="alv-mobile">' +
      '<div class="alv-mobile-top">' +
        '<span>' + esc(cur.kicker || cur.title) + '</span>' +
        '<b id="alv-mclock">' + fmtClock(liveElapsed()) + '</b>' +
      '</div>' +
      '<div class="alv-mobile-btns">' + btns + '</div>' +
    '</div>';
  }

  function liveSummaryHTML(alg) {
    var L = state.live;
    var rows = L.actions.map(function (a) {
      var n = byId(alg.nodes, a.node);
      if (!n) return '';
      var ch = a.kind === 'choice' && n.opts ? n.opts[a.opt] : null;
      return '<li><b>' + fmtClock(a.at) + '</b><span>' + esc(n.kicker || n.title) +
        (ch ? ' <em>→ ' + esc(ch.label) + '</em>' : '') + '</span></li>';
    }).join('');

    return '' +
      '<div class="alv-summary">' +
        '<h3><i class="fa-solid fa-flag-checkered" aria-hidden="true"></i> Atención finalizada</h3>' +
        '<p class="alv-summary-total">Tiempo total <b>' + fmtClock(L.frozen) + '</b></p>' +
        '<ol class="alv-summary-list">' + (rows || '<li><span>Sin acciones registradas.</span></li>') + '</ol>' +
        '<div class="alv-summary-actions">' +
          '<button type="button" class="alv-big alv-big--primary" data-act="copy-summary">' +
            '<i class="fa-solid fa-copy" aria-hidden="true"></i> Copiar resumen</button>' +
          '<button type="button" class="alv-btn" data-act="live-restart">' +
            '<i class="fa-solid fa-rotate-left" aria-hidden="true"></i> Reiniciar</button>' +
        '</div>' +
        '<span class="alv-copy-msg" id="alv-copy-msg" role="status"></span>' +
        '<p class="alv-summary-note"><i class="fa-solid fa-lock" aria-hidden="true"></i> No se guarda ni se envía nada. El resumen solo existe en esta pantalla hasta que lo copies.</p>' +
      '</div>';
  }

  function summaryText(alg) {
    var L = state.live;
    var lines = [alg.titulo.toUpperCase() + ' · resumen de ejecución', ''];
    L.actions.forEach(function (a) {
      var n = byId(alg.nodes, a.node);
      if (!n) return;
      var ch = a.kind === 'choice' && n.opts ? n.opts[a.opt] : null;
      lines.push(fmtClock(a.at) + ' · ' + (n.kicker || n.title) + (ch ? ' → ' + ch.label : ''));
    });
    lines.push('', 'Tiempo total: ' + fmtClock(L.frozen));
    lines.push(alg.aviso);
    lines.push('Fuente: ' + alg.fuente.t + ' · revisado ' + alg.revisado);
    return lines.join('\n');
  }

  function startLive() {
    state.live = freshLive();
    var L = state.live;
    L.started = true;
    L.startedAt = Date.now();
    L.running = true;
    state.view = 'live';
    state.scrollNext = true;
    acquireWake();
    paint();
  }

  function completeAction() {
    var alg = DATA[state.id], L = state.live;
    if (!alg || !L || !L.running) return;
    var n = byId(alg.nodes, L.current);
    if (!n || L.done[L.current] != null) return;
    L.actions.push({ kind: 'done', node: L.current, at: liveElapsed() });
    replay(alg);
    state.scrollNext = true;
    paint();
  }

  function chooseOption(i) {
    var alg = DATA[state.id], L = state.live;
    if (!alg || !L || !L.running) return;
    var n = byId(alg.nodes, L.current);
    if (!n || !n.opts || !n.opts[i]) return;
    L.actions.push({ kind: 'choice', node: L.current, opt: i, at: liveElapsed() });
    replay(alg);
    state.scrollNext = true;
    paint();
  }

  function undoAction() {
    var alg = DATA[state.id], L = state.live;
    if (!alg || !L || !L.actions.length || L.finishedAt != null) return;
    L.actions.pop();
    replay(alg);
    state.scrollNext = true;
    paint();
  }

  function finishLive() {
    var L = state.live;
    if (!L || !L.started || L.finishedAt != null) return;
    L.frozen = liveElapsed();
    L.finishedAt = L.frozen;
    L.running = false;
    stopTick();
    releaseWake();
    state.scrollNext = true;
    paint();
  }

  function resetLiveSession() {
    if (!state.live) return;
    if (state.live.actions.length && state.live.finishedAt == null) {
      var ok = true;
      try { ok = window.confirm('¿Reiniciar el modo en vivo? Se perderá el recorrido actual.'); } catch (e) { ok = true; }
      if (!ok) return;
    }
    stopTick();
    releaseWake();
    state.live = freshLive();
    state.scrollNext = false;
    paint();
  }

  function scrollToCurrent() {
    var el = document.getElementById('alv-live-current');
    if (!el) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try {
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    } catch (e) {
      el.scrollIntoView();
    }
  }

  /* --- cronómetro --- */

  function startTick() {
    stopTick();
    tickNow();
    state.tick = setInterval(tickNow, 1000);
  }

  function stopTick() {
    if (state.tick) { clearInterval(state.tick); state.tick = null; }
  }

  function tickNow() {
    var alg = DATA[state.id];
    var L = state.live;
    if (!alg || !L) return;
    var el = liveElapsed();

    ['alv-clock', 'alv-mclock'].forEach(function (id) {
      var e = document.getElementById(id);
      if (e) e.textContent = fmtClock(el);
    });

    var marks = document.querySelectorAll('[data-mark]');
    var overdueLabels = [];
    Array.prototype.forEach.call(marks, function (b) {
      var min = parseFloat(b.getAttribute('data-mark'));
      var node = b.getAttribute('data-mark-node');
      var reached = el >= min * 60000;
      var overdue = min > 0 && reached && !!node && L.done[node] == null;
      b.classList.toggle('lit', reached && !overdue);
      b.classList.toggle('overdue', overdue);
      if (overdue) {
        var lbl = b.textContent.replace(/\s+/g, ' ').trim();
        if (overdueLabels.indexOf(lbl) < 0) overdueLabels.push(lbl);
      }
    });

    var alert = document.getElementById('alv-alert');
    if (alert) {
      if (overdueLabels.length) {
        var curNode = byId(alg.nodes, L.current);
        alert.innerHTML = '<i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> Marca de tiempo alcanzada: '
          + overdueLabels.join(' · ')
          + (curNode ? ' — completa «' + esc(curNode.kicker || curNode.title) + '».' : '.');
        alert.classList.add('show');
      } else {
        alert.classList.remove('show');
      }
    }

    var cd = document.getElementById('alv-countdown');
    if (cd) {
      var n = byId(alg.nodes, L.current);
      if (n && n.repeat) {
        var start = L.path[L.path.length - 1].at;
        var rem = n.repeat.min * 60000 - (el - start);
        var span = cd.querySelector('span') || cd;
        if (rem <= 0) {
          span.textContent = 'Ahora';
          cd.classList.add('due');
        } else {
          span.textContent = 'Repetir en ' + fmtClock(rem);
          cd.classList.remove('due');
        }
      }
    }
  }

  /* --- Wake Lock (con respaldo silencioso) --- */

  var wakeLock = null;

  function acquireWake() {
    if (!state.live || !state.live.running) return;
    if (document.visibilityState !== 'visible') return;
    if (!('wakeLock' in navigator) || !navigator.wakeLock || typeof navigator.wakeLock.request !== 'function') return;
    try {
      navigator.wakeLock.request('screen').then(function (lock) {
        wakeLock = lock;
        try {
          lock.addEventListener('release', function () { if (wakeLock === lock) wakeLock = null; });
        } catch (e) {}
      }).catch(function () { /* sin wake lock: el modo en vivo sigue funcionando */ });
    } catch (e) { /* navegador sin soporte */ }
  }

  function releaseWake() {
    try {
      if (wakeLock && typeof wakeLock.release === 'function') wakeLock.release();
    } catch (e) {}
    wakeLock = null;
  }

  /* --- copiar resumen --- */

  function copySummary() {
    var alg = DATA[state.id];
    if (!alg) return;
    var txt = summaryText(alg);
    var msg = document.getElementById('alv-copy-msg');

    function done(ok) {
      if (!msg) return;
      msg.textContent = ok ? 'Resumen copiado al portapapeles.' : 'No se pudo copiar. Selecciona el texto manualmente.';
      msg.classList.toggle('is-error', !ok);
      msg.classList.add('show');
    }

    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = txt;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, txt.length);
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        done(ok);
      } catch (e) {
        done(false);
      }
    }

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(txt).then(function () { done(true); }).catch(fallback);
    } else {
      fallback();
    }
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
        return '<button type="button" class="alv-branch alv-branch--' + esc(o.kind || 'yes') + '" data-focus="' + esc(o.to) + '" title="Ir a este paso">' +
          '<b>' + esc(o.label) + '</b>' +
          '<i class="fa-solid fa-arrow-right" aria-hidden="true"></i>' +
          '<span>' + esc(dest ? dest.kicker || dest.title : o.to) + '</span></button>';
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

  function focusNode(id) {
    var canvas = document.getElementById('alv-canvas');
    var vp = document.getElementById('alv-vp');
    if (!canvas || !vp) return;
    var prev = canvas.querySelector('.alv-card.is-focus');
    if (prev) prev.classList.remove('is-focus');
    var el = canvas.querySelector('.alv-card[data-node="' + id + '"]');
    if (!el) return;
    el.classList.add('is-focus');
    var s = state.scale || 1;
    var left = el.offsetLeft * s - vp.clientWidth / 2 + (el.offsetWidth * s) / 2;
    var top = el.offsetTop * s - 10;
    try {
      vp.scrollTo({ left: Math.max(0, left), top: Math.max(0, top), behavior: 'smooth' });
    } catch (err) {
      vp.scrollLeft = Math.max(0, left);
      vp.scrollTop = Math.max(0, top);
    }
  }

  function onClick(e) {
    var focus = e.target.closest ? e.target.closest('[data-focus]') : null;
    if (focus) { focusNode(focus.getAttribute('data-focus')); return; }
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
    else if (act === 'view-live') { state.view = 'live'; paint(); }
    else if (act === 'view-ref') { state.view = 'reference'; paint(); }
    else if (act === 'live-start') startLive();
    else if (act === 'live-done') completeAction();
    else if (act === 'live-opt') chooseOption(parseInt(t.getAttribute('data-opt'), 10));
    else if (act === 'live-undo') undoAction();
    else if (act === 'live-finish') finishLive();
    else if (act === 'live-restart') resetLiveSession();
    else if (act === 'copy-summary') copySummary();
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
    state.live = null;
    state.view = 'reference';
    state.scrollNext = false;
    stopTick();
    releaseWake();
    closeNote();
    var host = document.getElementById('algo-container');
    if (host) host.classList.add('hidden');
    if (typeof ALG !== 'undefined') { ALG.cur = null; ALG.path = []; }
  }

  function back() {
    var L = state.live;
    if (L && L.started && L.finishedAt == null && L.actions.length) {
      var ok = true;
      try { ok = window.confirm('¿Salir del modo en vivo? Se perderá el recorrido actual.'); } catch (e) { ok = true; }
      if (!ok) return;
    }
    closeLive();
    if (prev.algBack) prev.algBack();
  }

  // El cronómetro usa timestamps: al volver de segundo plano solo hay que
  // reanudar el refresco visual y, si es posible, el bloqueo de pantalla.
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && state.live && state.live.running) {
      startTick();
      acquireWake();
    }
  });
  window.addEventListener('pagehide', releaseWake);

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

