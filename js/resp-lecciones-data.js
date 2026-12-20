/* =========================================================
   ADROOSIS | Módulo respiratorio: lecciones animadas (contenido)
   Mismo formato que js/estudio-lecciones-data.js, que debe cargar antes.
   onda(s, t, r): muestra de audio en el segundo t; r es ruido filtrado alrededor de hz(s).
   Revisión: tools/check-lecciones.js
   ========================================================= */
(function () {
  'use strict';

  const { clamp, txt, coma, curva, rejilla } = window.ESTUDIO_LEC_UTIL;
  const TAU = 2 * Math.PI;
  /* SMIL en todo: el trazado y el tórax comparten reloj y no se desfasan */
  const correr = (contenido, ancho, seg) => `<g><animateTransform attributeName="transform" type="translate" from="0 0" to="-${ancho} 0" dur="${seg}s" repeatCount="indefinite"/>${contenido}</g>`;
  const anima = (atr, vals, seg) => `<animate attributeName="${atr}" values="${vals}" dur="${seg}s" repeatCount="indefinite"/>`;
  const transforma = (tipo, vals, seg) => `<animateTransform attributeName="transform" type="${tipo}" values="${vals}" dur="${seg}s" repeatCount="indefinite"/>`;
  const en = (x, y, c, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${c}</g>`;

  /* Pulmón con el hilio en (0,0); el izquierdo del paciente es el espejo */
  const PULMON = 'M-9 -34C-24 -66 -54 -34 -62 28C-65 54 -55 60 -38 50C-24 43 -11 46 -9 32Z';
  const pulmon = (lado, clase, anim) => `<g transform="scale(${lado} 1)"><g>${anim}<path class="${clase}" d="${PULMON}"/></g></g>`;
  const TRAQUEA = '<path class="lec-traquea" d="M0 -78V-40M0 -40L-18 -18M0 -40L18 -18"/>';

  /* ---------- Ruidos respiratorios: un ciclo de 4 s ---------- */
  const T = 4;
  const campana = (t, a, b) => t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) : 0;
  const insp = t => campana(t, 0, 1.6), esp = t => campana(t, 1.7, 3.5);
  const tono = (f, t) => Math.sin(TAU * f * t);
  const FINOS = [.95, 1.02, 1.08, 1.15, 1.2, 1.26, 1.31, 1.37, 1.42, 1.48, 1.53];
  const GRUESOS = [.18, .36, .51, .72, .9, 1.12, 1.9, 2.15, 2.44, 2.8];
  const picos = (ts, t, ancho) => ts.reduce((m, c) => Math.max(m, 1 - Math.abs(t - c) / ancho), 0);
  const estalla = (ts, t, f, tau) => {
    let y = 0;
    for (const c of ts) { const u = t - c; if (u >= 0 && u < tau * 7) y += Math.exp(-u / tau) * Math.sin(TAU * f * u); }
    return y;
  };
  const murmullo = t => .3 * insp(t) + .14 * campana(t, 1.7, 2.6);
  const cruje = t => Math.pow(Math.abs(Math.sin(TAU * 4 * t)), 5) * (insp(t) + esp(t));

  const tubo = (luz, extra) => `<path class="lec-bronquio" d="M-60 -30Q0 ${30 - luz * 2} 60 -30M-60 30Q0 ${luz * 2 - 30} 60 30"/>${extra}`;
  const aire = (seg, n = 5) => {
    let s = '';
    for (let i = 0; i < n; i++) s += `<circle r="3.2" class="lec-f-celeste"><animateMotion dur="${seg}s" begin="-${(seg * i / n).toFixed(2)}s" repeatCount="indefinite" path="M-60 ${(i % 3 - 1) * 9}Q0 0 60 ${((i + 1) % 3 - 1) * 9}"/></circle>`;
    return s;
  };
  const alveolos = anim => [[-26, -18], [12, -26], [36, 6], [-2, 10], [-34, 18], [14, 38]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="13" class="lec-alveolo">${anim(i)}</circle>`).join('');

  const RUIDOS = {
    normal: {
      t: 'Murmullo vesicular', hz: 260, zona: [[-38, 26], [38, 26]], e: murmullo, onda: (t, r) => r * 1.6 * murmullo(t),
      z: alveolos(() => anima('r', '11;16;16;11;11', T)), pie: 'Alvéolos que se llenan',
      f: [['Cuándo', 'Inspiración y comienzo de la espiración'], ['Tono', 'Suave y grave'], ['Dónde', 'Campos periféricos']],
      n: 'La inspiración se oye más larga que la espiración. Si en la periferia oyes un soplo tubárico, con espiración fuerte y larga, piensa en consolidación.'
    },
    sibilancias: {
      t: 'Sibilancias', hz: 300, zona: [[-34, 4], [34, 4]], e: t => .85 * esp(t) + .25 * insp(t),
      onda: (t, r) => (.85 * esp(t) + .2 * insp(t)) * (.34 * tono(440, t) + .2 * tono(587, t) + .08 * tono(880, t)) + .25 * r * murmullo(t),
      z: tubo(9, aire(2.4)), pie: 'Bronquio estrecho que vibra',
      f: [['Cuándo', 'Sobre todo en la espiración'], ['Tono', 'Agudo, musical'], ['Piensa en', 'Asma, EPOC, anafilaxia']],
      n: 'Si hay una sola sibilancia, fija y localizada, piensa en cuerpo extraño o tumor. Tórax silente con mucho esfuerzo no es mejoría: casi no entra aire.'
    },
    roncus: {
      t: 'Roncus', hz: 160, zona: [[-18, -14], [18, -14]], e: t => .75 * esp(t) + .45 * insp(t),
      onda: t => (.75 * esp(t) + .4 * insp(t)) * (.3 * tono(120, t) + .24 * tono(240, t) + .18 * tono(360, t) + .1 * tono(480, t)) * (.75 + .25 * tono(14, t)),
      z: tubo(26, aire(3) + `<ellipse cx="-14" cy="19" rx="20" ry="8" class="lec-moco">${anima('ry', '7;11;7', .5)}</ellipse><ellipse cx="22" cy="-19" rx="15" ry="7" class="lec-moco">${anima('ry', '9;5;9', .5)}</ellipse>`), pie: 'Moco en un bronquio grande',
      f: [['Cuándo', 'Espiración, a veces en las dos fases'], ['Tono', 'Grave, como un ronquido'], ['Piensa en', 'Bronquitis, EPOC, secreciones']],
      n: 'Pide al paciente que tosa y vuelve a auscultar: suelen cambiar o desaparecer al movilizar el moco.'
    },
    finos: {
      t: 'Crépitos finos', hz: 650, zona: [[-44, 42], [44, 42]], e: t => picos(FINOS, t, .02) + .2 * murmullo(t),
      onda: (t, r) => .75 * estalla(FINOS, t, 650, .0016) + .06 * r * murmullo(t),
      z: alveolos(i => anima('r', i % 2 ? '4;4;15;15;4' : '4;4;4;15;4', T)), pie: 'Alvéolos que se abren de golpe',
      f: [['Cuándo', 'Final de la inspiración'], ['Tono', 'Agudo y breve, como velcro'], ['Piensa en', 'Fibrosis, edema pulmonar, neumonía']],
      n: 'No cambian con la tos. Si están en las dos bases y hay ortopnea, piensa en insuficiencia cardíaca. Si suenan a velcro y persisten, en fibrosis.'
    },
    gruesos: {
      t: 'Crépitos gruesos', hz: 350, zona: [[-30, 14], [30, 14]], e: t => picos(GRUESOS, t, .045) + .2 * murmullo(t),
      onda: (t, r) => .85 * estalla(GRUESOS, t, 350, .005) + .08 * r * murmullo(t),
      z: tubo(30, '<path class="lec-agua" d="M-60 6Q-30 1 0 6T60 6V30H-60Z"/>' + [-34, -8, 18, 42].map((x, i) => `<circle cx="${x}" cy="18" r="4" class="lec-burbuja">${anima('cy', '24;6;-6', 1 + i * .2)}${anima('opacity', '1;1;0', 1 + i * .2)}</circle>`).join('')), pie: 'Aire que burbujea en líquido',
      f: [['Cuándo', 'Comienzo de la inspiración y espiración'], ['Tono', 'Grave, como burbujas'], ['Piensa en', 'Bronquiectasias, neumonía, edema grave']],
      n: 'Pueden cambiar con la tos. Son más largos y graves que los finos, y también se oyen en la espiración.'
    },
    estridor: {
      t: 'Estridor', hz: 900, zona: [[0, -66]], e: t => .95 * insp(t) + .15 * esp(t),
      onda: (t, r) => (.9 * insp(t) + .1 * esp(t)) * (.3 * tono(520, t) + .18 * tono(1040, t) + .1 * tono(1560, t) + .2 * r),
      z: `<g transform="rotate(90)">${tubo(6, aire(1.8))}</g>`, pie: 'Vía aérea alta casi cerrada',
      f: [['Cuándo', 'Inspiración, si el cierre está en la laringe'], ['Tono', 'Agudo; se oye sin fonendoscopio'], ['Piensa en', 'Crup, cuerpo extraño, anafilaxia, epiglotitis']],
      n: 'Es una urgencia. Deja al paciente en la posición que elija, no lo agites, no explores la faringe si sospechas epiglotitis y pide ayuda para la vía aérea ya.'
    },
    roce: {
      t: 'Roce pleural', hz: 220, zona: [[-56, 34]], e: t => .8 * cruje(t), onda: (t, r) => 1.2 * r * cruje(t),
      z: `<g>${transforma('translate', '-7 0;7 0;-7 0', T)}<path class="lec-pleura" d="M-80 -8L-68 -2L-58 -9L-46 -1L-34 -8L-22 -2L-10 -9L2 -1L14 -8L26 -2L38 -9L50 -1L62 -8L80 -3"/></g><g>${transforma('translate', '7 0;-7 0;7 0', T)}<path class="lec-pleura b" d="M-80 6L-68 0L-58 7L-46 1L-34 8L-22 0L-10 7L2 1L14 8L26 0L38 7L50 1L62 8L80 2"/></g>`, pie: 'Pleuras inflamadas que rozan',
      f: [['Cuándo', 'En las dos fases'], ['Tono', 'Áspero, como cuero'], ['Piensa en', 'Pleuritis, neumonía, infarto pulmonar']],
      n: 'No cambia con la tos y suele doler al respirar. Si desaparece al sostener la respiración, es pleural; si sigue con el latido, es pericárdico.'
    }
  };

  /* ---------- Patrones: respiraciones [inicio, duración, amplitud] en un ciclo de T segundos ---------- */
  const serie = (n, cada, dur, amp) => Array.from({ length: n }, (_, i) => [i * cada, dur, amp(i)]);
  const PAT = {
    eupnea: { t: 'Respiración normal', T: 4, r: [[0, 3.4, .5]], fr: '15/min', f: [['Pausas', 'No'], ['Profundidad', 'Normal']], n: 'Cuenta 60 segundos completos y sin avisar: si el paciente sabe que lo miras, cambia el ritmo.' },
    taquipnea: { t: 'Taquipnea superficial', T: 2, r: [[0, 1.9, .28]], fr: '30/min', f: [['Pausas', 'No'], ['Profundidad', 'Baja']], n: 'Dolor, neumonía, TEP, sepsis o fatiga. Es un signo temprano de deterioro. Con volúmenes bajos se ventila más espacio muerto.' },
    kussmaul: { t: 'Kussmaul', T: 2.5, r: [[0, 2.45, .98]], fr: '24/min', f: [['Pausas', 'No'], ['Profundidad', 'Muy alta']], n: 'Profunda, regular y sin pausas: barre CO₂ para compensar una acidosis metabólica. Pide glucemia, cetonas, gases y lactato.' },
    cheyne: { t: 'Cheyne-Stokes', T: 50, r: serie(13, 2.6, 2.5, i => .12 + .86 * Math.sin(Math.PI * (i + .5) / 13)), fr: 'Cíclica', f: [['Pausas', 'Apnea de unos 16 s aquí'], ['Profundidad', 'Crece y decrece']], n: 'Crece, decrece y se detiene. Insuficiencia cardíaca, ACV y otras lesiones cerebrales. También puede aparecer durante el sueño.' },
    biot: { t: 'Biot', T: 24, r: serie(5, 1.8, 1.75, () => .72), fr: 'En grupos', f: [['Pausas', 'Apnea entre grupos'], ['Profundidad', 'Parecida en cada grupo']], n: 'Grupos de respiraciones parecidas y apneas bruscas, sin crecer ni decrecer. Lesión del tronco encefálico u opioides: vigila la vía aérea.' },
    ataxica: { t: 'Atáxica', T: 30, r: [[0, 1.6, .7], [2.1, 1, .25], [6.2, 2.2, .95], [8.8, 1.1, .4], [10.2, 1.4, .6], [16.5, .9, .2], [18, 2, .8], [23.6, 1.3, .35], [25.4, 1.7, .75]], fr: 'Caótica', f: [['Pausas', 'Irregulares'], ['Profundidad', 'Sin patrón']], n: 'Sin orden en ritmo ni profundidad: lesión del bulbo. Puede preceder al paro respiratorio; prepara la vía aérea.' },
    apneustica: { t: 'Apnéusica', T: 8, r: [[0, 6, .85]], forma: 'meseta', fr: '7-8/min', f: [['Pausas', 'En inspiración'], ['Profundidad', 'Alta y sostenida']], n: 'Toma aire y se queda arriba antes de soltarlo. Sugiere lesión de la protuberancia.' },
    obstructiva: { t: 'Espiración prolongada', T: 4, r: [[0, 3.9, .62]], forma: 'lenta', fr: '15/min', f: [['Pausas', 'No'], ['Espiración', 'Mucho más larga']], n: 'Asma o EPOC: entra rápido y sale despacio. Si sube la frecuencia, no alcanza a vaciar y atrapa aire.' }
  };
  const vol = (p, t) => {
    t = ((t % p.T) + p.T) % p.T;
    const b = p.r.find(([i, d]) => t > i && t < i + d);
    if (!b) return 0;
    const u = (t - b[0]) / b[1], sube = Math.sin(Math.PI / 2 * u / .2);
    if (p.forma === 'meseta') return b[2] * (u < .2 ? sube : u < .78 ? 1 : Math.cos(Math.PI / 2 * (u - .78) / .22));
    if (p.forma === 'lenta') return b[2] * (u < .2 ? sube : (Math.exp(-(u - .2) * 3.4) - Math.exp(-2.72)) / (1 - Math.exp(-2.72)));
    return b[2] * Math.pow(Math.sin(Math.PI * Math.pow(u, .85)), 2);
  };

  /* ---------- Síndromes del tórax: son = [tono, duración] de la percusión ---------- */
  const TX = {
    normal: { t: 'Pulmón sano', p: 'Resonante', m: 'Presente', v: 'Normales', q: 'Central', son: [170, .12], n: 'Compara siempre un lado con el otro, a la misma altura: la diferencia vale más que el sonido aislado.' },
    neumotorax: { t: 'Neumotórax', p: 'Hiperresonante', m: 'Ausente o muy disminuido', v: 'Disminuidas', q: 'Central si es simple', son: [110, .3], n: 'Aire en la pleura: el pulmón se retrae. Dolor y disnea súbitos. Si está estable, confirma con ecografía o radiografía.' },
    tension: { t: 'Neumotórax a tensión', p: 'Hiperresonante', m: 'Ausente', v: 'Ausentes', q: 'Desviada al lado sano', son: [100, .36], n: 'Hipotensión, hipoxia y un lado sin ruidos: es un diagnóstico clínico. Descomprime de inmediato, sin esperar la radiografía, y después pon tubo de tórax. La tráquea desviada y la ingurgitación yugular son tardías y pueden faltar.' },
    derrame: { t: 'Derrame pleural', p: 'Mate', m: 'Disminuido o ausente', v: 'Disminuidas', q: 'Se aleja si es masivo', son: [300, .025], n: 'Líquido en la base, con egofonía en el borde superior. Punciona con guía ecográfica, por el borde superior de la costilla.' },
    neumonia: { t: 'Consolidación', p: 'Mate', m: 'Soplo tubárico y crépitos', v: 'Aumentadas', q: 'Central', son: [300, .03], n: 'El alvéolo lleno transmite mejor el sonido: aumentan las vibraciones y la voz (egofonía, pectoriloquia). Así se distingue del derrame, que también es mate.' },
    atelectasia: { t: 'Atelectasia', p: 'Mate', m: 'Disminuido o ausente', v: 'Disminuidas', q: 'Desviada al lado enfermo', son: [290, .03], n: 'El pulmón sin aire pierde volumen y jala la tráquea y el diafragma. Busca tapón de moco, cuerpo extraño, tumor o un tubo demasiado profundo.' }
  };
  const golpe = (u, [f, tau]) => u < 0 || u > .6 ? 0 : .8 * Math.exp(-u / tau) * (.6 * tono(f, u) + .3 * tono(f * 2, u) + .25 * tono(f * 3, u));

  /* ---------- Ventilador: volumen control con flujo constante, un solo compartimento ---------- */
  const PULM = { normal: { C: 50, R: 10 }, sdra: { C: 25, R: 12 }, obst: { C: 55, R: 28 } }; // mL/cmH₂O, cmH₂O/(L/s)
  const PESO = 65, FLUJO = 1, PAUSA = .3; // peso predicho (kg), L/s, s
  const vent = s => {
    const { C, R } = PULM[s.p], ciclo = 60 / s.fr, ti = s.vt / 1000 / FLUJO, te = ciclo - ti - PAUSA, tau = R * C / 1000;
    const k = Math.exp(-te / tau), dist = s.vt / C, auto = dist * k / (1 - k), meseta = s.peep + auto + dist;
    return { C, R, ciclo, ti, te, tau, auto, dist, meseta, pico: meseta + R * FLUJO, kg: s.vt / PESO };
  };
  // Presión en la vía aérea, no en el alvéolo: al abrir la válvula cae a PEEP enseguida. Por eso la auto-PEEP no se ve aquí, sino en el flujo
  const presion = (v, s, t) => t < v.ti ? s.peep + v.auto + v.R * FLUJO + 1000 * FLUJO * t / v.C : t < v.ti + PAUSA ? v.meseta : s.peep + (v.meseta - s.peep) * Math.exp(-(t - v.ti - PAUSA) / .09);
  const flujo = (v, s, t) => t < v.ti ? FLUJO : t < v.ti + PAUSA ? 0 : -(v.meseta - s.peep) / v.R * Math.exp(-(t - v.ti - PAUSA) / v.tau);

  window.ESTUDIO_LECCIONES.push(
    {
      id: 'ruidos-resp', area: 'respiratorio', icono: 'fa-stethoscope', titulo: 'Ruidos que se ven y se oyen', gancho: 'Escucha sibilancias, crépitos y estridor, y mira qué los produce',
      fuente: 'Bohadana y cols., Fundamentals of Lung Auscultation, NEJM 2014. Sonido sintético: enseña ritmo y timbre, no reemplaza la auscultación',
      controles: [{ k: 's', label: 'Ruido', val: 'normal', ops: [['normal', 'Normal'], ['sibilancias', 'Sibilancias'], ['roncus', 'Roncus'], ['finos', 'Crépitos finos'], ['gruesos', 'Crépitos gruesos'], ['estridor', 'Estridor'], ['roce', 'Roce pleural']] }],
      ciclo: () => T, hz: s => RUIDOS[s.s].hz, onda: (s, t, r) => RUIDOS[s.s].onda(t, r),
      dibuja: s => {
        const R = RUIDOS[s.s], E = 200, resp = transforma('scale', '1 1;1.07 1.05;1.07 1.05;1 1;1 1', T);
        let d = '', m = '';
        for (let x = 0; x <= 600; x += 2) { const a = 1 + 24 * clamp(R.e((x + 100) % E / E * T)) * (.72 + .28 * Math.abs(Math.sin(x * 1.7))); d += `M${x} ${(178 - a).toFixed(1)}V${(178 + a).toFixed(1)}`; }
        for (let x = -100; x < 600; x += E) m += `<path class="lec-dia" d="M${x} 208H${x + 80}"/><path class="lec-sis" d="M${x + 85} 208H${x + 175}"/>` + txt(x + 40, 224, 'inspira', 'lec-chico') + txt(x + 130, 224, 'espira', 'lec-chico');
        return en(92, 84, pulmon(1, 'lec-pulmon', resp) + pulmon(-1, 'lec-pulmon', resp) + TRAQUEA + R.zona.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" class="lec-foco"/><circle cx="${x}" cy="${y}" r="8" class="lec-onda">${anima('r', '8;24', 1.6)}${anima('opacity', '.9;0', 1.6)}</circle>`).join('')) +
          '<path class="lec-marca" d="M166 68H224"/><circle cx="292" cy="68" r="64" class="lec-lupa"/><clipPath id="lec-lupa"><circle cx="292" cy="68" r="62"/></clipPath>' +
          `<g clip-path="url(#lec-lupa)">${en(292, 68, R.z, 1.08)}</g>` + txt(292, 147, R.pie, 'lec-chico') + correr(`<path class="lec-fono" d="${d}"/>${m}`, E, T) + '<path class="lec-cursor" d="M100 152V210"/>'; // lo que suena ahora pasa por x = 100
      },
      lee: s => RUIDOS[s.s],
      quiz: [
        ['Niño con tos perruna y un ruido agudo al inspirar que oyes sin fonendoscopio.', ['Estridor: vía aérea alta', 'Sibilancias: bronquios pequeños', 'Crépitos finos: alvéolos', 'Roncus: secreciones'], 'El estridor inspiratorio apunta a la laringe. No lo agites: puede empeorar la obstrucción.'],
        ['Ruidos graves, como ronquidos, que cambian después de toser.', ['Roncus', 'Crépitos finos', 'Roce pleural', 'Estridor'], 'El moco se mueve con la tos. Los crépitos finos y el roce no cambian.'],
        ['Asmático agotado: antes sibilaba y ahora no se oye nada. ¿Qué significa?', ['Obstrucción crítica: casi no entra aire', 'Buena respuesta al salbutamol', 'Puede irse a casa', 'Solo está ansioso'], 'El tórax silente es un signo de amenaza vital, no de mejoría.']
      ]
    },
    {
      id: 'patrones-resp', area: 'respiratorio', icono: 'fa-lungs', titulo: 'Patrones respiratorios', gancho: 'Mira respirar en tiempo real y cuenta la apnea',
      fuente: 'StatPearls: Abnormal Respirations y Cheyne-Stokes Respirations. Trazados ilustrativos',
      controles: [{ k: 'p', label: 'Patrón', val: 'eupnea', ops: [['eupnea', 'Normal'], ['taquipnea', 'Taquipnea'], ['kussmaul', 'Kussmaul'], ['cheyne', 'Cheyne-Stokes'], ['biot', 'Biot'], ['ataxica', 'Atáxica'], ['apneustica', 'Apnéusica'], ['obstructiva', 'Obstructiva']] }],
      dibuja: s => {
        // 10 px por segundo: el cursor marca el instante que muestra el tórax
        const p = PAT[s.p], X0 = 330, ancho = p.T * 10, n = Math.max(24, Math.round(p.T * 8));
        const ahora = Array.from({ length: n + 1 }, (_, i) => vol(p, i / n * p.T + X0 / 10));
        const resp = transforma('scale', ahora.map(v => `${(1 + .2 * v).toFixed(3)} ${(1 + .17 * v).toFixed(3)}`).join(';'), p.T);
        return rejilla(150, 210) + en(200, 74, pulmon(1, 'lec-pulmon', resp) + pulmon(-1, 'lec-pulmon', resp) + TRAQUEA, .95) +
          `<g>${transforma('translate', ahora.map(v => `0 ${(v * 10).toFixed(1)}`).join(';'), p.T)}<path class="lec-diafragma" d="M122 136Q160 122 200 132Q240 122 278 136"/></g>` +
          correr(`<path class="lec-linea verde" d="${curva(x => 205 - 50 * vol(p, x / 10), 0, 400 + ancho, Math.round((400 + ancho) / 2))}"/>`, ancho, p.T) +
          `<path class="lec-tapa" d="M${X0} 148H400V212H${X0}Z"/><path class="lec-cursor" d="M${X0} 150V210"/><circle cx="${X0}" cy="${(205 - 50 * ahora[0]).toFixed(1)}" r="5" class="lec-punto verde">${anima('cy', ahora.map(v => (205 - 50 * v).toFixed(1)).join(';'), p.T)}</circle>` +
          txt(366, 185, p.fr, 'lec-chico') + txt(8, 226, 'Tiempo real: cada cuadro son 2 segundos', 'lec-chico', 'start');
      },
      lee: s => ({ t: PAT[s.p].t, f: [['Frecuencia', PAT[s.p].fr], ...PAT[s.p].f], n: PAT[s.p].n }),
      quiz: [
        ['Joven con vómito y deshidratación que respira rápido, profundo y sin pausas. ¿Qué pides primero?', ['Glucemia, cetonas y gases', 'Tomografía de cráneo', 'Espirometría', 'Ecocardiograma'], 'Kussmaul compensa una acidosis metabólica, como la cetoacidosis.'],
        ['La respiración crece, decrece y se detiene, una y otra vez.', ['Cheyne-Stokes', 'Biot', 'Kussmaul', 'Apnéusica'], 'En Biot las respiraciones de cada grupo son parecidas y la pausa llega de golpe.'],
        ['Respiración sin ningún orden en ritmo ni profundidad. ¿Qué haces?', ['Preparar la vía aérea: puede parar', 'Dar un ansiolítico', 'Observar en sala', 'Pedir espirometría'], 'La respiración atáxica indica daño del bulbo y puede preceder al paro.']
      ]
    },
    {
      id: 'torax-sindromes', area: 'respiratorio', icono: 'fa-hand', titulo: 'Percute y compara', gancho: 'Neumotórax, derrame o neumonía: diferéncialos con las manos',
      fuente: 'Manual MSD, evaluación del paciente pulmonar; ATLS, 10.ª ed. Percusión sintética: dos golpes en el lado sano y dos en el otro',
      controles: [{ k: 'd', label: 'Lado derecho del paciente', val: 'normal', ops: [['normal', 'Sano'], ['neumotorax', 'Neumotórax'], ['tension', 'A tensión'], ['derrame', 'Derrame'], ['neumonia', 'Consolidación'], ['atelectasia', 'Atelectasia']] }],
      ciclo: () => 2.4, onda: (s, t) => golpe(t, TX.normal.son) + golpe(t - .5, TX.normal.son) + golpe(t - 1.2, TX[s.d].son) + golpe(t - 1.7, TX[s.d].son),
      dibuja: s => {
        const d = s.d, S = 3.4, sano = transforma('scale', '1 1;1.06 1.05;1 1', S), aireP = d === 'neumotorax' || d === 'tension';
        const dx = { tension: 14, atelectasia: -12 }[d] || 0, base = { tension: 66, atelectasia: 42 }[d] || 60;
        const k = { neumotorax: [.5, .6], tension: [.3, .42], derrame: [.86, .74], atelectasia: [.6, .6] }[d];
        const enfermo = k ? transforma('scale', `${k[0]} ${k[1]};${(k[0] * 1.02).toFixed(3)} ${(k[1] * 1.02).toFixed(3)};${k[0]} ${k[1]}`, S) : sano;
        const cav = `M-8 -42C-28 -72 -62 -40 -69 28L-71 ${base}Q-40 ${base - 18} -8 ${base - 6}Z`;
        const agua = y => `M-80 ${y}Q-56 ${y + 22} -4 ${y + 24}V80H-80Z`;
        const extra = {
          neumonia: '<path class="lec-consolida" d="M-11 8L-60 14C-65 54 -55 60 -38 50C-24 43 -11 46 -9 32Z"/>' + [[-48, 30], [-34, 24], [-22, 32], [-44, 44], [-29, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" class="lec-burbuja"/>`).join(''),
          derrame: `<clipPath id="lec-cav"><path d="${cav}"/></clipPath><g clip-path="url(#lec-cav)"><path class="lec-agua" d="${agua(2)}">${anima('d', `${agua(2)};${agua(6)};${agua(2)}`, S)}</path></g>`
        }[d] || '';
        const golpea = (atr, vals, a) => `<animate attributeName="${atr}" values="${vals}" keyTimes="0;${a.toFixed(3)};${(a + .18).toFixed(3)};1" dur="2.4s" repeatCount="indefinite"/>`;
        const percute = (x, t, c, t0) => `<circle cx="${x}" cy="134" r="6" class="lec-foco"/>` + [t0, t0 + .5].map(g => `<circle cx="${x}" cy="134" r="0" class="lec-onda ${c}">${golpea('r', '0;7;26;0', g / 2.4)}${golpea('stroke-opacity', '0;1;0;0', g / 2.4)}</circle>`).join('') + txt(x, 222, t, c ? 'lec-cap rojo' : 'lec-cap');
        return '<path class="lec-torax" d="M128 14C78 26 74 90 80 204H320C326 90 322 26 272 14"/>' +
          en(200, 106, `<path class="lec-cavidad${aireP ? ' aire' : ''}" d="${cav}"/>` + pulmon(1, 'lec-pulmon' + (d === 'normal' ? '' : ' mal'), enfermo) + extra +
            en(dx > 0 ? 10 : 0, 0, pulmon(-1, 'lec-pulmon', sano), dx > 0 ? .88 : 1) + `<g class="lec-giro" style="transform:translateX(${dx}px)">${TRAQUEA}<path class="lec-corazon" d="M-8 2C-14 24 4 46 24 48C36 34 24 8 8 0Z"/></g><path class="lec-diafragma" d="M-74 ${base + 4}Q-40 ${base - 16} -6 ${base - 2}M6 60Q40 44 74 64"/>`, 1.4) +
          percute(134, TX[d].p, d === 'normal' ? '' : 'mal', 1.2) + percute(270, 'Resonante', '', 0) + txt(38, 20, 'Derecho', 'lec-chico') + txt(362, 20, 'Izquierdo', 'lec-chico') + (dx ? txt(38, 108, 'Tráquea', 'lec-chico rojo') + txt(38, 124, dx > 0 ? 'empujada →' : '← jalada', 'lec-chico rojo') : '');
      },
      lee: s => { const x = TX[s.d]; return { t: x.t, f: [['Percusión', x.p], ['Murmullo', x.m], ['Vibraciones vocales', x.v], ['Tráquea', x.q]], n: x.n }; },
      quiz: [
        ['Base derecha mate. ¿Qué hallazgo inclina a neumonía y no a derrame?', ['Vibraciones vocales aumentadas', 'Murmullo ausente', 'Vibraciones vocales disminuidas', 'Percusión hiperresonante'], 'El pulmón consolidado conduce la voz; el líquido la amortigua.'],
        ['Trauma de tórax, PA 70/40, SatO₂ 82 %, sin murmullo e hiperresonante a la derecha. ¿Qué haces?', ['Descomprimir de inmediato', 'Pedir radiografía y esperar', 'Pedir tomografía', 'Dar diurético'], 'El neumotórax a tensión es un diagnóstico clínico: esperar la imagen puede matar.'],
        ['Tras intubar, no se oye el pulmón izquierdo, que suena mate, y la tráquea se va hacia ese lado. ¿Causa probable?', ['Tubo en el bronquio derecho con atelectasia izquierda', 'Neumotórax a tensión izquierdo', 'Derrame masivo izquierdo', 'Asma grave'], 'La atelectasia jala la tráquea; el neumotórax a tensión y el derrame masivo la empujan. Revisa la profundidad del tubo.']
      ]
    },
    {
      id: 'ventilador', area: 'respiratorio', icono: 'fa-wave-square', titulo: 'Curvas del ventilador', gancho: 'Mueve volumen, PEEP y frecuencia: ¿resistencia o pulmón rígido?',
      fuente: 'ARDSNet, NEJM 2000; Amato y cols., NEJM 2015. Volumen control, flujo de 60 L/min y peso predicho de 65 kg',
      controles: [
        { k: 'p', label: 'Pulmón', val: 'normal', ops: [['normal', 'Normal'], ['sdra', 'SDRA'], ['obst', 'Asma / EPOC']] },
        { k: 'vt', label: 'Volumen corriente', min: 250, max: 700, step: 10, val: 420, u: 'mL' },
        { k: 'peep', label: 'PEEP', min: 0, max: 16, step: 1, val: 5, u: 'cmH₂O' },
        { k: 'fr', label: 'Frecuencia', min: 8, max: 32, step: 1, val: 14, u: '/min' }
      ],
      presets: [['Normal', { p: 'normal', vt: 420, peep: 5, fr: 14 }], ['SDRA, volumen alto', { p: 'sdra', vt: 650, peep: 8, fr: 14 }], ['SDRA protegido', { p: 'sdra', vt: 350, peep: 10, fr: 24 }], ['Asma que atrapa aire', { p: 'obst', vt: 500, peep: 5, fr: 26 }], ['Asma, más tiempo', { p: 'obst', vt: 420, peep: 5, fr: 10 }]],
      dibuja: s => {
        const v = vent(s), px = 50, W = v.ciclo * px, Y = p => 130 - p * 1.6, F = q => 182 - clamp(q, -2, 2) * 17;
        const ts = [0, v.ti - .001, v.ti, v.ti + PAUSA - .001, ...Array.from({ length: 26 }, (_, i) => v.ti + PAUSA + (v.te - .001) * Math.pow(i / 25, 2))];
        const traza = f => {
          let d = '';
          for (let c = 0; c <= Math.ceil(400 / W); c++) for (const t of ts) d += (d ? 'L' : 'M') + ((c * v.ciclo + t) * px).toFixed(1) + ' ' + f(t).toFixed(1);
          return d;
        };
        const nivel = (p, t, dy) => `<path class="lec-linea fant" d="M0 ${Y(p).toFixed(1)}H400"/>` + txt(396, (Y(p) + dy).toFixed(1), t + ' ' + Math.round(p), 'lec-chico', 'end');
        return `<path class="lec-peligro" d="M0 18H400V${Y(30)}H0Z"/>` + correr(`<path class="lec-linea ambar" d="${traza(t => Y(presion(v, s, t)))}"/><path class="lec-linea azul" d="${traza(t => F(flujo(v, s, t)))}"/>`, W.toFixed(2), v.ciclo.toFixed(3)) +
          '<path class="lec-eje" d="M0 182H400"/>' + txt(6, 32, 'Meseta: zona de riesgo', 'lec-chico rojo', 'start') + nivel(v.pico, 'Pico', -4) + nivel(v.meseta, 'Meseta', 12) + txt(6, 13, 'Presión (cmH₂O)', 'lec-chico', 'start') + txt(6, 148, 'Flujo', 'lec-chico', 'start') +
          (v.auto >= 1 ? txt(200, 226, 'El flujo no vuelve a cero: queda aire atrapado', 'lec-chico fuera') : txt(200, 226, 'El flujo vuelve a cero: vacía completo', 'lec-chico'));
      },
      lee: s => {
        const v = vent(s), M = Math.round(v.meseta), D = Math.round(v.dist);
        const f = [['Pico', Math.round(v.pico) + ' cmH₂O'], ['Meseta', M + ' cmH₂O'], ['Distensión', D + ' cmH₂O'], ['Auto-PEEP', coma(v.auto) + ' cmH₂O'], ['Volumen', coma(v.kg) + ' mL/kg']];
        if (v.auto >= 3) return { t: 'Atrapa aire', f, n: 'La espiración no termina antes del siguiente ciclo. Baja la frecuencia y el volumen para dar más tiempo de salida, y trata el broncoespasmo. Si se hipotensa, desconecta el circuito unos segundos para que vacíe y busca neumotórax.' };
        if (M > 30 || D > 15) return { t: 'Pulmón sobredistendido', f, n: 'Suben el pico y la meseta: el problema es la distensibilidad (SDRA, neumotórax, atelectasia, tubo en un bronquio). Baja el volumen hacia 6 mL/kg de peso predicho; meta: meseta ≤ 30 cmH₂O. Como apoyo, busca una distensión (meseta − PEEP total) ≤ 15.' };
        if (v.kg > 8) return { t: 'Volumen alto para su talla', f, n: 'Pasa de 8 mL/kg de peso predicho. Calcula el volumen con la talla y el sexo, no con el peso real.' };
        if (v.pico - v.meseta >= 15) return { t: 'Resistencia alta', f, n: 'Sube el pico, pero la meseta sigue bien: el problema está en el camino. Busca tubo mordido o acodado, secreciones o broncoespasmo.' };
        return { t: 'Presiones seguras', f, n: 'Entre pico y meseta está la resistencia; entre meseta y PEEP, lo que se estira el pulmón. Mide la meseta con una pausa inspiratoria y el paciente sin esfuerzo.' };
      },
      quiz: [
        ['Suena la alarma: presión pico 48 y meseta 20. ¿Qué buscas?', ['Tubo acodado, moco o broncoespasmo', 'SDRA', 'Neumotórax a tensión', 'Edema pulmonar'], 'Pico alto con meseta normal es resistencia en la vía aérea.'],
        ['Asmático ventilado que se hipotensa; el flujo espiratorio no vuelve a cero. ¿Primer paso?', ['Desconectar el circuito y dejar vaciar', 'Subir la frecuencia', 'Subir el volumen corriente', 'Acortar la espiración'], 'El aire atrapado reduce el retorno venoso. Si no mejora, busca neumotórax.'],
        ['¿Con qué peso calculas el volumen corriente?', ['Peso predicho, según talla y sexo', 'Peso real', 'Peso al ingreso', 'Peso seco'], 'El tamaño del pulmón depende de la talla, no de la obesidad.']
      ]
    }
  );
})();
