/* =========================================================
   ADROOSIS | Farmacología: lecciones animadas (contenido)
   Mismo formato que js/estudio-lecciones-data.js, que debe cargar antes.
   Revisión: tools/check-lecciones.js
   ========================================================= */
(function () {
  'use strict';

  const { clamp, txt, coma, curva, anima } = window.ESTUDIO_LEC_UTIL;
  const siNo = [['no', 'No'], ['si', 'Sí']];
  const barra = (x, y, w, k, c, alto = 10) => `<rect class="lec-tubo-f" x="${x}" y="${y}" width="${w}" height="${alto}" rx="5"/><rect class="lec-f-${c}" x="${x}" y="${y}" width="${(clamp(k) * w).toFixed(1)}" height="${alto}" rx="5"/>`;

  /* ---------- Dosis repetidas: un compartimento, bolos IV, sin absorción ---------- */
  const suma = (t, D, tau, th, extra = 0) => { let c = extra * Math.pow(2, -t / th); for (let i = 0; i * tau <= t; i++) c += D * Math.pow(2, -(t - i * tau) / th); return c; };
  const ejes = (x0, x1, y0, y1, marcas, X, pie) => `<path class="lec-eje" d="M${x0} ${y0}V${y1}H${x1}"/>` + marcas.map(m => txt(X(m).toFixed(1), y1 + 17, m, 'lec-chico')).join('') + txt((x0 + x1) / 2, y1 + 36, pie, 'lec-chico');
  const horas = h => h < 48 ? coma(h, h % 1 ? 1 : 0) + ' h' : coma(h / 24, 1) + ' días';

  const acumula = s => {
    const tau = +s.tau, R = 1 / (1 - Math.pow(2, -tau / s.th)), kt = Math.LN2 * tau / s.th;
    return { tau, R, D: kt, pico: kt * R, valle: kt * R - kt, osc: Math.pow(2, tau / s.th) };
  };

  /* ---------- Falla renal: fármaco de ejemplo con vida media normal de 6 h, cada 8 h ---------- */
  const renal = s => {
    const Q = 1 - s.fe / 100 * (1 - Math.min(1, s.cl / 120)), th = 6 / Q, d0 = Math.LN2 * 8 / 6;
    return { Q, th, D: s.e === 'baja' ? d0 * Q : d0, tau: s.e === 'alarga' ? 8 / Q : 8, prom: s.e === 'igual' ? 1 / Q : 1 };
  };

  /* ---------- Vasoactivos. Escala 0 a 3, cualitativa ---------- */
  const VASO = {
    nora: { t: 'Norepinefrina', a: 3, b1: 2, b2: 0, res: 3, gas: 1, fc: 1, n: 'Aprieta el vaso y empuja un poco el corazón. Sube la presión sin acelerar mucho. Se puede empezar por una buena vena periférica mientras llega el catéter central.' },
    adre: { t: 'Epinefrina', a: 3, b1: 3, b2: 2, res: 2, gas: 3, fc: 3, n: 'A dosis bajas domina beta y a dosis altas domina alfa. Sube el lactato por su efecto beta 2: el lactato deja de servir como guía. Es el fármaco de la anafilaxia, por vía IM.' },
    dopa: { t: 'Dopamina', a: 2, b1: 3, b2: 1, res: 1, gas: 2, fc: 3, n: 'Su efecto cambia con la dosis y da más arritmias que la norepinefrina. A dosis baja no protege el riñón.' },
    dobu: { t: 'Dobutamina', a: 1, b1: 3, b2: 2, res: -1, gas: 3, fc: 2, n: 'Es un inotrópico, no un vasopresor: aumenta la fuerza y abre un poco el vaso, así que la presión puede bajar.' },
    feni: { t: 'Fenilefrina', a: 3, b1: 0, b2: 0, res: 3, gas: -1, fc: -1, n: 'Solo alfa 1: aprieta el vaso y el corazón se frena por reflejo. En bolo puede bajar el gasto.' },
    vaso: { t: 'Vasopresina', a: 0, b1: 0, b2: 0, otro: 'V1', res: 3, gas: 0, fc: 0, n: 'No usa receptores adrenérgicos: actúa en V1. Se pone a dosis fija de 0,03 U/min, sin titular. Vigila isquemia en dedos e intestino.' },
    mil: { t: 'Milrinona', a: 0, b1: 0, b2: 0, otro: 'PDE3', res: -2, gas: 3, fc: 1, n: 'Frena la fosfodiesterasa 3: más fuerza y vasos más abiertos, sin tocar receptores beta. Se elimina por el riñón y se acumula si este falla.' }
  };
  const CHOQUE = {
    sep: { l: 'séptico', vaso: 44, falla: 'vasos abiertos', e: {
      nora: [2, 'Primera elección'], adre: [1, 'Se agrega si no basta la norepinefrina'], dopa: [0, 'La norepinefrina da menos arritmias'], dobu: [1, 'Solo si el corazón está débil, junto a la norepinefrina'], feni: [0, 'No es de primera elección'], vaso: [2, 'Segundo fármaco: se suma, no reemplaza'], mil: [0, 'Abre más los vasos']
    } },
    car: { l: 'cardiogénico', vaso: 26, falla: 'bomba débil', e: {
      nora: [2, 'Si está hipotenso'], adre: [1, 'Más taquicardia y lactato'], dopa: [0, 'Más arritmias'], dobu: [2, 'Si la presión lo permite'], feni: [0, 'Más carga contra una bomba débil'], vaso: [1, 'Sube la carga sin ayudar a la bomba'], mil: [1, 'Alternativa si la presión lo permite']
    } },
    hem: { l: 'hemorrágico', vaso: 24, falla: 'tanque vacío', e: {} }
  };
  const encaja = s => CHOQUE[s.p].e[s.f] || [0, 'Primero sangre y control del sangrado'];
  const flechas = n => n === 0 ? 'Igual' : (n > 0 ? '▲' : '▼').repeat(Math.abs(n));

  /* ---------- Toxíndromes ---------- */
  const TOX = {
    opi: { t: 'Opioide', pup: 2, fc: 50, fr: 6, temp: 'Baja', piel: 'Seca', sudor: 0, int: 0, rasgo: 'Respira muy poco', f: [['Ejemplos', 'Morfina, fentanilo, metadona, tramadol'], ['Tratamiento', 'Ventilar y naloxona'], ['Meta', 'Que respire, no que despierte']], n: 'Naloxona 0,4 a 2 mg IV, IM o SC y repite cada 2 a 3 minutos según respuesta. Si es dependiente empieza con 0,04 a 0,1 mg. Dura menos que muchos opioides: puede volver a dormirse, así que obsérvalo.' },
    coli: { t: 'Colinérgico', pup: 2, fc: 48, fr: 28, temp: 'Normal', piel: 'Empapada', sudor: 5, int: 3, rasgo: 'Todo gotea', f: [['Ejemplos', 'Organofosforados, carbamatos'], ['Tratamiento', 'Atropina, duplicando cada 5 min'], ['Meta', 'Pecho limpio, FC > 80, PAS > 80']], n: 'Lo que mata es la broncorrea. Empieza con atropina 1 a 3 mg IV y duplica hasta que el pecho seque. La pupila y el sudor no son la meta. Protégete, quita la ropa y lava. La pralidoxima va con la atropina, nunca sola.' },
    anti: { t: 'Anticolinérgico', pup: 8, fc: 135, fr: 20, temp: 'Alta', piel: 'Seca y roja', sudor: 0, int: 0, rasgo: 'Seco, rojo y delirante', f: [['Ejemplos', 'Antihistamínicos, escopolamina, tricíclicos'], ['Tratamiento', 'Benzodiacepina, enfriar, sonda vesical'], ['Mira', 'QRS en el electro']], n: 'Se parece al simpaticomimético, pero la piel está seca y el intestino callado. Si fue un tricíclico y el QRS se ensancha, da bicarbonato de sodio. La fisostigmina es solo con toxicología.' },
    simp: { t: 'Simpaticomimético', pup: 8, fc: 140, fr: 26, temp: 'Alta', piel: 'Sudorosa', sudor: 4, int: 2, rasgo: 'Acelerado y sudando', f: [['Ejemplos', 'Cocaína, anfetaminas'], ['Tratamiento', 'Benzodiacepinas y enfriar'], ['Evita', 'Betabloqueador solo']], n: 'La temperatura alta es la que mata: enfría rápido. La benzodiacepina baja agitación, presión y pulso a la vez. Si hay dolor en el pecho, toma un electro.' },
    seda: { t: 'Sedante', pup: 4, fc: 60, fr: 10, temp: 'Baja', piel: 'Normal', sudor: 0, int: 1, rasgo: 'Dormido, pupila normal', f: [['Ejemplos', 'Benzodiacepinas, alcohol, barbitúricos'], ['Tratamiento', 'Vía aérea y tiempo'], ['Flumazenil', 'No de rutina']], n: 'Las benzodiacepinas solas rara vez frenan la respiración: busca alcohol u opioide de compañía. El flumazenil puede causar convulsiones en quien las usa a diario o tomó un tricíclico.' },
    sero: { t: 'Serotoninérgico', pup: 7, fc: 125, fr: 24, temp: 'Alta', piel: 'Sudorosa', sudor: 3, int: 3, rasgo: 'Clonus en las piernas', f: [['Ejemplos', 'ISRS más tramadol, linezolid o IMAO'], ['Tratamiento', 'Suspender, benzodiacepina, enfriar'], ['Antídoto', 'Ciproheptadina, solo oral']], n: 'Empieza en menos de 24 horas tras un cambio de fármaco. El clonus y los reflejos vivos, más en las piernas, lo separan de los demás.' }
  };

  /* ---------- Paracetamol: línea de tratamiento 150 mcg/mL a las 4 h, se divide en 2 cada 4 h ---------- */
  const lineaP = h => 150 * Math.pow(2, -(h - 4) / 4);
  const para = s => s.r === 'rep' ? (s.c > 20 ? 'trata' : 'enzimas') : s.h < 4 ? 'pronto' : s.c >= lineaP(s.h) ? 'trata' : 'no';

  /* ---------- Antibióticos: sitio de acción y cobertura general (S sirve, V variable, N no) ---------- */
  const ABX = {
    beta: { t: 'Betalactámico', d: 'pared', c: 'SSNV', ej: 'Penicilinas, cefalosporinas, carbapenémicos', ojo: 'Alergia; ajuste renal en la mayoría', n: 'Impide unir los ladrillos de la pared y la bacteria revienta.' },
    vanco: { t: 'Vancomicina', d: 'pared', c: 'SNNV', ej: 'Glucopéptido', ojo: 'Riñón; enrojecimiento si pasa rápido', n: 'También ataca la pared, pero es tan grande que no cruza la membrana externa de los gramnegativos.' },
    amino: { t: 'Aminoglucósido', d: '30S', c: 'VSNN', ej: 'Gentamicina, amikacina', ojo: 'Riñón y oído', n: 'Se pega a la subunidad 30S y daña las proteínas. Para entrar necesita oxígeno.' },
    tetra: { t: 'Tetraciclina', d: '30S', c: 'VVSV', ej: 'Doxiciclina', ojo: 'Sol, esófago, embarazo', n: 'Bloquea la llegada del aminoácido a la subunidad 30S.' },
    macro: { t: 'Macrólido', d: '50S', c: 'VNSN', ej: 'Azitromicina, claritromicina', ojo: 'QT largo; interacciones', n: 'Frena el avance de la subunidad 50S.' },
    clinda: { t: 'Clindamicina', d: '50S', c: 'VNNV', ej: 'Lincosamida', ojo: 'Diarrea por C. difficile', n: 'Actúa en la 50S. Al frenar proteínas también baja la producción de toxinas de estreptococo y estafilococo.' },
    quino: { t: 'Quinolona', d: 'ADN', c: 'VVSV', ej: 'Ciprofloxacina, levofloxacina', ojo: 'Tendón, QT, glucosa', n: 'Traba las enzimas que desenrollan el ADN.' },
    tmp: { t: 'Trimetoprim sulfa', d: 'folato', c: 'VVNN', ej: 'Cotrimoxazol', ojo: 'Potasio alto, piel, warfarina', n: 'Corta en dos puntos la fábrica de folato que la bacteria necesita para su ADN.' },
    metro: { t: 'Metronidazol', d: 'ADN', c: 'NNNS', ej: 'Nitroimidazol', ojo: 'Alcohol, warfarina, neuropatía', n: 'Solo se activa donde no hay oxígeno, y entonces rompe el ADN.' }
  };
  const BICHO = ['pos', 'neg', 'ati', 'ana'];
  const PORQUE = {
    'beta-ati': 'Mycoplasma no tiene pared: no hay a qué pegarle.', 'vanco-ati': 'Mycoplasma no tiene pared: no hay a qué pegarle.', 'vanco-neg': 'No cruza la membrana externa.', 'amino-ana': 'Sin oxígeno no entra a la bacteria.', 'amino-pos': 'Solo como apoyo de un antibiótico de pared.',
    'beta-ana': 'Con inhibidor de betalactamasa o un carbapenémico sí cubre.', 'vanco-ana': 'Cubre los grampositivos; por vía oral se usa en C. difficile.', 'metro-pos': 'Con oxígeno no se activa.', 'metro-neg': 'Con oxígeno no se activa.', 'metro-ati': 'Con oxígeno no se activa.', 'quino-ana': 'Moxifloxacina algo; ciprofloxacina no.'
  };
  const cubre = s => ABX[s.x].c[BICHO.indexOf(s.g)];

  /* ---------- PK/PD: misma dosis diaria repartida distinto. Concentraciones de ejemplo ---------- */
  const PD = {
    tiempo: { t: 'Tiempo sobre la CMI', A: 300, th: 1, meta: 'al menos 50 % del día' },
    pico: { t: 'Altura del pico', A: 24, th: 2, meta: 'pico de 8 veces la CMI o más' },
    auc: { t: 'Área total', A: 58, th: 6, meta: 'ABC/CMI de 400 a 600' }
  };
  const nivel = s => {
    const P = PD[s.p], k = Math.LN2 / P.th, tau = s.e === 'una' ? 24 : 8, T = s.e === 'ext' ? 4 : .5, R = P.A * tau / 24 / T;
    const fin = R / k * (1 - Math.exp(-k * T)) / (1 - Math.exp(-k * tau)), min = fin * Math.exp(-k * (tau - T));
    const C = t => { t %= tau; return t <= T ? R / k * (1 - Math.exp(-k * t)) + min * Math.exp(-k * t) : fin * Math.exp(-k * (t - T)); };
    let n = 0; for (let i = 0; i < 480; i++) if (C(i / 20) > s.m) n++;
    const sobre = Math.round(n / 4.8), pico = fin / s.m, auc = P.A / k / s.m;
    return { P, C, fin, sobre, pico, auc, alto: s.p === 'auc' && auc > 600, ok: s.p === 'tiempo' ? sobre >= 50 : s.p === 'pico' ? pico >= 8 : auc >= 400 && auc <= 600 };
  };

  /* ---------- Warfarina e interacciones: INR de juguete, solo para ver dirección y velocidad ---------- */
  const INTER = {
    metro: { t: 'Metronidazol', inr: 4.6, tau: 3, dosis: 'Bajar cerca de un tercio', cuando: 'A los 3 a 5 días' },
    sulfa: { t: 'Trimetoprim sulfa', inr: 4.4, tau: 3, dosis: 'Bajar cerca de un 25 %', cuando: 'A los 3 a 5 días' },
    fluco: { t: 'Fluconazol', inr: 5.2, tau: 3, dosis: 'Bajar 25 a 50 % si es un curso largo', cuando: 'A los 3 a 5 días' },
    amio: { t: 'Amiodarona', inr: 5, tau: 14, dosis: 'Bajar 25 a 50 % poco a poco', cuando: 'A la semana y luego cada semana, 6 a 8 semanas' },
    rifa: { t: 'Rifampicina', inr: 1.2, tau: 6, dosis: 'Puede necesitar 2 a 5 veces más', cuando: 'Antes de 5 días y luego 1 a 2 veces por semana' },
    carba: { t: 'Carbamazepina', inr: 1.6, tau: 8, dosis: 'Subir hasta un 50 %', cuando: 'Antes de 5 días y luego 1 a 2 veces por semana' }
  };
  const inr = (s, d = s.d) => { const I = INTER[s.x], fin = s.a === 'si' ? 2.5 + (I.inr - 2.5) * .12 : I.inr; return 2.5 + (fin - 2.5) * (1 - Math.exp(-d / I.tau)); };

  window.ESTUDIO_LECCIONES.push(
    {
      id: 'far-acumula', area: 'farmaco', icono: 'fa-chart-line', titulo: 'Vida media y dosis de carga', gancho: 'Repite la dosis y mira cuándo se estabiliza',
      fuente: 'StatPearls: vida media, estado estable y dosis de carga. Modelo de un compartimento, dosis IV, sin absorción',
      controles: [
        { k: 'th', label: 'Vida media', min: 2, max: 48, step: 1, val: 12, u: 'h' },
        { k: 'tau', label: 'Cada cuánto das la dosis', val: '12', ops: [['6', '6 h'], ['8', '8 h'], ['12', '12 h'], ['24', '24 h']] },
        { k: 'car', label: 'Dosis de carga', val: 'no', ops: siNo }
      ],
      presets: [['Vida media corta', { th: 2, tau: '8', car: 'no' }], ['Vida media larga', { th: 36, tau: '24', car: 'no' }], ['Larga con carga', { th: 36, tau: '24', car: 'si' }], ['Dosis muy juntas', { th: 24, tau: '6', car: 'no' }]],
      dibuja: s => {
        const A = acumula(s), max = Math.max(2.2, A.pico * 1.08), X = h => 34 + h * 2.18, Y = c => 172 - c / max * 138, ee = s.th * 5;
        const f = x => Y(suma((x - 34) / 2.18, A.D, A.tau, s.th, s.car === 'si' ? A.valle : 0));
        return `<rect class="lec-zona-ok" x="34" y="${Y(1.6).toFixed(1)}" width="350" height="${(Y(.5) - Y(1.6)).toFixed(1)}"/>` + ejes(34, 384, 30, 172, [0, 24, 48, 72, 96, 120, 144], X, 'Horas') +
          `<path class="lec-linea azul" d="${curva(f, 34, 384, 1400)}"/>` +
          (s.car === 'no' && ee < 158 ? `<path class="lec-cursor" stroke-width="2" stroke-dasharray="4 4" d="M${X(ee).toFixed(1)} 30V172"/>` : '') +
          txt(209, 20, s.car === 'si' ? 'La carga lo pone en meta desde el inicio' : 'Se estabiliza a ' + (ee < 48 ? 'las ' : 'los ') + horas(ee) + (ee < 158 ? '' : ': fuera de la gráfica'), 'lec-cap');
      },
      lee: s => {
        const A = acumula(s), ee = s.th * 5;
        return {
          t: s.car === 'si' ? 'Con carga llegas a la meta hoy' : A.osc > 8 ? 'Entre dosis casi se vacía' : ee > 72 ? 'Se demora días en llegar' : 'Llega solo en cinco vidas medias',
          f: [['Estado estable', 'unas ' + horas(s.th * 4) + ' a ' + horas(ee)], ['Carga frente a mantenimiento', coma(A.R) + ' veces'], ['Pico frente a valle', A.osc > 10 ? 'más de 10 veces' : coma(A.osc) + ' veces']],
          n: 'El tiempo para llegar solo depende de la vida media: dar más dosis sube el nivel, no lo acelera. La carga depende del volumen de distribución y el mantenimiento de la depuración. ' + (s.car === 'si' ? 'La carga no cambia el nivel final: ese lo fija el mantenimiento.' : 'Si tomas un nivel antes de ese tiempo, todavía va subiendo y engaña.') + ' La franja verde es una meta de ejemplo.'
        };
      },
      quiz: [
        ['Un fármaco tiene vida media de 24 horas. ¿Cuándo mides el nivel estable?', ['A los 4 o 5 días', 'A las 24 horas', 'Antes de la segunda dosis', 'Al mes'], 'Se necesitan de 4 a 5 vidas medias.'],
        ['¿De qué depende la dosis de carga?', ['Del volumen de distribución', 'De la depuración', 'De la función renal', 'Del intervalo'], 'Carga = concentración deseada por volumen de distribución. La depuración decide el mantenimiento.'],
        ['Duplicas la dosis de mantenimiento. ¿Qué pasa con el tiempo para estabilizarse?', ['No cambia', 'Baja a la mitad', 'Se duplica', 'Desaparece'], 'Llegas a un nivel más alto en el mismo tiempo.']
      ]
    },
    {
      id: 'far-renal', area: 'farmaco', icono: 'fa-filter', titulo: 'Ajuste por función renal', gancho: 'Baja el filtrado y evita que el fármaco se acumule',
      fuente: 'AAFP 2007: dosis en enfermedad renal; Clin Biochem Rev 2011. Fármaco de ejemplo con vida media de 6 h, dado cada 8 h',
      controles: [
        { k: 'cl', label: 'Depuración de creatinina', min: 10, max: 120, step: 5, val: 25, u: 'mL/min' },
        { k: 'fe', label: 'Parte que sale por el riñón', min: 0, max: 100, step: 5, val: 90, u: '%' },
        { k: 'e', label: 'Qué haces con la dosis', val: 'igual', ops: [['igual', 'La misma'], ['baja', 'Bajar dosis'], ['alarga', 'Alargar intervalo']] }
      ],
      presets: [['Sin ajustar', { cl: 25, fe: 90, e: 'igual' }], ['Bajas la dosis', { cl: 25, fe: 90, e: 'baja' }], ['Alargas el intervalo', { cl: 25, fe: 90, e: 'alarga' }], ['Sale por el hígado', { cl: 25, fe: 10, e: 'igual' }]],
      dibuja: s => {
        const R = renal(s), X = h => 34 + h * 3.64, Y = c => 172 - clamp(c / 4.4) * 138, f = x => Y(suma((x - 34) / 3.64, R.D, R.tau, R.th));
        const sube = R.prom > 1.3;
        return `<rect class="lec-peligro" x="34" y="34" width="350" height="${(Y(2) - 34).toFixed(1)}"/><rect class="lec-zona-ok" x="34" y="${Y(2).toFixed(1)}" width="350" height="${(Y(.5) - Y(2)).toFixed(1)}"/>` + txt(40, 50, 'Tóxico', 'lec-chico rojo', 'start') +
          ejes(34, 384, 34, 172, [0, 24, 48, 72, 96], X, 'Horas') + `<path class="lec-linea ${sube ? 'rojo' : 'verde'}" d="${curva(f, 34, 384, 700)}"/>` +
          txt(209, 22, sube ? 'Se acumula' : s.e === 'baja' && R.Q < .6 ? 'Llega lento: la primera dosis va completa' : 'Se mantiene en meta', 'lec-cap' + (sube ? ' rojo' : ''));
      },
      lee: s => {
        const R = renal(s), poco = 1 / R.Q <= 1.3;
        return {
          t: poco ? 'Este casi no necesita ajuste' : s.e === 'igual' ? 'Misma dosis, nivel ' + coma(R.prom) + ' veces mayor' : s.e === 'baja' ? 'Menos dosis: nivel parejo' : 'Más intervalo: conservas el pico',
          f: [['Vida media', '6 h → ' + coma(R.th) + ' h'], ['Dosis', Math.round(R.D / (Math.LN2 * 8 / 6) * 100) + ' % de la usual'], ['Intervalo', 'cada ' + coma(R.tau, 0) + ' h']],
          n: (s.e === 'alarga' ? 'Útil cuando importa el pico, como en los aminoglucósidos. Redondea a un intervalo práctico. ' : s.e === 'baja' ? 'Útil cuando importa mantener el nivel, como en los betalactámicos. ' : '') +
            'La primera dosis o la carga casi nunca se reduce: el paciente aún no tiene fármaco. Salen sobre todo por el riñón aminoglucósidos, vancomicina, enoxaparina, digoxina, litio, metformina y gabapentina; poco, ceftriaxona, clindamicina y doxiciclina. Usa Cockcroft-Gault, y recuerda que engaña si la creatinina está cambiando.'
        };
      },
      quiz: [
        ['Sepsis y depuración de 20 mL/min. ¿Qué haces con la primera dosis del antibiótico?', ['Darla completa', 'Darla a la mitad', 'Esperar la creatinina de mañana', 'Omitirla'], 'La primera dosis llena el volumen. El ajuste empieza con las siguientes.'],
        ['Aminoglucósido en falla renal: ¿qué ajuste conserva mejor su efecto?', ['Alargar el intervalo', 'Dar dosis pequeñas cada 8 horas', 'Infusión continua', 'Ninguno'], 'Mata por la altura del pico. Mide niveles.'],
        ['Creatinina de 1 ayer y 3 hoy, sin orina. ¿Qué depuración asumes?', ['Muy baja, menor de la que da la fórmula', 'La que da la fórmula', 'Normal', 'La de ayer'], 'La fórmula supone creatinina estable. Si va subiendo, el filtrado real es peor.']
      ]
    },
    {
      id: 'far-vasoactivos', area: 'farmaco', icono: 'fa-heart-pulse', titulo: 'Vasopresores e inotrópicos', gancho: 'Elige el receptor y mira el vaso y el corazón',
      fuente: 'StatPearls: Inotropes and Vasopressors; SSC 2026; UW Health. Las barras son cualitativas',
      controles: [
        { k: 'f', label: 'Fármaco', val: 'nora', ops: [['nora', 'Norepinefrina'], ['adre', 'Epinefrina'], ['dopa', 'Dopamina'], ['dobu', 'Dobutamina'], ['feni', 'Fenilefrina'], ['vaso', 'Vasopresina'], ['mil', 'Milrinona']] },
        { k: 'p', label: 'Tipo de choque', val: 'sep', ops: [['sep', 'Séptico'], ['car', 'Cardiogénico'], ['hem', 'Hemorrágico']] }
      ],
      presets: [['Séptico, primer fármaco', { f: 'nora', p: 'sep' }], ['Séptico, segundo', { f: 'vaso', p: 'sep' }], ['Bomba débil', { f: 'dobu', p: 'car' }], ['Aprieta sin bomba', { f: 'feni', p: 'car' }], ['Sangrando', { f: 'nora', p: 'hem' }]],
      dibuja: s => {
        const V = VASO[s.f], C = CHOQUE[s.p], r = clamp(C.vaso - V.res * 6, 12, 50), bpm = 95 + V.fc * 15, k = .8 + V.gas * .07 - (s.p === 'car' ? .1 : 0), e = encaja(s);
        const fila = (i, l, v) => txt(262, 46 + i * 30, l, 'lec-chico', 'start') + barra(292, 37 + i * 30, 92, v / 3, ['rosa', 'ambar', 'celeste'][i]);
        return `<g class="lec-late" style="--d:${(60 / bpm).toFixed(2)}s;transform-origin:62px 82px"><path class="lec-corazon" transform="translate(62 82) scale(${k.toFixed(2)})" d="M0 42C-52 6 -44 -36 -18 -36C-6 -36 0 -26 0 -20C0 -26 6 -36 18 -36C44 -36 52 6 0 42Z"/></g>` +
          txt(62, 150, 'Gasto', 'lec-chico') + txt(62, 168, flechas(V.gas), 'lec-cap' + (V.gas < 0 ? ' rojo' : '')) +
          `<circle class="lec-vaso" cx="182" cy="82" r="${r}" stroke-width="${(8 + (50 - r) * .22).toFixed(1)}"/>` + [[-.4, -.2], [.35, -.35], [0, .4], [.45, .3], [-.35, .45]].map(([a, b]) => `<ellipse class="lec-hematie" cx="${(182 + a * r).toFixed(1)}" cy="${(82 + b * r).toFixed(1)}" rx="5" ry="3.5"/>`).join('') +
          txt(182, 150, 'Resistencia', 'lec-chico') + txt(182, 168, flechas(V.res), 'lec-cap' + (V.res < 0 ? ' rojo' : '')) +
          (V.otro ? txt(323, 60, 'Actúa en', 'lec-chico') + txt(323, 84, V.otro, 'lec-grande') + txt(323, 104, 'No es adrenérgico', 'lec-chico') : fila(0, 'α1', V.a) + fila(1, 'β1', V.b1) + fila(2, 'β2', V.b2)) +
          txt(323, 150, 'Problema', 'lec-chico') + txt(323, 168, C.falla, 'lec-cap') +
          txt(200, 206, e[1], 'lec-cap' + (e[0] ? '' : ' rojo'));
      },
      lee: s => {
        const V = VASO[s.f], e = encaja(s);
        return {
          t: V.t + ' en choque ' + CHOQUE[s.p].l + ': ' + (s.p === 'hem' ? 'no reemplaza la sangre' : ['mal encaje', 'segunda línea', 'encaja'][e[0]]),
          f: [['Resistencia', flechas(V.res)], ['Gasto', flechas(V.gas)], ['Frecuencia', flechas(V.fc)]],
          n: V.n + ' ' + (s.p === 'hem' ? 'En el choque hemorrágico los vasos ya están apretados: lo que falta es sangre. Un vasopresor solo compra minutos.' : e[1] + '.')
        };
      },
      quiz: [
        ['Choque séptico con norepinefrina en aumento y presión media de 58. ¿Qué agregas?', ['Vasopresina', 'Dopamina', 'Fenilefrina', 'Milrinona'], 'Actúa por otra vía, V1, y permite no seguir subiendo la norepinefrina.'],
        ['Le das dobutamina y la presión cae. ¿Por qué?', ['Beta 2 abre los vasos', 'Bloquea alfa 1', 'Frena el corazón', 'Causa sangrado'], 'Es un inotrópico que también dilata. Con presión baja va junto a un vasopresor.'],
        ['Fenilefrina en bolo y el pulso baja a 48. ¿Qué pasó?', ['Un reflejo por la subida de presión', 'Un bloqueo del nodo por el fármaco', 'Efecto beta 1', 'Anafilaxia'], 'Es alfa 1 puro: el barorreceptor frena el corazón.']
      ]
    },
    {
      id: 'far-toxindromes', area: 'farmaco', icono: 'fa-skull-crossbones', titulo: 'Toxíndromes: el cuerpo lo dice', gancho: 'Mira pupila, piel e intestino y nombra el tóxico',
      fuente: 'Manual MSD: síndromes tóxicos y antídotos; EB Medicine; UCSF. Dosis: vademécum y algoritmo de organofosforados de la app',
      controles: [{ k: 'x', label: 'Síndrome', val: 'opi', ops: [['opi', 'Opioide'], ['coli', 'Colinérgico'], ['anti', 'Anticolinérgico'], ['simp', 'Simpaticomimético'], ['seda', 'Sedante'], ['sero', 'Serotoninérgico']] }],
      dibuja: s => {
        const T = TOX[s.x], fila = (i, l, v, mal) => txt(214, 34 + i * 27, l, 'lec-chico', 'start') + txt(388, 34 + i * 27, v, 'lec-cap' + (mal ? ' rojo' : ''), 'end');
        const ojo = x => `<ellipse class="lec-esclera" cx="${x}" cy="88" rx="20" ry="${s.x === 'opi' || s.x === 'seda' ? 10 : 14}"/><circle class="lec-iris" cx="${x}" cy="88" r="10"/><circle class="lec-pupila" cx="${x}" cy="88" r="${T.pup}"/>`;
        const tripa = 'M216 186q10 -12 20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0';
        return '<ellipse class="lec-cara" cx="100" cy="100" rx="70" ry="84"/>' + (s.x === 'anti' ? '<ellipse class="lec-dolor" cx="60" cy="124" rx="16" ry="10"/><ellipse class="lec-dolor" cx="140" cy="124" rx="16" ry="10"/>' : '') + ojo(70) + ojo(130) +
          '<path class="lec-ceja" d="M52 64q18 -8 36 0M112 64q18 -8 36 0"/><path class="lec-boca" d="' + (s.x === 'coli' ? 'M82 146q18 10 36 0' : 'M82 148H118') + '"/>' +
          [[44, 46], [156, 52], [100, 30], [38, 104], [162, 112]].slice(0, T.sudor).map(([x, y], i) => `<circle class="lec-agua lec-gota" style="--d:${(1.1 + i * .23).toFixed(2)}s" cx="${x}" cy="${y}" r="4.5"/>`).join('') +
          (s.x === 'coli' ? '<circle class="lec-agua lec-gota" style="--d:.9s" cx="112" cy="154" r="5"/><circle class="lec-agua lec-gota" style="--d:1.2s" cx="66" cy="106" r="4"/>' : '') +
          `<circle class="lec-f-sangre lec-late" style="--d:${(60 / T.fc).toFixed(2)}s;transform-origin:200px 57px" cx="200" cy="57" r="6"/>` +
          fila(0, 'Pupila', T.pup <= 2 ? 'Puntiforme' : T.pup >= 7 ? 'Grande' : 'Normal', T.pup !== 4) + fila(1, 'Pulso', T.fc + ' por min', T.fc < 60 || T.fc > 100) + fila(2, 'Respiración', T.fr + ' por min', T.fr < 12 || T.fr > 20) + fila(3, 'Temperatura', T.temp, T.temp !== 'Normal') + fila(4, 'Piel', T.piel, T.piel !== 'Normal') + fila(5, 'Intestino', ['Callado', 'Lento', 'Activo', 'Muy activo'][T.int], T.int !== 2) +
          `<path class="lec-tubo" d="${tripa}"/><path class="lec-flujo ${T.int ? 'ambar' : 'lento'}" style="animation-duration:${[9, 4, 1.6, .6][T.int]}s" d="${tripa}"/>` +
          txt(200, 218, T.rasgo, 'lec-cap');
      },
      lee: s => ({ t: 'Toxíndrome ' + TOX[s.x].t.toLowerCase(), f: TOX[s.x].f, n: TOX[s.x].n + ' En todo paciente alterado mide la glucosa. Las cifras del dibujo son de ejemplo.' }),
      quiz: [
        ['Agitado, pupilas grandes, 39 °C, piel seca y sin ruidos intestinales.', ['Anticolinérgico', 'Simpaticomimético', 'Colinérgico', 'Opioide'], 'La piel seca y el intestino callado lo separan del simpaticomimético, que suda.'],
        ['Fumigador con miosis, salivación y estertores. Ya diste atropina. ¿Cuándo dejas de duplicar?', ['Cuando el pecho esté limpio', 'Cuando la pupila crezca', 'Cuando deje de sudar', 'Tras tres dosis'], 'Pecho sin secreciones, FC mayor de 80 y PAS mayor de 80. La pupila no es la meta.'],
        ['Toma sertralina, le dieron tramadol y tiene clonus en las piernas.', ['Síndrome serotoninérgico', 'Abstinencia', 'Anticolinérgico', 'Sedante'], 'Suspende los dos, da benzodiacepina y enfría si hay fiebre.']
      ]
    },
    {
      id: 'far-paracetamol', area: 'farmaco', icono: 'fa-clock', titulo: 'Paracetamol: hora y nivel', gancho: 'Pon el punto en el nomograma y decide el antídoto',
      fuente: 'Manual MSD y StatPearls: intoxicación por paracetamol; consenso EE. UU. y Canadá 2023 (resúmenes)',
      controles: [
        { k: 'h', label: 'Horas desde la toma', min: 1, max: 24, step: .5, val: 6, u: 'h', d: 1 }, { k: 'c', label: 'Nivel en sangre', min: 5, max: 500, step: 5, val: 180, u: 'mcg/mL' },
        { k: 'r', label: 'Cómo lo tomó', val: 'una', ops: [['una', 'Una vez, hora conocida'], ['rep', 'Repetido más de 24 h']] }
      ],
      presets: [['Muy temprano', { h: 2, c: 200, r: 'una' }], ['Sobre la línea', { h: 6, c: 180, r: 'una' }], ['Bajo la línea', { h: 10, c: 30, r: 'una' }], ['Llegó tarde', { h: 16, c: 60, r: 'una' }], ['Dosis repetidas', { h: 12, c: 40, r: 'rep' }]],
      dibuja: s => {
        const X = h => 44 + h * 14, Y = c => 172 - Math.log(c / 2) / Math.log(300) * 140, e = para(s), rep = s.r === 'rep', yA = Y(150).toFixed(1), yB = Y(lineaP(24)).toFixed(1);
        return [5, 20, 50, 150, 500].map(c => `<path class="lec-marca" d="M44 ${Y(c).toFixed(1)}H380"/>` + txt(38, (Y(c) + 4).toFixed(1), c, 'lec-chico', 'end')).join('') + ejes(44, 380, 30, 172, [0, 4, 8, 12, 16, 20, 24], X, 'Horas desde la toma') +
          (rep ? txt(240, 60, 'El nomograma no aplica', 'lec-cap rojo') : '<rect class="lec-tubo-f" fill-opacity=".7" x="45" y="30" width="55" height="141"/>' + txt(72, 48, 'Aún no', 'lec-chico') + txt(72, 62, 'sirve', 'lec-chico') + `<path class="lec-peligro" d="M${X(4)} 32V${yA}L${X(24)} ${yB}V32Z"/><path class="lec-linea rojo grueso" d="M${X(4)} ${yA}L${X(24)} ${yB}"/>` + txt(374, 48, 'Dar acetilcisteína', 'lec-chico rojo', 'end')) +
          (rep ? '' : `<path class="lec-cota ambar" stroke-dasharray="4 4" d="M${X(8)} 32V172"/>` + txt(X(8) + 5, 166, 'Meta: antes de 8 h', 'lec-chico fuera', 'start')) +
          `<circle class="lec-punto ${e === 'trata' ? 'rojo' : e === 'no' ? 'verde' : 'ambar'}" cx="${X(s.h)}" cy="${Y(s.c).toFixed(1)}" r="7">${anima('r', '6;9;6', 1.2)}</circle>` +
          txt(209, 20, { trata: 'Da acetilcisteína', no: 'Bajo la línea', pronto: 'Repite a las 4 horas', enzimas: 'Decide con las transaminasas' }[e], 'lec-cap' + (e === 'trata' ? ' rojo' : ''));
      },
      lee: s => {
        const e = para(s), L = lineaP(s.h), f = s.r === 'rep' ? [['Tratar si', 'nivel > 20 o transaminasas alteradas'], ['Nivel', s.c + ' mcg/mL']] : [['Línea a esa hora', s.h < 4 ? 'No aplica antes de 4 h' : coma(L, L < 10 ? 1 : 0) + ' mcg/mL'], ['Nivel', s.c + ' mcg/mL']];
        const fin = ' Al terminar no pares solo por la hora: paracetamol menor de 10, INR menor de 2, transaminasas en descenso y paciente bien.';
        if (e === 'pronto') return { t: 'Muy temprano para decidir', f, n: 'Antes de 4 horas todavía se está absorbiendo. Repite el nivel a las 4 horas. Si llega pronto y con la vía aérea protegida, considera carbón activado. Pregunta por otros tóxicos y por el riesgo suicida.' };
        if (e === 'enzimas') return { t: 'Repetido: mira el hígado', f, n: 'Con dosis repetidas la línea no sirve. Si las transaminasas están alteradas, trata aunque el nivel sea bajo. Pregunta por antigripales que también lo contienen.' };
        if (e === 'trata') return { t: s.r === 'rep' ? 'Repetido y con nivel alto: trata' : s.h > 8 ? 'Trata ya, aunque sea tarde' : 'Sobre la línea: trata', f, n: (s.r === 'rep' ? 'Con dosis repetidas no se usa la línea. ' : s.h > 8 ? 'Después de 8 horas protege menos, pero sigue sirviendo. ' : 'Antes de 8 horas protege casi por completo. ') + 'Usa el protocolo de acetilcisteína de tu hospital. Si el resultado va a llegar después de las 8 horas, empieza sin esperarlo.' + fin };
        return { t: 'Bajo la línea: no necesita antídoto', f, n: 'Solo vale si estás seguro de la hora y fue una sola toma. Con liberación prolongada, o con fármacos que frenan el estómago, repite el nivel. Si la hora es dudosa, usa la más temprana posible o trata.' };
      },
      quiz: [
        ['Tomó 15 g hace 2 horas. ¿Cuándo tomas el nivel?', ['A las 4 horas de la toma', 'Ya, y decides con ese', 'A las 24 horas', 'No hace falta'], 'Antes de 4 horas el nivel no representa el pico.'],
        ['Llega a las 9 horas de una toma grande; el laboratorio demora 3 horas. ¿Qué haces?', ['Empezar acetilcisteína ya', 'Esperar el nivel', 'Lavado gástrico', 'Observar'], 'Pasadas 8 horas cada hora cuenta. Si el nivel sale bajo la línea, se suspende.'],
        ['Tomó 6 g al día durante 4 días por dolor de muela. ¿Sirve el nomograma?', ['No: decide con nivel y transaminasas', 'Sí, a las 4 horas', 'Sí, a las 24 horas', 'Solo en niños'], 'La línea es para una sola toma con hora conocida.']
      ]
    },
    {
      id: 'far-antibioticos', area: 'farmaco', icono: 'fa-bacteria', titulo: 'Antibióticos: dónde pegan', gancho: 'Dispara a la pared, al ribosoma o al ADN',
      fuente: 'StatPearls: Antibiotics; revisiones de mecanismos. Cobertura general: manda el antibiograma local',
      controles: [
        { k: 'x', label: 'Antibiótico', val: 'beta', ops: [['beta', 'Betalactámico'], ['vanco', 'Vancomicina'], ['amino', 'Aminoglucósido'], ['tetra', 'Doxiciclina'], ['macro', 'Macrólido'], ['clinda', 'Clindamicina'], ['quino', 'Quinolona'], ['tmp', 'Trimetoprim sulfa'], ['metro', 'Metronidazol']] },
        { k: 'g', label: 'Bacteria', val: 'pos', ops: [['pos', 'Coco grampositivo'], ['neg', 'Enterobacteria'], ['ati', 'Mycoplasma'], ['ana', 'Anaerobio']] }
      ],
      presets: [['Pared gruesa', { x: 'beta', g: 'pos' }], ['Muy grande para entrar', { x: 'vanco', g: 'neg' }], ['Sin pared', { x: 'beta', g: 'ati' }], ['Sin oxígeno', { x: 'metro', g: 'ana' }]],
      dibuja: s => {
        const A = ABX[s.x], c = cubre(s), no = c === 'N', on = k => A.d === k && !no ? ' on' : '', neg = s.g === 'neg' || s.g === 'ana';
        const [x1, y1] = no ? [84, 112] : { pared: [122, 112], '30S': [192, 86], '50S': [192, 72], ADN: [234, 112], folato: [168, 147] }[A.d];
        const ribo = (x, y) => `<ellipse class="lec-ribo${on('50S')}" cx="${x}" cy="${y - 7}" rx="14" ry="10"/><ellipse class="lec-ribo b${on('30S')}" cx="${x}" cy="${y + 5}" rx="16" ry="6"/>`;
        const viaje = (atr, a, b, d) => `<animate attributeName="${atr}" values="${a};${b};${b}" keyTimes="0;.7;1" dur="1.8s" begin="${d}s" repeatCount="indefinite"/>`;
        return (neg ? '<rect class="lec-membrana externa" x="108" y="32" width="276" height="160" rx="80"/>' : '') +
          (s.g === 'ati' ? '' : `<rect class="lec-pared-b${on('pared')}" stroke-width="${s.g === 'pos' ? 13 : 5}" x="122" y="46" width="248" height="132" rx="66"/>`) +
          '<rect class="lec-membrana" x="134" y="58" width="224" height="108" rx="54"/>' +
          `<path class="lec-adn${on('ADN')}" d="M236 112c8 -26 30 -26 38 0s30 26 38 0s-6 -30 -20 -18s-24 40 -40 34s-18 -8 -16 -16Z"/>` + txt(284, 152, 'ADN', 'lec-chico') + ribo(206, 80) + ribo(248, 74) + txt(300, 78, 'Ribosoma', 'lec-chico') +
          `<rect class="lec-folato${on('folato')}" x="170" y="138" width="60" height="18" rx="9"/>` + txt(200, 151, 'Folato', 'lec-tinta') +
          ['0', '-.6', '-1.2'].map(d => `<circle class="lec-f-ambar" r="6" cx="24" cy="112">${viaje('cx', 24, x1, d)}${viaje('cy', 112, y1, d)}</circle>`).join('') +
          (no ? '<path class="lec-equis" d="M86 78l16 16m0 -16l-16 16"/>' : '') + txt(50, 146, { pared: 'A la pared', '30S': 'Al 30S', '50S': 'Al 50S', ADN: 'Al ADN', folato: 'Al folato' }[A.d], 'lec-chico fuera') +
          txt(246, 20, { pos: 'Pared gruesa', neg: 'Pared delgada y membrana externa', ati: 'Sin pared', ana: 'Vive sin oxígeno' }[s.g], 'lec-chico') + txt(200, 218, { S: 'Suele servir', V: 'Depende de la especie y la resistencia', N: 'Aquí no sirve' }[c], 'lec-cap' + (no ? ' rojo' : ''));
      },
      lee: s => {
        const A = ABX[s.x], c = cubre(s);
        return { t: A.t + ': ' + { S: 'suele cubrir', V: 'cobertura variable', N: 'no cubre' }[c], f: [['Sitio', { pared: 'Pared', '30S': 'Ribosoma 30S', '50S': 'Ribosoma 50S', ADN: 'ADN', folato: 'Folato' }[A.d]], ['Ejemplos', A.ej], ['Ojo con', A.ojo]], n: A.n + ' ' + (PORQUE[s.x + '-' + s.g] ? PORQUE[s.x + '-' + s.g] + ' ' : '') + 'El mecanismo no garantiza que funcione: revisa cultivo, sitio de la infección y resistencia local.' };
      },
      quiz: [
        ['Neumonía por Mycoplasma que no mejora con amoxicilina. ¿Por qué?', ['No tiene pared celular', 'Produce betalactamasa', 'Vive sin oxígeno', 'La dosis fue baja'], 'Sirven un macrólido o doxiciclina.'],
        ['¿Por qué la vancomicina no sirve contra E. coli?', ['No cruza la membrana externa', 'E. coli no tiene pared', 'Necesita oxígeno', 'E. coli la destruye'], 'La molécula es muy grande para los poros del gramnegativo.'],
        ['Absceso con anaerobios. ¿Cuál no aporta nada contra ellos?', ['Gentamicina', 'Metronidazol', 'Piperacilina tazobactam', 'Meropenem'], 'El aminoglucósido necesita oxígeno para entrar. Y un absceso se drena.']
      ]
    },
    {
      id: 'far-pkpd', area: 'farmaco', icono: 'fa-stopwatch', titulo: 'Antibióticos: tiempo, pico o área', gancho: 'Reparte la misma dosis de tres formas',
      fuente: 'Rev Med Clin Condes 2016 y revisiones de PK/PD. Concentraciones de ejemplo, no para calcular dosis',
      controles: [
        { k: 'p', label: 'Cómo mata', val: 'tiempo', ops: [['tiempo', 'Tiempo: betalactámico'], ['pico', 'Pico: aminoglucósido'], ['auc', 'Área: vancomicina']] },
        { k: 'e', label: 'La misma dosis diaria', val: 'tres', ops: [['una', 'Una al día'], ['tres', 'En tres'], ['ext', 'En tres, de 4 h cada una']] },
        { k: 'm', label: 'CMI de la bacteria', min: .5, max: 16, step: .5, val: 4, u: 'mg/L', d: 1 }
      ],
      presets: [['Betalactámico una vez', { p: 'tiempo', e: 'una', m: 8 }], ['Bacteria difícil', { p: 'tiempo', e: 'tres', m: 16 }], ['Infusión extendida', { p: 'tiempo', e: 'ext', m: 16 }], ['Aminoglucósido una vez', { p: 'pico', e: 'una', m: 2 }], ['Vancomicina, CMI 2', { p: 'auc', e: 'tres', m: 2 }]],
      dibuja: s => {
        const N = nivel(s), max = Math.max(N.fin, s.m) * 1.12, X = h => 34 + h * 14.4, Y = c => 172 - c / max * 136, f = x => Y(N.C((x - 34) / 14.4)), d = curva(f, 34, 379.6, 480), yM = Y(s.m);
        return (s.p === 'auc' ? `<path class="lec-area-ins" d="${d}L379.6 172L34 172Z"/>` : '') + ejes(34, 384, 32, 172, [0, 4, 8, 12, 16, 20, 24], X, 'Horas') + `<path class="lec-linea azul" d="${d}"/>` +
          `<path class="lec-cota rojo" stroke-dasharray="5 4" d="M34 ${yM.toFixed(1)}H384"/>` + txt(382, (yM < 48 ? yM + 14 : yM - 5).toFixed(1), 'CMI', 'lec-chico rojo', 'end') +
          (s.p === 'pico' ? `<circle class="lec-punto ambar" cx="${X(s.e === 'ext' ? 4 : .5)}" cy="${Y(N.fin).toFixed(1)}" r="6">${anima('r', '5;9;5', 1.2)}</circle>` : '') +
          (s.p === 'tiempo' ? barra(60, 26, 298, N.sobre / 100, N.ok ? 'verde' : 'rojo', 6) : '') +
          txt(209, 18, s.p === 'tiempo' ? N.sobre + ' % del tiempo sobre la CMI' : s.p === 'pico' ? 'Pico de ' + coma(N.pico) + ' veces la CMI' : 'ABC/CMI de ' + Math.round(N.auc), 'lec-cap' + (N.ok ? '' : ' rojo'));
      },
      lee: s => {
        const N = nivel(s);
        return {
          t: N.ok ? 'Alcanza la meta' : N.alto ? 'Más área de la necesaria: riesgo renal' : s.p === 'auc' ? 'No llega: cambia de antibiótico' : 'Se queda corto',
          f: [['Lo que importa', N.P.t], ['Meta', N.P.meta], ['Logras', s.p === 'tiempo' ? N.sobre + ' %' : s.p === 'pico' ? coma(N.pico) + ' veces' : String(Math.round(N.auc))]],
          n: { tiempo: 'Al betalactámico no le sirve un pico enorme: le sirve quedarse. Por eso se da varias veces al día, y en infecciones graves puede pasarse en 3 a 4 horas. La meta exacta cambia con la clase; el carbapenémico pide cerca del 40 %.', pico: 'Mata más mientras más alto llega, y sigue frenando a la bacteria un rato después. Una dosis al día da mejor pico y deja descansar al riñón. En endocarditis, embarazo y falla renal grave el esquema cambia.', auc: 'Importa el total del día: repartirla distinto no cambia el área. Por encima de 600 con CMI de 1 sube el daño renal, así que con CMI de 2 no se fuerza la dosis. Ajusta con niveles.' }[s.p]
        };
      },
      quiz: [
        ['Pseudomonas con CMI alta y piperacilina tazobactam. ¿Qué mejora el efecto sin subir la dosis?', ['Pasarla en infusión de 4 horas', 'Darla una vez al día', 'Pasarla en bolo rápido', 'Darla cada dos días'], 'Aumenta el tiempo sobre la CMI.'],
        ['¿Por qué la gentamicina suele darse una vez al día?', ['Mejor pico y menos daño renal', 'Tiene vida media de 24 horas', 'Para no canalizar', 'Porque mata por tiempo'], 'Mata por concentración y tiene efecto residual.'],
        ['SARM en sangre con CMI de vancomicina de 2. ¿Qué piensas?', ['Buscar otra opción, como daptomicina', 'Subir hasta un ABC de 1.200', 'Darla una vez al día', 'Esperar'], 'Para llegar a 400 habría que dar dosis tóxicas. En neumonía la daptomicina no sirve.']
      ]
    },
    {
      id: 'far-interacciones', area: 'farmaco', icono: 'fa-arrows-rotate', titulo: 'Warfarina y sus interacciones', gancho: 'Agrega un fármaco y sigue el INR día a día',
      fuente: 'UC San Diego y U. de Washington: anticoagulación. INR de ejemplo: enseña dirección y velocidad, no predice a tu paciente',
      controles: [
        { k: 'x', label: 'Fármaco que agregas', val: 'metro', ops: [['metro', 'Metronidazol'], ['sulfa', 'Trimetoprim sulfa'], ['fluco', 'Fluconazol'], ['amio', 'Amiodarona'], ['rifa', 'Rifampicina'], ['carba', 'Carbamazepina']] },
        { k: 'd', label: 'Días juntos', min: 0, max: 42, step: 1, val: 7, u: 'días' }, { k: 'a', label: 'Ajustaste la warfarina', val: 'no', ops: siNo }
      ],
      presets: [['Metronidazol', { x: 'metro', d: 7, a: 'no' }], ['Amiodarona, semana 1', { x: 'amio', d: 7, a: 'no' }], ['Amiodarona, semana 6', { x: 'amio', d: 42, a: 'no' }], ['Rifampicina', { x: 'rifa', d: 21, a: 'no' }]],
      auto: 'd',
      dibuja: s => {
        const I = INTER[s.x], frena = I.inr > 2.5, v = inr(s), X = d => 190 + d * 4.6, Y = i => 172 - i / 6 * 138, on = Math.round(5 + (frena ? -4 : 4) * (1 - Math.exp(-s.d / I.tau)));
        return txt(82, 22, 'Enzimas del hígado', 'lec-chico') + Array.from({ length: 9 }, (_, i) => `<path class="lec-enzima${i < on ? '' : ' off'}" d="M${43 + (i % 3) * 40} ${41 + Math.floor(i / 3) * 27}a11 11 0 1 0 0 14l-9 -7Z"/>`).join('') +
          txt(82, 136, 'Warfarina activa', 'lec-chico') + '<rect class="lec-tubo-f" x="14" y="146" width="136" height="34" rx="17"/>' + Array.from({ length: Math.min(Math.round(v * 3.2), 18) }, (_, i) => `<circle class="lec-f-rosa" cx="${28 + (i % 9) * 13.5}" cy="${157 + Math.floor(i / 9) * 13}" r="4"/>`).join('') +
          txt(82, 204, frena ? 'Frena la enzima' : 'Fabrica más enzima', 'lec-cap' + (frena ? ' rojo' : '')) +
          `<rect class="lec-zona-ok" x="190" y="${Y(3).toFixed(1)}" width="194" height="${(Y(2) - Y(3)).toFixed(1)}"/>` + ejes(190, 384, 34, 172, [0, 14, 28, 42], X, 'Días') + [2, 3].map(i => txt(184, (Y(i) + 4).toFixed(1), i, 'lec-chico', 'end')).join('') +
          `<path class="lec-linea ${v > 3 || v < 2 ? 'rojo' : 'verde'}" d="${curva(x => Y(inr(s, (x - 190) / 4.6)), 190, 383, 80)}"/><circle class="lec-punto ambar" cx="${X(s.d).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="6"/>` + txt(287, 24, 'INR ' + coma(v), 'lec-medio');
      },
      lee: s => {
        const I = INTER[s.x], v = inr(s), frena = I.inr > 2.5;
        return {
          t: v > 3 ? 'INR alto: riesgo de sangrado' : v < 2 ? 'INR bajo: riesgo de trombosis' : s.d < 3 && s.a === 'no' ? 'Todavía no se nota' : 'INR en meta',
          f: [['Ajuste de warfarina', I.dosis], ['Controla el INR', I.cuando]],
          n: (frena ? 'Frenar una enzima es rápido: el INR cambia en días. ' : 'Fabricar más enzima toma una o dos semanas, y tarda otro tanto en irse al suspender: si no bajas la warfarina, el INR se dispara. ') + (s.x === 'amio' ? 'La amiodarona es la excepción: se acumula y sigue subiendo el INR durante semanas. ' : '') + 'Si puedes, elige otro fármaco. Pregunta siempre por antibióticos, antifúngicos, antiepilépticos y productos naturales como la hierba de San Juan.'
        };
      },
      quiz: [
        ['Usa warfarina y necesita trimetoprim sulfa. ¿Cuándo repites el INR?', ['A los 3 a 5 días', 'Al mes', 'No hace falta', 'A los 3 meses'], 'La inhibición es rápida. Mejor aún: usa otro antibiótico.'],
        ['Terminó rifampicina y sigue con la dosis alta de warfarina. ¿Qué temes?', ['Sangrado en las semanas siguientes', 'Trombosis', 'Nada', 'Falla renal'], 'La enzima extra desaparece poco a poco y el INR sube.'],
        ['Una semana con amiodarona e INR de 2,9. ¿Qué haces?', ['Seguir controlando cada semana', 'Dar por estable la dosis', 'Suspender la warfarina', 'Dar vitamina K'], 'El efecto máximo llega entre 6 y 8 semanas.']
      ]
    }
  );
})();
