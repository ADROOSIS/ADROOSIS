/* =========================================================
   ADROOSIS | Cirugía y trauma: lecciones animadas (contenido)
   Mismo formato que js/estudio-lecciones-data.js, que debe cargar antes.
   Revisión: tools/check-lecciones.js
   ========================================================= */
(function () {
  'use strict';

  const { clamp, txt, coma, curva, anima, transforma } = window.ESTUDIO_LEC_UTIL;
  const en = (x, y, c, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${c}</g>`;
  const miles = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/, '.');
  const siNo = [['no', 'No'], ['si', 'Sí']];
  const pulso = (x, y, r = 9) => `<circle class="lec-dolor" cx="${x}" cy="${y}" r="${r}">${anima('r', `${r};${r * 1.7};${r}`, 1.4)}${anima('fill-opacity', '.85;.3;.85', 1.4)}</circle>`;

  /* ---------- Abdomen de frente: el lado derecho del paciente queda a la izquierda ---------- */
  const TORSO = '<path class="lec-torso" d="M50 8C58 58 64 92 56 132C48 172 50 200 56 224H164C170 200 172 172 164 132C156 92 162 58 170 8Z"/><path class="lec-eje" stroke-opacity=".5" d="M60 62Q96 62 110 40Q124 62 160 62"/><circle class="lec-ombligo" cx="110" cy="128" r="3.5"/>';

  /* ---------- Apendicitis: los tiempos son un esquema ---------- */
  const POS = {
    normal: { d: 'M262 134Q250 172 286 184', fin: [286, 184], p: [75, 157], s: 'McBurney y Rovsing', n: 'Rovsing: presionas la fosa ilíaca izquierda y duele la derecha.' },
    retro: { d: 'M270 134Q340 150 336 72', fin: [336, 72], p: [64, 142], s: 'Psoas: duele al extender la cadera', n: 'Escondido detrás del ciego irrita poco el peritoneo: el abdomen engaña y el dolor puede estar en el flanco.' },
    pelvis: { d: 'M262 134Q254 162 262 184', fin: [262, 184], p: [92, 186], s: 'Obturador: duele al rotar la cadera hacia dentro', n: 'En la pelvis irrita la vejiga y el recto: puede dar disuria o diarrea y simular infección urinaria o gastroenteritis.' }
  };
  const etapa = h => h < 6 ? 0 : h < 24 ? 1 : h < 48 ? 2 : 3;
  const ETAPAS = [['Se obstruye', 'Dolor visceral: mal localizado, alrededor del ombligo'], ['Se inflama', 'Migra: el peritoneo ya lo localiza'], ['Pared en riesgo', 'Fijo, con defensa y rebote'], ['Riesgo de perforación', 'Puede aliviar un rato y luego extenderse']];

  /* ---------- Dolor abdominal: dolor y hallazgos del examen en el tiempo (0 a 1) ---------- */
  const subito = t => t < .12 ? 0 : clamp((t - .12) / .03) * .95, rampa = t => clamp(t * 1.1) * .85;
  const DOLOR = {
    ulcera: { t: 'Úlcera perforada', p: [116, 76], o: 'M108 58Q142 52 146 82Q142 104 112 96Q124 82 108 58Z', dolor: subito, ex: t => clamp((t - .2) / .2) * .95, f: [['Inicio', 'Súbito, en segundos'], ['Examen', 'Abdomen en tabla, inmóvil'], ['Estudio', 'Tórax de pie: aire bajo el diafragma']], n: 'La radiografía sin aire libre no la descarta: puede faltar hasta en la mitad. Nada por boca, líquidos, antibiótico y cirugía.' },
    vesicula: { t: 'Colecistitis aguda', p: [80, 92], o: 'M74 80Q88 76 90 94Q86 108 76 100Q70 92 74 80Z', irr: 'M70 82Q44 62 52 34', dolor: t => clamp(t * 4) * .8, ex: t => clamp((t - .3) * 2) * .7, f: [['Inicio', 'Tras comer, más de 6 horas'], ['Irradia', 'Hombro o escápula derecha'], ['Examen', 'Signo de Murphy'], ['Estudio', 'Ecografía']], n: 'El cólico biliar simple cede en pocas horas y no da fiebre. Con ictericia y fiebre piensa en colangitis: es más urgente.' },
    pancreas: { t: 'Pancreatitis aguda', p: [114, 102], o: 'M84 104Q100 92 142 96Q150 102 140 108Q104 108 92 114Q80 112 84 104Z', irr: 'M134 102Q168 104 176 82', dolor: t => clamp(t * 3) * .9, ex: t => clamp(t * 1.5) * .35, f: [['Dolor', 'Epigastrio, constante'], ['Irradia', 'A la espalda, en banda'], ['Criterio', '2 de 3: dolor, lipasa más de 3 veces, imagen']], n: 'Duele mucho y el abdomen suele estar blando. Busca cálculos con ecografía. La base es líquidos con metas, analgesia y comer pronto.' },
    diverticulo: { t: 'Diverticulitis', p: [146, 168], o: 'M156 132Q164 160 146 176Q130 182 126 196L118 192Q124 172 140 166Q152 154 148 134Z', dolor: rampa, ex: t => rampa(t) * .85, f: [['Inicio', 'Gradual, en días'], ['Lugar', 'Fosa ilíaca izquierda'], ['Pista', 'Fiebre y leucocitos altos'], ['Estudio', 'Tomografía']], n: 'Se parece a una apendicitis del lado izquierdo. Absceso, aire libre o peritonitis cambian el manejo a hospital y cirugía.' },
    isquemia: { t: 'Isquemia mesentérica', p: [110, 132], o: 'M104 70H114V150Q108 156 104 150Z', dolor: subito, ex: t => clamp((t - .7) * 3) * .9, f: [['Pista', 'Dolor enorme y abdomen blando'], ['Quién', 'Mayor, con fibrilación auricular'], ['Estudio', 'Angiotomografía ya']], n: 'Mira las dos líneas: mucho dolor y casi nada al palpar. Cuando el examen empeora, el intestino ya se necrosó. El lactato normal no la descarta.' },
    ureter: { t: 'Cólico renal', p: [140, 116], o: 'M132 96Q148 92 150 110Q148 126 134 122Q140 110 132 96ZM136 120L128 196L124 196L132 120Z', irr: 'M138 132Q134 176 118 210', dolor: t => .5 + .42 * Math.sin(t * 26), ex: () => .08, f: [['Dolor', 'Flanco, en oleadas'], ['Irradia', 'Ingle o genitales'], ['Actitud', 'Se mueve, no halla postura'], ['Alarma', 'Fiebre: riñón obstruido e infectado']], n: 'Quien tiene peritonitis se queda quieto; quien tiene un cálculo se retuerce. Con fiebre no basta el antibiótico: hay que drenar. En mayores de 60, descarta aneurisma.' },
    ectopico: { t: 'Embarazo ectópico roto', p: [128, 192], o: 'M110 190Q124 178 138 186Q142 196 130 198Q120 194 112 200Z', irr: 'M136 184Q176 110 160 24', dolor: subito, ex: t => clamp((t - .15) * 2) * .6, f: [['Pista', 'Retraso menstrual, sangrado, síncope'], ['Irradia', 'Hombro, si hay sangre libre'], ['Estudio', 'Prueba de embarazo y ecografía']], n: 'Toda mujer en edad fértil con dolor abdominal necesita prueba de embarazo, aunque diga que no. Inestable: va a cirugía, no a más imágenes.' },
    aneurisma: { t: 'Aneurisma aórtico roto', p: [110, 116], o: 'M106 56H114V96Q128 116 114 138H106Q92 116 106 96Z', irr: 'M122 116Q160 120 176 104', dolor: subito, ex: t => clamp((t - .15) * 2) * .4, f: [['Tríada', 'Dolor, hipotensión y masa pulsátil'], ['Quién', 'Hombre mayor de 60, fumador'], ['Estudio', 'Ecografía en la cama']], n: 'La tríada completa falta con frecuencia. Se confunde con cólico renal. Avisa a cirugía vascular de inmediato y no persigas una presión normal.' }
  };

  /* ---------- Obstrucción intestinal: [delgado, colon, ciego] en cm ---------- */
  const ASA = 'M96 74H196Q212 88 196 102H104Q88 116 104 130H196Q212 144 196 158H100';
  const COLON = 'M54 178V62Q54 40 78 40H214Q238 40 238 62V160Q238 190 204 190Q170 190 166 212';
  const LIM = [3, 6, 9];
  const OBST = {
    normal: { t: 'Gas normal', cm: [2.4, 4.5, 7], f: [['Vómito', 'No'], ['Gases', 'Sí'], ['Ruidos', 'Normales']], n: 'Regla 3-6-9: hasta 3 cm el delgado, 6 el colon y 9 el ciego. El delgado va al centro con pliegues de lado a lado; el colon enmarca el abdomen.' },
    delgado: { t: 'Obstrucción de intestino delgado', cm: [4.6, 3, 5], x: [100, 158], f: [['Causa', 'Adherencias; busca hernias'], ['Vómito', 'Temprano'], ['Radiografía', 'Niveles en escalera, colon sin gas'], ['Ruidos', 'De lucha, luego silencio']], n: 'Revisa siempre las ingles y las cicatrices. Sin alarma: sonda, líquidos y electrolitos. Si el contraste hidrosoluble llega al colon en 24 horas, suele resolver. A las 72 horas sin mejoría, cirugía.' },
    colon: { t: 'Obstrucción de colon', cm: [2.8, 8.5, 11], x: [204, 190], f: [['Causa', 'Cáncer, vólvulo'], ['Vómito', 'Tardío o ausente'], ['Distensión', 'Marcada'], ['Peligro', 'Ciego de 12 cm']], n: 'Si la válvula ileocecal no deja devolver el gas, queda un asa cerrada: el ciego se estira hasta romperse. Un vólvulo de sigmoides sin peritonitis puede descomprimirse por endoscopia.' },
    ileo: { t: 'Íleo: no hay tapón', cm: [3.8, 6.8, 8.5], f: [['Causa', 'Postoperatorio, potasio bajo, sepsis, opioides'], ['Dolor', 'Leve, sin cólico'], ['Radiografía', 'Todo dilatado, incluso el recto'], ['Ruidos', 'Ausentes']], n: 'El intestino está quieto, no tapado. Corrige potasio y magnesio, quita opioides si se puede y busca un foco infeccioso.' }
  };
  const tubo = (d, w, c, paso) => `<path class="lec-asa ${c}" stroke-width="${w + 3}" d="${d}"/><path class="lec-luz-asa" stroke-width="${w}" d="${d}"/><path class="lec-pliegue" stroke-width="${w}" stroke-dasharray="1.6 ${paso}" d="${d}"/>`;

  /* ---------- Trauma de tórax: el lado enfermo es el derecho del paciente ---------- */
  const PULMON = 'M-9 -48C-30 -62 -60 -28 -64 38Q-38 28 -11 38Z';
  const SANGRE = ['M-68 2Q-38 -4 -10 4L-11 40Q-38 30 -67 40Z', 'M-68 5Q-38 9 -10 2L-11 40Q-38 30 -67 40Z'];
  const TRAUMA = {
    normal: { t: 'Tórax sano', yug: 'Normales', mur: 'Normal', per: 'Resonante', tra: 'Centrada', v: 3, f: [['Conducta', 'Reevalúa: puede cambiar']], n: 'En el paciente chocado mira cuatro cosas: cuello, tráquea, murmullo y percusión. Con eso separas las causas que matan en minutos.' },
    tension: { t: 'Neumotórax a tensión', yug: 'Llenas', mur: 'Ausente', per: 'Hiperresonante', tra: 'Desviada', v: 8, dx: 10, f: [['Qué falla', 'No retorna sangre al corazón'], ['Conducta', 'Descomprime ya, sin radiografía']], n: 'Adulto: aguja o dedo en el 4.º o 5.º espacio, delante de la línea axilar media. Luego tubo de tórax. La desviación de la tráquea es tardía: no la esperes.' },
    hemo: { t: 'Hemotórax masivo', yug: 'Planas', mur: 'Ausente', per: 'Mate', tra: 'Centrada', v: 0, f: [['Qué falla', 'Pierde sangre y no ventila'], ['Conducta', 'Tubo de tórax y transfusión'], ['A cirugía', '1.500 mL o 200 mL/h por 2 a 4 h']], n: 'Suena mate y el cuello está plano: es lo contrario del neumotórax a tensión. Si puedes, recoge la sangre para autotransfusión.' },
    tapon: { t: 'Taponamiento cardíaco', yug: 'Llenas', mur: 'Normal', per: 'Resonante', tra: 'Centrada', v: 8, f: [['Tríada de Beck', 'Hipotensión, yugulares llenas, ruidos apagados'], ['Conducta', 'FAST y cirugía; pericardiocentesis si no hay cirujano']], n: 'Choque con yugulares llenas y pulmones que suenan bien. Piénsalo en heridas entre los pezones y el epigastrio. Si también sangra, el cuello puede estar plano.' },
    abierto: { t: 'Neumotórax abierto', yug: 'Normales', mur: 'Disminuido', per: 'Resonante', tra: 'Centrada', v: 3, f: [['Qué falla', 'El aire entra por la herida'], ['Conducta', 'Sello con válvula o apósito fijo en tres lados; luego tubo']], n: 'La válvula o el lado libre deja salir el aire y no deja entrarlo. Si lo sellas por completo sin tubo puedes crear uno a tensión. El tubo va por otra incisión.' },
    inestable: { t: 'Tórax inestable', yug: 'Normales', mur: 'Disminuido', per: 'Variable', tra: 'Centrada', v: 3, f: [['Qué es', '3 o más costillas seguidas, rotas en 2 o más sitios'], ['Qué falla', 'La contusión pulmonar y el dolor'], ['Conducta', 'Oxígeno, analgesia y soporte']], n: 'El segmento se hunde al inspirar, al revés del resto. Lo que mata es la contusión de abajo: vigila la saturación y evita el exceso de líquidos.' }
  };

  /* ---------- Quemaduras: regla de los nueve y líquidos ---------- */
  const scq = s => { const n = s.ed === 'nino'; return (s.c === 'si' ? (n ? 18 : 9) : 0) + (s.t === 'si' ? 18 : 0) + (s.e === 'si' ? 18 : 0) + s.b * 9 + s.l * (n ? 14 : 18); };
  const liquido = s => { const k = s.ed === 'nino' ? 3 : 2, v = k * s.kg * scq(s); return { k, v, mitad: v / 2, vel: v / 2 / (8 - s.h) }; };
  const persona = (s, atras) => {
    const n = s.ed === 'nino', q = on => on ? 'lec-quemado' : 'lec-bebe', lado = (i, cuantos) => q(cuantos > (atras ? 1 - i : i));
    const brazo = (i, x) => `<rect class="${lado(i, s.b)}" x="${x}" y="50" width="11" height="68" rx="5.5"/>`, pierna = (i, x) => `<rect class="${lado(i, s.l)}" x="${x}" y="117" width="17" height="${n ? 66 : 82}" rx="8"/>`;
    return brazo(0, -34) + brazo(1, 23) + pierna(0, -19) + pierna(1, 2) + `<rect class="${q(atras ? s.e === 'si' : s.t === 'si')}" x="-21" y="47" width="42" height="72" rx="10"/><circle class="${q(s.c === 'si')}" cy="${n ? 26 : 30}" r="${n ? 19 : 15}"/>` +
      (atras ? '' : '<circle class="lec-pupila" cx="-5" cy="28" r="1.8"/><circle class="lec-pupila" cx="5" cy="28" r="1.8"/>');
  };

  /* ---------- Profundidad de la quemadura ---------- */
  const HONDO = [
    { t: 'Epidérmica (primer grado)', y: 74, col: ['#f87171', '#fde2d5', .25], f: [['Aspecto', 'Roja y seca, sin ampollas'], ['Dolor', 'Sí'], ['Al presionar', 'Palidece y vuelve rápido'], ['Cicatriza', 'En una semana']], n: 'Como una quemadura de sol. No la sumes a la superficie quemada para calcular líquidos.' },
    { t: 'Espesor parcial superficial', y: 96, amp: 1, col: ['#fb7185', '#fff1f2', .25], f: [['Aspecto', 'Ampollas, rosada y húmeda'], ['Dolor', 'Muy dolorosa'], ['Al presionar', 'Palidece y vuelve'], ['Cicatriza', 'Menos de 3 semanas']], n: 'Quedan folículos y glándulas de sobra, y desde ahí se repara la piel. Suele dejar poca cicatriz.' },
    { t: 'Espesor parcial profundo', y: 132, col: ['#be5a5a', '#c4736f', .9], f: [['Aspecto', 'Moteada o cerosa, más seca'], ['Dolor', 'Menos; siente la presión'], ['Al presionar', 'Casi no palidece'], ['Cicatriza', 'Más de 3 semanas']], n: 'Remite: suele necesitar injerto. Puede parecer superficial el primer día; vuelve a mirarla entre las 24 y las 72 horas.' },
    { t: 'Espesor total (tercer grado)', y: 172, col: ['#e7d8c4', '#e7d8c4', 0], f: [['Aspecto', 'Blanca, café o negra, como cuero'], ['Dolor', 'No en el centro'], ['Al presionar', 'No cambia'], ['Cicatriza', 'No: injerto']], n: 'Que no duela es mala señal: se quemaron los nervios. Si rodea un brazo o el tórax puede apretar como un torniquete y necesitar escarotomía.' }
  ];

  /* ---------- Heridas: días de retiro según la zona ---------- */
  const ZONA = { cara: ['Cara', 3, 5, '6-0'], cuero: ['Cuero cabelludo', 7, 10, '4-0 o grapas'], brazo: ['Brazo', 7, 10, '4-0 o 5-0'], tronco: ['Tronco', 10, 14, '4-0'], pierna: ['Pierna', 10, 14, '4-0'], mano: ['Mano o pie', 10, 14, '5-0'], palma: ['Palma o planta', 14, 21, '4-0'] };
  const cierre = s => {
    const lim = s.z === 'cara' || s.z === 'cuero' ? 24 : 18;
    if (s.w === 'inf') return { ok: 0, t: 'No la cierres', r: 'Drenar y lavar', n: 'Hay infección: abre, lava, retira el tejido muerto y deja drenar. Cerrar pus fabrica un absceso.' };
    if (s.w === 'mord') return s.z === 'cara'
      ? { ok: 1, t: 'Mordedura en la cara: suele cerrarse', n: 'La cara tiene buena irrigación y la cicatriz importa. Lava mucho, da amoxicilina-clavulanato y revisa rabia y tétanos. Control en 24 a 48 horas.' }
      : { ok: 0, t: 'Mordedura: mejor abierta', r: 'Revisa: día 3 a 5', n: 'Sobre todo en manos y pies, o si es de gato o humana. La de perro con bajo riesgo de infección, reciente y fuera de la mano, puede cerrarse de entrada. Lava mucho, da amoxicilina-clavulanato, revisa rabia y tétanos, y valora el cierre a los 3 a 5 días.' };
    return s.h <= lim ? { ok: 1, t: 'Cierre primario', n: 'Antes de anestesiar revisa sensibilidad, pulsos y tendones. Busca cuerpos extraños. El límite de horas orienta, no es una regla rígida.' }
      : { ok: 0, t: 'Pasó mucho tiempo: cierre diferido', r: 'Revisa: día 3 a 5', n: `En esta zona el cierre inmediato se apoya hasta unas ${lim} horas. Lava, cubre con gasa húmeda y revisa a los 3 a 5 días: si está limpia, se cierra.` };
  };

  /* ---------- Lidocaína ---------- */
  const lido = s => {
    const k = s.e === 'si' ? 7 : 4.5, tope = s.e === 'si' ? 500 : 300, max = Math.min(k * s.kg, tope), mg = s.v * s.c * 10;
    return { k, tope, max, mg, ml: Math.floor(max / s.c + 1e-6) / 10, p: mg / max };
  };

  /* ---------- Tétanos ---------- */
  const tetano = s => {
    const suc = s.w === 'sucia', falta = s.d !== 'si', lim = suc ? 5 : 10;
    return { lim, vac: falta || s.y >= lim, ig: suc && (falta || s.i === 'si') };
  };
  const frasco = (x, on, t, d) => `<g opacity="${on ? 1 : .3}"><rect class="lec-caja ${on ? '' : 'off'}" x="${x - 17}" y="128" width="34" height="44" rx="6"/><rect class="lec-f-celeste" x="${x - 9}" y="118" width="18" height="10" rx="2"/><rect class="${on ? 'lec-f-verde' : 'lec-tubo-f'}" x="${x - 12}" y="142" width="24" height="25" rx="3">${on ? anima('fill-opacity', '1;.55;1', 1.6) : ''}</rect></g>` + txt(x, 192, t) + txt(x, 208, d, 'lec-chico');

  window.ESTUDIO_LECCIONES.push(
    {
      id: 'cir-apendicitis', area: 'cirugia', icono: 'fa-route', titulo: 'Apendicitis: el viaje del dolor', gancho: 'Avanza las horas y mira migrar el dolor mientras el apéndice cambia',
      fuente: 'WSES, guías de Jerusalén 2020; AAFP 2018: apendicitis aguda. Las horas son un esquema: no todos migran ni todos se perforan',
      controles: [
        { k: 'h', label: 'Tiempo desde el inicio', min: 0, max: 72, step: 2, val: 2, u: 'h' },
        { k: 'a', label: 'Posición del apéndice', val: 'normal', ops: [['normal', 'Habitual'], ['retro', 'Detrás del ciego'], ['pelvis', 'En la pelvis']] }
      ],
      presets: [['Empieza', { h: 2, a: 'normal' }], ['Ya migró', { h: 20, a: 'normal' }], ['Retrocecal', { h: 20, a: 'retro' }], ['Pélvico', { h: 20, a: 'pelvis' }], ['Día 3', { h: 66, a: 'normal' }]],
      auto: 'h',
      dibuja: s => {
        const P = POS[s.a], e = etapa(s.h), k = clamp((s.h - 5) / 13), x = 110 + (P.p[0] - 110) * k, y = 118 + (P.p[1] - 118) * k, w = +(10 + 11 * clamp(s.h / 30)).toFixed(1);
        const apendice = `<path class="lec-apendice e${e}" stroke-width="${w}" d="${P.d}">${e ? anima('stroke-width', `${w};${w + 2};${w}`, 1.4) : ''}</path>`;
        const ciego = '<path class="lec-ciego" d="M236 46Q300 34 308 84Q312 134 274 138Q240 138 236 102Z"/><path class="lec-eje" stroke-opacity=".5" d="M237 74Q252 80 262 74M306 76Q292 84 280 78M238 106Q254 112 264 104"/>';
        return TORSO + '<path class="lec-marca" d="M110 128L58 172"/>' + pulso(x, y, 7 + 5 * (1 - k)) + (e === 3 ? pulso(x + 22, y - 6, 12) + pulso(x + 8, y + 22, 11) : '') +
          (s.a === 'retro' ? apendice + ciego : ciego + apendice) +
          (e === 3 ? [0, 1, 2].map(i => `<circle class="lec-moco lec-gota" style="--d:${1 + i * .4}s" cx="${P.fin[0] - 9 + i * 9}" cy="${P.fin[1] + 8}" r="3.5"/>`).join('') : '') +
          txt(272, 26, 'Hora ' + s.h, 'lec-medio') + txt(328, 224, ETAPAS[e][0], e > 1 ? 'lec-cap rojo' : 'lec-cap') + txt(26, 172, 'Cresta', 'lec-chico') + txt(26, 185, 'ilíaca', 'lec-chico');
      },
      lee: s => {
        const e = etapa(s.h), P = POS[s.a];
        return {
          t: ETAPAS[e][0] + (e ? '' : ': aún no parece apendicitis'), f: [['Dolor', ETAPAS[e][1]], ['Signo que ayuda', e ? P.s : 'Casi ninguno todavía']],
          n: e === 0 ? 'Temprano solo hay dolor vago, falta de apetito y náusea. No lo despidas como gastritis: explica las alarmas y vuelve a examinarlo en 6 a 12 horas.'
            : P.n + ' ' + (e === 1 ? 'Usa el puntaje de Alvarado para decidir a quién estudiar. Dar analgesia no oculta el diagnóstico.' : e === 2 ? 'Nada por boca, líquidos, analgesia, antibiótico y cirujano.' : 'Un dolor que mejora de golpe con fiebre y taquicardia es alarma. Antibiótico ya; si hay absceso, puede drenarse primero.')
        };
      },
      quiz: [
        ['¿Por qué el dolor empieza en el ombligo y luego baja?', ['Primero duele la víscera y después el peritoneo', 'El apéndice se mueve', 'El pus baja por gravedad', 'Se inflama primero el estómago'], 'El dolor visceral es vago y central. Cuando toca el peritoneo parietal, se localiza.'],
        ['Dolor en flanco derecho, abdomen blando y dolor al extender la cadera. ¿Dónde está el apéndice?', ['Detrás del ciego', 'En la pelvis', 'En la posición habitual', 'A la izquierda'], 'El signo del psoas orienta a un apéndice retrocecal, que da poco dolor al palpar por delante. Que falte no lo descarta.'],
        ['Tres días de dolor. Alivió anoche y hoy tiene fiebre y dolor en todo el abdomen. ¿Qué piensas?', ['Se perforó', 'Se está curando', 'Era una gastroenteritis', 'Efecto del analgésico'], 'Al romperse baja la presión y el dolor cede un rato; después aparece la peritonitis.']
      ]
    },
    {
      id: 'cir-dolor', area: 'cirugia', icono: 'fa-location-crosshairs', titulo: 'Abdomen agudo: lee el dolor', gancho: 'Compara cuánto duele con lo que encuentras al palpar',
      fuente: 'AAFP 2023: dolor abdominal agudo; Atlanta revisada; Guías de Tokio 2018. Las curvas son ilustrativas',
      controles: [{ k: 'x', label: 'Diagnóstico', val: 'ulcera', ops: [['ulcera', 'Úlcera perforada'], ['vesicula', 'Colecistitis'], ['pancreas', 'Pancreatitis'], ['diverticulo', 'Diverticulitis'], ['isquemia', 'Isquemia'], ['ureter', 'Cólico renal'], ['ectopico', 'Ectópico'], ['aneurisma', 'Aneurisma']] }],
      dibuja: s => {
        const D = DOLOR[s.x], y = f => px => 176 - 104 * f((px - 222) / 164);
        return TORSO + Object.keys(DOLOR).map(k => k === s.x ? '' : `<path class="lec-viscera" d="${DOLOR[k].o}"/>`).join('') + `<path class="lec-viscera on" d="${D.o}"/>` +
          (D.irr ? `<path class="lec-linea rosa" stroke-dasharray="5 5" d="${D.irr}">${anima('stroke-dashoffset', '20;0', 1)}</path>` : '') + pulso(...D.p) +
          '<path class="lec-eje" d="M222 62V178H388"/>' + `<path class="lec-linea azul" d="${curva(y(D.ex), 222, 386)}"/><path class="lec-linea rosa grueso" d="${curva(y(D.dolor), 222, 386)}"/>` +
          txt(222, 24, 'Dolor que siente', 'lec-chico rosa', 'start') + txt(222, 44, 'Hallazgos al palpar', 'lec-chico na', 'start') + txt(304, 198, 'Tiempo', 'lec-chico') + (D.irr ? txt(304, 218, 'Punteado: irradiación', 'lec-chico') : '');
      },
      lee: s => { const D = DOLOR[s.x]; return { t: D.t, f: D.f, n: D.n }; },
      quiz: [
        ['78 años, fibrilación auricular, dolor 10/10 súbito y abdomen blando. ¿Qué pides?', ['Angiotomografía urgente', 'Omeprazol y observar', 'Radiografía de abdomen', 'Endoscopia mañana'], 'Dolor desproporcionado al examen es isquemia mesentérica hasta demostrar lo contrario.'],
        ['Hombre de 68 años con primer "cólico renal" y mareo. ¿Qué no puedes dejar pasar?', ['Aneurisma aórtico roto', 'Cálculo de 3 mm', 'Lumbalgia', 'Prostatitis'], 'Un primer cólico renal después de los 60 obliga a mirar la aorta con ecografía.'],
        ['Sospechas úlcera perforada y la radiografía de pie no muestra aire libre. ¿Qué concluyes?', ['No la descarta: sigue con tomografía o cirujano', 'Queda descartada', 'Es pancreatitis', 'Repites en 24 horas'], 'El aire libre puede faltar en la radiografía hasta en la mitad de las perforaciones.']
      ]
    },
    {
      id: 'cir-obstruccion', area: 'cirugia', icono: 'fa-worm', titulo: 'Obstrucción intestinal', gancho: '¿Delgado, colon o íleo? Mide con la regla 3-6-9',
      fuente: 'WSES, guías de Bolonia; Radiopaedia: regla 3-6-9. Dibujo esquemático de una radiografía de pie',
      controles: [
        { k: 'x', label: 'Qué pasa', val: 'delgado', ops: [['normal', 'Normal'], ['delgado', 'Delgado'], ['colon', 'Colon'], ['ileo', 'Íleo']] },
        { k: 'g', label: 'Fiebre, taquicardia, dolor continuo o peritonitis', val: 'no', ops: siNo }
      ],
      presets: [['Adherencias', { x: 'delgado', g: 'no' }], ['Estrangulada', { x: 'delgado', g: 'si' }], ['Cáncer de colon', { x: 'colon', g: 'no' }], ['Íleo', { x: 'ileo', g: 'no' }]],
      dibuja: s => {
        const O = OBST[s.x], [d, c, z] = O.cm, sufre = s.g === 'si' && s.x !== 'normal', w = d * 4.2, wc = 8 + c * 2.1;
        const nivel = (x, y, a) => { const f = (dy, h) => `M${x} ${y + dy}h${a}q${-a / 2} ${a * h} ${-a} 0Z`; return `<path class="lec-agua" d="${f(0, .55)}">${anima('d', `${f(0, .55)};${f(2, .48)};${f(0, .55)}`, 2)}</path>`; };
        const niveles = s.x === 'delgado' ? nivel(110, 76, 24) + nivel(160, 74, 26) + nivel(124, 103, 24) + nivel(168, 104, 24) + nivel(112, 131, 26) + nivel(158, 132, 24) : s.x === 'ileo' ? nivel(120, 76, 20) + nivel(160, 104, 20) + nivel(120, 132, 20) : '';
        return tubo(COLON, wc, sufre && s.x === 'colon' ? 'mal' : '', 17) + tubo(ASA, w, sufre && s.x !== 'colon' ? 'mal' : '', 6) + niveles +
          (s.x === 'ileo' ? '' : `<path class="lec-flujo ambar" d="${s.x === 'colon' ? COLON : ASA}"/>`) +
          (O.x ? `<g transform="translate(${O.x[0]} ${O.x[1]})"><path class="lec-equis" d="M-9 -9L9 9M9 -9L-9 9"/></g>` : '') +
          txt(328, 34, 'Diámetro') + ['Delgado', 'Colon', 'Ciego'].map((n, i) => {
            const v = O.cm[i], y = 58 + i * 50, mal = v > LIM[i];
            return txt(268, y, n, 'lec-chico', 'start') + txt(388, y, coma(v) + ' cm', 'lec-chico' + (mal ? ' rojo' : ''), 'end') + `<rect class="lec-tubo-f" x="268" y="${y + 7}" width="120" height="11" rx="5"/><rect class="lec-f-${mal ? 'rojo' : 'verde'}" x="268" y="${y + 7}" width="${v * 10}" height="11" rx="5"/><path class="lec-cota ambar" d="M${268 + LIM[i] * 10} ${y + 3}v19"/>` + txt(268 + LIM[i] * 10, y + 32, LIM[i], 'lec-chico fuera');
          }).join('') + (sufre ? txt(328, 218, 'Asa que sufre', 'lec-cap rojo') : '');
      },
      lee: s => {
        const O = OBST[s.x], sufre = s.g === 'si' && s.x !== 'normal';
        return sufre && s.x !== 'ileo' ? { t: O.t + ' con sufrimiento', f: [['Conducta', 'Cirugía urgente'], ...O.f.slice(0, 2)], n: 'Dolor que pasa de cólico a continuo, fiebre, taquicardia, leucocitosis, lactato alto o peritonitis: el asa pierde riego. No esperes contraste ni 72 horas. Antibiótico y quirófano.' }
          : sufre ? { t: 'Íleo con alarma: busca la causa', f: [['Conducta', 'Tomografía y cirujano'], ...O.f.slice(0, 1)], n: 'El íleo solo no da peritonitis. Con fiebre o defensa busca absceso, fuga de anastomosis, isquemia u obstrucción que no viste.' } : { t: O.t, f: O.f, n: O.n };
      },
      quiz: [
        ['Vómito, distensión y cirugía previa. Asas centrales de 4,5 cm con pliegues completos y colon sin gas. ¿Qué es?', ['Obstrucción de intestino delgado', 'Íleo', 'Obstrucción de colon', 'Gas normal'], 'Más de 3 cm, central y con pliegues de lado a lado: delgado. En el íleo también habría gas en el colon.'],
        ['En esa paciente el dolor se vuelve continuo y aparece fiebre. ¿Qué haces?', ['Cirugía urgente', 'Contraste y placa en 24 horas', 'Cambiar la sonda', 'Dar laxante'], 'Son señales de estrangulación. El manejo con sonda es solo para quien no las tiene.'],
        ['Obstrucción de colon con ciego de 12 cm. ¿Cuál es el riesgo inmediato?', ['Perforación del ciego', 'Hipopotasemia', 'Vómito fecaloide', 'Hernia'], 'El ciego es la parte más ancha y de pared delgada: es la que más tensión soporta.']
      ]
    },
    {
      id: 'cir-torax', area: 'cirugia', icono: 'fa-heart-crack', titulo: 'Trauma de tórax que mata', gancho: 'Cuello, tráquea, murmullo y percusión: ¿qué tiene?',
      fuente: 'ATLS, 10.ª edición, y Manual MSD: trauma de tórax. Presentación clásica: la real puede ser incompleta',
      controles: [{ k: 'x', label: 'Lado derecho del paciente', val: 'tension', ops: [['normal', 'Sano'], ['tension', 'A tensión'], ['hemo', 'Hemotórax'], ['tapon', 'Taponamiento'], ['abierto', 'Abierto'], ['inestable', 'Inestable']] }],
      dibuja: s => {
        const D = TRAUMA[s.x], x = s.x, dx = D.dx || 0, S = 2.6, sano = transforma('scale', '1 1;1.06 1.04;1 1', S);
        const k = { tension: '.34 .5', hemo: '.7 .66', abierto: '.6 .66' }[x];
        const enfermo = k ? `<g transform="translate(-9 -14) scale(${k})"><path class="lec-pulmon mal" transform="translate(9 0)" d="${PULMON}"/></g>` : `<g>${sano}<path class="lec-pulmon" d="${PULMON}"/></g>`;
        const costillas = [-34, -14, 6, 26].map(y => `<path class="lec-costilla" d="M-12 ${y}Q-52 ${y - 12} -72 ${y + 14}M12 ${y}Q52 ${y - 12} 72 ${y + 14}"/>`).join('');
        const extra = {
          hemo: `<path class="lec-sangre-t" d="${SANGRE[0]}">${anima('d', [SANGRE[0], SANGRE[1], SANGRE[0]].join(';'), S)}</path>`,
          abierto: '<circle class="lec-quemado" cx="-62" cy="6" r="8"/>' + [0, .9, 1.7].map(b => `<circle class="lec-burbuja" r="3"><animateMotion dur="${S}s" begin="-${b}s" repeatCount="indefinite" path="M-92 4L-46 8"/></circle>`).join(''),
          inestable: '<path class="lec-consolida" fill-opacity=".5" d="M-28 -16Q-52 -14 -54 22Q-36 24 -26 14Z"/>' + `<g>${transforma('translate', '0 0;9 0;0 0', S)}<path class="lec-costilla rota" d="M-46 -21L-66 -10M-46 -1L-68 10M-46 19L-68 30"/></g>`
        }[x] || '';
        const corazon = `<g class="lec-giro" style="transform:translateX(${dx}px)"><path class="lec-traquea" d="M0 -98V-46"/>` + (x === 'tapon' ? '<ellipse class="lec-sangre-t" cx="9" cy="18" rx="29" ry="30"/>' : '') +
          `<path class="lec-corazon lec-late" style="--d:${x === 'normal' ? .85 : .5}s;transform-origin:9px 18px" d="${x === 'tapon' ? 'M2 0C-3 12 6 28 18 30C24 22 18 6 8 -1Z' : 'M-6 -4C-13 18 6 40 27 42C38 28 26 4 9 -6Z'}"/></g>`;
        const cuello = [-1, 1].map(l => `<path class="lec-vena" stroke-width="${Math.max(1.4, D.v)}" ${D.v ? '' : 'stroke-dasharray="3 4"'} d="M${l * 21} -98Q${l * 17} -80 ${l * 25} -62">${D.v > 5 ? anima('stroke-width', '7;9.5;7', 1) : ''}</path>`).join('');
        const fila = (i, n, v, mal) => txt(222, 50 + i * 44, n, 'lec-chico', 'start') + txt(222, 68 + i * 44, v, mal ? 'lec-cap rojo' : 'lec-cap', 'start');
        return en(108, 128, '<path class="lec-torax" d="M-32 -102C-32 -78 -40 -68 -70 -62C-92 -54 -88 30 -80 78H80C88 30 92 -54 70 -62C40 -68 32 -78 32 -102"/>' + (x === 'tension' || x === 'abierto' ? `<path class="lec-cavidad aire" d="${PULMON}"/>` : '') + enfermo +
          `<g transform="translate(${dx * .6} 0) scale(-1 1)"><g>${sano}<path class="lec-pulmon" d="${PULMON}"/></g></g>` + costillas + extra + corazon + cuello + `<path class="lec-diafragma" d="M-76 ${x === 'tension' ? 60 : 50}Q-40 ${x === 'tension' ? 54 : 34} -8 48M8 48Q40 34 76 50"/>`) +
          fila(0, 'Yugulares', D.yug, D.yug !== 'Normales') + fila(1, 'Tráquea', D.tra, dx) + fila(2, 'Murmullo derecho', D.mur, D.mur !== 'Normal') + fila(3, 'Percusión derecha', D.per, /Hiper|Mate/.test(D.per)) + txt(222, 24, 'Qué encuentras', 'lec-chico na', 'start');
      },
      lee: s => { const D = TRAUMA[s.x]; return { t: D.t, f: D.f, n: D.n }; },
      quiz: [
        ['Trauma, PA 70/40, yugulares llenas, murmullo normal en ambos lados. ¿Qué piensas?', ['Taponamiento cardíaco', 'Hemotórax masivo', 'Neumotórax a tensión', 'Choque neurogénico'], 'Yugulares llenas con pulmones normales: el problema está en el pericardio. Haz FAST.'],
        ['¿Qué distingue al hemotórax masivo del neumotórax a tensión?', ['Mate y yugulares planas', 'Hiperresonante y yugulares planas', 'Mate y yugulares llenas', 'La saturación'], 'Ambos dejan sin murmullo. La sangre suena mate y vacía el cuello; el aire suena hueco y lo llena.'],
        ['Herida soplante en el tórax y no tienes sello con válvula. ¿Cómo la cubres?', ['Apósito fijo en tres lados', 'Apósito fijo en los cuatro lados', 'Gasa suelta dentro', 'La dejas abierta'], 'El lado libre funciona como válvula de salida mientras pones el tubo de tórax.']
      ]
    },
    {
      id: 'cir-quemaduras', area: 'cirugia', icono: 'fa-fire', titulo: 'Quemaduras: cuánto y a qué goteo', gancho: 'Pinta las zonas quemadas y mira cambiar los líquidos',
      fuente: 'American Burn Association (resumen AAFP 2025); protocolo pediátrico de Vanderbilt; regla de los nueve. La fórmula es solo el inicio: ajusta por orina',
      controles: [
        { k: 'ed', label: 'Paciente', val: 'adulto', ops: [['adulto', 'Adulto'], ['nino', 'Niño']] },
        { k: 'c', label: 'Cabeza completa', val: 'no', ops: siNo }, { k: 't', label: 'Tronco por delante', val: 'si', ops: siNo }, { k: 'e', label: 'Espalda', val: 'no', ops: siNo },
        { k: 'b', label: 'Brazos completos', val: 1, ops: [[0, '0'], [1, '1'], [2, '2']] }, { k: 'l', label: 'Piernas completas', val: 0, ops: [[0, '0'], [1, '1'], [2, '2']] },
        { k: 'kg', label: 'Peso', min: 5, max: 110, step: 1, val: 70, u: 'kg' }, { k: 'h', label: 'Horas desde la quemadura', min: 0, max: 6, step: 1, val: 1, u: 'h' }
      ],
      presets: [['Tronco y brazo', { ed: 'adulto', c: 'no', t: 'si', e: 'no', b: 1, l: 0, kg: 70, h: 1 }], ['Llega tarde', { ed: 'adulto', c: 'no', t: 'si', e: 'no', b: 1, l: 0, kg: 70, h: 5 }], ['Solo un brazo', { ed: 'adulto', c: 'no', t: 'no', e: 'no', b: 1, l: 0, kg: 70, h: 1 }], ['Niño, agua caliente', { ed: 'nino', c: 'si', t: 'si', e: 'no', b: 0, l: 0, kg: 14, h: 1 }]],
      dibuja: s => {
        const q = scq(s), L = liquido(s), seg = clamp(900 / Math.max(L.vel, 1), .5, 3);
        return en(50, 6, persona(s, false)) + en(142, 6, persona(s, true)) + txt(50, 224, 'Frente', 'lec-chico') + txt(142, 224, 'Espalda', 'lec-chico') +
          txt(300, 36, q + ' %', 'lec-grande') + txt(300, 54, 'de superficie quemada', 'lec-chico') +
          '<path class="lec-borde" d="M222 78h34v44l-9 10h-16l-9 -10Z"/><path class="lec-agua" d="M224 92h30v29l-8 9h-14l-8 -9Z"/><path class="lec-tubo" stroke-opacity=".6" d="M239 134V204"/>' + (q ? `<circle class="lec-gota lec-f-celeste" style="--d:${seg.toFixed(2)}s" cx="239" cy="146" r="4"/>` : '') +
          txt(272, 90, 'Ahora', 'lec-chico', 'start') + txt(272, 112, miles(L.vel) + ' mL/h', 'lec-medio', 'start') +
          txt(272, 140, 'Primeras 8 h', 'lec-chico', 'start') + txt(272, 157, miles(L.mitad) + ' mL', '', 'start') + txt(272, 182, 'Siguientes 16 h', 'lec-chico', 'start') + txt(272, 199, miles(L.mitad) + ' mL', '', 'start');
      },
      lee: s => {
        const q = scq(s), L = liquido(s), n = s.ed === 'nino', grande = q >= (n ? 10 : 20);
        return {
          t: !q ? 'Sin zonas marcadas' : grande ? 'Quemadura extensa: líquidos IV' : 'Extensión limitada: suele bastar la vía oral',
          f: [[`Lactato en 24 h (${L.k} mL × kg × %)`, miles(L.v) + ' mL'], ['Parkland clásico (4 mL)', miles(4 * s.kg * q) + ' mL'], ['Meta de orina', n ? '1 mL/kg/h' : '0,5 mL/kg/h'], ['Le quedan de las 8 h', (8 - s.h) + ' h']],
          n: 'El reloj empieza en la quemadura, no en la llegada: si llega tarde, la primera mitad va más rápido. Cuenta solo espesor parcial y total. ' + (n ? 'Al niño pequeño súmale el mantenimiento con dextrosa. Su cabeza pesa más en la cuenta y las piernas menos. ' : 'Hoy se empieza con 2 mL para no inundar al paciente; en la calculadora de la app eliges 2 o 4. ') + 'Remite si hay cara, manos, genitales, vía aérea, electricidad o espesor total.'
        };
      },
      quiz: [
        ['Adulto de 70 kg con 30 % quemado, según la recomendación actual de 2 mL. ¿Cuánto en 24 horas?', ['4.200 mL', '8.400 mL', '2.100 mL', '1.400 mL'], '2 × 70 × 30 = 4.200 mL. Con los 4 mL de Parkland serían 8.400. En ambos casos ajustas por orina.'],
        ['Llega 4 horas después de quemarse. ¿En cuánto tiempo pasas la primera mitad?', ['En las 4 horas que quedan', 'En 8 horas desde que llegó', 'En 1 hora', 'En 16 horas'], 'Las primeras 8 horas se cuentan desde la quemadura.'],
        ['¿Por qué la cabeza de un niño pequeño cuenta 18 % y no 9 %?', ['Es más grande en proporción al cuerpo', 'Se quema más fácil', 'Pierde más líquido', 'Es un error común'], 'Y cada pierna baja de 18 a 14 %. La palma del paciente con dedos equivale a cerca del 1 %.']
      ]
    },
    {
      id: 'cir-profundidad', area: 'cirugia', icono: 'fa-layer-group', titulo: 'Quemaduras: ¿qué tan profunda?', gancho: 'Presiona la piel y mira si vuelve el color',
      fuente: 'AAFP 2020: atención ambulatoria de quemaduras. Los colores cambian con el tono de piel: apóyate en humedad, textura y sensibilidad',
      controles: [{ k: 'g', label: 'Profundidad', val: 1, ops: [[0, 'Epidérmica'], [1, 'Parcial superficial'], [2, 'Parcial profunda'], [3, 'Total']] }],
      dibuja: s => {
        const Q = HONDO[s.g], T = 3.2, [rojo, palido, ret] = Q.col, vivo = y => y > Q.y;
        const foliculo = x => `<path class="lec-foliculo ${vivo(126) ? '' : 'muerto'}" d="M${x} 58L${x + 8} 126"/><circle class="${vivo(126) ? 'lec-f-ambar' : 'lec-muerta'}" cx="${x + 8}" cy="126" r="5"/>`;
        const nervio = x => `<path class="lec-nervio-p ${vivo(150) ? '' : 'muerto'}" d="M${x} 176Q${x - 6} 140 ${x} 104M${x} 122L${x + 9} 108">${vivo(150) ? anima('stroke-opacity', '1;.35;1', s.g === 2 ? 2.4 : .9) : ''}</path>`;
        return '<rect class="lec-capa grasa" x="16" y="146" width="206" height="38"/><rect class="lec-capa dermis" x="16" y="72" width="206" height="74"/><rect class="lec-capa epidermis" x="16" y="56" width="206" height="16"/><rect class="lec-capa musculo" x="16" y="184" width="206" height="26"/>' +
          `<path class="lec-quema g${s.g}" d="M60 56H206V${Q.y - 6}Q133 ${Q.y + 6} 60 ${Q.y - 6}Z">${anima('fill-opacity', '.6;.8;.6', 2)}</path>` +
          foliculo(66) + foliculo(150) + nervio(110) + nervio(188) + (Q.amp ? '<path class="lec-ampolla" d="M84 57Q119 20 154 57Z"/>' : '') +
          txt(20, 48, 'Epidermis', 'lec-chico', 'start') + txt(20, 142, 'Dermis', 'lec-tinta', 'start') + txt(20, 170, 'Grasa', 'lec-tinta', 'start') + txt(119, 226, 'Corte de la piel', 'lec-chico') +
          txt(312, 34, 'Presiona y suelta') + `<circle cx="312" cy="104" r="44" fill="${rojo}"/><circle cx="312" cy="104" r="22" fill="${rojo}"><animate attributeName="fill" values="${rojo};${rojo};${palido};${palido};${rojo};${rojo}" keyTimes="0;.2;.3;.45;${(.47 + ret * .5).toFixed(2)};1" dur="${T}s" repeatCount="indefinite"/></circle>` +
          `<g><animateTransform attributeName="transform" type="translate" values="30 34;30 34;0 0;0 0;30 34;30 34" keyTimes="0;.12;.25;.42;.52;1" dur="${T}s" repeatCount="indefinite"/><path class="lec-mano" d="M304 104Q306 92 318 96L364 142L346 160Z"/></g>` +
          txt(312, 196, ['Vuelve rápido', 'Vuelve rápido', 'Casi no palidece', 'No cambia'][s.g], s.g > 1 ? 'lec-cap rojo' : 'lec-cap') + txt(312, 214, ['Duele', 'Duele mucho', 'Duele poco', 'No duele'][s.g], 'lec-chico');
      },
      lee: s => { const Q = HONDO[s.g]; return { t: Q.t, f: Q.f, n: Q.n }; },
      quiz: [
        ['Quemadura blanca, seca, como cuero, que no duele. ¿Qué significa?', ['Espesor total: necesita injerto', 'Es superficial porque no duele', 'Ya está cicatrizando', 'Primer grado'], 'No duele porque se destruyeron las terminaciones nerviosas.'],
        ['¿Cuál no se suma para calcular los líquidos?', ['La epidérmica (primer grado)', 'La parcial superficial', 'La parcial profunda', 'La de espesor total'], 'Solo enrojece y conserva la barrera de la piel.'],
        ['Ampollas, base rosada y húmeda que palidece al presionar. ¿Qué esperas?', ['Que cicatrice en menos de 3 semanas', 'Que necesite injerto seguro', 'Que no duela', 'Que requiera amputación'], 'Es parcial superficial: conserva folículos desde donde se regenera.']
      ]
    },
    {
      id: 'cir-heridas', area: 'cirugia', icono: 'fa-bandage', titulo: 'Heridas: ¿la cierro o no?', gancho: 'Zona, horas y suciedad deciden el cierre y el día del retiro',
      fuente: 'AAFP 2017: reparación de laceraciones. Los días de retiro son opinión de expertos; el calibre del hilo es orientativo',
      controles: [
        { k: 'z', label: 'Zona', val: 'brazo', ops: Object.keys(ZONA).map(k => [k, ZONA[k][0]]) },
        { k: 'w', label: 'Herida', val: 'limpia', ops: [['limpia', 'Limpia'], ['mord', 'Mordedura'], ['inf', 'Infectada']] },
        { k: 'h', label: 'Tiempo desde la lesión', min: 1, max: 36, step: 1, val: 4, u: 'h' }, { k: 'cm', label: 'Largo', min: 1, max: 12, step: 1, val: 5, u: 'cm' }
      ],
      presets: [['Brazo, 4 horas', { z: 'brazo', w: 'limpia', h: 4, cm: 5 }], ['Cara, 20 horas', { z: 'cara', w: 'limpia', h: 20, cm: 3 }], ['Pierna, 30 horas', { z: 'pierna', w: 'limpia', h: 30, cm: 6 }], ['Perro, mano', { z: 'mano', w: 'mord', h: 3, cm: 3 }]],
      dibuja: s => {
        const C = cierre(s), Z = ZONA[s.z], largo = 40 + s.cm * 22, x0 = 200 - largo / 2, x1 = 200 + largo / 2, y = 70, a = C.ok ? 4 : 17, n = Math.max(2, Math.round(largo / 20)), paso = largo / n, X = d => 40 + d * 15;
        const xs = Array.from({ length: n }, (_, i) => +(x0 + paso * (i + .5)).toFixed(1));
        return '<rect class="lec-piel-f" x="20" y="18" width="360" height="104" rx="16"/>' + (s.w === 'inf' ? `<ellipse class="lec-dolor" cx="200" cy="${y}" rx="${largo / 2 + 14}" ry="34">${anima('fill-opacity', '.25;.5;.25', 1.5)}</ellipse>` : '') +
          `<path class="lec-herida ${s.w === 'inf' ? 'pus' : ''}" d="M${x0} ${y}Q200 ${y - a * 2} ${x1} ${y}Q200 ${y + a * 2} ${x0} ${y}Z">${C.ok ? '' : anima('fill-opacity', '1;.75;1', 1.6)}</path>` +
          (C.ok ? xs.map(x => `<path class="lec-hilo" d="M${x} ${y - 13}V${y + 13}M${x} ${y - 13}l-4 -5M${x} ${y - 13}l5 -4"/>`).join('') + `<path class="lec-aguja" d="M-9 -2Q0 -13 9 -2"><animateMotion dur="${n * .8}s" repeatCount="indefinite" path="${xs.map((x, i) => `${i ? 'L' : 'M'}${x} ${y + 18}L${x} ${y - 18}`).join('')}"/></path>` : '') +
          txt(40, 146, C.ok ? 'Retira los puntos' : 'Sin puntos por ahora', '', 'start') + txt(372, 146, C.ok ? 'Día ' + Z[1] + ' a ' + Z[2] : C.r, C.ok ? 'lec-medio' : '', 'end') +
          `<rect class="lec-tubo-f" x="40" y="164" width="330" height="16" rx="8"/><rect class="lec-f-${C.ok ? 'verde' : s.w === 'inf' ? 'rojo' : 'ambar'}" x="${X(C.ok ? Z[1] : s.w === 'inf' ? 0 : 3)}" y="164" width="${C.ok ? (Z[2] - Z[1]) * 15 : 30}" height="16" rx="5"/>` +
          [0, 3, 5, 7, 10, 14, 21].map(d => txt(X(d), 198, d, 'lec-chico')).join('') + txt(205, 218, 'Días desde el cierre o la lesión', 'lec-chico');
      },
      lee: s => { const C = cierre(s), Z = ZONA[s.z]; return { t: C.t, f: [['Lavado con agua potable', s.cm * 50 + ' a ' + s.cm * 100 + ' mL'], ['Retiro en ' + Z[0].toLowerCase(), C.ok ? Z[1] + ' a ' + Z[2] + ' días' : 'No aplica aún'], ['Hilo no absorbible', C.ok ? Z[3] : 'No aplica aún']], n: C.n }; },
      quiz: [
        ['Herida limpia en la cara, 20 horas después. ¿Se puede cerrar?', ['Sí, en la cabeza se acepta hasta unas 24 horas', 'No, el límite es 6 horas', 'No, nunca después de 12', 'Solo con antibiótico'], 'La regla de las 6 horas no tiene buen respaldo. Limpieza y zona pesan más que el reloj.'],
        ['¿Con qué lavas una herida de 5 cm en el puesto de salud?', ['250 a 500 mL de agua potable a presión', '50 mL de yodo puro', 'Agua oxigenada', 'Solo solución salina estéril'], 'Son 50 a 100 mL por centímetro. El agua potable es tan segura como la salina.'],
        ['¿Cuándo retiras los puntos de la cara?', ['3 a 5 días', '7 a 10 días', '10 a 14 días', '21 días'], 'Dejarlos más tiempo marca la piel. En palmas y plantas se esperan 14 a 21 días.']
      ]
    },
    {
      id: 'cir-anestesia', area: 'cirugia', icono: 'fa-syringe', titulo: 'Lidocaína: ¿cuánta es demasiada?', gancho: 'Suma mililitros y mira cuándo llegas al tope',
      fuente: 'Ficha técnica de lidocaína (Pfizer): 4,5 mg/kg hasta 300 mg, y 7 mg/kg hasta 500 mg con epinefrina; CMAJ 2022: toxicidad por anestésicos',
      controles: [
        { k: 'c', label: 'Concentración', val: 1, ops: [[1, '1 %'], [2, '2 %']] }, { k: 'e', label: 'Con epinefrina', val: 'no', ops: siNo },
        { k: 'kg', label: 'Peso', min: 5, max: 110, step: 1, val: 60, u: 'kg' }, { k: 'v', label: 'Volumen que vas a inyectar', min: 1, max: 60, step: 1, val: 10, u: 'mL' }
      ],
      presets: [['Adulto, 1 %', { c: 1, e: 'no', kg: 60, v: 10 }], ['20 mL al 2 %', { c: 2, e: 'no', kg: 60, v: 20 }], ['Con epinefrina', { c: 1, e: 'si', kg: 60, v: 30 }], ['Niño de 10 kg', { c: 2, e: 'no', kg: 10, v: 3 }]],
      auto: 'v',
      dibuja: s => {
        const R = lido(s), tox = R.p > 1, cerca = R.p > .8, col = tox ? 'rojo' : cerca ? 'ambar' : 'verde', X = v => +(24 + 352 * Math.min(v, 60) / 60).toFixed(1);
        const jeringa = i => { const ml = clamp(s.v - i * 10, 0, 10); return `<g transform="translate(${28 + i * 31} 36)" opacity="${ml ? 1 : .25}"><rect class="lec-jeringa" width="20" height="62" rx="4"/><rect class="lec-f-${col}" x="3" y="${(3 + 56 * (1 - ml / 10)).toFixed(1)}" width="14" height="${(56 * ml / 10).toFixed(1)}" rx="2"/><path class="lec-borde" d="M10 62V80"/></g>`; };
        const cara = '<ellipse class="lec-cara" rx="36" ry="42"/>' + [-1, 1].map(l => R.p > 1.5 ? `<path class="lec-cerrado fino" d="M${l * 14 - 6} -8q6 5 12 0"/>` : `<circle class="lec-pupila" cx="${l * 14}" cy="-8" r="${tox ? 5 : 3.5}"/>`).join('') + `<path class="lec-boca fina" d="${tox ? 'M-12 20q6 -7 12 0t12 0' : 'M-11 17Q0 25 11 17'}"/>`;
        return [0, 1, 2, 3, 4, 5].map(jeringa).join('') + txt(118, 24, s.v + ' mL en jeringas de 10', 'lec-chico') + `<g transform="translate(306 66)"><g>${tox ? transforma('translate', '-2 0;2 0;-2 0', .16) : ''}${cara}</g></g>` + txt(306, 132, R.p > 1.5 ? 'Riesgo de convulsión' : tox ? 'Riesgo de toxicidad' : cerca ? 'Cerca del tope' : 'Bajo el tope', tox ? 'lec-cap rojo' : 'lec-cap') +
          `<rect class="lec-tubo-f" x="24" y="160" width="352" height="18" rx="9"/><rect class="lec-f-${col}" x="24" y="160" width="${(X(s.v) - 24).toFixed(1)}" height="18" rx="9"/><path class="lec-cota ambar" d="M${X(R.ml)} 152v34"/>` + txt(clamp(X(R.ml), 60, 330), 202, 'Tope ' + coma(R.ml) + ' mL', 'lec-chico fuera') + txt(200, 222, miles(R.mg) + ' mg de ' + miles(R.max) + ' mg');
      },
      lee: s => {
        const R = lido(s), tox = R.p > 1;
        return {
          t: tox ? 'Te pasaste del tope' : R.p > .8 ? 'Casi en el tope: no agregues más' : 'Dosis dentro del tope', f: [['Tope', coma(R.ml) + ' mL'], ['Vas a dar', miles(R.mg) + ' mg (' + coma(R.mg / s.kg) + ' mg/kg)'], ['Regla', coma(R.k) + ' mg/kg, máximo ' + R.tope + ' mg']],
          n: (tox ? 'Avisan el sabor metálico, los labios dormidos y el zumbido; luego convulsión y arritmia. Detén la inyección, pide ayuda, oxígeno, benzodiacepina si convulsiona y emulsión lipídica al 20 %, 1,5 mL/kg en bolo.' : 'Al 1 % hay 10 mg por mL y al 2 %, 20 mg. ¿Necesitas más volumen? Diluye o usa epinefrina. Aspira antes de inyectar y cuenta todas las dosis juntas.') + (s.e === 'si' ? ' En dedos es segura hasta 1:100.000 si no hay mala circulación.' : '')
        };
      },
      quiz: [
        ['Niño de 10 kg, lidocaína al 2 % sin epinefrina. ¿Cuál es el tope?', ['2,2 mL', '4,5 mL', '10 mL', '22 mL'], '4,5 mg/kg × 10 kg = 45 mg. Al 2 % hay 20 mg por mL: 2,2 mL.'],
        ['Tras infiltrar, el paciente dice que siente sabor a metal y se le duermen los labios. ¿Qué haces?', ['Parar y vigilar: puede ser toxicidad', 'Terminar rápido', 'Dar más anestesia', 'Dar un antihistamínico'], 'Son los avisos del sistema nervioso. Después pueden venir convulsión y paro.'],
        ['Herida en un dedo de una persona sana. ¿Lidocaína con epinefrina 1:100.000?', ['Es segura', 'Está prohibida siempre', 'Solo en el pulgar', 'Solo diluida al 5 %'], 'Hay más de 10.000 procedimientos reportados sin necrosis. Evítala si hay mala circulación en los dedos.']
      ]
    },
    {
      id: 'cir-tetanos', area: 'cirugia', icono: 'fa-shield-virus', titulo: 'Tétanos: ¿vacuna, suero o nada?', gancho: 'Mueve los años desde la última dosis y ensucia la herida',
      fuente: 'CDC 2026: prevención del tétanos en heridas. En Colombia, confirma con el esquema del PAI',
      controles: [
        { k: 'w', label: 'Herida', val: 'limpia', ops: [['limpia', 'Limpia y pequeña'], ['sucia', 'Sucia o grande']] },
        { k: 'd', label: '¿Esquema primario completo?', val: 'si', ops: [['si', 'Sí, 3 o más dosis'], ['no', 'No'], ['ns', 'No sabe']] },
        { k: 'y', label: 'Años desde la última dosis', min: 0, max: 20, step: 1, val: 7, u: 'años' }, { k: 'i', label: 'VIH o inmunodeficiencia grave', val: 'no', ops: siNo }
      ],
      presets: [['Limpia, 7 años', { w: 'limpia', d: 'si', y: 7, i: 'no' }], ['Sucia, 7 años', { w: 'sucia', d: 'si', y: 7, i: 'no' }], ['Sucia, no sabe', { w: 'sucia', d: 'ns', y: 7, i: 'no' }], ['Limpia, 12 años', { w: 'limpia', d: 'si', y: 12, i: 'no' }]],
      auto: 'y',
      dibuja: s => {
        const R = tetano(s), X = y => 30 + y * 17, sabe = s.d === 'si';
        const linea = sabe
          ? `<rect class="lec-f-verde" x="30" y="52" width="${R.lim * 17}" height="18" rx="4"/><rect class="lec-f-ambar" x="${X(R.lim)}" y="52" width="${(20 - R.lim) * 17}" height="18" rx="4"/>` + txt(X(R.lim / 2), 44, 'Protegido', 'lec-chico') + txt(X((20 + R.lim) / 2), 44, 'Toca refuerzo', 'lec-chico fuera') + `<path class="lec-f-blanco" d="M${X(s.y)} 74l-7 13h14Z"/>` + [0, 5, 10, 15, 20].map(y => txt(X(y), 102, y, 'lec-chico')).join('')
          : '<rect class="lec-caja off" x="30" y="52" width="340" height="18" rx="4"/>' + txt(200, 44, 'Sin esquema completo no hay protección confiable', 'lec-chico fuera');
        const suciedad = s.w === 'sucia' ? [[-12, -4], [4, 5], [14, -3], [-3, 2]].map(([x, y]) => `<circle class="lec-tierra" cx="${x}" cy="${y}" r="3"/>`).join('') + [[-22, 14], [20, 16], [2, -16]].map(([x, y], i) => `<g transform="translate(${x} ${y})"><g>${transforma('rotate', `0;${i % 2 ? '' : '-'}30;0`, 2 + i * .3)}<path class="lec-bacilo" d="M-6 0H4"/><circle class="lec-f-ambar" cx="6" r="3"/></g></g>`).join('') : '';
        return txt(200, 22, 'Años desde la última dosis') + linea +
          en(74, 154, '<rect class="lec-piel-f" x="-46" y="-28" width="92" height="56" rx="12"/><path class="lec-herida" d="M-30 0Q0 -16 30 0Q0 16 -30 0Z"/>' + suciedad) + txt(74, 208, s.w === 'sucia' ? 'Herida sucia' : 'Herida limpia', 'lec-chico') +
          frasco(210, R.vac, 'Vacuna', R.vac ? 'Sí, Td o Tdap' : 'No hoy') + frasco(322, R.ig, 'Inmunoglobulina', R.ig ? 'Sí, 250 UI IM' : 'No');
      },
      lee: s => {
        const R = tetano(s);
        return {
          t: R.ig && R.vac ? 'Vacuna e inmunoglobulina' : R.ig ? 'Solo inmunoglobulina' : R.vac ? 'Solo vacuna' : 'Nada hoy: está protegido', f: [['Refuerzo si la herida es ' + s.w, 'Desde ' + R.lim + ' años'], ['Inmunoglobulina', R.ig ? '250 UI IM, en otro sitio' : 'No la necesita']],
          n: (R.ig && s.d === 'si' ? 'Con VIH o inmunodeficiencia grave y herida sucia se da inmunoglobulina aunque el esquema esté completo. ' : '') + (s.d !== 'si' ? 'Si no sabe o no tiene soporte, trátalo como no vacunado, y programa las dosis que faltan. ' : '') + 'Cuenta como sucia: tierra, saliva, heces, punción, quemadura, aplastamiento o tejido muerto. Lavar y retirar el tejido muerto es tan importante como la vacuna. El antibiótico no previene el tétanos.'
        };
      },
      quiz: [
        ['Pisó un clavo con tierra. Esquema completo, última dosis hace 7 años. ¿Qué das?', ['Solo vacuna', 'Vacuna e inmunoglobulina', 'Nada', 'Solo antibiótico'], 'Herida sucia: refuerzo desde los 5 años. Con esquema completo no necesita inmunoglobulina.'],
        ['Corte limpio con un cuchillo de cocina. Última dosis hace 7 años, esquema completo. ¿Qué das?', ['Nada hoy', 'Vacuna', 'Inmunoglobulina', 'Ambas'], 'En herida limpia y pequeña el refuerzo toca desde los 10 años.'],
        ['Machetazo con tierra. No sabe si está vacunado. ¿Qué das?', ['Vacuna e inmunoglobulina', 'Solo vacuna', 'Solo inmunoglobulina', 'Esperar el carné'], 'Desconocido se trata como no vacunado: 250 UI IM y vacuna en otro sitio.']
      ]
    }
  );
})();
