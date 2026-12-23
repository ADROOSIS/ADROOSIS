/* =========================================================
   ADROOSIS | Semiología: lecciones animadas (contenido)
   Mismo formato que js/estudio-lecciones-data.js, que debe cargar antes.
   Revisión: tools/check-lecciones.js
   ========================================================= */
(function () {
  'use strict';

  const { clamp, gauss, txt, coma, curva, correr, anima } = window.ESTUDIO_LEC_UTIL;
  const siNo = [['no', 'No'], ['si', 'Sí']];
  const seno = (hz, t) => Math.sin(2 * Math.PI * hz * t);

  /* ---------- Presión venosa yugular: el ángulo esternal queda 5 cm por encima de la aurícula ---------- */
  const CLAV = 2.5, MAND = 16;
  const yugular = s => {
    const h = s.p - 5, sen = Math.sin(s.a * Math.PI / 180), d = h <= 0 ? 0 : sen < .02 ? 99 : h / sen;
    return { h, d, ve: d > MAND ? 'arriba' : d < CLAV ? 'abajo' : 'si' };
  };

  /* ---------- Ondas periódicas: suma de campanas [segundo, ancho, altura] en un ciclo de T segundos ---------- */
  const ola = (O, t) => O.e.reduce((y, [m, w, a]) => y + gauss(t, m, w, a) + gauss(t - O.T, m, w, a) + gauss(t + O.T, m, w, a), O.base || 0);
  const latidos = (ts, f) => ts.flatMap((t, i) => f(t, i));
  const REG4 = [.3, 1.3, 2.3, 3.3];
  const YUG = {
    normal: { T: 4, qrs: REG4, e: latidos(REG4, t => [[t - .1, .06, 11], [t + .2, .08, -7], [t + .42, .08, 8], [t + .6, .07, -6]]), t: 'Pulso venoso normal', f: [['Onda a', 'Se contrae la aurícula'], ['Onda v', 'La aurícula se llena'], ['Descensos', 'x, y luego y']], n: 'Dos ondas suaves por latido. Para distinguirla de la carótida: la yugular ondula dos veces, no se palpa, baja al sentarse y desaparece al presionar en la base del cuello.' },
    fa: { T: 4, qrs: [.3, 1.05, 2.3, 3.0], e: latidos([.3, 1.05, 2.3, 3.0], t => [[t + .4, .08, 10], [t + .58, .07, -6]]), t: 'Fibrilación auricular: falta la onda a', f: [['Onda a', 'Ausente'], ['Ritmo', 'Irregular'], ['Queda', 'Solo la v']], n: 'La aurícula tiembla y no empuja. Por la misma razón en fibrilación auricular no hay cuarto ruido.' },
    canon: { T: 6, qrs: [.3, 1.8, 3.3, 4.8], e: [...latidos([.3, 1.8, 3.3, 4.8], t => [[t + .5, .08, 5]]), ...Array.from({ length: 7 }, (_, i) => .1 + i * 6 / 7).map(p => [p, .06, [.3, 1.8, 3.3, 4.8].some(q => p - q > .02 && p - q < .4) ? 34 : 9])], t: 'Ondas a en cañón', f: [['Aparecen', 'De vez en cuando'], ['Significa', 'Aurícula y ventrículo van por su lado'], ['Piensa en', 'Bloqueo AV completo, taquicardia ventricular']], n: 'La aurícula se contrae contra la tricúspide cerrada y la sangre rebota al cuello. En una taquicardia de complejo ancho apuntan a origen ventricular. Toma un electro.' },
    tricus: { T: 4, qrs: REG4, base: 10, e: latidos(REG4, t => [[t + .28, .13, 26], [t + .56, .07, -14]]), t: 'Insuficiencia tricuspídea: onda v gigante', f: [['Onda', 'Grande, en plena sístole'], ['Descenso', 'y brusco'], ['Busca', 'Hígado pulsátil, soplo que sube al inspirar']], n: 'Cada latido devuelve sangre a la aurícula y sube al cuello. Es la causa más común de una onda v grande.' },
    tapon: { T: 4, qrs: REG4, base: 20, e: latidos(REG4, t => [[t - .1, .07, 8], [t + .2, .09, -18], [t + .46, .14, 7]]), t: 'Taponamiento: se pierde el descenso y', f: [['Presión', 'Alta'], ['Descenso x', 'Conservado'], ['Descenso y', 'Ausente']], n: 'El líquido aprieta también en diástole y la aurícula no logra vaciarse. Con hipotensión y pulso paradójico es una urgencia: ecografía y drenaje.' },
    constr: { T: 4, qrs: REG4, base: 20, e: latidos(REG4, t => [[t - .1, .05, 7], [t + .18, .06, -17], [t + .42, .07, 8], [t + .56, .045, -26]]), t: 'Pericarditis constrictiva: forma de W', f: [['Presión', 'Alta'], ['Descensos', 'x, y profundos y rápidos'], ['Signo de Kussmaul', 'La yugular sube al inspirar']], n: 'El ventrículo se llena de golpe y choca contra un pericardio rígido. Se parece a una cirrosis: ascitis y edema, pero con yugulares altas. El signo de Kussmaul también aparece en falla derecha e infarto del ventrículo derecho.' }
  };

  /* ---------- Pulso arterial ---------- */
  const OCHO = Array.from({ length: 8 }, (_, i) => .2 + i * .8);
  const onda1 = (t, a) => [[t + .12, .06, a], [t + .26, .09, a * .55], [t + .42, .05, a * .14]];
  const PULSO = {
    normal: { T: 6.4, e: latidos(OCHO, t => onda1(t, 40)), t: 'Pulso normal', f: [['Subida', 'Rápida'], ['Amplitud', 'Igual en cada latido']], n: 'Palpa la carótida para juzgar la forma y la radial para el ritmo. No palpes las dos carótidas a la vez.' },
    parvus: { T: 6.4, e: latidos(OCHO, t => [[t + .3, .13, 19]]), t: 'Pequeño y tardío', f: [['Piensa en', 'Estenosis aórtica grave'], ['Mejor sitio', 'Carótida'], ['Busca', 'Soplo en rombo, síncope']], n: 'La puerta estrecha deja salir la sangre despacio. En personas mayores con arterias rígidas puede faltar aunque la estenosis sea grave.' },
    salton: { T: 6.4, e: latidos(OCHO, t => [[t + .1, .05, 62], [t + .2, .05, 16]]), t: 'Saltón', f: [['Piensa en', 'Insuficiencia aórtica, ductus'], ['También', 'Fiebre, anemia, embarazo, hipertiroidismo'], ['Presión', 'De pulso amplia']], n: 'Sube de golpe y se derrumba. Se nota más al levantar el brazo del paciente.' },
    bisf: { T: 6.4, e: latidos(OCHO, t => [[t + .1, .045, 42], [t + .26, .055, 38]]), t: 'De dos picos', f: [['Piensa en', 'Insuficiencia aórtica grave, sola o con estenosis'], ['También', 'Miocardiopatía hipertrófica obstructiva']], n: 'Los dos picos están en sístole. Con el dedo es difícil separarlo del pulso dícroto, que tiene el segundo pico en diástole.' },
    alter: { T: 6.4, e: latidos(OCHO, (t, i) => onda1(t, i % 2 ? 22 : 44)), t: 'Alternante', f: [['Ritmo', 'Regular'], ['Amplitud', 'Uno fuerte, uno débil'], ['Piensa en', 'Falla grave del ventrículo izquierdo']], n: 'Si el ritmo es irregular no es alternante: puede ser bigeminismo. Compara el pulso con el electro o con los ruidos.' },
    parad: { T: 6.4, resp: true, e: latidos(OCHO, (t, i) => onda1(t, [42, 30, 14, 22, 42, 30, 14, 22][i])), t: 'Paradójico', f: [['Qué es', 'La sistólica cae más de 10 mmHg al inspirar'], ['Piensa en', 'Taponamiento, asma grave, EPOC'], ['Cómo se mide', 'Con el tensiómetro, no con el dedo']], n: 'Desinfla lento. Anota cuando oyes ruidos solo al espirar y cuando los oyes en todo el ciclo: la diferencia es el pulso paradójico.' }
  };

  /* ---------- Ruidos del corazón: 4 latidos de 0,95 s; los dos primeros en inspiración ---------- */
  const LAT = .95, TC = 4 * LAT, S1 = .16, A2 = .48;
  const camp = (t, m, w) => Math.exp(-Math.pow((t - m) / w, 2));
  const EXTRA = {
    normal: { ins: .055, esp: 0, t: 'Desdoblamiento normal', f: [['Al inspirar', 'S2 se separa'], ['Al espirar', 'S2 se junta'], ['Foco', 'Pulmonar']], n: 'Al inspirar llega más sangre al lado derecho y la pulmonar cierra un poco después. Es un hallazgo sano, más claro en jóvenes.' },
    amplio: { ins: .1, esp: .05, t: 'Desdoblamiento amplio', f: [['Al inspirar', 'Muy separado'], ['Al espirar', 'Sigue separado'], ['Piensa en', 'Bloqueo de rama derecha']], n: 'El ventrículo derecho se activa tarde y la pulmonar cierra siempre después. Mira V1 en el electro.' },
    fijo: { ins: .07, esp: .07, t: 'Desdoblamiento fijo', f: [['Al inspirar', 'Separado'], ['Al espirar', 'Igual de separado'], ['Piensa en', 'Comunicación interauricular']], n: 'La comunicación reparte la sangre entre las dos aurículas y la respiración ya no cambia nada. Pide ecocardiograma.' },
    parad: { ins: 0, esp: .06, t: 'Desdoblamiento paradójico', f: [['Al inspirar', 'Se junta'], ['Al espirar', 'Se separa'], ['Piensa en', 'Bloqueo de rama izquierda, estenosis aórtica grave']], n: 'La aórtica cierra tarde, después de la pulmonar. Por eso todo ocurre al revés.' },
    s3: { ins: .03, esp: 0, x: [[A2 + .15, .02, .6, 'S3']], t: 'Tercer ruido (S3)', f: [['Cuándo', 'Poco después de S2'], ['Cómo', 'Campana, ápex, decúbito izquierdo'], ['Piensa en', 'Falla cardíaca con sobrecarga']], n: 'La sangre entra de golpe a un ventrículo ya lleno. En niños, jóvenes y embarazo puede ser normal. En un adulto mayor con disnea pesa mucho.' },
    s4: { ins: .03, esp: 0, x: [[S1 - .1, .018, .55, 'S4']], t: 'Cuarto ruido (S4)', f: [['Cuándo', 'Justo antes de S1'], ['Piensa en', 'Ventrículo rígido: hipertensión, isquemia'], ['Nunca en', 'Fibrilación auricular']], n: 'La aurícula empuja contra un ventrículo que no cede. Sin contracción auricular no hay cuarto ruido.' },
    click: { ins: .03, esp: 0, clic: S1 + .17, t: 'Clic en mitad de la sístole', f: [['Cuándo', 'Entre S1 y S2'], ['Piensa en', 'Prolapso mitral'], ['A veces', 'Seguido de un soplo tardío']], n: 'Es agudo y seco. Al ponerse de pie el ventrículo se achica y el clic se adelanta hacia S1; en cuclillas se atrasa.' },
    roce: { ins: .03, esp: 0, roce: true, t: 'Roce pericárdico', f: [['Suena como', 'Cuero o lija, muy cerca del oído'], ['Cómo', 'Sentado, inclinado, al final de la espiración'], ['Piensa en', 'Pericarditis']], n: 'Puede tener hasta tres tiempos por latido, pero solo cerca de la mitad de los pacientes con roce tiene los tres. Va y viene: si no lo oyes, vuelve a buscarlo. A diferencia del roce pleural, sigue cuando el paciente aguanta la respiración.' }
  };
  const partes = (id, t) => {
    const X = EXTRA[id], n = Math.floor(t / LAT) % 4, u = t % LAT, gap = n < 2 ? X.ins : X.esp;
    return {
      s1: camp(u, S1, .016), s2: .8 * camp(u, A2, .011) + (gap ? .7 * camp(u, A2 + gap, .011) : 0),
      ex: (X.x || []).reduce((y, [m, w, a]) => y + a * camp(u, m, w), 0), clic: X.clic ? .6 * camp(u, X.clic, .006) : 0,
      roce: X.roce ? .5 * (camp(u, .3, .07) + .7 * camp(u, .62, .05) + .6 * camp(u, .06, .025)) : 0
    };
  };

  /* ---------- Toma de la presión ---------- */
  const TA = { no: { sis: 134, dia: 84 }, si: { sis: 176, dia: 96, g: [152, 126] } };
  /* [sistólica, diastólica]. Manguito: ensayo Cuff(SZ) 2023, una talla de error; su resumen solo da la sistólica. Colgando: ensayo ARMS 2024. Alto: AHA 2005, 2 mmHg por pulgada */
  const errorTA = s => { const m = { peque: 5, ok: 0, grande: -4 }[s.m], [bs, bd] = { alto: [-8, -8], ok: [0, 0], bajo: [7, 4] }[s.b]; return [m + bs, bd]; };
  const toma = s => {
    const R = TA[s.g], [e, ed] = errorTA(s), man = 200 - s.x, k = clamp((man - R.dia - ed) / (R.sis + e - R.dia - ed)), real = man - ed - (e - ed) * k, suena = real < R.sis && real > R.dia, hueco = suena && R.g && real < R.g[0] && real > R.g[1];
    return { R, e, ed, lee: (R.sis + e) + (s.m === 'ok' ? '/' + (R.dia + ed) : ' de sistólica'), man, real, suena: suena && !hueco, hueco, fase: real >= R.sis ? 'antes' : real <= R.dia ? 'fin' : hueco ? 'hueco' : 'suena' };
  };

  /* ---------- Edema ---------- */
  const grado = f => f === 0 ? 0 : f <= 2 ? 1 : f <= 4 ? 2 : f <= 6 ? 3 : 4;
  const VUELVE = ['', 'enseguida', 'en menos de 15 s', 'en 15 a 60 s', 'en 2 a 3 min'];
  const edema = s => {
    if (s.f === 0) return { t: 'Hinchado y no deja huella', b: 'Linfedema avanzado o mixedema', n: 'Intenta pellizcar la piel en la base del segundo dedo del pie: si no puedes levantarla (signo de Stemmer), apunta a linfedema. Pide TSH si hay otros signos de hipotiroidismo. Si respeta el dorso del pie, piensa en lipedema.' };
    if (s.l === 'uno') return s.c === 'agudo'
      ? { t: 'Una pierna, de repente: descarta trombosis', b: 'Trombosis venosa profunda', n: 'Mide las dos pantorrillas 10 cm por debajo de la tuberosidad tibial: más de 3 cm de diferencia suma en la escala de Wells. Sigue con dímero D o ecografía según el riesgo. También celulitis, quiste de Baker roto o trauma.' }
      : { t: 'Una pierna, hace meses', b: 'Insuficiencia venosa o linfedema', n: 'Busca várices, piel oscura y úlcera sobre el tobillo interno. Si no hay causa clara, piensa en una compresión en la pelvis: examina abdomen, pelvis y ganglios.' };
    return s.c === 'agudo'
      ? { t: 'Las dos piernas, en días', b: 'Corazón, riñón o hígado', n: 'Mira el cuello: yugulares altas apuntan al corazón. Pide creatinina, albúmina, orina y función hepática. En embarazo toma la presión y busca proteínas: puede ser preeclampsia.' }
      : { t: 'Las dos piernas, hace meses', b: 'Venas, fármacos o falla crónica', n: 'Revisa la lista de medicamentos: amlodipino, AINE, corticoides, pregabalina y glitazonas hinchan. El edema por amlodipino suele no mejorar con diurético. Pregunta por ronquido y apnea del sueño.' };
  };

  /* ---------- Color: hemoglobina sin oxígeno en el capilar. Aproximación: la arterial más 1,9 g/dL que entrega el tejido ---------- */
  const desoxi = s => s.hb * (1 - s.sat / 100) + 1.9;
  const mezcla = (a, b, k) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * clamp(k))).join() + ')';
  const color = s => {
    const d = desoxi(s), azul = clamp((d - 4.2) / 2.2), pal = clamp((11 - s.hb) / 6), ama = clamp((s.bil - 2) / 8);
    const tine = (c, kp) => { const p = c.map((v, i) => v + ([236, 214, 196][i] - v) * pal * kp), y = p.map((v, i) => v + ([224, 178, 40][i] - v) * ama * .7); return y; };
    const AZ = [92, 104, 168];
    return { d, central: d >= 5, icter: s.bil >= 2.5, palido: s.hb < 9, piel: mezcla(tine([214, 160, 127], .7), AZ, azul * .45), labio: mezcla(tine([190, 74, 88], .85), AZ, azul), unas: mezcla(tine([240, 170, 168], .85), AZ, Math.max(azul, s.frio === 'si' ? .75 : 0)), mano: mezcla(tine([214, 160, 127], .7), AZ, Math.max(azul * .45, s.frio === 'si' ? .35 : 0)), ojo: mezcla([248, 250, 252], [236, 200, 60], clamp((s.bil - 1.5) / 5)), conj: mezcla([214, 84, 96], [246, 222, 214], pal) };
  };

  /* ---------- Ascitis: corte transversal del abdomen. El nivel del líquido queda siempre horizontal ---------- */
  const nivelAsc = L => { const frac = L / 11; let a = -1, b = 1; for (let i = 0; i < 40; i++) { const u = (a + b) / 2; (Math.acos(u) - u * Math.sqrt(1 - u * u)) / Math.PI > frac ? a = u : b = u; } return (a + b) / 2; };
  const percute = s => {
    const lat = s.pos === 'lat', A = 84, B = 58, cx = 136, cy = 120, th = (215 - s.x * 2.5) * Math.PI / 180;
    let px = A * Math.cos(th), py = -B * Math.sin(th);
    if (lat) [px, py] = [-py, px];
    const ry = lat ? A : B, u = nivelAsc(s.L), nivel = cy + u * ry;
    return { lat, A, B, cx, cy, px: cx + px, py: cy + py, nx: px, ny: py, nivel, mate: s.L > 0 && cy + py > nivel };
  };
  const golpe = (mate, t) => mate ? Math.exp(-t / .022) * (.6 * seno(95, t) + .3 * seno(140, t)) : Math.exp(-t / .09) * (.42 * seno(190, t) + .26 * seno(380, t) + .12 * seno(570, t));

  window.ESTUDIO_LECCIONES.push(
    {
      id: 'sem-yugular', area: 'semiologia', icono: 'fa-bed', titulo: 'Mide la presión yugular', gancho: 'Sube la cama hasta que la vena se deje ver',
      fuente: 'Stanford Medicine 25; UCSF: Jugular Venous Pulsations. Regla de los 5 cm: aproximada',
      controles: [{ k: 'p', label: 'Presión real en la aurícula', min: 1, max: 22, step: 1, val: 14, u: 'cmH₂O' }, { k: 'a', label: 'Cabecera de la cama', min: 0, max: 90, step: 5, val: 45, u: '°' }],
      presets: [['Normal', { p: 7, a: 30 }], ['Alta a 45°', { p: 14, a: 45 }], ['Muy alta: siéntalo', { p: 19, a: 45 }], ['Ya sentado', { p: 19, a: 90 }], ['Deshidratado', { p: 3, a: 45 }]],
      dibuja: s => {
        const Y = yugular(s), k = 5.6, px = 104, py = 160, lleno = clamp(Y.d, 0, MAND), rad = s.a * Math.PI / 180, yN = py - Y.h * k;
        // La aurícula: siempre 5 cm bajo el ángulo esternal, dentro del tórax
        const r = s.a ? clamp((5 * k - 20 * Math.cos(rad)) / Math.sin(rad), 0, 30) : 30, ax = px - r * Math.cos(rad) + 20 * Math.sin(rad);
        return `<path class="lec-tubo" d="M12 ${py + 50}H${(px + 50 * Math.sin(rad)).toFixed(1)}L${(px + 140 * Math.cos(rad) + 50 * Math.sin(rad)).toFixed(1)} ${(py + 50 * Math.cos(rad) - 140 * Math.sin(rad)).toFixed(1)}"/>` +
          `<g transform="rotate(${-s.a} ${px} ${py})"><rect class="lec-piel-f" x="${px - 70}" y="${py - 4}" width="84" height="48" rx="14"/><rect class="lec-piel-f" x="${px}" y="${py - 1}" width="94" height="19"/><circle class="lec-piel-f" cx="${px + 118}" cy="${py + 6}" r="25"/>` +
          `<path class="lec-tubo" d="M${px + CLAV * k} ${py + 7}H${px + MAND * k}"/>${lleno > CLAV ? `<path class="lec-yugular" d="M${px + CLAV * k} ${py + 7}H${(px + lleno * k).toFixed(1)}">${anima('stroke-width', '4;7;5;6;4', 1)}</path>` : ''}</g>` +
          `<circle class="lec-corazon" cx="${ax.toFixed(1)}" cy="${py + 5 * k}" r="7"/><circle class="lec-punto ambar" cx="${px}" cy="${py}" r="5"/>` +
          (Y.h > 0 && yN > 6 ? `<path class="lec-marca" d="M${px} ${yN.toFixed(1)}H276"/><path class="lec-cota verde" d="M270 ${py}V${yN.toFixed(1)}M264 ${py}h12M264 ${yN.toFixed(1)}h12"/>` : '') + `<path class="lec-marca" d="M${px} ${py}H276"/>` +
          txt(338, 40, 'Sobre el ángulo', 'lec-chico') + txt(338, 64, Y.ve === 'si' ? Y.h + ' cm' : '?', 'lec-grande') + txt(338, 92, 'más 5 cm', 'lec-chico') + txt(338, 118, Y.ve === 'si' ? s.p + ' cmH₂O' : '—', 'lec-medio') + txt(338, 150, Y.ve === 'si' ? (Y.h > 3 ? 'Alta' : 'Normal') : { arriba: 'Pasa la mandíbula', abajo: 'Bajo la clavícula' }[Y.ve], 'lec-cap' + (Y.ve === 'si' && Y.h <= 3 ? '' : ' rojo')) +
          txt(338, 204, '● Ángulo esternal', 'lec-chico fuera') + txt(338, 220, '● Aurícula, 5 cm abajo', 'lec-chico rojo');
      },
      lee: s => {
        const Y = yugular(s), f = [['Altura sobre el ángulo', Y.ve === 'si' ? Y.h + ' cm' : 'No se puede medir'], ['Presión estimada', Y.ve === 'si' ? s.p + ' cmH₂O' : '—'], ['Normal', 'hasta 3 cm, o 8 cmH₂O']];
        if (Y.ve === 'arriba') return { t: s.a < 90 ? 'Sube la cabecera: no ves el tope' : 'Tan alta que pasa la mandíbula', f, n: 'La vena está llena hasta arriba y parece que no late. Es un error frecuente decir que no hay ingurgitación. Sienta al paciente y vuelve a mirar.' };
        if (Y.ve === 'abajo') return { t: Y.h > 0 ? 'Baja la cabecera para verla' : 'Vena vacía', f, n: Y.h > 0 ? 'La presión puede ser normal: el tope quedó escondido detrás de la clavícula.' : 'Presión baja: ni acostado asoma. Encaja con falta de volumen; confírmalo con el resto del examen.' };
        return { t: Y.h > 3 ? 'Presión venosa alta' : 'Presión venosa normal', f, n: (Y.h > 3 ? 'Piensa en falla cardíaca derecha, taponamiento, embolia pulmonar o sobrecarga de líquidos. ' : '') + 'La altura vertical no cambia al mover la cama; solo cambia si la puedes ver. Usa la yugular interna derecha, con luz de lado. Presiona el abdomen unos 10 segundos: si sube y se queda arriba, el corazón derecho no maneja más volumen.' };
      },
      quiz: [
        ['La yugular se ve 6 cm por encima del ángulo esternal, a 45°. ¿Qué presión estimas?', ['11 cmH₂O', '6 cmH₂O', '1 cmH₂O', '45 cmH₂O'], 'Suma 5 cm: 11 cmH₂O, que es alta.'],
        ['Disnea, edema y no ves ondas en el cuello a 30°. ¿Qué haces?', ['Sentarlo y mirar otra vez', 'Anotar que es normal', 'Acostarlo del todo', 'Dar líquidos'], 'Puede estar tan alta que el tope pasa la mandíbula.'],
        ['Subes la cama de 30° a 60°. ¿Qué pasa con la altura vertical del pulso?', ['No cambia', 'Se duplica', 'Baja a la mitad', 'Llega a cero'], 'Depende de la presión, no de la cama.']
      ]
    },
    {
      id: 'sem-ondas', area: 'semiologia', icono: 'fa-wave-square', titulo: 'Ondas del cuello', gancho: 'Lee en la yugular lo que pasa en la aurícula',
      fuente: 'CCJM 2013: Jugular venous pressure revisited; Universidad de Washington. Trazados esquemáticos',
      controles: [{ k: 'x', label: 'Hallazgo', val: 'normal', ops: [['normal', 'Normal'], ['fa', 'Fibrilación auricular'], ['canon', 'Bloqueo completo'], ['tricus', 'Insuf. tricuspídea'], ['tapon', 'Taponamiento'], ['constr', 'Constrictiva']] }],
      dibuja: s => {
        const O = YUG[s.x], E = 440, X = t => t / O.T * E, f = x => 126 - 1.5 * ola(O, (x / E * O.T) % O.T);
        let c = `<path class="lec-linea azul grueso" d="${curva(f, 0, 2 * E, 640)}"/>`;
        for (let r = 0; r < 2; r++) c += O.qrs.map(q => { const x = r * E + X(q); return `<path class="lec-linea" d="M${(x - 26).toFixed(1)} 200H${(x - 3).toFixed(1)}l3 -24l4 32l3 -8h20"/>`; }).join('');
        if (s.x === 'normal') for (let r = 0; r < 2; r++) c += O.qrs.map(q => txt((r * E + X(q - .1)).toFixed(1), 98, 'a', 'lec-cap') + txt((r * E + X(q + .42)).toFixed(1), 102, 'v', 'lec-cap') + txt((r * E + X(q + .2)).toFixed(1), 152, 'x', 'lec-chico') + txt((r * E + X(q + .62)).toFixed(1), 152, 'y', 'lec-chico')).join('');
        return `<path class="lec-marca" d="M0 126H400"/>` + correr(c, E, O.T * 1.6) + txt(8, 22, 'Yugular', 'lec-chico na', 'start') + txt(8, 222, 'Electro', 'lec-chico', 'start') + (O.base ? txt(392, 22, 'Presión alta', 'lec-chico rojo', 'end') + txt(392, 143, 'Nivel normal', 'lec-chico', 'end') : '');
      },
      lee: s => YUG[s.x],
      quiz: [
        ['Pulso de 34 y, de vez en cuando, una onda enorme en el cuello.', ['Bloqueo AV completo', 'Taponamiento', 'Insuficiencia aórtica', 'Fibrilación auricular'], 'Ondas a en cañón: la aurícula choca contra la tricúspide cerrada.'],
        ['Hipotensión y yugulares altas, sin descenso y. ¿Qué temes?', ['Taponamiento', 'Pericarditis constrictiva', 'Deshidratación', 'Estenosis aórtica'], 'En la constrictiva el descenso y es profundo; en el taponamiento se pierde.'],
        ['¿Cómo sabes que lo que late es la yugular y no la carótida?', ['No se palpa y cambia con la posición', 'Es más fuerte al tocarla', 'Late una sola vez', 'Está siempre a la izquierda'], 'La carótida se palpa, late una vez y no cambia al sentarlo.']
      ]
    },
    {
      id: 'sem-pulsos', area: 'semiologia', icono: 'fa-hand', titulo: 'Lo que cuenta el pulso', gancho: 'Mira la onda bajo el dedo y nombra la causa',
      fuente: 'Clinical Methods, NCBI: The Carotid Pulse. Trazados esquemáticos',
      controles: [{ k: 'x', label: 'Tipo de pulso', val: 'normal', ops: [['normal', 'Normal'], ['parvus', 'Pequeño y tardío'], ['salton', 'Saltón'], ['bisf', 'Dos picos'], ['alter', 'Alternante'], ['parad', 'Paradójico']] }],
      dibuja: s => {
        const P = PULSO[s.x], E = 640, f = x => 150 - 1.55 * ola(P, (x / E * P.T) % P.T), seg = P.T * 1.5;
        let c = `<path class="lec-linea rojo grueso" d="${curva(f, 0, 2 * E, 1100)}"/>`;
        if (P.resp) for (let r = 0; r < 4; r++) c += `<rect class="lec-banda" x="${r * E / 2 + 70}" y="30" width="170" height="134"/>` + txt(r * E / 2 + 155, 184, 'Inspira', 'lec-chico fuera');
        const v = Array.from({ length: 65 }, (_, i) => (7 + Math.max(0, ola(P, (i / 64 + 60 / E) * P.T % P.T)) * .24).toFixed(1)).join(';');
        return `<g>${correr(c, E, seg)}</g><path class="lec-cursor" stroke-width="2" d="M60 28V166"/><circle class="lec-f-sangre" cx="60" cy="196" r="8">${anima('r', v, seg)}</circle>` + txt(84, 200, 'Bajo tu dedo', 'lec-chico', 'start') + txt(392, 20, P.t, 'lec-cap', 'end');
      },
      lee: s => PULSO[s.x],
      quiz: [
        ['Pulso regular, un latido fuerte y uno débil. ¿Qué indica?', ['Falla grave del ventrículo izquierdo', 'Fibrilación auricular', 'Insuficiencia aórtica', 'Deshidratación'], 'Es el pulso alternante. El ritmo tiene que ser regular.'],
        ['La sistólica cae 18 mmHg al inspirar. ¿Qué buscas primero?', ['Taponamiento o broncoespasmo grave', 'Estenosis aórtica', 'Fiebre', 'Hipertiroidismo'], 'Más de 10 mmHg es pulso paradójico.'],
        ['Síncope de esfuerzo y carótida que sube lento y débil.', ['Estenosis aórtica grave', 'Insuficiencia aórtica', 'Ductus', 'Anemia'], 'Pulso pequeño y tardío. Pide ecocardiograma.']
      ]
    },
    {
      id: 'sem-ruidos', area: 'semiologia', icono: 'fa-ear-listen', titulo: 'Más allá del lub-dub', gancho: 'Escucha S3, S4, clics, roces y un S2 que se parte',
      fuente: 'Manual MSD: auscultación cardíaca; McMaster Textbook; AAFP 2007: pericarditis aguda. Sonido sintético, con audífonos se oye mejor',
      controles: [{ k: 'x', label: 'Hallazgo', val: 'normal', ops: [['normal', 'S2 normal'], ['amplio', 'S2 amplio'], ['fijo', 'S2 fijo'], ['parad', 'S2 paradójico'], ['s3', 'S3'], ['s4', 'S4'], ['click', 'Clic'], ['roce', 'Roce']] }],
      ciclo: () => TC, hz: s => s.x === 'roce' ? 480 : 0,
      onda: (s, t, r) => { const p = partes(s.x, t); return .85 * (p.s1 * seno(65, t) + p.s2 * seno(105, t) + p.ex * seno(60, t) * 1.2 + p.clic * seno(420, t)) + .7 * p.roce * r; },
      dibuja: s => {
        const E = 640, X = EXTRA[s.x], L = E / 4;
        let d = '', m = '';
        for (let x = 0; x <= E + 400; x += 1.5) { const p = partes(s.x, x % E / E * TC), a = 1 + 56 * Math.max(p.s1, p.s2, p.ex, p.clic, p.roce * (.7 + .3 * Math.sin(x * 2.7))); d += `M${x} ${(98 - a).toFixed(1)}V${(98 + a).toFixed(1)}`; }
        for (let i = 0; i < 7; i++) {
          const x0 = i * L, u = v => (x0 + v / LAT * L).toFixed(1);
          m += txt(u(S1), 176, 'S1', 'lec-cap') + txt(u(A2 + .02), 176, 'S2', 'lec-cap') + (X.x || []).map(e => txt(u(e[0]), 26, e[3], 'lec-cap rojo')).join('') + (X.clic ? txt(u(X.clic), 50, 'Clic', 'lec-cap rojo') : '');
          if (i % 2 === 0) m += `<rect class="${i % 4 ? 'lec-tubo-f' : 'lec-f-azul'}" x="${x0 + 2}" y="190" width="${2 * L - 4}" height="22" rx="8"/>` + txt(x0 + L, 205, i % 4 ? 'Espira' : 'Inspira', 'lec-chico');
        }
        return correr(`<path class="lec-fono" d="${d}"/>${m}`, E, TC);
      },
      lee: s => EXTRA[s.x],
      quiz: [
        ['Mujer de 30 años con S2 partido igual al inspirar y al espirar.', ['Comunicación interauricular', 'Bloqueo de rama izquierda', 'Normal', 'Pericarditis'], 'El desdoblamiento fijo es el dato clásico.'],
        ['¿En qué ritmo es imposible oír un cuarto ruido?', ['Fibrilación auricular', 'Taquicardia sinusal', 'Bradicardia sinusal', 'Extrasístoles'], 'Hace falta que la aurícula se contraiga.'],
        ['Dolor en el pecho que mejora al inclinarse y un ruido de lija con cada latido. ¿Cómo lo separas del roce pleural?', ['Sigue al aguantar la respiración', 'Desaparece al aguantar la respiración', 'Solo suena en la espalda', 'Se palpa'], 'El roce pericárdico sigue al corazón, no a la respiración.']
      ]
    },
    {
      id: 'sem-presion', area: 'semiologia', icono: 'fa-gauge', titulo: 'Toma bien la presión', gancho: 'Desinfla, escucha y descubre qué error engaña',
      fuente: 'AHA 2019 y 2005: medición de la presión; ensayos Cuff(SZ), 2023, y ARMS, 2024 (JAMA Intern Med). Son promedios: en tu paciente el error puede ser otro',
      controles: [
        { k: 'm', label: 'Manguito', val: 'ok', ops: [['peque', 'Pequeño'], ['ok', 'Correcto'], ['grande', 'Grande']] }, { k: 'x', label: 'Aire que soltaste desde 200', min: 0, max: 140, step: 2, val: 80, u: 'mmHg' },
        { k: 'b', label: 'Brazo', val: 'ok', ops: [['alto', '10 cm más alto'], ['ok', 'A nivel del corazón'], ['bajo', 'Colgando']] }, { k: 'g', label: 'Paciente con silencio auscultatorio', val: 'no', ops: siNo }
      ],
      presets: [['Bien tomada', { m: 'ok', b: 'ok', g: 'no', x: 80 }], ['Manguito pequeño', { m: 'peque', b: 'ok', g: 'no', x: 64 }], ['Brazo colgando', { m: 'ok', b: 'bajo', g: 'no', x: 64 }], ['En el silencio', { m: 'ok', b: 'ok', g: 'si', x: 60 }]],
      auto: 'x', ciclo: () => 3.2, hz: () => 0,
      onda: (s, t) => { const T = toma(s), u = t % .8; return T.suena ? (.55 + .35 * clamp(1 - Math.abs((T.real - T.R.dia) / (T.R.sis - T.R.dia) - .45) * 1.6)) * camp(u, .2, .028) * (.8 * seno(85, u) + .2 * seno(150, u)) : 0; },
      dibuja: s => {
        const T = toma(s), R = T.R, Y = p => 190 - (p - 50) * 1.06, E = 480, L = E / 6;
        const art = x => { const u = (x % L) / L; return Y(R.dia + (R.sis - R.dia) * clamp(camp(u, .28, .11) + .55 * camp(u, .46, .12) + .18 * camp(u, .68, .1))); };
        let c = `<path class="lec-linea rojo grueso" d="${curva(art, 0, E + 240, 700)}"/>`;
        const col = (200 - T.man) / 150;
        return `<rect class="lec-tubo-f" x="22" y="31" width="20" height="159" rx="8"/><rect class="lec-f-${T.suena ? 'verde' : 'celeste'}" x="22" y="${(31 + col * 159).toFixed(1)}" width="20" height="${((1 - col) * 159).toFixed(1)}" rx="6"/>` + [200, 160, 120, 80].map(p => txt(48, Y(p) + 4, p, 'lec-chico', 'start')).join('') + txt(32, 212, T.man, 'lec-medio') + txt(54, 212, 'mmHg', 'lec-chico', 'start') +
          `<svg x="84" y="26" width="196" height="170" viewBox="84 26 196 170"><g transform="translate(84 0)">${correr(c, E, 4.8)}</g><path class="lec-cota ambar" d="M84 ${Y(T.real).toFixed(1)}H280"/></svg>` + txt(182, 212, 'Arteria y manguito', 'lec-chico') +
          `<circle class="lec-tubo-f" cx="338" cy="72" r="30"/><circle class="lec-f-sangre" cx="338" cy="72" r="${T.fase === 'antes' ? 3 : T.fase === 'fin' ? 20 : 8}">${T.fase === 'antes' || T.fase === 'fin' ? '' : anima('r', '4;17;4', .8)}</circle>` + txt(338, 28, 'La arteria', 'lec-chico') +
          txt(338, 126, { antes: 'Silencio', suena: 'Se oye', hueco: 'Silencio falso', fin: 'Silencio' }[T.fase], 'lec-cap' + (T.fase === 'hueco' ? ' rojo' : '')) + txt(338, 156, 'Anotarías', 'lec-chico') + txt(338, 180, T.lee.replace(' de sistólica', '/?'), 'lec-medio') + txt(338, 202, T.e ? 'Real: ' + R.sis + '/' + R.dia : 'Es la real', 'lec-chico' + (T.e ? ' rojo' : ''));
      },
      lee: s => {
        const T = toma(s), R = T.R;
        return {
          t: T.hueco ? 'Silencio auscultatorio: aún no es la diastólica' : T.e > 0 ? 'Lees de más' : T.e < 0 ? 'Lees de menos' : { antes: 'Arteria cerrada: no se oye nada', suena: 'La arteria se abre y golpea', fin: 'Arteria abierta: el sonido desaparece' }[T.fase],
          f: [['Presión real', R.sis + '/' + R.dia], ['Lo que anotarías', T.lee], ['Diferencia en la sistólica', (T.e > 0 ? '+' : '') + String(T.e).replace('-', '−') + ' mmHg']],
          n: (s.g === 'si' ? 'Si inflas solo hasta 140 empiezas dentro del silencio y anotas una sistólica falsa de 126. Palpa la radial al inflar y sube 30 mmHg más desde que desaparece. ' : '') + (s.m === 'peque' ? 'Un manguito una talla menor suma cerca de 5 mmHg a la sistólica; dos tallas menor, cerca de 20. ' : s.m === 'grande' ? 'Un manguito una talla mayor resta cerca de 4 mmHg a la sistólica. ' : '') + (s.b === 'bajo' ? 'El brazo colgando suma cerca de 7 a la sistólica y 4 a la diastólica. ' : s.b === 'alto' ? 'Cada 2,5 cm por encima del corazón restan cerca de 2 mmHg. ' : '') +
            'La cámara debe rodear del 75 al 100 % del brazo. Paciente sentado, espalda y brazo apoyados, pies en el piso, 5 minutos de reposo y sin hablar. Desinfla unos 2 mmHg por segundo.'
        };
      },
      quiz: [
        ['Brazo de 40 cm y manguito de adulto normal: 152/94. ¿Qué haces primero?', ['Repetir con manguito grande', 'Iniciar tratamiento', 'Restar 10 y anotar', 'Tomarla en el otro brazo con el mismo manguito'], 'Con el manguito de adulto normal la sistólica sale cerca de 5 mmHg más alta si el brazo necesita talla grande, y cerca de 20 si necesita extragrande.'],
        ['¿Cómo evitas caer en el silencio auscultatorio?', ['Palpando la radial al inflar', 'Desinflando rápido', 'Usando un manguito pequeño', 'Subiendo el brazo'], 'Infla 30 mmHg más allá de donde desaparece el pulso.'],
        ['El brazo cuelga durante la toma. ¿Hacia dónde se equivoca la lectura?', ['Sale más alta', 'Sale más baja', 'No cambia', 'Solo cambia la frecuencia'], 'La columna de sangre bajo el corazón suma presión.']
      ]
    },
    {
      id: 'sem-edema', area: 'semiologia', icono: 'fa-shoe-prints', titulo: 'Edema: una pierna o las dos', gancho: 'Presiona, mide la huella y busca la causa',
      fuente: 'AAFP 2022: edema periférico; Manual MSD: escala de Wells; revisiones de 2022 y 2023 sobre edema por amlodipino. La escala de cruces es poco reproducible',
      controles: [
        { k: 'f', label: 'Profundidad de la huella', min: 0, max: 8, step: 1, val: 5, u: 'mm' },
        { k: 'l', label: 'Cuántas piernas', val: 'dos', ops: [['uno', 'Una'], ['dos', 'Las dos']] }, { k: 'c', label: 'Desde cuándo', val: 'agudo', ops: [['agudo', 'Días'], ['cronico', 'Meses']] }
      ],
      presets: [['Una pierna, 2 días', { f: 4, l: 'uno', c: 'agudo' }], ['Las dos, una semana', { f: 6, l: 'dos', c: 'agudo' }], ['Toma amlodipino', { f: 2, l: 'dos', c: 'cronico' }], ['No deja huella', { f: 0, l: 'uno', c: 'cronico' }]],
      dibuja: s => {
        const g = grado(s.f), h = 5 + (s.f || 6) * .9, seg = [2, 1.6, 2.4, 3.6, 5][g], y = 92, prof = s.f * 5.4;
        const pierna = (x, e, dir) => `<path class="lec-piel-f" d="M${x - 15 - e} 34C${x - 20 - e} 80 ${x - 12 - e} 120 ${x - 11 - e} 158Q${x - 12 - e} 184 ${x + (dir < 0 ? -38 : -8)} 190H${x + (dir < 0 ? 8 : 38)}Q${x + 12 + e} 184 ${x + 11 + e} 158C${x + 12 + e} 120 ${x + 20 + e} 80 ${x + 15 + e} 34Z"/>`;
        const piel = p => `M206 ${y}H262Q${274} ${y} 282 ${y + p * .7}Q292 ${y + p * 1.25} 302 ${y + p * .7}Q310 ${y} 322 ${y}H380V176H206Z`;
        return pierna(60, h, -1) + pierna(138, s.l === 'dos' ? h : 0, 1) + (s.l === 'uno' ? '<path class="lec-hincha" d="M60 214l-7 -10h14z"/>' : '<path class="lec-hincha" d="M60 214l-7 -10h14zM138 214l-7 -10h14z"/>') +
          `<path class="lec-piel-f" d="${piel(prof)}"><animate attributeName="d" values="${piel(0)};${piel(prof)};${piel(prof)};${piel(0)}" keyTimes="0;.15;.35;1" dur="${seg + 1.4}s" repeatCount="indefinite"/></path>` +
          `<g><animateTransform attributeName="transform" type="translate" values="0 -34;0 ${prof.toFixed(1)};0 ${prof.toFixed(1)};0 -34;0 -34" keyTimes="0;.15;.33;.45;1" dur="${seg + 1.4}s" repeatCount="indefinite"/><rect class="lec-mano" x="281" y="${y - 70}" width="22" height="70" rx="11"/></g>` + '<rect class="lec-hueso" x="206" y="160" width="174" height="16"/>' + txt(293, 172, 'Tibia', 'lec-tinta') +
          txt(293, 198, s.f ? 'Fóvea de ' + s.f + ' mm: ' + '+'.repeat(g) : 'Sin fóvea', 'lec-cap') + txt(293, 216, s.f ? 'Vuelve ' + VUELVE[g] : 'La piel no cede', 'lec-chico');
      },
      lee: s => { const E = edema(s), g = grado(s.f); return { t: E.t, f: [['Huella', g ? '+'.repeat(g) + ' (' + s.f + ' mm)' : 'No deja'], ['Vuelve', g ? VUELVE[g] : 'No aplica'], ['Piensa primero en', E.b]], n: E.n + ' Presiona sobre el hueso al menos 5 segundos. En quien está en cama búscalo en el sacro. Sirve más anotar los milímetros y hasta dónde sube que solo las cruces.' }; },
      quiz: [
        ['Pantorrilla derecha hinchada y dolorosa hace 2 días, tras una cirugía. ¿Qué sigue?', ['Estimar riesgo y ecografía o dímero D', 'Furosemida', 'Medias de compresión y control', 'Pedir TSH'], 'Una sola pierna y de inicio agudo: trombosis hasta demostrar lo contrario.'],
        ['Hipertensión, inició amlodipino y se le hinchan los tobillos. ¿Qué haces?', ['Bajar la dosis, cambiarlo o sumar un IECA o ARA II', 'Agregar furosemida', 'Restringir agua', 'Pedir ecocardiograma urgente'], 'Es por dilatación arteriolar, no por exceso de agua. Sumar un IECA o ARA II reduce el edema. Antes confirma que no haya otra causa.'],
        ['Pierna dura que no deja huella y no puedes pellizcar la piel del segundo dedo del pie.', ['Linfedema', 'Falla cardíaca', 'Síndrome nefrótico', 'Trombosis aguda'], 'Es el signo de Stemmer. Si es negativo no lo descarta.']
      ]
    },
    {
      id: 'sem-color', area: 'semiologia', icono: 'fa-palette', titulo: 'Azul, amarillo o pálido', gancho: 'Mueve la sangre y mira labios, ojos y uñas',
      fuente: 'eMedicine y StatPearls: cianosis; Manual MSD: ictericia. Los colores del dibujo son aproximados',
      controles: [{ k: 'hb', label: 'Hemoglobina', min: 4, max: 20, step: .5, val: 14, u: 'g/dL', d: 1 }, { k: 'sat', label: 'Saturación arterial', min: 55, max: 100, step: 1, val: 98, u: '%' }, { k: 'bil', label: 'Bilirrubina total', min: .5, max: 15, step: .5, val: .5, u: 'mg/dL', d: 1 }, { k: 'frio', label: 'Manos frías, mala perfusión', val: 'no', ops: siNo }],
      presets: [['Hipoxemia', { hb: 15, sat: 75, bil: .5, frio: 'no' }], ['Hipoxemia con anemia', { hb: 7, sat: 75, bil: .5, frio: 'no' }], ['Solo manos frías', { hb: 14, sat: 97, bil: .5, frio: 'si' }], ['Ictericia', { hb: 12, sat: 97, bil: 9, frio: 'no' }], ['Palidez', { hb: 5.5, sat: 98, bil: .5, frio: 'no' }]],
      dibuja: s => {
        const C = color(s), ojo = x => `<ellipse cx="${x}" cy="84" rx="19" ry="12" style="fill:${C.ojo}"/><path d="M${x - 17} 90Q${x} 108 ${x + 17} 90Q${x} 101 ${x - 17} 90Z" style="fill:${C.conj}"/><circle class="lec-iris" cx="${x}" cy="84" r="9"/><circle class="lec-pupila" cx="${x}" cy="84" r="4"/>`;
        const dedo = (x, y, h) => `<rect x="${x}" y="${y}" width="17" height="${h}" rx="8.5" style="fill:${C.mano}"/><rect x="${x + 3.5}" y="${y + 4}" width="10" height="13" rx="4.5" style="fill:${C.unas}"/>`;
        return `<ellipse cx="88" cy="104" rx="62" ry="80" style="fill:${C.piel}"/>` + ojo(62) + ojo(114) + `<path class="lec-ceja" d="M46 62q16 -7 32 0M98 62q16 -7 32 0"/><path d="M64 148Q76 139 88 144Q100 139 112 148Q88 168 64 148Z" style="fill:${C.labio}"/>` +
          `<rect x="172" y="122" width="78" height="66" rx="18" style="fill:${C.mano}"/>` + dedo(172, 74, 66) + dedo(192, 60, 80) + dedo(212, 64, 76) + dedo(232, 80, 60) + txt(211, 206, 'Uñas', 'lec-chico') + txt(88, 206, 'Labios, ojos', 'lec-chico') +
          txt(328, 34, 'Hb sin oxígeno', 'lec-chico') + txt(328, 58, coma(C.d) + ' g/dL', 'lec-medio') + `<rect class="lec-tubo-f" x="272" y="70" width="112" height="10" rx="5"/><rect class="lec-f-${C.central ? 'rojo' : 'verde'}" x="272" y="70" width="${(clamp(C.d / 10) * 112).toFixed(1)}" height="10" rx="5"/><path class="lec-cota ambar" d="M328 66v18"/>` + txt(328, 98, '5: se ve azul', 'lec-chico fuera') +
          txt(328, 136, C.central ? 'Cianosis central' : s.frio === 'si' ? 'Cianosis periférica' : s.sat < 90 ? 'Hipoxemia sin azul' : 'Sin cianosis', 'lec-cap' + (C.central || s.sat < 90 ? ' rojo' : '')) + txt(328, 160, C.icter ? 'Ictericia' : 'Sin ictericia', 'lec-cap') + txt(328, 184, C.palido ? 'Palidez' : 'Sin palidez clara', 'lec-cap');
      },
      lee: s => {
        const C = color(s), f = [['Hemoglobina sin oxígeno en el capilar', coma(C.d) + ' g/dL'], ['Se ve azul desde', 'cerca de 5 g/dL']];
        if (C.central) return { t: 'Cianosis central: labios y lengua azules', f, n: 'Es sangre arterial con poco oxígeno: da oxígeno y busca la causa. Si no mejora con oxígeno piensa en un cortocircuito o en metahemoglobinemia: sangre color chocolate y un pulsioxímetro que no cuadra con los gases.' };
        if (s.sat < 90) return { t: 'Está hipoxémico y no se ve azul', f, n: 'Con ' + coma(s.hb) + ' g/dL de hemoglobina casi no hay pigmento que se ponga azul. La anemia esconde la cianosis: mide la saturación siempre, no confíes en el color.' };
        if (s.frio === 'si') return { t: 'Cianosis periférica: solo los dedos', f, n: 'La lengua está rosada y la saturación es normal. La sangre pasa lento y el tejido le saca más oxígeno: frío, choque, Raynaud o bajo gasto. Calienta la mano y revisa el llenado capilar.' };
        if (C.icter) return { t: 'Ictericia: mira el ojo con luz natural', f: [['Bilirrubina', coma(s.bil) + ' mg/dL'], ['Se nota desde', '2 a 3 mg/dL']], n: 'Con luz amarilla se pasa por alto. Si la piel es amarilla y el ojo blanco, es caroteno. Orina oscura y heces claras apuntan a obstrucción; con fiebre y dolor, a colangitis.' };
        if (C.palido) return { t: 'Palidez: baja el párpado', f: [['Hemoglobina', coma(s.hb) + ' g/dL'], ['Mejor sitio', 'Conjuntiva, palmas']], n: 'Si la conjuntiva está pálida, la anemia es probable. Si no lo está, no la descarta. En piel oscura revisa conjuntiva, encías y palmas.' };
        return { t: 'Color normal', f, n: 'Mira siempre los mismos sitios: lengua y labios para la cianosis central, uñas para la periférica, esclera para la ictericia y conjuntiva para la palidez.' };
      },
      quiz: [
        ['Hemoglobina de 6 y saturación de 78 %. ¿Se verá azul?', ['Probablemente no', 'Sí, siempre', 'Solo en las uñas del pie', 'Solo si tiene fiebre'], 'No alcanza a juntar 5 g/dL de hemoglobina sin oxígeno.'],
        ['Dedos azules y fríos, lengua rosada, saturación de 98 %.', ['Cianosis periférica', 'Cianosis central', 'Metahemoglobinemia', 'Intoxicación por cianuro'], 'La sangre arterial está bien; el problema es el flujo.'],
        ['Piel amarilla en palmas, ojos blancos, come mucha zanahoria.', ['Carotenemia', 'Hepatitis', 'Hemólisis', 'Coledocolitiasis'], 'La bilirrubina tiñe el ojo; el caroteno no.']
      ]
    },
    {
      id: 'sem-ascitis', area: 'semiologia', icono: 'fa-water', titulo: 'Percute la ascitis', gancho: 'Mueve el dedo, escucha y gira al paciente',
      fuente: 'Universidad de Washington: Advanced Physical Diagnosis; guía AASLD y Society of Hospital Medicine 2019: ascitis y ecografía. Dibujo y sonido esquemáticos',
      controles: [
        { k: 'pos', label: 'Posición', val: 'sup', ops: [['sup', 'Boca arriba'], ['lat', 'De lado']] }, { k: 'x', label: 'Dónde percutes, de un flanco al otro', min: 0, max: 100, step: 2, val: 6, u: '%' }, { k: 'L', label: 'Líquido', min: 0, max: 8, step: .5, val: 4, u: 'L', d: 1 }
      ],
      presets: [['Flanco, boca arriba', { pos: 'sup', x: 6, L: 4 }], ['Ombligo', { pos: 'sup', x: 50, L: 4 }], ['El mismo flanco, de lado', { pos: 'lat', x: 6, L: 4 }], ['Poco líquido', { pos: 'sup', x: 6, L: 1 }]],
      auto: 'x', ciclo: () => .8, hz: () => 0,
      onda: (s, t) => golpe(percute(s).mate, t) * clamp(t / .002),
      dibuja: s => {
        const P = percute(s), rx = P.lat ? P.B : P.A, ry = P.lat ? P.A : P.B, l = Math.hypot(P.nx, P.ny) || 1, ux = P.nx / l, uy = P.ny / l;
        const asas = [[-.45, .1], [0, 0], [.42, .12], [-.2, .42], [.22, .46]].map(([a, b], i) => { const y = clamp(P.cy - ry * .62 + b * ry * 1.1 + (s.L ? 0 : ry * .2), 0, Math.max(P.cy - ry * .7, (s.L ? P.nivel : P.cy + ry) - 8)); return `<circle class="lec-luz-asa" fill-opacity=".8" stroke-width="3" cx="${(P.cx + a * rx).toFixed(1)}" cy="${y.toFixed(1)}" r="13">${anima('cy', `${y.toFixed(1)};${(y - 3).toFixed(1)};${y.toFixed(1)}`, 2.4 + i * .3)}</circle>`; }).join('');
        const id = 'asc-' + s.pos, omb = P.lat ? [P.cx + P.B, P.cy] : [P.cx, P.cy - P.B], esp = P.lat ? [P.cx - P.B - 4, P.cy] : [P.cx, P.cy + P.B + 4];
        return `<defs><clipPath id="${id}"><ellipse cx="${P.cx}" cy="${P.cy}" rx="${rx}" ry="${ry}"/></clipPath></defs><ellipse class="lec-torso" cx="${P.cx}" cy="${P.cy}" rx="${rx + 7}" ry="${ry + 7}"/><g clip-path="url(#${id})"><rect class="lec-cavidad" x="${P.cx - rx}" y="${P.cy - ry}" width="${2 * rx}" height="${2 * ry}"/>` + (s.L ? `<rect class="lec-agua" x="${P.cx - rx}" y="${P.nivel.toFixed(1)}" width="${2 * rx}" height="${2 * ry}"/>` : '') + asas + '</g>' +
          `<circle class="lec-hueso" cx="${esp[0]}" cy="${esp[1]}" r="9"/><circle class="lec-ombligo" cx="${omb[0]}" cy="${omb[1]}" r="4"/>` +
          `<g><animateTransform attributeName="transform" type="translate" values="0 0;${(ux * 12).toFixed(1)} ${(uy * 12).toFixed(1)};0 0" dur=".8s" repeatCount="indefinite"/><path class="lec-miembro dedo" d="M${(P.px + ux * 14).toFixed(1)} ${(P.py + uy * 14).toFixed(1)}l${(ux * 24).toFixed(1)} ${(uy * 24).toFixed(1)}"/></g>` +
          txt(328, 48, P.mate ? 'Mate' : 'Timpánico', 'lec-grande') + txt(328, 70, P.mate ? 'Líquido debajo' : 'Gas debajo', 'lec-chico') + `<path class="lec-linea ${P.mate ? 'azul' : 'ambar'}" d="${curva(x => 112 - 26 * golpe(P.mate, (x - 268) / 560), 268, 390, 240)}"/>` +
          txt(328, 164, P.lat ? 'De lado' : 'Boca arriba', 'lec-cap') + txt(328, 184, '○ Ombligo', 'lec-chico') + txt(328, 200, '● Columna', 'lec-chico');
      },
      lee: s => {
        const P = percute(s), f = [['Sonido', P.mate ? 'Mate' : 'Timpánico'], ['Posición', P.lat ? 'De lado' : 'Boca arriba'], ['Líquido', coma(s.L) + ' L']];
        const cola = ' Boca arriba, marca dónde cambia de timpánico a mate; gíralo, espera a que el líquido baje y percute otra vez. Si el límite se mueve, hay líquido libre.';
        return {
          t: s.L === 0 ? 'Sin líquido: timpánico' : P.lat ? 'El líquido bajó y el gas subió' : s.L < 2 ? 'Poco líquido: el examen puede salir normal' : P.mate ? 'Flanco mate: puede ser líquido' : 'Arriba flota el gas', f,
          n: (s.L > 0 && s.L < 2 ? 'Según el estudio, hace falta entre medio litro y litro y medio para notarlo. La ecografía ve desde unos 100 a 300 mL: úsala si sospechas. ' : '') + 'La matidez en los flancos es sensible pero poco específica; la oleada es más específica. Si no hay matidez en los flancos, una ascitis grande es poco probable.' + cola
        };
      },
      quiz: [
        ['Flanco mate boca arriba que se vuelve timpánico al girarlo. ¿Qué es?', ['Líquido libre', 'Grasa', 'Heces en el colon', 'Bazo grande'], 'El líquido se mueve; la grasa y las masas no.'],
        ['¿Qué hallazgo hace muy poco probable una ascitis grande?', ['Que los flancos no estén mates', 'Que no haya fiebre', 'Que el ombligo sea timpánico', 'Que no duela'], 'La matidez de los flancos es la maniobra más sensible.'],
        ['Cirrosis, fiebre y sospecha de poco líquido, con examen normal. ¿Qué sigue?', ['Ecografía y punción si hay líquido', 'Descartar ascitis', 'Repetir en un mes', 'Diurético de prueba'], 'Con fiebre hay que descartar peritonitis bacteriana.']
      ]
    }
  );
})();
