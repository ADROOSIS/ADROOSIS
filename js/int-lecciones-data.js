/* =========================================================
   ADROOSIS | Medicina interna: lecciones animadas (contenido)
   Mismo formato que js/estudio-lecciones-data.js, que debe cargar antes.
   Revisión: tools/check-lecciones.js
   ========================================================= */
(function () {
  'use strict';

  const { clamp, txt, coma, curva, anima, transforma } = window.ESTUDIO_LEC_UTIL;
  const siNo = [['no', 'No'], ['si', 'Sí']];
  const barra = (x, y, w, k, c, alto = 10) => `<rect class="lec-tubo-f" x="${x}" y="${y}" width="${w}" height="${alto}" rx="5"/><rect class="lec-f-${c}" x="${x}" y="${y}" width="${(clamp(k) * w).toFixed(1)}" height="${alto}" rx="5"/>`;

  /* ---------- Cetoacidosis del adulto ---------- */
  const cad = s => {
    const hay = s.c >= 3 && s.b < 18, resuelta = s.c < .6 && s.b >= 18;
    return {
      hay, resuelta,
      ins: resuelta ? 'Pasa a SC' : s.k < 3.5 ? 'Espera' : s.g < 250 ? '0,05 U/kg/h' : '0,1 U/kg/h',
      pot: resuelta ? 'Según control' : s.k < 3.5 ? '10 mmol/h ya' : s.k < 5 ? '20-30 mmol/L' : 'Aún no',
      dex: resuelta ? 'No' : s.g < 250 ? '5 a 10 %' : 'Aún no',
      grado: s.c > 6 || s.b < 10 ? 'grave' : s.b < 15 ? 'moderada' : 'leve'
    };
  };

  /* ---------- Hiponatremia: tope de corrección en 24 h ---------- */
  const topeNa = r => r === 'si' ? 8 : 10;

  /* ---------- Brecha aniónica: mismos cortes que el módulo Gases Arteriales ---------- */
  const brecha = s => { const ag = s.na - s.cl - s.b, c = ag + 2.5 * (4 - s.alb); return { ag, c, d: s.b < 24 ? (c - 12) / (24 - s.b) : null }; };

  /* ---------- Lesión renal aguda ---------- */
  const kdigo = s => {
    const cr = s.cr >= 3 ? 3 : s.cr >= 2 ? 2 : s.cr >= 1.5 ? 1 : 0;
    const o = (s.o < .3 && s.h >= 24) || (s.o === 0 && s.h >= 12) ? 3 : s.o < .5 && s.h >= 12 ? 2 : s.o < .5 ? 1 : 0;
    return Math.max(cr, o);
  };
  const RINON = {
    pre: { t: 'Prerrenal: le falta riego', f: [['FENa', '< 1 %'], ['FEurea (si usa diurético)', '< 35 %'], ['Sedimento', 'Limpio o cilindros hialinos']], n: 'Vómito, diarrea, sangrado, falla cardíaca o sepsis temprana. El riñón está sano y guarda sodio. Devuelve el volumen si le falta, y suspende AINE, IECA o ARA II mientras tanto. En la falla cardíaca no le falta agua: le falta bomba.' },
    nta: { t: 'Necrosis tubular aguda', f: [['FENa', '> 2 %'], ['FEurea', '> 50 %'], ['Sedimento', 'Cilindros granulosos pardos']], n: 'Isquemia prolongada o tóxicos: aminoglucósidos, contraste, mioglobina. El túbulo muerto ya no recupera el sodio. No mejora con más líquido: evita sobrecargar y quita el tóxico.' },
    gn: { t: 'Glomerulonefritis', f: [['Pista', 'Hematuria, proteinuria, presión alta'], ['Sedimento', 'Cilindros hemáticos, acantocitos'], ['Conducta', 'Nefrología pronto']], n: 'Si la creatinina sube en días con sangre en orina, piensa en una forma rápidamente progresiva: es urgente y a menudo necesita biopsia.' },
    nia: { t: 'Nefritis intersticial', f: [['Pista', 'Fármaco nuevo en días o semanas'], ['Sedimento', 'Leucocitos y cilindros leucocitarios'], ['Conducta', 'Suspende el fármaco']], n: 'Betalactámicos, AINE e inhibidores de bomba de protones son causas típicas. La tríada de fiebre, brote y eosinofilia casi nunca está completa.' },
    post: { t: 'Posrenal: no puede salir', f: [['Pista', 'Próstata, cálculo, tumor pélvico, anuria'], ['Estudio', 'Ecografía: pelvis dilatada'], ['Conducta', 'Sonda vesical o derivación']], n: 'Palpa la vejiga. Para dañar la creatinina suelen obstruirse los dos lados, o el único riñón útil. Tras liberar vigila la diuresis: puede ser enorme.' }
  };

  /* ---------- Choque séptico: modelo de juguete, solo para ver la dirección de los cambios ---------- */
  const pam = s => Math.round(44 + 9 * clamp(s.v / 30) + [0, 11, 20][s.n]);
  const metaPam = ed => ed === 'mayor' ? [60, 65] : [65, 70];

  /* ---------- Ascitis ---------- */
  const ascitis = s => {
    const g = Math.round((s.as - s.aa) * 10) / 10, portal = g >= 1.1;
    return { g, portal, pbe: s.pmn > 250, t: portal ? (s.pr < 2.5 ? 'Hipertensión portal: cirrosis' : 'Hipertensión portal: piensa en el corazón') : s.pr >= 2.5 ? 'Sin hipertensión portal: peritoneo' : 'Sin hipertensión portal: síndrome nefrótico' };
  };

  /* ---------- Anemia ---------- */
  const anemia = s => {
    const fe = s.i === 'si' ? s.f < 100 : s.f < 45;
    if (s.r === 'si') return { k: 'perdida', t: 'La médula responde: sangrado o hemólisis', f: [['Pide', 'LDH, bilirrubina indirecta, haptoglobina, Coombs, extendido'], ['Busca', 'Sangrado reciente']], n: 'Muchos reticulocitos significa que la fábrica funciona y los glóbulos se pierden afuera. Como son grandes, pueden subir el VCM.' };
    if (fe) return { k: 'hierro', t: 'Falta hierro', f: [['Ferritina', s.i === 'si' ? '< 100 con inflamación' : '< 45 sin inflamación'], ['Lo que sigue', 'Encontrar la causa']], n: (s.v >= 80 ? 'El VCM aún no baja: la ferropenia empieza con glóbulos de tamaño normal, o se mezcla con otra causa que los agranda. ' : '') + 'En hombres y en mujeres posmenopáusicas estudia el tubo digestivo. Dar hierro sin buscar el sangrado es dejar el trabajo a medias.' };
    if (s.v < 80) return { k: 'chica', t: 'Microcítica con ferritina no baja', f: [['Piensa en', 'Talasemia o inflamación crónica'], ['Pide', 'Saturación de transferrina, electroforesis de hemoglobina']], n: s.f < 100 ? 'Ferritina entre 45 y 99: es zona gris. Una saturación de transferrina menor del 20 % inclina hacia ferropenia.' : 'Muchos glóbulos rojos y muy pequeños, con anemia leve, sugieren rasgo talasémico.' };
    if (s.v > 100) return { k: 'grande', t: 'Macrocítica', f: [['Pide', 'Vitamina B12, folato, TSH, función hepática, extendido'], ['Pregunta', 'Alcohol, metformina, metotrexato, hidroxiurea']], n: 'Neutrófilos hipersegmentados apuntan a B12 o folato. No des folato solo sin descartar falta de B12: la anemia mejora y el daño neurológico avanza. En personas mayores con otras citopenias piensa en mielodisplasia.' };
    return { k: 'normal', t: 'Normocítica con médula lenta', f: [['Piensa en', 'Inflamación, enfermedad renal, hipotiroidismo'], ['Pide', 'Creatinina, PCR, saturación de transferrina']], n: 'También cabe una mezcla de falta de hierro y de B12: los tamaños se promedian y el ancho de distribución (ADE) sube. Si bajan otras líneas celulares, mira la médula.' };
  };

  /* ---------- Insulinas: inicio, pico y duración en horas (tabla del Manual MSD, valores medios) ---------- */
  const INS = {
    rapida: { t: 'Rápida: lispro, aspart, glulisina', ini: .2, pico: 1, fin: 4, f: ['5 a 15 min', '45 a 75 min', '3 a 5 h'], n: 'Se pone justo antes de comer. Si el paciente no va a comer, no se pone la dosis de la comida.' },
    regular: { t: 'Regular o cristalina', ini: .75, pico: 3, fin: 7, f: ['30 a 60 min', '2 a 4 h', '6 a 8 h'], n: 'Va unos 30 minutos antes de comer. Es la que se usa en infusión IV. Si la repites muy seguido, las colas se suman y llega la hipoglucemia.' },
    nph: { t: 'NPH', ini: 2, pico: 8, fin: 22, f: ['Unas 2 h', '4 a 12 h', '18 a 26 h'], n: 'Tiene pico: la dosis de la noche puede bajar la glucosa de madrugada. Por eso suele repartirse en dos dosis.' },
    glargina: { t: 'Glargina', ini: 3.5, fin: 24, f: ['3 a 4 h', 'Sin pico', '24 h'], n: 'Es basal: cubre el ayuno, no la comida. No la suspendas porque el paciente no coma; ajusta la dosis.' },
    degludec: { t: 'Degludec', ini: 1.5, fin: 60, f: ['1 a 2 h', 'Sin pico', 'Más de 40 h'], n: 'Dura tanto que un cambio de dosis tarda días en verse. No la ajustes a diario.' }
  };
  const efecto = (I, h) => {
    if (h <= I.ini * .5) return 0;
    if (!I.pico) return .42 * clamp((h - I.ini * .5) / I.ini) * clamp((I.fin - h) / 3 + .12);
    const a = I.ini * .5;
    return h < I.pico ? Math.sin(Math.PI / 2 * (h - a) / (I.pico - a)) ** 2 : h < I.fin ? Math.cos(Math.PI / 2 * (h - I.pico) / (I.fin - I.pico)) ** 2 : 0;
  };

  window.ESTUDIO_LECCIONES.push(
    {
      id: 'int-cad', area: 'interna', icono: 'fa-droplet', titulo: 'Cetoacidosis: qué abro y qué cierro', gancho: 'Mueve los laboratorios y mira cambiar las cuatro bolsas',
      fuente: 'Consenso ADA/EASD 2024 de crisis hiperglucémicas en adultos. En niños el manejo es distinto',
      controles: [
        { k: 'g', label: 'Glucosa', min: 80, max: 600, step: 10, val: 480, u: 'mg/dL' }, { k: 'k', label: 'Potasio', min: 2.5, max: 7, step: .1, val: 4.2, u: 'mEq/L', d: 1 },
        { k: 'c', label: 'Cetonas (β-hidroxibutirato)', min: 0, max: 9, step: .1, val: 5.5, u: 'mmol/L', d: 1 }, { k: 'b', label: 'Bicarbonato', min: 4, max: 26, step: 1, val: 11, u: 'mEq/L' }
      ],
      presets: [['Llega', { g: 480, k: 5.6, c: 5.5, b: 11 }], ['Potasio 3,1', { g: 480, k: 3.1, c: 5.5, b: 11 }], ['Glucosa 220', { g: 220, k: 4.1, c: 3.4, b: 14 }], ['Resuelta', { g: 180, k: 4.3, c: .4, b: 19 }], ['Euglucémica', { g: 170, k: 4.4, c: 6.4, b: 9 }]],
      dibuja: s => {
        const Q = cad(s);
        const bolsa = (i, n, v, on, c) => { const x = 50 + i * 100; return `<path class="lec-borde${on ? '' : ' lec-apagado'}" d="M${x - 22} 32h44v44l-10 12h-24l-10 -12Z"/>` + (on ? `<path class="lec-f-${c}" fill-opacity=".85" d="M${x - 19} 46h38v29l-8 10h-22l-8 -10Z"/><circle class="lec-gota lec-f-${c}" cx="${x}" cy="100" r="4"/>` : `<path class="lec-equis" d="M${x - 9} 52l18 18M${x + 9} 52l-18 18"/>`) + txt(x, 22, n, 'lec-chico') + txt(x, 146, v, 'lec-chico' + (on ? ' na' : ' rojo')); };
        const dato = (i, n, v, k, mk, mal) => { const x = 12 + i * 98; return txt(x, 174, n, 'lec-chico', 'start') + txt(x, 214, v, 'lec-chico' + (mal ? ' rojo' : ''), 'start') + barra(x, 182, 82, k, mal ? 'rojo' : 'verde') + `<path class="lec-cota ambar" d="M${x + mk * 82} 179v16"/>`; };
        return bolsa(0, 'Cristaloide', Q.resuelta ? 'Vía oral' : '0,5 a 1 L/h', !Q.resuelta, 'celeste') + bolsa(1, 'Potasio', Q.pot, /mmol/.test(Q.pot), 'rosa') + bolsa(2, 'Insulina IV', Q.ins, /^0/.test(Q.ins), 'verde') + bolsa(3, 'Dextrosa', Q.dex, /%/.test(Q.dex), 'ambar') +
          dato(0, 'Glucosa', s.g + ' mg/dL', s.g / 600, 250 / 600, s.g >= 250) + dato(1, 'Potasio', coma(s.k), (s.k - 2) / 5, 1.5 / 5, s.k < 3.5) + dato(2, 'Cetonas', coma(s.c) + ' mmol/L', s.c / 9, .6 / 9, s.c >= .6) + dato(3, 'Bicarbonato', s.b, s.b / 26, 18 / 26, s.b < 18);
      },
      lee: s => {
        const Q = cad(s);
        return {
          t: Q.resuelta ? 'Resuelta: pasa a insulina subcutánea' : s.k < 3.5 ? 'Primero potasio, la insulina espera' : Q.hay ? 'Cetoacidosis ' + Q.grado : 'En camino: la infusión sigue',
          f: [['Insulina IV', Q.ins], ['Potasio', Q.pot], ['Dextrosa', Q.dex]],
          n: Q.resuelta ? 'Pon la basal subcutánea 1 a 2 horas antes de apagar la infusión: la IV se va en minutos y la cetosis vuelve. Cuenta como resuelta con cetonas < 0,6 y pH ≥ 7,3 o bicarbonato ≥ 18.'
            : s.k < 3.5 ? 'La insulina mete potasio a la célula: con menos de 3,5 puede causar un paro. Repón y espera a que pase de 3,5.'
              : (s.g < 250 ? 'La glucosa ya bajó, las cetonas no. No apagues la insulina: agrega dextrosa y baja la infusión a la mitad. ' : 'El cuerpo ha perdido mucho potasio aunque el de la sangre salga normal o alto. ') + (s.g < 200 && Q.hay ? 'Con glucosa menor de 200 es euglucémica: piensa en iSGLT2, embarazo o ayuno. ' : '') + 'En persona mayor, con falla cardíaca o renal, usa bolos pequeños, como 250 mL. Bicarbonato solo si el pH es menor de 7,0. Repón potasio si orina.'
        };
      },
      quiz: [
        ['Cetoacidosis con potasio de 3,1. ¿Qué haces primero?', ['Reponer potasio y retrasar la insulina', 'Insulina a 0,1 U/kg/h', 'Bicarbonato', 'Bolo de insulina'], 'Con menos de 3,5 la insulina puede causar una arritmia mortal.'],
        ['La glucosa baja a 220, pero las cetonas siguen en 3,4. ¿Qué haces?', ['Agregar dextrosa y seguir con insulina a menor dosis', 'Apagar la insulina', 'Pasar a insulina subcutánea', 'Solo suero salino'], 'La meta es acabar con las cetonas. La dextrosa permite seguir la insulina sin hipoglucemia.'],
        ['¿Cuándo apagas la infusión de insulina?', ['1 a 2 horas después de la basal subcutánea', 'Apenas la glucosa llega a 200', 'Al mismo tiempo que la basal', 'Cuando la orina no tiene cetonas'], 'La basal necesita tiempo para actuar. Las cetonas en orina tardan en irse y confunden.']
      ]
    },
    {
      id: 'int-sodio', area: 'interna', icono: 'fa-brain', titulo: 'Hiponatremia: sube sin quemar', gancho: 'Hincha el cerebro, corrígelo y no pases el tope',
      fuente: 'Endocrine Reviews 2023: antidiuresis inapropiada. Los topes de 24 h varían entre guías: aquí 10, y 8 si hay riesgo',
      controles: [
        { k: 'na', label: 'Sodio al llegar', min: 105, max: 134, step: 1, val: 116, u: 'mEq/L' }, { k: 't', label: 'Tiempo de evolución', val: 'cronica', ops: [['aguda', 'Menos de 48 h'], ['cronica', 'Más de 48 h o no se sabe']] },
        { k: 's', label: 'Convulsión, coma o vómito con somnolencia', val: 'no', ops: siNo }, { k: 'r', label: 'Alcohol, desnutrición, potasio bajo o cirrosis', val: 'no', ops: siNo },
        { k: 'd', label: 'Lo que subiste en 24 horas', min: 0, max: 18, step: 1, val: 0, u: 'mEq/L' }
      ],
      presets: [['Convulsiona', { na: 116, t: 'aguda', s: 'si', r: 'no', d: 0 }], ['Crónica estable', { na: 116, t: 'cronica', s: 'no', r: 'no', d: 0 }], ['Vas bien', { na: 116, t: 'cronica', s: 'no', r: 'no', d: 6 }], ['Te pasaste', { na: 116, t: 'cronica', s: 'no', r: 'si', d: 14 }]],
      dibuja: s => {
        const lim = topeNa(s.r), pasa = s.d > lim && s.t === 'cronica', base = (135 - s.na) / 30 * (s.t === 'aguda' ? 1 : .45);
        const k = pasa ? .8 : 1 + .17 * Math.max(0, base * (1 - s.d / 10)), y = v => 190 - v * 8.6;
        const flecha = (a) => `<g transform="rotate(${a} 105 104)"><path class="lec-flujo" d="${pasa ? 'M105 62V24' : 'M105 24V62'}"/></g>`;
        return '<ellipse class="lec-hueso" cx="105" cy="104" rx="88" ry="82"/><ellipse class="lec-cavidad" cx="105" cy="104" rx="79" ry="73"/>' +
          `<g transform="translate(105 104) scale(${k.toFixed(3)})"><path class="lec-seso${pasa ? ' mal' : ''}" d="M-62 6C-66 -34 -34 -60 0 -58C38 -60 66 -32 62 8C60 40 32 58 0 56C-34 58 -58 40 -62 6Z"/><path class="lec-surco" d="M0 -56V54M-44 -30Q-26 -22 -30 -4T-48 22M44 -30Q26 -22 30 -4T48 22M-22 -46Q-10 -30 -16 -12M22 -46Q10 -30 16 -12M-18 44Q-10 26 -18 10M18 44Q10 26 18 10"/></g>` +
          (base > .15 && s.d < 8 || pasa ? [-60, 0, 60].map(flecha).join('') : '') + txt(105, 212, pasa ? 'Se encoge: mielina en riesgo' : k > 1.09 ? 'Hinchado contra el hueso' : k > 1.02 ? 'Algo hinchado, ya adaptado' : 'Volumen casi normal', 'lec-cap' + (pasa || k > 1.09 ? ' rojo' : '')) +
          txt(290, 22, 'Subida en 24 h') + '<rect class="lec-tubo-f" x="262" y="34" width="26" height="156" rx="8"/>' + `<rect class="lec-zona-ok" x="258" y="${y(s.r === 'si' ? 6 : 8)}" width="34" height="${(s.r === 'si' ? 2 : 4) * 8.6}"/>` +
          `<rect class="lec-f-${s.d > lim ? 'rojo' : 'verde'}" x="264" y="${y(s.d)}" width="22" height="${s.d * 8.6}" rx="5"/><path class="lec-cota rojo" d="M252 ${y(lim)}H298"/>` + txt(304, y(lim) - 4, 'Tope ' + lim, 'lec-chico rojo', 'start') + txt(304, y(4.5), s.r === 'si' ? 'Meta 4 a 6' : 'Meta 4 a 8', 'lec-chico', 'start') +
          txt(290, 212, 'Sodio ahora: ' + (s.na + s.d), 'lec-medio');
      },
      lee: s => {
        const lim = topeNa(s.r), pasa = s.d > lim && s.t === 'cronica';
        return {
          t: pasa ? 'Te pasaste: vuelve a bajarlo' : s.s === 'si' && s.d < 4 ? 'Emergencia: salino al 3 % ya' : s.d > lim ? 'Subió rápido, pero era aguda' : s.d >= 4 ? 'Meta del día cumplida: frena' : 'Sin síntomas graves: busca la causa',
          f: [['Grado', s.na < 125 ? 'Profunda (< 125)' : s.na < 130 ? 'Moderada (125 a 129)' : 'Leve (130 a 134)'], ['Tope en 24 h', lim + ' mEq/L'], ['Sodio ahora', s.na + s.d]],
          n: pasa ? 'Suspende lo que lo sube y da agua libre (dextrosa al 5 % o agua oral), con o sin desmopresina. La desmielinización aparece días después: disartria, parálisis, no despierta.'
            : s.s === 'si' && s.d < 4 ? 'Bolo de 100 mL de salino al 3 % en unos 10 a 15 minutos, hasta 3 veces (otras guías usan 150 mL). Subir 4 a 6 basta para desinflar el cerebro: no busques el sodio normal hoy.'
              : s.d > lim ? 'Si estás seguro de que duró menos de 48 horas, el cerebro no alcanzó a adaptarse y tolera la subida. Si dudas, trátala como crónica y respeta el tope.'
                : s.d >= 4 ? 'No necesitas más por hoy. Mide el sodio cada pocas horas y vigila la orina: si empieza a orinar mucho y clara, el sodio se dispara solo.'
                  : 'Confirma que no sea por glucosa alta. Luego osmolaridad urinaria, sodio urinario y volumen: orina concentrada (> 100) con sodio > 30 y volumen normal sugiere antidiuresis inapropiada. Descarta tiazida, hipotiroidismo e insuficiencia suprarrenal.'
        };
      },
      quiz: [
        ['Sodio de 116 y convulsiona. ¿Qué das?', ['Bolo de salino al 3 %', 'Restricción de agua', 'Salino al 0,9 % lento', 'Furosemida'], 'Es edema cerebral: necesita subir 4 a 6 mEq/L en las primeras horas.'],
        ['Persona con alcoholismo y sodio de 108, sin síntomas graves. A las 12 horas va en 119. ¿Qué haces?', ['Bajarlo con agua libre, con o sin desmopresina', 'Seguir igual: va mejorando', 'Más salino al 3 %', 'Esperar al control de mañana'], 'Subió 11 y su tope es 8. Tiene alto riesgo de desmielinización.'],
        ['¿Por qué la hiponatremia crónica da menos edema cerebral?', ['La célula sacó solutos y se adaptó', 'El sodio no llega al cerebro', 'El riñón compensa', 'El hueso cede'], 'Esa misma adaptación hace que corregir rápido la encoja y dañe la mielina.']
      ]
    },
    {
      id: 'int-brecha', area: 'interna', icono: 'fa-chart-column', titulo: 'La brecha aniónica se ve', gancho: 'Apila los aniones y descubre el ácido escondido',
      fuente: 'Manual MSD: trastornos ácido-base. Mismos cortes que el módulo Gases Arteriales; el rango normal depende del laboratorio',
      controles: [
        { k: 'na', label: 'Sodio', min: 120, max: 160, step: 1, val: 140, u: 'mEq/L' }, { k: 'cl', label: 'Cloro', min: 80, max: 125, step: 1, val: 100, u: 'mEq/L' },
        { k: 'b', label: 'Bicarbonato', min: 4, max: 40, step: 1, val: 12, u: 'mEq/L' }, { k: 'alb', label: 'Albúmina', min: 1, max: 5, step: .1, val: 4, u: 'g/dL', d: 1 }
      ],
      presets: [['Normal', { na: 140, cl: 105, b: 24, alb: 4 }], ['Cetoacidosis', { na: 138, cl: 100, b: 12, alb: 4 }], ['Diarrea', { na: 138, cl: 115, b: 13, alb: 4 }], ['Albúmina baja', { na: 138, cl: 108, b: 18, alb: 1.8 }], ['Cetosis y vómito', { na: 140, cl: 90, b: 22, alb: 4 }]],
      dibuja: s => {
        const B = brecha(s), k = 1.15, base = 206, col = (x, v, y, c, n) => `<rect class="${c}" x="${x}" y="${(y - v * k).toFixed(1)}" width="74" height="${(v * k).toFixed(1)}" rx="3"/>` + (v * k > 13 ? txt(x + 37, y - v * k / 2 + 4, n, 'lec-tinta') : '');
        const g = Math.max(0, B.ag), yb = base - s.cl * k, yg = yb - s.b * k, alta = B.c > 12;
        return col(40, s.na, base, 'lec-f-celeste', 'Na⁺ ' + s.na) + col(126, s.cl, base, 'lec-f-verde', 'Cl⁻ ' + s.cl) + col(126, s.b, yb, 'lec-f-ambar', 'HCO₃⁻ ' + s.b) +
          (g ? `<g>${alta ? anima('opacity', '1;.6;1', 1.6) : ''}` + col(126, g, yg, alta ? 'lec-f-rosa' : 'lec-f-blanco', 'Brecha ' + B.ag) + '</g>' : '') + `<path class="lec-marca" d="M34 ${(base - s.na * k).toFixed(1)}H206"/>` + txt(77, 224, 'Cationes', 'lec-chico') + txt(163, 224, 'Aniones', 'lec-chico') +
          txt(306, 46, 'Brecha corregida') + txt(306, 74, coma(B.c), 'lec-grande') + barra(232, 86, 150, B.c / 40, alta ? 'rojo' : 'verde') + `<path class="lec-cota ambar" d="M${232 + 150 * 12 / 40} 82v18"/>` + txt(232 + 150 * 12 / 40, 114, 'Hasta 12', 'lec-chico fuera') +
          (alta && B.d !== null ? txt(306, 146, 'Delta: ¿cuadra la caída?', 'lec-chico') + txt(306, 170, coma(B.d), 'lec-medio') + txt(306, 192, B.d < .8 ? 'Cayó de más' : B.d <= 2 ? 'Cuadra' : 'Cayó de menos', 'lec-chico na') : '');
      },
      lee: s => {
        const B = brecha(s), alta = B.c > 12, acid = s.b < 22;
        return B.ag < 0 ? { t: 'Datos que no cuadran', f: [['Brecha', coma(B.ag, 0)]], n: 'Una brecha negativa casi siempre es error de laboratorio. También puede verse con bromuro, litio o paraproteínas.' } : {
          t: alta ? (B.d === null || B.d > 2 ? 'Brecha alta con alcalosis metabólica escondida' : B.d < .8 ? 'Brecha alta más acidosis hiperclorémica' : 'Acidosis de brecha alta') : acid ? 'Bicarbonato bajo con brecha normal' : s.b > 28 ? 'Bicarbonato alto con brecha normal' : 'Brecha normal',
          f: [['Brecha medida', coma(B.ag, 0)], ['Corregida por albúmina', coma(B.c)], ...(alta && B.d !== null ? [['Delta', coma(B.d, 2)]] : [])],
          n: (s.alb < 3.5 ? 'La albúmina es un anión: por cada gramo que baja, la brecha normal baja 2,5. Sin corregir se te escapa un ácido. ' : '') + (alta ? (B.d === null || B.d > 2 ? 'La brecha dice que hay un ácido, pero el bicarbonato no cayó lo que debía: algo lo estaba subiendo, como vómito o diurético. ' : B.d < .8 ? 'El bicarbonato cayó más de lo que explica la brecha: además lo está perdiendo, por ejemplo por diarrea o mucho salino. ' : '') + 'Busca lactato, cetonas, urea y tóxicos (metanol, etilenglicol, salicilatos).' : acid ? 'El cloro ocupó el lugar del bicarbonato. Si es acidosis: diarrea, acidosis tubular o exceso de salino. También baja al compensar una alcalosis respiratoria: mira el pH.' : 'Los aniones que no medimos son sobre todo albúmina.')
        };
      },
      quiz: [
        ['Na 138, Cl 108, HCO₃⁻ 18 y albúmina 1,8. ¿Tiene brecha alta?', ['Sí: corregida da 17,5', 'No: 12 es normal', 'No se puede saber', 'Sí: medida da 18'], 'La medida es 12. Faltan 2,2 g de albúmina: 2,2 × 2,5 = 5,5 más.'],
        ['Diarrea, HCO₃⁻ 13 y Cl 115 con Na 138. ¿Qué tipo de acidosis es?', ['Brecha normal, hiperclorémica', 'Brecha alta por lactato', 'Cetoacidosis', 'Respiratoria'], '138 − 115 − 13 = 10. Pierde bicarbonato y el cloro ocupa su lugar.'],
        ['Cetoacidosis que ha vomitado mucho: brecha 28 y HCO₃⁻ 22. ¿Qué significa?', ['Acidosis de brecha alta más alcalosis metabólica', 'Está compensada', 'No hay acidosis', 'Error del laboratorio'], 'Un bicarbonato casi normal no descarta nada: la brecha delata el ácido.']
      ]
    },
    {
      id: 'int-renal', area: 'interna', icono: 'fa-filter', titulo: 'Riñón agudo: antes, dentro o después', gancho: 'Mira dónde está el daño y qué deja en la orina',
      fuente: 'KDIGO 2012; AAFP 2019: lesión renal aguda. FENa y FEurea orientan, no deciden solas',
      controles: [
        { k: 'x', label: 'Dónde está el problema', val: 'pre', ops: [['pre', 'Prerrenal'], ['nta', 'Túbulo'], ['gn', 'Glomérulo'], ['nia', 'Intersticio'], ['post', 'Posrenal']] },
        { k: 'cr', label: 'Creatinina frente a la basal', min: 1, max: 5, step: .1, val: 1.7, u: 'veces', d: 1 }, { k: 'o', label: 'Diuresis', min: 0, max: 1.5, step: .1, val: .4, u: 'mL/kg/h', d: 1 },
        { k: 'h', label: 'Horas con esa diuresis', val: 6, ops: [[6, '6'], [12, '12'], [24, '24']] }
      ],
      presets: [['Diarrea', { x: 'pre', cr: 1.7, o: .4, h: 6 }], ['Gentamicina', { x: 'nta', cr: 2.6, o: .8, h: 12 }], ['Próstata', { x: 'post', cr: 3.4, o: 0, h: 12 }], ['Orina oscura', { x: 'gn', cr: 2.2, o: .4, h: 12 }]],
      dibuja: s => {
        const e = kdigo(s), pre = s.x === 'pre', post = s.x === 'post';
        const sed = { pre: '<path class="lec-cilindro claro" d="M-22 6L18 -8"/>', nta: '<path class="lec-cilindro pardo" d="M-24 8L14 -10"/><path class="lec-cilindro pardo" d="M-6 20L24 8"/>', gn: '<path class="lec-cilindro rojo" d="M-22 8L16 -8"/>' + [[-14, 20], [18, 16], [4, -22], [-20, -12]].map(p => `<circle class="lec-f-sangre" cx="${p[0]}" cy="${p[1]}" r="4"/>`).join(''), nia: '<path class="lec-cilindro blanco" d="M-22 6L18 -10"/>' + [[-12, 20], [16, 14], [2, -22]].map(p => `<circle class="lec-leuco" cx="${p[0]}" cy="${p[1]}" r="6"/>`).join(''), post: '' }[s.x];
        return `<path class="lec-tubo-sangre${pre ? ' flaca' : ''}" d="M10 74H84"/><path class="lec-flujo o2${pre ? ' lento' : ''}" d="M10 74H84"/>` + txt(12, 54, 'Sangre', 'lec-chico' + (pre ? ' rojo' : ''), 'start') +
          `<path class="lec-rinon" d="M112 18C160 14 176 52 172 86C168 124 134 140 106 130C82 120 92 100 82 78C74 58 78 22 112 18Z"/>` +
          `<path class="lec-pelvis" transform="translate(96 78) scale(${post ? 1.5 : 1}) translate(-96 -78)" d="M84 78Q104 58 126 60Q112 70 122 78Q112 86 126 96Q104 98 84 78Z"/>` +
          (s.x === 'gn' ? [[130, 34], [154, 58], [158, 88], [138, 116]].map(p => `<circle class="lec-dolor" cx="${p[0]}" cy="${p[1]}" r="7">${anima('r', '6;9;6', 1.4)}</circle>`).join('') : s.x === 'nta' ? '<path class="lec-tubulo-mal" d="M128 40Q150 46 140 62M136 70Q160 72 150 90M126 104Q146 100 142 116"/>' : s.x === 'nia' ? '<path class="lec-peligro" fill-opacity=".45" d="M112 24C154 20 170 54 166 86C162 118 134 132 110 126Q152 80 112 24Z"/>' : '') +
          `<path class="lec-ureter${post ? ' ancho' : ''}" d="M88 86Q64 100 66 150V170"/><ellipse class="lec-vejiga" cx="80" cy="188" rx="${post ? 38 : 28}" ry="${post ? 24 : 18}"/><path class="lec-agua" d="${post ? 'M46 186Q80 180 114 186Q106 208 80 209Q54 208 46 186Z' : 'M56 192Q80 188 104 192Q98 204 80 204Q62 204 56 192Z'}"/>` +
          (post ? '<path class="lec-equis" d="M73 214l14 12M87 214l-14 12"/>' : s.o > 0 ? `<circle class="lec-gota lec-f-ambar" style="--d:${(.7 / (s.o + .1)).toFixed(2)}s" cx="80" cy="212" r="4"/>` : '') +
          `<circle class="lec-lupa" cx="236" cy="62" r="40"/><g transform="translate(236 62)"><g>${transforma('rotate', '-8;8;-8', 5)}${sed || txt(0, 4, 'Limpio', 'lec-chico')}</g></g>` + txt(236, 122, 'Sedimento', 'lec-chico') +
          txt(338, 42, 'KDIGO') + txt(338, 70, e || '—', 'lec-grande') + [1, 2, 3].map(i => `<rect class="${i <= e ? 'lec-f-' + ['verde', 'ambar', 'rojo'][e - 1] : 'lec-tubo-f'}" x="${290 + (i - 1) * 33}" y="84" width="29" height="12" rx="4"/>`).join('') +
          txt(290, 156, 'Creatinina', 'lec-chico') + txt(290, 176, '× ' + coma(s.cr), 'lec-medio') + txt(290, 200, 'Orina', 'lec-chico') + txt(290, 219, coma(s.o) + ' mL/kg/h');
      },
      lee: s => { const e = kdigo(s), R = RINON[s.x]; return { t: R.t + (e ? '. KDIGO ' + e : ''), f: R.f, n: R.n + (e ? '' : ' Con estos valores aún no cumple criterios de lesión aguda; también cuenta subir 0,3 mg/dL en 48 horas.') + ' <b>Diálisis urgente</b> si no cede: potasio alto, acidosis, edema pulmonar, uremia o tóxico dializable.' }; },
      quiz: [
        ['Creatinina 2,2 veces la basal y orina 0,4 mL/kg/h por 6 horas. ¿Qué estadio KDIGO?', ['Estadio 2', 'Estadio 1', 'Estadio 3', 'Ninguno'], 'Manda el peor de los dos: creatinina 2 a 2,9 veces es estadio 2.'],
        ['Toma furosemida y la FENa da 2,5 %. ¿Cómo distingues prerrenal?', ['FEurea menor de 35 %', 'Repetir la FENa', 'Creatinina en orina', 'No se puede'], 'El diurético obliga a perder sodio y sube la FENa. La urea se afecta menos.'],
        ['Cilindros granulosos pardos en la orina. ¿Qué está dañado?', ['El túbulo', 'El glomérulo', 'La arteria', 'El uréter'], 'Son restos de células tubulares muertas. Los hemáticos apuntan al glomérulo.']
      ]
    },
    {
      id: 'int-sepsis', area: 'interna', icono: 'fa-bacteria', titulo: 'Choque séptico: la primera hora', gancho: 'Llena el vaso dilatado, apriétalo y no ahogues el pulmón',
      fuente: 'Surviving Sepsis Campaign 2026. Las cifras de PAM son un modelo de juguete: enseñan la dirección, no predicen al paciente',
      controles: [
        { k: 'v', label: 'Cristaloide pasado', min: 0, max: 60, step: 5, val: 0, u: 'mL/kg' }, { k: 'n', label: 'Norepinefrina', val: 0, ops: [[0, 'No'], [1, 'Dosis baja'], [2, 'Dosis mayor']] },
        { k: 'ab', label: 'Cultivos y antibiótico', val: 'no', ops: siNo }, { k: 'ed', label: 'Edad', val: 'joven', ops: [['joven', 'Menor de 65'], ['mayor', '65 o más']] }
      ],
      presets: [['Llega', { v: 0, n: 0, ab: 'no', ed: 'joven' }], ['Solo líquidos', { v: 30, n: 0, ab: 'si', ed: 'joven' }], ['Completo', { v: 30, n: 2, ab: 'si', ed: 'joven' }], ['Se ahoga', { v: 60, n: 0, ab: 'si', ed: 'joven' }]],
      dibuja: s => {
        const P = pam(s), [a] = metaPam(s.ed), ok = P >= a, r = 62 - s.n * 12, lleno = 5 + Math.round(s.v / 30 * 6), agua = clamp((s.v - 30) / 30), seg = ok ? 1.6 : 4;
        const cel = Array.from({ length: Math.min(lleno, 14) }, (_, i) => { const g = i * 2.4, d = r * .74 * Math.sqrt((i + .5) / 14); return `<ellipse class="lec-f-sangre" cx="${(80 + Math.cos(g) * d).toFixed(1)}" cy="${(96 + Math.sin(g) * d).toFixed(1)}" rx="8" ry="6"/>`; }).join('');
        return `<circle class="lec-vaso" cx="80" cy="96" r="${r}" stroke-width="${8 + s.n * 5}"/><g>${transforma('rotate', '0 80 96;360 80 96', seg * 6)}${cel}</g>` + (s.ab === 'no' ? [[16, 30], [136, 30], [14, 160], [140, 160]].map((p, i) => `<path class="lec-bacilo" d="M${p[0]} ${p[1]}l9 5">${transforma('translate', '0 0;3 -3;0 0', 1.2 + i * .2)}</path>`).join('') : '') + txt(80, 212, s.n ? 'Vaso apretado' : 'Vaso dilatado', 'lec-cap') +
          [[186, 74], [212, 96], [186, 118]].map(p => `<circle class="lec-alveolo" cx="${p[0]}" cy="${p[1]}" r="15"/>` + (agua ? `<circle class="lec-agua" cx="${p[0]}" cy="${p[1]}" r="${(5 + agua * 8).toFixed(1)}"/>` : '')).join('') + txt(200, 212, agua > .3 ? 'Pulmón con agua' : 'Pulmón seco', 'lec-chico' + (agua > .3 ? ' rojo' : '')) +
          txt(324, 34, 'Presión media') + txt(324, 64, P, 'lec-grande') + barra(254, 76, 134, (P - 30) / 60, ok ? 'verde' : 'rojo', 12) + `<path class="lec-cota ambar" d="M${254 + 134 * (a - 30) / 60} 71v22"/>` + txt(324, 110, s.ed === 'mayor' ? 'Meta 60 a 65' : 'Meta 65', 'lec-chico fuera') +
          txt(324, 146, 'Llenado capilar', 'lec-chico') + `<rect x="308" y="156" width="32" height="42" rx="15" fill="#f0c4a8"/><rect x="313" y="160" width="22" height="20" rx="8" fill="#e8788a"><animate attributeName="fill" values="#e8788a;#fff;#fff;#e8788a;#e8788a" keyTimes="0;.1;.2;${ok ? .4 : .85};1" dur="4s" repeatCount="indefinite"/></rect>` + txt(324, 214, ok ? 'Rápido' : 'Lento', 'lec-chico' + (ok ? '' : ' rojo'));
      },
      lee: s => {
        const P = pam(s), [a] = metaPam(s.ed), ok = P >= a;
        return {
          t: s.ab === 'no' ? 'Falta el antibiótico' : s.v > 30 && !ok ? 'Más líquido ya no ayuda' : ok ? (P > a + 8 ? 'Meta pasada: baja el vasopresor' : 'Meta alcanzada: reevalúa') : s.v < 30 ? 'Sigue hipotenso: líquidos' : 'Sigue hipotenso: vasopresor',
          f: [['Meta de PAM', s.ed === 'mayor' ? '60 a 65' : '65'], ['Antibiótico en choque', 'Antes de 1 hora'], ['Cristaloide', 'Al menos 30 mL/kg en 3 h']],
          n: (s.ab === 'no' ? 'Toma hemocultivos primero si no te demoran, y ponlo en la primera hora. ' : '') + (s.v > 30 && !ok ? 'El vaso está dilatado: el agua se fuga al pulmón. Aprieta con norepinefrina y revisa si aún responde a volumen. ' : ok ? 'Mira el llenado capilar, el lactato y la orina, no solo la presión. Subir la PAM mucho más allá de la meta no mejora el resultado. ' : 'Si la presión es muy baja, la norepinefrina puede empezar junto con los líquidos, por una vena periférica buena, sin esperar el catéter central. ') + 'Si la dosis sigue subiendo, agrega vasopresina; piensa también en corticoide. Controla el foco, idealmente en 6 horas.'
        };
      },
      quiz: [
        ['Choque séptico, sin catéter central, PAM 48 tras los líquidos. ¿Qué haces?', ['Norepinefrina por vena periférica ya', 'Esperar el catéter central', 'Dopamina', 'Otros 30 mL/kg'], 'La guía sugiere no retrasar el vasopresor por la vía. Vigila la extravasación.'],
        ['¿Cuál es la meta inicial de PAM a los 78 años?', ['60 a 65', '75 a 80', '50 a 55', 'Más de 85'], 'Desde los 65 años la guía de 2026 sugiere 60 a 65. En los demás, 65.'],
        ['Posible sepsis, sin choque, y dudas del diagnóstico. ¿Cuándo das antibiótico?', ['Estudia rápido y dalo antes de 3 horas si persiste la sospecha', 'Siempre en la primera hora', 'Cuando salga el cultivo', 'Al día siguiente'], 'La primera hora es para el choque y la sepsis probable o definitiva.']
      ]
    },
    {
      id: 'int-ascitis', area: 'interna', icono: 'fa-flask', titulo: 'Ascitis: lee el líquido', gancho: 'Resta dos albúminas y sabrás si es el hígado',
      fuente: 'Cleveland Clinic Journal of Medicine 2023; guía AASLD 2021 (resumen)',
      controles: [
        { k: 'as', label: 'Albúmina en sangre', min: 1.5, max: 4.5, step: .1, val: 2.8, u: 'g/dL', d: 1 }, { k: 'aa', label: 'Albúmina en el líquido', min: .1, max: 3.5, step: .1, val: .8, u: 'g/dL', d: 1 },
        { k: 'pr', label: 'Proteína total del líquido', min: .5, max: 6, step: .1, val: 1.4, u: 'g/dL', d: 1 }, { k: 'pmn', label: 'Neutrófilos del líquido', min: 0, max: 2000, step: 50, val: 50, u: '/mm³' }
      ],
      presets: [['Cirrosis', { as: 2.8, aa: .8, pr: 1.4, pmn: 50 }], ['Cirrosis con fiebre', { as: 2.6, aa: .6, pr: .9, pmn: 800 }], ['Falla cardíaca', { as: 3.6, aa: 2.1, pr: 3.8, pmn: 50 }], ['Tuberculosis o cáncer', { as: 3.4, aa: 2.8, pr: 4.6, pmn: 100 }]],
      dibuja: s => {
        const A = ascitis(s), h = v => v * 28, tubo = (x, v, c, n) => `<path class="${c}" d="M${x + 3} ${168 - h(v)}h28V162q0 13 -14 13t-14 -13Z"/><path class="lec-borde" d="M${x} 38v124q0 16 17 16t17 -16V38"/>` + txt(x + 17, 28, coma(v), 'lec-chico') + txt(x + 17, 196, n, 'lec-chico');
        const y1 = 168 - h(s.as), y2 = 168 - h(s.aa), ola = v => `M17 116Q50 ${v} 86 116T155 116C158 178 122 203 86 203C50 203 14 178 17 116Z`;
        return '<path class="lec-torso" d="M52 8C50 40 14 66 14 124C14 184 50 206 86 206C122 206 158 184 158 124C158 66 122 40 120 8"/>' + `<path class="lec-agua" fill-opacity=".45" d="${ola(108)}">${anima('d', `${ola(108)};${ola(124)};${ola(108)}`, 4)}</path>` +
          `<path class="lec-organo${A.portal ? ' mal' : ''}" d="M40 66Q58 44 100 50Q118 54 108 66Q84 90 46 92Q32 86 40 66Z"/>` + (A.pbe ? [[46, 150], [70, 172], [96, 146], [122, 166], [84, 188], [60, 132], [118, 136]].map((p, i) => `<circle class="lec-leuco" cx="${p[0]}" cy="${p[1]}" r="6">${transforma('translate', '0 0;4 -4;0 0', 1.6 + i * .2)}</circle>`).join('') : '') +
          tubo(188, s.as, 'lec-f-ambar', 'Sangre') + tubo(248, s.aa, 'lec-f-celeste', 'Líquido') + (A.g > 0 ? `<path class="lec-cota ${A.portal ? 'rojo' : 'verde'}" d="M235 ${y1}V${y2}M229 ${y1}h12M229 ${y2}h12"/>` : '') +
          txt(344, 54, 'GASA') + txt(344, 82, coma(A.g), 'lec-grande') + txt(344, 102, A.portal ? '1,1 o más' : 'Menos de 1,1', 'lec-chico fuera') + txt(344, 144, 'Neutrófilos', 'lec-chico') + txt(344, 166, s.pmn, 'lec-medio') + txt(344, 186, A.pbe ? 'Más de 250' : '250 o menos', 'lec-chico' + (A.pbe ? ' rojo' : ' na')) + txt(235, 216, 'Albúmina, g/dL', 'lec-chico');
      },
      lee: s => {
        const A = ascitis(s);
        return A.g < 0 ? { t: 'Datos invertidos', f: [['GASA', coma(A.g)]], n: 'El líquido no suele tener más albúmina que la sangre. Revisa las muestras.' } : {
          t: A.pbe ? 'Peritonitis bacteriana: trata ya' : A.t, f: [['GASA (sangre − líquido)', coma(A.g)], ['Proteína del líquido', coma(s.pr) + ' g/dL'], ...(A.pbe ? [['Causa de la ascitis', A.t]] : [])],
          n: A.pbe ? 'No esperes el cultivo. Si es cirrosis: cefalosporina de tercera generación si la resistencia local es baja, más albúmina, 1,5 g/kg el día 1 y 1 g/kg el día 3, sobre todo con ictericia o daño renal. Si hay varios gérmenes, glucosa muy baja o proteína alta, busca una perforación.'
            : A.portal ? (s.pr < 2.5 ? 'El hígado duro empuja agua con poca proteína. Toda ascitis nueva, y todo paciente con cirrosis y ascitis que se hospitaliza, necesita paracentesis aunque no tenga fiebre. Si sacas más de 5 litros, repón 6 a 8 g de albúmina por litro.' : 'El sinusoide está sano y deja pasar proteína: falla cardíaca derecha, pericarditis constrictiva o Budd-Chiari. Mira las yugulares.')
              : s.pr >= 2.5 ? 'El problema está en el peritoneo o cerca: tuberculosis, carcinomatosis o páncreas. Pide citología, ADA y amilasa.' : 'La albúmina se perdió por la orina o no se fabrica. Pide proteínas en orina.'
        };
      },
      quiz: [
        ['Albúmina en sangre 2,8 y en líquido 0,8. ¿Qué te dice?', ['Hipertensión portal', 'Tuberculosis peritoneal', 'Carcinomatosis', 'Peritonitis'], 'GASA de 2,0: igual o mayor de 1,1 es hipertensión portal.'],
        ['Cirrosis, confuso y sin fiebre. Líquido con 600 neutrófilos. ¿Qué haces?', ['Antibiótico y albúmina IV hoy', 'Esperar el cultivo', 'Solo lactulosa', 'Repetir en 48 horas'], 'Más de 250 basta para tratar. La confusión puede ser el único signo.'],
        ['GASA alta con proteína de 3,8. ¿Dónde miras?', ['En el corazón', 'En el riñón', 'En el páncreas', 'En el colon'], 'Presión portal alta con hígado sano que deja pasar proteína: congestión.']
      ]
    },
    {
      id: 'int-anemia', area: 'interna', icono: 'fa-microscope', titulo: 'Anemia al microscopio', gancho: 'Cambia el tamaño del glóbulo y sigue la pista',
      fuente: 'AAFP 2025: anemia ferropénica; Manual MSD: evaluación de la anemia. El corte de ferritina cambia entre guías',
      controles: [
        { k: 'v', label: 'Volumen corpuscular medio', min: 60, max: 125, step: 1, val: 72, u: 'fL' }, { k: 'f', label: 'Ferritina', min: 5, max: 400, step: 5, val: 10, u: 'ng/mL' },
        { k: 'i', label: 'Inflamación o enfermedad crónica', val: 'no', ops: siNo }, { k: 'r', label: 'Reticulocitos altos', val: 'no', ops: siNo }
      ],
      presets: [['Ferropenia', { v: 72, f: 10, i: 'no', r: 'no' }], ['Falta B12', { v: 116, f: 150, i: 'no', r: 'no' }], ['Rasgo talasémico', { v: 66, f: 180, i: 'no', r: 'no' }], ['Artritis y ferritina 80', { v: 82, f: 80, i: 'si', r: 'no' }], ['Hemólisis', { v: 102, f: 200, i: 'no', r: 'si' }]],
      dibuja: s => {
        const A = anemia(s), r = 14 * s.v / 90, palido = A.k === 'hierro' || A.k === 'chica' ? .68 : .36;
        const P = [[62, 56], [104, 40], [148, 60], [38, 98], [80, 94], [168, 106], [54, 146], [116, 176], [156, 154], [92, 136]];
        return '<circle class="lec-lupa" cx="104" cy="108" r="94"/><g>' + transforma('rotate', '-4 104 108;4 104 108;-4 104 108', 8) + P.map(([x, y], i) => { const k = A.k === 'hierro' ? 1 + ((i * 7) % 5 - 2) * .1 : 1, reti = A.k === 'perdida' && i % 3 === 0; return `<circle class="lec-hematie${reti ? ' reti' : ''}" cx="${x}" cy="${y}" r="${(r * k * (reti ? 1.2 : 1)).toFixed(1)}"/>` + (reti ? `<path class="lec-reticulo" d="M${x - 6} ${y}q4 -7 7 0t6 0"/>` : `<circle class="lec-palido" cx="${x}" cy="${y}" r="${(r * k * palido).toFixed(1)}"/>`); }).join('') + '<circle class="lec-linfo" cx="124" cy="102" r="14"/></g>' +
          txt(206, 34, 'VCM', 'lec-chico', 'start') + txt(388, 34, s.v + ' fL', 'lec-chico', 'end') + barra(206, 42, 182, (s.v - 50) / 80, s.v < 80 || s.v > 100 ? 'rojo' : 'verde') + [80, 100].map(v => `<path class="lec-cota ambar" d="M${206 + 182 * (v - 50) / 80} 38v18"/>` + txt(206 + 182 * (v - 50) / 80, 70, v, 'lec-chico fuera')).join('') +
          txt(206, 98, 'Ferritina', 'lec-chico', 'start') + txt(388, 98, s.f + ' ng/mL', 'lec-chico', 'end') + barra(206, 106, 182, s.f / 400, s.f < (s.i === 'si' ? 100 : 45) ? 'rojo' : 'verde') + (() => { const v = s.i === 'si' ? 100 : 45, x = 206 + 182 * v / 400; return `<path class="lec-cota ambar" d="M${x} 102v18"/>` + txt(x, 134, v, 'lec-chico fuera'); })() +
          txt(297, 166, 'Reticulocitos', 'lec-chico') + txt(297, 186, s.r === 'si' ? 'La médula fabrica' : 'La médula no alcanza', 'lec-cap') + txt(297, 212, 'Morado: linfocito', 'lec-chico');
      },
      lee: s => { const A = anemia(s); return { t: A.t, f: A.f, n: A.n }; },
      quiz: [
        ['Artritis reumatoide, hemoglobina 9, ferritina 80. ¿Tiene ferropenia?', ['Sí: con inflamación el corte es 100', 'No: 80 es normal', 'Solo si el VCM es bajo', 'No se puede saber'], 'La inflamación sube la ferritina y esconde la falta de hierro.'],
        ['VCM 116, neutrófilos hipersegmentados y hormigueo en los pies. ¿Qué evitas?', ['Dar solo folato', 'Pedir B12', 'Mirar el extendido', 'Preguntar por metformina'], 'El folato corrige la anemia y deja avanzar el daño neurológico por falta de B12.'],
        ['Anemia con reticulocitos altos, LDH alta y haptoglobina baja. ¿Qué pasa?', ['Hemólisis', 'Falta de hierro', 'Aplasia', 'Enfermedad renal'], 'La médula responde y los glóbulos se rompen. Pide Coombs y extendido.']
      ]
    },
    {
      id: 'int-insulinas', area: 'interna', icono: 'fa-syringe', titulo: 'Insulinas: cuándo pega cada una', gancho: 'Corre el reloj y ubica la hora de la hipoglucemia',
      fuente: 'Manual MSD: inicio, pico y duración; ADA, hospital. Los tiempos cambian con dosis, sitio y función renal',
      controles: [
        { k: 'x', label: 'Insulina subcutánea', val: 'nph', ops: [['rapida', 'Rápida'], ['regular', 'Regular'], ['nph', 'NPH'], ['glargina', 'Glargina'], ['degludec', 'Degludec']] },
        { k: 'h', label: 'Horas desde la inyección', min: 0, max: 24, step: .5, val: 8, u: 'h', d: 1 },
        { k: 'kg', label: 'Peso', min: 40, max: 130, step: 1, val: 70, u: 'kg' }, { k: 'fr', label: '70 años o más, o filtrado menor de 60', val: 'no', ops: siNo }
      ],
      presets: [['NPH de la noche', { x: 'nph', h: 6 }], ['Rápida y no comió', { x: 'rapida', h: 1 }], ['Regular repetida', { x: 'regular', h: 3 }], ['Glargina', { x: 'glargina', h: 12 }]],
      auto: 'h',
      dibuja: s => {
        const I = INS[s.x], X = h => 34 + h * 14.4, Y = v => 168 - v * 118, f = x => Y(efecto(I, (x - 34) / 14.4)), e = efecto(I, s.h), peligro = I.pico && e > .7;
        return `<path class="lec-eje" d="M34 40V168H384"/>` + [0, 4, 8, 12, 16, 20, 24].map(h => txt(X(h), 186, h, 'lec-chico')).join('') + txt(209, 206, 'Horas desde la inyección', 'lec-chico') +
          `<path class="lec-area-ins" d="${curva(f, 34, X(24), 160)}L${X(24)} 168L34 168Z"/><path class="lec-linea ${I.pico ? 'ambar' : 'verde'} grueso" d="${curva(f, 34, X(24), 160)}"/>` +
          `<path class="lec-cursor" stroke-width="2" d="M${X(s.h)} 40V168"/><circle class="lec-punto ${peligro ? 'rojo' : 'azul'}" cx="${X(s.h)}" cy="${Y(e).toFixed(1)}" r="7">${peligro ? anima('r', '6;10;6', 1) : ''}</circle>` +
          txt(209, 24, peligro ? 'Pico: ¿comió? Mide la glucosa' : !I.pico ? 'Meseta sin pico' : e < .05 ? (s.h < I.pico ? 'Aún no actúa' : 'Ya casi no actúa') : s.h < I.pico ? 'Subiendo' : 'Bajando', 'lec-cap' + (peligro ? ' rojo' : ''));
      },
      lee: s => {
        const I = INS[s.x], [a, b] = s.fr === 'si' ? [.2, .3] : [.4, .5], r = k => Math.round(k * s.kg);
        return {
          t: I.t, f: [['Inicio', I.f[0]], ['Pico', I.f[1]], ['Duración', I.f[2]], ['Dosis total de inicio en hospital', r(a) + ' a ' + r(b) + ' U al día']],
          n: I.n + ` Para empezar basal y bolo en diabetes tipo 2: ${coma(a)} a ${coma(b)} U/kg al día, la mitad basal y la mitad repartida en tres comidas. Meta en sala: 140 a 180 mg/dL. No uses solo escala móvil: corre detrás de la glucosa.`
        };
      },
      quiz: [
        ['NPH a las 9 de la noche. ¿A qué hora vigilas más la hipoglucemia?', ['De madrugada', 'A las 10 de la noche', 'Al mediodía siguiente', 'No tiene riesgo'], 'El pico llega entre 4 y 12 horas después: de 1 a 9 de la mañana.'],
        ['Paciente con basal y bolo que queda en ayuno por un examen. ¿Qué haces?', ['Mantener la basal ajustada y omitir la de la comida', 'Suspender todo', 'Poner la dosis completa', 'Solo escala móvil'], 'La basal cubre el ayuno. Sin ella, en diabetes tipo 1 llega la cetoacidosis.'],
        ['Persona de 78 años, 60 kg, filtrado de 40. ¿Dosis total inicial al día?', ['12 a 18 U', '24 a 30 U', '40 a 50 U', '6 U'], 'Con edad avanzada o falla renal se empieza con 0,2 a 0,3 U/kg: dura más y el riesgo sube.']
      ]
    },
    {
      id: 'arbovirosis', area: 'interna', icono: 'fa-mosquito', titulo: 'Dengue, chikungunya y Zika: día a día', gancho: 'Baja la fiebre y mira empezar el peligro',
      fuente: 'OMS, guía de arbovirosis 2025. Curvas ilustrativas: enseñan el orden de los cambios, no valores de un paciente',
      controles: [
        { k: 'd', label: 'Día de enfermedad', min: 1, max: 10, step: 1, val: 1, u: '' }, { k: 'v', label: 'Virus', val: 'den', ops: [['den', 'Dengue'], ['chi', 'Chikungunya'], ['zik', 'Zika']] },
        { k: 'a', label: 'Signos de alarma', val: 'no', ops: [['no', 'No'], ['si', 'Sí']] }
      ],
      presets: [['Fiebre', { d: 2, v: 'den', a: 'no' }], ['Cae la fiebre', { d: 5, v: 'den', a: 'no' }], ['Con alarma', { d: 5, v: 'den', a: 'si' }], ['Se recupera', { d: 9, v: 'den', a: 'no' }]],
      auto: 'd',
      dibuja: s => {
        const g = (d, m, w) => Math.exp(-Math.pow((d - m) / w, 2) / 2), den = s.v === 'den', X = d => 24 + (d - 1) / 9 * 352, D = x => 1 + (x - 24) / 352 * 9;
        const C = { rosa: d => .9 / (1 + Math.exp((d - 4) * 2.4)) + .06, ambar: d => den ? .85 - .7 * g(d, 5.6, 1.5) : .8, azul: d => den ? .36 + .5 * g(d, 5.2, 1) : .36 }, Y = v => 128 - v * 92;
        const fuga = den && s.d > 3 && s.d < 7, x = X(s.d), ley = [['Fiebre', 'rosa', 40], ['Plaquetas', 'ambar', 130], ['Hematocrito', 'azul', 250]].map(l => `<circle cx="${l[2]}" cy="12" r="4" class="lec-punto ${l[1]}"/>${txt(l[2] + 8, 16, l[0], 'lec-chico', 'start')}`).join('');
        return ley + (den ? `<rect x="${X(3.5)}" y="24" width="${X(6.5) - X(3.5)}" height="108" rx="6" class="lec-f-rojo" opacity=".22"/>${txt(X(5), 144, 'Fase crítica', 'lec-chico')}` : '') +
          Object.keys(C).map(k => `<path class="lec-linea ${k}" d="${curva(p => Y(C[k](D(p))), 24, 376)}"/><circle cx="${x}" cy="${Y(C[k](s.d))}" r="4" class="lec-punto ${k}"/>`).join('') + `<path class="lec-cursor" d="M${x} 22V132"/>` +
          `<rect x="40" y="162" width="320" height="26" rx="13" class="lec-f-rojo" opacity=".55"/>` + [0, 1, 2, 3, 4].map(i => `<circle cx="60" cy="175" r="7" class="lec-f-rojo">${anima('cx', '56;344', fuga ? 6 : 3).replace('/>', ` begin="-${(i * (fuga ? 1.2 : .6)).toFixed(1)}s"/>`)}</circle>`).join('') +
          (fuga ? [90, 150, 210, 270, 330].map((c, i) => `<circle cx="${c}" cy="186" r="4" class="lec-f-celeste">${anima('cy', '184;214', 1.4 + i * .2)}${anima('opacity', '1;0', 1.4 + i * .2)}</circle>`).join('') : '') +
          txt(376, 222, 'Día ' + s.d, 'lec-cap', 'end') + txt(24, 222, fuga ? 'El plasma se escapa del vaso' : 'Vaso sin fuga', 'lec-chico' + (fuga ? ' rojo' : ''), 'start');
      },
      lee: s => {
        const f = s.d < 4 ? 0 : s.d < 7 ? 1 : 2, no = ' En las tres: acetaminofén y líquidos; nada de aspirina, ibuprofeno ni naproxeno.';
        if (s.v !== 'den') return {
          t: s.a === 'si' ? 'Trátalo como dengue hasta descartarlo' : s.v === 'chi' ? 'Chikungunya: manda el dolor articular' : 'Zika: piensa en el embarazo',
          f: [['Pista', s.v === 'chi' ? 'Artralgia intensa' : 'Brote y ojo rojo'], ['Riesgo', s.v === 'chi' ? 'Dolor que dura meses' : 'Daño al feto'], ['Fuga de plasma', 'No es lo habitual']],
          n: (s.v === 'chi' ? 'El dolor de manos, muñecas y tobillos puede incapacitar y durar meses.' : 'Suele ser leve, pero en embarazo exige control del feto.') + ' Al inicio las tres se parecen: si no puedes probar, vigila como dengue.' + no
        };
        return {
          t: s.a === 'si' ? 'Con alarma: hospitaliza y pasa líquidos' : ['Fase febril', 'Fase crítica: bajó la fiebre, sube el riesgo', 'Recuperación: el líquido regresa'][f],
          f: [['Días', ['1 a 3', '4 a 6', '7 a 10'][f]], ['Hematocrito', f === 1 ? 'Sube' : 'Normal'], ['Plaquetas', ['Empiezan a bajar', 'En lo más bajo', 'Se recuperan'][f]]],
          n: (s.a === 'si' ? 'Dolor abdominal fuerte, vómito que no para, hígado grande, letargia o inquietud, plaquetas que caen mientras sube el hematocrito. Guíate por llenado capilar, lactato y respuesta a los líquidos.' : ['Hidrata por boca, controla el hemograma y enseña los signos de alarma.', 'Sentirse sin fiebre engaña: es cuando el plasma se fuga y puede llegar el choque. Contrólalo a diario.', 'Baja los líquidos: ahora el riesgo es la sobrecarga.'][f]) + ' No des corticoides, inmunoglobulinas ni plaquetas preventivas.' + no
        };
      },
      quiz: [
        ['Dengue, día 5. Ya no tiene fiebre y le duele mucho el abdomen. ¿Qué haces?', ['Hospitalizar: es un signo de alarma en fase crítica', 'Dar de alta: ya mejoró', 'Ibuprofeno y control en una semana', 'Antibiótico'], 'La caída de la fiebre abre la fase crítica. El dolor abdominal intenso es alarma.'],
        ['Dengue con 18.000 plaquetas y sin sangrado. ¿Qué indicas?', ['Vigilar, sin transfundir plaquetas', 'Transfundir plaquetas ya', 'Dexametasona', 'Inmunoglobulina'], 'La OMS desaconseja la transfusión preventiva, los corticoides y la inmunoglobulina.'],
        ['Parece chikungunya, con mucho dolor articular, y no hay prueba para dengue. ¿Qué le das?', ['Acetaminofén', 'Naproxeno', 'Aspirina', 'Diclofenaco'], 'Los antiinflamatorios se evitan en todas las arbovirosis: pueden favorecer el sangrado.']
      ]
    }
  );
})();
