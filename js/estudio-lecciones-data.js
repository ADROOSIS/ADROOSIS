/* =========================================================
   ADROOSIS | Lecciones animadas del módulo Estudio (contenido)
   Cada lección define:
     controles  deslizadores (min/max) u opciones (ops)
     presets    escenarios de un toque
     dibuja(s)  SVG del escenario (viewBox 0 0 400 230) para el estado s
     lee(s)     { t: título, f: [[etiqueta, valor]], n: explicación }
     sonido(s, t) y ciclo(s)  audio opcional: envolvente en t y duración del ciclo en segundos (1 si falta)
     quiz       [pregunta, [correcta, distractores...], explicación]
   Los modelos son ilustrativos: enseñan la tendencia, no calculan conductas.
   Motor en js/estudio-lecciones.js · Revisión: tools/check-lecciones.js
   ========================================================= */
(function () {
  'use strict';

  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const gauss = (t, mu, s, a) => a * Math.exp(-Math.pow((t - mu) / s, 2) / 2);
  const txt = (x, y, s, c = '', a = 'middle') => `<text x="${x}" y="${y}" class="${c}" text-anchor="${a}">${s}</text>`;
  const coma = (n, d = 1) => Number(n).toFixed(d).replace('.', ',').replace('-', '−');
  /* Curva y = f(x) como path, de x0 a x1 */
  const curva = (f, x0, x1, n = 120) => {
    let d = '';
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n;
      d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + f(x).toFixed(1);
    }
    return d;
  };
  /* Trazado periódico que se desplaza sin fin, como un monitor */
  const monitor = (contenido, ancho, seg) =>
    `<g class="lec-scroll" style="--w:-${ancho}px;--d:${seg}s">${contenido}</g>`;
  const rejilla = (y0, y1) => {
    let s = '';
    for (let x = 0; x <= 400; x += 20) s += `<path class="lec-grid" d="M${x} ${y0}V${y1}"/>`;
    for (let y = y0; y <= y1; y += 20) s += `<path class="lec-grid" d="M0 ${y}H400"/>`;
    return s;
  };
  /* Partículas que recorren un trayecto */
  const particulas = (d, n, seg, clase, r = 3) => {
    let s = '';
    for (let i = 0; i < n; i++) {
      s += `<circle r="${r}" class="${clase}"><animateMotion dur="${seg}s" begin="-${(seg * i / n).toFixed(2)}s" repeatCount="indefinite" path="${d}"/></circle>`;
    }
    return s;
  };

  /* SMIL en todo: el trazado y el tórax comparten reloj y no se desfasan */
  const correr = (contenido, ancho, seg) => `<g><animateTransform attributeName="transform" type="translate" from="0 0" to="-${ancho} 0" dur="${seg}s" repeatCount="indefinite"/>${contenido}</g>`;
  const anima = (atr, vals, seg) => `<animate attributeName="${atr}" values="${vals}" dur="${seg}s" repeatCount="indefinite"/>`;
  const transforma = (tipo, vals, seg) => `<animateTransform attributeName="transform" type="${tipo}" values="${vals}" dur="${seg}s" repeatCount="indefinite"/>`;
  window.ESTUDIO_LEC_UTIL = { clamp, gauss, txt, coma, curva, monitor, rejilla, correr, anima, transforma };

  /* ---------- Potasio y ECG ---------- */
  const ecgK = (k, t) => {
    const T = 0.9;
    const ph = clamp((k - 6) / 1.2), anch = clamp((k - 6.5) / 2), pic = clamp((k - 5.5) / 1);
    const seno = clamp((k - 7.8) / 0.9), bajo = clamp((3.5 - k) / 1.2);
    const s = 0.011 * (1 + 3 * anch);
    let y = 0;
    for (const d of [-T, 0, T]) {
      const u = t - d;
      y += gauss(u, 0.15 - 0.05 * anch, 0.022, 9 * (1 - ph) + 2 * bajo);
      y += gauss(u, 0.30 - 2.6 * s, s, -7) + gauss(u, 0.30, s, 62 * (1 - 0.45 * anch)) + gauss(u, 0.30 + 2.8 * s, s * 1.1, -14 * (1 + anch));
      y += gauss(u, 0.42, 0.04, -7 * bajo);
      y += gauss(u, 0.55, 0.045 - 0.017 * pic + 0.03 * anch, 15 * (1 - 0.85 * bajo) + 32 * pic);
      y += gauss(u, 0.70, 0.035, 12 * bajo);
    }
    return y * (1 - seno) + seno * 46 * Math.sin(2 * Math.PI * t / T);
  };

  /* ---------- Ácido-base (mismas reglas que el módulo Gases) ---------- */
  const pHde = (pco2, hco3) => 6.1 + Math.log10(hco3 / (0.03 * pco2));
  const leeGases = (s) => {
    const pH = pHde(s.co2, s.hco3), mAc = s.hco3 < 22, mAl = s.hco3 > 26, rAc = s.co2 > 45, rAl = s.co2 < 35;
    let t, n;
    if (pH < 7.35 && mAc && rAc) { t = 'Acidosis mixta'; n = 'El pulmón y el riñón empujan hacia el mismo lado: nadie compensa y el pH se desploma.'; }
    else if (pH > 7.45 && mAl && rAl) { t = 'Alcalosis mixta'; n = 'Se pierde CO₂ y sobra bicarbonato a la vez: el pH sube sin freno.'; }
    else if (pH < 7.35 && mAc) {
      const e = 1.5 * s.hco3 + 8;
      t = 'Acidosis metabólica';
      n = `Cayó el bicarbonato. El pulmón responde hiperventilando: Winter espera una PaCO₂ de ${coma(e - 2, 0)}–${coma(e + 2, 0)}. ` +
        (s.co2 > e + 2 ? '<b>Tiene más CO₂ del esperado: se agota o hay una acidosis respiratoria agregada.</b>'
          : s.co2 < e - 2 ? '<b>Tiene menos CO₂ del esperado: hay una alcalosis respiratoria agregada.</b>' : 'Compensa bien.');
    } else if (pH < 7.35 && rAc) {
      const a = 24 + 0.1 * (s.co2 - 40), c = 24 + 0.35 * (s.co2 - 40);
      t = 'Acidosis respiratoria';
      n = `Se retiene CO₂. El riñón tarda días en responder: espera un HCO₃⁻ cercano a ${coma(a, 0)} si es aguda y a ${coma(c, 0)} si es crónica.`;
    } else if (pH > 7.45 && mAl) {
      const e = 40 + 0.7 * (s.hco3 - 24);
      t = 'Alcalosis metabólica';
      n = `Sobra bicarbonato (vómito, diuréticos). El pulmón hipoventila: espera una PaCO₂ cercana a ${coma(e, 0)} ± 5.`;
    } else if (pH > 7.45 && rAl) {
      const a = 24 - 0.2 * (40 - s.co2), c = 24 - 0.4 * (40 - s.co2);
      t = 'Alcalosis respiratoria';
      n = `Se elimina demasiado CO₂. Espera un HCO₃⁻ cercano a ${coma(a, 0)} si es aguda y a ${coma(c, 0)} si es crónica. Busca dolor, hipoxemia, sepsis o embolia antes de culpar a la ansiedad.`;
    } else if (mAc || mAl || rAc || rAl) { t = 'pH normal con valores alterados'; n = 'Hay un trastorno compensado o dos que se cancelan. Un pH normal no significa gases normales.'; }
    else if (pH < 7.35 || pH > 7.45) { t = 'pH en el límite'; n = 'Cada valor está en su rango, pero la combinación saca el pH del suyo. Correlaciona con la clínica.'; }
    else { t = 'Equilibrio normal'; n = 'La razón HCO₃⁻ : CO₂ disuelto es cercana a 20 : 1. Lo que fija el pH es esa razón, no cada valor por separado.'; }
    return { t, f: [['pH', coma(pH, 2)], ['Razón', coma(s.hco3 / (0.03 * s.co2), 0) + ' : 1'], ['PaCO₂', s.co2 + ' mmHg'], ['HCO₃⁻', s.hco3 + ' mEq/L']], n };
  };

  /* ---------- Bloqueos AV: p = [inicio de P, PR o null si no conduce] ---------- */
  const BAV = {
    normal: { T: 3.2, p: [[0, .16], [.8, .16], [1.6, .16], [2.4, .16]], t: 'Ritmo sinusal', f: [['PR', 'Constante, 0,12–0,20 s'], ['P sin QRS', 'Ninguna']], n: 'Cada aurícula toca la puerta y el nodo AV siempre abre, con el mismo retraso.' },
    g1: { T: 3.2, p: [[0, .32], [.8, .32], [1.6, .32], [2.4, .32]], t: 'Bloqueo AV de 1.er grado', f: [['PR', 'Constante, > 0,20 s'], ['P sin QRS', 'Ninguna']], n: 'La puerta abre siempre, pero lenta. Suele ser benigno: revisa fármacos que frenan el nodo (betabloqueador, verapamilo, digoxina).' },
    m1: { T: 3.2, p: [[0, .18], [.8, .28], [1.6, .34], [2.4, null]], t: '2.º grado Mobitz I (Wenckebach)', f: [['PR', 'Se alarga hasta fallar'], ['Nivel', 'Casi siempre nodo AV']], n: 'El nodo se va cansando: cada PR es más largo, hasta que una P no pasa. Después descansa y el ciclo empieza otra vez. Suele responder a atropina.' },
    m2: { T: 3.2, p: [[0, .18], [.8, .18], [1.6, .18], [2.4, null]], ancho: true, t: '2.º grado Mobitz II', f: [['PR', 'Constante'], ['Nivel', 'His-Purkinje']], n: '<b>Falla sin avisar.</b> El PR no cambia y de pronto una P no conduce. Puede pasar a bloqueo completo: monitor, marcapasos disponible y remisión. La atropina no es confiable aquí.' },
    g3: { T: 5.6, p: [0, 1, 2, 3, 4, 5, 6].map(i => [i * .8, null]), v: [.45, 2.317, 4.183], ancho: true, t: 'Bloqueo AV de 3.er grado (completo)', f: [['PR', 'Cambia sin patrón'], ['P y QRS', 'Independientes']], n: '<b>Divorcio total.</b> La aurícula va a su ritmo y el ventrículo sobrevive con un escape lento. Si hay inestabilidad: marcapasos transcutáneo o infusión cronotrópica mientras consigues el definitivo.' }
  };

  /* ---------- Curva de la hemoglobina (Severinghaus, ilustrativa) ---------- */
  const p50 = (s) => 26.8 * Math.pow(10, 0.48 * (7.4 - s.ph) + 0.024 * (s.temp - 37)) + ({ bajo: -5, normal: 0, alto: 5 })[s.dpg];
  const satO2 = (po2, p) => { const x = Math.max(po2, 0.1) * 26.8 / p; return 100 / (23400 / (x * x * x + 150 * x) + 1); };

  /* ---------- Fármacos ---------- */
  const DIU = {
    ninguno: { t: 'Nefrona sin diurético', f: [['Na⁺ filtrado', '100 %'], ['Na⁺ en orina', '< 1 %']], n: 'El túbulo proximal recupera ~65 % del sodio, el asa ~25 %, el distal ~5 % y el colector el resto. Elige un diurético y mira dónde se escapa.' },
    acetazolamida: { seg: 0, t: 'Acetazolamida · túbulo proximal', f: [['Bloquea', 'Anhidrasa carbónica'], ['K⁺', '↓'], ['Ácido-base', 'Acidosis metabólica']], n: 'Se pierde bicarbonato con el sodio. Es débil porque el asa, más adelante, recupera buena parte de lo que se escapó.' },
    furosemida: { seg: 1, t: 'Furosemida · asa gruesa ascendente', f: [['Bloquea', 'NKCC2'], ['K⁺ y Mg²⁺', '↓'], ['Ca²⁺ en orina', '↑'], ['Ácido-base', 'Alcalosis metabólica']], n: 'Es el más potente porque bloquea el 25 % y lo que sigue no alcanza a compensar. <b>El asa pierde calcio.</b> Vigila potasio, magnesio, volumen y audición.' },
    tiazida: { seg: 2, t: 'Tiazidas · túbulo distal', f: [['Bloquea', 'NCC'], ['Na⁺ y K⁺', '↓'], ['Ca²⁺ en sangre', '↑'], ['Ácido-base', 'Alcalosis metabólica']], n: 'Menos potentes, pero buenas para la presión. Ahorran calcio. Ojo con la hiponatremia en adultos mayores.' },
    espironolactona: { seg: 3, t: 'Espironolactona · colector', f: [['Bloquea', 'Receptor de aldosterona'], ['K⁺', '↑'], ['Ácido-base', 'Acidosis metabólica']], n: 'Sin aldosterona se pierde sodio y se guarda potasio. <b>Cuidado al sumarla a IECA, ARA II o enfermedad renal.</b> Puede causar ginecomastia.' },
    isglt2: { seg: 0, t: 'iSGLT2 · túbulo proximal', f: [['Bloquea', 'SGLT2'], ['Glucosa en orina', '↑'], ['Presión', '↓ leve']], n: 'La glucosa arrastra sodio y agua. Protege corazón y riñón. Piensa en cetoacidosis con glucemia poco elevada si hay náusea, ayuno o cirugía.' }
  };
  const NEFRONA = 'M30 45 H95 C120 45 120 45 120 70 V175 C120 205 165 205 165 175 V75 C165 45 190 45 205 45 H270 C300 45 305 50 305 75 V215';
  /* [trayecto, x e y del nombre, nombre, % de Na⁺, x e y del porcentaje] */
  const SEGMENTOS = [
    ['M45 45 H95 C115 45 120 50 120 70', 62, 22, 'Proximal', 65, 80, 74],
    ['M165 170 V75', 218, 130, 'Asa ascendente', 25, 218, 145],
    ['M205 45 H270', 238, 22, 'Distal', 5, 238, 74],
    ['M305 80 V200', 355, 130, 'Colector', 5, 355, 145]
  ];

  const COAG = {
    ninguno: { x: [], t: 'Cascada sin fármaco', f: [['TP / INR', 'Normal'], ['TTPa', 'Normal']], n: 'Hay dos entradas y un final común. <b>El TP mira la vía del VII; el TTPa mira XII, XI, IX y VIII.</b> Ambos necesitan X, V, II y fibrinógeno.' },
    warfarina: { x: ['VII', 'IX', 'X', 'II'], t: 'Warfarina', f: [['TP / INR', '↑ primero'], ['TTPa', '↑ con dosis altas'], ['Reversión', 'Vitamina K ± CCP']], n: 'Frena los factores dependientes de vitamina K: II, VII, IX y X, además de las proteínas C y S. El VII dura pocas horas: por eso el INR sube antes de que el paciente esté realmente anticoagulado.' },
    heparina: { x: ['XI', 'IX', 'X', 'II'], t: 'Heparina no fraccionada', f: [['TP / INR', 'Casi igual'], ['TTPa', '↑'], ['Reversión', 'Protamina']], n: 'Potencia la antitrombina, que apaga sobre todo la trombina (II) y el Xa. Se vigila con TTPa o anti-Xa. Si las plaquetas caen entre los días 5 y 10, piensa en trombocitopenia por heparina.' },
    enoxaparina: { x: ['X'], t: 'Enoxaparina (HBPM)', f: [['TP / INR', 'Casi igual'], ['TTPa', 'Poco útil'], ['Control', 'Anti-Xa si hace falta'], ['Reversión', 'Protamina (parcial)']], n: 'Bloquea más Xa que trombina. Un TTPa normal no descarta su efecto. Se acumula en la enfermedad renal.' },
    xaban: { x: ['X'], t: 'Rivaroxabán / apixabán', f: [['Bloquea', 'Xa directo'], ['TP y TTPa', 'Pueden ser normales'], ['Sangrado grave', 'CCP']], n: 'Van directo al Xa, sin antitrombina. Pregunta siempre la hora de la última dosis: las pruebas habituales no descartan su efecto.' },
    dabigatran: { x: ['II'], t: 'Dabigatrán', f: [['Bloquea', 'Trombina (IIa)'], ['Tiempo de trombina', '↑↑'], ['Reversión', 'Idarucizumab']], n: 'Inhibe directo la trombina. Un tiempo de trombina normal prácticamente descarta que haya fármaco. Depende mucho del riñón.' },
    hemofilia: { x: ['VIII'], t: 'Hemofilia A (falta el VIII)', f: [['TP / INR', 'Normal'], ['TTPa', '↑ aislado'], ['Sangrado', 'Articulaciones y músculo']], n: 'El TTPa se alarga solo. Al mezclar con plasma normal, se corrige: falta un factor. Si no corrige, piensa en un inhibidor.' }
  };
  const NODOS = { XI: [70, 45], IX: [70, 90], VIII: [130, 90], VII: [330, 70], X: [200, 125], V: [260, 125], II: [200, 168], I: [200, 210] };
  const LAZOS = [['XI', 'IX'], ['IX', 'X'], ['VIII', 'X'], ['VII', 'X'], ['X', 'II'], ['V', 'II'], ['II', 'I']];

  /* ---------- Soplos: env(t) = intensidad en un ciclo de 1 s; S1 en 0,10 y S2 en 0,42 ---------- */
  const SOPLOS = {
    normal: { env: () => 0, hz: 0, t: 'Ruidos normales', f: [['Foco', 'Todos'], ['Soplo', 'Ausente']], n: 'Lub (S1): cierran mitral y tricúspide. Dub (S2): cierran aórtica y pulmonar. El silencio corto es la sístole; el largo, la diástole.' },
    ea: { env: t => t > .13 && t < .39 ? .75 * Math.sin(Math.PI * (t - .13) / .26) : 0, hz: 260, t: 'Estenosis aórtica', f: [['Foco', '2.º espacio derecho'], ['Irradia', 'Carótidas'], ['Forma', 'Rombo sistólico']], n: 'La sangre pasa a presión por una puerta estrecha: sube y baja como un rombo. Síncope, angina o disnea con este soplo indican gravedad. El pico tardío y el pulso débil y lento también.' },
    im: { env: t => t > .10 && t < .43 ? .5 : 0, hz: 420, t: 'Insuficiencia mitral', f: [['Foco', 'Ápex'], ['Irradia', 'Axila'], ['Forma', 'Meseta holosistólica']], n: 'La sangre se devuelve a la aurícula toda la sístole, siempre igual. Aumenta al empuñar las manos. Si aparece de golpe tras un infarto, piensa en rotura de músculo papilar.' },
    ia: { env: t => t > .44 && t < .85 ? .5 * Math.pow(1 - (t - .44) / .41, 1.1) : 0, hz: 520, t: 'Insuficiencia aórtica', f: [['Foco', 'Borde esternal izquierdo'], ['Posición', 'Sentado, inclinado, en espiración'], ['Forma', 'Diastólico decreciente']], n: 'La aorta gotea hacia el ventrículo apenas cierra: fuerte al inicio y se apaga. Presión de pulso amplia y pulso saltón si es crónica. La aguda (disección, endocarditis) puede sonar poco y ser gravísima.' },
    em: { env: t => t > .50 && t < 1 ? (t < .72 ? .38 * (1 - (t - .50) / .30) : t > .88 ? .12 + 2.6 * (t - .88) : .10) : 0, clic: .50, hz: 110, t: 'Estenosis mitral', f: [['Foco', 'Ápex, con la campana'], ['Posición', 'Decúbito lateral izquierdo'], ['Forma', 'Chasquido y retumbo']], n: 'Chasquido de apertura y luego un retumbo grave, con refuerzo antes de S1 si hay ritmo sinusal. Cuanto más cerca esté el chasquido de S2, más grave. Causa clásica: fiebre reumática.' },
    ductus: { env: t => .22 + .5 * Math.exp(-Math.pow((t - .40) / .16, 2)), hz: 300, t: 'Ductus arterioso persistente', f: [['Foco', 'Infraclavicular izquierdo'], ['Forma', 'Continuo, en maquinaria']], n: 'La aorta siempre tiene más presión que la pulmonar, así que el paso nunca se detiene: suena en sístole y diástole, con máximo cerca de S2. Pulsos saltones en el lactante.' }
  };
  /* Envolvente completa (ruidos + soplo): la usan el dibujo y el audio */
  const fono = (id, t) => {
    const s = SOPLOS[id];
    return { s1: Math.exp(-Math.pow((t - .10) / .016, 2)), s2: .85 * Math.exp(-Math.pow((t - .42) / .012, 2)), clic: s.clic ? .5 * Math.exp(-Math.pow((t - s.clic) / .007, 2)) : 0, soplo: s.env(t) };
  };

  /* ---------- Hemorragia (ATLS 10) ---------- */
  const CLASES = [
    { max: 15, n: 'Clase I', fc: 'Normal', pa: 'Normal', pp: 'Normal', or: 'Normal', sg: 'Normal', be: '0 a −2', dur: .85, tx: 'El cuerpo lo esconde. Suele bastar con vigilar y reponer si hace falta.' },
    { max: 31, n: 'Clase II', fc: 'Normal o ↑', pa: 'Normal', pp: '↓', or: 'Normal', sg: 'Normal', be: '−2 a −6', dur: .6, tx: '<b>La presión sistólica todavía engaña.</b> Los vasos se cierran, sube la diastólica y se estrecha la presión de pulso: esa es la pista temprana.' },
    { max: 41, n: 'Clase III', fc: '↑', pa: 'Normal o ↓', pp: '↓', or: '↓', sg: '↓', be: '−6 a −10', dur: .45, tx: 'Se agota la compensación: hipotensión, poca orina y confusión. Necesita sangre y control del sangrado, no litros de cristaloide.' },
    { max: 101, n: 'Clase IV', fc: '↑↑', pa: '↓↓', pp: '↓↓', or: '↓↓', sg: '↓↓', be: '−10 o menos', dur: .34, tx: 'Riesgo inmediato de muerte: transfusión masiva y detener la fuente ya. Una bradicardia aquí es preterminal.' }
  ];
  const claseH = (p) => CLASES.find(c => p < c.max);

  /* ---------- Circulación fetal ---------- */
  const FETAL = [
    { t: 'En el útero', f: [['Oxígeno', 'Llega de la placenta'], ['Resistencia pulmonar', 'Alta'], ['Atajos abiertos', '3']], n: 'El pulmón está lleno de líquido y casi nadie entra. La sangre usa tres atajos: <b>ductus venoso</b> (esquiva el hígado), <b>foramen oval</b> (aurícula derecha a izquierda) y <b>ductus arterioso</b> (pulmonar a aorta).' },
    { t: 'Primera respiración', f: [['Resistencia pulmonar', '↓↓'], ['Flujo pulmonar', '↑↑'], ['PaO₂', '↑']], n: 'Entra aire, sale líquido y el oxígeno dilata los vasos del pulmón. Por fin la pulmonar se llena. Por eso <b>ventilar</b> es lo más importante en la reanimación neonatal.' },
    { t: 'Se pinza el cordón', f: [['Resistencia sistémica', '↑'], ['Presión AI > AD', 'Cierra el foramen oval']], n: 'Desaparece la placenta, que era un circuito de baja resistencia. Sube la presión izquierda y empuja la tapa del foramen oval: se cierra como una puerta.' },
    { t: 'Horas y días después', f: [['Cierre funcional del ductus', '≈ 12–48 h'], ['Cierre anatómico', '≈ 2–3 semanas']], n: 'Más oxígeno y menos prostaglandinas cierran el ductus. <b>Si la cardiopatía depende de él, el bebé se deteriora justo entonces</b>: choque o cianosis en los primeros días obliga a pensar en alprostadil (PGE₁) y remitir.' }
  ];

  /* ---------- Ciclo menstrual ---------- */
  const HORM = {
    fsh: d => .22 + gauss(d, 3, 3, .16) + gauss(d, 14, .9, .34) + gauss(d, 28, 2, .1),
    lh: d => .14 + gauss(d, 14, .8, .80),
    e2: d => .08 + gauss(d, 12.6, 2.3, .66) + gauss(d, 21.5, 3.2, .36),
    p4: d => .04 + gauss(d, 21.5, 3.1, .78),
    endo: d => d < 5 ? 1 - .16 * d : .2 + .8 * clamp((d - 5) / 15)
  };
  const faseCiclo = (d) => d <= 5 ? 0 : d < 13 ? 1 : d <= 15 ? 2 : 3;
  const CICLO = [
    { t: 'Menstruación', n: 'Cayó la progesterona y el endometrio se desprende. La FSH sube un poco y recluta folículos nuevos.' },
    { t: 'Fase folicular', n: 'Un folículo domina y produce estradiol, que engruesa el endometrio. Al principio el estradiol frena la FSH y la LH.' },
    { t: 'Ovulación', n: '<b>El freno se vuelve acelerador:</b> el estradiol alto y sostenido dispara el pico de LH. El óvulo sale unas 36 horas después de que empieza a subir la LH.' },
    { t: 'Fase lútea', n: 'El cuerpo lúteo produce progesterona y prepara el endometrio. Dura unos 14 días y es la parte más constante: un ciclo largo suele alargar la fase folicular. Sin embarazo, el cuerpo lúteo muere y todo vuelve a empezar.' }
  ];

  /* ---------- Potencial de acción ---------- */
  const PA = {
    ninguno: { t: 'Sin fármaco', v: 'Fase 0 entra Na⁺, fase 1 sale K⁺, <b>fase 2 entra Ca²⁺ y hay contracción</b>, fase 3 sale K⁺, fase 4 reposo.', no: 'Aquí la fase 0 depende del <b>Ca²⁺</b>, no del Na⁺. La fase 4 sube sola: por eso el nodo marca el ritmo.' },
    I: { t: 'Clase I · bloquea Na⁺', v: 'La fase 0 se inclina y el impulso viaja más lento. La flecainida (IC) ensancha el QRS; la lidocaína (IB) casi no lo cambia a frecuencia normal. Evita la flecainida si hay cardiopatía isquémica o estructural.', no: 'Casi no cambia el nodo, porque su fase 0 no usa sodio.' },
    II: { t: 'Clase II · betabloqueador', v: 'Poco cambio en la forma; reduce los disparos por catecolaminas.', no: 'La fase 4 sube más despacio: baja la frecuencia y el PR se alarga.' },
    III: { t: 'Clase III · bloquea K⁺', v: 'La fase 3 tarda más: <b>se alarga el QT</b> (sotalol, amiodarona). Vigila torsades de pointes; corrige K⁺ y Mg²⁺.', no: 'Repolariza más lento. La amiodarona, además, frena el nodo porque tiene efecto de las cuatro clases.' },
    IV: { t: 'Clase IV · bloquea Ca²⁺', v: 'La meseta se acorta y baja la fuerza de contracción (verapamilo, diltiazem). Evítalos en falla cardíaca con fracción de eyección reducida.', no: 'La fase 0 sube más lenta: conduce menos el nodo AV y el PR se alarga.' }
  };
  const paV = (f) => {
    const w0 = f === 'I' ? 22 : 5, fin = f === 'III' ? 305 : f === 'IV' ? 215 : 250, mes = f === 'IV' ? 92 : 80;
    return `M30 185 H80 L${80 + w0} 45 L${92 + w0} 68 C130 70 ${fin - 70} ${mes - 8} ${fin - 45} ${mes + 14} C${fin - 25} 125 ${fin - 15} 185 ${fin + 15} 185 H370`;
  };
  const paN = (f) => {
    const a = f === 'II' ? 55 : 0, b = f === 'IV' ? 34 : 14, r = f === 'III' ? 40 : 0, u = 130 + a, fin = u + b + 85 + r;
    return `M30 170 L${u} 130 C${u + b * .5} 110 ${u + b} 62 ${u + b + 14} 60 C${u + b + 45 + r} 62 ${u + b + 50 + r} 172 ${fin} 172 L370 ${(172 - (370 - fin) * (f === 'II' ? .26 : .4)).toFixed(1)}`;
  };

  window.ESTUDIO_LECCIONES = [
    {
      id: 'potasio-ecg', area: 'interna', icono: 'fa-bolt', titulo: 'Potasio y ECG', gancho: 'Sube el potasio y mira cómo se deforma el latido',
      fuente: 'AHA, reanimación en situaciones especiales; UK Kidney Association, guía de hiperpotasemia',
      controles: [{ k: 'k', label: 'Potasio sérico', min: 2, max: 9, step: .1, val: 4, u: 'mEq/L', d: 1 }],
      presets: [['Normal', { k: 4 }], ['Bajo 2,4', { k: 2.4 }], ['6,3', { k: 6.3 }], ['7,4', { k: 7.4 }], ['Casi en paro', { k: 9 }]],
      dibuja: s => rejilla(10, 190) +
        monitor(`<path class="lec-ecg" d="${curva(x => 125 - ecgK(s.k, (x / 150 * .9) % .9), 0, 560, 900)}"/>`, 150, 2.2) +
        txt(200, 216, s.k < 3.5 ? 'T plana · onda U · ST deprimido' : s.k <= 5.5 ? 'P, QRS y T normales' : s.k < 6.5 ? 'T picuda y estrecha' : s.k < 8 ? 'P se aplana · QRS se ensancha' : 'Onda sinusoidal', 'lec-cap'),
      lee: s => ({
        t: s.k < 2.5 ? 'Hipopotasemia grave' : s.k < 3.5 ? 'Hipopotasemia' : s.k <= 5 ? 'Potasio normal' : s.k < 5.5 ? 'Potasio en el límite alto' : s.k < 6 ? 'Hiperpotasemia leve' : s.k < 6.5 ? 'Hiperpotasemia moderada' : 'Hiperpotasemia grave',
        f: [['Potencial de equilibrio del K⁺', coma(61.5 * Math.log10(s.k / 140), 0) + ' mV'], ['Riesgo', s.k < 2.5 || s.k >= 6.5 ? 'Arritmia letal' : s.k < 3.5 || s.k > 5.5 ? 'Arritmia' : 'Bajo']],
        n: s.k < 3.5 ? 'Repolarizar cuesta más: la T se aplana y asoma la onda U. Corrige también el magnesio: si está bajo, el potasio no termina de subir.'
          : s.k <= 5.5 ? 'El gradiente entre la célula y la sangre mantiene el reposo estable. Mueve el deslizador.'
            : s.k < 6.5 ? 'Repolariza más rápido y la T se vuelve una carpa. Un ECG normal no descarta hiperpotasemia.'
              : '<b>La célula queda medio despolarizada y el sodio ya no entra bien:</b> la P desaparece y el QRS se ensancha. Orden de manejo: calcio IV (protege la membrana, no baja el potasio), insulina con glucosa ± salbutamol (lo mete a la célula) y eliminarlo (diálisis u otros). Un ECG normal no descarta hiperpotasemia grave.'
      }),
      quiz: [
        ['Paciente en diálisis, K⁺ 7,6 y QRS ancho. ¿Qué va primero?', ['Calcio IV', 'Insulina con glucosa', 'Salbutamol nebulizado', 'Furosemida'], 'El calcio estabiliza la membrana en minutos. No baja el potasio: insulina y salbutamol lo redistribuyen después.'],
        ['Repones potasio y no sube. ¿Qué buscas?', ['Magnesio bajo', 'Calcio alto', 'Sodio bajo', 'Fósforo alto'], 'Sin magnesio el riñón sigue perdiendo potasio.'],
        ['¿Cuál suele ser el primer cambio de la hiperpotasemia en el ECG?', ['T picuda', 'Onda sinusoidal', 'Pérdida de la P', 'Onda U'], 'Suele empezar por la T, pero el orden no siempre se cumple y el ECG puede ser normal.']
      ]
    },
    {
      id: 'acido-base', area: 'interna', icono: 'fa-scale-balanced', titulo: 'La balanza ácido-base', gancho: 'Pulmón contra riñón: equilibra el pH con tus manos',
      fuente: 'Henderson-Hasselbalch; compensaciones iguales a las del módulo Gases Arteriales',
      controles: [{ k: 'co2', label: 'PaCO₂ (pulmón)', min: 15, max: 90, step: 1, val: 40, u: 'mmHg' }, { k: 'hco3', label: 'HCO₃⁻ (riñón)', min: 5, max: 45, step: 1, val: 24, u: 'mEq/L' }],
      presets: [['Normal', { co2: 40, hco3: 24 }], ['Cetoacidosis', { co2: 20, hco3: 8 }], ['EPOC crónico', { co2: 60, hco3: 32 }], ['Vómito', { co2: 48, hco3: 36 }], ['Hiperventila', { co2: 25, hco3: 22 }], ['Paro', { co2: 70, hco3: 14 }]],
      dibuja: s => {
        const pH = pHde(s.co2, s.hco3), ang = clamp((pH - 7.4) * -55, -20, 20), a = 16 + s.hco3 * .75, b = 16 + s.co2 * .38, x = 200 + clamp((pH - 7.4) / .5, -1, 1) * 165;
        return `<path class="lec-eje" d="M200 150 L180 178 H220Z"/><circle cx="200" cy="150" r="5" class="lec-f-teal"/>
          <g class="lec-giro" style="transform:rotate(${ang}deg);transform-origin:200px 150px">
            <path class="lec-viga" d="M60 150H340"/>
            <rect x="${100 - a / 2}" y="${148 - a}" width="${a}" height="${a}" rx="6" class="lec-f-azul"/>${txt(100, 152 - a / 2, 'HCO₃⁻', 'lec-chico')}
            <circle cx="300" cy="${148 - b / 2}" r="${b / 2}" class="lec-f-rojo"/>${txt(300, 152 - b / 2, 'CO₂', 'lec-chico')}
          </g>${txt(60, 20, 'Riñón · días', 'lec-cap')}${txt(335, 20, 'Pulmón · minutos', 'lec-cap')}
          ${txt(200, 50, 'pH ' + coma(pH, 2), 'lec-grande')}
          <defs><linearGradient id="lec-ph"><stop offset="0" stop-color="#e11d48"/><stop offset=".4" stop-color="#f59e0b"/><stop offset=".5" stop-color="#10b981"/><stop offset=".6" stop-color="#0ea5e9"/><stop offset="1" stop-color="#6366f1"/></linearGradient></defs>
          <rect x="35" y="196" width="330" height="10" rx="5" fill="url(#lec-ph)"/><path d="M${x} 194l-6 -9h12z" class="lec-f-blanco"/>
          ${txt(35, 222, 'Acidemia', 'lec-chico', 'start')}${txt(200, 222, '7,40', 'lec-chico')}${txt(365, 222, 'Alcalemia', 'lec-chico', 'end')}`;
      },
      lee: leeGases,
      quiz: [
        ['Cetoacidosis con HCO₃⁻ 10 y PaCO₂ 38. ¿Qué significa?', ['Le falta compensar: se está agotando o hay acidosis respiratoria', 'Compensa bien', 'Tiene alcalosis respiratoria', 'Es una acidosis crónica'], 'Winter espera 23 ± 2. Una PaCO₂ «normal» aquí es una alarma.'],
        ['¿Qué determina el pH?', ['La razón entre HCO₃⁻ y CO₂', 'Solo el HCO₃⁻', 'Solo la PaCO₂', 'El exceso de base aislado'], 'Con una razón de 20 a 1 el pH es 7,40, aunque ambos valores estén alterados.'],
        ['EPOC estable, pH 7,35, PaCO₂ 60 y HCO₃⁻ 32. ¿Qué es?', ['Acidosis respiratoria crónica compensada', 'Gases normales', 'Acidosis respiratoria aguda', 'Acidosis metabólica'], 'El riñón tuvo días para guardar bicarbonato. Si fuera aguda, el HCO₃⁻ estaría cerca de 26.']
      ]
    },
    {
      id: 'bloqueos-av', area: 'interna', icono: 'fa-heart-pulse', titulo: 'Bloqueos AV en movimiento', gancho: 'Sigue cada impulso y mira cuál no pasa la puerta',
      fuente: 'ACC/AHA/HRS 2018, bradicardia y trastornos de la conducción',
      controles: [{ k: 'b', label: 'Ritmo', val: 'normal', ops: [['normal', 'Sinusal'], ['g1', '1.er grado'], ['m1', 'Mobitz I'], ['m2', 'Mobitz II'], ['g3', '3.er grado']] }],
      dibuja: s => {
        const B = BAV[s.b], E = 100, W = B.T * E, an = B.ancho ? .024 : .011;
        const vs = B.v || B.p.filter(p => p[1]).map(p => p[0] + .05 + p[1]);
        const ecg = t => {
          let y = 0;
          for (const d of [-B.T, 0, B.T]) {
            for (const p of B.p) y += gauss(t - d, p[0] + .08, .025, 9);
            for (const v of vs) y += gauss(t - d, v, an, 45) + gauss(t - d, v + 3 * an, an, -13) + gauss(t - d, v + .28, .045, 11);
          }
          return y;
        };
        let g = `<path class="lec-ecg" d="${curva(x => 78 - ecg((x / E) % B.T), 0, 400 + W, 1500)}"/>`;
        for (let r = 0; r * W < 400 + W; r++) {
          for (const p of B.p) {
            const x = r * W + (p[0] + .05) * E;
            g += `<path class="lec-lad a" d="M${x} 132l4 22"/>` + (p[1] ? `<path class="lec-lad n" d="M${x + 4} 154L${x + p[1] * E} 182"/>` : `<path class="lec-lad x" d="M${x + 4} 154l8 12m-5 0h10"/>`);
          }
          for (const v of vs) g += `<path class="lec-lad v" d="M${r * W + v * E} 182l4 22"/>`;
        }
        return rejilla(10, 110) + monitor(g, W, B.T * 1.6) +
          '<rect x="0" y="126" width="62" height="84" class="lec-tapa"/>' + txt(5, 147, 'Aurícula', 'lec-chico', 'start') + txt(5, 172, 'Nodo AV', 'lec-chico', 'start') + txt(5, 197, 'Ventríc.', 'lec-chico', 'start') +
          '<path class="lec-grid" d="M0 154H400M0 182H400"/>' + txt(200, 224, 'Escalera: cada línea es un impulso que baja', 'lec-chico');
      },
      lee: s => BAV[s.b],
      quiz: [
        ['El PR se alarga latido a latido hasta que una P no conduce.', ['Mobitz I', 'Mobitz II', 'Primer grado', 'Tercer grado'], 'Es el fenómeno de Wenckebach; casi siempre está en el nodo AV.'],
        ['¿Cuál se bloquea sin avisar y puede pasar a bloqueo completo?', ['Mobitz II', 'Mobitz I', 'Primer grado', 'Arritmia sinusal'], 'El PR no cambia antes de fallar y la lesión suele ser infranodal.'],
        ['P a 80 por minuto, QRS a 32 por minuto y sin relación. Hipotenso. ¿Qué haces?', ['Marcapasos transcutáneo o infusión cronotrópica', 'Verapamilo', 'Observar 24 horas', 'Adenosina'], 'Es un bloqueo completo inestable. Puedes probar atropina si no retrasa el marcapasos.']
      ]
    },
    {
      id: 'circulacion-fetal', area: 'pediatria', icono: 'fa-baby', titulo: 'Del útero al primer llanto', gancho: 'Tres atajos que se cierran al nacer',
      fuente: 'StatPearls: Fetal Circulation y Patent Ductus Arteriosus; AHA/AAP, reanimación neonatal',
      controles: [{ k: 'p', label: 'Momento', val: 0, ops: [[0, '1 · Útero'], [1, '2 · Respira'], [2, '3 · Pinzamiento'], [3, '4 · Días después']] }],
      dibuja: s => {
        const p = s.p, dv = p < 2, fo = p < 2, da = p < 3;
        const caja = (x, y, w, h, t, c = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" class="lec-caja ${c}"/>${txt(x + w / 2, y + h / 2 + 4, t, 'lec-chico')}`;
        const flujo = (d, c, on = true) => `<path class="lec-tubo" d="${d}"/>` + (on ? `<path class="lec-flujo ${c}" d="${d}"/>` : '');
        const atajo = (x, y, t, on) => `<g class="lec-atajo ${on ? '' : 'off'}"><circle cx="${x}" cy="${y}" r="9"/>${txt(x, y + 4, on ? t : '✕', 'lec-chico')}</g>`;
        return flujo('M70 185 C110 185 100 92 150 92', 'o2', dv) + flujo('M170 110 V132', p ? 'azul' : 'mix') + flujo('M250 110 V132', p ? 'o2' : 'mix') +
          flujo('M185 92 H235', 'o2', fo) + flujo('M142 149 C112 149 118 34 225 34', p ? 'azul' : 'mix') + flujo('M290 34 C315 40 315 92 278 92', 'o2', p > 0) +
          flujo('M278 150 C330 150 345 150 345 185', p ? 'o2' : 'mix') + flujo('M154 59 C175 4 345 -10 345 150', 'mix', da) + (p < 2 ? flujo('M320 196 H88', 'azul') : '') +
          caja(22, 172, 76, 34, p < 2 ? 'Placenta' : 'Sin placenta', p < 2 ? 'roja' : 'off') + caja(138, 76, 54, 34, 'AD') + caja(228, 76, 54, 34, 'AI') + caja(138, 132, 54, 34, 'VD') + caja(228, 132, 54, 34, 'VI') +
          `<g class="${p ? 'lec-respira' : ''}">${caja(222, 18, 72, 32, 'Pulmón', p ? 'roja' : 'off')}</g>` + caja(318, 178, 60, 34, 'Aorta') +
          atajo(101, 152, '1', dv) + atajo(210, 92, '2', fo) + atajo(334, 72, '3', da) +
          txt(6, 18, '1 Ductus venoso', 'lec-chico', 'start') + txt(6, 34, '2 Foramen oval', 'lec-chico', 'start') + txt(6, 50, '3 Ductus arterioso', 'lec-chico', 'start');
      },
      lee: s => FETAL[s.p],
      quiz: [
        ['Neonato de 3 días que estaba bien y llega en choque, con pulsos femorales débiles. ¿Qué cardiopatía piensas?', ['Una dependiente del ductus, como coartación crítica', 'Comunicación interauricular', 'Soplo inocente', 'Ductus persistente aislado'], 'Al cerrarse el ductus se corta el flujo sistémico. Maneja también como sepsis mientras aclaras; el alprostadil reabre el ductus.'],
        ['¿Qué hace bajar la resistencia pulmonar al nacer?', ['La ventilación y el oxígeno', 'El pinzamiento del cordón', 'Las prostaglandinas de la placenta', 'El cierre del ductus venoso'], 'Airear el pulmón es el interruptor de toda la transición.'],
        ['¿Por qué se cierra el foramen oval?', ['La presión de la aurícula izquierda supera a la derecha', 'Bajan las prostaglandinas', 'Sube la presión pulmonar', 'Se contrae su músculo'], 'Regresa más sangre del pulmón y la tapa se aplica contra el tabique.']
      ]
    },
    {
      id: 'choque-hemorragico', area: 'cirugia', icono: 'fa-droplet', titulo: 'Choque hemorrágico', gancho: 'Vacía el tanque y descubre cuándo miente la presión',
      fuente: 'ATLS, 10.ª edición (clases de hemorragia)',
      controles: [{ k: 'p', label: 'Volemia perdida', min: 0, max: 50, step: 1, val: 5, u: '%' }, { k: 'kg', label: 'Peso del adulto', min: 40, max: 110, step: 5, val: 70, u: 'kg' }],
      presets: [['Donar sangre', { p: 9 }], ['Clase II', { p: 25 }], ['Clase III', { p: 36 }], ['Clase IV', { p: 46 }]],
      auto: 'p',
      dibuja: s => {
        const c = claseH(s.p), y = 35 + 150 * s.p / 60;
        const barra = (i, t, v) => {
          const m = /Normal o/.test(v) ? .5 : (v.match(/[↑↓]/g) || []).length, y0 = 52 + i * 27;
          return txt(215, y0 + 10, t, 'lec-chico', 'start') + `<rect x="300" y="${y0}" width="85" height="13" rx="6" class="lec-tubo-f"/><rect x="300" y="${y0}" width="${/↑/.test(v) ? 50 + 17 * m : 50 - 20 * m}" height="13" rx="6" class="${m ? (m > .5 ? 'lec-f-rojo' : 'lec-f-ambar') : 'lec-f-verde'}"/>`;
        };
        return `<defs><clipPath id="lec-tanque"><rect x="30" y="30" width="80" height="158" rx="16"/></clipPath></defs>
          <g clip-path="url(#lec-tanque)"><rect x="30" y="30" width="80" height="158" class="lec-tubo-f"/><path class="lec-ola lec-f-sangre" d="M-50 ${y} q10 -7 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 V200 H-50Z"/></g>
          <rect x="30" y="30" width="80" height="158" rx="16" class="lec-borde"/>` +
          (s.p > 0 ? `<circle cx="70" cy="196" r="4" class="lec-gota lec-f-sangre" style="--d:${(1.6 - s.p / 45).toFixed(2)}s"/>` : '') +
          [15, 30, 40].map(m => `<path class="lec-marca" d="M110 ${35 + 150 * m / 60}h8"/>${txt(122, 39 + 150 * m / 60, m + ' %', 'lec-chico', 'start')}`).join('') +
          `<path class="lec-late lec-f-rojo" style="--d:${c.dur}s;transform-origin:182px 45px" d="M182 64 C150 42 164 24 182 38 C200 24 214 42 182 64Z"/>` +
          txt(300, 32, c.n, 'lec-grande') + barra(0, 'Frecuencia', c.fc) + barra(1, 'P. sistólica', c.pa) + barra(2, 'P. de pulso', c.pp) + barra(3, 'Orina', c.or) + barra(4, 'Conciencia', c.sg);
      },
      lee: s => { const c = claseH(s.p); return { t: c.n + ' · ' + s.p + ' % perdido', f: [['Pérdida', '≈ ' + Math.round(s.kg * 70 * s.p / 100 / 10) * 10 + ' mL'], ['Presión sistólica', c.pa], ['Presión de pulso', c.pp], ['Déficit de base', c.be + ' mEq/L']], n: c.tx + ' Las clases orientan; un joven, un anciano o quien toma betabloqueador puede no seguirlas.' }; },
      quiz: [
        ['Trauma, FC 112, PA 118/94, pálido. ¿Qué te alerta?', ['La presión de pulso estrecha', 'La sistólica normal: está estable', 'La diastólica alta: es hipertenso', 'Nada, es dolor'], 'La diferencia es solo 24 mmHg: hay vasoconstricción. Puede ser una clase II.'],
        ['¿Desde qué clase es esperable que caiga la presión sistólica?', ['Clase III', 'Clase I', 'Clase II', 'Solo en paro'], 'Suele caer tras perder más del 30 % de la volemia. Esperar la hipotensión es llegar tarde.'],
        ['Hipotenso, sangra por una pelvis inestable. ¿Cuál es la prioridad?', ['Controlar el sangrado y transfundir temprano', 'Tres litros de cristaloide', 'Noradrenalina y esperar', 'Tomografía antes de todo'], 'El cristaloide en exceso diluye los factores y enfría. Faja pélvica, sangre y control de la fuente.']
      ]
    },
    {
      id: 'ciclo-menstrual', area: 'gineco', icono: 'fa-calendar-days', titulo: 'Ciclo menstrual', gancho: 'Recorre los 28 días y mira quién da las órdenes',
      fuente: 'FIGO, sangrado uterino; StatPearls: Physiology, Menstrual Cycle. Curvas ilustrativas de un ciclo de 28 días',
      controles: [{ k: 'd', label: 'Día del ciclo', min: 1, max: 28, step: 1, val: 1, u: '' }],
      presets: [['Menstruación', { d: 2 }], ['Folicular', { d: 9 }], ['Ovulación', { d: 14 }], ['Lútea', { d: 22 }]],
      auto: 'd',
      dibuja: s => {
        const X = d => 20 + (d - 1) / 27 * 360, Y = v => 118 - v * 92, linea = (k, c) => `<path class="lec-linea ${c}" d="${curva(x => Y(HORM[k](1 + (x - 20) / 360 * 27)), 20, 380)}"/><circle cx="${X(s.d)}" cy="${Y(HORM[k](s.d))}" r="4" class="lec-punto ${c}"/>`;
        const f = faseCiclo(s.d), fx = X(s.d), r = f === 3 ? 12 - clamp((s.d - 24) / 4) * 7 : 3 + clamp((s.d - 2) / 12) * 10;
        const leyenda = [['FSH', 'azul', 28], ['LH', 'ambar', 95], ['Estradiol', 'rosa', 160], ['Progesterona', 'verde', 265]].map(l => `<circle cx="${l[2]}" cy="12" r="4" class="lec-punto ${l[1]}"/>${txt(l[2] + 8, 16, l[0], 'lec-chico', 'start')}`).join('');
        return leyenda + linea('fsh', 'azul') + linea('lh', 'ambar') + linea('e2', 'rosa') + linea('p4', 'verde') +
          `<path class="lec-cursor" d="M${fx} 22V210"/><path class="lec-endo" d="${curva(x => 210 - 38 * HORM.endo(1 + (x - 20) / 360 * 27), 20, 380)} L380 210 L20 210Z"/>` +
          `<circle cx="${fx}" cy="146" r="${r}" class="${f === 3 ? 'lec-f-ambar' : 'lec-f-rosa'} lec-late" style="--d:1.6s;transform-origin:${fx}px 146px"/>` + (f === 2 ? `<circle cx="${fx + 22}" cy="136" r="4" class="lec-f-blanco"/>` : '') +
          txt(20, 224, 'Endometrio', 'lec-chico', 'start') + txt(380, 224, 'Día ' + s.d, 'lec-cap', 'end');
      },
      lee: s => {
        const c = CICLO[faseCiclo(s.d)], m = (k, a) => { const v = HORM[k](s.d); return (v > .5 ? ['Alta', 'Alto'] : v > .25 ? ['Media', 'Medio'] : ['Baja', 'Bajo'])[a]; };
        return { t: 'Día ' + s.d + ' · ' + c.t, f: [['LH', m('lh', 0)], ['Estradiol', m('e2', 1)], ['Progesterona', m('p4', 0)]], n: c.n };
      },
      quiz: [
        ['Ciclos regulares de 35 días. ¿Cuándo ovula, más o menos?', ['Día 21', 'Día 14', 'Día 28', 'Día 7'], 'La fase lútea dura unos 14 días: 35 − 14 = 21.'],
        ['¿Qué dispara el pico de LH?', ['Estradiol alto y sostenido', 'Progesterona baja', 'FSH alta', 'Caída del estradiol'], 'Es el momento en que la retroalimentación pasa de negativa a positiva.'],
        ['Obesidad, ciclos muy largos y sangrado abundante. ¿Qué falta?', ['Progesterona, porque no ovula', 'Estrógeno', 'Prolactina', 'Hormona tiroidea'], 'Sin cuerpo lúteo el endometrio crece sin freno. Descarta embarazo y valora hiperplasia.']
      ]
    },
    {
      id: 'curva-hemoglobina', area: 'fisiologia', icono: 'fa-lungs', titulo: 'La curva de la hemoglobina', gancho: 'Dale fiebre al paciente y mira quién suelta el oxígeno',
      fuente: 'Ecuación de Severinghaus, 1979 (modelo ilustrativo; efecto del 2,3-DPG aproximado)',
      controles: [{ k: 'ph', label: 'pH', min: 7, max: 7.7, step: .05, val: 7.4, u: '', d: 2 }, { k: 'temp', label: 'Temperatura', min: 32, max: 41, step: .5, val: 37, u: '°C', d: 1 }, { k: 'dpg', label: '2,3-DPG', val: 'normal', ops: [['bajo', 'Bajo'], ['normal', 'Normal'], ['alto', 'Alto']] }],
      presets: [['Normal', { ph: 7.4, temp: 37, dpg: 'normal' }], ['Sepsis febril', { ph: 7.2, temp: 39.5, dpg: 'normal' }], ['Hipotermia', { ph: 7.5, temp: 33, dpg: 'normal' }], ['Sangre almacenada', { ph: 7.4, temp: 35, dpg: 'bajo' }]],
      dibuja: s => {
        const p = p50(s), X = v => 35 + v * 2.2, Y = v => 195 - v * 1.6, f = q => curva(x => Y(satO2((x - 35) / 2.2, q)), 35, 255);
        const ven = satO2(40, p), suelta = clamp(Math.round((satO2(100, p) - ven) / 20), 0, 4);
        let o = '';
        for (let i = 0; i < 4; i++) o += `<circle cx="${[-6, 6, -6, 6][i]}" cy="${[-5, -5, 5, 5][i]}" r="3.6" class="lec-f-celeste ${i < suelta ? 'lec-suelta' : ''}"/>`;
        return '<path class="lec-eje" d="M35 30V195H258"/>' + [50, 100].map(v => txt(30, Y(v) + 4, v, 'lec-chico', 'end')).join('') + [40, 100].map(v => `<path class="lec-marca" d="M${X(v)} 195V${Y(100)}"/>${txt(X(v), 208, v, 'lec-chico')}`).join('') +
          txt(145, 224, 'PO₂ (mmHg): 40 tejido · 100 pulmón', 'lec-chico') + txt(8, 18, 'Saturación %', 'lec-chico', 'start') +
          `<path class="lec-linea fant" d="${f(26.8)}"/><path class="lec-linea rojo" d="${f(p)}"/><circle cx="${X(40)}" cy="${Y(ven)}" r="5" class="lec-punto rojo"/><circle cx="${X(p)}" cy="${Y(50)}" r="5" class="lec-punto ambar"/>${txt(X(p) + 10, Y(50) + 4, 'P50', 'lec-chico', 'start')}` +
          `<rect x="285" y="28" width="100" height="42" rx="10" class="lec-caja"/>${txt(335, 22, 'Pulmón', 'lec-chico')}<rect x="285" y="158" width="100" height="42" rx="10" class="lec-caja roja"/>${txt(335, 216, 'Tejido', 'lec-chico')}<path class="lec-marca" d="M335 70V158"/><g class="lec-viaja"><circle cx="335" cy="0" r="15" class="lec-f-rojo"/><g transform="translate(335 0)">${o}</g></g>`;
      },
      lee: s => {
        const p = p50(s), a = satO2(100, p), v = satO2(40, p), d = p - 26.8;
        return { t: d > 1 ? 'Curva a la derecha: suelta más' : d < -1 ? 'Curva a la izquierda: retiene' : 'Curva en su sitio', f: [['P50', coma(p, 0) + ' mmHg'], ['SatO₂ con PO₂ 100', coma(a, 0) + ' %'], ['SatO₂ con PO₂ 40', coma(v, 0) + ' %'], ['Entrega', coma(a - v, 0) + ' puntos']], n: d > 1 ? '<b>Derecha = deja el oxígeno en el tejido.</b> El músculo que trabaja está caliente, ácido y con CO₂: justo quien más lo necesita. El costo es cargar algo menos en el pulmón.' : d < -1 ? '<b>Izquierda = se aferra.</b> La saturación se ve preciosa y el tejido pasa hambre. Ocurre con frío, alcalosis, poco 2,3-DPG, hemoglobina fetal y monóxido de carbono.' : 'En reposo la hemoglobina entrega cerca de una cuarta parte de su oxígeno. Por debajo de una PO₂ de 60 la curva cae en picada.' };
      },
      quiz: [
        ['¿Qué desvía la curva a la derecha?', ['Fiebre, acidosis y más 2,3-DPG', 'Hipotermia', 'Alcalosis', 'Monóxido de carbono'], 'Todo lo que indica un tejido trabajando facilita soltar oxígeno.'],
        ['Intoxicación por monóxido con SpO₂ 99 %. ¿Por qué no te fías?', ['El pulsioxímetro común confunde la carboxihemoglobina con oxihemoglobina', 'Porque la PaO₂ estará baja', 'Porque hay anemia', 'Porque la curva va a la derecha'], 'Hay que medir carboxihemoglobina con cooximetría y dar oxígeno al 100 %.'],
        ['¿Por qué una SpO₂ de 90 % es un punto crítico?', ['Equivale a una PaO₂ cercana a 60 y desde ahí la curva cae rápido', 'Porque es la P50', 'Porque equivale a PaO₂ 90', 'Porque el sensor deja de leer'], 'Por debajo, pequeñas caídas de PaO₂ son grandes caídas de saturación.']
      ]
    },
    {
      id: 'potencial-accion', area: 'fisiologia', icono: 'fa-wave-square', titulo: 'Potencial de acción y antiarrítmicos', gancho: 'Elige una clase y mira qué fase tuerce',
      fuente: 'Clasificación de Vaughan Williams; StatPearls: Antiarrhythmic Medications. Trazos ilustrativos',
      controles: [{ k: 'c', label: 'Célula', val: 'v', ops: [['v', 'Ventrículo'], ['n', 'Nodo']] }, { k: 'f', label: 'Fármaco', val: 'ninguno', ops: [['ninguno', 'Ninguno'], ['I', 'Clase I'], ['II', 'Clase II'], ['III', 'Clase III'], ['IV', 'Clase IV']] }],
      dibuja: s => {
        const f = s.c === 'v' ? paV : paN, d = f(s.f), fases = s.c === 'v' ? [['4', 50, 178], ['0', 70, 110], ['1', 108, 48], ['2', 165, 62], ['3', 262, 130], ['4', 345, 178]] : [['4', 75, 140], ['0', 125, 95], ['3', 222, 110], ['4', 335, 112]];
        return rejilla(10, 210) + `<path class="lec-linea fant" d="${f('ninguno')}"/><path class="lec-linea rosa" d="${d}"/><circle r="6" class="lec-f-blanco"><animateMotion dur="3.2s" repeatCount="indefinite" path="${d}"/></circle>` +
          fases.map(q => txt(q[1], q[2], q[0], 'lec-cap')).join('') + (s.c === 'v' ? txt(6, 48, '+20 mV', 'lec-chico', 'start') + txt(6, 202, '−90 mV', 'lec-chico', 'start') : txt(6, 190, '−60 mV', 'lec-chico', 'start')) + txt(390, 224, 'Punteado: sin fármaco', 'lec-chico', 'end');
      },
      lee: s => ({ t: PA[s.f].t, f: [['Célula', s.c === 'v' ? 'Ventricular' : 'Nodo sinusal y AV'], ['En el ECG', { ninguno: 'Normal', I: 'QRS ancho (IC)', II: 'FC ↓, PR ↑', III: 'QT ↑', IV: 'FC ↓, PR ↑' }[s.f]]], n: s.c === 'v' ? PA[s.f].v : PA[s.f].no }),
      quiz: [
        ['¿Qué ion hace subir la fase 0 en el nodo AV?', ['Calcio', 'Sodio', 'Potasio', 'Cloro'], 'Por eso verapamilo y diltiazem frenan el nodo.'],
        ['Inicias sotalol. ¿Qué mides en el ECG?', ['QT', 'Onda P', 'Amplitud del QRS', 'Eje'], 'Alargar la fase 3 alarga el QT y predispone a torsades de pointes.'],
        ['FA con preexcitación (WPW), QRS irregular y ancho. ¿Qué evitas?', ['Verapamilo', 'Cardioversión eléctrica', 'Procainamida', 'Monitorizar'], 'Frenar el nodo puede favorecer la vía accesoria y terminar en fibrilación ventricular.']
      ]
    },
    {
      id: 'nefrona-diureticos', area: 'farmaco', icono: 'fa-filter', titulo: 'Diuréticos en la nefrona', gancho: 'Cierra una bomba y sigue al sodio hasta la orina',
      fuente: 'StatPearls: Therapeutic Uses of Diuretic Agents. Porcentajes aproximados',
      controles: [{ k: 'f', label: 'Diurético', val: 'ninguno', ops: [['ninguno', 'Ninguno'], ['acetazolamida', 'Acetazolamida'], ['isglt2', 'iSGLT2'], ['furosemida', 'Furosemida'], ['tiazida', 'Tiazida'], ['espironolactona', 'Espironolactona']] }],
      dibuja: s => {
        const b = DIU[s.f].seg, n = { ninguno: 0, acetazolamida: 3, isglt2: 3, furosemida: 10, tiazida: 5, espironolactona: 3 }[s.f];
        return `<path class="lec-nefro" d="${NEFRONA}"/><circle cx="26" cy="45" r="17" class="lec-f-sangre lec-late" style="--d:.9s;transform-origin:26px 45px"/>` +
          SEGMENTOS.map((g, i) => `<path class="lec-seg ${b === i ? 'bloq' : ''}" d="${g[0]}"/>${txt(g[1], g[2], g[3], b === i ? 'lec-cap rojo' : 'lec-chico')}${txt(g[5], g[6], b === i ? '✕ frenado' : '~' + g[4] + ' %', 'lec-chico')}`).join('') +
          ['M30 45 H95 L108 12', 'M30 45 H95 C120 45 120 45 120 70 V175 C120 205 165 205 165 175 V110 L195 95', 'M205 45 H262 L285 12'].map((d, i) => particulas(d, [7, 4, 2][i] - (b === i ? [2, 4, 2][i] : 0), [3, 5, 2.6][i], 'lec-na')).join('') +
          particulas(NEFRONA, n, 6, 'lec-na fuera', 3.6) + txt(8, 205, '● Recuperado', 'lec-chico na', 'start') + txt(8, 221, '● A la orina', 'lec-chico fuera', 'start') + txt(340, 218, 'Orina', 'lec-chico');
      },
      lee: s => DIU[s.f],
      quiz: [
        ['Cálculos de calcio con calcio urinario alto. ¿Qué diurético ayuda?', ['Tiazida', 'Furosemida', 'Acetazolamida', 'Espironolactona'], 'La tiazida aumenta la reabsorción de calcio. El asa lo pierde.'],
        ['Toma enalapril y espironolactona, con TFG 28. ¿Qué vigilas primero?', ['Potasio alto', 'Potasio bajo', 'Calcio bajo', 'Alcalosis'], 'Las tres cosas suben el potasio.'],
        ['¿Por qué la acetazolamida es un diurético débil?', ['El asa recupera después el sodio que se escapó', 'No llega al riñón', 'Solo actúa en el colector', 'Bloquea el 5 % del sodio'], 'Actúa donde más sodio se mueve, pero deja segmentos potentes por delante.']
      ]
    },
    {
      id: 'coagulacion', area: 'farmaco', icono: 'fa-link', titulo: 'Coagulación y anticoagulantes', gancho: 'Corta un eslabón y predice el TP y el TTPa',
      fuente: 'ACC 2020, sangrado en pacientes anticoagulados; StatPearls: Coagulation Pathways. Cascada simplificada',
      controles: [{ k: 'f', label: 'Qué la frena', val: 'ninguno', ops: [['ninguno', 'Nada'], ['warfarina', 'Warfarina'], ['heparina', 'Heparina'], ['enoxaparina', 'Enoxaparina'], ['xaban', 'Anti-Xa oral'], ['dabigatran', 'Dabigatrán'], ['hemofilia', 'Hemofilia A']] }],
      dibuja: s => {
        const x = COAG[s.f].x;
        return '<rect x="30" y="24" width="140" height="84" rx="12" class="lec-zona a"/><rect x="290" y="44" width="80" height="52" rx="12" class="lec-zona b"/>' + txt(100, 17, 'TTPa · intrínseca', 'lec-chico') + txt(330, 37, 'TP · extrínseca', 'lec-chico') + txt(310, 172, 'Final común', 'lec-chico') +
          LAZOS.map(l => { const d = `M${NODOS[l[0]].join(' ')}L${NODOS[l[1]].join(' ')}`, off = x.includes(l[0]) || x.includes(l[1]) || (l[0] === 'IX' && x.includes('VIII')); return `<path class="lec-tubo" d="${d}"/><path class="lec-flujo ${off ? 'lento' : 'ambar'}" d="${d}"/>`; }).join('') +
          Object.keys(NODOS).map(k => { const n = NODOS[k], off = x.includes(k); return `<g class="lec-nodo ${off ? 'off' : ''}"><circle cx="${n[0]}" cy="${n[1]}" r="16"/>${txt(n[0], n[1] + 4, k, 'lec-chico')}${off ? `<path d="M${n[0] + 8} ${n[1] - 18}l10 10m0 -10l-10 10"/>` : ''}</g>`; }).join('') +
          `<path class="lec-fibrina ${x.length ? 'debil' : ''}" d="M232 204q12 -12 24 0t24 0t24 0t24 0M232 214q12 -12 24 0t24 0t24 0t24 0"/>` + txt(362, 213, 'Fibrina', 'lec-chico');
      },
      lee: s => COAG[s.f],
      quiz: [
        ['TTPa prolongado, TP normal y hemartrosis en un niño. ¿Qué falta?', ['Factor VIII o IX', 'Factor VII', 'Plaquetas', 'Vitamina K'], 'La alteración está solo en la vía intrínseca. La A (VIII) es la más frecuente.'],
        ['INR 8 por warfarina y hemorragia intracraneal. ¿Qué das?', ['Vitamina K IV más CCP', 'Solo suspender', 'Protamina', 'Idarucizumab'], 'La vitamina K tarda horas. El concentrado de complejo protrombínico repone factores ya; si no hay, plasma.'],
        ['Usa rivaroxabán y tiene TP normal antes de una cirugía urgente. ¿Está libre de efecto?', ['No se puede asegurar: importan la última dosis y el anti-Xa', 'Sí', 'Sí, si el TTPa también es normal', 'No, y se revierte con protamina'], 'Las pruebas habituales son poco sensibles a los anti-Xa orales.']
      ]
    },
    {
      id: 'soplos', area: 'semiologia', icono: 'fa-stethoscope', titulo: 'Soplos que se ven y se oyen', gancho: 'Toca el altavoz y aprende su forma',
      fuente: 'StatPearls: Heart Murmurs. Sonido sintético: enseña ritmo y forma, no reemplaza la auscultación',
      controles: [{ k: 's', label: 'Hallazgo', val: 'normal', ops: [['normal', 'Normal'], ['ea', 'Est. aórtica'], ['im', 'Insuf. mitral'], ['ia', 'Insuf. aórtica'], ['em', 'Est. mitral'], ['ductus', 'Ductus']] }],
      sonido: (s, t) => fono(s.s, t), hz: s => SOPLOS[s.s].hz,
      dibuja: s => {
        const E = 200, on = x => { const e = fono(s.s, (x / E) % 1); return Math.max(e.s1, e.s2, e.clic, e.soplo * .8); };
        let d = '', m = '';
        for (let x = 0; x <= 600; x += 2) { const a = 1 + 62 * on(x) * (.8 + .02 * ((x % E) * 7 % 11)); d += `M${x} ${(95 - a).toFixed(1)}V${(95 + a).toFixed(1)}`; }
        for (let r = 0; r < 3; r++) m += txt(r * E + 20, 178, 'S1', 'lec-cap') + txt(r * E + 84, 178, 'S2', 'lec-cap') + `<path class="lec-sis" d="M${r * E + 24} 192H${r * E + 80}"/><path class="lec-dia" d="M${r * E + 88} 192H${r * E + 216}"/>` + txt(r * E + 52, 207, 'sístole', 'lec-chico') + txt(r * E + 152, 207, 'diástole', 'lec-chico');
        return rejilla(30, 160) + monitor(`<path class="lec-fono" d="${d}"/>${m}`, E, 2.4);
      },
      lee: s => SOPLOS[s.s],
      quiz: [
        ['Adulto mayor con síncope de esfuerzo y soplo sistólico en rombo que va a las carótidas.', ['Estenosis aórtica', 'Insuficiencia mitral', 'Insuficiencia aórtica', 'Estenosis mitral'], 'Con síntomas cambia el pronóstico: ecocardiograma y valoración pronta.'],
        ['Soplo holosistólico en el ápex que va a la axila.', ['Insuficiencia mitral', 'Estenosis aórtica', 'Ductus', 'Estenosis mitral'], 'La meseta dura toda la sístole porque la fuga no se detiene.'],
        ['¿Qué soplo se oye en sístole y en diástole sin pausa?', ['Ductus arterioso persistente', 'Insuficiencia aórtica', 'Estenosis mitral', 'Soplo inocente de Still'], 'La presión de la aorta supera a la pulmonar en todo el ciclo.']
      ]
    }
  ];
})();
