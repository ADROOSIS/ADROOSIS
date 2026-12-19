/* =========================================================
   ADROOSIS | Lecciones animadas de Cardiología Básica (contenido)
   Mismo formato que js/estudio-lecciones-data.js, que se carga antes.
   Los trazos de ECG usan 100 px por segundo: un cuadro grande = 20 px.
   Los modelos son ilustrativos: enseñan la tendencia, no calculan conductas.
   ========================================================= */
(function () {
  'use strict';

  const { clamp, gauss, txt, coma, curva, monitor, rejilla } = window.ESTUDIO_LEC_UTIL;

  /* Un latido como suma de ondas [centro en s, ancho en s, altura en px]. La P empieza en 0. */
  const latido = (o = {}) => {
    const { p = 9, pr = .16, w = .09, q = -5, r = 52, s = -12, st = 0, ta = 13, qt = .38, sT = .042, extra = [] } = o;
    const a = [[.045, .02, p], [pr + w * .15, w * .1, q], [pr + w * .45, w * .13, r], [pr + w * .8, w * .12, s], [pr + qt - .1, sT, ta]];
    if (st) for (let i = 0; i < 4; i++) a.push([pr + w + .02 + i * .04, .025, st * .62]);
    return a.concat(extra);
  };
  const suma = (ondas, u) => ondas.reduce((y, g) => y + gauss(u, g[0], g[1], g[2]), 0);
  /* Repite un latido cada T segundos */
  const ritmo = (ondas, T) => (t) => suma(ondas, t) + suma(ondas, t - T) + suma(ondas, t + T);
  /* Tira que corre en tiempo real */
  const tira = (f, T, y0, clase = 'lec-ecg') => monitor(`<path class="${clase}" d="${curva(x => y0 - f((x / 100) % T), 0, 400 + T * 100, Math.round(400 + T * 100))}"/>`, T * 100, T);
  const pitido = (ts, t) => ({ s1: 0, s2: 0, soplo: 0, clic: ts.some(b => t >= b && t < b + .07) ? .35 : 0 });
  const grados = (g) => g * Math.PI / 180;

  /* ---------- Frecuencia ---------- */
  const IRREG = [.8, 1.25, .95, 1.1, .7, 1.2]; // suma 6: conserva la frecuencia media
  const latidosFC = (s) => {
    const rr = 60 / s.fc;
    let t = 0;
    return s.r === 'reg' ? { T: rr, ini: [0] } : { T: rr * 6, ini: IRREG.map(k => { const x = t; t += k * rr; return x; }) };
  };

  /* ---------- Ondas del latido: [desde, hasta] en segundos ---------- */
  const ONDAS = {
    p: { de: [0, .09], zona: 'A', t: 'Onda P', f: [['Qué es', 'Despolarización auricular'], ['Normal', '< 0,12 s y < 2,5 mm']], n: 'El impulso nace en el nodo sinusal y enciende las dos aurículas. En ritmo sinusal es positiva en I, II y aVF, y negativa en aVR.' },
    pr: { de: [0, .16], zona: 'N', t: 'Intervalo PR', f: [['Qué es', 'Inicio de la P al inicio del QRS'], ['Normal', '0,12–0,20 s']], n: 'Casi todo es la espera en el nodo AV, que le da tiempo a la aurícula para vaciarse. Largo: bloqueo AV de 1.er grado. Corto: preexcitación o ritmo de la unión.' },
    qrs: { de: [.16, .25], zona: 'V', t: 'Complejo QRS', f: [['Qué es', 'Despolarización ventricular'], ['Normal', '< 0,12 s']], n: 'El impulso baja por His y Purkinje como por una autopista. Si es ancho, algo viaja por fuera: bloqueo de rama, ritmo ventricular, preexcitación, marcapasos, potasio alto o fármacos.' },
    st: { de: [.25, .38], zona: 'V', t: 'Segmento ST', f: [['Qué es', 'Ventrículo despolarizado por completo'], ['Normal', 'A nivel de la línea de base']], n: 'Debería ser plano. Si sube en derivaciones vecinas, piensa primero en oclusión coronaria. También sube en pericarditis, repolarización precoz, aneurisma o bloqueo de rama izquierda.' },
    t: { de: [.38, .54], zona: 'V', t: 'Onda T', f: [['Qué es', 'Repolarización ventricular'], ['Normal', 'Va en la misma dirección del QRS']], n: 'Es asimétrica: sube lento y baja rápido. Picuda y simétrica hace pensar en potasio alto o en la fase más temprana de un infarto.' },
    qt: { de: [.16, .54], zona: 'V', t: 'Intervalo QT', f: [['Qué es', 'Sístole eléctrica completa'], ['QTc normal', '< 450 ms hombres, < 460 ms mujeres']], n: 'Se acorta al subir la frecuencia; por eso se corrige. Un QTc mayor de 500 ms aumenta mucho el riesgo de torsades de pointes.' }
  };

  /* ---------- Eje ---------- */
  const leeEje = (a) => a >= -30 && a <= 90 ? { t: 'Eje normal', n: 'DI y aVF positivos: normal. Entre 0° y −30°, aVF ya es negativo, pero DII sigue positivo: todavía es normal.' }
    : a < -30 && a >= -90 ? { t: 'Desviación a la izquierda', n: 'DI positivo con DII negativo. Piensa en hemibloqueo anterior izquierdo, infarto inferior antiguo, bloqueo de rama izquierda o hipertrofia del ventrículo izquierdo.' }
      : a > 90 ? { t: 'Desviación a la derecha', n: 'DI negativo con aVF positivo. Piensa en sobrecarga del ventrículo derecho (embolia pulmonar, EPOC), hemibloqueo posterior, infarto lateral o electrodos de los brazos invertidos. En niños pequeños puede ser normal.' }
        : { t: 'Eje extremo', n: 'DI y aVF negativos. Revisa los electrodos. Con QRS ancho y taquicardia, apoya taquicardia ventricular; también aparece con hiperpotasemia.' };

  /* ---------- Formas de P, Q y T ---------- */
  const FORMAS = {
    normal: { o: {}, t: 'Latido normal en DII', f: [['Clave', 'P redonda, QRS fino, T asimétrica']], n: 'Memoriza esta forma. Todo lo demás se aprende por comparación.' },
    pmit: { o: { p: 0, pr: .2, extra: [[.035, .016, 8], [.095, .018, 9]] }, t: 'P ancha y bífida', f: [['Nombre', 'P mitrale'], ['Dice', 'Aurícula izquierda grande']], n: 'La aurícula izquierda tarda más y se ve una segunda joroba. La P dura 0,12 s o más. Clásica de la estenosis mitral; también en hipertensión.' },
    ppul: { o: { p: 20, pr: .17 }, t: 'P alta y picuda', f: [['Nombre', 'P pulmonale'], ['Dice', 'Aurícula derecha grande']], n: 'Mide más de 2,5 mm en DII. EPOC, hipertensión pulmonar, embolia o cardiopatía congénita.' },
    pret: { o: { p: -9, pr: .11 }, t: 'P invertida con PR corto', f: [['Nombre', 'Ritmo de la unión'], ['Dice', 'El impulso nace cerca del nodo AV']], n: 'La aurícula se enciende de abajo hacia arriba. La P puede salir antes, dentro o después del QRS.' },
    q: { o: { q: -22, r: 34, w: .12, ta: -8 }, t: 'Q patológica', f: [['Criterio', '≥ 0,04 s o ≥ 25 % de la R'], ['Dice', 'Necrosis previa']], n: 'El músculo muerto no genera corriente: el electrodo «mira» por esa ventana. Vale si está en dos derivaciones vecinas. Una Q aislada en DIII suele ser normal.' },
    tinv: { o: { ta: -15 }, t: 'T invertida', f: [['Piensa en', 'Isquemia, embolia, hipertrofia'], ['Puede ser normal', 'aVR, V1 y DIII']], n: 'Compárala con un ECG previo. T profundas en V1 a V4: isquemia de la descendente anterior o embolia pulmonar. Si el paciente está grave y confuso, piensa en hemorragia cerebral.' },
    thip: { o: { ta: 38, sT: .05, st: 4 }, t: 'T hiperaguda', f: [['Forma', 'Ancha, alta y simétrica'], ['Dice', 'Posible oclusión en minutos']], n: '<b>Puede ser el primer signo de un infarto,</b> antes de que suba el ST. Repite el ECG cada 15 a 30 minutos si el dolor sigue. La de hiperpotasemia es más estrecha y puntiaguda.' },
    peri: { o: { st: 11, extra: [[.12, .025, -4]] }, t: 'Pericarditis', f: [['ST', 'Sube cóncavo y difuso'], ['PR', 'Deprimido']], n: 'Sube en casi todas las derivaciones, sin imagen en espejo salvo en aVR y V1. El dolor cambia con la posición y la respiración. No la des por hecha sin descartar infarto.' }
  };

  /* ---------- Ramas, hipertrofia y preexcitación: ondas en V1 y V6; vd y vi = retraso de activación ---------- */
  const P = [.045, .02, 7];
  const RAMAS = {
    normal: { v1: [P, [.185, .01, 12], [.215, .013, -30], [.44, .042, 6]], v6: [P, [.175, .008, -5], [.2, .012, 46], [.23, .01, -6], [.44, .042, 13]], vd: 0, vi: 0, t: 'Conducción normal', f: [['QRS', '< 0,12 s'], ['Ventrículos', 'Se encienden a la vez']], n: 'En V1 domina la S, porque el ventrículo izquierdo tiene más músculo y el impulso se aleja. En V6 domina la R.' },
    brd: { v1: [P, [.18, .01, 14], [.21, .012, -16], [.265, .018, 36], [.46, .042, -12]], v6: [P, [.175, .008, -4], [.2, .012, 44], [.265, .022, -18], [.46, .042, 12]], vd: .35, vi: 0, t: 'Bloqueo de rama derecha', f: [['QRS', '≥ 0,12 s'], ['V1', 'rSR′ («orejas de conejo»)'], ['V6', 'S ancha']], n: 'El ventrículo derecho se enciende tarde y deja la segunda R en V1. Puede ser normal. Si es nuevo y hay disnea, piensa en embolia pulmonar.' },
    bri: { v1: [P, [.18, .009, 4], [.245, .027, -46], [.32, .03, 8], [.47, .05, 18]], v6: [P, [.21, .018, 34], [.265, .02, 34], [.35, .03, -5], [.48, .045, -13]], vd: 0, vi: .35, t: 'Bloqueo de rama izquierda', f: [['QRS', '≥ 0,12 s'], ['V1', 'S profunda y ancha'], ['V6', 'R ancha y mellada, sin Q']], n: 'El ventrículo izquierdo se enciende tarde, a través del músculo. Casi siempre hay cardiopatía. Altera el ST: <b>que sea nuevo no basta para diagnosticar infarto</b>; con dolor típico, usa criterios de Sgarbossa y pide ayuda pronto.' },
    hvi: { v1: [P, [.185, .01, 6], [.215, .013, -52], [.44, .045, 13]], v6: [P, [.175, .008, -6], [.2, .013, 68], [.3, .04, -8], [.45, .045, -12]], vd: 0, vi: 0, t: 'Hipertrofia del ventrículo izquierdo', f: [['Sokolow-Lyon', 'S en V1 + R en V5 o V6 ≥ 35 mm'], ['V6', 'ST baja y T invertida']], n: 'Más músculo, más voltaje. Hipertensión y estenosis aórtica son causas clásicas. El ECG es poco sensible: el ecocardiograma confirma.' },
    wpw: { v1: [P, [.115, .022, 14], [.165, .018, 38], [.2, .012, -8], [.42, .045, -8]], v6: [P, [.115, .022, 14], [.17, .018, 44], [.42, .045, -8]], vd: 0, vi: 0, t: 'Preexcitación (WPW)', f: [['PR', '< 0,12 s'], ['QRS', 'Ancho, con onda delta']], n: 'Una vía accesoria salta la fila del nodo AV y el QRS empieza con una rampa. <b>Si entra en fibrilación auricular (ancha e irregular), no uses adenosina, verapamilo, diltiazem, betabloqueador ni digoxina.</b>' }
  };

  /* ---------- Arritmias ---------- */
  const seno = (t, T, k) => Math.sin(2 * Math.PI * k * t / T);
  const suelto = (inicios, T, o) => { const L = latido(o); return (t) => inicios.reduce((y, b) => y + suma(L, t - b) + suma(L, t - b - T) + suma(L, t - b + T), 0); };
  const FAI = [0, .42, 1.05, 1.45, 2.1, 2.55, 3.15];
  const ARR = {
    sinusal: { T: .8, g: ritmo(latido(), .8), b: [.2], t: 'Ritmo sinusal', f: [['Ritmo', 'Regular'], ['P', 'Una antes de cada QRS'], ['FC', '75']], n: ['P positiva en DII, PR constante y QRS fino. Es tu punto de comparación.', 'Si el paciente está mal con este ritmo, el problema no es eléctrico: busca hipovolemia, sepsis, hipoxia, embolia o taponamiento.'] },
    tsin: { T: .48, g: ritmo(latido({ pr: .13, qt: .28, p: 10 }), .48), b: [.17], t: 'Taquicardia sinusal', f: [['Ritmo', 'Regular'], ['P', 'Visible y positiva en DII'], ['FC', '125']], n: ['Es una respuesta, no una enfermedad. Trata la causa: dolor, fiebre, sangrado, ansiedad, anemia, embolia.', '<b>No la cardioviertas ni la frenes.</b> El corazón corre para compensar: resuelve la causa del choque.'] },
    tsv: { T: .34, g: ritmo(latido({ p: 0, pr: .06, w: .07, qt: .24, ta: 10, extra: [[.15, .012, -5]] }), .34), b: [.1], t: 'Taquicardia supraventricular', f: [['Ritmo', 'Muy regular'], ['P', 'Oculta o pegada al QRS'], ['FC', '175']], n: ['Empieza y termina de golpe. Valsalva modificada primero; si no cede, adenosina en bolo rápido. Ten el ECG corriendo mientras la pones.', 'Hipotensión, choque, dolor isquémico o falla cardíaca: <b>cardioversión eléctrica sincronizada</b>, con sedación si se puede.'] },
    fa: { T: 3.6, g: t => 2.2 * (seno(t, 3.6, 19) + seno(t, 3.6, 23) + .8 * seno(t, 3.6, 31)) + suelto(FAI, 3.6, { p: 0, pr: .1, qt: .3, ta: 8 })(t), b: FAI.map(x => x + .14), t: 'Fibrilación auricular', f: [['Ritmo', 'Irregularmente irregular'], ['P', 'No hay: línea temblorosa'], ['FC', '≈ 117']], n: ['Dos preguntas: ¿controlo frecuencia o ritmo? y ¿necesita anticoagulación (CHA₂DS₂-VASc)? Si lleva más de 48 horas o no se sabe, no la cardioviertas sin anticoagular o descartar trombo.', '<b>Cardioversión sincronizada inmediata.</b> Inicia anticoagulación lo antes posible. Si la FA solo acompaña a una sepsis o un sangrado, la prioridad es esa causa.'] },
    flutter: { T: .4, g: t => { const s = u => { const x = ((u % .2) + .2) % .2 / .2; return x < .75 ? 9 - 24 * x : -9 + 72 * (x - .75); }; return s(t) + ritmo(latido({ p: 0, pr: .1, w: .07, qt: .26, ta: 0 }), .4)(t); }, b: [.13], t: 'Flutter auricular 2:1', f: [['Ritmo', 'Regular'], ['P', 'Dientes de sierra a 300'], ['FC', '150']], n: ['Una taquicardia regular y fija a 150 es flutter hasta demostrar lo contrario. Control de frecuencia y anticoagulación como en la FA.', '<b>Cardioversión sincronizada</b>, con sedación si se puede. Consulta la energía en el algoritmo de taquicardia.'] },
    tv: { T: .36, g: t => 42 * seno(t, .36, 1) + 12 * Math.sin(4 * Math.PI * t / .36 + .6), b: [.05], t: 'Taquicardia ventricular', f: [['Ritmo', 'Regular'], ['QRS', 'Ancho, ≥ 0,12 s'], ['FC', '167']], n: ['<b>Taquicardia regular de QRS ancho = ventricular hasta demostrar lo contrario.</b> Amiodarona o procainamida, y ten el desfibrilador listo. No uses verapamilo.', 'Con pulso: cardioversión sincronizada. <b>Sin pulso: desfibrila y RCP.</b>'] },
    torsades: { T: 3, g: t => 46 * Math.sin(Math.PI * t / 1.5) * seno(t, 3, 11), b: [], t: 'Torsades de pointes', f: [['Ritmo', 'Irregular y rápido'], ['QRS', 'Gira sobre la línea de base'], ['Causa', 'QT largo']], n: ['Magnesio IV, aunque el nivel sea normal. Sube el potasio y suspende lo que alarga el QT (macrólidos, haloperidol, ondansetrón, metadona). <b>Evita la amiodarona.</b>', 'Sostenida o sin pulso: <b>desfibrilación no sincronizada</b>, más magnesio.'] },
    fv: { T: 4, g: t => 13 * seno(t, 4, 17) + 11 * seno(t, 4, 22) + 8 * seno(t, 4, 29), b: [], t: 'Fibrilación ventricular', f: [['Ritmo', 'Caótico'], ['QRS', 'No existe'], ['Pulso', 'No hay']], n: ['No existe una fibrilación ventricular estable. Si el paciente te habla, es un artefacto: revisa los electrodos.', '<b>Desfibrila ya y sigue con RCP.</b> Cada minuto sin choque baja la supervivencia. Adrenalina y amiodarona vienen después.'] },
    asistolia: { T: 4, g: t => 1.2 * seno(t, 4, 1), b: [], t: 'Asistolia', f: [['Ritmo', 'Línea casi plana'], ['Pulso', 'No hay']], n: ['Si el paciente está consciente, es un cable suelto.', '<b>No se desfibrila.</b> RCP, adrenalina cuanto antes y busca las H y las T. Confirma en dos derivaciones y sube la ganancia.'] }
  };

  /* ---------- Ciclo cardíaco: % del ciclo ---------- */
  const interp = (pts, x) => {
    for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
      const [a, b] = [pts[i - 1], pts[i]], k = (1 - Math.cos(Math.PI * (x - a[0]) / (b[0] - a[0]))) / 2;
      return a[1] + (b[1] - a[1]) * k;
    }
    return pts[pts.length - 1][1];
  };
  const WIG = {
    vi: [[0, 6], [6, 11], [12, 9], [18, 80], [32, 120], [48, 96], [56, 5], [62, 4], [100, 6]],
    ao: [[0, 84], [18, 80], [33, 118], [48, 97], [50, 93], [53, 98], [100, 84]],
    ai: [[0, 7], [6, 13], [12, 8], [16, 10], [24, 4], [54, 12], [62, 5], [100, 7]],
    vol: [[0, 108], [12, 120], [18, 120], [32, 72], [48, 50], [56, 50], [72, 96], [100, 108]]
  };
  const FASES = [
    { h: 12, t: 'Contracción auricular', m: 1, a: 0, n: 'La aurícula da el último empujón y aporta cerca del 20 % del llenado. En la fibrilación auricular se pierde: un ventrículo rígido lo siente mucho. Un <b>S4</b> suena aquí.' },
    { h: 18, t: 'Contracción isovolumétrica', m: 0, a: 0, n: 'La mitral se cierra de golpe: <b>S1</b>. Todas las válvulas están cerradas; la presión sube sin que cambie el volumen.' },
    { h: 48, t: 'Eyección', m: 0, a: 1, n: 'La presión del ventrículo supera a la aorta, se abre la aórtica y sale la sangre. Aquí suenan la estenosis aórtica y la insuficiencia mitral.' },
    { h: 56, t: 'Relajación isovolumétrica', m: 0, a: 0, n: 'La aórtica se cierra: <b>S2</b>, y deja la muesca dícrota. La presión cae con el volumen fijo. Relajar gasta energía: la isquemia lo altera primero.' },
    { h: 74, t: 'Llenado rápido', m: 1, a: 0, n: 'Se abre la mitral y la sangre entra casi sola. Si el ventrículo está sobrecargado, suena un <b>S3</b>. Aquí suenan la insuficiencia aórtica y la estenosis mitral.' },
    { h: 101, t: 'Diástasis', m: 1, a: 0, n: 'Pausa: las presiones se igualan. La taquicardia recorta sobre todo este tiempo, y con él el llenado y el riego de las coronarias izquierdas, que ocurre en diástole.' }
  ];
  const faseW = (x) => FASES.find(q => x < q.h);

  /* ---------- Bucle presión-volumen (elastancias, ilustrativo) ---------- */
  const RIG = { normal: [.02, 'Normal'], rigido: [.031, 'Rígido'], dilatado: [.0163, 'Dilatado'] };
  const bucle = (s) => {
    const V0 = 10, vtd = s.vtd, vts = (s.post * vtd + s.con * V0) / (s.con + s.post), vs = vtd - vts;
    const ptd = Math.exp(RIG[s.rig][0] * (vtd - V0)) - 1;
    return { vtd, vts, vs, pes: s.post * vs, ptd, fe: Math.round(100 * vs / vtd), ini: Math.exp(RIG[s.rig][0] * (vts - V0)) - 1 };
  };

  /* ---------- Perfiles de falla cardíaca aguda ---------- */
  const PERFIL = {
    '00': { t: 'Seco y caliente', f: [['Perfil', 'A · compensado']], n: 'Sin congestión y con buena perfusión. Si tiene síntomas, busca otra causa. Ajusta el tratamiento oral.' },
    '10': { t: 'Húmedo y caliente', f: [['Perfil', 'B · el más frecuente'], ['Objetivo', 'Descongestionar']], n: 'Furosemida IV temprana y revisa la orina en las primeras horas: si responde poco, sube la dosis. Vasodilatador si la presión es alta. CPAP si hay edema pulmonar con trabajo respiratorio.' },
    '11': { t: 'Húmedo y frío', f: [['Perfil', 'C · el más grave'], ['Objetivo', 'Perfundir y luego drenar']], n: '<b>Es choque cardiogénico o va hacia allá.</b> Inotrópico; vasopresor (noradrenalina) si está hipotenso. Busca infarto, arritmia o daño valvular y remite. No inicies ni subas betabloqueador.' },
    '01': { t: 'Seco y frío', f: [['Perfil', 'L · poco frecuente'], ['Objetivo', 'Revisar el volumen']], n: 'Puede ser exceso de diurético. Considera un bolo pequeño de líquido y reevalúa; si sigue frío, inotrópico.' }
  };

  /* ---------- Tratamiento crónico ---------- */
  const PILAR = {
    ninguno: { x: [], t: 'El círculo vicioso', f: [['Sin tratar', 'Cada vuelta daña más']], n: 'El corazón falla y baja el gasto. El cuerpo cree que se desangra: activa el simpático y la renina. Retiene sal, aprieta los vasos y el corazón trabaja más. Corta el círculo.' },
    bb: { x: ['simp'], t: 'Betabloqueador', f: [['Cuáles', 'Carvedilol, bisoprolol, metoprolol succinato'], ['Mortalidad', '↓'], ['Vigila', 'FC, PA, congestión']], n: 'Protege del exceso de adrenalina. Inícialo cuando ya no esté congestionado, en dosis baja, y súbelo poco a poco. No lo empieces en falla descompensada.' },
    arni: { x: ['raa'], t: 'IECA, ARA II o ARNI', f: [['Cuáles', 'Enalapril, losartán, sacubitrilo/valsartán'], ['Mortalidad', '↓'], ['Vigila', 'PA, K⁺, creatinina']], n: 'Dilatan y frenan el remodelado. <b>Para pasar de IECA a ARNI espera 36 horas</b>, por el riesgo de angioedema. Contraindicados en el embarazo.' },
    arm: { x: ['aldo'], t: 'Antagonista de aldosterona', f: [['Cuáles', 'Espironolactona, eplerenona'], ['Mortalidad', '↓'], ['Vigila', 'K⁺ y creatinina']], n: 'Reduce la fibrosis. Evita iniciarlo con potasio mayor de 5 o TFG menor de 30. Controla a la semana y al mes.' },
    isglt2: { x: ['rinon'], t: 'iSGLT2', f: [['Cuáles', 'Dapagliflozina, empagliflozina'], ['Mortalidad', '↓ la cardiovascular'], ['Vigila', 'Micosis genital, cetoacidosis']], n: 'Sirve con o sin diabetes y también con FE preservada. Baja poco la presión, así que suele tolerarse bien. Suspéndelo unos días antes de una cirugía mayor. No en diabetes tipo 1.' },
    furo: { x: ['rinon'], t: 'Diurético de asa', f: [['Cuál', 'Furosemida'], ['Mortalidad', 'No la reduce'], ['Vigila', 'Peso, K⁺, función renal']], n: '<b>Alivia, pero no es un pilar.</b> Úsalo si hay congestión y baja a la menor dosis que mantenga el peso seco.' }
  };
  const PN = { cor: [200, 34, 'Corazón débil'], simp: [72, 88, 'Simpático'], raa: [328, 88, 'Renina · AII'], aldo: [328, 148, 'Aldosterona'], vaso: [72, 148, 'Vasos apretados'], rinon: [200, 200, 'Riñón: sal y agua'] };
  const PL = [['cor', 'simp'], ['cor', 'raa'], ['simp', 'vaso'], ['raa', 'aldo'], ['aldo', 'rinon'], ['vaso', 'cor'], ['rinon', 'cor']];

  /* ---------- Localizar el infarto: milímetros de ST por derivación ---------- */
  const DER = [['I', 'aVR', 'V1', 'V4'], ['II', 'aVL', 'V2', 'V5'], ['III', 'aVF', 'V3', 'V6']];
  const RS = { I: [14, -2], II: [18, -3], III: [8, -4], aVR: [3, -14], aVL: [8, -3], aVF: [12, -3], V1: [4, -15], V2: [8, -19], V3: [13, -15], V4: [21, -9], V5: [20, -5], V6: [16, -2] };
  const INF = {
    normal: { st: {}, a: '', t: 'Sin elevación del ST', f: [['Recuerda', 'Un ECG normal no descarta infarto']], n: 'Si el dolor es sospechoso, repite el ECG cada 15 a 30 minutos en la primera hora y pide troponina seriada.' },
    anterior: { st: { V1: 1.5, V2: 3, V3: 3.5, V4: 3, V5: 1, I: .8, aVL: 1, II: -.5, III: -1.2, aVF: -1 }, a: 'da', t: 'Infarto anterior', f: [['Sube en', 'V1 a V4'], ['Arteria', 'Descendente anterior']], n: 'Mucho músculo en riesgo: vigila falla cardíaca, choque y arritmias ventriculares.' },
    inferior: { st: { II: 1.8, III: 3, aVF: 2.4, I: -1, aVL: -2 }, a: 'cd', t: 'Infarto inferior', f: [['Sube en', 'II, III y aVF'], ['Espejo', 'Baja en aVL'], ['Arteria', 'Coronaria derecha, en la mayoría']], n: 'Bradicardia y bloqueo AV son frecuentes. <b>Toma siempre derivaciones derechas (V4R)</b> antes de dar nitroglicerina.' },
    vd: { st: { II: 1.5, III: 3.5, aVF: 2.5, V1: 1.8, V2: -.5, I: -1.2, aVL: -2.2 }, a: 'cd', t: 'Inferior con ventrículo derecho', f: [['Pista', 'III > II y sube V1'], ['Confirma', 'V4R ≥ 1 mm'], ['Tríada', 'Hipotensión, yugulares, pulmones limpios']], n: '<b>Depende de la precarga: evita nitratos, diuréticos y morfina.</b> Si está hipotenso, da líquidos con cautela, trata la bradicardia y considera inotrópico.' },
    lateral: { st: { I: 1.6, aVL: 2, V5: 2, V6: 2, III: -1.6, aVF: -1 }, a: 'cx', t: 'Infarto lateral', f: [['Sube en', 'I, aVL, V5 y V6'], ['Espejo', 'Baja en III y aVF'], ['Arteria', 'Circunfleja o diagonal']], n: 'La circunfleja es la más silenciosa en el ECG. Un cambio sutil en aVL merece atención.' },
    posterior: { st: { V1: -1.2, V2: -2.6, V3: -2.6, V4: -1 }, alta: 1, a: 'cx', t: 'Infarto posterior', f: [['Baja en', 'V1 a V3, con R alta'], ['Confirma', 'V7 a V9 ≥ 0,5 mm'], ['Arteria', 'Circunfleja o coronaria derecha']], n: '<b>Es un infarto con elevación que se ve al revés.</b> No lo trates como «sin elevación»: pide las derivaciones posteriores.' },
    tronco: { st: { aVR: 2.2, V1: 1.2, I: -1.6, II: -2, aVL: -1, aVF: -1.6, III: -1, V3: -1.5, V4: -2.4, V5: -2.6, V6: -2 }, a: 'tr', t: 'Isquemia difusa: tronco o tres vasos', f: [['Sube en', 'aVR'], ['Baja en', '6 o más derivaciones']], n: 'Isquemia subendocárdica extensa. Puede ser el tronco izquierdo, pero también anemia grave, choque o hipoxemia. Si el dolor sigue o está inestable, angiografía urgente.' }
  };

  /* ---------- Evolución del infarto, h = horas desde la oclusión ---------- */
  const ecgIAM = (h) => {
    const st = h < 12 ? 24 * clamp(h / 1.5) : 24 * clamp(1 - (h - 12) / 50, .15);
    return latido({ st, ta: h < 1 ? 13 + 26 * clamp(h / .5) : h < 10 ? 34 - 1.4 * h : clamp(20 - (h - 10) * 1.6, -14, 20), q: -5 - 20 * clamp((h - 3) / 9), r: 52 - 32 * clamp((h - 2) / 12), sT: .05 });
  };
  const muerto = (h) => 100 * (1 - Math.exp(-Math.max(0, h - .4) / 4.5));
  const tropo = (h) => Math.max(0, 1 / (1 + Math.exp(-(h - 8) / 2)) - .03) * (h > 20 ? Math.exp(-(h - 20) / 90) : 1);

  window.ESTUDIO_LECCIONES.push(
    {
      id: 'ecg-ondas', area: 'cardio', icono: 'fa-heart-pulse', titulo: 'Anatomía de un latido', gancho: 'Toca una onda y mira qué parte del corazón se enciende',
      fuente: 'AHA/ACCF/HRS 2009, estandarización e interpretación del ECG',
      controles: [{ k: 'o', label: 'Parte del latido', val: 'p', ops: [['p', 'P'], ['pr', 'PR'], ['qrs', 'QRS'], ['st', 'ST'], ['t', 'T'], ['qt', 'QT']] }],
      dibuja: s => {
        const O = ONDAS[s.o], L = latido(), X = u => 205 + u * 310, f = x => 130 - suma(L, (x - 205) / 310 - .02) * 1.35, [a, b] = O.de.map(u => X(u + .02)), z = k => O.zona === k ? 'on' : '';
        return rejilla(10, 210) + `<rect x="${a}" y="30" width="${b - a}" height="150" class="lec-banda"/>` +
          `<path class="lec-ecg" d="${curva(f, 205, 395, 190)}"/><path class="lec-linea ambar grueso" d="${curva(f, a, b, 90)}"/>` + txt((a + b) / 2, 200, O.t.replace(/^(Onda|Intervalo|Complejo|Segmento) /, ''), 'lec-cap') +
          `<path class="lec-camara ${z('A')}" d="M40 78 C36 40 78 32 98 52 C118 32 162 40 158 78 Z"/><path class="lec-camara ${z('V')}" d="M36 88 H162 C166 140 132 186 99 206 C66 186 32 140 36 88Z"/><path class="lec-tabique" d="M99 88V186"/>` +
          `<circle cx="62" cy="52" r="6" class="lec-f-ambar"/><circle cx="99" cy="82" r="7" class="lec-f-ambar ${O.zona === 'N' ? 'lec-late' : ''}" style="--d:1s;transform-origin:99px 82px"/>` +
          '<path class="lec-via" d="M62 52L99 82V108M99 108C88 140 74 160 56 138M99 108C110 140 124 160 142 138"/>' +
          `<circle r="5" class="lec-f-blanco"><animateMotion dur="1.8s" repeatCount="indefinite" keyPoints="0;.3;.34;1" keyTimes="0;.25;.5;1" calcMode="linear" path="M62 52L99 82V108C110 140 124 160 142 138"/></circle>` +
          txt(8, 22, 'Nodo sinusal', 'lec-chico', 'start') + '<path class="lec-marca" d="M42 27L58 47M130 86H180"/>' + txt(172, 82, 'AV', 'lec-chico');
      },
      lee: s => ONDAS[s.o],
      quiz: [
        ['¿Qué parte del ECG refleja sobre todo la espera en el nodo AV?', ['El intervalo PR', 'El QRS', 'El segmento ST', 'La onda T'], 'Un PR largo suele ser un nodo AV lento.'],
        ['¿Dónde se esconde la repolarización de las aurículas?', ['Detrás del QRS', 'En la onda U', 'En la T', 'En el segmento ST'], 'Ocurre a la vez que la despolarización ventricular, que es mucho más grande.'],
        ['¿Cuánto tiempo representa un cuadro grande a 25 mm/s?', ['0,20 s', '0,04 s', '0,10 s', '1 s'], 'Un cuadro pequeño son 0,04 s; cinco pequeños hacen uno grande.']
      ]
    },
    {
      id: 'ecg-frecuencia', area: 'cardio', icono: 'fa-gauge-high', titulo: 'Cuenta la frecuencia', gancho: 'Acelera el corazón y cuenta cuadros grandes',
      fuente: 'AHA/ACCF/HRS 2009, interpretación del ECG. Papel a 25 mm/s',
      controles: [{ k: 'fc', label: 'Frecuencia cardíaca', min: 30, max: 220, step: 5, val: 75, u: 'lpm' }, { k: 'r', label: 'Ritmo', val: 'reg', ops: [['reg', 'Regular'], ['irr', 'Irregular']] }],
      presets: [['50', { fc: 50 }], ['75', { fc: 75 }], ['100', { fc: 100 }], ['150', { fc: 150 }]],
      ciclo: s => latidosFC(s).T, sonido: (s, t) => pitido(latidosFC(s).ini, t),
      dibuja: s => {
        const { T, ini } = latidosFC(s), rr = 60 / s.fc, reg = s.r === 'reg', g = suelto(ini, T, { p: reg ? 9 * clamp((rr - .25) / .2) : 0, pr: Math.min(.16, rr * .3), w: .08, qt: Math.min(.38, .38 * Math.sqrt(rr)), ta: 12 }), n = rr / .2;
        let regla = '';
        if (reg) { for (let i = 0; i <= n + .01; i++) regla += `<path class="lec-lad n" d="M${200 - rr * 50 + i * 20} 184v12"/>`; regla += `<path class="lec-lad v" d="M${200 - rr * 50} 190h${rr * 100}"/>`; }
        return rejilla(10, 170) + tira(g, T, 120) + regla + txt(200, 220, reg ? `De R a R: ${coma(n)} cuadros grandes → 300 ÷ ${coma(n)} = ${s.fc}` : 'Irregular: cuenta los QRS en 6 s y multiplica por 10', 'lec-cap');
      },
      lee: s => {
        const n = 60 / s.fc / .2, reg = s.r === 'reg';
        return { t: s.fc < 60 ? 'Bradicardia' : s.fc > 100 ? 'Taquicardia' : 'Frecuencia normal', f: reg ? [['Cuadros grandes', coma(n)], ['Cuadros pequeños', coma(n * 5, 0)], ['Cada latido dura', coma(60 / s.fc, 2) + ' s']] : [['QRS en 6 s', '≈ ' + Math.round(s.fc / 10)], ['Cada latido dura', 'Cambia siempre']], n: !reg ? 'La regla del 300 falla si el ritmo es irregular. Seis segundos son 30 cuadros grandes. Irregular y sin P: piensa en fibrilación auricular.' : s.fc >= 145 && s.fc <= 155 ? '<b>Regular y clavada en 150: busca un flutter 2:1</b> antes de llamarla sinusal.' : s.fc < 60 ? 'En un deportista o dormido puede ser normal. Importa si hay hipotensión, síncope, confusión, dolor o falla cardíaca.' : s.fc > 100 ? 'La frecuencia sinusal máxima se acerca a 220 menos la edad. Si la supera, sospecha otra arritmia.' : 'Truco rápido: 1 cuadro grande 300, luego 150, 100, 75, 60 y 50.' };
      },
      quiz: [
        ['Ritmo regular con 4 cuadros grandes entre R y R. ¿Cuál es la frecuencia?', ['75', '60', '100', '150'], '300 ÷ 4 = 75.'],
        ['Ritmo irregular con 12 QRS en 6 segundos. ¿Cuál es la frecuencia?', ['120', '60', '72', '200'], '12 × 10 = 120. Con ritmo irregular no uses la regla del 300.'],
        ['Adulto de 70 años, taquicardia regular fija a 150 y QRS fino. ¿Qué buscas primero?', ['Flutter auricular 2:1', 'Taquicardia sinusal', 'Bloqueo AV completo', 'Fibrilación auricular'], 'La aurícula va a 300 y pasa uno de cada dos impulsos.']
      ]
    },
    {
      id: 'ecg-eje', area: 'cardio', icono: 'fa-compass', titulo: 'El eje eléctrico', gancho: 'Gira la flecha y mira cómo cambian DI y aVF',
      fuente: 'AHA/ACCF/HRS 2009, trastornos de la conducción intraventricular',
      controles: [{ k: 'a', label: 'Eje del QRS', min: -180, max: 180, step: 5, val: 60, u: '°' }],
      presets: [['Normal', { a: 60 }], ['Izquierda', { a: -50 }], ['Derecha', { a: 120 }], ['Extremo', { a: -130 }]],
      dibuja: s => {
        const cx = 112, cy = 116, R = 84, pt = (g, r) => [cx + r * Math.cos(grados(g)), cy + r * Math.sin(grados(g))].map(v => v.toFixed(1)).join(' ');
        const der = [['I', 0], ['II', 60], ['III', 120], ['aVF', 90], ['aVL', -30], ['aVR', -150]];
        const mini = (n, g, y) => { const k = Math.cos(grados(s.a - g)), r = 34 * Math.max(k, .12), q = 34 * Math.min(k, -.12), L = latido({ r, s: q, q: 0, ta: 9 * k }); return `<path class="lec-linea ${k > .05 ? 'verde' : k < -.05 ? 'rojo' : 'ambar'}" d="${curva(x => y - suma(L, (x - 285) / 180), 285, 385, 110)}"/>` + txt(248, y + 4, n, 'lec-cap') + txt(270, y + 5, k > .05 ? '+' : k < -.05 ? '−' : '±', 'lec-cap'); };
        return `<path class="lec-zona-ok" d="M${cx} ${cy}L${pt(-30, R)}A${R} ${R} 0 0 1 ${pt(90, R)}Z"/><circle cx="${cx}" cy="${cy}" r="${R}" class="lec-eje"/>` +
          der.map(d => { const [x, y] = pt(d[1], R + 13).split(' '); return `<path class="lec-marca" d="M${cx} ${cy}L${pt(d[1], R)}"/>` + txt(x, +y + 4, d[0], 'lec-chico'); }).join('') +
          `<g class="lec-flecha" transform="rotate(${s.a} ${cx} ${cy})"><path d="M${cx} ${cy}h66"/><path d="M${cx + 62} ${cy - 8}l18 8l-18 8z"/></g>` + mini('I', 0, 55) + mini('aVF', 90, 125) + mini('II', 60, 195);
      },
      lee: s => {
        const r = leeEje(s.a), q = g => { const k = Math.cos(grados(s.a - g)); return k > .05 ? 'Positivo' : k < -.05 ? 'Negativo' : 'Isobifásico'; };
        return { t: r.t, f: [['Eje', String(s.a).replace('-', '−') + '°'], ['DI', q(0)], ['aVF', q(90)], ['DII', q(60)]], n: r.n };
      },
      quiz: [
        ['DI positivo, aVF negativo y DII negativo. ¿Cómo está el eje?', ['Desviado a la izquierda', 'Normal', 'Desviado a la derecha', 'Extremo'], 'DII desempata: si es negativo, el eje pasó de −30°.'],
        ['Disnea súbita y eje que se desvió a la derecha frente al ECG previo. ¿Qué sospechas?', ['Embolia pulmonar', 'Hipertrofia izquierda', 'Hemibloqueo anterior', 'Infarto inferior antiguo'], 'La sobrecarga aguda del ventrículo derecho arrastra el eje. El ECG solo orienta.'],
        ['¿Cuál es el rango normal del eje en el adulto?', ['−30° a +90°', '0° a +180°', '−90° a 0°', '+90° a +180°'], 'Entre 0° y −30° sigue siendo normal aunque aVF salga negativo.']
      ]
    },
    {
      id: 'ecg-intervalos', area: 'cardio', icono: 'fa-ruler-horizontal', titulo: 'PR, QRS y QT a medida', gancho: 'Estira cada intervalo y descubre cuándo es peligroso',
      fuente: 'AHA/ACCF/HRS 2009, ST, T, U e intervalo QT',
      controles: [{ k: 'pr', label: 'PR', min: 80, max: 320, step: 10, val: 160, u: 'ms' }, { k: 'qrs', label: 'QRS', min: 60, max: 200, step: 10, val: 90, u: 'ms' }, { k: 'qt', label: 'QT medido', min: 280, max: 600, step: 10, val: 380, u: 'ms' }, { k: 'fc', label: 'Frecuencia', min: 40, max: 130, step: 5, val: 70, u: 'lpm' }],
      presets: [['Normal', { pr: 160, qrs: 90, qt: 380, fc: 70 }], ['1.er grado', { pr: 280, qrs: 90, qt: 380, fc: 70 }], ['QT largo', { pr: 160, qrs: 90, qt: 540, fc: 70 }], ['QRS ancho', { pr: 160, qrs: 160, qt: 440, fc: 70 }]],
      dibuja: s => {
        const X = v => 30 + v * .34, L = latido({ pr: s.pr / 1000, w: s.qrs / 1000, qt: s.qt / 1000 }), a = X(s.pr), b = X(s.pr + s.qrs), c = X(s.pr + s.qt);
        const cota = (x0, x1, y, t, k, mal, dy = 16) => `<path class="lec-cota ${mal ? 'rojo' : k}" d="M${x0} ${y}H${x1}M${x0} ${y - 5}v10M${x1} ${y - 5}v10"/>` + txt((x0 + x1) / 2, y + dy, t, mal ? 'lec-cap rojo' : 'lec-chico');
        return rejilla(10, 130) + `<path class="lec-ecg" d="${curva(x => 108 - suma(L, (x - 30) / 340) * 1.3, 0, 400, 400)}"/>` + [a, b, c].map(x => `<path class="lec-marca" d="M${x} 20V195"/>`).join('') +
          cota(30, a, 148, 'PR ' + s.pr, 'azul', s.pr > 200 || s.pr < 120) + cota(a, b, 148, 'QRS ' + s.qrs, 'verde', s.qrs >= 120, -9) + cota(a, c, 192, 'QT ' + s.qt, 'ambar', s.qt / Math.sqrt(60 / s.fc) >= 460);
      },
      lee: s => {
        const rr = 60 / s.fc, b = Math.round(s.qt / Math.sqrt(rr)), f = s.qt / Math.cbrt(rr), h = [];
        if (s.pr > 200) h.push('<b>PR largo:</b> bloqueo AV de 1.er grado.');
        if (s.pr < 120) h.push('<b>PR corto:</b> busca onda delta (WPW) o ritmo de la unión.');
        if (s.qrs >= 120) h.push('<b>QRS ancho:</b> bloqueo de rama, origen ventricular, potasio alto o tricíclicos. También alarga el QT sin que falle la repolarización.');
        if (b >= 500) h.push('<b>QTc ≥ 500 ms:</b> riesgo alto de torsades. Suspende fármacos que lo alargan, corrige K⁺ y Mg²⁺, y monitoriza.');
        else if (b >= 460) h.push('<b>QTc prolongado:</b> revisa fármacos, K⁺, Mg²⁺ y Ca²⁺.');
        else if (b >= 450) h.push('<b>QTc en el límite:</b> prolongado en hombres, normal en mujeres.');
        return { t: h.length > 1 ? 'Varios intervalos alterados' : h.length ? h[0].match(/<b>(.*?):?<\/b>/)[1].replace(/:$/, '') : 'Intervalos normales', f: [['QTc Bazett', Math.round(b) + ' ms'], ['QTc Fridericia', Math.round(f) + ' ms'], ['R-R', coma(rr, 2) + ' s']], n: (h.join(' ') || 'Sube solo la frecuencia y mira el QTc: Bazett lo exagera con taquicardia y lo disimula con bradicardia. Por eso conviene Fridericia.') };
      },
      quiz: [
        ['QTc 520 ms; toma haloperidol y azitromicina. ¿Qué haces?', ['Suspender ambos, corregir K⁺ y Mg²⁺, y monitorizar', 'Seguir y repetir en un mes', 'Dar amiodarona', 'Bajar la frecuencia con metoprolol'], 'La bradicardia y la amiodarona pueden empeorar el riesgo de torsades.'],
        ['¿Por qué Fridericia puede ser mejor que Bazett a 120 lpm?', ['Bazett sobrecorrige con taquicardia', 'Bazett ignora la frecuencia', 'Fridericia no usa el R-R', 'Porque el QT no cambia'], 'A frecuencias altas Bazett da QTc falsamente largos.'],
        ['¿Desde qué duración se considera ancho el QRS?', ['120 ms', '90 ms', '100 ms', '200 ms'], 'Son tres cuadros pequeños.']
      ]
    },
    {
      id: 'ecg-formas', area: 'cardio', icono: 'fa-wave-square', titulo: 'Formas de P, Q y T', gancho: 'Ocho formas que te cambian la conducta',
      fuente: 'Cuarta definición universal de infarto, 2018; AHA/ACCF/HRS 2009',
      controles: [{ k: 'f', label: 'Hallazgo', val: 'normal', ops: [['normal', 'Normal'], ['pmit', 'P ancha'], ['ppul', 'P picuda'], ['pret', 'P invertida'], ['q', 'Q patológica'], ['tinv', 'T invertida'], ['thip', 'T hiperaguda'], ['peri', 'Pericarditis']] }],
      dibuja: s => { const g = ritmo(latido(FORMAS[s.f].o), .85); return rejilla(10, 190) + tira(g, .85, 120) + txt(200, 215, FORMAS[s.f].t, 'lec-cap'); },
      lee: s => FORMAS[s.f],
      quiz: [
        ['Dolor opresivo de 20 minutos, con T anchas, altas y simétricas de V2 a V4. ¿Qué haces?', ['Tratarlo como posible oclusión y repetir el ECG pronto', 'Dar el alta: no hay elevación del ST', 'Pensar solo en ansiedad', 'Esperar la troponina de mañana'], 'La T hiperaguda puede aparecer antes que la elevación del ST.'],
        ['ST elevado difuso y cóncavo, con PR deprimido y dolor que mejora al sentarse.', ['Pericarditis', 'Infarto anterior', 'Hiperpotasemia', 'Embolia pulmonar'], 'No respeta un territorio coronario ni deja espejo, salvo aVR y V1.'],
        ['Q aislada en DIII, sin síntomas ni otros cambios. ¿Qué es lo más probable?', ['Variante normal', 'Infarto inferior antiguo', 'Pericarditis', 'WPW'], 'Para pensar en necrosis debe haber Q en dos derivaciones vecinas.']
      ]
    },
    {
      id: 'ecg-ramas', area: 'cardio', icono: 'fa-code-branch', titulo: 'Ramas, hipertrofia y WPW', gancho: 'Compara V1 con V6 y mira qué ventrículo llega tarde',
      fuente: 'AHA/ACCF/HRS 2009, conducción intraventricular e hipertrofia; ESC 2019, taquicardia supraventricular',
      controles: [{ k: 'r', label: 'Patrón', val: 'normal', ops: [['normal', 'Normal'], ['brd', 'Rama derecha'], ['bri', 'Rama izquierda'], ['hvi', 'Hipertrofia izq.'], ['wpw', 'WPW']] }],
      dibuja: s => {
        const B = RAMAS[s.r], fila = (L, y, n) => monitor(`<path class="lec-ecg" d="${curva(x => y - suma(L, ((x - 130) / 150 % .8 + .8) % .8), 130, 520, 620)}"/>`, 120, 1.2) + `<rect x="0" y="${y - 70}" width="130" height="112" class="lec-tapa"/>` + txt(148, y - 48, n, 'lec-cap');
        return rejilla(0, 230) + fila(B.v1, 70, 'V1') + fila(B.v6, 182, 'V6') + '<rect width="130" height="230" class="lec-tapa"/>' +
          `<path class="lec-camara" d="M16 70 H60 V168 C34 152 14 118 16 70Z"/><path class="lec-camara activa" style="--r:${B.vd}s" d="M16 70 H60 V168 C34 152 14 118 16 70Z"/>` +
          `<path class="lec-camara" d="M68 70 H${s.r === 'hvi' ? 126 : 116} C${s.r === 'hvi' ? 128 : 118} 118 98 158 68 174Z"/><path class="lec-camara activa" style="--r:${B.vi}s" d="M68 70 H${s.r === 'hvi' ? 126 : 116} C${s.r === 'hvi' ? 128 : 118} 118 98 158 68 174Z"/>` +
          txt(38, 60, 'VD', 'lec-chico') + txt(92, 60, 'VI', 'lec-chico') + (s.r === 'brd' ? txt(42, 92, '✕', 'lec-cap rojo') : s.r === 'bri' ? txt(86, 92, '✕', 'lec-cap rojo') : s.r === 'wpw' ? '<path class="lec-flujo ambar" d="M16 44V90"/>' : '') + txt(64, 200, B.vd ? 'VD llega tarde' : B.vi ? 'VI llega tarde' : s.r === 'hvi' ? 'Más músculo' : s.r === 'wpw' ? 'Vía accesoria' : 'A la vez', 'lec-chico');
      },
      lee: s => RAMAS[s.r],
      quiz: [
        ['QRS de 140 ms, rSR′ en V1 y S ancha en V6. ¿Qué es?', ['Bloqueo de rama derecha', 'Bloqueo de rama izquierda', 'Hipertrofia izquierda', 'WPW'], 'La segunda R en V1 es el ventrículo derecho, que se enciende tarde.'],
        ['Joven con FA, QRS ancho y frecuencia de 220. Tiene ondas delta en ECG previos. Estable. ¿Qué usas?', ['Procainamida o cardioversión', 'Verapamilo', 'Digoxina', 'Adenosina'], 'Frenar el nodo AV puede mandar todos los impulsos por la vía accesoria. Si se inestabiliza, cardioversión inmediata.'],
        ['Dolor torácico y bloqueo de rama izquierda de antigüedad desconocida. ¿Qué es correcto?', ['No basta para decir infarto: aplica Sgarbossa, clínica y ayuda experta', 'Siempre es un infarto agudo', 'Descarta un infarto', 'El ECG ya no aporta nada'], 'Los criterios de Sgarbossa buscan cambios del ST que no corresponden al bloqueo. La inestabilidad obliga a actuar.']
      ]
    },
    {
      id: 'arritmias', area: 'cardio', icono: 'fa-bolt-lightning', titulo: 'Monitor de arritmias', gancho: 'Nueve ritmos en tiempo real: ¿está estable o no?',
      fuente: 'AHA, soporte vital cardiovascular avanzado; ESC 2019 y 2022, arritmias. Dosis: usa el algoritmo de la app',
      controles: [{ k: 'r', label: 'Ritmo', val: 'sinusal', ops: [['sinusal', 'Sinusal'], ['tsin', 'Taqui. sinusal'], ['tsv', 'TSV'], ['fa', 'FA'], ['flutter', 'Flutter'], ['tv', 'TV'], ['torsades', 'Torsades'], ['fv', 'FV'], ['asistolia', 'Asistolia']] }, { k: 'e', label: 'Paciente', val: 0, ops: [[0, 'Estable'], [1, 'Inestable']] }],
      ciclo: s => ARR[s.r].T, sonido: (s, t) => pitido(ARR[s.r].b, t),
      dibuja: s => { const A = ARR[s.r], paro = s.r === 'fv' || s.r === 'asistolia'; return rejilla(10, 190) + tira(A.g, A.T, 105, paro || s.e ? 'lec-linea rojo' : 'lec-ecg') + txt(12, 215, A.t, 'lec-cap', 'start') + txt(388, 215, paro ? 'SIN PULSO' : s.e ? 'INESTABLE' : 'Estable', paro || s.e ? 'lec-cap rojo' : 'lec-cap', 'end'); },
      lee: s => ({ t: ARR[s.r].t, f: ARR[s.r].f, n: ARR[s.r].n[s.e] }),
      quiz: [
        ['Taquicardia regular de QRS ancho, PA 78/40, confuso y con pulso. ¿Qué haces?', ['Cardioversión sincronizada', 'Amiodarona en infusión lenta', 'Adenosina y esperar', 'Verapamilo'], 'Inestable con pulso: electricidad sincronizada. Sin pulso: desfibrilación.'],
        ['¿En cuál ritmo de paro NO se desfibrila?', ['Asistolia', 'Fibrilación ventricular', 'Taquicardia ventricular sin pulso', 'Torsades sin pulso'], 'Tampoco en la actividad eléctrica sin pulso. RCP, adrenalina y causa reversible.'],
        ['FC 130 sinusal, fiebre y PA 85/50. ¿Qué tratas?', ['La causa: sepsis', 'La frecuencia, con metoprolol', 'El ritmo, con cardioversión', 'La frecuencia, con adenosina'], 'La taquicardia sinusal sostiene el gasto. Frenarla puede matar.']
      ]
    },
    {
      id: 'ciclo-cardiaco', area: 'cardio', icono: 'fa-circle-nodes', titulo: 'El ciclo cardíaco', gancho: 'Recorre un latido: presiones, válvulas y ruidos',
      fuente: 'StatPearls: Physiology, Cardiac Cycle. Curvas ilustrativas',
      controles: [{ k: 'x', label: 'Momento del latido', min: 0, max: 100, step: 1, val: 0, u: '%' }],
      presets: [['S1', { x: 13 }], ['Eyección', { x: 32 }], ['S2', { x: 49 }], ['Llenado', { x: 62 }]],
      auto: 'x',
      dibuja: s => {
        const X = v => 12 + v * 2.2, Y = p => 190 - p * 1.35, l = (k, c) => `<path class="lec-linea ${c}" d="${curva(x => Y(interp(WIG[k], (x - 12) / 2.2)), 12, 232, 220)}"/><circle cx="${X(s.x)}" cy="${Y(interp(WIG[k], s.x))}" r="4" class="lec-punto ${c}"/>`;
        const f = faseW(s.x), v = interp(WIG.vol, s.x), k = .72 + .28 * (v - 50) / 70, hoja = (x, ab, giro) => ab ? `<path class="lec-valvula ok" d="M${x - 13} 108l7 15M${x + 13} 108l-7 15"/>` : `<path class="lec-valvula" d="M${x - 13} 110L${x} 116L${x + 13} 110"/>`;
        return `<rect x="${X(12)}" y="18" width="${X(48) - X(12)}" height="174" class="lec-banda"/>` + txt(X(30), 14, 'Sístole', 'lec-chico') + l('ao', 'rosa') + l('vi', 'rojo') + l('ai', 'azul') + `<path class="lec-cursor" d="M${X(s.x)} 18V192"/>` +
          txt(X(12), 206, 'S1', 'lec-chico') + txt(X(48), 206, 'S2', 'lec-chico') + ['Aorta:rosa', 'Ventrículo:rojo', 'Aurícula:azul'].map((t, i) => `<circle cx="${18 + i * 78}" cy="220" r="4" class="lec-punto ${t.split(':')[1]}"/>` + txt(25 + i * 78, 224, t.split(':')[0], 'lec-chico', 'start')).join('') +
          `<path class="lec-camara" d="M262 40H318V106H262Z"/>${txt(290, 72, 'AI', 'lec-chico')}<path class="lec-camara ${f.a ? 'on' : ''}" d="M338 22H376V106H338Z"/>${txt(357, 62, 'Aorta', 'lec-chico')}` +
          `<path class="lec-camara ${f.a || f.t.startsWith('Contracción iso') ? 'on' : ''}" style="transform:scale(${k.toFixed(2)},${(.85 + .15 * (v - 50) / 70).toFixed(2)});transform-origin:320px 114px" d="M250 116H390C392 160 356 200 320 206C284 200 248 160 250 116Z"/>${txt(320, 152, Math.round(v) + ' mL', 'lec-cap')}` +
          hoja(290, f.m) + hoja(357, f.a) + (f.m ? '<path class="lec-flujo o2" d="M290 88V136"/>' : '') + (f.a ? '<path class="lec-flujo o2" d="M357 136V88"/>' : '');
      },
      lee: s => { const f = faseW(s.x); return { t: f.t, f: [['Mitral', f.m ? 'Abierta' : 'Cerrada'], ['Aórtica', f.a ? 'Abierta' : 'Cerrada'], ['Volumen del ventrículo', Math.round(interp(WIG.vol, s.x)) + ' mL']], n: f.n }; },
      quiz: [
        ['¿Qué produce el segundo ruido (S2)?', ['El cierre de la aórtica y la pulmonar', 'El cierre de la mitral', 'La apertura de la aórtica', 'El llenado rápido'], 'Marca el final de la sístole.'],
        ['Anciano hipertenso que se descompensa al entrar en FA. ¿Por qué?', ['Pierde la contracción auricular y acorta la diástole', 'Aumenta su poscarga', 'Se abre la aórtica antes', 'Sube su contractilidad'], 'Un ventrículo rígido depende mucho del empujón auricular y del tiempo de llenado.'],
        ['¿Cuándo reciben más sangre las coronarias izquierdas?', ['En diástole', 'En sístole', 'En la contracción isovolumétrica', 'Siempre igual'], 'En sístole el músculo las comprime. Por eso la taquicardia empeora la isquemia.']
      ]
    },
    {
      id: 'bucle-pv', area: 'cardio', icono: 'fa-heart-circle-bolt', titulo: 'Precarga, poscarga y fuerza', gancho: 'Rompe el corazón de tres formas y trata de arreglarlo',
      fuente: 'Modelo de elastancias de Suga y Sagawa (ilustrativo); ESC 2021 y AHA/ACC/HFSA 2022, falla cardíaca',
      controles: [{ k: 'vtd', label: 'Precarga (volumen al final de la diástole)', min: 60, max: 230, step: 5, val: 120, u: 'mL' }, { k: 'con', label: 'Contractilidad', min: .5, max: 4, step: .1, val: 2.8, u: '', d: 1 }, { k: 'post', label: 'Poscarga', min: .8, max: 3.5, step: .1, val: 1.7, u: '', d: 1 }, { k: 'rig', label: 'Ventrículo', val: 'normal', ops: [['normal', 'Normal'], ['rigido', 'Rígido'], ['dilatado', 'Dilatado']] }],
      presets: [['Normal', { vtd: 120, con: 2.8, post: 1.7, rig: 'normal' }], ['FE reducida', { vtd: 200, con: .7, post: 1.9, rig: 'dilatado' }], ['+ vasodilatador', { vtd: 190, con: .7, post: 1.2, rig: 'dilatado' }], ['+ inotrópico', { vtd: 190, con: 1.3, post: 1.9, rig: 'dilatado' }], ['FE preservada', { vtd: 110, con: 3, post: 2.1, rig: 'rigido' }], ['Hemorragia', { vtd: 70, con: 3.4, post: 2.6, rig: 'normal' }]],
      dibuja: s => {
        const b = bucle(s), X = v => 40 + v * .92, Y = p => 196 - clamp(p, 0, 200) * .9, n = { vts: X(b.vts), vtd: X(b.vtd) }, pa = b.pes * .8, k = v => (.5 + .5 * Math.cbrt(v / 230)).toFixed(2);
        const d = `M${n.vtd} ${Y(b.ptd)}L${n.vtd} ${Y(pa)}C${n.vtd - (n.vtd - n.vts) * .3} ${Y(b.pes * 1.12)} ${n.vts + (n.vtd - n.vts) * .3} ${Y(b.pes * 1.12)} ${n.vts} ${Y(b.pes)}L${n.vts} ${Y(b.ini)}Q${(n.vts + n.vtd) / 2} ${Y(b.ini)} ${n.vtd} ${Y(b.ptd)}Z`;
        return '<path class="lec-eje" d="M40 14V196H262"/>' + txt(8, 12, 'Presión', 'lec-chico', 'start') + txt(150, 222, 'Volumen (mL)', 'lec-chico') + [50, 100, 150, 200].map(v => txt(X(v), 209, v, 'lec-chico')).join('') + [60, 120].map(p => txt(35, Y(p) + 4, p, 'lec-chico', 'end')).join('') +
          `<path class="lec-linea fant" d="${curva(x => Y(s.con * ((x - 40) / .92 - 10)), X(10), Math.min(X(10 + 190 / s.con), 262), 20)}"/><path class="lec-linea fant" d="${curva(x => Y(Math.exp(RIG[s.rig][0] * ((x - 40) / .92 - 10)) - 1), X(10), 262, 60)}"/>` +
          `<path class="lec-bucle" d="${d}"/><circle r="5" class="lec-f-blanco"><animateMotion dur="1.6s" repeatCount="indefinite" path="${d}"/></circle>` +
          `<g class="lec-bomba" style="--a:${k(b.vtd)};--b:${k(b.vts)}"><path class="lec-camara on" d="M276 70H388C390 120 364 158 332 166C300 158 274 120 276 70Z"/></g>` + (b.ptd > 18 ? txt(332, 40, 'Pulmón congestionado', 'lec-chico rojo') : '') + txt(332, 200, 'FE ' + Math.round(b.fe) + ' %', 'lec-grande');
      },
      lee: s => {
        const b = bucle(s), cong = b.ptd > 18, bajo = b.vs < 45;
        return { t: b.fe <= 40 ? 'FE reducida (≤ 40 %)' : b.fe < 50 ? 'FE levemente reducida (41–49 %)' : cong ? 'FE preservada, pero congestionado' : bajo ? 'Poco volumen por latido' : 'Bomba eficiente', f: [['Volumen por latido', Math.round(b.vs) + ' mL'], ['FE', Math.round(b.fe) + ' %'], ['Presión de llenado', Math.round(b.ptd) + ' mmHg'], ['Presión sistólica', '≈ ' + Math.round(b.pes * 1.08)]], n: b.fe < 50 ? 'El corazón se dilata para seguir sacando sangre: volumen por latido aceptable a cambio de presiones altas. Baja la poscarga y mira cuánto mejora.' + (cong ? ' <b>La presión de llenado empuja líquido al pulmón.</b>' : '') : cong ? '<b>Aprieta bien, pero no se relaja.</b> Poco volumen genera mucha presión. Cuida el ritmo, la presión arterial y la congestión; al quitar demasiado líquido cae el gasto.' : bajo ? 'La FE puede verse normal y el paciente estar en choque: importa cuánta sangre sale, no solo el porcentaje. Sube la precarga.' : 'Mueve un control a la vez. La línea punteada que sube es la fuerza del músculo; la curva de abajo es su rigidez.' };
      },
      quiz: [
        ['FE 60 %, disnea, edema y aurícula izquierda grande. ¿Puede ser falla cardíaca?', ['Sí, con FE preservada', 'No, la FE es normal', 'Solo si la FE es menor de 40 %', 'No, es solo edad'], 'El problema es el llenado a presión alta. Los péptidos natriuréticos y el eco ayudan.'],
        ['¿Qué corresponde a FE levemente reducida?', ['41–49 %', '≤ 40 %', '≥ 50 %', '30–35 %'], 'Reducida: 40 % o menos. Preservada: 50 % o más.'],
        ['En falla con FE reducida, ¿por qué ayuda un vasodilatador?', ['Baja la poscarga y sale más sangre por latido', 'Aumenta la fuerza del músculo', 'Sube la precarga', 'Frena el nodo sinusal'], 'Un ventrículo débil es muy sensible a la resistencia que debe vencer.']
      ]
    },
    {
      id: 'ic-perfiles', area: 'cardio', icono: 'fa-temperature-half', titulo: 'Falla aguda: húmedo o frío', gancho: 'Dos preguntas en la cama del paciente y ya sabes qué hacer',
      fuente: 'Perfiles de Stevenson; ESC 2021, falla cardíaca',
      controles: [{ k: 'h', label: '¿Está congestionado?', val: 1, ops: [[0, 'No, seco'], [1, 'Sí, húmedo']] }, { k: 'c', label: '¿Cómo perfunde?', val: 0, ops: [[0, 'Bien, caliente'], [1, 'Mal, frío']] }],
      dibuja: s => {
        const piel = s.c ? 'fria' : 'tibia', y = s.h ? 92 : 128;
        const signo = (i, t, mal) => `<circle cx="222" cy="${30 + i * 26}" r="6" class="${mal ? 'lec-f-rojo' : 'lec-f-verde'}"/>` + txt(236, 34 + i * 26, t, 'lec-chico', 'start');
        return `<g class="lec-cuerpo-p ${piel}"><circle cx="105" cy="28" r="17"/><path d="M96 44h18v12h-18z"/><path d="M62 60q43 -10 86 0l6 74h-98z"/><path d="M56 64l-18 66M154 64l18 66" class="brazo"/><path d="M66 134h34l-3 ${s.h ? 78 : 80}h-${s.h ? 30 : 22}zM110 134h34l${s.h ? 2 : -6} ${s.h ? 78 : 80}h-${s.h ? 32 : 24}z"/></g>` +
          `<defs><clipPath id="lec-pulm"><path d="M72 68q22 -6 24 8v46q-24 12 -30 -2zM138 68q-22 -6 -24 8v46q24 12 30 -2z"/></clipPath></defs><g clip-path="url(#lec-pulm)"><rect x="60" y="60" width="90" height="72" class="lec-aire"/><path class="lec-ola lec-agua" d="M10 ${y}q10 -6 20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0V140H10Z"/></g>` +
          `<path class="lec-late lec-f-rojo" style="--d:${s.c ? .55 : .9}s;transform-origin:107px 96px" d="M107 112C88 98 96 84 107 92C118 84 126 98 107 112Z"/>` + (s.h ? '<path class="lec-yugular" d="M114 58V40"/>' : '') +
          signo(0, 'Yugulares', s.h) + signo(1, 'Crepitantes, ortopnea', s.h) + signo(2, 'Edema', s.h) + signo(3, 'Piel y llenado capilar', s.c) + signo(4, 'Orina', s.c) + signo(5, 'Estado mental', s.c) + signo(6, 'Presión de pulso', s.c) + txt(300, 218, PERFIL['' + s.h + s.c].t, 'lec-cap');
      },
      lee: s => PERFIL['' + s.h + s.c],
      quiz: [
        ['Ortopnea, crepitantes, PA 180/100 y manos calientes. ¿Qué va primero?', ['Furosemida IV, vasodilatador y CPAP si lo necesita', 'Dobutamina', 'Bolo de cristaloide', 'Empezar carvedilol'], 'Húmedo y caliente con presión alta: descongestionar y bajar la poscarga.'],
        ['Crepitantes, PA 82/60, manos frías, oliguria y somnolencia. ¿Qué perfil es?', ['Húmedo y frío', 'Húmedo y caliente', 'Seco y frío', 'Seco y caliente'], 'Es el de mayor mortalidad. Soporte, buscar la causa y remitir.'],
        ['Ya tomaba betabloqueador y llega húmedo y caliente, sin choque. ¿Qué haces con él?', ['En general continuarlo, o bajar la dosis si hace falta', 'Suspenderlo siempre', 'Duplicar la dosis', 'Cambiarlo por verapamilo'], 'Se suspende si hay choque, hipoperfusión, bradicardia grave o bloqueo avanzado.']
      ]
    },
    {
      id: 'ic-pilares', area: 'cardio', icono: 'fa-table-columns', titulo: 'Los cuatro pilares', gancho: 'Corta el círculo vicioso con cada fármaco',
      fuente: 'ESC 2021 y AHA/ACC/HFSA 2022, falla cardíaca con FE reducida',
      controles: [{ k: 'f', label: 'Fármaco', val: 'ninguno', ops: [['ninguno', 'Ninguno'], ['bb', 'Betabloqueador'], ['arni', 'IECA / ARNI'], ['arm', 'Espironolactona'], ['isglt2', 'iSGLT2'], ['furo', 'Furosemida']] }],
      dibuja: s => {
        const x = PILAR[s.f].x;
        return PL.map(l => { const a = PN[l[0]], b = PN[l[1]], off = x.includes(l[0]), d = `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`; return `<path class="lec-tubo" d="${d}"/><path class="lec-flujo ${off ? 'lento' : 'o2'}" d="${d}"/>`; }).join('') +
          Object.keys(PN).map(k => { const n = PN[k], off = x.includes(k); return `<rect x="${n[0] - 62}" y="${n[1] - 15}" width="124" height="30" rx="10" class="lec-caja ${off ? 'off' : k === 'cor' ? 'roja' : ''}"/>` + txt(n[0], n[1] + 4, (off ? '✕ ' : '') + n[2], off ? 'lec-chico rojo' : 'lec-chico'); }).join('') +
          `<path class="lec-late lec-f-rojo" style="--d:${s.f === 'ninguno' ? .5 : .95}s;transform-origin:200px 118px" d="M200 146C150 112 172 84 200 106C228 84 250 112 200 146Z"/>`;
      },
      lee: s => PILAR[s.f],
      quiz: [
        ['¿Cuál NO reduce la mortalidad en la falla con FE reducida?', ['Furosemida', 'Carvedilol', 'Espironolactona', 'Dapagliflozina'], 'Alivia la congestión, pero no frena la enfermedad.'],
        ['Toma enalapril y quieres pasar a sacubitrilo/valsartán. ¿Qué haces?', ['Suspender el enalapril y esperar 36 horas', 'Darlos juntos una semana', 'Cambiar el mismo día', 'Esperar un mes'], 'Juntos aumentan el riesgo de angioedema.'],
        ['FE 30 %, K⁺ 5,8 y TFG 24. ¿Qué pilar no inicias ahora?', ['Espironolactona', 'iSGLT2', 'Betabloqueador', 'Ninguno: se inician todos'], 'Primero controla el potasio. Con iSGLT2, revisa el corte de TFG del fármaco.']
      ]
    },
    {
      id: 'sca-localiza', area: 'cardio', icono: 'fa-location-crosshairs', titulo: '¿Qué arteria se tapó?', gancho: 'Tapa una coronaria y mira qué derivaciones gritan',
      fuente: 'Cuarta definición universal de infarto, 2018; ACC/AHA 2025, síndromes coronarios agudos',
      controles: [{ k: 'i', label: 'Infarto', val: 'normal', ops: [['normal', 'Ninguno'], ['anterior', 'Anterior'], ['inferior', 'Inferior'], ['vd', 'Inferior + VD'], ['lateral', 'Lateral'], ['posterior', 'Posterior'], ['tronco', 'aVR y difuso']] }],
      dibuja: s => {
        const I = INF[s.i];
        let g = '';
        DER.forEach((f, j) => f.forEach((n, i) => {
          const x0 = 4 + i * 70, y0 = 46 + j * 74, st = I.st[n] || 0, alta = I.alta && /V[123]/.test(n), L = latido({ p: n === 'aVR' ? -4 : 4, q: 0, r: alta ? 24 : RS[n][0], s: alta ? -6 : RS[n][1], st: st * 7, ta: (n === 'aVR' ? -5 : 6) + st * 2.5 });
          g += `<rect x="${x0}" y="${y0 - 38}" width="66" height="66" rx="6" class="lec-celda ${st >= .8 ? 'sube' : st <= -.8 ? 'baja' : ''}"/>` + `<path class="lec-linea fino ${st >= .8 ? 'rojo' : st <= -.8 ? 'azul' : 'verde'}" d="${curva(x => y0 - suma(L, (x - x0 - 4) / 105), x0 + 3, x0 + 63, 75)}"/>` + txt(x0 + 5, y0 - 26, n, 'lec-chico', 'start');
        }));
        const c = (k, d) => `<path class="lec-coro ${I.a === k || (I.a === 'tr' && k !== 'cd') ? 'tapada' : ''}" d="${d}"/>`;
        return g + '<path class="lec-camara" d="M292 70C286 44 330 36 344 54C366 36 400 56 394 92C390 136 360 168 340 178C312 160 294 120 292 70Z"/>' + c('cd', 'M330 58C302 66 298 104 318 140') + c('da', 'M346 60C350 96 346 130 342 168') + c('cx', 'M346 60C376 62 390 90 378 124') +
          txt(300, 34, 'CD', 'lec-chico') + txt(343, 34, 'DA', 'lec-chico') + txt(386, 34, 'Cx', 'lec-chico') + txt(342, 202, '■ ST sube', 'lec-chico rojo') + txt(342, 219, '■ ST baja', 'lec-chico na');
      },
      lee: s => INF[s.i],
      quiz: [
        ['ST elevado en II, III y aVF; PA 85/50, yugulares llenas y pulmones limpios. ¿Qué evitas?', ['Nitroglicerina', 'Aspirina', 'Líquidos con cautela', 'Reperfusión'], 'Es un infarto del ventrículo derecho: depende de la precarga.'],
        ['ST deprimido de V1 a V3 con R alta y dolor en curso. ¿Qué pides?', ['Derivaciones V7 a V9', 'Solo troponina en 6 horas', 'Prueba de esfuerzo', 'Nada: es un infarto sin elevación'], 'Puede ser un infarto posterior, que requiere reperfusión urgente.'],
        ['Hombre de 55 años. ¿Cuánto debe subir el ST en V2 y V3 para cumplir el criterio?', ['2 mm', '1 mm', '0,5 mm', '5 mm'], 'En V2-V3: 2 mm en hombres de 40 o más, 2,5 mm en menores de 40 y 1,5 mm en mujeres. En las demás, 1 mm.']
      ]
    },
    {
      id: 'sca-tiempo', area: 'cardio', icono: 'fa-stopwatch', titulo: 'Tiempo es músculo', gancho: 'Avanza el reloj y mira morir el miocardio',
      fuente: 'ACC/AHA 2025 y ESC 2023, síndromes coronarios agudos. Curvas ilustrativas',
      controles: [{ k: 'h', label: 'Horas desde que empezó el dolor', min: 0, max: 48, step: .5, val: 0, u: 'h', d: 1 }, { k: 'icp', label: 'Tiempo estimado hasta la ICP', min: 30, max: 300, step: 10, val: 90, u: 'min' }],
      presets: [['20 minutos', { h: .5 }], ['2 horas', { h: 2 }], ['8 horas', { h: 8 }], ['1 día', { h: 24 }], ['Rural: ICP a 4 h', { h: 2, icp: 240 }]],
      auto: 'h',
      dibuja: s => {
        const g = ritmo(ecgIAM(s.h), .85), m = muerto(s.h), X = h => 225 + h * 3.4, c = curva(x => 205 - 62 * tropo((x - 225) / 3.4), 225, 388, 80);
        return rejilla(0, 120) + tira(g, .85, 84) + txt(12, 20, s.h < .5 ? 'Aún sin cambios' : s.h < 1.5 ? 'T hiperaguda' : s.h < 6 ? 'ST elevado' : s.h < 14 ? 'Aparece la Q' : 'Q y T invertida', 'lec-cap', 'start') +
          '<rect x="0" y="122" width="400" height="108" class="lec-tapa"/>' + txt(12, 138, 'Pared del ventrículo', 'lec-chico', 'start') + `<rect x="12" y="146" width="180" height="46" rx="8" class="lec-pared"/><rect x="12" y="${192 - 46 * m / 100}" width="180" height="${46 * m / 100}" rx="6" class="lec-muerta"/>` + txt(12, 208, 'Muere de adentro hacia afuera', 'lec-chico', 'start') + txt(186, 174, Math.round(m) + ' %', 'lec-cap', 'end') +
          txt(225, 138, 'Troponina', 'lec-chico', 'start') + `<path class="lec-eje" d="M225 144V205H390"/><path class="lec-linea ambar" d="${c}"/><circle cx="${X(s.h)}" cy="${205 - 62 * tropo(s.h)}" r="5" class="lec-punto ambar"/>` + [0, 12, 24, 48].map(h => txt(X(h), 220, h + ' h', 'lec-chico', h === 48 ? 'end' : 'middle')).join('');
      },
      lee: s => {
        const tarde = s.h > 12, icp = s.icp <= 120;
        return { t: tarde ? 'Más de 12 horas' : icp ? 'Lleva a ICP primaria' : 'Fibrinólisis y traslado', f: [['Músculo perdido', '≈ ' + Math.round(muerto(s.h)) + ' % (modelo)'], ['Troponina', s.h < 3 ? 'Puede ser normal' : 'Elevada'], ['ICP', icp ? 'Alcanza (≤ 120 min)' : 'No alcanza (> 120 min)']], n: tarde ? 'La fibrinólisis ya no es la opción habitual. ICP si hay dolor persistente, choque, falla cardíaca o arritmias graves, y se considera en las primeras 24 horas. Consulta y remite.' : icp ? 'Con ST elevado, no esperes la troponina. Activa la red: la meta es abrir la arteria dentro de los 120 minutos desde el primer contacto médico.' : '<b>Si no llega a ICP en 120 minutos y no hay contraindicación, haz fibrinólisis cuanto antes</b> (meta: 30 minutos o menos desde el diagnóstico). Después remite siempre. A los 60–90 minutos revisa el ECG: si el ST no bajó al menos la mitad, necesita ICP de rescate.' };
      },
      quiz: [
        ['Hospital rural: infarto con ST elevado de 2 horas; la ICP está a 4 horas y no hay contraindicaciones. ¿Qué haces?', ['Fibrinólisis pronta y remisión', 'Remitir sin reperfundir', 'Esperar la troponina', 'Observar 12 horas'], 'Cada minuto cuenta: si la ICP no llega en 120 minutos, fibrinólisis y traslado.'],
        ['¿Cuál contraindica de forma absoluta la fibrinólisis?', ['Hemorragia intracraneal previa', 'Tener 70 años', 'Diabetes', 'Infarto previo'], 'Otras: ictus isquémico en los últimos meses, sangrado activo, sospecha de disección aórtica y tumor intracraneal.'],
        ['Dolor típico de 1 hora, ECG sin elevación y troponina normal. ¿Qué sigue?', ['Repetir ECG y troponina', 'Alta', 'Fibrinólisis', 'Prueba de esfuerzo inmediata'], 'Es muy temprano para descartar. La fibrinólisis no se usa si no hay elevación del ST (o su equivalente posterior).']
      ]
    }
  );
})();
