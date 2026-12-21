/* =========================================================
   ADROOSIS | Obstetricia: lecciones animadas (contenido)
   Mismo formato que js/estudio-lecciones-data.js, que debe cargar antes.
   Revisión: tools/check-lecciones.js
   ========================================================= */
(function () {
  'use strict';

  const { clamp, gauss, txt, coma, curva, rejilla, correr, anima, transforma } = window.ESTUDIO_LEC_UTIL;
  const en = (x, y, c, giro = 0, k = 1) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${giro.toFixed(1)}) scale(${k})">${c}</g>`;
  const rad = g => g * Math.PI / 180;
  /* Interpola en una tabla [[x, y], ...] ordenada por x */
  const tramo = (tabla, x) => {
    const i = Math.max(1, tabla.findIndex(p => p[0] >= x)), [a, b] = [tabla[i - 1], tabla[i]];
    return a[1] + (b[1] - a[1]) * clamp((x - a[0]) / (b[0] - a[0]));
  };

  /* ---------- Canal del parto, corte lateral: cabeza de la madre a la izquierda, pubis arriba ---------- */
  const CANAL = (() => {
    const P = [[55, 84], [130, 120], [200, 160], [246, 60]], pts = [];
    let s = 0;
    for (let i = 0; i <= 200; i++) {
      const t = i / 200, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      const p = [0, 1].map(k => w.reduce((a, v, j) => a + v * P[j][k], 0));
      if (i) s += Math.hypot(p[0] - pts[i - 1].x, p[1] - pts[i - 1].y);
      pts.push({ x: p[0], y: p[1], s });
    }
    return pts;
  })();
  /* Punto y rumbo a s px del inicio; fuera de la curva sigue en línea recta */
  const canal = s => {
    const j = CANAL.findIndex(p => p.s >= s), i = j < 0 ? 200 : Math.max(1, j), a = CANAL[i - 1], b = CANAL[i], k = (s - a.s) / (b.s - a.s);
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, g: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI };
  };
  const PUBIS = '<ellipse class="lec-hueso" rx="8" ry="17" transform="rotate(-18)"/>';
  const pelvis = (pubis = [177, 68], perine = 0) => '<path class="lec-utero" d="M6 20C70 14 128 44 160 88L176 140C130 178 40 176 4 160Z"/>' +
    '<path class="lec-sacro" d="M44 172Q96 186 150 178Q176 174 190 160"/>' + en(pubis[0], pubis[1], PUBIS) +
    `<path class="lec-perine" d="M192 162Q${212 + perine} ${158 + perine * .4} ${220 + perine} ${140 + perine}"/><path class="lec-perine" d="M${pubis[0] + 5} ${pubis[1] + 14}Q196 88 206 80"/>`;
  /* Cabeza vista de lado: x local = vértice que avanza. cara 0° = mira al lector, 90° = perfil hacia el sacro */
  const cabeza = (cara, flex = 1) => {
    const ojo = d => { const a = rad(cara + d); return Math.cos(a) > .05 ? `<ellipse cx="${-3 - 5 * flex}" cy="${(17 * Math.sin(a)).toFixed(1)}" rx="2" ry="${(2.6 * Math.cos(a) + .6).toFixed(1)}" class="lec-pupila"/>` : ''; };
    const v = Math.sin(rad(cara)), oreja = Math.cos(rad(cara - 90));
    return '<ellipse class="lec-bebe" rx="25" ry="20"/>' + ojo(-24) + ojo(24) +
      `<circle cx="${-9 - 5 * flex}" cy="${(20 * v).toFixed(1)}" r="3" class="lec-bebe"/><path class="lec-arruga" d="M${-15 - 4 * flex} ${(17 * v - 4 * (1 - v)).toFixed(1)}V${(17 * v + 1 + 3 * (1 - v)).toFixed(1)}"/>` +
      (oreja > .1 ? `<ellipse cx="-7" cy="${(-19 * Math.cos(rad(cara))).toFixed(1)}" rx="5" ry="${(4 * oreja).toFixed(1)}" class="lec-bebe"/>` : '');
  };
  /* Cráneo visto desde abajo (pubis arriba, izquierda de la madre a la derecha del lector); 0° = occipucio hacia el pubis */
  const craneo = '<ellipse class="lec-bebe" rx="29" ry="36"/><path class="lec-sutura" d="M0 -19V14M0 -19L-17 -28M0 -19L17 -28M-26 17L0 14L26 17"/><path class="lec-f-ambar" d="M0 -26L6 -16H-6Z"/><path class="lec-f-celeste" d="M0 5L8 15L0 26L-8 15Z"/>';
  const desdeAbajo = (x, c, rotulo = 'Vista desde abajo') => en(x, 110, '<ellipse class="lec-lupa" rx="54" ry="58"/><rect class="lec-hueso" x="-14" y="-66" width="28" height="11" rx="5"/><path class="lec-sacro" d="M-15 61Q0 70 15 61"/>' + c) +
    txt(x, 20, rotulo, 'lec-chico') + txt(x, 38, 'Pubis', 'lec-chico') + txt(x, 194, 'Sacro', 'lec-chico');
  const FONTANELAS = x => `<path class="lec-f-ambar" d="M${x - 58} 206l5 9h-10Z"/>${txt(x - 50, 215, 'Occipucio', 'lec-chico', 'start')}<path class="lec-f-celeste" d="M${x + 13} 204l5 6l-5 6l-5 -6Z"/>${txt(x + 22, 215, 'Frente', 'lec-chico', 'start')}`;

  /* ---------- Mecanismo del parto ---------- */
  const AVANZA = [[0, 34], [20, 74], [40, 108], [62, 138], [80, 192], [90, 200], [100, 226]];
  const GIRO = [[0, 90], [42, 90], [60, 0], [81, 0], [90, 90], [100, 90]]; // occipucio: 90° izquierda de la madre, 0° pubis
  const ESTACION = [[0, -3], [40, 0], [62, 3], [76, 5], [100, 5]];
  const MOV = [
    [20, 'Encajamiento', 'La cabeza entra en la pelvis mirando de lado, porque la entrada es más ancha de lado a lado. Está encajada cuando pasa el diámetro mayor; suele coincidir con el vértice en las espinas ciáticas (estación 0).'],
    [42, 'Flexión y descenso', 'El mentón se pega al pecho y presenta su diámetro más pequeño. La estación mide los centímetros que faltan (−) o sobran (+) respecto a las espinas ciáticas.'],
    [62, 'Rotación interna', 'Al llegar al piso pélvico, el occipucio gira hacia el pubis. Si gira hacia el sacro queda en occipito-posterior y el parto suele ser más largo.'],
    [80, 'Extensión', 'El occipucio se apoya bajo el pubis y la cabeza se extiende: salen la frente, la nariz y el mentón. Controla la velocidad de salida para proteger el periné.'],
    [90, 'Restitución', 'Ya afuera, la cabeza vuelve a mirar de lado y se alinea con los hombros. Revisa si hay circular de cordón. Si la cabeza se retrae contra el periné, piensa en distocia de hombros.'],
    [101, 'Salida de los hombros', 'Sale primero el hombro de arriba, bajo el pubis, y luego el de abajo. Tracción suave y alineada, sin jalar ni torcer el cuello. Después sale el resto del cuerpo.']
  ];
  const mov = p => MOV.findIndex(m => p < m[0]);

  /* ---------- Presentación y posición ---------- */
  const manoL = '<path class="lec-mano" d="M-13 -14Q0 -20 13 -14V20Q10 26 8 20V8L7 25Q4 30 1 25V8L0 26Q-3 31 -6 26V8L-7 21Q-10 26 -13 20Z"/>';
  const MANOS = {
    1: en(84, 50, manoL, 205) + en(156, 50, manoL, 155), 2: en(36, 118, manoL, 190) + en(204, 118, manoL, 170),
    3: en(120, 204, manoL, 180), 4: en(76, 158, manoL, -22) + en(164, 158, manoL, 22)
  };
  const feto = (cara = 0) => '<path class="lec-extremo" d="M4 -36L-28 -16L-18 -44M2 6L-24 10L-14 26"/><ellipse class="lec-bebe" cx="7" cy="-6" rx="25" ry="36"/><circle class="lec-bebe" cx="5" cy="-36" r="19"/>' +
    `<g transform="translate(${cara ? 14 : 0} 44) rotate(${cara})"><circle class="lec-bebe" r="22"/><circle class="lec-pupila" cx="-12" cy="2" r="2.2"/><path class="lec-arruga" d="M-20 12H-13"/></g>`;
  const POS = {
    oa: {
      t: 'Cefálica, occipito-anterior izquierda', d: en(120, 108, feto(), 0, 1.25), foco: [152, 138],
      v: en(0, 0, craneo, 45), pie: 'Triángulo hacia arriba',
      m: ['Nalgas: blandas, irregulares, no pelotean', 'Espalda lisa a la izquierda de la madre', 'Cabeza: dura, redonda, móvil si no encajó', 'La frente sobresale del lado de las extremidades: cabeza flexionada'],
      tacto: 'Fontanela triangular hacia el pubis', via: 'Vaginal; es la posición más favorable', n: 'Es la posición más frecuente en el parto vaginal espontáneo. El foco fetal se oye mejor del lado de la espalda y por debajo del ombligo.'
    },
    op: {
      t: 'Cefálica, occipito-posterior derecha', d: `<g transform="translate(120 108) scale(-1.25 1.25)">${feto()}</g>`, foco: [66, 142],
      v: en(0, 0, craneo, 225), pie: 'Rombo hacia arriba',
      m: ['Nalgas: blandas e irregulares', 'Extremidades por delante; la espalda se palpa mal, hacia el flanco derecho', 'Cabeza: dura y redonda', 'Cabeza menos flexionada, encaja más tarde'],
      tacto: 'Fontanela en rombo hacia el pubis', via: 'Muchas rotan solas; si persiste, puede necesitar instrumentado o cesárea', n: 'Es la posición anormal más común de la cabeza. Sospéchala si hay mucho dolor lumbar y el parto avanza lento.'
    },
    cara: {
      t: 'Cefálica, de cara', d: en(120, 108, feto(-70), 0, 1.25), foco: [92, 136],
      v: '<ellipse class="lec-bebe" rx="31" ry="37"/><path class="lec-pupila" d="M-17 12a5 4 0 1 0 10 0a5 4 0 1 0 -10 0M7 12a5 4 0 1 0 10 0a5 4 0 1 0 -10 0"/><path class="lec-bebe" d="M0 8L6 -5H-6Z"/><path class="lec-boca" d="M-9 -16H9"/>' + txt(0, -24, 'mentón', 'lec-tinta'), pie: 'Boca, nariz y órbitas',
      m: ['Nalgas en el fondo', 'Espalda difícil de seguir: el cuello está extendido', 'Cabeza muy prominente', 'El occipucio sobresale del mismo lado de la espalda'],
      tacto: 'Boca, nariz y órbitas', via: 'Mentón adelante: puede ser vaginal. Mentón atrás persistente: cesárea', n: 'La cabeza está totalmente extendida. Lo que decide es el mentón: si queda hacia el sacro, el cuello no puede extenderse más y no sale. No intentes girarlo a la fuerza.'
    },
    podalica: {
      t: 'Podálica (de nalgas)', d: `<g transform="translate(120 108) scale(1.25 -1.25)">${feto()}</g>`, foco: [152, 82],
      v: '<circle class="lec-bebe" cx="-16" r="22"/><circle class="lec-bebe" cx="16" r="22"/><path class="lec-sutura" d="M0 -20V20"/><circle class="lec-pupila" r="3"/>', pie: 'Nalgas y sacro',
      m: ['Cabeza: dura, redonda, pelotea', 'Espalda a un lado, extremidades al otro', 'Nalgas: blandas, anchas, irregulares', 'No se palpa la prominencia de la cabeza'],
      tacto: 'Nalgas, sacro o un pie', via: 'Versión externa desde la semana 37 si no hay contraindicación, o cesárea programada', n: 'El foco se oye por encima del ombligo. Si rompe membranas, revisa enseguida que no haya prolapso de cordón. El parto vaginal de nalgas exige personal entrenado.'
    },
    transversa: {
      t: 'Situación transversa', d: en(120, 112, feto(), 90, 1.25), foco: [122, 128],
      v: '<path class="lec-extremo" d="M-22 -14L0 6L-4 34"/><circle class="lec-bebe" cx="-18" cy="-16" r="16"/>', pie: 'Hombro, mano o nada',
      m: ['Fondo vacío y más bajo de lo esperado', 'Cabeza en un costado y nalgas en el otro', 'Vacío: nada sobre el pubis', 'Pelvis vacía'],
      tacto: 'Pelvis vacía, un hombro o una mano', via: 'Cesárea si persiste en trabajo de parto', n: 'No puede nacer por vía vaginal así. Busca placenta previa antes de cualquier tacto. Con membranas rotas, el riesgo de prolapso de cordón es alto.'
    }
  };

  /* ---------- Monitoreo fetal: 80 px = 1 minuto, dos contracciones cada 400 px ---------- */
  const VUELTA = 400, SEG = 20;
  const ciclico = f => x => { const u = ((x % VUELTA) + VUELTA) % VUELTA; return f(u) + f(u - VUELTA) + f(u + VUELTA); };
  const contrae = ciclico(x => gauss(x, 100, 20, 1) + gauss(x, 300, 20, 1));
  const valle = (x, c, baja, dura, sube) => x < c || x > c + baja + dura + sube ? 0 : x < c + baja ? (x - c) / baja : x < c + baja + dura ? 1 : 1 - (x - c - baja - dura) / sube; // caída brusca, como el pinzamiento del cordón
  const PATRON = {
    normal: { t: 'Trazado tranquilizador', base: 140, d: ciclico(x => 18 * (gauss(x, 170, 9, 1) + gauss(x, 365, 9, 1))), que: 'Sin desaceleraciones', causa: 'Feto bien oxigenado' },
    temprana: { t: 'Desaceleraciones tempranas', base: 140, d: ciclico(x => -24 * (gauss(x, 100, 20, 1) + gauss(x, 300, 20, 1))), que: 'Gradual; el punto más bajo coincide con la contracción', causa: 'Compresión de la cabeza' },
    variable: { t: 'Desaceleraciones variables', base: 140, d: ciclico(x => -62 * valle(x, 82, 9, 22, 11) - 44 * valle(x, 296, 8, 10, 9) + 9 * (gauss(x, 74, 5, 1) + gauss(x, 131, 5, 1))), que: 'Brusca: cae en menos de 30 s', causa: 'Compresión del cordón' },
    tardia: { t: 'Desaceleraciones tardías', base: 145, d: ciclico(x => -24 * (gauss(x, 134, 20, 1) + gauss(x, 334, 20, 1))), que: 'Gradual; el punto más bajo llega después de la contracción', causa: 'Llega poco oxígeno por la placenta' },
    sinusoidal: { t: 'Patrón sinusoidal', base: 140, d: x => 11 * Math.sin(2 * Math.PI * x / 20), que: 'Onda lisa y repetida, 3 a 5 por minuto', causa: 'Anemia fetal grave o hipoxia' },
    bradi: { t: 'Bradicardia fetal', base: 88, d: () => 0, que: 'Línea de base menor de 110 lpm', causa: 'Hipotensión materna, cordón, desprendimiento, rotura uterina' }
  };
  const VARIA = { moderada: ['Moderada (6 a 25 lpm)', 1], minima: ['Mínima (5 lpm o menos)', .25], ausente: ['Ausente', 0] };
  const ruido = x => { const w = 2 * Math.PI * x / VUELTA; return 3.2 * Math.sin(31 * w) + 2.6 * Math.sin(53 * w + 1) + 2.2 * Math.sin(83 * w + 2) + 1.4 * Math.sin(17 * w + 4); };
  const categoria = s => s.x === 'sinusoidal' || (s.v === 'ausente' && ['variable', 'tardia', 'bradi'].includes(s.x)) ? 3 : s.v === 'moderada' && ['normal', 'temprana'].includes(s.x) ? 1 : 2;

  /* ---------- Curva del parto: horas sin cambio que activan la alerta de la OMS ---------- */
  const LIMITE = { 5: 6, 6: 5, 7: 3, 8: 2.5, 9: 2 };
  const limite = s => s.d < 5 ? null : s.d < 10 ? LIMITE[s.d] : s.p === 'nuli' ? 3 : 2;

  /* ---------- Hemorragia posparto ---------- */
  const T4 = {
    tono: { t: 'Tono: útero atónico', pista: 'Útero blando, grande, sube por encima del ombligo', hacer: 'Masaje, oxitocina 10 UI IV lenta o IM y ácido tranexámico. Vacía la vejiga.', n: 'Causa cerca del 70 % de los casos. Los vasos de la placenta se cierran solo si el músculo se contrae.' },
    trauma: { t: 'Trauma: desgarro del canal', pista: 'Útero firme y sigue sangrando, rojo y continuo', hacer: 'Revisa cuello, vagina y periné con buena luz, y sutura. Descarta rotura e inversión.', n: 'El útero ya está contraído: más oxitocina no cierra un desgarro.' },
    tejido: { t: 'Tejido: restos de placenta', pista: 'Placenta incompleta o que no sale en 30 minutos', hacer: 'Revisa placenta y membranas; extracción manual o evacuación con analgesia.', n: 'Un fragmento dentro impide que el útero se cierre del todo.' },
    trombina: { t: 'Trombina: no coagula', pista: 'Sangre que no forma coágulos; sangra por punciones', hacer: 'Pide fibrinógeno, plaquetas y tiempos. Activa el protocolo de transfusión.', n: 'Es rara como causa inicial, pero aparece en toda hemorragia grande. Piensa en desprendimiento, HELLP, sepsis o embolia de líquido amniótico.' }
  };

  /* ---------- Distocia de hombros ---------- */
  const DIST = {
    atasco: { t: 'Hombro atascado', g: 0, f: [['Signo', 'La cabeza sale y se retrae (tortuga)'], ['Primero', 'Pide ayuda y anota la hora']], n: 'El hombro de arriba choca con el pubis. No jales fuerte ni tuerzas el cuello: lesiona el plexo braquial. Nunca presiones el fondo uterino: empeora el atasco y puede romper el útero.' },
    mcroberts: { t: 'McRoberts', g: 0, f: [['Qué haces', 'Muslos flexionados contra el abdomen'], ['Qué logra', 'Endereza el sacro y gira el pubis hacia arriba']], n: 'Es la primera maniobra: rápida, sin instrumental y necesita dos ayudantes. Combínala con presión suprapúbica.' },
    supra: { t: 'Presión suprapúbica', g: 14, f: [['Qué haces', 'Presión sobre el pubis, desde la espalda del bebé'], ['Qué logra', 'Junta los hombros y los pasa a un diámetro oblicuo']], n: 'La mano va justo encima del pubis, no en el fondo uterino. Puede ser continua o con balanceo.' },
    rubin: { t: 'Rotación interna (Rubin II y Woods)', g: 45, f: [['Qué haces', 'Dos dedos empujan el hombro hacia el pecho del bebé'], ['Qué logra', 'Lleva los hombros a un diámetro oblicuo, más ancho']], n: 'Entra por abajo, hacia el sacro, donde hay espacio. La episiotomía no libera el hueso: hazla solo si necesitas espacio para la mano.' },
    brazo: { t: 'Extracción del brazo posterior', g: 0, f: [['Qué haces', 'Flexiona el codo y barre la mano por delante del pecho'], ['Qué logra', 'Reduce el ancho de los hombros']], n: 'Considérala pronto si fallan McRoberts y la presión suprapúbica. En modelos es la que menos estira el plexo braquial. No jales del húmero: puede fracturarse.' },
    gaskin: { t: 'Gaskin: manos y rodillas', g: 0, f: [['Qué haces', 'La madre se apoya en manos y rodillas'], ['Qué logra', 'La gravedad y el cambio de la pelvis liberan el hombro']], n: 'Útil si estás solo y la madre puede moverse. En esta posición sale primero el hombro del lado del sacro, que ahora queda arriba.' }
  };

  /* ---------- Preeclampsia ---------- */
  const juzga = s => {
    const alta = s.pas >= 140 || s.pad >= 90, crisis = s.pas >= 160 || s.pad >= 110;
    if (s.g === 'convulsion') return 'eclampsia';
    if (!alta) return s.g !== 'no' ? 'alarma' : s.pr === 'si' ? 'proteina' : 'normal';
    if (s.g !== 'no' || (crisis && s.pr === 'si')) return 'grave';
    return crisis ? 'htagrave' : s.pr === 'si' ? 'leve' : 'hta';
  };
  const PE = {
    normal: ['Presión normal', 'Sigue el control prenatal. Aspirina en dosis bajas desde la semana 12 a 16 si tiene factores de riesgo.'],
    proteina: ['Proteinuria sin hipertensión', 'Confirma con relación proteína/creatinina, descarta infección urinaria y vigila la presión de cerca: puede ser el comienzo.'],
    alarma: ['Signos de alarma sin hipertensión', 'La presión menor de 140/90 no descarta HELLP. Repite la toma, pide hemograma, transaminasas, LDH y creatinina, y busca otras causas.'],
    hta: ['Hipertensión gestacional', 'Confirma con otra toma separada al menos 4 horas. Pide proteinuria y laboratorios: una parte progresa a preeclampsia.'],
    leve: ['Preeclampsia sin signos de gravedad', 'Vigila presión, síntomas, plaquetas, creatinina, transaminasas y al feto. Enséñale los signos de alarma.'],
    htagrave: ['Hipertensión gestacional grave', 'Si persiste 15 minutos es una emergencia. Se maneja igual que la preeclampsia grave, aunque no haya proteinuria.'],
    grave: ['Preeclampsia con signos de gravedad', 'Estabiliza primero a la madre. Con hipertensión, un signo de gravedad basta: no esperes la proteinuria para actuar.'],
    eclampsia: ['Eclampsia', 'De lado, vía aérea y oxígeno. El magnesio es el tratamiento, no la benzodiacepina. El parto se decide después de estabilizarla.']
  };

  window.ESTUDIO_LECCIONES.push(
    {
      id: 'obs-mecanismo', area: 'gineco', icono: 'fa-baby', titulo: 'El parto por dentro', gancho: 'Avanza el parto y mira cómo gira la cabeza',
      fuente: 'StatPearls: Normal Labor y Vaginal Delivery. Ejemplo en occipito-izquierda; dibujo fuera de escala',
      controles: [{ k: 'p', label: 'Avance del parto', min: 0, max: 100, step: 1, val: 0, u: '%' }],
      presets: [['Encajamiento', { p: 10 }], ['Flexión y descenso', { p: 38 }], ['Rotación interna', { p: 58 }], ['Extensión', { p: 77 }], ['Restitución', { p: 89 }], ['Hombros', { p: 100 }]],
      auto: 'p',
      dibuja: s => {
        const a = tramo(AVANZA, s.p), giro = tramo(GIRO, s.p), H = canal(a), B = canal(a - 36), C = canal(a - 68), E = canal(133), est = Math.round(tramo(ESTACION, s.p));
        const n = rad(E.g + 90), empuja = clamp((s.p - 62) / 16) * clamp((96 - s.p) / 10 + .3) * 14;
        return pelvis(undefined, empuja) +
          `<path class="lec-marca" d="M${(E.x + 48 * Math.cos(n)).toFixed(1)} ${(E.y + 48 * Math.sin(n)).toFixed(1)}L${(E.x - 38 * Math.cos(n)).toFixed(1)} ${(E.y - 38 * Math.sin(n)).toFixed(1)}"/>` +
          `<g>${transforma('translate', '0 0;2.5 1.5;0 0;0 0', 4)}` + en(C.x, C.y, '<ellipse class="lec-bebe" rx="24" ry="21"/>', C.g) + en(B.x, B.y, '<ellipse class="lec-bebe" rx="23" ry="26"/>', B.g) + en(H.x, H.y, cabeza(90 - giro, clamp((s.p - 14) / 20)), H.g) + '</g>' +
          txt(150, 32, 'Pubis', 'lec-chico') + txt(100, 200, 'Sacro', 'lec-chico') + txt(134, 216, 'Espinas ciáticas: estación 0', 'lec-chico') +
          desdeAbajo(334, en(0, 0, craneo, giro)) + FONTANELAS(334) + txt(228, 32, s.p < 76 ? 'Estación ' + (est > 0 ? '+' : '') + coma(est, 0) : 'Fuera', 'lec-cap');
      },
      lee: s => {
        const m = MOV[mov(s.p)], e = Math.round(tramo(ESTACION, s.p)), g = tramo(GIRO, s.p);
        return { t: m[1], f: [['Movimiento', (mov(s.p) + 1) + ' de 6'], ['Estación', s.p < 76 ? (e > 0 ? '+' : '') + coma(e, 0) : 'Cabeza afuera'], ['Occipucio', g > 67 ? 'Hacia la izquierda de la madre' : g > 22 ? 'Girando' : 'Bajo el pubis']], n: m[2] };
      },
      quiz: [
        ['El vértice está a la altura de las espinas ciáticas. ¿Qué estación es?', ['0', '−3', '+3', '+5'], 'Las espinas son el punto cero. Negativo es más arriba, positivo es más abajo.'],
        ['¿Qué movimiento lleva el occipucio debajo del pubis?', ['Rotación interna', 'Extensión', 'Restitución', 'Encajamiento'], 'Ocurre al llegar al piso pélvico. Después, la extensión saca la cabeza.'],
        ['La cabeza ya salió y gira sola hacia un muslo de la madre. ¿Qué es?', ['Restitución: se alinea con los hombros', 'Una distocia de hombros', 'Un signo de sufrimiento fetal', 'La rotación interna'], 'Es normal. En la distocia, en cambio, la cabeza se retrae contra el periné.']
      ]
    },
    {
      id: 'obs-posicion', area: 'gineco', icono: 'fa-hands-holding-child', titulo: '¿Cómo viene el bebé?', gancho: 'Palpa con las cuatro maniobras de Leopold y confirma al tacto',
      fuente: 'StatPearls: Leopold Maneuvers y Face and Brow Presentation; Manual MSD: presentación, posición y situación fetal',
      controles: [
        { k: 'x', label: 'Bebé', val: 'oa', ops: [['oa', 'Occipito-anterior'], ['op', 'Occipito-posterior'], ['cara', 'De cara'], ['podalica', 'De nalgas'], ['transversa', 'Transversa']] },
        { k: 'm', label: 'Maniobra de Leopold', val: '1', ops: [['1', '1.ª Fondo'], ['2', '2.ª Costados'], ['3', '3.ª Sobre el pubis'], ['4', '4.ª Hacia la pelvis']] }
      ],
      presets: [['Occipito-anterior', { x: 'oa', m: '2' }], ['Occipito-posterior', { x: 'op', m: '2' }], ['De cara', { x: 'cara', m: '4' }], ['De nalgas', { x: 'podalica', m: '1' }], ['Transversa', { x: 'transversa', m: '3' }]],
      dibuja: s => {
        const P = POS[s.x];
        return '<ellipse class="lec-cavidad" cx="120" cy="112" rx="102" ry="104"/><ellipse class="lec-utero" cx="120" cy="110" rx="86" ry="96"/>' + P.d + '<circle class="lec-ombligo" cx="120" cy="108" r="4"/>' +
          `<g transform="translate(${P.foco[0]} ${P.foco[1]})"><path class="lec-corazon lec-late" style="--d:.43s" d="M0 9C-14 -1 -9 -10 -4 -8Q-1 -7 0 -3Q1 -7 4 -8C9 -10 14 -1 0 9Z"/></g>` +
          `<g opacity=".88">${transforma('translate', { 1: '0 0;0 6;0 0', 2: '0 0;0 -5;0 0', 3: '0 0;0 -6;0 0', 4: '0 0;0 7;0 0' }[s.m], 1.8)}${MANOS[s.m]}</g>` +
          desdeAbajo(332, P.v, 'Al tacto') + txt(332, 214, P.pie, 'lec-chico') + txt(6, 14, 'Derecha', 'lec-chico', 'start') + txt(236, 14, 'Izquierda', 'lec-chico', 'end');
      },
      lee: s => { const P = POS[s.x]; return { t: P.t, f: [[s.m + '.ª maniobra', P.m[s.m - 1]], ['Al tacto', P.tacto], ['Vía', P.via]], n: P.n }; },
      quiz: [
        ['En el fondo palpas algo duro, redondo y que pelotea. ¿Presentación?', ['Podálica: la cabeza está arriba', 'Cefálica', 'Transversa', 'De cara'], 'La cabeza es dura y pelotea; las nalgas son blandas e irregulares.'],
        ['Al tacto sientes la fontanela en rombo hacia el pubis. ¿Posición?', ['Occipito-posterior', 'Occipito-anterior', 'Podálica', 'De cara'], 'La fontanela en rombo es la de la frente. Si está adelante, el occipucio está atrás.'],
        ['De cara, con el mentón hacia el sacro, y no rota. ¿Qué haces?', ['Cesárea', 'Girarlo a mano', 'Fórceps', 'Esperar que nazca así'], 'Con el mentón atrás el cuello ya no puede extenderse más. Las rotaciones forzadas son peligrosas.']
      ]
    },
    {
      id: 'obs-monitoreo', area: 'gineco', icono: 'fa-heart-pulse', titulo: 'Monitoreo fetal', gancho: 'Mira cada desaceleración junto a la contracción que la causa',
      fuente: 'Definiciones NICHD 2008, adoptadas por ACOG; StatPearls y Manual MSD: monitoreo fetal. Trazado sintético acelerado',
      controles: [
        { k: 'x', label: 'Patrón', val: 'normal', ops: [['normal', 'Normal'], ['temprana', 'Tempranas'], ['variable', 'Variables'], ['tardia', 'Tardías'], ['sinusoidal', 'Sinusoidal'], ['bradi', 'Bradicardia']] },
        { k: 'v', label: 'Variabilidad', val: 'moderada', ops: [['moderada', 'Moderada'], ['minima', 'Mínima'], ['ausente', 'Ausente']] }
      ],
      presets: [['Normal', { x: 'normal', v: 'moderada' }], ['Tempranas', { x: 'temprana', v: 'moderada' }], ['Variables', { x: 'variable', v: 'moderada' }], ['Tardías', { x: 'tardia', v: 'minima' }], ['Tardías sin variabilidad', { x: 'tardia', v: 'ausente' }], ['Sinusoidal', { x: 'sinusoidal', v: 'ausente' }]],
      dibuja: s => {
        const P = PATRON[s.x], k = s.x === 'sinusoidal' ? 0 : VARIA[s.v][1], X0 = 330, Y = b => 84 + (200 - b) * .62, fcf = x => Y(P.base + P.d(x) + k * ruido(x)), cat = categoria(s);
        const ahora = Array.from({ length: 41 }, (_, i) => contrae(X0 + VUELTA * i / 40)), sube = ahora.map(c => (.15 + .85 * c).toFixed(2)).join(';'); // el dibujo se contrae con lo que pasa por el cursor
        const bebe = '<ellipse class="lec-bebe" cx="-14" cy="-2" rx="19" ry="13"/><path class="lec-extremo fino" d="M-22 6L-10 16L-26 17M-6 5L4 14"/><circle class="lec-bebe" cx="13" cy="2" r="13"/><circle class="lec-pupila" cx="18" cy="8" r="1.5"/>';
        const foco = { temprana: 'M29 -12Q38 2 29 17', variable: 'M-46 -7a8 8 0 1 0 16 0a8 8 0 1 0 -16 0', tardia: 'M-44 -27Q-28 -40 -6 -35' }[s.x];
        return en(74, 40, `<g>${transforma('scale', ahora.map(c => `${(1 - .07 * c).toFixed(3)} ${(1 - .1 * c).toFixed(3)}`).join(';'), SEG)}<ellipse class="lec-utero" rx="54" ry="35"/><path class="lec-placenta" d="M-46 -17Q-30 -36 -4 -34Q-22 -24 -46 -17Z"/><path class="lec-cordon" d="M-32 -22Q-46 -8 -36 -6T-14 4"/>${bebe}${foco ? `<path class="lec-onda mal" d="${foco}">${anima('stroke-opacity', sube, SEG)}</path>` : ''}</g>`) +
          txt(138, 30, s.x === 'bradi' ? 'Muchas causas: busca y corrige' : P.causa, 'lec-cap', 'start') + txt(138, 48, 'Categoría ' + 'I'.repeat(cat), 'lec-chico ' + ['', 'na', 'fuera', 'rojo'][cat], 'start') +
          `<path class="lec-zona-ok" d="M0 ${Y(160)}H400V${Y(110)}H0Z"/>` + rejilla(84, 170) + correr(`<path class="lec-linea" d="${curva(fcf, 0, 800, 800)}"/><path class="lec-linea ambar" d="${curva(x => 222 - 30 * contrae(x), 0, 800, 400)}"/>`, VUELTA, SEG) +
          `<path class="lec-tapa" d="M${X0} 82H400V230H${X0}Z"/><path class="lec-cursor" d="M${X0} 84V226"/>` + txt(364, Y(160) + 4, '160', 'lec-chico') + txt(364, Y(110) + 4, '110', 'lec-chico') + txt(365, 128, 'lpm', 'lec-chico') + txt(365, 206, 'Contrac-', 'lec-chico') + txt(365, 219, 'ciones', 'lec-chico') + txt(138, 66, 'Acelerado: 1 segundo son 15', 'lec-chico', 'start');
      },
      lee: s => {
        const P = PATRON[s.x], c = categoria(s);
        return {
          t: P.t + ' · categoría ' + 'I'.repeat(c), f: [['Forma', P.que], ['Causa', P.causa], ['Variabilidad', s.x === 'sinusoidal' ? 'No se puede valorar' : VARIA[s.v][0]]],
          n: ['', 'Predice un feto bien oxigenado en este momento. Sigue el control habitual.', 'Indeterminado: vigila de cerca y corrige lo que puedas. Cambia de posición a la madre, suspende la oxitocina, trata la hipotensión y busca prolapso de cordón. La variabilidad moderada o una aceleración tranquilizan.', 'Anormal: riesgo de acidosis fetal. Inicia la reanimación intrauterina y, si no mejora pronto, prepara el parto por la vía más rápida.'][c]
        };
      },
      quiz: [
        ['La frecuencia baja despacio y llega al mínimo después del pico de la contracción.', ['Tardía: placenta insuficiente', 'Temprana: compresión de la cabeza', 'Variable: compresión del cordón', 'Aceleración normal'], 'En la temprana los dos picos coinciden. En la variable la caída es brusca, en menos de 30 segundos.'],
        ['Desaceleraciones tardías repetidas con variabilidad ausente. ¿Categoría?', ['III: anormal', 'I: normal', 'II: indeterminada', 'No se puede clasificar'], 'Lo que la vuelve III es la variabilidad ausente. Con variabilidad moderada sería II.'],
        ['Rompe membranas y aparecen desaceleraciones variables profundas. ¿Qué haces primero?', ['Tacto vaginal: busca prolapso de cordón', 'Subir la oxitocina', 'Esperar una hora', 'Pedir ecografía programada'], 'El cordón comprimido es la causa. Si lo palpas, eleva la presentación con la mano y pide cesárea urgente.']
      ]
    },
    {
      id: 'obs-curva', area: 'gineco', icono: 'fa-chart-line', titulo: 'Curva del parto', gancho: 'Mueve la dilatación y las horas: ¿avanza o se detuvo?',
      fuente: 'OMS, Guía de cuidados durante el trabajo de parto (Labour Care Guide), 2020; ACOG, guía n.º 8, 2024',
      controles: [
        { k: 'd', label: 'Dilatación', min: 3, max: 10, step: 1, val: 5, u: 'cm' },
        { k: 'h', label: 'Horas sin cambiar', min: 0, max: 8, step: .5, val: 1, u: 'h', d: 1 },
        { k: 'p', label: 'Partos previos', val: 'nuli', ops: [['nuli', 'Ninguno'], ['multi', 'Uno o más']] }
      ],
      presets: [['Fase latente', { d: 3, h: 4, p: 'nuli' }], ['5 cm hace 4 h', { d: 5, h: 4, p: 'nuli' }], ['7 cm hace 3 h', { d: 7, h: 3, p: 'nuli' }], ['Expulsivo, 1 h', { d: 10, h: 1, p: 'multi' }], ['Expulsivo, 3 h', { d: 10, h: 3, p: 'nuli' }]],
      dibuja: s => {
        const r = s.d * 5.6, L = limite(s), alerta = L !== null && s.h >= L, X = c => 208 + (c - 5) * 32, Y = h => 190 - h * 19;
        const barras = [5, 6, 7, 8, 9, 10].map(c => { const v = limite({ d: c, p: s.p }), y = Y(v); return `<rect class="lec-barra-ok${c === s.d ? ' on' : ''}" x="${X(c) - 12}" y="${y}" width="24" height="${190 - y}" rx="3"/>` + txt(X(c), y - 5, coma(v, v % 1 ? 1 : 0), 'lec-chico') + txt(X(c), 205, c, c === s.d ? 'lec-cap' : 'lec-chico'); }).join('');
        return `<circle class="lec-utero" cx="92" cy="104" r="78"/><circle class="lec-cuello" cx="92" cy="104" r="${(r + 6 + (10 - s.d) * 1.6).toFixed(1)}"/>` +
          `<clipPath id="lec-cx"><circle cx="92" cy="104" r="${r.toFixed(1)}"/></clipPath><circle class="lec-tapa" cx="92" cy="104" r="${r.toFixed(1)}"/><g clip-path="url(#lec-cx)"><g>${transforma('translate', '0 0;0 0;0 5;0 0', 5)}${en(92, 104, craneo, 30, 1.7)}</g></g>` +
          `<path class="lec-cota ambar" d="M${(92 - r).toFixed(1)} 104H${(92 + r).toFixed(1)}M${(92 - r).toFixed(1)} 97V111M${(92 + r).toFixed(1)} 97V111"/>` + txt(92, 206, s.d === 10 ? '10 cm: completa' : s.d + ' cm', 'lec-cap') +
          txt(288, 16, 'Horas máximas sin cambio (OMS)', 'lec-chico') + '<path class="lec-eje" d="M188 190H388"/>' + barras + txt(288, 222, 'Dilatación en cm', 'lec-chico') +
          (L !== null ? `<path class="lec-linea ${alerta ? 'rojo' : 'azul'} grueso" d="M${X(s.d) + 16} 190V${Y(s.h)}"/><circle class="lec-punto ${alerta ? 'rojo' : 'azul'}" cx="${X(s.d) + 16}" cy="${Y(s.h)}" r="5"/>` : '');
      },
      lee: s => {
        const L = limite(s), H = v => coma(v, v % 1 ? 1 : 0) + ' h';
        if (L === null) return { t: 'Fase latente', f: [['Dilatación', s.d + ' cm'], ['Límite', 'No tiene uno fijo'], ['Conducta', 'Apoyo, movimiento, alivio del dolor']], n: 'Todavía no es trabajo de parto activo: la OMS lo cuenta desde 5 cm y ACOG desde 6 cm. Puede durar muchas horas. No diagnostiques detención ni indiques cesárea por esto solo.' };
        const f = [['Fase', s.d < 10 ? 'Activa' : 'Expulsivo'], ['Lleva', H(s.h)], ['Alerta OMS', 'Desde ' + H(L)]];
        if (s.h < L) return { t: s.d < 10 ? 'Dentro de lo esperado' : 'Expulsivo dentro de lo esperado', f, n: s.d < 7 ? 'No esperes 1 cm por hora: muchas mujeres sanas van más lento, sobre todo antes de 6 cm. Vigila contracciones, foco fetal y bienestar de la madre.' : s.d < 10 ? 'Desde los 7 cm suele ir más rápido. Sigue el control y anota la hora de cada tacto.' : 'Comprueba que la cabeza baja o rota con los pujos y vigila el foco fetal más seguido.' };
        return s.d < 10
          ? { t: 'Alerta: la dilatación se detuvo', f, n: 'Alerta no es cesárea: revisa las contracciones, la posición y el tamaño del bebé, la pelvis y la vejiga. Valora romper membranas u oxitocina, o remite. Para ACOG hay detención desde 6 cm, con membranas rotas, tras 4 h de contracciones adecuadas o 6 h de oxitocina si no lo son.' }
          : { t: 'Alerta: expulsivo prolongado', f, n: 'Revisa si la cabeza baja o rota, la posición, la fuerza del pujo y el foco fetal. Según eso: corregir la posición, parto instrumentado o cesárea. Si no los tienes disponibles, remite temprano.' };
      },
      quiz: [
        ['Primer parto, 5 cm desde hace 3 horas, madre y feto bien. ¿Qué haces?', ['Seguir vigilando: está dentro de lo esperado', 'Cesárea por detención', 'Fórceps', 'Diagnosticar desproporción'], 'A 5 cm la alerta de la OMS es desde 6 horas sin cambio.'],
        ['¿Desde cuántos centímetros considera la OMS que empieza la fase activa?', ['5 cm', '3 cm', '4 cm', '8 cm'], 'ACOG usa 6 cm. El partograma anterior empezaba en 4 cm.'],
        ['7 cm hace 4 horas, contracciones débiles, foco fetal normal. ¿Primer paso?', ['Mejorar las contracciones y reevaluar', 'Cesárea inmediata', 'Esperar otras 6 horas', 'Presionar el fondo uterino'], 'Superó las 3 horas y la causa probable es la fuerza. Valora membranas y oxitocina, o remite.']
      ]
    },
    {
      id: 'obs-hemorragia', area: 'gineco', icono: 'fa-droplet', titulo: 'Hemorragia posparto', gancho: 'Las 4 T: mira por qué sangra y qué la detiene',
      fuente: 'OMS, FIGO e ICM, hemorragia posparto, 2025; AAFP: Postpartum Hemorrhage, 2017. Porcentajes aproximados',
      controles: [
        { k: 'c', label: 'Causa', val: 'tono', ops: [['tono', 'Tono'], ['trauma', 'Trauma'], ['tejido', 'Tejido'], ['trombina', 'Trombina']] },
        { k: 'r', label: 'Masaje y oxitocina', val: 'no', ops: [['no', 'Aún no'], ['si', 'Aplicados']] },
        { k: 'v', label: 'Sangre medida', min: 100, max: 2000, step: 50, val: 300, u: 'mL' }
      ],
      presets: [['Atonía', { c: 'tono', r: 'no', v: 600 }], ['Atonía tratada', { c: 'tono', r: 'si', v: 650 }], ['Desgarro', { c: 'trauma', r: 'si', v: 800 }], ['Restos', { c: 'tejido', r: 'si', v: 700 }], ['Coagulopatía', { c: 'trombina', r: 'si', v: 1500 }]],
      dibuja: s => {
        const flojo = s.c === 'tono' && s.r === 'no', freno = s.c === 'tono' && s.r === 'si', k = flojo ? 1.12 : s.c === 'tejido' ? .95 : .8, Y = v => 200 - v * .08;
        const utero = '<path class="lec-camara' + (flojo ? '' : ' on') + '" d="M0 62C-16 52 -20 34 -34 12C-54 -20 -38 -58 0 -58C38 -58 54 -20 34 12C20 34 16 52 0 62Z"/><path class="lec-tapa" d="' + (flojo ? 'M0 54C-10 34 -26 6 -24 -18Q-20 -40 0 -40Q20 -40 24 -18C26 6 10 34 0 54Z' : 'M0 54C-5 30 -9 0 -8 -18Q0 -30 8 -18C9 0 5 30 0 54Z') + '"/>' +
          (s.c === 'tejido' ? '<path class="lec-placenta" d="M-9 -24Q6 -34 14 -18Q16 0 4 4Q-8 0 -9 -24Z"/>' : '');
        const marca = (v, t, c) => `<path class="lec-marca" d="M262 ${Y(v)}H334"/>` + txt(340, Y(v) + 4, t, 'lec-chico ' + c, 'start');
        return '<path class="lec-canal" d="M96 146V192M124 146V192"/>' + en(110, 84, `<g>${transforma('scale', flojo ? `${k} ${k};${k * 1.03} ${k * .97};${k} ${k}` : `${k} ${k};${k * .96} ${k * .96};${k} ${k}`, flojo ? 3.4 : 2.2)}${utero}</g>`) +
          (s.r === 'si' ? `<g>${transforma('translate', '-8 0;8 0;-8 0', 1.4)}${en(110, 84 - 58 * k - 6, manoL)}</g>` : '') +
          (s.c === 'trauma' ? '<path class="lec-equis" d="M122 158l8 6l-8 6l9 7"/>' : '') + (s.c === 'trombina' ? [[40, 40], [184, 60], [34, 130]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="3" ry="4.5" class="lec-f-sangre lec-gota" style="--d:${1.1 + i * .3}s"/>`).join('') : '') +
          `<path class="lec-flujo sangre" style="animation-duration:${freno ? 6 : .7}s;stroke-width:${freno ? 2 : 6}" d="M110 150V196Q112 218 150 216C214 212 216 20 262 22Q298 24 298 44"/>` +
          `<path class="lec-f-sangre" d="M262 ${Y(s.v)}H334V200Q298 212 262 200Z"/><path class="lec-borde" d="M262 34V200Q298 212 334 200V34"/>` + marca(300, '300', 'na') + marca(500, '500', 'fuera') + marca(1000, '1000', 'rojo') + txt(298, 226, s.v + ' mL', 'lec-cap') +
          txt(62, 226, flojo ? 'Útero blando' : s.c === 'tejido' ? 'No se cierra bien' : 'Útero firme', flojo || s.c === 'tejido' ? 'lec-cap rojo' : 'lec-cap');
      },
      lee: s => {
        const C = T4[s.c], cede = s.c === 'tono' && s.r === 'si';
        const nivel = s.v < 300 ? 'Pérdida esperada: sigue midiendo' : s.v < 500 ? 'Actúa si hay un signo vital anormal' : s.v < 1000 ? 'Hemorragia: paquete completo ya' : 'Hemorragia grave: código rojo';
        return {
          t: cede ? 'Tono: el útero respondió' : C.t, f: [['Nivel', nivel], ['Pista', cede ? 'Útero firme y el sangrado baja' : C.pista], ['Qué hacer', cede ? 'Completa el paquete, sigue la oxitocina y reevalúa cada 15 minutos.' : C.hacer]],
          n: (s.r === 'si' && !cede ? 'Ya recibió masaje y oxitocina y aun así sangra: busca otra T. ' : '') + C.n + (s.v >= 300 && !cede ? ' El paquete se da junto, en los primeros 15 minutos: masaje, oxitocina, ácido tranexámico 1 g IV en 10 minutos (primeras 3 horas), líquidos, examen y pedir ayuda.' : '')
        };
      },
      quiz: [
        ['Sangra mucho tras el parto. El útero está firme y la placenta completa. ¿Qué buscas?', ['Un desgarro del canal del parto', 'Atonía', 'Restos de placenta', 'Nada: es normal'], 'Útero firme con sangrado rojo y continuo es trauma hasta demostrar lo contrario.'],
        ['400 mL medidos, FC 125 y PA 85/50. ¿Qué haces?', ['Iniciar ya el paquete de tratamiento', 'Esperar a 500 mL', 'Esperar a 1000 mL', 'Solo repetir la hemoglobina'], 'La OMS (2025) pide actuar desde 300 mL si hay algún signo vital anormal.'],
        ['Atonía en una paciente con preeclampsia. ¿Qué uterotónico evitas?', ['Metilergonovina', 'Oxitocina', 'Misoprostol', 'Ninguno'], 'Sube la presión. El carboprost, por su parte, se evita en asma.']
      ]
    },
    {
      id: 'obs-distocia', area: 'gineco', icono: 'fa-stopwatch', titulo: 'Distocia de hombros', gancho: 'El hombro se atascó: mira qué logra cada maniobra',
      fuente: 'AAFP: Shoulder Dystocia, 2020; Manual MSD: distocia de hombros. Dibujo fuera de escala',
      controles: [{ k: 'm', label: 'Maniobra', val: 'atasco', ops: [['atasco', 'Atascado'], ['mcroberts', 'McRoberts'], ['supra', 'Suprapúbica'], ['rubin', 'Rotación'], ['brazo', 'Brazo posterior'], ['gaskin', 'Gaskin']] }],
      dibuja: s => {
        const m = s.m, mc = m === 'mcroberts' || m === 'supra', gas = m === 'gaskin', H = canal(198), B = canal(158), C = canal(118), g = DIST[m].g, libre = m !== 'atasco';
        const mueve = libre ? '0 0;0 0;7 -3;0 0' : '0 0;4 -2;-2 1;0 0', ancho = m === 'brazo' ? 36 : m === 'supra' ? 44 : 50;
        const muslo = gas ? '' : `<path class="lec-muslo" d="${mc ? 'M150 104Q118 58 92 26' : 'M150 104Q176 52 186 10'}"/>`;
        const lado = muslo + pelvis(mc ? [171, 58] : [177, 68], 8) + `<g>${transforma('translate', mueve, libre ? 3 : 1.6)}` + en(C.x, C.y, '<ellipse class="lec-bebe" rx="34" ry="27"/>', C.g) + en(B.x, B.y, `<ellipse class="lec-bebe" rx="22" ry="${m === 'supra' ? 30 : m === 'rubin' ? 27 : 34}"/>`, B.g) + en(H.x, H.y, cabeza(0), H.g) +
          (m === 'brazo' ? `<g>${transforma('rotate', '0 178 142;-38 178 142;-38 178 142;0 178 142', 4)}<path class="lec-extremo" d="M178 142L196 128L214 134"/></g>` : '') + '</g>';
        const flecha = m === 'supra' ? `<g>${transforma('translate', '0 -5;0 5;0 -5', 1.2)}${en(146, 34, manoL, -18)}</g>` : m === 'atasco' ? '<circle class="lec-onda mal lec-late" style="--d:1s;transform-origin:166px 88px" cx="166" cy="88" r="11"/>' : '';
        const giro = g ? transforma('rotate', `0;${g};${g};0`, m === 'supra' ? 2.4 : 4) : '';
        const hombros = `<g>${giro}<ellipse class="lec-bebe" rx="22" ry="${ancho}"/><path class="lec-cota ${libre ? 'verde' : 'rojo'}" d="M0 ${-ancho}V${ancho}M-7 ${-ancho}H7M-7 ${ancho}H7"/></g>`;
        return (gas ? `<g transform="translate(0 214) scale(1 -1)">${lado}</g>` : lado) + flecha + desdeAbajo(332, mc ? `<g>${transforma('translate', '0 0;0 7;0 0', 3)}${hombros}</g>` : hombros, 'Hombros, desde abajo') +
          txt(332, 214, libre ? 'Gana espacio' : 'Choca con el pubis', libre ? 'lec-cap' : 'lec-cap rojo') + txt(8, 224, gas ? 'Pubis abajo, sacro arriba' : 'Madre boca arriba', 'lec-chico', 'start');
      },
      lee: s => DIST[s.m],
      quiz: [
        ['Sale la cabeza y se retrae contra el periné. Pediste ayuda. ¿Primera maniobra?', ['McRoberts', 'Presionar el fondo uterino', 'Jalar con fuerza', 'Zavanelli'], 'Es la más rápida y sencilla. Se combina con presión suprapúbica.'],
        ['¿Dónde presiona el ayudante?', ['Justo encima del pubis', 'En el fondo del útero', 'Sobre el ombligo', 'En el periné'], 'La presión en el fondo empeora el atasco y puede romper el útero.'],
        ['Fallaron McRoberts y la presión suprapúbica. ¿Qué sigue?', ['Extraer el brazo posterior o rotar los hombros', 'Esperar la siguiente hora', 'Jalar de la cabeza', 'Ventosa'], 'Con una mano entras por el lado del sacro, donde hay espacio.']
      ]
    },
    {
      id: 'obs-preeclampsia', area: 'gineco', icono: 'fa-gauge-high', titulo: 'Preeclampsia', gancho: 'Sube la presión, añade signos y decide magnesio y parto',
      fuente: 'ACOG, boletín 222, 2020 (resumen AAFP 2019); OMS, sulfato de magnesio. Desde la semana 20',
      controles: [
        { k: 'pas', label: 'Presión sistólica', min: 100, max: 200, step: 5, val: 120, u: 'mmHg' },
        { k: 'pad', label: 'Presión diastólica', min: 60, max: 130, step: 5, val: 75, u: 'mmHg' },
        { k: 'sem', label: 'Semanas', min: 20, max: 41, step: 1, val: 32, u: '' },
        { k: 'pr', label: 'Proteinuria', val: 'no', ops: [['no', 'No'], ['si', 'Sí']] },
        { k: 'g', label: 'Signo de gravedad', val: 'no', ops: [['no', 'Ninguno'], ['cefalea', 'Cefalea o visión'], ['higado', 'Hígado o plaquetas'], ['pulmon', 'Edema pulmonar'], ['rinon', 'Creatinina alta'], ['convulsion', 'Convulsión']] }
      ],
      presets: [['Normal', { pas: 115, pad: 70, sem: 32, pr: 'no', g: 'no' }], ['Preeclampsia, 37 sem', { pas: 145, pad: 95, sem: 37, pr: 'si', g: 'no' }], ['Grave, 31 sem', { pas: 165, pad: 110, sem: 31, pr: 'si', g: 'cefalea' }], ['HELLP, 35 sem', { pas: 150, pad: 95, sem: 35, pr: 'no', g: 'higado' }], ['Eclampsia', { pas: 170, pad: 115, sem: 36, pr: 'si', g: 'convulsion' }]],
      dibuja: s => {
        const pam = s.pad + (s.pas - s.pad) / 3, k = clamp((pam - 85) / 50), luz = 17 - 11 * k, on = o => s.g === o || (o === 'cefalea' && s.g === 'convulsion') || (o === 'rinon' && s.pr === 'si');
        const org = (o, d, x, y, t, a = 'start') => `<g>${on(o) ? anima('opacity', '1;.45;1', 1) : ''}<path class="lec-organo${on(o) ? ' mal' : ''}" d="${d}"/></g>` + txt(x, y, t, 'lec-chico' + (on(o) ? ' rojo' : ''), a);
        const dial = (v, r) => { const a = rad(150 + (v - 40) / 180 * 240); return [(330 + r * Math.cos(a)).toFixed(1), (74 + r * Math.sin(a)).toFixed(1)]; };
        return `<g>${s.g === 'convulsion' ? transforma('translate', '-2 0;2 0;-1 1;2 -1;-2 0', .22) : ''}<path class="lec-silueta" d="M88 6C68 6 64 36 78 50C76 60 46 62 40 84L34 168H48L54 104L56 226H122C126 210 160 196 158 160C156 134 128 124 122 104L128 110L136 90C130 64 102 62 98 50C112 36 108 6 88 6Z"/>` +
          org('cefalea', 'M72 24Q74 11 88 11Q102 11 104 24Q100 34 88 33Q76 34 72 24Z', 112, 24, 'Cerebro') + org('pulmon', 'M85 72Q66 70 62 100Q74 106 85 100ZM91 72Q110 70 114 100Q102 106 91 100Z', 132, 70, 'Pulmón') + org('higado', 'M60 110Q82 104 104 112Q92 126 66 126Z', 50, 144, 'Hígado', 'end') + org('rinon', 'M66 134Q58 136 60 148Q64 158 72 152Q68 144 72 136Z', 50, 164, 'Riñón', 'end') +
          '<ellipse class="lec-utero" cx="118" cy="168" rx="34" ry="36"/>' + en(118, 166, feto(), 0, .44) + `<path class="lec-placenta" d="M94 144Q106 130 124 132Q110 144 94 144Z" opacity="${(1 - .5 * k).toFixed(2)}"/></g>` +
          '<circle class="lec-lupa" cx="330" cy="74" r="54"/>' + [[90, 'na'], [140, 'fuera'], [160, 'rojo']].map(([v, c]) => { const [x, y] = dial(v, 43); return txt(x, +y + 4, v, 'lec-chico ' + c); }).join('') +
          `<path class="lec-linea ${s.pas >= 160 ? 'rojo' : s.pas >= 140 ? 'ambar' : 'verde'} grueso" d="M330 74L${dial(s.pas, 30).join(' ')}"/><path class="lec-linea ${s.pad >= 110 ? 'rojo' : s.pad >= 90 ? 'ambar' : 'azul'}" d="M330 74L${dial(s.pad, 30).join(' ')}"/><circle class="lec-f-blanco" cx="330" cy="74" r="4"/>` + txt(330, 118, s.pas + '/' + s.pad, 'lec-cap') +
          txt(300, 150, k > .5 ? 'Arteria en espasmo' : 'Arteria', 'lec-chico' + (k > .5 ? ' rojo' : '')) + `<path class="lec-flujo o2" style="animation-duration:${(.6 + 2 * k).toFixed(2)}s;stroke-width:${(luz * .5).toFixed(1)}" d="M206 180H394"/><path class="lec-valvula" d="M206 ${(180 - luz).toFixed(1)}H394M206 ${(180 + luz).toFixed(1)}H394"/>` + txt(300, 222, 'Semana ' + s.sem, 'lec-cap');
      },
      lee: s => {
        const q = juzga(s), crisis = s.pas >= 160 || s.pad >= 110, grave = ['grave', 'htagrave', 'eclampsia'].includes(q);
        const parto = q === 'eclampsia' ? 'Tras estabilizar, a cualquier edad gestacional' : grave ? (s.sem >= 34 ? 'Sí, tras estabilizar (34 semanas o más)' : 'Valorar espera solo en alto nivel; corticoide') : q === 'leve' || q === 'hta' ? (s.sem >= 37 ? 'Sí (37 semanas o más)' : 'Esperar a 37 con vigilancia') : 'Sin indicación por esto';
        return {
          t: PE[q][0], f: [['Presión', s.pas + '/' + s.pad], ['Magnesio', grave ? 'Sí: 4 a 6 g IV en 20 a 30 min y 1 a 2 g/h' : 'No'], ['Antihipertensivo', crisis ? 'Rápido, en 30 a 60 minutos' : 'No urgente'], ['Parto', parto]],
          n: PE[q][1] + (grave ? ' Con el magnesio vigila reflejos, respiración y diuresis. Menos dosis si hay falla renal.' : '')
        };
      },
      quiz: [
        ['Con magnesio pierde los reflejos rotulianos y respira 10 por minuto. ¿Qué haces?', ['Suspenderlo y dar gluconato de calcio', 'Subir la dosis', 'Dar diazepam', 'Dar furosemida y seguir igual'], 'Es toxicidad: 1 g de gluconato de calcio IV lento y apoyo respiratorio. Los reflejos se pierden antes que la respiración.'],
        ['PA 150/100, 33 semanas, plaquetas 80.000, sin proteinuria. ¿Diagnóstico?', ['Preeclampsia con signos de gravedad', 'Hipertensión gestacional simple', 'Hipertensión crónica', 'Presión normal del embarazo'], 'Con hipertensión nueva, plaquetas menores de 100.000 bastan. La proteinuria no es obligatoria.'],
        ['PA 170/115 que persiste a los 15 minutos. ¿Meta inmediata?', ['Bajarla a 140-150 / 90-100', 'Bajarla a 110/70 cuanto antes', 'Esperar 4 horas para confirmar', 'Solo reposo'], 'Se trata en 30 a 60 minutos para prevenir el ACV. Bajarla de golpe reduce el flujo a la placenta.']
      ]
    }
  );
})();
