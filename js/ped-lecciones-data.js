/* =========================================================
   ADROOSIS | Pediatría: lecciones animadas (contenido)
   Mismo formato que js/estudio-lecciones-data.js, que debe cargar antes.
   Revisión: tools/check-lecciones.js
   ========================================================= */
(function () {
  'use strict';

  const { clamp, txt, coma, curva, anima, transforma } = window.ESTUDIO_LEC_UTIL;
  const en = (x, y, c, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${c}</g>`;
  const mezcla = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * clamp(k))).join(',')})`;
  const ROSA = [240, 185, 154], AZUL = [125, 147, 184], AMARILLO = [250, 204, 21];
  const TRONCO = 'M-32 -30Q0 -40 32 -30Q40 0 36 30Q32 62 0 64Q-32 62 -36 30Q-40 0 -32 -30Z';

  /* ---------- Bebé de frente. Origen en el centro del tronco ---------- */
  const ojosDe = tipo => [-1, 1].map(l => tipo === 'cerrado' ? `<path class="lec-cerrado fino" d="M${l * 12 - 5} -70q5 4 10 0"/>` : `<circle class="lec-pupila" cx="${l * 12}" cy="-71" r="3.2"/>`).join('');
  const bebe = ({ piel = mezcla(ROSA, ROSA, 0), ojos = 'abierto', boca = 'M-6 -54Q0 -49 6 -54', torax = '', sobre = '', piernas = 'M-18 58Q-40 76 -30 96M18 58Q40 76 30 96', brazos = 'M-32 -20Q-58 -8 -54 20M32 -20Q58 -8 54 20', ancho = 1 } = {}) =>
    `<g transform="scale(${ancho} 1)"><path class="lec-extremo" style="stroke:${piel}" d="${brazos}${piernas}"/><g>${torax}<path class="lec-bebe" style="fill:${piel}" d="${TRONCO}"/></g></g>` +
    `<circle class="lec-bebe" style="fill:${piel}" cy="-70" r="31"/>${ojosDe(ojos)}<path class="lec-arruga" d="M-2 -62q2 2 4 0"/><path class="lec-boca fina" d="${boca}"/><g transform="scale(${ancho} 1)">${sobre}</g>`;
  const respira = seg => transforma('scale', '1 1;1.07 1.03;1 1', seg);
  const OMBLIGO = '<circle class="lec-ombligo oscuro" cy="40" r="3"/>';

  /* ---------- Reanimación neonatal ---------- */
  const SPO2 = [[2, 65, 70], [3, 70, 75], [4, 75, 80], [5, 80, 85], [10, 85, 95]];
  const ETAPA = { inicio: 'Primer minuto', vpp: 'Tras 30 s de ventilación', comp: 'Tras 60 s de compresiones' };
  const rcp = s => {
    const llora = s.r === 'si';
    if (s.e === 'inicio') return s.fc >= 100 && llora
      ? { a: 'piel', t: 'Con la madre, piel con piel', h: 'Seca, da calor y observa', n: 'Llora y la frecuencia es de 100 o más: no necesita ventilación. Pinza el cordón después de 60 segundos. Si respira con esfuerzo o sigue morado, vigila la saturación.' }
      : { a: 'vpp', t: 'Ventila con presión positiva', h: '30 a 60 por minuto, aire ambiente si tiene 35 semanas o más', n: (llora ? 'La frecuencia es menor de 100.' : 'No respira bien.') + ' Ya lo secaste, abrigaste y estimulaste: no sigas estimulando. Ventilar el pulmón es lo que más ayuda. Debe empezar antes de cumplir un minuto.' };
    if (s.e === 'vpp') {
      if (s.fc < 60) return { a: 'comp', t: 'Compresiones torácicas', h: '3 compresiones por 1 ventilación, oxígeno al 100 %', n: 'Solo si ya ventilaste 30 segundos y el tórax se movía. Asegura la vía aérea con tubo o máscara laríngea, usa la técnica de dos pulgares y conecta un monitor cardíaco.' };
      if (s.fc < 100) return { a: 'vpp', t: 'Sigue ventilando y corrige la técnica', h: 'Mascarilla, posición, boca, presión, vía aérea', n: 'Con 60 a 99 aún no se comprime el tórax. Mira si el pecho se mueve: si no, ajusta la mascarilla, reacomoda la cabeza, limpia la boca y sube la presión.' };
      return llora
        ? { a: 'piel', t: 'Retira la ventilación poco a poco', h: 'Observa y ajusta el oxígeno a la meta', n: 'La frecuencia subió y ya respira. Sigue la saturación con el sensor en la mano derecha y evita que se enfríe.' }
        : { a: 'vpp', t: 'Sigue ventilando', h: 'Hasta que respire por sí mismo', n: 'El corazón respondió, pero todavía no respira. Una frecuencia que sube es la mejor señal de que ventilas bien.' };
    }
    return s.fc < 60
      ? { a: 'adre', t: 'Adrenalina', h: '0,02 mg/kg IV o intraósea, cada 3 a 5 min', n: 'Son 0,2 mL/kg de la dilución 1:10.000 (0,1 mg/mL). La vía de elección es la vena umbilical. Sigue con 3:1. Si no responde y pudo perder sangre, da 10 mL/kg de volumen; piensa también en neumotórax.' }
      : { a: 'vpp', t: 'Suspende las compresiones', h: 'Sigue ventilando', n: 'Con 60 o más ya no se comprime. Continúa la ventilación hasta que la frecuencia pase de 100 y respire.' };
  };
  const MANOS = '<g><animateTransform attributeName="transform" type="scale" values="1 1;1 .86;1 1;1 .86;1 1;1 .86;1 1;1 1" keyTimes="0;.12;.25;.37;.5;.62;.75;1" dur="2s" repeatCount="indefinite"/><path class="lec-mano" d="M-62 6Q-40 -8 -5 -6Q2 0 -4 7Q-34 12 -58 26ZM62 6Q40 -8 5 -6Q-2 0 4 7Q34 12 58 26Z"/></g>';
  const MASCARA = '<path class="lec-mascara" d="M-15 -60Q0 -74 15 -60Q14 -44 0 -42Q-14 -44 -15 -60Z"/><path class="lec-borde" d="M0 -58L34 -100"/>' +
    `<g transform="translate(46 -106)"><g>${transforma('scale', '1 1;.72 1;1 1', 1.5)}<ellipse class="lec-bolsa" rx="21" ry="13"/></g></g>`;
  const JERINGA = '<path class="lec-cordon" d="M0 40Q34 66 56 50"/><g transform="translate(56 50) rotate(-24)"><rect class="lec-jeringa" y="-6" width="38" height="12" rx="3"/><rect class="lec-f-ambar" x="3" y="-3" height="6" width="26">' + anima('width', '26;2;2', 3) + '</rect><path class="lec-borde" d="M38 0H48M48 -7V7"/></g>';

  /* ---------- Silverman-Andersen: [clave, nombre, rótulo corto, opciones de 0 a 2] ---------- */
  const SILVER = [
    ['t', 'Tórax y abdomen', 'Tórax', ['Suben juntos', 'Tórax retrasado', 'Balancín']],
    ['i', 'Tiraje intercostal', 'Tiraje', ['No', 'Apenas visible', 'Marcado']],
    ['x', 'Retracción del xifoides', 'Xifoides', ['No', 'Apenas visible', 'Marcada']],
    ['a', 'Aleteo nasal', 'Aleteo', ['No', 'Leve', 'Intenso']],
    ['q', 'Quejido al espirar', 'Quejido', ['No', 'Con fonendo', 'Se oye sin fonendo']]
  ];
  const total = s => SILVER.reduce((a, [k]) => a + s[k], 0);

  /* ---------- Hidratación (AIEPI): dos signos de una columna deciden ---------- */
  const deshidrata = s => {
    const cuenta = n => (s.e >= n) + (s.o === 'si') + (s.b >= n) + (s.p >= n);
    return cuenta(2) >= 2 ? 'C' : cuenta(1) >= 2 ? 'B' : 'A';
  };
  const mL = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/, '.') + ' mL';

  /* ---------- Respiración rápida (AIEPI) ---------- */
  const umbral = m => m < 2 ? 60 : m < 12 ? 50 : 40;
  const edadTxt = m => m < 24 ? m + (m === 1 ? ' mes' : ' meses') : Math.floor(m / 12) + ' años' + (m % 12 ? ' y ' + m % 12 + ' m' : '');

  /* ---------- Vía aérea: dónde está el ruido ---------- */
  const TUBOS = 'M110 22V112M110 112Q106 132 74 150M110 112Q114 132 146 150M74 150L52 176M74 150L88 180M146 150L168 176M146 150L132 180';
  const RUIDO = {
    normal: { t: 'Vía aérea libre', c: '', ruido: '', fase: '', f: [['Ruido', 'Ninguno'], ['Conducta', 'Observar']], n: 'Regla general: si el problema está en la garganta o la laringe, suena al inspirar (estridor). Si está dentro del tórax, suena al espirar (sibilancia).' },
    crup: { t: 'Crup (laringotraqueítis)', c: '<path class="lec-hincha" d="M104 58Q113 72 104 86ZM116 58Q107 72 116 86Z"/>', x: 110, y: 72, ruido: 'Estridor', fase: 'i', f: [['Edad habitual', '6 meses a 3 años'], ['Ruido', 'Estridor al inspirar'], ['Pista', 'Tos perruna y ronquera, casi sin babeo'], ['Conducta', 'Dexametasona dosis única']], n: 'La inflamación está debajo de las cuerdas. Dexametasona 0,15 a 0,6 mg/kg a todos, también en casos leves. Si hay estridor en reposo o tiraje, agrega adrenalina nebulizada y observa al menos 3 horas: el efecto pasa y puede recaer.' },
    epi: { t: 'Epiglotitis', c: '<ellipse class="lec-hincha" cx="110" cy="37" rx="15" ry="9"/>', x: 110, y: 37, ruido: 'Estridor', fase: 'i', f: [['Pista', 'Babea, fiebre alta, voz apagada, sin tos perruna'], ['Postura', 'Trípode: sentado e inclinado'], ['Conducta', 'Vía aérea primero, en quirófano']], n: 'No le mires la garganta ni lo acuestes: puede cerrarse del todo. Déjalo con su cuidador en la postura que eligió, llama a quien mejor maneje la vía aérea y después da antibiótico IV.' },
    cuerpo: { t: 'Cuerpo extraño en un bronquio', c: '<ellipse class="lec-f-ambar" cx="84" cy="144" rx="9" ry="6" transform="rotate(-32 84 144)"/>', x: 84, y: 144, ruido: 'Sibilancia', fase: 'e', f: [['Inicio', 'Súbito, con atoramiento'], ['Ruido', 'Sibilancia de un solo lado'], ['Pista', 'Menos ruido respiratorio en ese lado'], ['Conducta', 'Broncoscopia']], n: 'Solo 4 de cada 10 tienen los tres signos (tos, sibilancia y menos ruido de un lado). Una radiografía normal no lo descarta: si la historia convence, necesita broncoscopia.' },
    bronquio: { t: 'Bronquiolitis', c: [[52, 176], [88, 180], [168, 176], [132, 180], [62, 164], [157, 163]].map(([x, y]) => `<circle class="lec-moco" cx="${x}" cy="${y}" r="5.5"/>`).join(''), x: 150, y: 172, ruido: 'Sibilancia', fase: 'e', f: [['Edad', 'Menor de 2 años'], ['Ruido', 'Sibilancias y crépitos en ambos lados'], ['Pista', 'Empieza con rinorrea; suele ser virus sincitial'], ['Conducta', 'Soporte: nariz, líquidos y oxígeno']], n: 'La guía de la AAP no recomienda broncodilatador, adrenalina ni corticoide de rutina. Oxígeno si la saturación baja de 90 %. Vigila apneas en los más pequeños y que logre alimentarse.' }
  };

  /* ---------- Ictericia ---------- */
  const habitual = d => 1.5 + 9 * (d / 3.5) * Math.exp(1 - d / 3.5); // esquema: pico al día 3-4
  const ictericia = s => {
    const v = s.u / 6, lim = s.d <= 1 ? .3 : .2;
    if (s.k === 'si') return { m: 1, t: 'Colestasis: siempre es patológica', c: 'Remite pronto', n: 'Bilirrubina directa alta, heces pálidas u orina oscura significan que la bilis no sale. Descarta atresia de vías biliares: la cirugía de Kasai funciona mejor antes de las 8 semanas. La fototerapia no la corrige.' };
    if (s.d < 1) return { m: 1, t: 'Ictericia en las primeras 24 horas', c: 'Bilirrubina en sangre ya', n: 'Amarillo el primer día es patológico hasta demostrar lo contrario. Piensa en hemólisis por Rh o ABO y pide grupo, Coombs directo y hemograma. No esperes al siguiente control.' };
    if (s.b > 20) return { m: 1, t: 'Bilirrubina muy alta', c: 'Urgencia: fototerapia intensiva', n: 'Riesgo de encefalopatía. Busca letargia, hipotonía, llanto agudo y espalda arqueada. Compara con la curva de exanguinotransfusión: a 2 mg/dL de ese umbral ya necesita cuidado intensivo.' };
    if (v >= lim - 1e-9) return { m: 1, t: 'Sube demasiado rápido', c: 'Busca hemólisis', n: `Desde ${lim === .3 ? '0,3 mg/dL por hora en el primer día' : '0,2 mg/dL por hora después del primer día'} sugiere hemólisis: pide Coombs directo y repite pronto la bilirrubina.` };
    if (s.d >= 14) return { m: 1, t: 'Ictericia prolongada', c: 'Pide bilirrubina total y directa', n: 'A las dos semanas, mide la directa aunque se vea bien. Si es indirecta y toma leche materna, suele ser ictericia por leche materna, que no obliga a suspenderla. Revisa también el tamiz de tiroides.' };
    return { m: 0, t: 'Puede ser fisiológica', c: 'Ubícala en la curva de fototerapia', n: 'Aparece después de las 24 horas, llega al máximo entre los días 2 y 5 y baja sola. Aun así, el número no se interpreta solo: usa la curva según semanas de gestación, horas de vida y factores de riesgo.' };
  };

  /* ---------- Desarrollo motor: ventanas de la OMS [hito, percentil 1, percentil 99, nivel]; gatear no cuenta ---------- */
  const HITOS = [['Sentado', 3.8, 9.2, 1], ['De pie con ayuda', 4.8, 11.4, 2], ['Gatea', 5.2, 13.5, 0], ['Camina con ayuda', 5.9, 13.7, 3], ['De pie solo', 6.9, 16.9, 4], ['Camina solo', 8.2, 17.6, 5]];
  const LOGRO = ['Ninguno', 'Se sienta solo', 'De pie con ayuda', 'Camina con ayuda', 'De pie solo', 'Camina solo'];
  const faltan = s => HITOS.filter(h => h[3] > s.l && s.m > h[2]);
  const DE_PIE = '<ellipse class="lec-bebe" cy="8" rx="13" ry="21"/><circle class="lec-bebe" cy="-28" r="16"/><circle class="lec-pupila" cx="8" cy="-30" r="2.2"/>';
  const PASO = 'M-4 24L-16 50M4 24L16 50';
  const POSE = [
    '<path class="lec-extremo" d="M14 40L30 50M-22 44L-46 50"/><ellipse class="lec-bebe" cx="-6" cy="40" rx="26" ry="12"/><circle class="lec-bebe" cx="30" cy="24" r="16"/><circle class="lec-pupila" cx="38" cy="22" r="2.2"/>',
    '<path class="lec-extremo" d="M-4 44H34M4 14L24 30"/><ellipse class="lec-bebe" cy="26" rx="15" ry="24"/><circle class="lec-bebe" cy="-12" r="17"/><circle class="lec-pupila" cx="8" cy="-14" r="2.2"/>',
    '<path class="lec-eje" d="M22 6H52M48 6V52"/><path class="lec-extremo" d="M-6 24L-8 50M4 24L6 50M4 0L26 4"/>' + DE_PIE,
    `<path class="lec-extremo" d="${PASO}M4 0L26 -20"/><path class="lec-mano" d="M22 -48h12v22q-6 8 -12 0Z"/>` + DE_PIE,
    '<path class="lec-extremo" d="M-6 24L-10 50M5 24L9 50M-8 0L-26 10M8 0L26 10"/>' + DE_PIE,
    `<path class="lec-extremo" d="${PASO}">${anima('d', PASO + ';M-4 24L14 50M4 24L-12 50;' + PASO, 1.2)}</path><path class="lec-extremo" d="M-6 0L-24 -8M6 0L26 -8"/>` + DE_PIE
  ];

  /* ---------- Crecimiento: menores de 5 años, Resolución 2465 de 2016 ---------- */
  const pesoTalla = s => s.e === 'si' || s.w < -3 ? ['Desnutrición aguda severa', 'rojo'] : s.w < -2 ? ['Desnutrición aguda moderada', 'rojo'] : s.w < -1 ? ['Riesgo de desnutrición aguda', 'fuera'] :
    s.w <= 1 ? ['Peso adecuado para la talla', ''] : s.w <= 2 ? ['Riesgo de sobrepeso', 'fuera'] : s.w <= 3 ? ['Sobrepeso', 'rojo'] : ['Obesidad', 'rojo'];
  const tallaEdad = h => h < -2 ? ['Retraso en talla', 'rojo'] : h < -1 ? ['Riesgo de talla baja', 'fuera'] : ['Talla adecuada', ''];
  const notaPT = s => s.e === 'si' ? 'El edema nutricional en ambos pies clasifica como desnutrición severa sin importar el peso: el agua lo disimula. Remite y no uses los planes habituales de hidratación.'
    : s.w < -3 ? 'Riesgo alto de morir por infección, hipoglucemia e hipotermia. Mide también el perímetro del brazo (menos de 11,5 cm es severo) y haz la prueba de apetito.'
    : s.w < -2 ? 'Perdió peso hace poco o no lo ganó. Busca infección, falta de alimento y signos de peligro, e inicia el manejo nutricional con control cercano.'
    : s.h < -2 ? 'El cuerpo guarda proporción, por eso el peso para la talla puede ser normal. Refleja un problema de meses o años: alimentación, infecciones repetidas o enfermedad crónica.'
    : s.w > 2 ? 'Revisa bebidas azucaradas, pantallas, sueño y actividad de toda la familia. No se hace dieta restrictiva a un niño pequeño.'
    : Math.abs(s.w) > 1 || s.h < -1 ? 'Todavía no es enfermedad: es el mejor momento para actuar. Revisa la alimentación y adelanta el próximo control.'
    : 'Lo más útil es la tendencia: un niño que va cruzando hacia abajo los carriles de la curva preocupa más que uno que siempre ha sido pequeño.';
  const PASO_Z = 21.5, zonas = [[-4, -2, 'rojo'], [-2, -1, 'ambar'], [-1, 1, 'verde'], [1, 2, 'ambar'], [2, 4, 'rojo']], zonasT = [[-4, -2, 'rojo'], [-2, -1, 'ambar'], [-1, 4, 'verde']];
  const regla = (y, t, z, zs, [nombre, tono]) => txt(212, y - 14, t, 'lec-chico', 'start') +
    zs.map(([a, b, c]) => `<rect class="lec-f-${c}" fill-opacity=".55" x="${298 + a * PASO_Z}" y="${y - 5}" width="${(b - a) * PASO_Z - 1}" height="10"/>`).join('') +
    [-3, -2, 0, 2, 3].map(v => txt(298 + v * PASO_Z, y + 19, coma(v, 0), 'lec-chico')).join('') + `<path class="lec-f-blanco" d="M${298 + z * PASO_Z} ${y + 4}l-6 -13h12Z"/>` + txt(212, y + 40, nombre, 'lec-chico ' + tono, 'start');

  const siNo = [['no', 'No'], ['si', 'Sí']], opciones = ts => ts.map((t, i) => [i, t]);

  window.ESTUDIO_LECCIONES.push(
    {
      id: 'ped-reanimacion', area: 'pediatria', icono: 'fa-stopwatch', titulo: 'Reanimación neonatal', gancho: 'Cambia la frecuencia y mira qué toca hacer en cada momento',
      fuente: 'AHA/AAP 2025: reanimación neonatal, y resúmenes del NRP 9.ª edición. Simplificado: sigue el algoritmo de tu sala',
      controles: [
        { k: 'e', label: 'Momento', val: 'inicio', ops: [['inicio', 'Primer minuto'], ['vpp', 'Ya ventilé 30 s'], ['comp', 'Ya comprimí 60 s']] },
        { k: 'r', label: '¿Respira o llora?', val: 'no', ops: siNo },
        { k: 'fc', label: 'Frecuencia cardíaca', val: 80, min: 30, max: 160, step: 10, u: '/min', d: 0 }
      ],
      presets: [['Nace llorando', { e: 'inicio', r: 'si', fc: 140 }], ['No respira', { e: 'inicio', r: 'no', fc: 80 }], ['Ventilado, FC 80', { e: 'vpp', r: 'no', fc: 80 }], ['Ventilado, FC 40', { e: 'vpp', r: 'no', fc: 40 }], ['Comprimido, FC 40', { e: 'comp', r: 'no', fc: 40 }], ['Se recupera', { e: 'vpp', r: 'si', fc: 130 }]],
      dibuja: s => {
        const R = rcp(s), llora = s.r === 'si', comprime = R.a === 'comp' || R.a === 'adre';
        return en(104, 128, bebe({
          piel: mezcla(AZUL, ROSA, (s.fc - 40) / 90), ojos: llora ? 'abierto' : 'cerrado', boca: llora ? 'M-7 -55Q0 -42 7 -55Q0 -58 -7 -55Z' : 'M-5 -53H5', torax: respira(R.a === 'piel' ? 1.3 : comprime ? 2 : 1.5),
          sobre: OMBLIGO + (comprime ? MANOS : '') + (R.a === 'piel' ? '' : MASCARA) + (R.a === 'adre' ? JERINGA : '')
        }), .98) +
          `<g transform="translate(232 34)"><path class="lec-corazon lec-late" style="--d:${(60 / s.fc).toFixed(2)}s" d="M0 12C-20 -2 -12 -17 0 -8C12 -17 20 -2 0 12Z"/></g>` + txt(256, 42, s.fc, 'lec-grande', 'start') + txt(306, 42, 'por minuto', 'lec-chico', 'start') +
          txt(212, 74, 'Saturación esperada', 'lec-chico', 'start') +
          SPO2.map(([m, a, b], i) => txt(248, 97 + i * 23, m + ' min', 'lec-chico', 'end') + `<rect class="lec-caja" x="256" y="${87 + i * 23}" width="80" height="13" rx="4"/><rect class="lec-f-verde" x="${256 + (a - 60) * 2}" y="${88 + i * 23}" width="${(b - a) * 2}" height="11" rx="3"/>` + txt(342, 97 + i * 23, a + '-' + b + ' %', 'lec-chico', 'start')).join('') +
          txt(212, 216, 'Sensor en la mano derecha', 'lec-chico', 'start');
      },
      lee: s => { const R = rcp(s); return { t: R.t, f: [['Momento', ETAPA[s.e]], ['Cómo', R.h]], n: R.n }; },
      quiz: [
        ['Recién nacido que no respira tras secarlo y estimularlo. FC 80. ¿Qué haces?', ['Ventilar con presión positiva', 'Compresiones torácicas', 'Adrenalina', 'Seguir estimulando'], 'El problema del recién nacido casi siempre es el pulmón. Ventilar bien sube la frecuencia.'],
        ['FC 50 después de 30 segundos de ventilación que sí mueve el tórax. ¿Sigue?', ['Compresiones 3:1 con oxígeno al 100 %', 'Adrenalina antes de comprimir', 'Compresiones 15:2', 'Esperar otro minuto'], 'Por debajo de 60 pese a ventilar bien, se comprime: 3 compresiones por 1 ventilación.'],
        ['A los 2 minutos satura 68 % y la frecuencia es de 140. ¿Qué piensas?', ['Es lo esperado para ese minuto', 'Necesita oxígeno al 100 %', 'Hay que intubarlo', 'Tiene cardiopatía cianótica'], 'A los 2 minutos la meta es 65 a 70 %. Tarda unos 10 minutos en llegar a 85-95 %.']
      ]
    },
    {
      id: 'ped-silverman', area: 'pediatria', icono: 'fa-lungs', titulo: 'Silverman-Andersen', gancho: 'Mira moverse cada signo mientras suma el puntaje',
      fuente: 'Escala de Silverman y Andersen, con los mismos rangos de la calculadora de la app. No reemplaza la saturación',
      controles: SILVER.map(([k, label, , ops]) => ({ k, label, val: 0, ops: opciones(ops) })),
      presets: [['Sin dificultad', { t: 0, i: 0, x: 0, a: 0, q: 0 }], ['Leve', { t: 0, i: 1, x: 1, a: 1, q: 0 }], ['Moderada', { t: 1, i: 1, x: 1, a: 1, q: 1 }], ['Severa', { t: 2, i: 2, x: 2, a: 2, q: 2 }]],
      dibuja: s => {
        const T = total(s), seg = T > 6 ? 1.1 : T > 3 ? 1.3 : T ? 1.5 : 1.8;
        const hunde = (n, d, w) => n ? `<path class="lec-hunde" stroke-width="${w * n}" d="${d}">${anima('opacity', n > 1 ? '.15;1;.15' : '0;.6;0', seg)}</path>` : '';
        const nariz = [-1, 1].map(l => `<ellipse class="lec-pupila" cx="${l * 4}" cy="-61" ry="1.8" rx="2">${s.a ? anima('rx', `2;${2 + 1.7 * s.a};2`, seg) : ''}</ellipse>`).join('');
        const queja = [0, 1, 2].slice(0, s.q && s.q + 1).map(i => `<path class="lec-onda" ${s.q === 1 ? 'stroke-dasharray="2 4"' : ''} d="M${14 + i * 9} -62q7 9 0 18">${anima('opacity', '0;0;1;0', seg)}</path>`).join('');
        const cuerpo = '<path class="lec-extremo" d="M-32 -20Q-58 -8 -54 20M32 -20Q58 -8 54 20M-18 58Q-40 76 -30 92M18 58Q40 76 30 92"/>' +
          `<g>${transforma('scale', ['1 1;1.05 1.02;1.1 1.03;1.05 1.02;1 1', '1 1;1 1;1.03 1;1.08 1.02;1 1', '1 1;.94 1;.88 .98;.94 1;1 1'][s.t], seg)}<path class="lec-bebe" d="M-32 -30Q0 -40 32 -30Q39 -8 35 14H-35Q-39 -8 -32 -30Z"/></g>` +
          `<g transform="translate(0 34)"><g>${transforma('scale', s.t ? '1 1;1.08 1.03;1.15 1.06;1.08 1.03;1 1' : '1 1;1.05 1.02;1.1 1.03;1.05 1.02;1 1', seg)}<path class="lec-bebe" d="M-35 -20H35Q38 28 0 32Q-38 28 -35 -20Z"/></g></g>` +
          hunde(s.i, 'M-31 -10Q-24 -6 -17 -10M-32 0Q-25 4 -18 0M31 -10Q24 -6 17 -10M32 0Q25 4 18 0', 2) + hunde(s.x, 'M-8 6L0 20L8 6', 2.2) + OMBLIGO +
          `<circle class="lec-bebe" cy="-70" r="31"/>${ojosDe(T > 6 ? 'cerrado' : 'abierto')}${nariz}<path class="lec-boca fina" d="${s.q ? 'M-5 -51Q0 -44 5 -51Q0 -54 -5 -51Z' : 'M-6 -51Q0 -47 6 -51'}"/>${queja}`;
        return en(112, 126, cuerpo) + SILVER.map(([k, , corto], i) => txt(290, 38 + i * 28, corto, 'lec-chico', 'end') + [0, 1].map(j => `<rect class="lec-caja ${j < s[k] ? 'roja' : 'off'}" x="${302 + j * 26}" y="${26 + i * 28}" width="21" height="17" rx="4"/>`).join('') + txt(368, 39 + i * 28, s[k])).join('') +
          '<path class="lec-eje" d="M222 168H384"/>' + txt(290, 200, 'Total', 'lec-chico', 'end') + txt(334, 204, T + ' / 10', 'lec-grande');
      },
      lee: s => {
        const T = total(s);
        return {
          t: T > 6 ? 'Dificultad severa' : T > 3 ? 'Dificultad moderada' : T ? 'Dificultad leve' : 'Sin signos de dificultad', f: [['Puntaje', T + ' de 10'], ['Rango', T > 6 ? '7 a 10' : T > 3 ? '4 a 6' : T ? '1 a 3' : '0']],
          n: T > 6 ? 'Puede fallar en minutos: pide ayuda, da soporte ventilatorio y remite. Si se cansa, los signos disminuyen aunque empeore.'
            : T > 3 ? 'Necesita soporte, con frecuencia CPAP, y buscar la causa: membrana hialina, taquipnea transitoria, neumonía o neumotórax. Repite el puntaje.'
              : T ? 'Vigila la saturación y repite el puntaje. La tendencia dice más que un número aislado.' : 'Tórax y abdomen suben juntos. A diferencia del Apgar, aquí más puntos es peor.'
        };
      },
      quiz: [
        ['Silverman de 8. ¿Qué significa?', ['Dificultad severa', 'Buen estado, como en el Apgar', 'Dificultad leve', 'No necesita soporte'], 'Va al revés del Apgar: 0 es normal y 10 es lo peor.'],
        ['El abdomen sube y el tórax se hunde. ¿Cuántos puntos da ese signo?', ['2', '0', '1', '4'], 'Es la respiración en balancín: el diafragma jala hacia adentro un tórax blando.'],
        ['¿Para qué sirve el quejido?', ['Mantiene abiertos los alvéolos al espirar', 'Expulsa secreciones', 'Es llanto por dolor', 'Aumenta el flujo inspiratorio'], 'Al cerrar parcialmente la glotis conserva presión al final de la espiración, como un CPAP propio.']
      ]
    },
    {
      id: 'ped-ictericia', area: 'pediatria', icono: 'fa-sun', titulo: 'Ictericia neonatal', gancho: 'Mueve los días y la bilirrubina: ¿fisiológica o no?',
      fuente: 'AAP 2022, resumen en AAFP 2023; StatPearls: ictericia neonatal. La curva punteada es un esquema: no sirve para decidir fototerapia',
      controles: [
        { k: 'd', label: 'Edad', val: 3, min: .5, max: 21, step: .5, u: ' días', d: 1 },
        { k: 'b', label: 'Bilirrubina total', val: 9, min: 5, max: 25, step: .5, u: ' mg/dL', d: 1 },
        { k: 'u', label: 'Cuánto subió en 6 horas', val: .4, min: 0, max: 3, step: .2, u: ' mg/dL', d: 1 },
        { k: 'k', label: 'Directa alta o heces pálidas', val: 'no', ops: siNo }
      ],
      presets: [['Día 3, sube lento', { d: 3, b: 9, u: .4, k: 'no' }], ['12 horas de vida', { d: .5, b: 7, u: 1.4, k: 'no' }], ['Sube rápido', { d: 2, b: 13, u: 1.8, k: 'no' }], ['Muy alta', { d: 5, b: 22, u: .4, k: 'no' }], ['Tres semanas', { d: 21, b: 9, u: 0, k: 'no' }], ['Heces pálidas', { d: 21, b: 11, u: 0, k: 'si' }]],
      dibuja: s => {
        const J = ictericia(s), c = J.m ? 'rojo' : 'verde', X = d => 212 + d * 8.2, Y = b => 188 - b * 6;
        const higado = `<path class="lec-tubo-bilis" d="M-6 18Q-2 28 6 34"/><path class="lec-organo ${s.k === 'si' ? 'mal' : ''}" d="M-26 2Q-10 -8 20 2Q14 16 -8 18Q-28 18 -26 2Z"/>` + (s.k === 'si' ? '<path class="lec-equis" d="M-7 22l12 10M5 22l-12 10"/>' : `<circle class="lec-f-verde" r="3" cx="-6" cy="18">${anima('cy', '18;36', 1.6)}${anima('cx', '-6;6', 1.6)}</circle>`);
        return en(98, 114, bebe({ piel: mezcla(ROSA, AMARILLO, (s.b - 2) / 16), torax: respira(1.6), sobre: higado }), .9) + txt(98, 224, 'Hígado y bilis', 'lec-chico') +
          `<rect class="lec-peligro" x="212" y="38" width="8.2" height="150"/><rect class="lec-banda" x="${X(14)}" y="38" width="${(X(21) - X(14)).toFixed(1)}" height="150"/>` +
          `<path class="lec-eje" d="M212 38V188H388"/><path class="lec-linea fant" d="${curva(x => Y(habitual((x - 212) / 8.2)), 212, 384, 60)}"/>` +
          [0, 7, 14, 21].map(d => txt(X(d), 204, d, 'lec-chico')).join('') + [10, 20].map(b => txt(207, Y(b) + 4, b, 'lec-chico', 'end')).join('') + txt(300, 222, 'Días de vida', 'lec-chico') + txt(212, 22, 'Bilirrubina (mg/dL)', 'lec-chico', 'start') +
          `<path class="lec-cursor" d="M${X(s.d)} 38V188"/><path class="lec-linea ${c}" d="M${X(s.d - .25).toFixed(1)} ${Y(s.b - s.u).toFixed(1)}L${X(s.d).toFixed(1)} ${Y(s.b)}"/><circle class="lec-punto ${c}" cx="${X(s.d)}" cy="${Y(s.b)}" r="6">${anima('r', '6;8;6', 1.4)}</circle>`;
      },
      lee: s => { const J = ictericia(s); return { t: J.t, f: [['Velocidad', coma(s.u / 6, 2) + ' mg/dL por hora'], ['Conducta', J.c]], n: J.n }; },
      quiz: [
        ['Recién nacido amarillo a las 12 horas de vida. ¿Qué haces?', ['Bilirrubina en sangre y buscar hemólisis', 'Control en 48 horas', 'Baños de sol', 'Suspender la leche materna'], 'La ictericia del primer día es patológica hasta demostrar lo contrario.'],
        ['Tres semanas, amarillo y con heces pálidas. ¿Qué no puedes dejar pasar?', ['Atresia de vías biliares', 'Ictericia fisiológica', 'Ictericia por leche materna', 'Incompatibilidad ABO'], 'La cirugía funciona mejor antes de las 8 semanas: mide la directa y remite.'],
        ['¿Con qué decides la fototerapia?', ['Bilirrubina en la curva según gestación, horas y riesgo', 'Qué tan abajo llega el color amarillo', 'Un valor fijo de 12 mg/dL', 'Solo el peso'], 'El color engaña, sobre todo en piel oscura. El umbral cambia con cada hora de vida.']
      ]
    },
    {
      id: 'ped-hidratacion', area: 'pediatria', icono: 'fa-glass-water', titulo: 'Deshidratación: Planes A, B y C', gancho: 'Cambia los signos del niño y mira el plan y el volumen',
      fuente: 'AIEPI y planes de rehidratación de la OMS (MSF, apéndice 14). No aplica a menores de 2 meses ni a desnutrición aguda severa',
      controles: [
        { k: 'e', label: 'Estado', val: 1, ops: opciones(['Alerta', 'Irritable', 'Letárgico']) },
        { k: 'o', label: 'Ojos hundidos', val: 'si', ops: siNo },
        { k: 'b', label: 'Al ofrecerle líquido', val: 1, ops: opciones(['Bebe normal', 'Bebe con mucha sed', 'No puede beber']) },
        { k: 'p', label: 'Pliegue del abdomen', val: 1, ops: opciones(['Vuelve al instante', 'Lento', 'Más de 2 segundos']) },
        { k: 'm', label: 'Edad', val: 'no', ops: [['no', 'Menor de 1 año'], ['si', '1 año o más']] },
        { k: 'kg', label: 'Peso', val: 8, min: 4, max: 20, step: 1, u: ' kg', d: 0 }
      ],
      presets: [['Sin deshidratación', { e: 0, o: 'no', b: 0, p: 0 }], ['Algún grado', { e: 1, o: 'si', b: 1, p: 1 }], ['Grave, lactante', { e: 2, o: 'si', b: 2, p: 2, m: 'no', kg: 8 }], ['Grave, 2 años', { e: 2, o: 'si', b: 2, p: 2, m: 'si', kg: 12 }]],
      dibuja: s => {
        const P = deshidrata(s), h = s.o === 'si', c = { A: 'verde', B: 'ambar', C: 'rojo' }[P];
        const ojo = l => (h ? `<ellipse class="lec-hundido" cx="${l * 23}" cy="-4" rx="17" ry="14"/>` : '') + (s.e === 2 ? `<path class="lec-cerrado" d="M${l * 23 - 10} -3q10 6 20 0"/>` : `<ellipse class="lec-esclera" cx="${l * 23}" cy="-4" rx="11" ry="${h ? 6 : 8}"/><circle class="lec-pupila" cx="${l * 23}" cy="-4" r="4.5"/>`) +
          (s.e === 1 ? `<path class="lec-arruga" d="M${l * 34} -24L${l * 13} -17"/>` : '');
        const cara = `<g>${s.e === 1 ? transforma('rotate', '-4;4;-4', .9) : ''}<circle class="lec-cara" cx="-52" cy="2" r="9"/><circle class="lec-cara" cx="52" cy="2" r="9"/><ellipse class="lec-cara" rx="52" ry="55"/>${ojo(-1)}${ojo(1)}<path class="lec-arruga" d="M-4 12q4 4 8 0"/><path class="lec-boca" d="${['M-15 27Q0 39 15 27', 'M-13 34Q0 22 13 34', 'M-11 30H11'][s.e]}"/></g>`;
        const ALTO = 'M-42 14Q-10 14 -5 -12Q0 -22 5 -12Q10 14 42 14', PLANO = 'M-42 14Q-10 14 -5 14Q0 14 5 14Q10 14 42 14';
        const pliegue = `<path class="lec-piel" d="${ALTO}"><animate attributeName="d" values="${ALTO};${ALTO};${PLANO};${PLANO}" keyTimes="0;.15;${[.2, .45, .85][s.p]};1" dur="4s" repeatCount="indefinite"/></path>`;
        const vaso = '<clipPath id="lec-cx-vaso"><path d="M-14 -20H14L10 22H-10Z"/></clipPath>' + `<g clip-path="url(#lec-cx-vaso)"><rect class="lec-agua" x="-16" width="32" height="46" y="-14">${s.b < 2 ? anima('y', '-14;22;22', [4, 1.4][s.b]) : ''}</rect></g><path class="lec-borde" d="M-14 -20L-10 22H10L14 -20"/>` + (s.b === 2 ? '<path class="lec-equis" d="M-12 -12l24 26M12 -12l-24 26"/>' : '');
        return en(84, 82, cara) + en(186, 92, vaso) + en(302, 62, `<circle class="lec-lupa" r="46"/>${pliegue}`) + txt(302, 128, 'Pliegue', 'lec-chico') + txt(186, 136, 'Bebe', 'lec-chico') +
          `<rect class="lec-caja ${P === 'C' ? 'roja' : ''}" x="14" y="160" width="372" height="54" rx="12"/><circle class="lec-punto ${c}" cx="44" cy="187" r="15"/>` + txt(44, 191, P, 'lec-tinta') + txt(72, 182, 'Plan ' + P, 'lec-chico', 'start') + txt(72, 201, { A: 'En casa', B: 'Suero oral, vigilado', C: 'Líquidos en vena ya' }[P], '', 'start') +
          txt(374, 193, { A: '50-100 mL por diarrea', B: mL(75 * s.kg) + ' en 4 h', C: mL(100 * s.kg) + ' IV' }[P], P === 'A' ? '' : 'lec-medio', 'end');
      },
      lee: s => {
        const P = deshidrata(s), r = s.m === 'si';
        return P === 'C' ? { t: 'Deshidratación grave: Plan C', f: [['Primero (30 mL/kg)', mL(30 * s.kg) + (r ? ' en 30 min' : ' en 1 hora')], ['Después (70 mL/kg)', mL(70 * s.kg) + (r ? ' en 2,5 horas' : ' en 5 horas')], ['Líquido', 'Lactato de Ringer o salina 0,9 %']], n: 'Dos o más signos graves. Repite la primera carga si el pulso radial sigue débil. Reevalúa cada 15 a 30 minutos y da suero oral apenas pueda beber. Nunca uses solo dextrosa.' }
          : P === 'B' ? { t: 'Algún grado de deshidratación: Plan B', f: [['Suero oral (75 mL/kg)', mL(75 * s.kg) + ' en 4 horas'], ['Por hora', mL(75 * s.kg / 4)]], n: 'Dáselo con cuchara o en sorbos, bajo observación. Si vomita, espera 5 a 10 minutos y sigue más despacio. Continúa la leche materna. A las 4 horas vuelve a clasificar.' }
            : { t: 'Sin deshidratación: Plan A', f: [['Tras cada diarrea', r ? '50 a 100 mL (100 a 200 desde los 2 años)' : '50 a 100 mL'], ['Zinc', r ? '20 mg al día' : '10 mg al día; 20 mg desde los 6 meses'], ['Por', '10 a 14 días']], n: 'Un solo signo no alcanza para clasificarlo como deshidratado. En casa: más líquidos, seguir comiendo, zinc y volver si no puede beber, empeora, tiene fiebre o sangre en las heces.' };
      },
      quiz: [
        ['Irritable, ojos hundidos, bebe con avidez. Pesa 10 kg. ¿Qué haces?', ['750 mL de suero oral en 4 horas', '1.000 mL IV en 30 minutos', '100 mL y a casa', 'Dextrosa al 5 % IV'], 'Dos o más signos sin ser graves: Plan B, 75 mL por kilo en 4 horas.'],
        ['Lactante de 8 meses y 8 kg, letárgico y con pliegue muy lento. ¿Primera carga?', ['240 mL en 1 hora', '240 mL en 30 minutos', '600 mL en 4 horas', '80 mL en 1 hora'], 'Son 30 mL por kilo. En menores de 1 año, en una hora; de 1 año en adelante, en 30 minutos.'],
        ['¿Cómo hidratas a un niño con desnutrición aguda severa y diarrea?', ['Con un esquema especial, más lento y hospitalario', 'Con el Plan C de rutina', 'Con el Plan B habitual', 'Con gaseosa sin gas'], 'Retiene sodio y su corazón tolera mal las cargas. Los planes A, B y C no le aplican.']
      ]
    },
    {
      id: 'ped-respiracion', area: 'pediatria', icono: 'fa-wind', titulo: '¿Respira rápido?', gancho: 'El pecho se mueve a la frecuencia real: cuenta y clasifica',
      fuente: 'AIEPI/OMS: tos o dificultad para respirar en menores de 5 años. Tiraje y amoxicilina según MinSalud Colombia',
      controles: [
        { k: 'm', label: 'Edad', val: 8, min: 0, max: 59, step: 1, u: ' meses', d: 0 },
        { k: 'fr', label: 'Respiraciones por minuto', val: 56, min: 20, max: 80, step: 2, u: '', d: 0 },
        { k: 't', label: 'Tiraje subcostal', val: 'no', ops: siNo },
        { k: 'g', label: 'Signo general de peligro', val: 'no', ops: siNo }
      ],
      presets: [['1 mes, FR 54', { m: 1, fr: 54, t: 'no', g: 'no' }], ['8 meses, FR 54', { m: 8, fr: 54, t: 'no', g: 'no' }], ['2 años, FR 44', { m: 24, fr: 44, t: 'no', g: 'no' }], ['2 años con tiraje', { m: 24, fr: 48, t: 'si', g: 'no' }], ['No puede beber', { m: 10, fr: 60, t: 'si', g: 'si' }]],
      dibuja: s => {
        const u = umbral(s.m), rap = s.fr >= u, seg = (60 / s.fr).toFixed(2), Y = f => 196 - (f - 20) * 2.7;
        const tiraje = s.t === 'si' ? `<path class="lec-hunde" stroke-width="5" d="M-30 22Q0 2 30 22">${anima('opacity', '.1;1;.1', seg)}</path>` : '';
        return en(104, 114, bebe({ torax: transforma('scale', '1 1;1.1 1.04;1 1', seg), sobre: tiraje + OMBLIGO, ojos: s.g === 'si' ? 'cerrado' : 'abierto' }), .92) + txt(104, 224, 'Velocidad real', 'lec-chico') +
          `<rect class="lec-caja off" x="246" y="${Y(80)}" width="26" height="162" rx="8"/><rect class="lec-f-${rap ? 'rojo' : 'verde'}" x="249" y="${Y(s.fr).toFixed(1)}" width="20" height="${(196 - Y(s.fr)).toFixed(1)}" rx="5"/>` +
          [[60, '< 2 meses'], [50, '2-11 meses'], [40, '1-4 años']].map(([v, t]) => { const on = v === u ? 'lec-chico fuera' : 'lec-chico'; return `<path class="lec-linea ${v === u ? 'ambar' : 'fant'}" d="M238 ${Y(v)}H280"/>` + txt(286, Y(v) + 4, `${v} · ${t}`, on, 'start') + (v === u ? txt(232, Y(v) + 4, 'Rápida', on, 'end') : ''); }).join('') +
          txt(259, 218, s.fr + ' por minuto', rap ? 'lec-chico rojo' : 'lec-chico');
      },
      lee: s => {
        const u = umbral(s.m), rap = s.fr >= u, t = s.t === 'si', g = s.g === 'si', f = [['Edad', edadTxt(s.m)], ['Límite', u + ' o más es rápida'], ['Este niño', s.fr + (rap ? ': rápida' : ': no es rápida')]];
        if (s.m < 2) return rap || t || g ? { t: 'Posible infección grave', f, n: 'En menores de 2 meses cualquiera de estos signos obliga a hospitalizar o remitir, con la primera dosis de antibiótico antes del traslado. Si la cuenta da 60 o más, repítela: respiran de forma irregular.' } : { t: 'Sin respiración rápida', f, n: 'Es normal que respiren rápido y con pausas cortas. Cuenta siempre un minuto completo, tranquilo y sin comer.' };
        if (g || t) return { t: 'Neumonía grave: remite', f, n: (g ? '' : 'En Colombia el tiraje subcostal ya clasifica como grave, aunque la OMS permite tratarlo en casa si no hay signos de peligro. ') + 'Signos de peligro: no puede beber, vomita todo, convulsiona o está letárgico. También cuenta el estridor en reposo. Da la primera dosis de antibiótico, oxígeno si lo necesita y trasládalo.' };
        if (rap) return { t: 'Neumonía', f, n: 'Amoxicilina oral, 90 mg/kg al día repartidos en 2 o 3 tomas por 5 días, y control en 2 días. Mide la saturación: si es menor de 92 %, es grave. La fiebre y el llanto aceleran la respiración: cuenta de nuevo cuando esté tranquilo.' };
        return { t: 'Tos o resfriado', f, n: 'Sin respiración rápida, tiraje ni signos de peligro no necesita antibiótico. Líquidos, lavado nasal y volver si respira rápido, no puede beber o empeora.' };
      },
      quiz: [
        ['Una FR de 48 es rápida en un niño de…', ['2 años', '8 meses', '1 mes', '5 meses'], 'Desde el año el límite es 40; de 2 a 11 meses, 50; antes de los 2 meses, 60.'],
        ['8 meses, tos, FR 56, sin tiraje y come bien. ¿Qué haces?', ['Amoxicilina oral y control en 2 días', 'Hospitalizar para penicilina IV', 'Salbutamol y jarabe para la tos', 'Solo acetaminofén'], 'Respiración rápida sin signos de peligro: neumonía de manejo ambulatorio.'],
        ['¿Cómo se cuenta la frecuencia respiratoria?', ['Un minuto completo con el niño tranquilo', '10 segundos por 6', 'Mientras llora', 'Con el niño comiendo'], 'Respiran irregular: contar pocos segundos y multiplicar engaña.']
      ]
    },
    {
      id: 'ped-ruido', area: 'pediatria', icono: 'fa-ear-listen', titulo: '¿Dónde está el ruido?', gancho: 'Crup, epiglotitis, cuerpo extraño o bronquiolitis según dónde suena',
      fuente: 'AAFP 2018 y 2026: crup; Manual Merck: epiglotitis; AAP 2014: bronquiolitis; PMC4896653: cuerpo extraño',
      controles: [{ k: 'x', label: 'Problema', val: 'crup', ops: [['normal', 'Normal'], ['crup', 'Crup'], ['epi', 'Epiglotitis'], ['cuerpo', 'Cuerpo extraño'], ['bronquio', 'Bronquiolitis']] }],
      dibuja: s => {
        const R = RUIDO[s.x], X = 244, W = 68, i = R.fase === 'i', e = R.fase === 'e', onda = (x0, alto) => curva(x => 96 - alto * Math.sin(Math.PI * (x - x0) / W) * Math.sin((x - x0) * 1.7), x0, x0 + W, 110);
        const demora = (a, t) => a.replace('/>', ` begin="-${t}s"/>`);
        const aire = [0, 1, 2].map(k => `<circle class="lec-burbuja" r="3" cx="110" cy="24">${demora(anima('cy', '24;108;24', 3), k * .22)}</circle>`).join('');
        const ondas = R.ruido ? [0, .5, 1].map(t => `<circle class="lec-onda" cx="${R.x}" cy="${R.y}" r="14">${demora(anima('r', '12;40', 1.5), t)}${demora(anima('opacity', '.9;0', 1.5), t)}</circle>`).join('') : '';
        return `<path class="lec-pulmon" d="M96 100C52 92 26 140 30 196C44 208 80 206 98 192ZM124 100C168 92 194 140 190 196C176 208 140 206 122 192Z"/><path class="lec-tubo-aire borde" d="${TUBOS}"/><path class="lec-tubo-aire" d="${TUBOS}"/><path class="lec-epiglotis" d="M101 40Q110 30 119 40"/><path class="lec-cuerdas" d="M103 54H107M113 54H117"/>${R.c}${aire}${ondas}` +
          txt(134, 41, 'Epiglotis', 'lec-chico', 'start') + txt(134, 58, 'Cuerdas', 'lec-chico', 'start') + txt(6, 106, 'Tórax', 'lec-chico', 'start') + '<path class="lec-marca" d="M6 90H206"/>' +
          `<rect class="lec-f-celeste" fill-opacity="${i ? .22 : .07}" x="${X}" y="56" width="${W}" height="80"/><rect class="lec-f-ambar" fill-opacity="${e ? .22 : .07}" x="${X + W + 2}" y="56" width="${W}" height="80"/>` +
          `<path class="lec-linea ${i ? 'azul' : 'fant'}" d="${onda(X, i ? 32 : 3)}"/><path class="lec-linea ${e ? 'ambar' : 'fant'}" d="${onda(X + W + 2, e ? 32 : 3)}"/>` +
          `<path class="lec-cursor" d="M0 56V136">${transforma('translate', `${X} 0;${X + 2 * W} 0`, 3)}</path>` + txt(X + W / 2, 48, 'Inspira', 'lec-chico') + txt(X + 1.5 * W, 48, 'Espira', 'lec-chico') +
          txt(X + W, 168, R.ruido || 'Sin ruido', 'lec-grande') + txt(X + W, 190, i ? 'Fuera del tórax' : e ? 'Dentro del tórax' : 'El aire pasa libre', 'lec-chico');
      },
      lee: s => { const R = RUIDO[s.x]; return { t: R.t, f: R.f, n: R.n }; },
      quiz: [
        ['Niño que babea, con fiebre alta, voz apagada e inclinado hacia adelante. ¿Qué evitas?', ['Mirarle la garganta con bajalenguas', 'Dejarlo con su mamá', 'Llamar a anestesia', 'Dejarlo sentado'], 'Examinar la garganta puede cerrar del todo la vía aérea. Primero se asegura, en quirófano.'],
        ['Tos perruna y estridor solo al llorar. ¿Tratamiento?', ['Dexametasona dosis única', 'Antibiótico', 'Salbutamol', 'Nada, solo vapor'], 'El corticoide sirve en todos los grados de crup. La adrenalina se reserva para estridor en reposo.'],
        ['3 años, sibilancia de un solo lado desde que comía maní. ¿Qué sigue?', ['Broncoscopia, aunque la radiografía sea normal', 'Salbutamol y control en una semana', 'Dexametasona para crup', 'Antibiótico por 5 días'], 'Inicio súbito con atoramiento es cuerpo extraño hasta demostrar lo contrario.']
      ]
    },
    {
      id: 'ped-desarrollo', area: 'pediatria', icono: 'fa-child-reaching', titulo: 'De sentarse a caminar', gancho: 'Mueve la edad y mira qué hitos ya deberían estar',
      fuente: 'OMS 2006: ventanas de logro de seis hitos motores (percentiles 1 y 99). Solo mide lo motor grueso: evalúa también lenguaje y conducta social',
      controles: [
        { k: 'm', label: 'Edad', val: 9, min: 1, max: 18, step: .5, u: ' meses', d: 1 },
        { k: 'l', label: 'Lo máximo que logra', val: 1, ops: opciones(LOGRO) }
      ],
      presets: [['5 meses, no se sienta', { m: 5, l: 0 }], ['10 meses, no se sienta', { m: 10, l: 0 }], ['12 meses, camina con ayuda', { m: 12, l: 3 }], ['15 meses, no camina solo', { m: 15, l: 4 }], ['18 meses, no camina solo', { m: 18, l: 4 }]],
      dibuja: s => {
        const X = m => 128 + m * 14.4, falta = faltan(s);
        return en(62, 130, `<path class="lec-eje" d="M-56 54H58"/>${POSE[s.l]}`) + txt(62, 30, coma(s.m, s.m % 1 ? 1 : 0), 'lec-grande') + txt(62, 46, s.m === 1 ? 'mes' : 'meses', 'lec-chico') + txt(62, 208, LOGRO[s.l], 'lec-chico') +
          HITOS.map((h, i) => { const y = 22 + i * 28; return `<rect class="lec-hito ${h[3] && h[3] <= s.l ? 'ya' : falta.includes(h) ? 'mal' : ''}" x="${X(h[1]).toFixed(1)}" y="${y}" width="${((h[2] - h[1]) * 14.4).toFixed(1)}" height="21" rx="6"/>` + txt(X((h[1] + h[2]) / 2).toFixed(1), y + 14, h[0], 'lec-chico'); }).join('') +
          `<path class="lec-eje" d="M${X(0)} 194H${X(18)}"/>` + [0, 3, 6, 9, 12, 15, 18].map(m => txt(X(m), 209, m, 'lec-chico')).join('') + `<path class="lec-linea ambar" d="M${X(s.m)} 14V194"/>` + txt(X(9), 225, 'Edad en meses', 'lec-chico');
      },
      lee: s => {
        const F = faltan(s), sig = HITOS.find(h => h[3] === s.l + 1);
        return F.length ? { t: 'Necesita evaluación', f: [['Falta', F.map(h => h[0]).join(', ')], ['99 de cada 100 lo logran antes de', coma(F[0][2]) + ' meses']], n: 'Pasó el límite de la ventana. No esperes a "ver si madura": examina tono, fuerza, reflejos y simetría, pregunta por el parto y remite. Corrige la edad si nació prematuro.' }
          : { t: 'Dentro de lo esperado', f: [['Logra', LOGRO[s.l]], ['Sigue', sig ? sig[0] + ', hasta los ' + coma(sig[2]) + ' meses' : 'Correr y subir escalones']], n: s.l === 5 ? 'Completó los hitos motores gruesos. Sigue el lenguaje: puede retrasarse aunque lo motor vaya bien.' : 'La ventana es amplia a propósito: niños sanos caminan solos entre los 8 y los 17 meses. Perder algo que ya hacía es señal de alarma a cualquier edad.' };
      },
      quiz: [
        ['14 meses, se para solo pero aún no camina solo. ¿Qué dices?', ['Está dentro de la ventana normal', 'Tiene retraso motor', 'Necesita resonancia', 'Hay que usar caminador'], 'La ventana para caminar solo llega hasta los 17,6 meses.'],
        ['10 meses y todavía no se sienta sin apoyo. ¿Qué haces?', ['Evaluar y remitir', 'Esperar hasta los 18 meses', 'Tranquilizar: es normal', 'Recomendar un caminador'], 'El límite para sentarse solo es 9,2 meses.'],
        ['¿Qué hito se saltan algunos niños sanos?', ['Gatear', 'Sentarse', 'Ponerse de pie', 'Caminar'], 'Algunos pasan de sentarse a caminar. No gatear, por sí solo, no es alarma.']
      ]
    },
    {
      id: 'ped-crecimiento', area: 'pediatria', icono: 'fa-ruler-vertical', titulo: 'Delgado, bajito o las dos', gancho: 'Mueve los puntajes Z y compara al niño con su silueta esperada',
      fuente: 'Patrones OMS y Resolución 2465 de 2016, menores de 5 años. El dibujo exagera la diferencia para que se vea',
      controles: [
        { k: 'w', label: 'Peso para la talla (Z)', val: -2.5, min: -4, max: 4, step: .5, u: '', d: 1 },
        { k: 'h', label: 'Talla para la edad (Z)', val: 0, min: -4, max: 3, step: .5, u: '', d: 1 },
        { k: 'e', label: 'Edema en ambos pies', val: 'no', ops: siNo }
      ],
      presets: [['Adecuado', { w: 0, h: 0, e: 'no' }], ['Aguda: delgado', { w: -2.5, h: 0, e: 'no' }], ['Crónica: bajito', { w: 0, h: -2.5, e: 'no' }], ['Las dos', { w: -3.5, h: -2.5, e: 'no' }], ['Con edema', { w: -1, h: -1.5, e: 'si' }], ['Sobrepeso', { w: 2.5, h: 0, e: 'no' }]],
      dibuja: s => {
        const alto = 1 + s.h * .065;
        const costillas = s.w < -2 && s.e === 'no' ? '<path class="lec-arruga" d="M-26 -14Q-16 -9 -8 -13M26 -14Q16 -9 8 -13M-28 -2Q-17 4 -8 0M28 -2Q17 4 8 0"/>' : '';
        const nino = bebe({ ancho: 1 + s.w * .1, piernas: 'M-15 56L-17 92M15 56L17 92', brazos: 'M-32 -20L-50 24M32 -20L50 24', torax: respira(2.4), sobre: OMBLIGO + costillas + (s.e === 'si' ? '<ellipse class="lec-edema" cx="-19" cy="90" rx="15" ry="9"/><ellipse class="lec-edema" cx="19" cy="90" rx="15" ry="9"/>' : '') });
        const sombra = `<g class="lec-sombra"><circle cy="-70" r="31"/><path d="${TRONCO}M-32 -20L-50 24M32 -20L50 24M-17 60V97M17 60V97"/></g>`, PIE = .9;
        return en(104, 216 - 98 * PIE, sombra, PIE) + `<path class="lec-eje" d="M26 217H182"/><g transform="translate(104 ${(216 - 98 * PIE * alto).toFixed(1)}) scale(${(PIE * alto).toFixed(3)})">${nino}</g>` +
          regla(46, 'Peso para la talla (Z)', s.w, zonas, pesoTalla(s)) + regla(138, 'Talla para la edad (Z)', s.h, zonasT, tallaEdad(s.h)) + txt(212, 214, 'Punteado: lo esperado', 'lec-chico', 'start');
      },
      lee: s => { const PT = pesoTalla(s), TE = tallaEdad(s.h); return { t: PT[0] + (s.h < -2 ? ' y retraso en talla' : ''), f: [['Peso para la talla', s.e === 'si' ? 'El edema lo altera' : 'Z ' + coma(s.w)], ['Talla para la edad', 'Z ' + coma(s.h) + ': ' + TE[0].toLowerCase()]], n: notaPT(s) }; },
      quiz: [
        ['Peso para la talla normal y talla para la edad en Z −2,5. ¿Qué tiene?', ['Retraso en talla: problema crónico', 'Desnutrición aguda', 'Sobrepeso', 'Nada: el peso es normal'], 'El peso acompaña a la talla baja. Por eso se miran siempre los dos indicadores.'],
        ['Edema en ambos pies, irritable, peso para la talla en Z −1. ¿Cómo clasificas?', ['Desnutrición aguda severa', 'Riesgo de desnutrición', 'Peso adecuado', 'Desnutrición moderada'], 'El edema nutricional bilateral clasifica como severa sin importar el peso.'],
        ['¿Qué perímetro del brazo indica desnutrición severa entre 6 y 59 meses?', ['Menos de 11,5 cm', 'Menos de 13,5 cm', 'Menos de 15 cm', 'Menos de 9 cm'], 'Entre 11,5 y 12,4 cm es moderada. Es rápido y no necesita balanza.']
      ]
    }
  );
})();
