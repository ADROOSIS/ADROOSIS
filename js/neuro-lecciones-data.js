/* =========================================================
   ADROOSIS | Estudio: lecciones animadas del examen neurológico (contenido)
   Mismo formato que js/estudio-lecciones-data.js, que debe cargar antes.
   El paciente se ve de frente: su derecha queda a la izquierda de la pantalla.
   El examen clínico (pestaña Examen neurológico) es independiente de este archivo.
   Revisión: tools/check-lecciones.js
   ========================================================= */
(function () {
  'use strict';

  const { txt, curva, anima, correr } = window.ESTUDIO_LEC_UTIL;
  const TAU = 2 * Math.PI;
  const equis = (x, y) => `<circle cx="${x}" cy="${y}" r="9" class="lec-onda mal">${anima('r', '9;20', 1.4)}${anima('opacity', '1;0', 1.4)}</circle><path class="lec-equis" d="M${x - 7} ${y - 7}L${x + 7} ${y + 7}M${x + 7} ${y - 7}L${x - 7} ${y + 7}"/>`;

  /* ---------- Ojos ---------- */
  /* pupila: atributos o animación del radio; abre: 1 normal, 0 cerrado */
  const ojo = (x, { pupila, abre = 1, mira = [0, 0], desde = [0, 0], extra = '' }) => {
    const P = `M-62 0Q0 ${-62 * abre} 62 0Q0 54 -62 0Z`;
    return `<g transform="translate(${x} 100)"><clipPath id="lec-ojo${x}"><path d="${P}"/></clipPath><g clip-path="url(#lec-ojo${x})"><path class="lec-esclera" d="M-62 -40H62V40H-62Z"/><g class="lec-mira" style="transform:translate(${mira[0]}px,${mira[1]}px);--x0:${desde[0]}px;--y0:${desde[1]}px"><g>${extra}<circle r="20" class="lec-iris"/><circle class="lec-pupila" ${pupila}</circle></g></g></g><path class="lec-borde" d="${P}"/><path class="lec-ceja" d="M-50 -46Q0 -66 50 -46"/></g>`;
  };
  const fija = mm => `r="${mm * 2}">`;

  /* Diámetro en mm [ojo derecho, ojo izquierdo] en penumbra, con luz ambiente y al iluminar cada ojo */
  const PUP = {
    normal: { t: 'Pupilas normales', osc: [6, 6], amb: [4, 4], D: [3, 3], I: [3, 3], abre: 1, f: [['Anisocoria', 'No'], ['Directo y consensual', 'Presentes']], n: 'Las dos se cierran aunque ilumines un solo ojo. Una diferencia de hasta 1 mm, igual con luz y en penumbra y con buena reacción, suele ser fisiológica.' },
    dpar: { t: 'Defecto pupilar aferente relativo derecho', osc: [6, 6], amb: [4, 4], D: [5, 5], I: [3, 3], abre: 1, f: [['Anisocoria', 'No'], ['Lesión', 'Nervio óptico o retina extensa']], n: 'Al pasar la luz al ojo enfermo, las dos pupilas se dilatan: ese ojo avisa menos. En reposo se ven iguales, por eso hay que alternar la luz. Piensa en neuritis óptica, isquemia o trauma.' },
    iii: { t: 'III par derecho comprimido', osc: [7, 6], amb: [7, 4], D: [7, 3], I: [7, 3], abre: .35, mira: [-16, 7], f: [['Anisocoria', 'Mayor con luz'], ['Pupila enferma', 'La grande']], n: 'Pupila grande que no cierra, ptosis y ojo hacia afuera y abajo: descarta un aneurisma de la comunicante posterior con imagen vascular urgente. Con deterioro de conciencia, piensa en herniación.' },
    horner: { t: 'Síndrome de Horner derecho', osc: [3.5, 6], amb: [3, 4], D: [2.5, 3], I: [2.5, 3], abre: .6, f: [['Anisocoria', 'Mayor en penumbra'], ['Pupila enferma', 'La pequeña']], n: 'La pupila reacciona a la luz, pero se dilata poco y lento en la oscuridad. Ptosis leve y a veces falta de sudor. Si es agudo y duele el cuello o la cara, descarta disección carotídea.' },
    puntiformes: { t: 'Pupilas puntiformes', osc: [1.2, 1.2], amb: [1, 1], D: [1, 1], I: [1, 1], abre: .75, f: [['Anisocoria', 'No'], ['Piensa en', 'Opioides o protuberancia']], n: 'Con respiración lenta, piensa en opioides: ventila y da naloxona. Otras causas: hemorragia de la protuberancia y organofosforados, que además dan secreciones.' },
    fijas: { t: 'Midriasis bilateral fija', osc: [7, 7], amb: [7, 7], D: [7, 7], I: [7, 7], abre: 1, f: [['Anisocoria', 'No'], ['Reflejo', 'Ausente']], n: 'Anoxia grave o herniación avanzada, pero también anticolinérgicos y gotas midriáticas. No concluyas daño irreversible sin descartar fármacos, hipotermia y causas tratables.' }
  };

  /* Posición del iris [x, y] según la mirada; solo se describe lo que cambia frente a lo normal */
  const MIRA = { frente: [0, 0], der: [-27, 0], izq: [27, 0], arriba: [0, -14], abajo: [0, 15] };
  const PARES = {
    normal: { t: 'Movimientos normales', D: {}, f: [['Diplopía', 'No'], ['Los ojos', 'Van juntos']], n: 'Dibuja una H con tu dedo a unos 50 cm y pregunta en cada punto si ve doble. Si la visión doble persiste al tapar un ojo, el problema es del ojo, no del par craneal.' },
    iii: { t: 'III par derecho', D: { frente: [-17, 7], der: [-27, 4], izq: [-4, 7], arriba: [-17, 3], abajo: [-17, 11] }, abre: .35, pup: 7, f: [['Reposo', 'Afuera y abajo'], ['Falla', 'Adentro, arriba y abajo']], n: 'Con ptosis. Si la pupila está dilatada, sospecha compresión por aneurisma. Si la pupila está respetada en un paciente con diabetes, suele ser isquémica, pero vigílala de cerca.' },
    iv: { t: 'IV par derecho', D: { frente: [0, -6], der: [-27, -2], izq: [27, -12], arriba: [0, -17], abajo: [0, 5] }, f: [['Reposo', 'Ojo más alto'], ['Diplopía', 'Vertical']], n: 'Le cuesta bajar escaleras o leer. El ojo se ve más alto al mirar al lado opuesto. Suele inclinar la cabeza hacia el hombro sano para compensar. Busca trauma.' },
    vi: { t: 'VI par derecho', D: { frente: [9, 0], der: [1, 0], arriba: [9, -14], abajo: [9, 15] }, f: [['Reposo', 'Hacia adentro'], ['Falla', 'Hacia afuera']], n: 'Diplopía horizontal que empeora al mirar hacia el lado enfermo. Si hay cefalea, vómito o papiledema, piensa en hipertensión intracraneal: puede dañarlo sin que la lesión esté en el nervio.' },
    oin: { t: 'Oftalmoplejía internuclear derecha', D: { izq: [3, 0] }, nist: true, f: [['Falla', 'El ojo derecho no va adentro'], ['El otro ojo', 'Nistagmo']], n: 'Lesión del fascículo longitudinal medial derecho. Suele conservar la convergencia, y eso la separa del III par. En jóvenes piensa en esclerosis múltiple; en mayores, en ACV.' }
  };

  /* ---------- Vía visual: ámbar es el campo izquierdo; celeste, el derecho ---------- */
  const espejo = d => d.replace(/([ML QC]?)(\d+) (\d+)/g, (m, c, x, y) => `${c}${600 - x} ${y}`);
  const VIA = {
    odT: ['ambar', 'M336 34Q337 74 338 110'], odN: ['azul', 'M328 34Q320 60 300 74Q274 88 262 110'],
    radSup: ['ambar', 'M338 110Q390 118 382 160Q372 196 318 204'], radInf: ['ambar', 'M338 110Q346 160 314 198']
  };
  VIA.oiT = ['azul', espejo(VIA.odT[1])]; VIA.oiN = ['ambar', espejo(VIA.odN[1])];
  VIA.radSupI = ['azul', espejo(VIA.radSup[1])]; VIA.radInfI = ['azul', espejo(VIA.radInf[1])];
  /* ve(ojo, lado del campo, altura): falso donde se pierde la visión */
  const SITIOS = {
    normal: { t: 'Vía intacta', corta: [], ve: () => true, f: [['Campo', 'Completo en los dos ojos']], n: 'Cada hemisferio recibe el campo del lado opuesto. Explora por confrontación, un ojo a la vez y por cuadrantes.' },
    nervio: { t: 'Nervio óptico derecho', x: [331, 46], corta: ['odT', 'odN'], ve: o => o !== 'D', f: [['Pérdida', 'Un solo ojo'], ['Pupila', 'Defecto aferente derecho']], n: 'Ve mal con un solo ojo: la lesión está antes del quiasma. Neuritis, isquemia, trauma o compresión.' },
    quiasma: { t: 'Quiasma óptico', x: [300, 74], corta: ['odN', 'oiN'], ve: (o, l) => o !== l, f: [['Pérdida', 'Los dos lados de afuera'], ['Nombre', 'Hemianopsia bitemporal']], n: 'Se cortan las fibras que cruzan. Choca con los marcos de las puertas. Piensa en un tumor de hipófisis o un craneofaringioma.' },
    cintilla: { t: 'Cintilla óptica derecha', x: [334, 96], corta: ['odT', 'oiN', 'radSup', 'radInf'], ve: (o, l) => l !== 'I', f: [['Pérdida', 'La mitad izquierda en los dos ojos'], ['Nombre', 'Hemianopsia homónima izquierda']], n: 'Después del quiasma, la pérdida es igual en los dos ojos y del lado opuesto a la lesión.' },
    meyer: { t: 'Asa de Meyer, temporal derecha', x: [384, 146], corta: ['radSup'], ve: (o, l, v) => l !== 'I' || v !== 'sup', f: [['Pérdida', 'Cuadrante superior izquierdo'], ['Nombre', 'Cuadrantanopsia superior']], n: 'Las fibras que pasan por el lóbulo temporal llevan el campo de arriba. Regla: temporal, arriba; parietal, abajo.' },
    parietal: { t: 'Radiación parietal derecha', x: [337, 160], corta: ['radInf'], ve: (o, l, v) => l !== 'I' || v !== 'inf', f: [['Pérdida', 'Cuadrante inferior izquierdo'], ['Nombre', 'Cuadrantanopsia inferior']], n: 'Busca también heminegligencia: puede ignorar el lado izquierdo aunque lo vea.' },
    occipital: { t: 'Corteza occipital derecha', x: [318, 202], corta: ['radSup', 'radInf'], macula: true, ve: (o, l) => l !== 'I', f: [['Pérdida', 'La mitad izquierda en los dos ojos'], ['Centro', 'Puede conservarse']], n: 'Infarto de la cerebral posterior: hemianopsia sin debilidad, que el paciente puede no notar. La mácula puede respetarse por su doble riego.' }
  };

  /* ---------- Cara ---------- */
  const cara = (lesion, gesto) => {
    const per = lesion === 'periferica', cen = lesion === 'central';
    const ceja = g => `M${g < 0 ? 148 : 218} ${gesto === 'cejas' && !(per && g < 0) ? 62 : per && g < 0 ? 78 : 74}q17 -10 34 0`;
    const cerrado = g => gesto === 'ojos' && !(per && g < 0);
    const parpado = g => {
      const x = g < 0 ? 165 : 235;
      if (cerrado(g)) return `<path class="lec-cerrado" d="M${x - 17} 96Q${x} 104 ${x + 17} 96"/>`;
      const a = per && g < 0 ? (gesto === 'ojos' ? 9 : 22) : 17, sube = per && g < 0 && gesto === 'ojos' ? -8 : 0; // signo de Bell
      return `<clipPath id="lec-par${x}"><path d="M${x - 18} 96Q${x} ${96 - a} ${x + 18} 96Q${x} ${96 + (per && g < 0 ? 18 : 15)} ${x - 18} 96Z"/></clipPath><g clip-path="url(#lec-par${x})"><path class="lec-esclera" d="M${x - 20} 70H${x + 20}V120H${x - 20}Z"/><circle cx="${x}" cy="${96 + sube}" r="7" class="lec-iris"/><circle cx="${x}" cy="${96 + sube}" r="3" class="lec-pupila"/></g><path class="lec-cerrado fino" d="M${x - 18} 96Q${x} ${96 - a} ${x + 18} 96Q${x} ${96 + (per && g < 0 ? 18 : 15)} ${x - 18} 96Z"/>`;
    };
    const debil = per || cen, rie = gesto === 'sonrie';
    const yD = debil ? 168 : rie ? 150 : 162, xD = debil ? 176 : rie ? 166 : 176, yI = rie ? 150 : 162, xI = rie ? 234 : 224;
    const arrugas = g => gesto === 'cejas' && !(per && g < 0) ? `<path class="lec-arruga" d="${[40, 47, 54].map(y => `M${g < 0 ? 152 : 206} ${y}q21 -5 42 0`).join('')}"/>` : '';
    const surco = g => debil && g < 0 ? '' : `<path class="lec-arruga" d="M${200 + g * 16} 132Q${200 + g * 32} 142 ${200 + g * 36} 156"/>`;
    return '<path class="lec-cara" d="M200 14C252 14 276 52 272 104C270 152 238 208 200 210C162 208 130 152 128 104C124 52 148 14 200 14Z"/>' +
      (debil ? `<path class="lec-flacida" d="${per ? 'M200 14C148 14 124 52 128 104C130 152 162 208 200 210Z' : 'M200 122H129C133 162 166 208 200 210Z'}"/>` : '') +
      arrugas(-1) + arrugas(1) + `<path class="lec-ceja" d="${ceja(-1)}"/><path class="lec-ceja" d="${ceja(1)}"/>` + parpado(-1) + parpado(1) +
      '<path class="lec-arruga" d="M200 98L193 130H207"/>' + surco(-1) + surco(1) + `<path class="lec-boca" d="M${xD} ${yD}Q200 ${rie ? 178 : 165} ${xI} ${yI}"/>`;
  };
  const FAC = {
    normal: { t: 'VII par normal', f: [['Frente', 'Simétrica'], ['Cierre del ojo', 'Completo'], ['Sonrisa', 'Simétrica']], n: 'Pide cuatro gestos: subir las cejas, cerrar fuerte los ojos, mostrar los dientes e inflar las mejillas.' },
    periferica: { t: 'Parálisis periférica derecha', f: [['Frente', 'Débil'], ['Cierre del ojo', 'Incompleto'], ['Sonrisa', 'Débil']], n: 'Falla toda la mitad de la cara. Si es aislada y aguda, suele ser parálisis de Bell: corticoide en las primeras 72 horas y protege el ojo con lágrimas y oclusión nocturna. Mira el oído: vesículas sugieren zóster.' },
    central: { t: 'Parálisis central derecha', f: [['Frente', 'Conservada'], ['Cierre del ojo', 'Casi siempre conservado'], ['Sonrisa', 'Débil']], n: 'La frente se mueve porque recibe órdenes de los dos hemisferios. Es un ACV izquierdo hasta demostrar lo contrario: anota la hora de inicio y activa el código.' }
  };

  /* ---------- Cuerpo por zonas: R y L son la derecha y la izquierda del paciente ---------- */
  const ZONAS = { ta: [-20, 20, 19, 30], tb: [-20, 52, 19, 34], b: [-34, 22, 12, 52], m: [-34, 78, 12, 14], p: [-19, 90, 17, 54], d: [-19, 148, 17, 18] };
  const cuerpo = (x, titulo, marcas) => {
    const clase = z => Object.keys(marcas).filter(c => marcas[c].split(' ').includes(z)).map(c => ' ' + c).join('');
    let s = `<path class="lec-parte${clase('cR')}" d="M-1 -16A14 16 0 0 0 -1 16Z"/><path class="lec-parte${clase('cL')}" d="M1 -16A14 16 0 0 1 1 16Z"/>`;
    for (const [z, [a, y, w, h]] of Object.entries(ZONAS)) s += `<rect x="${a}" y="${y}" width="${w}" height="${h}" rx="5" class="lec-parte${clase(z + 'R')}"/><rect x="${-a - w}" y="${y}" width="${w}" height="${h}" rx="5" class="lec-parte${clase(z + 'L')}"/>`;
    if (marcas.silla) s += '<ellipse cx="0" cy="88" rx="17" ry="9" class="lec-parte sin"/>';
    return `<g transform="translate(${x} 34)">${s}</g>` + txt(x, 222, titulo, 'lec-chico');
  };
  const HD = 'bR mR pR dR', PIERNAS = 'pR dR pL dL';
  const LOC = {
    corteza: { t: 'Corteza izquierda', x: [362, 34], f: { debil: 'cR ' + HD }, s: { sin: 'cR taR tbR ' + HD }, d: [['Reflejos', 'Altos a la derecha'], ['La pista', 'Afasia o mirada desviada']], n: 'Debilidad más signos corticales: afasia, negligencia, hemianopsia o mirada conjugada hacia la lesión. En la cerebral media se afectan más cara y brazo que pierna.' },
    capsula: { t: 'Cápsula interna izquierda', x: [346, 50], f: { debil: 'cR ' + HD }, s: {}, d: [['Reflejos', 'Altos a la derecha'], ['La pista', 'Solo motor, sin afasia']], n: 'Las fibras van muy juntas: un infarto pequeño deja sin fuerza cara, brazo y pierna, con sensibilidad y lenguaje normales. Es el infarto lacunar más frecuente.' },
    tronco: { t: 'Protuberancia izquierda', x: [335, 84], f: { debil: 'cL ' + HD }, s: {}, d: [['Reflejos', 'Altos a la derecha'], ['La pista', 'Cara de un lado, cuerpo del otro']], n: 'Signos cruzados: par craneal del lado de la lesión y brazo y pierna del otro. La sensibilidad puede alterarse. Busca vértigo, diplopía, disartria y ataxia.' },
    cervical: { t: 'Médula cervical', x: [330, 116], f: { debil: HD + ' bL mL ' + PIERNAS }, s: { sin: 'taR tbR taL tbL bL mL ' + HD + ' ' + PIERNAS }, d: [['Reflejos', 'Altos debajo de la lesión'], ['La pista', 'La cara está bien']], n: 'Cuatro extremidades, esfínteres y nivel sensitivo, con la cara normal. Inmoviliza si hay trauma y vigila la respiración: C3 a C5 mueven el diafragma.' },
    hemi: { t: 'Hemisección torácica derecha', x: [326, 138], f: { debil: 'pR dR' }, s: { dolor: 'tbL pL dL', vib: 'tbR pR dR' }, d: [['Reflejos', 'Altos en la pierna derecha'], ['La pista', 'Dolor y fuerza en lados opuestos']], n: 'Brown-Séquard: del lado de la lesión se pierden fuerza, vibración y posición; del otro, dolor y temperatura, porque esa vía cruza al entrar a la médula.' },
    toracica: { t: 'Médula torácica', x: [330, 138], f: { debil: PIERNAS }, s: { sin: 'tbR tbL ' + PIERNAS }, d: [['Reflejos', 'Altos en las piernas'], ['La pista', 'Nivel sensitivo en el tronco']], n: 'Debilidad de las dos piernas con brazos normales. Sube con un alfiler hasta hallar el nivel. Pide resonancia urgente: la compresión se trata por horas.' },
    cauda: { t: 'Cauda equina', x: [330, 184], f: { debil: 'dR dL pL' }, s: { sin: 'dL', silla: 'si' }, d: [['Reflejos', 'Bajos o ausentes'], ['La pista', 'Silla de montar y retención']], n: 'Dolor lumbar con debilidad asimétrica, anestesia en silla de montar y retención urinaria: resonancia y neurocirugía de urgencia. Mide el residuo urinario y el tono anal.' },
    poli: { t: 'Polineuropatía', x: [380, 160], f: { debil: 'dR dL' }, s: { sin: 'mR mL dR dL' }, d: [['Reflejos', 'Bajos, primero el aquiliano'], ['La pista', 'Guante y calcetín']], n: 'Simétrica y desde los pies. Diabetes, alcohol, déficit de B12. Si la debilidad sube en días con arreflexia, piensa en Guillain-Barré y mide la capacidad vital.' }
  };

  /* ---------- Reflejos ---------- */
  const REF = {
    biceps: { t: 'Bicipital', r: 'C5-C6', A: -22, golpe: [104, 108], fijo: 'M80 34V112', eje: [80, 112], mueve: 'M0 0H76' },
    triceps: { t: 'Tricipital', r: 'C7', A: 22, golpe: [66, 98], fijo: 'M80 34V112', eje: [80, 112], mueve: 'M0 0H76' },
    rotula: { t: 'Rotuliano', r: 'L3-L4', A: -24, golpe: [122, 98], fijo: 'M24 80H112', eje: [112, 80], mueve: 'M0 0V84H24' },
    aquiles: { t: 'Aquiliano', r: 'S1', A: 22, golpe: [64, 138], fijo: 'M80 34V150', eje: [80, 150], mueve: 'M-8 0H52' },
    plantar: { t: 'Plantar', r: 'L5-S1', A: 24, golpe: [60, 142], fijo: 'M30 66V128H128', eje: [128, 128], mueve: 'M0 0H30' }
  };
  const ARC = {
    normal: { t: 'respuesta normal', g: '++ (2 de 4)', n: 'Compara siempre los dos lados con el músculo relajado. Si no sale, distrae: que enganche las manos y tire (Jendrassik). Simétricos y un poco vivos pueden ser normales.' },
    nms: { t: 'vivo: motoneurona superior', g: '+++ a ++++', n: 'Se perdió el freno que baja del cerebro. Con espasticidad, Babinski y clonus. En la lesión medular aguda puede haber arreflexia al comienzo: es choque medular.' },
    nmi: { t: 'ausente: arco cortado', g: '0 a +', n: 'Se cortó el arco en la raíz, el plexo, el nervio o el músculo. Con flacidez y, en semanas, atrofia y fasciculaciones. El nivel te dice la raíz.' }
  };

  /* ---------- Temblor: ciclo de 4 s, amplitud en px ---------- */
  const T = 4;
  const TEM = {
    normal: { t: 'Movimiento normal', hz: 0, A: { reposo: 0, postura: 0, dedo: 0 }, f: [['Reposo', 'Quieto'], ['Dedo-nariz', 'Recto y preciso']], n: 'Pide que toque tu dedo y su nariz varias veces, y mueve tu dedo. Todos tenemos un temblor fino que crece con ansiedad, café o salbutamol.' },
    parkinson: { t: 'Temblor de reposo', hz: 5, A: { reposo: 8, postura: 2, dedo: 1 }, f: [['Aparece', 'En reposo'], ['Suele ser', 'De un solo lado al comienzo']], n: 'Disminuye al mover la mano y aumenta al distraer al paciente. Busca rigidez y, sobre todo, lentitud. Revisa los fármacos: metoclopramida y antipsicóticos lo causan.' },
    esencial: { t: 'Temblor esencial', hz: 8, A: { reposo: 0, postura: 5, dedo: 5 }, f: [['Aparece', 'Al sostener y al moverse'], ['Suele ser', 'De las dos manos']], n: 'Se nota al servir agua o escribir. A menudo hay familiares con lo mismo. Antes descarta hipertiroidismo y fármacos como valproato, litio o salbutamol.' },
    cerebelo: { t: 'Temblor de intención', hz: 3, A: { reposo: 0, postura: 2, dedo: 16 }, f: [['Aparece', 'Al acercarse al blanco'], ['Con', 'Dismetría y marcha atáxica']], n: 'Crece cerca del blanco y se pasa de largo. La lesión cerebelosa da signos del mismo lado. Si es súbito, con vértigo o vómito, piensa en ACV de cerebelo.' }
  };
  /* u va de 0 (dedo del examinador) a 1 (nariz) */
  const ida = t => .5 - .5 * Math.cos(TAU * t / T);
  const osc = (s, t) => { const c = TEM[s.c], A = c.A[s.m]; return A * Math.sin(TAU * c.hz * t) * (s.c === 'cerebelo' && s.m === 'dedo' ? Math.pow(Math.abs(2 * ida(t) - 1), 3) : 1); };
  const mano = (s, t) => s.m === 'reposo' ? [196 + osc(s, t), 132] : s.m === 'postura' ? [286, 88 + osc(s, t)] : [300 - 186 * ida(t), 62 + 14 * ida(t) + osc(s, t)];

  window.ESTUDIO_LECCIONES.push(
    {
      id: 'neuro-pupilas', area: 'neuro', icono: 'fa-eye', titulo: 'Pupilas: alterna la luz', gancho: '¿Cuál es la pupila enferma, la grande o la pequeña?',
      fuente: 'EyeWiki (AAO): Relative Afferent Pupillary Defect; American Family Physician 2019: An Asymmetrical Pupil',
      controles: [
        { k: 'c', label: 'Paciente', val: 'normal', ops: [['normal', 'Normal'], ['dpar', 'Defecto aferente'], ['iii', 'III par'], ['horner', 'Horner'], ['puntiformes', 'Puntiformes'], ['fijas', 'Fijas']] },
        { k: 'm', label: 'Prueba', val: 'luz', ops: [['luz', 'Alternar la luz'], ['amb', 'Luz ambiente'], ['osc', 'Penumbra']] }
      ],
      dibuja: s => {
        const P = PUP[s.c], k = 'keyTimes="0;.44;.5;.94;1" dur="6s" repeatCount="indefinite"/>', luz = s.m === 'luz';
        const pup = i => luz ? `r="${P.D[i] * 2}"><animate attributeName="r" values="${[P.D, P.D, P.I, P.I, P.D].map(v => v[i] * 2).join(';')}" ${k}` : fija(P[s.m][i]);
        const ve = v => `<animate attributeName="opacity" values="${v}" ${k}`;
        const foco = (x, v, t) => `<g opacity="${v[0]}">${ve(v)}<circle cx="${x}" cy="100" r="74" class="lec-luz"/><path class="lec-linterna" d="M${x - 9} 226V196L${x - 14} 186H${x + 14}L${x + 9} 196V226Z"/>${txt(x, 18, t, 'lec-chico fuera')}</g>`;
        return (s.m === 'amb' ? '<path class="lec-luz" d="M0 0H400V230H0Z"/>' : '') +
          (luz ? foco(110, '1;1;0;0;1', 'Luz en el ojo derecho') + foco(290, '0;0;1;1;0', 'Luz en el ojo izquierdo') : txt(200, 18, s.m === 'osc' ? 'Penumbra' : 'Luz ambiente', 'lec-chico')) +
          ojo(110, { pupila: pup(0), abre: P.abre, mira: P.mira, desde: P.mira }) + ojo(290, { pupila: pup(1), abre: s.c === 'puntiformes' ? .75 : 1 }) +
          txt(110, 166, 'Ojo derecho', 'lec-chico') + txt(290, 166, 'Ojo izquierdo', 'lec-chico');
      },
      lee: s => {
        const P = PUP[s.c], mm = v => String(v).replace('.', ',') + ' mm';
        return { t: P.t, f: s.m === 'luz' ? P.f : [['Derecha', mm(P[s.m][0])], ['Izquierda', mm(P[s.m][1])], ...P.f], n: P.n };
      },
      quiz: [
        ['La diferencia entre las pupilas aumenta en la penumbra. ¿Cuál es la enferma?', ['La pequeña: no se dilata', 'La grande: no se cierra', 'Las dos', 'Ninguna: es fisiológica'], 'Es el patrón de Horner. Si la diferencia aumenta con la luz, la enferma es la grande.'],
        ['Al pasar la luz del ojo izquierdo al derecho, las dos pupilas se dilatan. ¿Dónde está la lesión?', ['Nervio óptico derecho', 'III par derecho', 'Simpático derecho', 'Corteza occipital'], 'Es un defecto aferente relativo: el ojo derecho transmite menos luz. Una lesión occipital no altera la pupila.'],
        ['Cefalea súbita, ptosis y pupila derecha grande y fija. ¿Qué haces?', ['Imagen vascular urgente: aneurisma', 'Control en un mes', 'Gotas lubricantes', 'Gafas con prisma'], 'El III par con pupila comprometida sugiere un aneurisma de la comunicante posterior.']
      ]
    },
    {
      id: 'neuro-mirada', area: 'neuro', icono: 'fa-arrows-left-right', titulo: 'Los ojos no van juntos', gancho: 'Pide que mire a cada lado y descubre qué par falla',
      fuente: 'Manual MSD: Internuclear Ophthalmoplegia; StatPearls: Abducens Nerve Palsy y Trochlear Nerve Palsy',
      controles: [
        { k: 'p', label: 'Paciente', val: 'normal', ops: [['normal', 'Normal'], ['iii', 'III par'], ['iv', 'IV par'], ['vi', 'VI par'], ['oin', 'Internuclear']] },
        { k: 'g', label: 'Pídele que mire', val: 'frente', ops: [['der', 'A su derecha'], ['frente', 'Al frente'], ['izq', 'A su izquierda'], ['arriba', 'Arriba'], ['abajo', 'Abajo']] }
      ],
      presets: [['Normal', { p: 'normal', g: 'izq' }], ['III par al frente', { p: 'iii', g: 'frente' }], ['III par mira adentro', { p: 'iii', g: 'izq' }], ['IV par mira adentro', { p: 'iv', g: 'izq' }], ['VI par mira afuera', { p: 'vi', g: 'der' }], ['Internuclear', { p: 'oin', g: 'izq' }]],
      dibuja: s => {
        const P = PARES[s.p], pos = P.D[s.g] || MIRA[s.g], mal = !!P.D[s.g], nist = P.nist && s.g === 'izq';
        const flecha = { der: 'M214 40H186M194 32L186 40L194 48', izq: 'M186 40H214M206 32L214 40L206 48', arriba: 'M200 54V26M192 34L200 26L208 34', abajo: 'M200 26V54M192 46L200 54L208 46' }[s.g];
        return (flecha ? `<path class="lec-linea ambar" d="${flecha}"/>` : '') +
          ojo(110, { pupila: fija(P.pup || 3.5), abre: P.abre, mira: pos, desde: P.D.frente }) +
          ojo(290, { pupila: fija(3.5), mira: MIRA[s.g], extra: nist ? '<animateTransform attributeName="transform" type="translate" values="0 0;-8 0;0 0" keyTimes="0;.75;1" dur=".6s" repeatCount="indefinite"/>' : '' }) +
          txt(110, 166, 'Ojo derecho', mal ? 'lec-chico rojo' : 'lec-chico') + txt(290, 166, 'Ojo izquierdo', 'lec-chico') +
          txt(200, 205, nist ? 'El derecho no llega; el izquierdo tiene nistagmo' : mal ? 'Los ojos no apuntan al mismo punto: ve doble' : 'Los dos apuntan al mismo punto', mal ? 'lec-cap rojo' : 'lec-cap');
      },
      lee: s => PARES[s.p],
      quiz: [
        ['Ve doble en horizontal, peor al mirar a su derecha; el ojo derecho no pasa de la línea media hacia afuera.', ['VI par derecho', 'III par derecho', 'IV par derecho', 'VI par izquierdo'], 'El VI par lleva el ojo hacia afuera. Con cefalea o papiledema, piensa en hipertensión intracraneal.'],
        ['Mujer de 28 años: al mirar a la izquierda, el ojo derecho no va adentro y el izquierdo tiene nistagmo. Converge bien.', ['Oftalmoplejía internuclear derecha', 'III par derecho', 'VI par izquierdo', 'IV par izquierdo'], 'La convergencia conservada la separa del III par. A su edad, piensa en esclerosis múltiple.'],
        ['Después de un trauma ve doble en vertical, sobre todo al bajar escaleras.', ['IV par', 'VI par', 'II par', 'VII par'], 'El oblicuo superior baja el ojo cuando está hacia adentro. Suele inclinar la cabeza al lado sano.']
      ]
    },
    {
      id: 'neuro-campos', area: 'neuro', icono: 'fa-glasses', titulo: '¿Dónde se cortó la vía visual?', gancho: 'Corta la vía en siete puntos y mira qué deja de ver',
      fuente: 'StatPearls: Homonymous Hemianopsia y Visual Pathway Lesions; Kellogg Eye Center, Universidad de Míchigan',
      controles: [{ k: 'x', label: 'Lesión', val: 'normal', ops: [['normal', 'Ninguna'], ['nervio', 'Nervio óptico'], ['quiasma', 'Quiasma'], ['cintilla', 'Cintilla'], ['meyer', 'Temporal'], ['parietal', 'Parietal'], ['occipital', 'Occipital']] }],
      dibuja: s => {
        const S = SITIOS[s.x], R = 42;
        const campo = (cx, o, t) => {
          let g = `<circle cx="${cx}" cy="96" r="${R}" class="lec-campo"/>`;
          for (const l of ['I', 'D']) for (const v of ['sup', 'inf']) {
            const sx = l === 'I' ? -1 : 1, sy = v === 'sup' ? -1 : 1;
            g += `<path class="lec-cuadrante ${S.ve(o, l, v) ? (l === 'I' ? 'ambar' : 'azul') : 'ciego'}" d="M${cx} 96V${96 + sy * R}A${R} ${R} 0 0 ${sx * sy < 0 ? 1 : 0} ${cx + sx * R} 96Z"/>`;
          }
          return g + (S.macula ? `<path class="lec-cuadrante ambar" d="M${cx} 86A10 10 0 0 0 ${cx} 106Z"/>` : '') + `<circle cx="${cx}" cy="96" r="2" class="lec-f-blanco"/>` + txt(cx, 158, t, 'lec-chico');
        };
        return txt(108, 34, 'Lo que ve el paciente', 'lec-chico') + campo(58, 'I', 'Ojo izquierdo') + campo(158, 'D', 'Ojo derecho') +
          '<path class="lec-cerebro" d="M300 88C362 84 396 120 392 162C388 204 350 220 300 220C250 220 212 204 208 162C204 120 238 84 300 88Z"/><circle cx="332" cy="22" r="13" class="lec-esclera"/><circle cx="268" cy="22" r="13" class="lec-esclera"/>' +
          Object.entries(VIA).map(([k, [c, d]]) => `<path class="lec-fibra ${c}" d="${d}"/>` + (S.corta.includes(k) ? `<path class="lec-fibra cortada" d="${d}"/>` : `<path class="lec-flujo${c === 'ambar' ? ' ambar' : ''}" d="${d}"/>`)).join('') +
          (S.x ? equis(...S.x) : '') + txt(58, 190, 'campo izq.', 'lec-chico fuera') + txt(158, 190, 'campo der.', 'lec-chico na') + txt(108, 212, 'La vía, vista desde arriba →', 'lec-chico');
      },
      lee: s => SITIOS[s.x],
      quiz: [
        ['Se choca con los marcos de las puertas a los dos lados y tiene amenorrea y galactorrea. ¿Dónde está la lesión?', ['Quiasma óptico', 'Nervio óptico', 'Lóbulo occipital', 'Cintilla óptica'], 'Hemianopsia bitemporal por un tumor de hipófisis, que además altera las hormonas.'],
        ['No ve el cuadrante superior izquierdo con ninguno de los dos ojos.', ['Lóbulo temporal derecho', 'Lóbulo parietal derecho', 'Lóbulo temporal izquierdo', 'Quiasma'], 'El asa de Meyer lleva el campo superior del lado opuesto. Parietal sería el cuadrante inferior.'],
        ['Pierde la visión solo del ojo derecho. ¿Dónde NO puede estar la lesión?', ['Corteza occipital', 'Retina derecha', 'Nervio óptico derecho', 'Córnea derecha'], 'Detrás del quiasma, toda lesión afecta el campo de los dos ojos.']
      ]
    },
    {
      id: 'neuro-facial', area: 'neuro', icono: 'fa-face-grimace', titulo: 'Facial: ¿ACV o Bell?', gancho: 'Pídele que suba las cejas: la frente lo decide',
      fuente: 'Manual MSD: Facial Nerve Palsy; Cleveland Clinic Journal of Medicine 2015. Dibujo esquemático',
      controles: [
        { k: 'l', label: 'Paciente', val: 'normal', ops: [['normal', 'Normal'], ['periferica', 'Periférica'], ['central', 'Central']] },
        { k: 'g', label: 'Pídele que', val: 'reposo', ops: [['reposo', 'Descanse'], ['cejas', 'Suba las cejas'], ['ojos', 'Cierre los ojos'], ['sonrie', 'Sonría']] }
      ],
      presets: [['Normal sonríe', { l: 'normal', g: 'sonrie' }], ['Periférica: cejas', { l: 'periferica', g: 'cejas' }], ['Periférica: ojos', { l: 'periferica', g: 'ojos' }], ['Periférica: sonrisa', { l: 'periferica', g: 'sonrie' }], ['Central: cejas', { l: 'central', g: 'cejas' }], ['Central: sonrisa', { l: 'central', g: 'sonrie' }]],
      dibuja: s => cara(s.l, s.g) + txt(60, 112, 'Derecha', s.l === 'normal' ? 'lec-chico' : 'lec-chico rojo') + txt(60, 128, 'del paciente', 'lec-chico') + txt(340, 112, 'Izquierda', 'lec-chico') + (s.l !== 'normal' && s.g === 'cejas' ? txt(340, 48, s.l === 'central' ? 'Frente simétrica' : 'Media frente lisa', 'lec-cap rojo') : ''),
      lee: s => FAC[s.l],
      quiz: [
        ['Boca desviada de inicio súbito; arruga bien toda la frente. ¿Qué haces?', ['Activar el código de ACV', 'Corticoide y a casa', 'Aciclovir solo', 'Control en una semana'], 'La frente conservada indica lesión central. Periférica sería con la frente débil.'],
        ['Parálisis de Bell de 24 horas de evolución. ¿Qué mejora la recuperación?', ['Corticoide temprano', 'Antiviral solo', 'Antibiótico', 'Esperar un mes y reevaluar'], 'Se inicia en las primeras 72 horas. Protege además la córnea.'],
        ['Parálisis facial periférica con vesículas en el oído y vértigo.', ['Zóster ótico (Ramsay Hunt)', 'ACV de la cerebral media', 'Parálisis de Bell simple', 'Neuralgia del trigémino'], 'Mira siempre el pabellón y el conducto: el tratamiento incluye antiviral y corticoide.']
      ]
    },
    {
      id: 'neuro-localiza', area: 'neuro', icono: 'fa-location-crosshairs', titulo: 'Localiza la lesión', gancho: 'De la corteza al nervio: ocho lesiones, ocho mapas del cuerpo',
      fuente: 'StatPearls: Neuroanatomy, Upper Motor Neuron Lesion; Stanford Medicine 25: Internal Capsular Stroke. Mapas esquemáticos',
      controles: [{ k: 'x', label: 'Lesión', val: 'corteza', ops: [['corteza', 'Corteza'], ['capsula', 'Cápsula interna'], ['tronco', 'Protuberancia'], ['cervical', 'Médula cervical'], ['hemi', 'Hemisección'], ['toracica', 'Médula torácica'], ['cauda', 'Cauda equina'], ['poli', 'Polineuropatía']] }],
      dibuja: s => {
        const X = LOC[s.x], via = 'M362 34L346 50L335 84L333 98L326 106V160';
        return cuerpo(66, 'Fuerza', X.f) + cuerpo(186, 'Sensibilidad', X.s) +
          '<path class="lec-cerebro" d="M330 8C372 6 392 28 386 48C380 70 350 70 342 64V98H318V64C310 70 280 70 274 48C268 28 288 6 330 8Z"/><path class="lec-cerebro" d="M321 98H339V164L330 172L321 164Z"/><path class="lec-nervio" d="M326 168L318 204M330 170V206M334 168L342 204M338 120L372 136L384 190M322 120L288 136L276 190"/>' +
          `<path class="lec-fibra ambar" d="${via}"/><path class="lec-flujo ambar" d="${via}"/>` + equis(...X.x) +
          (s.x === 'hemi' ? txt(246, 112, 'dolor', 'lec-chico na', 'start') + txt(246, 128, 'vibración', 'lec-chico fuera', 'start') : '') + txt(126, 14, 'Derecha ← paciente → Izquierda', 'lec-chico') + txt(330, 222, 'Dónde está', 'lec-chico');
      },
      lee: s => ({ t: LOC[s.x].t, f: LOC[s.x].d, n: LOC[s.x].n }),
      quiz: [
        ['Parálisis facial izquierda completa con debilidad de brazo y pierna derechos.', ['Protuberancia izquierda', 'Corteza izquierda', 'Cápsula interna derecha', 'Médula cervical'], 'Cara de un lado y cuerpo del otro: signo cruzado, lesión del tronco encefálico.'],
        ['Dolor lumbar, no puede orinar y siente dormida la zona de la silla de montar.', ['Resonancia urgente: cauda equina', 'Analgésico y control', 'Radiografía ambulatoria', 'Urocultivo y antibiótico'], 'Es una urgencia quirúrgica: el retraso deja secuelas en esfínteres.'],
        ['Debilidad de las dos piernas, reflejos vivos y sensibilidad perdida del ombligo hacia abajo.', ['Médula torácica', 'Cauda equina', 'Polineuropatía', 'Corteza motora izquierda'], 'El ombligo corresponde a T10. Reflejos vivos y nivel sensitivo indican médula, no raíces.']
      ]
    },
    {
      id: 'neuro-reflejos', area: 'neuro', icono: 'fa-hammer', titulo: 'Reflejos y Babinski', gancho: 'Golpea y mira qué cambia si se daña arriba o abajo',
      fuente: 'StatPearls: Deep Tendon Reflexes; Manual MSD: Distinguishing Upper From Lower Motor Neuron Lesions',
      controles: [
        { k: 'r', label: 'Reflejo', val: 'rotula', ops: [['biceps', 'Bicipital'], ['triceps', 'Tricipital'], ['rotula', 'Rotuliano'], ['aquiles', 'Aquiliano'], ['plantar', 'Plantar']] },
        { k: 'l', label: 'Lesión', val: 'normal', ops: [['normal', 'Ninguna'], ['nms', 'Motoneurona superior'], ['nmi', 'Motoneurona inferior']] }
      ],
      presets: [['Rotuliano normal', { r: 'rotula', l: 'normal' }], ['Rotuliano vivo', { r: 'rotula', l: 'nms' }], ['Rotuliano ausente', { r: 'rotula', l: 'nmi' }], ['Plantar normal', { r: 'plantar', l: 'normal' }], ['Babinski', { r: 'plantar', l: 'nms' }], ['Aquiliano con clonus', { r: 'aquiles', l: 'nms' }]],
      dibuja: s => {
        const R = REF[s.r], [ex, ey] = R.eje, [gx, gy] = R.golpe, plantar = s.r === 'plantar', dur = 3;
        const A = s.l === 'nmi' ? 0 : s.l === 'nms' ? (plantar ? -48 : R.A * 2) : R.A, clonus = s.l === 'nms' && s.r === 'aquiles';
        const giros = clonus ? [0, 0, A, A * .2, A * .9, A * .2, A * .8, A * .2, A * .6, 0] : [0, 0, A, plantar ? A : A * .25, 0, 0], kt = clonus ? '0;.3;.36;.43;.5;.57;.64;.71;.78;1' : plantar ? '0;.3;.42;.7;.82;1' : '0;.3;.38;.52;.62;1';
        const nervio = `M${gx} ${gy}Q210 ${gy + 46} 300 ${gy < 120 ? 128 : 136}`, pulso = (d, a, b) => `<circle r="5" class="lec-f-ambar" opacity="0"><animateMotion dur="${dur}s" repeatCount="indefinite" calcMode="linear" keyPoints="${d}" keyTimes="0;${a};${b};1" path="${nervio}"/><animate attributeName="opacity" values="0;1;0;0" keyTimes="0;${a};${b};1" calcMode="discrete" dur="${dur}s" repeatCount="indefinite"/></circle>`;
        const estimulo = plantar
          ? `<path class="lec-linea ambar" d="M${gx - 24} 146Q90 152 122 142"/><circle r="5" cy="0" class="lec-f-ambar"><animateMotion dur="${dur}s" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;.3;1" calcMode="linear" path="M${gx - 24} 146Q90 152 122 142"/></circle>`
          : `<g transform="translate(${gx} ${gy})"><g><animateTransform attributeName="transform" type="rotate" values="${s.r === 'triceps' || s.r === 'aquiles' ? '40;40;0;40;40' : '-40;-40;0;-40;-40'}" keyTimes="0;.12;.2;.32;1" dur="${dur}s" repeatCount="indefinite"/><path class="lec-martillo" d="${s.r === 'triceps' || s.r === 'aquiles' ? 'M-4 0L-40 34' : 'M4 0L40 -34'}"/><circle r="6" class="lec-f-ambar"/></g></g>`;
        return `<path class="lec-nervio" d="${nervio}"/><path class="lec-cerebro" d="M286 60H316V190H286Z"/><path class="lec-fibra azul" d="M300 20V128"/>` + (s.l === 'nms' ? '' : '<path class="lec-flujo" d="M300 20V128"/>') +
          (s.l === 'nmi' ? pulso('0;0;.5;.5', .2, .26) + equis(210, (gy + (gy < 120 ? 128 : 136) + 2 * (gy + 46)) / 4) : pulso('0;0;1;1', .2, .26) + pulso('1;1;0;0', .26, .31)) + (s.l === 'nms' ? equis(300, 44) : '') +
          `<path class="lec-miembro" d="${R.fijo}"/><g transform="translate(${ex} ${ey})"><g><animateTransform attributeName="transform" type="rotate" values="${giros.map(v => v.toFixed(1)).join(';')}" keyTimes="${kt}" dur="${dur}s" repeatCount="indefinite"/><path class="lec-miembro${plantar ? ' dedo' : ''}" d="${R.mueve}"/></g><circle r="5" class="lec-f-blanco"/></g>` + estimulo +
          txt(278, 30, 'Baja del cerebro', 'lec-chico na', 'end') + txt(278, 46, 'y frena el arco', 'lec-chico na', 'end') + txt(324, 132, R.r, 'lec-grande', 'start') + txt(301, 208, 'Médula', 'lec-chico') + txt(110, 222, plantar ? (s.l === 'nms' ? 'El primer dedo sube' : s.l === 'nmi' ? 'Sin respuesta' : 'El primer dedo baja') : R.t, 'lec-cap');
      },
      lee: s => {
        const R = REF[s.r], L = ARC[s.l];
        if (s.r === 'plantar') return s.l === 'nms' ? { t: 'Signo de Babinski', f: [['Raíz', R.r], ['Respuesta', 'Extensora']], n: 'El primer dedo sube y los otros se abren: lesión de la vía corticoespinal. Puede ser normal en el lactante. Frota el borde externo de la planta, del talón hacia los dedos, sin hacer daño.' }
          : s.l === 'nmi' ? { t: 'Plantar ausente', f: [['Raíz', R.r], ['Respuesta', 'Ninguna']], n: 'Sin movimiento no puedes concluir: puede ser daño del nervio, debilidad o pies fríos. Compara con el otro lado y con el aquiliano.' }
            : { t: 'Respuesta flexora', f: [['Raíz', R.r], ['Respuesta', 'Flexora']], n: 'El primer dedo baja: es lo normal en el adulto. Si retira todo el pie por cosquillas, repite con menos presión por el borde externo.' };
        return { t: R.t + ' ' + L.t, f: [['Raíz', R.r], ['Grado', L.g]], n: L.n };
      },
      quiz: [
        ['Dolor lumbar que baja por detrás de la pierna y reflejo aquiliano ausente. ¿Qué raíz?', ['S1', 'L4', 'L2', 'C7'], 'El aquiliano evalúa S1; el rotuliano, L3-L4.'],
        ['Pierna débil, reflejos muy vivos, clonus y primer dedo que sube.', ['Motoneurona superior', 'Motoneurona inferior', 'Músculo', 'Placa neuromuscular'], 'Sin el freno del cerebro, el arco responde de más.'],
        ['Accidente hace 2 horas: piernas paralizadas, flácidas y sin reflejos, con nivel sensitivo en T6.', ['Lesión medular en choque medular', 'Se descarta lesión medular', 'Polineuropatía crónica', 'Parálisis fingida'], 'La lesión medular aguda puede empezar flácida. Los reflejos vivos aparecen después.']
      ]
    },
    {
      id: 'neuro-temblor', area: 'neuro', icono: 'fa-hand-point-up', titulo: 'Temblor y dedo-nariz', gancho: '¿Cuándo tiembla: quieto, al sostener o al llegar?',
      fuente: 'Consenso de la International Parkinson and Movement Disorder Society 2018 y revisiones de temblor. Movimiento ilustrativo',
      controles: [
        { k: 'c', label: 'Paciente', val: 'normal', ops: [['normal', 'Normal'], ['parkinson', 'Parkinson'], ['esencial', 'Esencial'], ['cerebelo', 'Cerebelo']] },
        { k: 'm', label: 'Prueba', val: 'dedo', ops: [['reposo', 'Mano en reposo'], ['postura', 'Brazo extendido'], ['dedo', 'Dedo-nariz']] }
      ],
      presets: [['Normal', { c: 'normal', m: 'dedo' }], ['Parkinson en reposo', { c: 'parkinson', m: 'reposo' }], ['Parkinson al moverse', { c: 'parkinson', m: 'dedo' }], ['Esencial al sostener', { c: 'esencial', m: 'postura' }], ['Cerebelo: dedo-nariz', { c: 'cerebelo', m: 'dedo' }]],
      dibuja: s => {
        const N = 240, ps = Array.from({ length: N + 1 }, (_, i) => mano(s, i / N * T)), v = k => ps.map(p => p[k].toFixed(1)).join(';');
        const dedo = s.m === 'dedo', rastro = dedo ? `<path class="lec-linea fant" d="${ps.slice(0, N / 2 + 1).map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('')}"/><path class="lec-miembro" d="M390 62H318"/>` + txt(352, 46, 'tu dedo', 'lec-chico') : '';
        return '<path class="lec-cara" d="M70 24C98 24 106 42 104 58L116 76L104 80C104 100 94 108 78 108H48C28 92 30 24 70 24Z"/><circle cx="88" cy="60" r="3.5" class="lec-pupila"/>' + rastro +
          `<path class="lec-miembro" d="M62 112V150"/><line class="lec-brazo" x1="66" y1="122" x2="${ps[0][0]}" y2="${ps[0][1]}">${anima('x2', v(0), T)}${anima('y2', v(1), T)}</line><circle cx="${ps[0][0]}" cy="${ps[0][1]}" r="9" class="lec-mano">${anima('cx', v(0), T)}${anima('cy', v(1), T)}</circle>` +
          '<path class="lec-tapa" d="M0 158H400V230H0Z"/><path class="lec-eje" d="M0 190H400"/>' + correr(`<path class="lec-linea ${s.c === 'normal' ? 'verde' : 'ambar'}" d="${curva(x => 190 - 1.4 * osc(s, x / 100), 0, 800, 800)}"/>`, 400, T) +
          txt(8, 224, 'Temblor en tiempo real', 'lec-chico', 'start') + (dedo && s.c === 'cerebelo' ? txt(392, 224, 'crece al llegar', 'lec-chico fuera', 'end') : '');
      },
      lee: s => {
        const c = TEM[s.c], A = c.A[s.m];
        return { t: c.t, f: [['En esta prueba', A > 3 ? 'Tiembla' : A ? 'Casi no tiembla' : 'No tiembla'], ...c.f], n: c.n };
      },
      quiz: [
        ['La mano tiembla en el regazo y deja de hacerlo al tomar un vaso.', ['Temblor de reposo: busca parkinsonismo', 'Temblor esencial', 'Temblor cerebeloso', 'Temblor fisiológico'], 'Revisa además lentitud, rigidez y fármacos como metoclopramida.'],
        ['Al ir a tocar tu dedo, la mano derecha tiembla cada vez más y se pasa. ¿Dónde está la lesión?', ['Hemisferio cerebeloso derecho', 'Hemisferio cerebeloso izquierdo', 'Ganglios basales derechos', 'Médula cervical'], 'Los signos cerebelosos son del mismo lado de la lesión.'],
        ['Vértigo súbito, vómito y no puede sentarse ni caminar sin caerse. ¿Qué descartas primero?', ['ACV de cerebelo', 'Vértigo posicional', 'Otitis media', 'Migraña'], 'Si no puede sostenerse sentado, piensa en causa central, aunque la tomografía sea normal.']
      ]
    }
  );
})();
