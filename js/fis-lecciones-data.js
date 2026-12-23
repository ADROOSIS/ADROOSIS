/* =========================================================
   ADROOSIS | Fisiología: ejes hormonales, lecciones animadas (contenido)
   Mismo formato que js/estudio-lecciones-data.js, que debe cargar antes.
   Revisión: tools/check-lecciones.js
   ========================================================= */
(function () {
  'use strict';

  const { clamp, txt, coma, curva, anima } = window.ESTUDIO_LEC_UTIL;
  const siNo = [['no', 'No'], ['si', 'Sí']];

  /* Nivel de una hormona: v de −1 (muy bajo) a 1 (muy alto); la franja verde es lo normal */
  const nivel = (y, nombre, v) => {
    const fuera = Math.abs(v) > .34;
    return txt(272, y - 6, nombre, 'lec-chico', 'start') + txt(388, y - 6, !fuera ? 'Normal' : v > 0 ? 'Alto ↑' : 'Bajo ↓', 'lec-chico' + (fuera ? ' rojo' : ''), 'end') +
      `<rect class="lec-tubo-f" x="272" y="${y}" width="116" height="9" rx="4.5"/><rect class="lec-zona-ok" x="310" y="${y}" width="40" height="9"/><circle class="lec-punto ${fuera ? 'rojo' : 'verde'}" cx="${(330 + 52 * clamp(v, -1, 1)).toFixed(1)}" cy="${y + 4.5}" r="6"/>`;
  };
  /* Orden que baja por el eje: más gruesa y rápida cuanto más hormona hay */
  const orden = (d, f, clase = '') => f < .03 ? `<path class="lec-marca" d="${d}"/>` :
    `<path class="lec-flujo ${clase}" style="stroke-width:${(2 + 4 * clamp(f / 2)).toFixed(1)}px;animation-duration:${(1.6 / clamp(f, .4, 3)).toFixed(2)}s" d="${d}"/>`;
  const equis = (x, y) => `<path class="lec-equis" d="M${x - 9} ${y - 9}l18 18m0 -18l-18 18"/>`;
  const glandula = (x, y, rx, ry, mal, f) => `<ellipse class="lec-organo${mal ? ' mal' : ''}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}">${f > .05 ? anima('rx', `${rx};${(rx + 2 + 2 * clamp(f, 0, 2)).toFixed(1)};${rx}`, 1.6) : ''}</ellipse>`;

  /* ---------- Tiroides: equilibrio entre TSH y T4 libre. Modelo didáctico ---------- */
  const tiro = s => {
    const g = s.g / 100;
    if (s.h === 'si') return { tsh: 1, t4: 1.2 * Math.min(g, 1) * .4 + 1.2 * Math.max(0, g - 1) };
    let t4 = 1.2 * g;
    for (let i = 0; i < 80; i++) { const tsh = 1.8 * Math.exp(-4.6 * (t4 - 1.2)); t4 = (t4 + (g > 1 ? 1.2 * g : 1.2 * g * Math.pow(tsh / 1.8, .2))) / 2; }
    return { tsh: clamp(1.8 * Math.exp(-4.6 * (t4 - 1.2)), .01, 150), t4 };
  };
  const leeTiro = s => {
    const { tsh, t4 } = tiro(s), baja = t4 < .8, alta = t4 > 1.8;
    const f = [['TSH', (tsh < .1 ? 'menos de 0,1' : coma(tsh)) + ' mUI/L'], ['T4 libre', coma(t4) + ' ng/dL'], ['Normal', 'TSH 0,4 a 4; T4 0,8 a 1,8']];
    if (baja && tsh > 4) return { t: 'Hipotiroidismo primario: la glándula no responde', f, n: 'La hipófisis grita y la tiroides no puede. Piensa en Hashimoto, cirugía o yodo radiactivo. Al tratar, repite la TSH a las 6 a 8 semanas: la T4 tarda cerca de una semana en bajar a la mitad y el eje necesita ese tiempo.' };
    if (baja) return { t: 'Hipotiroidismo central: la orden no llega', f, n: 'La T4 está baja y la TSH no sube como debería. Una TSH normal aquí engaña: sin T4 libre no lo ves. Antes de dar levotiroxina revisa el cortisol, porque puede desatar una crisis suprarrenal; si no puedes medirlo, cubre con corticoide. Se controla con T4 libre, no con TSH.' };
    if (tsh > 4) return { t: 'Hipotiroidismo subclínico', f, n: 'La hipófisis ya empuja más y así mantiene la T4 normal. Es el primer dato que cambia. Repite TSH y T4 libre en 2 a 3 meses antes de decidir; muchas veces no hay que tratar, sobre todo en personas mayores. En embarazo las reglas son otras.' };
    if (tsh < .4) return { t: alta ? 'Hipertiroidismo: la glándula va por su cuenta' : 'TSH baja con T4 normal', f, n: alta ? 'La hipófisis se calla y la tiroides sigue. Piensa en Graves, nódulo tóxico, tiroiditis o exceso de levotiroxina. Fiebre, taquicardia y confusión: piensa en tormenta tiroidea.' : 'Puede ser hipertiroidismo subclínico o solo por T3: pide T3. También baja con corticoides, dopamina, enfermedad grave y primer trimestre del embarazo. Repítela antes de tratar.' };
    return { t: 'Eje en equilibrio', f, n: 'La T4 frena a la hipófisis. Un cambio pequeño de T4 mueve mucho la TSH, por eso la TSH es la primera prueba. Usa siempre los rangos de tu laboratorio.' };
  };

  /* ---------- Cortisol: [cortisol, ACTH, potasio] como niveles; r = cuánto sube con el estrés ---------- */
  const COR = {
    normal: { c: 0, a: 0, k: 0, r: 1, t: 'Eje normal', f: [['Cortisol', 'Pico en la mañana'], ['ACTH', 'Se frena con el cortisol']], n: 'El cortisol es más alto al despertar y más bajo a medianoche. Por eso un cortisol tomado a cualquier hora rara vez sirve para el diagnóstico.' },
    addison: { c: -.9, a: .95, k: .8, mal: 'sup', t: 'Falla la suprarrenal (Addison)', f: [['Cortisol', 'Bajo'], ['ACTH', 'Alta: oscurece la piel'], ['Falta aldosterona', 'Sodio bajo, potasio alto']], n: 'Busca pliegues y encías oscuros, vómito, pérdida de peso y ganas de sal. Un cortisol de la mañana menor de 5 µg/dL con ACTH de más del doble del límite lo apoya; se confirma con la prueba de ACTH. Necesita hidrocortisona y fludrocortisona.' },
    hipof: { c: -.8, a: -.8, k: 0, mal: 'hip', t: 'Falla la hipófisis', f: [['Cortisol', 'Bajo'], ['ACTH', 'Baja o normal'], ['Potasio', 'Normal']], n: 'La aldosterona depende de la renina, no de la ACTH: por eso el potasio no sube y la piel no se oscurece. Un cortisol de la mañana menor de 3 µg/dL lo apoya; entre 3 y 15 pide la prueba de ACTH. Busca otras hormonas hipofisarias bajas, cefalea y campo visual.' },
    pasti: { c: -.8, a: -.9, k: 0, mal: 'sup', ext: true, t: 'Corticoide por meses: eje dormido', f: [['Cortisol propio', 'Bajo'], ['ACTH', 'Frenada'], ['Riesgo', 'Más de 3 a 4 semanas con dosis por encima de 4 a 6 mg de prednisona']], n: 'La pastilla frena a la hipófisis y la suprarrenal se encoge. Si se suspende de golpe, o hay cirugía o infección, falta cortisol. Baja la dosis poco a poco. Cuentan también los inhalados, las cremas y las infiltraciones.' },
    cushh: { c: .9, a: .6, k: -.2, mal: 'hip', t: 'Tumor de hipófisis (enfermedad de Cushing)', f: [['Cortisol', 'Alto, también de noche'], ['ACTH', 'Normal o alta'], ['Entre las causas propias', 'La más común']], n: 'Si la ACTH está muy alta y el potasio bajo, piensa en un tumor que la produce fuera de la hipófisis, como uno de pulmón. Estrías anchas y violáceas, debilidad de muslos y moretones orientan más que la obesidad.' },
    cushs: { c: .9, a: -.9, k: -.2, mal: 'sup', t: 'Tumor suprarrenal', f: [['Cortisol', 'Alto'], ['ACTH', 'Suprimida'], ['Siguiente paso', 'Imagen de las suprarrenales']], n: 'La glándula manda sola y la hipófisis se calla. Antes de buscar tumores pregunta por corticoides: son la causa más común de Cushing, y ahí el cortisol propio está bajo.' }
  };
  const cortisol = s => { const C = COR[s.x], e = s.e === 'si'; return { C, e, c: clamp(C.c + (e && C.r ? .8 : 0), -1, 1), a: clamp(C.a + (e && C.r ? .7 : 0), -1, 1), crisis: e && C.c < 0 }; };

  /* ---------- Glucosa: hormonas según la glucemia ---------- */
  const rampa = (g, a, b) => clamp((g - a) / (b - a));
  const azucar = s => {
    const g = s.g, dm = s.x === 'dm';
    return { ins: dm ? 0 : clamp(.12 * rampa(g, 70, 84) + .88 * rampa(g, 84, 180)), glu: dm ? (g < 70 ? .12 : .35 + .25 * rampa(g, 120, 300)) : clamp(1 - rampa(g, 55, 100) * .92), adr: 1 - rampa(g, 45, 69) };
  };
  const leeAzucar = s => {
    const A = azucar(s), dm = s.x === 'dm', g = s.g, p = v => Math.round(100 * v) + ' %';
    const f = [['Insulina', p(A.ins)], ['Glucagón', p(A.glu)], ['Adrenalina', p(A.adr)]];
    if (g < 54) return { t: 'Hipoglucemia seria: al cerebro le falta azúcar', f, n: 'Confusión, visión borrosa, convulsión o coma. Si está despierto, 15 g de azúcar por boca y repite el control a los 15 minutos; si sigue baja, otra dosis. Si no puede tragar, dextrosa por vena o glucagón. ' + (dm ? 'En diabetes tipo 1 el glucagón ya no responde y los episodios repetidos borran los síntomas de aviso.' : 'El glucagón no sirve bien si el hígado está sin reservas: ayuno largo, desnutrición o alcohol.') };
    if (g < 70) return { t: dm ? 'Baja y con poca defensa' : 'Suenan las alarmas', f, n: dm ? 'La insulina inyectada no se apaga sola y el glucagón casi no responde. Queda la adrenalina: sudor, temblor y palpitaciones. Un betabloqueador puede esconder esas señales; el sudor se conserva.' : 'Primero se apaga la insulina, cerca de 80 mg/dL. Después suben el glucagón y la adrenalina, entre 65 y 70. Los síntomas llegan entre 50 y 55. El hígado abre su reserva.' };
    if (g <= 100) return { t: dm ? 'Glucemia normal, pero sin insulina propia' : 'Ayuno: el hígado sostiene la glucosa', f, n: dm ? 'Aunque la glucosa esté bien, no se suspende la insulina basal: sin ella el cuerpo quema grasa y fabrica cetonas.' : 'Poca insulina y algo de glucagón. El hígado suelta glucosa de su glucógeno y, cuando se agota, la fabrica con aminoácidos, lactato y glicerol.' };
    if (dm) return { t: 'Sin insulina: hay azúcar y nadie la usa', f, n: 'El músculo y la grasa tienen la puerta cerrada, y el hígado sigue soltando más glucosa. La grasa se rompe y aparecen cetonas. Cerca de 180 mg/dL, y varía entre personas, el riñón deja pasar glucosa a la orina: sed y mucha orina.' };
    return { t: g > 180 ? 'Muy alta: el páncreas responde al máximo' : 'Después de comer: guarda el azúcar', f, n: 'La insulina abre la puerta del músculo y la grasa y le ordena al hígado guardar. ' + (g > 180 ? 'Si la glucemia sigue así, la insulina ya no alcanza o no hace efecto: piensa en diabetes tipo 2, corticoides o estrés agudo.' : 'El cerebro no necesita insulina para tomar glucosa.') };
  };

  /* ---------- Calcio: niveles de [calcio, fósforo, PTH, calcitriol] ---------- */
  const CAL = {
    normal: { v: [0, 0, 0, 0], t: 'Calcio en equilibrio', f: [['La PTH', 'Sube el calcio y baja el fósforo'], ['El calcitriol', 'Sube los dos']], n: 'Cuando el calcio baja, la PTH saca calcio del hueso, lo retiene en el riñón y activa la vitamina D para absorber más en el intestino.' },
    hpp: { v: [.8, -.6, .85, .5], mal: 'pth', t: 'Hiperparatiroidismo primario', f: [['Calcio', 'Alto'], ['PTH', 'Alta, o normal cuando debería estar baja'], ['Fósforo', 'Bajo o normal']], n: 'Una paratiroides no obedece el freno. Suele encontrarse por casualidad. Pregunta por cálculos, fracturas, estreñimiento y tristeza.' },
    cancer: { v: [.95, -.5, -.9, -.5], tumor: true, t: 'Hipercalcemia por cáncer', f: [['Calcio', 'Alto, sube rápido'], ['PTH', 'Suprimida'], ['Muchas veces', 'El tumor produce PTHrP']], n: 'Con PTH baja, busca cáncer, metástasis o mieloma, exceso de vitamina D o granulomas. Si hay confusión y deshidratación empieza con solución salina, vigilando la sobrecarga en personas mayores o con falla renal.' },
    hipo: { v: [-.85, .7, -.85, -.6], mal: 'pth', t: 'Hipoparatiroidismo', f: [['Calcio', 'Bajo'], ['PTH', 'Baja'], ['Fósforo', 'Alto']], n: 'Lo más común es que siga a una cirugía de tiroides. Hormigueo en la boca y los dedos, calambres, Chvostek, Trousseau y QT largo. Con espasmo, convulsión o QT largo: gluconato de calcio al 10 %, 10 a 20 mL diluidos en 50 a 100 mL de dextrosa al 5 %, por vena en 10 minutos y con monitor.' },
    mg: { v: [-.75, .3, -.6, -.4], mal: 'pth', t: 'Magnesio bajo: la PTH se bloquea', f: [['Calcio', 'Bajo, no mejora con calcio'], ['PTH', 'Baja o normal'], ['Clave', 'Corrige el magnesio']], n: 'Sin magnesio la paratiroides no libera PTH y el hueso no le responde. Piensa en alcohol, diarrea, diuréticos y omeprazol por mucho tiempo.' },
    vitd: { v: [-.5, -.6, .8, -.7], mal: 'int', t: 'Falta de vitamina D', f: [['Calcio', 'Normal o bajo'], ['PTH', 'Alta: compensa'], ['Fósforo', 'Bajo o normal']], n: 'El intestino absorbe poco y la PTH saca calcio del hueso para sostener el de la sangre. Dolor óseo y debilidad en adultos; raquitismo en niños. Mide la 25-hidroxivitamina D.' },
    erc: { v: [-.5, .85, .95, -.9], mal: 'rin', t: 'Enfermedad renal crónica', f: [['Fósforo', 'Alto: no se elimina'], ['Calcitriol', 'Bajo: el riñón no lo activa'], ['PTH', 'Alta']], n: 'Con el fósforo alto y el calcio bajo la paratiroides trabaja sin parar y crece. Si llega a mandar sola, el calcio sube: es el hiperparatiroidismo terciario.' }
  };

  window.ESTUDIO_LECCIONES.push(
    {
      id: 'fis-tiroides', area: 'fisiologia', icono: 'fa-sliders', titulo: 'TSH y T4: quién manda a quién', gancho: 'Apaga la tiroides poco a poco y mira gritar a la hipófisis',
      fuente: 'ATA 2014 y 2017; Endocrine Society 2016: hipopituitarismo; ETA 2013: hipotiroidismo subclínico; AAFP 2017 y 2021. Modelo didáctico: los valores no predicen los de un paciente',
      controles: [{ k: 'g', label: 'Trabajo de la tiroides', min: 0, max: 300, step: 5, val: 100, u: '%' }, { k: 'h', label: 'Hipófisis dañada', val: 'no', ops: siNo }],
      presets: [['Normal', { g: 100, h: 'no' }], ['Empieza a fallar', { g: 70, h: 'no' }], ['Falla la tiroides', { g: 25, h: 'no' }], ['Falla la hipófisis', { g: 100, h: 'si' }], ['Tiroides acelerada', { g: 250, h: 'no' }]],
      dibuja: s => {
        const T = tiro(s), lt = Math.log(T.tsh / 1.26) / Math.log(4 / .4) * .68, vt = (T.t4 - 1.3) / 1.47, fT = clamp(Math.log10(T.tsh / .02) / 2, 0, 2.2), f4 = T.t4 / 1.2;
        return glandula(96, 42, 30, 19, s.h === 'si', fT) + txt(96, 47, 'Hipófisis', 'lec-chico') + orden('M96 66V106', fT) + txt(108, 90, 'TSH', 'lec-chico na', 'start') +
          `<path class="lec-organo${s.g < 75 || s.g > 130 ? ' mal' : ''}" d="M96 128C84 104 52 108 54 136C56 162 84 162 92 142H100C108 162 136 162 138 136C140 108 108 104 96 128Z"/>` + txt(96, 178, 'Tiroides', 'lec-chico') + orden('M96 184V216', f4, 'ambar') + txt(108, 206, 'T4', 'lec-chico fuera', 'start') +
          `<path class="lec-linea rosa" style="stroke-width:${(1 + 2.5 * clamp(f4 / 2)).toFixed(1)}px" d="M144 136H206V42H134"/><path class="lec-cota rojo" d="M132 32v20"/>` + txt(212, 92, 'La T4', 'lec-chico rosa', 'start') + txt(212, 106, 'frena', 'lec-chico rosa', 'start') +
          nivel(62, 'TSH', lt) + txt(330, 94, (T.tsh < .1 ? '<0,1' : coma(T.tsh)) + ' mUI/L', 'lec-medio') + nivel(142, 'T4 libre', vt) + txt(330, 174, coma(T.t4) + ' ng/dL', 'lec-medio');
      },
      lee: leeTiro,
      quiz: [
        ['Cansancio, T4 libre baja y TSH de 1,5. ¿Qué piensas?', ['Hipotiroidismo central', 'Hipotiroidismo primario', 'Tiroides normal', 'Hipertiroidismo'], 'Con la T4 baja la TSH debería estar alta. Si no sube, falla la hipófisis.'],
        ['Iniciaste levotiroxina hace 10 días. ¿Cuándo repites la TSH?', ['A las 6 a 8 semanas del inicio', 'Hoy', 'Mañana', 'En dos años'], 'La T4 tarda cerca de una semana en bajar a la mitad: el equilibrio llega hacia la sexta semana.'],
        ['TSH de 6,5 con T4 libre normal y sin síntomas. ¿Qué haces?', ['Repetir en 2 a 3 meses', 'Levotiroxina en dosis plena', 'Pedir resonancia', 'Dar yodo'], 'Una sola TSH alta puede ser pasajera.']
      ]
    },
    {
      id: 'fis-cortisol', area: 'fisiologia', icono: 'fa-sun', titulo: 'Cortisol: ¿falla arriba o abajo?', gancho: 'Rompe el eje y después ponle una infección encima',
      fuente: 'Endocrine Society 2016: insuficiencia suprarrenal e hipopituitarismo; Society for Endocrinology 2016: crisis; guía ESE/Endocrine Society 2024 de corticoides; Manual MSD: Cushing',
      controles: [{ k: 'x', label: 'Qué pasa', val: 'normal', ops: [['normal', 'Normal'], ['addison', 'Falla suprarrenal'], ['hipof', 'Falla hipofisaria'], ['pasti', 'Corticoide por meses'], ['cushh', 'Tumor de hipófisis'], ['cushs', 'Tumor suprarrenal']] }, { k: 'e', label: 'Infección grave o cirugía', val: 'no', ops: siNo }],
      presets: [['Normal', { x: 'normal', e: 'no' }], ['Addison', { x: 'addison', e: 'no' }], ['Addison con infección', { x: 'addison', e: 'si' }], ['Falla la hipófisis', { x: 'hipof', e: 'no' }], ['Corticoide y cirugía', { x: 'pasti', e: 'si' }], ['Tumor de hipófisis', { x: 'cushh', e: 'no' }], ['Tumor suprarrenal', { x: 'cushs', e: 'no' }]],
      dibuja: s => {
        const { C, c, a, crisis } = cortisol(s), fa = 1 + a, fc = 1 + c;
        return glandula(96, 42, 30, 19, C.mal === 'hip', fa) + txt(96, 47, 'Hipófisis', 'lec-chico') + orden('M96 66V110', fa < .25 ? 0 : fa) + txt(108, 92, 'ACTH', 'lec-chico na', 'start') +
          `<path class="lec-organo${C.mal === 'sup' ? ' mal' : ''}" d="M58 142Q96 ${s.x === 'pasti' ? 118 : 98} 134 142Q114 134 96 142Q78 134 58 142Z"/><ellipse class="lec-rinon" cx="96" cy="164" rx="36" ry="22"/>` + txt(96, 168, 'Suprarrenal', 'lec-chico') + orden('M96 190V218', fc < .25 ? 0 : fc, 'ambar') + txt(108, 210, 'Cortisol', 'lec-chico fuera', 'start') +
          `<path class="lec-linea ${C.ext ? 'ambar grueso' : 'rosa'}" d="M${C.ext ? 206 : 142} 150H206V42H134"/><path class="lec-cota rojo" d="M132 32v20"/>` + (C.ext ? `<rect class="lec-f-blanco" x="190" y="150" width="32" height="15" rx="7.5"/>` + txt(206, 182, 'Pastilla', 'lec-chico fuera') : txt(212, 100, 'Frena', 'lec-chico rosa', 'start')) +
          (C.c < 0 && C.mal === 'sup' && !C.ext ? equis(96, 124) : C.c < 0 && C.mal === 'hip' ? equis(96, 42) : '') +
          nivel(42, C.ext ? 'Cortisol propio' : 'Cortisol', c) + nivel(92, 'ACTH', a) + nivel(142, 'Potasio', C.k) +
          (s.e === 'si' ? txt(330, 190, crisis ? 'Crisis suprarrenal' : C.c > 0 ? 'Ya estaba alto' : 'Responde bien', 'lec-cap' + (crisis ? ' rojo' : '')) + txt(330, 208, crisis ? 'Hidrocortisona ya' : 'al estrés', 'lec-chico') : txt(330, 196, 'En reposo', 'lec-chico'));
      },
      lee: s => {
        const { C, crisis } = cortisol(s);
        return crisis ? { t: 'Crisis suprarrenal: no esperes el laboratorio', f: [['Se ve como', 'Choque que no responde a líquidos'], ['Pista', 'Vómito, dolor abdominal, glucosa baja'], ['Da', 'Hidrocortisona 100 mg IV o IM y solución salina']], n: 'El eje no puede subir el cortisol. Si se puede, toma cortisol y ACTH antes, pero sin retrasar la dosis. Sigue con 200 mg de hidrocortisona en 24 horas. Quien usa corticoides por mucho tiempo necesita dosis de estrés en cirugía, infección grave o si vomita.' } : { t: C.t, f: C.f, n: C.n };
      },
      quiz: [
        ['Piel oscura en pliegues, sodio de 126 y potasio de 5,9. ¿Dónde está el daño?', ['En la suprarrenal', 'En la hipófisis', 'En el hipotálamo', 'En la tiroides'], 'ACTH alta oscurece la piel y la falta de aldosterona sube el potasio.'],
        ['Toma prednisona 20 mg hace un año, vomita hace 2 días y está en choque. ¿Qué no puede faltar?', ['Hidrocortisona IV', 'Levotiroxina', 'Insulina', 'Suspender todo corticoide'], 'Su eje está dormido y no absorbió la pastilla.'],
        ['Cortisol alto y ACTH suprimida. No usa corticoides. ¿Qué pides?', ['Imagen de las suprarrenales', 'Resonancia de hipófisis', 'Ecografía de tiroides', 'Nada más'], 'Si la ACTH está apagada, manda la suprarrenal.']
      ]
    },
    {
      id: 'fis-glucosa', area: 'fisiologia', icono: 'fa-scale-balanced', titulo: 'Insulina contra glucagón', gancho: 'Baja el azúcar y mira en qué orden suenan las alarmas',
      fuente: 'ADA, Standards of Care 2026: hipoglucemia; JCI 1987 y revisiones de Cryer: contrarregulación; J Emerg Med 2012: glucosa y tiamina. Porcentajes de hormona esquemáticos',
      controles: [{ k: 'g', label: 'Glucemia', min: 30, max: 300, step: 2, val: 90, u: 'mg/dL' }, { k: 'x', label: 'Páncreas', val: 'sano', ops: [['sano', 'Sano'], ['dm', 'Diabetes tipo 1']] }],
      presets: [['Ayuno', { g: 90, x: 'sano' }], ['Después de comer', { g: 140, x: 'sano' }], ['Bajando', { g: 66, x: 'sano' }], ['Bajando, tipo 1', { g: 50, x: 'dm' }], ['Alta sin insulina', { g: 280, x: 'dm' }]],
      auto: 'g',
      dibuja: s => {
        const A = azucar(s), X = g => 28 + (g - 30) / 270 * 216, Y = v => 208 - 74 * v, abre = A.ins > .05, suelta = A.glu > .3 || A.adr > .3;
        const h = 12 + 62 * clamp(s.g / 300), lin = (k, c) => `<path class="lec-linea ${c}" d="${curva(x => Y(azucar({ ...s, g: 30 + (x - 28) / 216 * 270 })[k]), 28, 244, 90)}"/><circle class="lec-punto ${c}" cx="${X(s.g).toFixed(1)}" cy="${Y(A[k]).toFixed(1)}" r="5"/>`;
        return `<path class="lec-organo" d="M20 40Q44 18 96 32Q92 62 58 72Q26 72 20 40Z"/>` + txt(56, 50, 'Hígado', 'lec-chico') + `<rect class="lec-tubo-f" x="142" y="20" width="44" height="78" rx="8"/><rect class="lec-f-ambar" x="142" y="${(98 - h).toFixed(1)}" width="44" height="${h.toFixed(1)}" rx="8"/>` + txt(164, 113, 'Sangre', 'lec-chico') + `<rect class="lec-rinon" x="236" y="34" width="66" height="44" rx="12"/>` + txt(269, 60, 'Músculo', 'lec-chico') +
          (suelta ? orden('M98 42H140', 1.2 * Math.max(A.glu, A.adr) + .4, 'ambar') : abre ? orden('M140 42H98', A.ins * 2, '') : '') + txt(118, 32, suelta ? 'Suelta' : 'Guarda', 'lec-chico') + (abre ? orden('M188 56H234', A.ins * 2.2, 'ambar') : equis(212, 56)) + txt(211, 32, abre ? 'Abierta' : 'Cerrada', 'lec-chico' + (abre ? '' : ' rojo')) +
          `<rect class="lec-peligro" x="28" y="134" width="${(X(70) - 28).toFixed(1)}" height="74"/><path class="lec-eje" d="M28 134V208H244"/>` + lin('ins', 'verde') + lin('glu', 'ambar') + lin('adr', 'rojo') + `<path class="lec-cursor" stroke-width="1.5" d="M${X(s.g).toFixed(1)} 130V208"/>` + txt(X(70), 222, '70', 'lec-chico') + txt(X(180), 222, '180', 'lec-chico') +
          txt(352, 44, s.g, 'lec-grande') + txt(352, 62, 'mg/dL', 'lec-chico') + ['verde', 'ambar', 'rojo'].map((c, i) => `<circle class="lec-punto ${c}" cx="264" cy="${144 + i * 26}" r="5"/>` + txt(276, 148 + i * 26, ['Insulina', 'Glucagón', 'Adrenalina'][i], 'lec-chico', 'start') + txt(392, 148 + i * 26, Math.round(100 * A[['ins', 'glu', 'adr'][i]]) + ' %', 'lec-cap', 'end')).join('');
      },
      lee: leeAzucar,
      quiz: [
        ['¿Cuál es la primera defensa cuando la glucosa empieza a bajar?', ['Se apaga la insulina', 'Sube el cortisol', 'Sube la hormona de crecimiento', 'Aparece temblor'], 'Ocurre cerca de 80 mg/dL, antes del glucagón y la adrenalina.'],
        ['Diabetes tipo 1, glucemia de 95 y no va a comer por un examen. ¿Qué pasa con la insulina basal?', ['Se mantiene, con ajuste y control', 'Se suspende', 'Se duplica', 'Se cambia por metformina'], 'Sin insulina aparecen cetonas aunque la glucosa parezca bien.'],
        ['Glucemia de 38, inconsciente, con desnutrición y alcohol. ¿Por qué prefieres dextrosa al glucagón?', ['El hígado no tiene reserva', 'El glucagón baja la glucosa', 'La dextrosa dura más', 'El glucagón necesita insulina'], 'El glucagón solo libera el glucógeno que haya. Da también tiamina, sin retrasar la dextrosa.']
      ]
    },
    {
      id: 'fis-calcio', area: 'fisiologia', icono: 'fa-bone', titulo: 'Calcio: hueso, riñón e intestino', gancho: 'Mira la PTH junto al calcio y sabrás quién falla',
      fuente: 'Society for Endocrinology 2016 y 2019: hipocalcemia e hipercalcemia; JAMA Netw Open 2025: calcio ajustado por albúmina; National Kidney Foundation: PTH. Niveles esquemáticos',
      controles: [{ k: 'x', label: 'Qué pasa', val: 'normal', ops: [['normal', 'Normal'], ['hpp', 'Paratiroides autónoma'], ['cancer', 'Cáncer'], ['hipo', 'Sin paratiroides'], ['mg', 'Magnesio bajo'], ['vitd', 'Sin vitamina D'], ['erc', 'Riñón crónico']] }],
      dibuja: s => {
        const C = CAL[s.x], [ca, , pth, d] = C.v, fp = C.tumor ? 1.9 : 1 + pth, fd = 1 + d, h = 30 + 24 * ca;
        return `<rect class="lec-tubo-f" x="104" y="84" width="58" height="66" rx="10"/><rect class="lec-f-celeste" x="104" y="${(150 - h).toFixed(1)}" width="58" height="${h.toFixed(1)}" rx="8"/>` + txt(133, 166, 'Calcio en sangre', 'lec-chico') +
          [-8, 0, 8].map(x => `<circle class="lec-organo${C.mal === 'pth' ? ' mal' : ''}" cx="${133 + x * 2}" cy="${26 + Math.abs(x) / 2}" r="7"/>`).join('') + txt(166, 30, 'PTH', 'lec-chico na', 'start') + (C.tumor ? `<circle class="lec-organo mal" cx="60" cy="24" r="13"/>` + txt(60, 50, 'Tumor: PTHrP', 'lec-chico rojo') : '') +
          `<g class="lec-hueso"><circle cx="22" cy="92" r="9"/><circle cx="22" cy="108" r="9"/><circle cx="62" cy="92" r="9"/><circle cx="62" cy="108" r="9"/><rect x="22" y="92" width="40" height="16"/></g>` + txt(42, 134, 'Hueso', 'lec-chico') + orden('M74 100H102', fp < .3 ? 0 : fp) +
          `<path class="lec-rinon" d="M214 78C240 74 246 122 216 122C204 122 204 110 212 100C204 92 204 80 214 78Z"/>` + (C.mal === 'rin' ? equis(222, 100) : '') + txt(222, 140, 'Riñón', 'lec-chico') + orden('M202 100H164', C.mal === 'rin' ? 0 : fp < .3 ? 0 : fp) +
          `<path class="lec-linea ${C.mal === 'int' ? 'rojo' : 'rosa'} grueso" d="M58 196q8 -14 16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0"/>` + txt(122, 222, 'Intestino: absorbe con vitamina D', 'lec-chico') + orden('M133 188V170', fd < .45 ? 0 : fd, 'ambar') +
          orden('M133 40V82', C.tumor || fp < .3 ? 0 : fp) + ['Calcio', 'Fósforo', 'PTH', 'Calcitriol'].map((n, i) => nivel(38 + i * 48, n, C.v[i])).join('');
      },
      lee: s => { const C = CAL[s.x]; return { t: C.t, f: C.f, n: C.n + ' Si la albúmina está baja, mide el calcio iónico: la fórmula de corrección (calcio + 0,8 × (4 − albúmina)) se equivoca con frecuencia.' }; },
      quiz: [
        ['Calcio de 13,8 y PTH casi en cero. ¿Qué buscas primero?', ['Cáncer', 'Adenoma de paratiroides', 'Falta de vitamina D', 'Enfermedad renal'], 'Si la PTH está apagada, el calcio lo sube otra cosa.'],
        ['Calcio total de 7,8 con albúmina de 2,5. ¿Qué dice si de verdad está bajo?', ['El calcio iónico', 'El calcio corregido con la fórmula', 'La fosfatasa alcalina', 'Repetir la albúmina'], 'La fórmula daría 9,0, pero falla más justo cuando la albúmina está baja.'],
        ['Calcio bajo que no sube aunque le des calcio. ¿Qué mides?', ['Magnesio', 'Sodio', 'Cloro', 'Amilasa'], 'Sin magnesio la paratiroides no libera PTH.']
      ]
    }
  );
})();
