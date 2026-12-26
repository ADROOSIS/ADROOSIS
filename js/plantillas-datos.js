/* =========================================================
   ADROOSIS | Plantillas: enruta el motivo de consulta y redacta la nota
   Sin pantalla: la interfaz vive en js/plantillas.js y la prueba en tools/check-plantillas.js.
   Signos de alarma y preguntas: Manual MSD para profesionales, contrastado en diciembre de 2026. Los algoritmos enlazados traen su propia fuente.
   src es la página principal; fue, las demás fuentes de esa ruta; cu dice cuándo pedir los exámenes y no se copia.
   En los síntomas, el * final marca signo de alarma.
   ========================================================= */
(function () {
  'use strict';
  const MSD = 'https://www.merckmanuals.com/professional/';
  const fmsd = (n, x) => ['Manual MSD: ' + n, MSD + x], pub = (n, d) => [n, 'https://doi.org/' + d];
  const R1995 = ['Resolución 1995 de 1999', 'https://normograma.supersalud.gov.co/compilacion/docs/resolucion_minsalud_r1995_99.htm'];
  const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9/ ]+/g, ' ').replace(/\s+/g, ' ').trim();

  /* ---------- Examen físico: cada fila empieza por lo normal ---------- */
  const EF = {
    gen: ['Estado general', [['buen estado general', 'regular estado general', 'mal estado general'], ['consciente y con orientación conservada', 'somnolencia', 'desorientación', 'agitación'], ['mucosas húmedas', 'mucosas secas'], ['sin dificultad respiratoria', 'dificultad respiratoria', 'cianosis'], ['sin palidez ni diaforesis', 'palidez', 'diaforesis', 'ictericia']]],
    cuello: ['Cuello', [['sin ingurgitación yugular', 'ingurgitación yugular'], ['sin adenopatías', 'adenopatías cervicales dolorosas', 'adenopatía dura o fija'], ['tiroides sin aumento de tamaño', 'bocio'], ['sin soplo carotídeo', 'soplo carotídeo']]],
    cardio: ['Cardiovascular', [['ruidos cardíacos rítmicos', 'ruidos cardíacos arrítmicos', 'taquicardia', 'bradicardia', 'ruidos velados'], ['sin soplos', 'soplo sistólico', 'soplo diastólico'], ['sin galope ni frote', 'galope', 'frote pericárdico']]],
    resp: ['Respiratorio', [['tórax con expansión simétrica', 'expansión asimétrica', 'uso de músculos accesorios'], ['murmullo vesicular conservado', 'murmullo vesicular disminuido', 'murmullo vesicular ausente en un hemitórax'], ['sin ruidos agregados', 'crepitantes', 'sibilancias', 'roncus', 'estridor', 'frote pleural'], ['percusión normal', 'matidez a la percusión', 'hiperresonancia']]],
    abd: ['Abdomen', [['blando, sin dolor a la palpación', 'dolor a la palpación', 'dolor en fosa ilíaca derecha', 'dolor en hipocondrio derecho', 'dolor en epigastrio', 'dolor en hipogastrio'], ['sin signos de irritación peritoneal', 'defensa', 'rebote positivo', 'abdomen en tabla'], ['sin distensión', 'distensión abdominal'], ['ruidos intestinales presentes', 'ruidos intestinales aumentados', 'ruidos intestinales ausentes'], ['sin masas ni visceromegalias', 'masa palpable', 'masa pulsátil', 'hepatomegalia', 'esplenomegalia', 'ascitis'], ['sin hernias', 'hernia dolorosa o irreductible']]],
    lumbar: ['Fosas lumbares', [['puño percusión negativa', 'puño percusión positiva derecha', 'puño percusión positiva izquierda']]],
    recto: ['Tacto rectal', [['heces de color normal', 'melenas', 'sangre roja', 'ampolla vacía'], ['tono del esfínter conservado', 'tono del esfínter disminuido'], ['sin masas', 'masa palpable en recto', 'próstata dolorosa']]],
    gine: ['Ginecológico', [['especuloscopia sin sangrado activo', 'sangrado activo', 'restos en canal cervical', 'lesión en cérvix'], ['cérvix cerrado', 'cérvix abierto'], ['sin dolor a la movilización del cérvix', 'dolor a la movilización del cérvix'], ['anexos sin masas ni dolor', 'masa anexial', 'dolor anexial'], ['sin flujo patológico', 'flujo purulento']]],
    genital: ['Genital masculino', [['testículos sin dolor ni aumento de tamaño', 'dolor testicular', 'aumento de volumen escrotal', 'testículo elevado u horizontal'], ['sin secreción uretral', 'secreción uretral'], ['sin lesiones', 'úlcera genital']]],
    vasc: ['Pulsos y perfusión', [['pulsos periféricos presentes y simétricos', 'pulsos asimétricos', 'pulso distal ausente'], ['llenado capilar de 2 segundos o menos', 'llenado capilar mayor de 2 segundos'], ['extremidades tibias', 'extremidades frías'], ['PA similar en ambos brazos', 'PA diferente entre ambos brazos']]],
    ext: ['Extremidades', [['sin edema', 'edema de una sola pierna', 'edema de ambas piernas'], ['pantorrillas sin dolor', 'dolor en pantorrilla'], ['sin calor ni eritema', 'calor y eritema', 'crepitación']]],
    piel: ['Piel', [['sin lesiones', 'habones', 'exantema', 'vesículas', 'lesión con pus'], ['sin petequias ni púrpura', 'petequias', 'púrpura'], ['sin hematomas', 'equimosis o hematomas']]],
    orl: ['Boca y garganta', [['orofaringe sin eritema', 'orofaringe eritematosa', 'exudado amigdalino', 'membrana gris adherida'], ['úvula central', 'úvula desviada', 'abombamiento del paladar'], ['sin trismo ni sialorrea', 'trismo', 'sialorrea'], ['sin edema de labios ni lengua', 'edema de labios o lengua'], ['sin mordedura de lengua', 'mordedura de lengua']]],
    oido: ['Oídos', [['conductos y tímpanos normales', 'tímpano eritematoso o abombado', 'perforación timpánica', 'otorrea', 'sangre en el conducto']]],
    ojos: ['Ojos', [['pupilas iguales y reactivas', 'anisocoria', 'pupila no reactiva'], ['sin ojo rojo', 'ojo rojo'], ['movimientos oculares completos', 'limitación de la mirada', 'nistagmo'], ['campos visuales completos', 'defecto del campo visual'], ['fondo de ojo sin papiledema', 'papiledema']]],
    mental: ['Estado mental', [['alerta y con orientación en persona, lugar y tiempo', 'desorientación', 'somnolencia', 'estupor'], ['lenguaje fluido y comprensible', 'afasia', 'disartria'], ['Glasgow 15/15', 'Glasgow menor de 15']]],
    fuerza: ['Pares craneales y fuerza', [['cara simétrica', 'asimetría facial'], ['fuerza 5/5 en las cuatro extremidades', 'debilidad del lado derecho', 'debilidad del lado izquierdo', 'debilidad de ambas piernas'], ['reflejos simétricos', 'reflejos asimétricos', 'hiperreflexia', 'arreflexia', 'Babinski presente']]],
    sens: ['Sensibilidad', [['sensibilidad conservada', 'hipoestesia del lado derecho', 'hipoestesia del lado izquierdo', 'hipoestesia en silla de montar']]],
    coord: ['Coordinación y marcha', [['dedo-nariz normal', 'dismetría'], ['marcha estable', 'marcha inestable', 'no logra caminar'], ['Romberg negativo', 'Romberg positivo']]],
    menin: ['Signos meníngeos', [['cuello flexible', 'rigidez de nuca'], ['Kernig y Brudzinski negativos', 'Kernig positivo', 'Brudzinski positivo']]],
    colum: ['Columna', [['sin dolor en apófisis espinosas', 'dolor en apófisis espinosas', 'dolor paravertebral'], ['movilidad conservada', 'movilidad limitada por dolor'], ['elevación de la pierna recta negativa', 'elevación de la pierna recta positiva']]],
    artic: ['Articulación afectada', [['sin eritema ni calor', 'eritema', 'calor local'], ['sin derrame', 'derrame articular'], ['arcos de movimiento completos', 'arcos de movimiento limitados', 'dolor con el movimiento pasivo'], ['sin deformidad', 'deformidad']]],
    herida: ['Herida', [['sin sangrado activo', 'sangrado activo'], ['sin exposición de tendón ni hueso', 'exposición de tendón', 'exposición de hueso'], ['sin cuerpo extraño', 'cuerpo extraño visible', 'contaminada con tierra'], ['movilidad y sensibilidad distal conservadas', 'déficit motor distal', 'déficit sensitivo distal']]],
    fontanela: ['Lactante', [['fontanela normotensa', 'fontanela abombada', 'fontanela deprimida'], ['reactivo al estímulo, llanto fuerte', 'hipoactivo', 'llanto inconsolable'], ['succión adecuada', 'rechaza la vía oral']]],
    psiq: ['Examen mental', [['colabora y mantiene contacto visual', 'no colabora', 'inquietud psicomotora'], ['afecto adecuado', 'afecto triste', 'afecto ansioso', 'afecto aplanado'], ['pensamiento coherente', 'ideas de muerte', 'ideas suicidas', 'ideas delirantes'], ['sin alucinaciones', 'alucinaciones'], ['juicio conservado', 'juicio comprometido']]]
  };

  /* ---------- Motivos. El orden desempata: primero lo que no da espera ---------- */
  const DUELE = '(?:dolor\\w*|duele\\w*|doliendo|molestia|ardor|arde|punzada\\w*|puntada\\w*|opresion|oprime|presion|apreton|aprieta|picada|pesadez|colico\\w*|malo|mal)';
  const D = (partes) => [`${DUELE}(?: \\w+){0,5} (?:${partes})\\b`, `(?:${partes})(?: \\w+){0,3} ${DUELE}\\b`];
  const NINO = '(?:nin[oa]s?|bebe|hij[oa]|lactante|recien nacid[oa]|neonato|menor|pediatric[oa])';
  const DX_TEP = ['Factores de riesgo de trombosis', ['cirugía reciente', 'reposo o viaje prolongado', 'cáncer', 'trombosis previa', 'anticonceptivos con estrógenos', 'embarazo o posparto']];

  const MOTIVOS = {
    deficit_neuro: { n: 'Pérdida de fuerza, del habla o cara torcida', fr: 'déficit neurológico', ic: 'fa-brain',
      kw: ['(?:boca|cara) (?:\\w+ )?(?:torcid|chueca|desviad|dormid)', 'torcio (?:\\w+ ){0,2}(?:boca|cara)', 'no (?:puede|podia|logra) hablar', 'habla (?:\\w+ ){0,2}(?:enredad|raro|trabad)', 'enredad\\w* (?:\\w+ ){0,2}habl', 'lengua (?:\\w+ )?(?:trabad|enredad|pesada)', '(?:no (?:mueve|puede mover|siente)|perdi\\w* (?:de )?(?:la )?fuerza|perdida de (?:la )?fuerza|debilidad|dormid\\w*|durmi\\w*|duerm\\w*|adormec\\w*)(?: \\w+){0,4} (?:brazo|pierna|lado|mitad|mano|cuerpo)', 'derrame cerebral', 'trombosis cerebral', '\\bacv\\b', '\\bictus\\b', 'hemiparesia', 'afasia'],
      sin: ['desviación de la cara*', 'debilidad de un brazo o una pierna*', 'dificultad para hablar*', 'pérdida de la visión*', 'pérdida del equilibrio*', 'cefalea súbita e intensa*', 'convulsión*', 'vómito', 'trauma reciente'],
      ask: [['Lado comprometido', ['derecho', 'izquierdo', 'ambos'], 1], ['Riesgo de sangrado o embolia', ['fibrilación auricular', 'anticoagulante', 'cirugía reciente', 'ACV previo']]],
      txt: [['ubv', 'Última hora en que se vio bien (de aquí corre el tiempo)', 'Última vez que se vio en su estado basal: {v}']],
      ef: ['mental', 'fuerza', 'sens', 'coord', 'ojos', 'cardio'],
      no: [['ACV isquémico', 'déficit focal súbito. La hora en que se vio bien decide el tratamiento'], ['Hemorragia intracerebral', 'inicio súbito con vómito, cefalea o PA muy alta. No se distingue sin TAC'], ['Hipoglucemia', 'puede imitar un ACV: mide la glucometría ya'], ['Convulsión con parálisis posterior', 'crisis presenciada antes de la debilidad']],
      est: ['glucometría', 'TAC de cráneo simple', 'angiotomografía de vasos', 'ECG', 'hemograma', 'tiempos de coagulación', 'creatinina', 'electrolitos'], dx: ['ACV isquémico', 'ataque isquémico transitorio', 'parálisis facial periférica'], cu: 'La glucometría y la imagen van primero. Si usa anticoagulante, pide además plaquetas y tiempos de coagulación antes de la trombólisis',
      link: [['a', 'ictus', 'Código ictus'], ['c', 'nihss', 'NIHSS']], casa: ['cara torcida', 'debilidad o adormecimiento de un lado', 'dificultad para hablar o ver', 'dolor de cabeza súbito e intenso', 'convulsión'],
      fue: [fmsd('ACV isquémico', 'neurologic-disorders/stroke/ischemic-stroke'), fmsd('ACV, generalidades', 'neurologic-disorders/stroke/overview-of-stroke')] },

    convulsion: { n: 'Convulsión', fr: 'crisis convulsiva', ic: 'fa-bolt',
      kw: ['convuls\\w*', 'epilep\\w*', 'ataque(?: \\w+)? (?:de|epilep)', 'dio un ataque', 'temblo todo', 'tembladera en todo el cuerpo', 'boto espuma|botando espuma|espuma por la boca', 'volteo los ojos|ojos en blanco'],
      sin: ['duración de 5 minutos o más*', 'crisis repetidas sin recuperar la conciencia*', 'fiebre*', 'rigidez de cuello*', 'debilidad después de la crisis*', 'trauma en la cabeza*', 'confusión posterior', 'mordedura de lengua', 'relajación de esfínteres', 'aviso previo (aura)'],
      ask: [['Desencadenantes', ['suspendió el anticonvulsivante', 'falta de sueño', 'alcohol o abstinencia', 'sustancias psicoactivas', 'fiebre', 'glucosa baja']], ['Tipo de movimientos', ['de todo el cuerpo', 'de un solo lado', 'desconexión sin movimientos'], 1]],
      txt: [['dura', 'Cuánto duró', 'Duración de la crisis: {v}'], ['testigo', 'Qué vio el testigo', 'Relato del testigo: {v}']],
      ef: ['mental', 'fuerza', 'menin', 'ojos', 'orl', 'gen'],
      no: [['Estado epiléptico', '5 minutos o más, o crisis seguidas sin despertar: trata ya'], ['Hipoglucemia', 'glucometría en todo paciente que convulsiona'], ['Meningitis o encefalitis', 'fiebre, rigidez de cuello o conciencia alterada'], ['Eclampsia', 'embarazo o posparto con PA alta'], ['Síncope por arritmia', 'caída súbita, sacudidas breves y recuperación inmediata']],
      est: ['glucometría', 'electrolitos con calcio y magnesio', 'función renal', 'prueba de embarazo', 'TAC de cráneo', 'punción lumbar', 'electroencefalograma', 'ECG', 'niveles del anticonvulsivante'], dx: ['primera crisis convulsiva', 'epilepsia con mala adherencia', 'crisis febril', 'crisis sintomática aguda'], cu: 'Punción lumbar si sospechas meningitis. ECG si pudo ser un síncope. Un electroencefalograma normal no descarta epilepsia',
      link: [['a', 'estatus', 'Convulsión activa'], ['a', 'preeclampsia', 'Eclampsia']], casa: ['otra convulsión', 'convulsión de 5 minutos o más', 'no despierta bien después de la crisis', 'fiebre con rigidez de cuello', 'golpe en la cabeza'],
      src: 'neurologic-disorders/seizure-disorders/seizure-disorders' },

    alergia: { n: 'Ronchas o reacción alérgica', fr: 'reacción cutánea con habones', ic: 'fa-hand-dots',
      kw: ['ronchas?', 'habon\\w*', 'urticaria', 'alergi\\w* (?:a|al|por|con)\\b', 'reaccion alergica', 'anafila\\w*', 'rasquina', 'brot(?:e|o|ada|ado)\\b', '(?:hinch\\w*|inflam\\w*)(?: \\w+){0,3} (?:labios?|lengua|cara|parpados?)', '(?:labios?|lengua|cara)(?: \\w+){0,2} hinchad'],
      sin: ['hinchazón de labios, lengua o cara*', 'dificultad para respirar o sibilancias*', 'estridor o cambio de la voz*', 'desmayo o mareo*', 'vómito o cólico*', 'fiebre*', 'ronchas que duran más de 48 horas*', 'prurito', 'rinorrea'],
      ask: [['Exposición en las horas previas', ['medicamento nuevo', 'alimento', 'picadura de insecto', 'látex', 'jabón o cosmético nuevo', 'ejercicio o frío']], ['Antecedente alérgico', ['anafilaxia previa', 'asma', 'rinitis o dermatitis atópica']]],
      txt: [['expo', 'Qué fue y cuánto tiempo pasó', 'Exposición sospechosa: {v}']],
      ef: ['gen', 'orl', 'resp', 'piel', 'vasc'],
      no: [['Anafilaxia', 'piel o mucosas más compromiso respiratorio, circulatorio o digestivo. Adrenalina IM sin esperar'], ['Angioedema de vía aérea', 'hinchazón de lengua, voz cambiada o estridor'], ['Vasculitis urticariana', 'duele más de lo que pica, dura más de 48 horas o deja mancha']],
      est: ['ninguno por ahora: el diagnóstico es clínico', 'biopsia de piel'], dx: ['urticaria aguda', 'reacción alérgica localizada', 'anafilaxia', 'angioedema'], cu: 'Un episodio aislado no necesita exámenes. Biopsia si las ronchas duran más de 48 horas',
      link: [['a', 'anafilaxia', 'Anafilaxia']], casa: ['hinchazón de la cara, los labios o la lengua', 'dificultad para respirar o para tragar', 'mareo o desmayo', 'vómito repetido', 'ronchas que duran más de 48 horas'],
      src: 'dermatologic-disorders/approach-to-the-dermatologic-patient/urticaria' },

    suicida: { n: 'Ideas suicidas o intento', fr: 'ideación o conducta suicida', ic: 'fa-hand-holding-heart',
      kw: ['suicid\\w*', 'quit\\w* la vida', '(?:quiere|quiero|queria|ganas de) mori\\w*', 'matarse|matarme|me quiero matar', 'se tomo (?:\\w+ ){0,3}(?:pastillas|veneno|medicamentos)', 'se corto (?:las )?(?:venas|munecas|brazos)', 'autolesion\\w*', 'no quiere vivir|no quiero vivir'],
      sin: ['plan concreto*', 'acceso a los medios*', 'intento previo*', 'voces que le ordenan hacerse daño*', 'desesperanza*', 'agitación o insomnio grave*', 'tristeza la mayor parte del día', 'consumo de alcohol o sustancias'],
      ask: [['Hechos recientes', ['ruptura o duelo', 'pérdida económica', 'violencia o abuso', 'problema legal', 'enfermedad con dolor crónico', 'alta psiquiátrica reciente']], ['Factores protectores', ['familia presente', 'hijos a cargo', 'creencias', 'tratamiento activo', 'razones para vivir'], 1]],
      txt: [['metodo', 'Si hubo intento: qué usó, cuánto y a qué hora', 'Intento: {v}'], ['red', 'Quién le acompaña y teléfono', 'Red de apoyo: {v}']],
      ef: ['psiq', 'gen', 'mental', 'piel'],
      no: [['Intoxicación', 'pregunta qué tomó aunque lo niegue: puede necesitar antídoto'], ['Riesgo inminente', 'plan, medios e intención. No le dejes a solas'], ['Causa orgánica', 'fiebre, desorientación o convulsión: busca delirium'], ['Psicosis', 'voces que ordenan hacerse daño']],
      est: ['glucometría', 'ECG', 'electrolitos y creatinina', 'acetaminofén en sangre', 'transaminasas y tiempos de coagulación', 'prueba de embarazo', 'tóxicos en orina'], dx: ['ideación suicida', 'intento de suicidio', 'episodio depresivo', 'autolesión sin intención suicida'], cu: 'Acetaminofén en sangre en toda ingesta mixta, desde las 4 horas de la toma. Los tóxicos en orina dan falsos positivos y negativos: no descartan una intoxicación',
      link: [['c', 'phq9', 'PHQ-9'], ['t', 'sivigila', 'SIVIGILA']], casa: ['vuelven las ideas de hacerse daño', 'inquietud, insomnio o angustia intensa', 'escucha voces', 'se queda sin compañía'],
      fue: [fmsd('intoxicaciones', 'injuries-poisoning/poisoning/general-principles-of-poisoning'), fmsd('acetaminofén', 'injuries-poisoning/poisoning/acetaminophen-poisoning')],
      src: 'psychiatric-disorders/suicidal-behavior-and-self-injury/suicidal-behavior' },

    mordedura: { n: 'Mordedura o picadura', fr: 'accidente por animal', ic: 'fa-paw',
      kw: ['mord\\w*', 'arana|aranazo', 'pic(?:o|adura|aron)(?: \\w+){0,3} (?:serpiente|culebra|alacran|escorpion|abeja|avispa|arana|animal|raya)', 'serpiente|culebra|mapana|coral|cascabel|talla x', 'alacran|escorpion', 'murcielago'],
      sin: ['edema que avanza*', 'sangrado persistente o de encías*', 'visión doble o párpados caídos*', 'dificultad para respirar*', 'mareo o desmayo*', 'vómito', 'dolor intenso', 'fiebre'],
      ask: [['Animal', ['perro', 'gato', 'murciélago', 'animal silvestre', 'serpiente', 'alacrán', 'araña', 'abeja o avispa'], 1], ['Situación del animal', ['vacunado y observable', 'sin vacuna conocida', 'desaparecido', 'muerto', 'ataque provocado', 'ataque sin provocación'], 1], ['Lo que ya le hicieron', ['lavado con agua y jabón', 'torniquete', 'corte o succión', 'remedio casero']]],
      txt: [['hora', 'Hora y lugar del accidente', 'Accidente: {v}'], ['tet', 'Vacuna de tétanos', 'Vacunación antitetánica: {v}']],
      ef: ['herida', 'gen', 'vasc', 'ext', 'mental', 'resp'],
      no: [['Accidente ofídico', 'edema que avanza, sangrado o parálisis. Marca el borde y la hora'], ['Exposición a rabia', 'lava 15 minutos y clasifica el contacto'], ['Anafilaxia por picadura', 'ronchas más dificultad respiratoria o hipotensión']],
      est: ['tiempos de coagulación', 'fibrinógeno', 'hemograma con plaquetas', 'creatinina y electrolitos', 'uroanálisis', 'creatina cinasa', 'radiografía de la zona'], dx: ['mordedura por perro', 'accidente ofídico', 'accidente por escorpión', 'picadura de insecto'], cu: 'En serpiente: coagulación, fibrinógeno, plaquetas, función renal y orina. En mordedura de animal: radiografía si pudo quedar un diente u otro cuerpo extraño. El cultivo solo sirve si ya hay infección',
      link: [['a', 'ofidismo', 'Serpiente'], ['a', 'rabia_tetanos', 'Rabia y tétanos'], ['t', 'sivigila', 'SIVIGILA']], casa: ['la hinchazón sube', 'sangrado de encías, nariz u orina', 'visión doble, párpados caídos o dificultad para respirar', 'pus, calor o enrojecimiento que se extiende', 'fiebre'],
      fue: [fmsd('serpientes', 'injuries-poisoning/bites-and-stings/snakebites'), fmsd('mordeduras de humanos y mamíferos', 'injuries-poisoning/bites-and-stings/human-and-mammal-bites')] },

    trauma: { n: 'Golpe, caída, accidente o herida', fr: 'trauma', ic: 'fa-person-falling',
      kw: ['\\bca(?:i|yo|ida|idas|erse|imos)\\b(?! (?:del?|el) (?:cabello|pelo))', 'golpe\\w*', 'accidente (?:de|en|en la)? ?(?:moto|transito|carro|bicicleta|trabajo)', 'choque|choco|atropell\\w*', 'aporre\\w*', 'trauma\\w*', 'fractur\\w*|quebr\\w*|partio (?:el|la|un)', 'esguince|torcedura|(?:doble|doblo|torci|torcio) (?:el|la) (?:pie|tobillo|rodilla|mano|muneca)', 'herida|cortada|se corto|punalada|disparo|bala', 'pelea|rina|agredi\\w*'],
      sin: ['pérdida de la conciencia*', 'vómito repetido*', 'cefalea que aumenta*', 'amnesia del evento*', 'dificultad para respirar*', 'dolor en el cuello*', 'dolor abdominal*', 'adormecimiento o debilidad*', 'sangrado abundante*', 'incapacidad para apoyar o usar la extremidad'],
      ask: [['Mecanismo', ['caída de su altura', 'caída de altura', 'accidente de moto', 'accidente de carro', 'atropellamiento', 'agresión', 'accidente laboral', 'arma blanca', 'arma de fuego'], 1], ['Sitio del golpe', ['cabeza', 'cuello', 'tórax', 'abdomen', 'pelvis', 'columna', 'brazo o mano', 'pierna o pie'], 1], ['Condiciones de riesgo', ['anticoagulante', 'embarazo', 'alcohol', 'no usaba casco', 'no usaba cinturón']]],
      txt: [['hora', 'Hora y cómo ocurrió', 'Evento: {v}'], ['tet', 'Vacuna de tétanos', 'Vacunación antitetánica: {v}']],
      ef: ['gen', 'mental', 'ojos', 'colum', 'resp', 'abd', 'vasc', 'herida', 'artic'],
      no: [['Vía aérea o cuello', 'protege la columna cervical hasta descartar lesión'], ['Neumotórax a tensión', 'murmullo ausente, hipotensión y yugulares llenas'], ['Hemorragia', 'tórax, abdomen, pelvis, huesos largos y sangrado externo'], ['Lesión intracraneal', 'Glasgow menor de 15, vómito repetido o anticoagulante'], ['Violencia', 'si la historia no cuadra con la lesión, pregunta a solas']],
      est: ['radiografía de la zona', 'radiografía de tórax', 'TAC de cráneo simple', 'TAC de columna cervical', 'eFAST', 'hemograma', 'hemoclasificación y pruebas cruzadas', 'gases arteriales y lactato', 'tiempos de coagulación', 'uroanálisis', 'prueba de embarazo'], dx: ['trauma de tejidos blandos', 'trauma craneoencefálico', 'herida', 'fractura', 'esguince', 'politraumatismo'], cu: 'TAC de cráneo si hay Glasgow menor de 15, pérdida de la conciencia, déficit focal, vómito persistente, convulsión o sospecha de fractura. Piénsalo también con anticoagulante o más de 60 años',
      link: [['a', 'atls', 'ABCDE del trauma'], ['c', 'glasgow', 'Glasgow'], ['c', 'canadian-cspine', 'Columna cervical'], ['c', 'ottawa-tobillo', 'Ottawa tobillo'], ['p', 'sutura', 'Nota de sutura']], casa: ['dolor de cabeza que aumenta', 'vómito repetido', 'somnolencia o confusión', 'convulsión', 'dificultad para respirar', 'dedos fríos, morados o dormidos', 'pus o fiebre'],
      fue: [fmsd('paciente con trauma', 'injuries-poisoning/approach-to-the-trauma-patient/approach-to-the-trauma-patient'), fmsd('trauma craneoencefálico', 'injuries-poisoning/traumatic-brain-injury-tbi/traumatic-brain-injury-tbi')] },

    dolor_toracico: { n: 'Dolor torácico', fr: 'dolor torácico', ic: 'fa-heart-crack', dolor: 1,
      kw: [...D('pecho|torax|toracic[oa]|corazon|pectoral'), 'dolor precordial', 'precordalgia', 'infarto', 'angina'],
      loc: ['retroesternal', 'precordial', 'costado derecho', 'costado izquierdo', 'epigastrio'], tipo: ['opresivo', 'punzante', 'urente', 'desgarrante'], irr: ['brazo izquierdo', 'ambos brazos', 'mandíbula', 'espalda'],
      emp: ['esfuerzo', 'respiración profunda', 'tos', 'decúbito', 'palpación', 'comidas'], mej: ['reposo', 'inclinación hacia adelante', 'nitratos', 'antiácidos'],
      sin: ['disnea*', 'diaforesis*', 'síncope*', 'confusión*', 'palpitaciones', 'náuseas o vómito', 'fiebre', 'tos', 'dolor o hinchazón de una pierna*'],
      ask: [['Factores de riesgo cardiovascular', ['hipertensión', 'diabetes', 'dislipidemia', 'tabaquismo', 'enfermedad coronaria previa', 'infarto en familiar joven', 'cocaína']], DX_TEP],
      ef: ['gen', 'cardio', 'resp', 'vasc', 'cuello', 'ext', 'abd'],
      no: [['Síndrome coronario agudo', 'opresivo, a mandíbula o brazo, con diaforesis. ECG en 10 minutos'], ['Disección aórtica', 'súbito y desgarrante a la espalda, con pulsos o PA desiguales. No anticoagules'], ['Embolia pulmonar', 'pleurítico con disnea y taquicardia. La saturación puede ser normal'], ['Neumotórax a tensión', 'murmullo ausente, hipotensión y yugulares llenas'], ['Ruptura esofágica', 'dolor intenso después de vomitar'], ['Taponamiento', 'ruidos velados, hipotensión y yugulares llenas']],
      est: ['ECG de 12 derivaciones', 'troponina seriada', 'radiografía de tórax', 'dímero D', 'angiotomografía de tórax', 'ecocardiograma', 'lipasa'], dx: ['síndrome coronario agudo', 'angina estable', 'pericarditis', 'neumonía', 'dolor osteomuscular', 'reflujo gastroesofágico'], cu: 'ECG, oximetría y radiografía a casi todos. Una sola troponina normal no descarta infarto: repítela. Dímero D solo con riesgo bajo o intermedio de embolia',
      link: [['a', 'dolor_toracico', 'Algoritmo'], ['a', 'sca', 'SCA'], ['c', 'wells-tep', 'Wells TEP'], ['c', 'perc', 'PERC']], casa: ['el dolor vuelve o aumenta', 'dificultad para respirar', 'sudor frío, palidez o desmayo', 'dolor que se va al brazo, la mandíbula o la espalda'],
      src: 'cardiovascular-disorders/symptoms-of-cardiovascular-disorders/chest-pain' },

    sincope: { n: 'Desmayo', fr: 'pérdida transitoria de la conciencia', ic: 'fa-person-rays',
      kw: ['desmay\\w*', 'sincope', 'lipotimia', 'desvanec\\w*', 'perdi\\w* (?:el |la )?(?:conocimiento|conciencia|sentido)', 'se privo', 'desgonz\\w*'],
      sin: ['inicio durante el esfuerzo*', 'inicio en posición acostada*', 'dolor torácico*', 'palpitaciones antes del evento*', 'disnea*', 'lesión al caer*', 'varios episodios en poco tiempo*', 'melenas o sangrado*', 'náuseas, sudor o visión borrosa antes', 'confusión prolongada después', 'mordedura de lengua'],
      ask: [['Situación', ['de pie por mucho tiempo', 'al levantarse', 'emoción o dolor', 'al orinar o toser', 'sin aviso previo'], 1], ['Riesgo cardíaco', ['enfermedad cardíaca conocida', 'muerte súbita en la familia', 'antihipertensivo o diurético', 'antiarrítmico']]],
      txt: [['dura', 'Cuánto duró y cómo se recuperó', 'Duración y recuperación: {v}']],
      ef: ['gen', 'cardio', 'vasc', 'mental', 'fuerza', 'orl', 'recto'],
      no: [['Arritmia', 'sin aviso, recuperación inmediata, incluso en reposo o en cama'], ['Estenosis aórtica o miocardiopatía hipertrófica', 'durante el esfuerzo y con soplo'], ['Embolia pulmonar', 'disnea, taquicardia y factores de riesgo'], ['Hemorragia', 'melenas, sangrado vaginal o embarazo ectópico'], ['Convulsión', 'confusión larga después y mordedura de lengua']],
      est: ['ECG', 'PA acostado y de pie', 'glucometría', 'hemoglobina', 'prueba de embarazo', 'troponina', 'ecocardiograma', 'Holter'], dx: ['síncope vasovagal', 'síncope ortostático', 'síncope de probable origen cardíaco', 'síncope en estudio'], cu: 'ECG y oximetría a todos. Lo demás, solo si la clínica lo sugiere: los paneles de rutina ayudan poco. Imagen de cráneo solo con déficit focal',
      link: [['a', 'arritmias', 'Arritmias']], casa: ['otro desmayo', 'dolor de pecho o palpitaciones', 'dificultad para respirar', 'materia fecal negra o sangrado', 'convulsión'],
      src: 'cardiovascular-disorders/symptoms-of-cardiovascular-disorders/syncope' },

    disnea: { n: 'Dificultad para respirar', fr: 'disnea', ic: 'fa-lungs',
      kw: ['disnea', '(?:falta|faltando)(?: \\w+){0,3} (?:aire|respiracion)', 'sin (?:aire|aliento)', 'ahog\\w*', 'asfixia\\w*', '(?:dificultad|cuesta|cansancio|trabajo|no puede|no puedo)(?: \\w+){0,3} respirar', 'respira (?:mal|rapido)', 'se agita|agitacion al caminar', 'crisis de asma|asmatic[oa]', 'silbido|chillido (?:de|en el) pecho|hervidera'],
      sin: ['disnea en reposo*', 'dolor torácico*', 'confusión o somnolencia*', 'palpitaciones*', 'pérdida de peso*', 'sudoración nocturna*', 'hemoptisis*', 'dolor o hinchazón de una pierna*', 'ortopnea', 'disnea paroxística nocturna', 'fiebre', 'tos', 'edema de ambas piernas', 'sibilancias'],
      ask: [['Aparece con', ['reposo', 'actividad ligera', 'esfuerzo intenso', 'al acostarse'], 1], ['Antecedentes que orientan', ['asma', 'EPOC', 'falla cardíaca', 'enfermedad coronaria', 'tabaquismo', 'humo de leña']], DX_TEP],
      ef: ['gen', 'resp', 'cardio', 'cuello', 'ext', 'mental'],
      no: [['Embolia pulmonar', 'inicio súbito, taquicardia y factores de riesgo. Una saturación normal no la descarta'], ['Neumotórax', 'súbito, con murmullo disminuido e hiperresonancia'], ['Infarto', 'dolor o presión en el pecho y riesgo coronario'], ['Edema pulmonar', 'ortopnea, crepitantes y yugulares llenas'], ['Anafilaxia o cuerpo extraño', 'estridor, ronchas o atragantamiento'], ['Acidosis metabólica', 'respira rápido con pulmones limpios: mide la glucometría']],
      est: ['radiografía de tórax', 'ECG', 'gases arteriales', 'hemograma', 'glucosa y electrolitos', 'dímero D', 'angiotomografía de tórax', 'troponina', 'BNP', 'ecocardiograma'], dx: ['crisis de asma', 'EPOC exacerbada', 'neumonía adquirida en la comunidad', 'falla cardíaca aguda', 'bronquiolitis', 'embolia pulmonar'], cu: 'Oximetría a todos. Gases si está grave o empeora. Dímero D solo con riesgo bajo de embolia: con riesgo moderado o alto va la angiotomografía',
      link: [['a', 'asma', 'Asma'], ['a', 'epoc', 'EPOC'], ['a', 'tep', 'TEP'], ['c', 'curb65', 'CURB-65'], ['t', 'gases', 'Gases']], casa: ['no logra hablar frases completas', 'labios morados', 'dolor de pecho', 'confusión o mucho sueño', 'el inhalador no le alivia'],
      src: 'pulmonary-disorders/symptoms-of-pulmonary-disorders/dyspnea' },

    sangrado_digestivo: { n: 'Vómito con sangre o materia fecal negra o con sangre', fr: 'sangrado digestivo', ic: 'fa-droplet',
      kw: ['vomit\\w*(?: \\w+){0,3} (?:sangre|negro|cuncho)', 'hematemesis', 'melena\\w*', 'hematoquecia|rectorragia', '(?:popo|heces|deposicion\\w*|materia fecal|caca|obr\\w*|defec\\w*|evacu\\w*|recto|ano)(?: \\w+){0,4} (?:sangre|negr[oa]s?)', 'sangr\\w*(?: \\w+){0,4} (?:recto|ano|deposicion\\w*|heces|popo|defecar|obrar)'],
      sin: ['síncope*', 'mareo al levantarse*', 'diaforesis*', 'disminución de la orina*', 'palpitaciones*', 'dolor abdominal', 'arcadas antes de la sangre', 'pérdida de peso*', 'dificultad para tragar*'],
      ask: [['Aspecto', ['sangre roja en el vómito', 'vómito en cuncho de café', 'materia fecal negra y brillante', 'sangre roja con la materia fecal', 'sangre solo en el papel'], 1], ['Riesgo', ['AINE o aspirina', 'anticoagulante', 'alcohol', 'cirrosis', 'úlcera previa', 'sangrado previo']]],
      txt: [['cant', 'Cantidad y número de episodios', 'Cantidad: {v}']],
      ef: ['gen', 'vasc', 'abd', 'recto', 'piel', 'mental'],
      no: [['Choque hemorrágico', 'taquicardia, palidez, sudor u oliguria. La hemoglobina inicial puede ser normal'], ['Várices esofágicas', 'cirrosis, ascitis, ictericia o arañas vasculares'], ['Úlcera péptica', 'AINE y dolor en epigastrio, aunque puede no doler'], ['Cáncer digestivo', 'pérdida de peso, disfagia o anemia']],
      est: ['hemograma', 'tiempos de coagulación', 'hemoclasificación y reserva', 'función hepática', 'nitrógeno ureico y creatinina', 'endoscopia', 'colonoscopia', 'angiotomografía de abdomen'], dx: ['hemorragia digestiva alta', 'hemorragia digestiva baja', 'sangrado hemorroidal'], cu: 'Sangrado rectal activo con inestabilidad: la angiotomografía va primero. Nitrógeno ureico para el puntaje de Glasgow-Blatchford',
      link: [['a', 'hemorragia_digestiva', 'Algoritmo'], ['c', 'glasgow-blatchford', 'Blatchford']], casa: ['vuelve a vomitar sangre', 'materia fecal negra o con sangre', 'mareo, palidez o desmayo', 'orina muy poco'],
      src: 'gastrointestinal-disorders/gastrointestinal-bleeding/overview-of-gastrointestinal-bleeding' },

    sangrado_vaginal: { n: 'Sangrado vaginal', fr: 'sangrado vaginal', ic: 'fa-venus', sexo: 'F',
      kw: ['sangr\\w*(?: \\w+){0,4} (?:vagin\\w*|abajo|partes|menstrua\\w*|regla|embaraz\\w*)', '(?:vagin\\w*|embaraz\\w*|regla|menstrua\\w*)(?: \\w+){0,4} sangr\\w*', 'hemorragia vaginal', '(?:regla|menstruacion|periodo)(?: \\w+){0,3} (?:abundante|larga|mucho|no (?:se |le |me ){0,2}(?:para|quita))', 'mancha(?:do|ndo)', 'metrorragia|menorragia'],
      sin: ['mareo o síncope*', 'dolor pélvico intenso*', 'fiebre o escalofríos*', 'expulsión de tejido*', 'sangrado después de la menopausia*', 'sangrado después de relaciones*', 'flujo con mal olor*', 'dolor tipo cólico', 'coágulos', 'náuseas o sensibilidad en los senos'],
      ask: [['Cantidad', ['escaso', 'como una menstruación', 'una toalla cada 1 a 2 horas'], 1], ['Riesgo', ['anticoagulante', 'ectópico previo', 'cirugía de trompas', 'dispositivo intrauterino', 'anticonceptivo hormonal', 'trastorno de la coagulación']]],
      txt: [['gpac', 'Gestaciones, partos, abortos y cesáreas', 'Fórmula obstétrica: {v}']],
      ef: ['gen', 'vasc', 'abd', 'gine'],
      no: [['Embarazo ectópico', 'dolor, sangrado y cérvix cerrado. Prueba de embarazo siempre'], ['Aborto séptico', 'fiebre, flujo purulento y útero doloroso'], ['Choque hemorrágico', 'taquicardia o hipotensión: dos venas y remisión'], ['Placenta previa o abrupcio', 'más de 20 semanas: no hagas tacto vaginal hasta saber dónde está la placenta'], ['Cáncer', 'sangrado después de la menopausia o de las relaciones']],
      est: ['prueba de embarazo', 'hemograma', 'hemoclasificación y Rh', 'ecografía transvaginal', 'beta-hCG cuantitativa', 'tiempos de coagulación'], dx: ['amenaza de aborto', 'aborto incompleto', 'embarazo ectópico', 'sangrado uterino anormal'], cu: 'Ningún valor de beta-hCG descarta por sí solo un embarazo intrauterino. Rh negativa con aborto o ectópico: inmunoglobulina anti-D desde la semana 12. Coagulación si el sangrado es mayor o hay choque',
      link: [['a', 'hemorragia_posparto', 'Hemorragia posparto'], ['t', 'obstetricia', 'Obstetricia']], casa: ['llena una toalla en una hora o menos', 'mareo o desmayo', 'dolor intenso en el vientre', 'fiebre o flujo con mal olor'],
      fue: [fmsd('fuera del embarazo', 'gynecology-and-obstetrics/symptoms-of-gynecologic-disorders/vaginal-bleeding'), fmsd('final del embarazo', 'gynecology-and-obstetrics/symptoms-during-pregnancy/vaginal-bleeding-during-late-pregnancy')],
      src: 'gynecology-and-obstetrics/symptoms-during-pregnancy/vaginal-bleeding-during-early-pregnancy' },

    cefalea: { n: 'Dolor de cabeza', fr: 'cefalea', ic: 'fa-head-side-virus', dolor: 1,
      kw: [...D('cabeza|cerebro|sienes|nuca'), 'cefalea\\w*', 'migran\\w*', 'jaqueca'],
      loc: ['un solo lado', 'toda la cabeza', 'frontal', 'occipital', 'detrás del ojo'], tipo: ['pulsátil', 'opresivo', 'punzante', 'explosivo'], irr: ['cuello', 'cara'],
      emp: ['luz', 'ruido', 'actividad física', 'decúbito', 'bipedestación', 'tos o esfuerzo'], mej: ['reposo a oscuras', 'analgésicos', 'sueño'],
      sin: ['el peor dolor de su vida*', 'intensidad máxima en segundos*', 'fiebre*', 'rigidez de cuello*', 'debilidad, visión doble o habla alterada*', 'confusión*', 'síncope*', 'convulsión*', 'pérdida de visión u ojo rojo*', 'empeoramiento diario*', 'pérdida de peso*', 'dolor al masticar*', 'náuseas o vómito', 'molestia con la luz o el ruido'],
      ask: [['Situaciones de riesgo', ['inicio después de los 50 años', 'cáncer o inmunosupresión', 'anticoagulante', 'trauma reciente', 'embarazo o posparto', 'analgésicos casi todos los días']]],
      ef: ['mental', 'ojos', 'fuerza', 'sens', 'coord', 'menin'],
      no: [['Hemorragia subaracnoidea', 'máximo en segundos, síncope al inicio o rigidez de nuca'], ['Meningitis', 'fiebre, rigidez de nuca o confusión'], ['Tumor o hipertensión intracraneal', 'progresiva, peor al despertar o al acostarse, con papiledema'], ['Preeclampsia', 'más de 20 semanas o posparto: toma la PA'], ['Arteritis temporal', 'más de 50 años, dolor al masticar o cambios visuales'], ['Glaucoma agudo', 'ojo rojo, halos y vómito']],
      est: ['TAC de cráneo simple', 'resonancia de cerebro', 'punción lumbar', 'VSG y proteína C reactiva', 'prueba de embarazo'], dx: ['migraña sin aura', 'migraña con aura', 'cefalea tensional', 'cefalea por abuso de analgésicos', 'sinusitis'], cu: 'La mayoría no necesita exámenes. Imagen si el inicio fue explosivo o hay déficit, confusión, papiledema o rigidez de nuca. Con inicio explosivo, punción lumbar aunque la imagen sea normal',
      link: [['c', 'glasgow', 'Glasgow'], ['a', 'preeclampsia', 'Preeclampsia'], ['t', 'neurologico', 'Examen neurológico']], casa: ['dolor súbito, el peor de su vida', 'fiebre con rigidez de cuello', 'debilidad, visión doble o dificultad para hablar', 'confusión, desmayo o convulsión', 'vómito que no para'],
      src: 'neurologic-disorders/headache/approach-to-the-patient-with-headache' },

    fiebre_ped: { n: 'Fiebre en niño', fr: 'fiebre', ic: 'fa-child', nino: 1,
      kw: [`(?=.*\\b${NINO}\\b).*(?:fiebre|calentura|febril|temperatura alta)`],
      sin: ['decaimiento o dificultad para despertar*', 'llanto inconsolable*', 'dificultad para respirar*', 'manchas moradas que no desaparecen al presionar*', 'convulsión*', 'rechazo del alimento o vómito de todo lo que recibe*', 'disminución de la orina*', 'tos', 'rinorrea', 'diarrea', 'exantema', 'llanto al orinar u orina con mal olor', 'falta de movimiento de una extremidad*'],
      ask: [['Vacunación', ['completa para la edad', 'incompleta', 'sin carné'], 1], ['Riesgo', ['prematuro', 'enfermedad crónica', 'hospitalización reciente', 'contacto con enfermos', 'viaje a zona de dengue o malaria', 'más de 5 días de fiebre']]],
      txt: [['tmax', 'Temperatura máxima y cómo se tomó', 'Temperatura máxima en casa: {v}'], ['antip', 'Antipirético, dosis y hora', 'Antipirético recibido: {v}']],
      ef: ['gen', 'fontanela', 'oido', 'orl', 'resp', 'cardio', 'abd', 'piel', 'menin', 'vasc'],
      no: [['Menor de 28 días', 'estudio completo y hospitalización, aunque se vea bien'], ['Meningitis', 'letargo, fontanela abombada o irritabilidad. La rigidez de nuca no es confiable en menores de 2 años'], ['Meningococo', 'petequias o púrpura'], ['Infección urinaria', 'fiebre sin foco en menor de 3 años: pide orina bien tomada'], ['Enfermedad de Kawasaki', 'fiebre de 5 días o más con cambios en manos, pies, boca, ojos o piel, o un ganglio del cuello grande']],
      est: ['uroanálisis y urocultivo', 'hemograma', 'proteína C reactiva', 'hemocultivos', 'punción lumbar', 'radiografía de tórax', 'antígeno NS1 o serología de dengue'], dx: ['fiebre sin foco', 'infección respiratoria alta', 'otitis media aguda', 'infección urinaria', 'neumonía', 'exantema viral'], cu: 'Más de 3 años y buen aspecto: suelen bastar la historia y el examen. Menor de 28 días: estudio completo',
      link: [['a', 'fiebre_lactante', 'Fiebre en lactante'], ['c', 'dosis-ped', 'Dosis en mL'], ['c', 'phoenix', 'Phoenix']], casa: ['está muy dormido o no responde como siempre', 'respira rápido o se le hunden las costillas', 'no come, no bebe o vomita todo', 'convulsión', 'manchas moradas en la piel', 'orina muy poco', 'fiebre que persiste por más de 48 horas'],
      fue: [fmsd('Kawasaki', 'pediatrics/miscellaneous-disorders-in-infants-and-children/kawasaki-disease'), fmsd('dengue', 'infectious-diseases/arboviruses-arenaviridae-and-filoviridae/dengue')],
      src: 'pediatrics/symptoms-in-infants-and-children/fever-in-infants-and-children' },

    urinario: { n: 'Molestias al orinar', fr: 'síntomas urinarios', ic: 'fa-toilet',
      kw: ['(?:dolor|ardor|arde|duele|quema|molestia|sangre|dificultad|cuesta)(?: \\w+){0,4} (?:orin\\w*|chichi|pipi|miccion|mear)', '(?:orin\\w*|chichi|pipi)(?: \\w+){0,4} (?:sangre|ardor|arde|duele|seguido|frecuente|oscur\\w*|olor|poquito|dolor)', 'disuria', 'infeccion (?:urinaria|de orina|en la orina|de vias)', 'hematuria', 'mal de orina', '(?:no puede|no puedo|sin poder) orinar'],
      sin: ['fiebre o escalofríos*', 'dolor en el costado*', 'vómito*', 'incapacidad para orinar*', 'sangre en la orina*', 'dolor testicular*', 'disuria', 'polaquiuria', 'urgencia urinaria', 'dolor suprapúbico', 'flujo vaginal', 'secreción uretral'],
      ask: [['Condiciones que lo complican', ['embarazo', 'hombre', 'sonda o procedimiento reciente', 'diabetes o inmunosupresión', 'infecciones repetidas', 'cálculos o malformación urinaria', 'antibiótico reciente']], ['Riesgo sexual', ['pareja nueva', 'sin preservativo', 'pareja con síntomas']]],
      ef: ['gen', 'abd', 'lumbar', 'gine', 'genital'],
      no: [['Pielonefritis', 'fiebre, dolor en el costado o vómito'], ['Obstrucción infectada', 'cálculo más fiebre: es urgencia urológica'], ['Torsión testicular', 'dolor testicular súbito: no esperes la orina'], ['Embarazo', 'la infección urinaria se estudia y se trata siempre'], ['Infección de transmisión sexual', 'flujo o secreción uretral']],
      est: ['uroanálisis', 'urocultivo', 'prueba de embarazo', 'imagen de vías urinarias', 'pruebas de ITS'], dx: ['cistitis no complicada', 'pielonefritis aguda', 'cólico renal', 'uretritis', 'prostatitis', 'retención urinaria'], cu: 'La cistitis típica en mujer joven y sana puede tratarse sin exámenes. Estudia más si hay fiebre, dolor en el costado, inmunosupresión o recurrencia, o si es hombre',
      link: [['i', 'Infección Urinaria', 'Qué antibiótico dar'], ['t', 'infectologia', 'Antibiograma']], casa: ['fiebre o escalofríos', 'dolor en el costado o la espalda', 'vómito que no deja tomar el antibiótico', 'no logra orinar', 'no mejora con el tratamiento'],
      src: 'genitourinary-disorders/symptoms-of-genitourinary-disorders/dysuria' },

    abdomen: { n: 'Dolor abdominal', fr: 'dolor abdominal', ic: 'fa-person-dots-from-line', dolor: 1,
      kw: [...D('abdomen|abdominal|estomago|barriga|panza|vientre|boca del estomago|ombligo|bajito|pelvi\\w*|ovarios?|higado|vesicula|ijar'), 'colico\\w*', 'epigastralgia', 'apendic\\w*', 'gastritis'],
      loc: ['epigastrio', 'hipocondrio derecho', 'hipocondrio izquierdo', 'fosa ilíaca derecha', 'fosa ilíaca izquierda', 'periumbilical', 'hipogastrio', 'generalizado', 'flanco'], tipo: ['cólico', 'urente', 'punzante', 'opresivo', 'continuo'], irr: ['espalda', 'hombro derecho', 'ingle', 'fosa ilíaca derecha'],
      emp: ['comidas', 'movimiento o tos', 'palpación', 'micción'], mej: ['vómito', 'deposición', 'quietud', 'antiácidos'],
      sin: ['dolor súbito e intenso*', 'síncope*', 'diaforesis*', 'distensión abdominal*', 'obstipación (ni gases ni materia fecal)*', 'sangrado digestivo*', 'sangrado vaginal*', 'fiebre*', 'vómito', 'diarrea', 'hiporexia', 'disuria', 'ictericia', 'flujo vaginal'],
      ask: [['Antecedentes que orientan', ['cirugía abdominal previa', 'cálculos en la vesícula', 'úlcera péptica', 'alcohol', 'AINE', 'anticoagulante o esteroide', 'fibrilación auricular']]],
      ef: ['gen', 'abd', 'lumbar', 'recto', 'gine', 'genital', 'vasc'],
      no: [['Embarazo ectópico', 'mujer en edad fértil: prueba de embarazo siempre'], ['Aneurisma aórtico roto', 'mayor con dolor en abdomen o espalda, hipotensión o masa pulsátil'], ['Isquemia mesentérica', 'dolor desproporcionado para lo que palpas'], ['Perforación o peritonitis', 'dolor constante que empeora al moverse, abdomen en tabla'], ['Obstrucción', 'distensión, vómito y cirugía previa o hernia'], ['Torsión de ovario o testículo', 'inicio súbito. Examina siempre los genitales'], ['Infarto', 'epigastralgia con riesgo cardiovascular: haz ECG']],
      est: ['prueba de embarazo', 'lipasa', 'hemograma', 'química sanguínea', 'uroanálisis', 'ecografía abdominal', 'TAC de abdomen', 'radiografía de abdomen y de tórax de pie', 'ECG'], dx: ['apendicitis aguda', 'colecistitis aguda', 'cólico biliar', 'pancreatitis aguda', 'úlcera péptica', 'gastroenteritis', 'cólico renal', 'enfermedad pélvica inflamatoria', 'obstrucción intestinal'], cu: 'Hemograma, química y uroanálisis aportan poco al diagnóstico. Radiografía de pie si sospechas perforación u obstrucción',
      link: [['c', 'alvarado', 'Alvarado'], ['c', 'bisap', 'BISAP'], ['t', 'triadas', 'Tríadas']], casa: ['dolor que aumenta o no cede', 'vómito que no para', 'fiebre', 'abdomen duro o hinchado', 'materia fecal negra o con sangre', 'desmayo', 'no expulsa gases'],
      src: 'gastrointestinal-disorders/acute-abdomen-and-surgical-gastroenterology/acute-abdominal-pain' },

    palpitaciones: { n: 'Palpitaciones', fr: 'palpitaciones', ic: 'fa-heart-pulse',
      kw: ['palpitacion\\w*', 'corazon(?: \\w+){0,3} (?:aceler\\w*|rapido|salta|brinca|late|galop\\w*)', 'taquicardia', '(?:se me|se le) (?:acelera|sale|salta) (?:el )?corazon', 'arritmia'],
      sin: ['síncope o casi desmayo*', 'dolor torácico*', 'disnea*', 'aparición con el ejercicio*', 'mareo*', 'temblor', 'intolerancia al calor', 'pérdida de peso', 'ansiedad'],
      ask: [['Cómo empieza y termina', ['súbito', 'gradual', 'irregular', 'saltos aislados'], 1], ['Desencadenantes', ['café o energizantes', 'alcohol', 'cocaína o estimulantes', 'descongestionante', 'salbutamol', 'estrés']], ['Riesgo cardíaco', ['enfermedad cardíaca', 'arritmia previa', 'muerte súbita en la familia', 'enfermedad tiroidea']]],
      ef: ['gen', 'cardio', 'cuello', 'resp', 'vasc'],
      no: [['Taquicardia ventricular', 'rápida y regular, con síncope o cardiopatía'], ['Fibrilación auricular nueva', 'ritmo totalmente irregular'], ['Preexcitación o QT largo', 'joven con síncope o muerte súbita familiar'], ['Tirotoxicosis', 'temblor, pérdida de peso y bocio'], ['Anemia, hipoxemia o potasio alterado', 'busca la causa antes de tratar el ritmo']],
      est: ['ECG', 'electrolitos con calcio y magnesio', 'hemograma', 'TSH', 'troponina', 'Holter', 'ecocardiograma'], dx: ['taquicardia supraventricular', 'fibrilación auricular', 'extrasístoles', 'crisis de ansiedad', 'taquicardia sinusal'], cu: 'Un ECG normal sin síntomas no descarta arritmia. Ecocardiograma si la arritmia es nueva o sospechas daño estructural',
      link: [['a', 'arritmias', 'Arritmias'], ['a', 'hiperpotasemia', 'Potasio alto'], ['c', 'gad7', 'GAD-7']], casa: ['desmayo', 'dolor de pecho', 'dificultad para respirar', 'palpitaciones que no ceden en reposo'],
      src: 'cardiovascular-disorders/symptoms-of-cardiovascular-disorders/palpitations' },

    pa_alta: { n: 'Presión alta', fr: 'cifras elevadas de presión arterial', ic: 'fa-gauge-high',
      kw: ['(?:presion|tension)(?: arterial)?(?: \\w+){0,3} (?:alta|elevada|subio|subida|disparada|altisima)', 'subi\\w* la (?:presion|tension)', '(?:presion|tension)(?: \\w+){0,3} \\d{2,3} ?/ ?\\d{2,3}', 'crisis hipertensiva', 'hipertens\\w*'],
      sin: ['dolor torácico*', 'disnea*', 'confusión*', 'debilidad o habla alterada*', 'visión borrosa*', 'convulsión*', 'disminución de la orina*', 'dolor desgarrante en la espalda*', 'cefalea', 'mareo', 'ansiedad'],
      ask: [['Posible desencadenante', ['suspendió la medicación', 'dolor', 'ansiedad', 'AINE o descongestionante', 'cocaína o estimulantes', 'exceso de sal']]],
      txt: [['basal', 'Cifras habituales', 'Presión arterial habitual: {v}']],
      ef: ['gen', 'mental', 'fuerza', 'ojos', 'cardio', 'resp', 'vasc'],
      no: [['Emergencia hipertensiva', 'PA mayor de 180/120 con daño agudo de órgano. Sin daño agudo no la bajes de golpe'], ['ACV', 'déficit focal: glucometría y TAC'], ['Disección aórtica', 'dolor desgarrante y pulsos desiguales'], ['Edema pulmonar', 'disnea, crepitantes y galope'], ['Preeclampsia', 'embarazo de más de 20 semanas o posparto']],
      est: ['repetir PA en reposo', 'ECG', 'creatinina', 'electrolitos', 'uroanálisis', 'fondo de ojo', 'TAC de cráneo', 'radiografía de tórax'], dx: ['hipertensión no controlada sin daño agudo de órgano', 'emergencia hipertensiva', 'preeclampsia'], cu: 'TAC solo con hallazgos neurológicos. Radiografía solo con dolor torácico o disnea',
      link: [['a', 'preeclampsia', 'Preeclampsia'], ['c', 'pam', 'PAM'], ['p', 'rcv', 'Control RCV']], casa: ['dolor de pecho', 'dificultad para respirar', 'debilidad, cara torcida o dificultad para hablar', 'visión borrosa o confusión', 'convulsión'],
      fue: [fmsd('hipertensión', 'cardiovascular-disorders/hypertension/hypertension')],
      src: 'cardiovascular-disorders/hypertension/hypertensive-emergencies' },

    fiebre: { n: 'Fiebre', fr: 'fiebre', ic: 'fa-temperature-high',
      kw: ['fiebre\\w*', 'calentura', 'febril', 'escalofrio\\w*', 'temperatura alta', 'dengue|malaria|paludismo', 'malestar general'],
      sin: ['confusión*', 'cefalea intensa o rigidez de cuello*', 'manchas moradas en la piel*', 'disnea*', 'dolor abdominal intenso*', 'vómito persistente*', 'sangrado*', 'disminución de la orina*', 'tos', 'odinofagia', 'disuria', 'diarrea', 'exantema', 'dolor muscular o articular', 'dolor detrás de los ojos'],
      ask: [['Exposición', ['zona de dengue', 'zona de malaria', 'agua estancada o roedores', 'contacto con tuberculosis', 'relaciones sin protección', 'contacto con enfermos']], ['Riesgo', ['quimioterapia o neutropenia', 'esteroides o inmunosupresor', 'VIH', 'válvula o dispositivo cardíaco', 'sonda o catéter', 'cirugía reciente', 'uso de drogas inyectadas']]],
      txt: [['tmax', 'Temperatura máxima', 'Temperatura máxima en casa: {v}']],
      ef: ['gen', 'mental', 'menin', 'orl', 'resp', 'cardio', 'abd', 'lumbar', 'piel', 'vasc'],
      no: [['Sepsis', 'hipotensión, taquipnea, confusión u oliguria: antibiótico sin demora'], ['Meningitis', 'cefalea, rigidez de nuca o petequias'], ['Dengue con signos de alarma', 'dolor abdominal, vómito o sangrado cuando baja la fiebre'], ['Malaria', 'estuvo en zona endémica: gota gruesa'], ['Neutropenia febril', 'quimioterapia reciente: es urgencia'], ['Endocarditis', 'soplo nuevo, válvula o drogas inyectadas']],
      est: ['hemograma', 'uroanálisis', 'gota gruesa', 'NS1 o serología de dengue', 'hemocultivos', 'lactato', 'radiografía de tórax', 'función hepática y renal', 'punción lumbar'], dx: ['síndrome febril en estudio', 'dengue sin signos de alarma', 'dengue con signos de alarma', 'infección respiratoria viral', 'infección urinaria', 'neumonía', 'sepsis'], cu: 'Un adulto sano, estable y sin foco casi siempre puede observarse en casa sin exámenes. Gota gruesa si estuvo en zona de malaria',
      link: [['a', 'sepsis', 'Sepsis'], ['t', 'dengue', 'Dengue'], ['c', 'news2', 'NEWS2'], ['t', 'infectologia', 'Infectología']], casa: ['dolor abdominal intenso', 'vómito que no para', 'sangrado o manchas moradas', 'mucho sueño, confusión o desmayo', 'dificultad para respirar', 'orina muy poco'],
      fue: [fmsd('dengue', 'infectious-diseases/arboviruses-arenaviridae-and-filoviridae/dengue')],
      src: 'infectious-diseases/biology-of-infectious-disease/fever' },

    lumbar: { n: 'Dolor de espalda o cuello', fr: 'dolor de espalda', ic: 'fa-person-burst', dolor: 1,
      kw: [...D('espalda|cintura|lumbar|columna|cuello|rinon|rinones|cadera|ciatica'), 'lumbalgia|lumbago|cervicalgia|dorsalgia|ciatica', 'espasmo muscular', 'torticolis'],
      loc: ['lumbar', 'dorsal', 'cervical', 'derecha', 'izquierda', 'línea media'], tipo: ['opresivo', 'punzante', 'eléctrico', 'desgarrante'], irr: ['pierna derecha', 'pierna izquierda', 'glúteo', 'brazo', 'ingle'],
      emp: ['movimiento', 'carga de peso', 'sedestación', 'reposo nocturno', 'tos o esfuerzo'], mej: ['reposo', 'movimiento', 'calor local', 'analgésicos'],
      sin: ['debilidad de las piernas*', 'adormecimiento en silla de montar*', 'retención o escape de orina o heces*', 'fiebre*', 'pérdida de peso*', 'dolor nocturno que no deja dormir*', 'trauma importante*', 'dolor súbito y desgarrante*', 'hormigueo', 'síntomas urinarios'],
      ask: [['Condiciones de riesgo', ['cáncer', 'esteroides o inmunosupresión', 'osteoporosis', 'uso de drogas inyectadas', 'anticoagulante', 'aneurisma conocido', 'cirugía de columna']], ['Oficio', ['carga peso', 'trabajo sentado', 'conductor', 'accidente laboral']]],
      ef: ['colum', 'fuerza', 'sens', 'recto', 'abd', 'lumbar', 'vasc'],
      no: [['Cauda equina', 'silla de montar, retención urinaria o esfínter débil: resonancia y cirugía urgentes'], ['Aneurisma aórtico', 'más de 65 años, masa pulsátil o hipotensión'], ['Infección espinal', 'fiebre, drogas inyectadas o inmunosupresión'], ['Metástasis o fractura', 'cáncer, osteoporosis, esteroides o dolor nocturno'], ['Pielonefritis o cólico renal', 'puño percusión positiva']],
      est: ['ninguno: menos de 4 a 6 semanas y sin signos de alarma', 'uroanálisis', 'radiografía de columna', 'resonancia de columna', 'hemograma, VSG y proteína C reactiva', 'prueba de embarazo'], dx: ['lumbalgia mecánica', 'lumbalgia con radiculopatía', 'cervicalgia mecánica', 'cólico renal', 'sospecha de cauda equina'], cu: 'Sin signos de alarma y con menos de 4 a 6 semanas no hace falta ninguno. Resonancia sin demora si hay déficit neurológico',
      link: [['c', 'canadian-cspine', 'Columna cervical'], ['p', 'incapacidad', 'Incapacidad']], casa: ['debilidad en las piernas', 'adormecimiento en genitales o entre las piernas', 'no logra orinar o se le escapa la orina o la materia fecal', 'fiebre', 'dolor que no deja dormir'],
      src: 'musculoskeletal-and-connective-tissue-disorders/neck-and-back-pain/evaluation-of-neck-and-back-pain' },

    vomito_diarrea: { n: 'Vómito o diarrea', fr: 'vómito y/o diarrea', ic: 'fa-toilet-paper',
      kw: ['vomit\\w*', 'trasboc\\w*|devuelve|devolviendo', 'nausea\\w*', 'diarrea\\w*', 'soltura|churria\\w*|dano de estomago|flojo del estomago|suelto del estomago|chorrillo', 'intoxica\\w* (?:con )?(?:comida|alimento)', 'deshidrat\\w*', 'gastroenteritis'],
      sin: ['intolerancia a los líquidos*', 'disminución de la orina*', 'somnolencia o confusión*', 'sangre en la materia fecal*', 'vómito con sangre o verde*', 'distensión abdominal*', 'dolor abdominal intenso*', 'cefalea o rigidez de cuello*', 'fiebre', 'dolor abdominal leve'],
      ask: [['Predomina', ['vómito', 'diarrea', 'ambos'], 1], ['Exposición', ['alimento sospechoso', 'otros enfermos en casa', 'agua no potable', 'viaje', 'antibiótico reciente', 'cannabis frecuente']], ['Condiciones de riesgo', ['diabetes', 'embarazo', 'adulto mayor', 'enfermedad renal', 'diurético o IECA', 'cirugía abdominal previa', 'golpe en la cabeza']]],
      txt: [['nvom', 'Vómitos en 24 horas', 'Vómitos en 24 horas: {v}'], ['ndep', 'Deposiciones en 24 horas', 'Deposiciones en 24 horas: {v}']],
      ef: ['gen', 'abd', 'vasc', 'mental', 'menin', 'fontanela'],
      no: [['Deshidratación grave o choque', 'letargo, llenado capilar lento u oliguria'], ['Obstrucción', 'distensión, vómito verde y sin gases'], ['Abdomen agudo', 'dolor intenso o irritación peritoneal'], ['Cetoacidosis', 'sed, poliuria y respiración profunda: glucometría'], ['Causa neurológica', 'cefalea, trauma o rigidez de nuca, sin diarrea'], ['Embarazo', 'prueba en toda mujer en edad fértil']],
      est: ['glucometría', 'electrolitos', 'creatinina', 'prueba de embarazo', 'uroanálisis', 'hemograma', 'coproscópico y coprocultivo', 'radiografía de abdomen'], dx: ['gastroenteritis aguda sin deshidratación', 'gastroenteritis aguda con deshidratación', 'diarrea aguda con sangre', 'vómito asociado al embarazo'], cu: 'Diarrea de menos de 4 días: por lo general, sin exámenes. Vómito grave, de más de un día o con deshidratación: electrolitos, función renal y glucosa',
      link: [['a', 'deshidratacion', 'Deshidratación'], ['a', 'cetoacidosis', 'Cetoacidosis'], ['c', 'liquidos-ped', 'Líquidos en niños']], casa: ['no logra tomar líquidos', 'orina muy poco', 'mucho sueño o confusión', 'sangre en el vómito o la materia fecal', 'dolor fuerte o abdomen hinchado', 'ojos hundidos o llanto sin lágrimas'],
      fue: [fmsd('diarrea', 'gastrointestinal-disorders/symptoms-of-gastrointestinal-disorders/diarrhea')],
      src: 'gastrointestinal-disorders/symptoms-of-gastrointestinal-disorders/nausea-and-vomiting' },

    mareo: { n: 'Mareo o vértigo', fr: 'mareo', ic: 'fa-rotate',
      kw: ['mare\\w*', 'vertigo', 'vahid\\w*', 'todo (?:me |le )?da vueltas|da vueltas (?:todo|la cabeza)', 'inestabilidad'],
      sin: ['incapacidad para caminar*', 'debilidad, visión doble o habla alterada*', 'dolor de cabeza o cuello*', 'pérdida de la conciencia*', 'síntoma continuo e intenso por más de una hora*', 'dolor torácico o palpitaciones*', 'pérdida de audición', 'tinnitus', 'náuseas o vómito'],
      ask: [['Lo describe como', ['todo gira', 'casi desmayo', 'inestabilidad al caminar', 'cabeza liviana'], 1], ['Aparece con', ['girar en la cama o mover la cabeza', 'bipedestación', 'sin desencadenante'], 1], ['Riesgo', ['hipertensión', 'diabetes', 'fibrilación auricular', 'ACV previo', 'medicamento nuevo', 'infección viral reciente']]],
      ef: ['mental', 'coord', 'ojos', 'fuerza', 'oido', 'cardio', 'vasc'],
      no: [['ACV cerebeloso o de tronco', 'no camina, nistagmo que cambia de dirección o impulso cefálico normal con vértigo continuo'], ['Disección vertebral', 'dolor de cuello o cabeza con desequilibrio'], ['Arritmia o hemorragia', 'casi desmayo, palpitaciones o melenas'], ['Hipoglucemia', 'glucometría en todos']],
      est: ['glucometría', 'ECG', 'PA acostado y de pie', 'maniobra de Dix-Hallpike', 'hemograma', 'resonancia de cráneo', 'TAC de cráneo'], dx: ['vértigo posicional paroxístico benigno', 'neuritis vestibular', 'enfermedad de Ménière', 'hipotensión ortostática', 'vértigo de probable origen central'], cu: 'Casi siempre se diagnostica con la historia y el examen. Con signos centrales, resonancia de inmediato; el TAC es la alternativa',
      link: [['a', 'ictus', 'Código ictus'], ['t', 'neurologico', 'Examen neurológico']], casa: ['no logra caminar', 'debilidad, visión doble o dificultad para hablar', 'dolor súbito de cabeza o cuello', 'desmayo', 'vómito que no para'],
      src: 'ear,-nose,-and-throat-disorders/approach-to-the-patient-with-ear-problems/dizziness-and-vertigo' },

    edema: { n: 'Hinchazón de piernas o del cuerpo', fr: 'edema', ic: 'fa-shoe-prints',
      kw: ['(?:hinch\\w*|inflam\\w*|edema\\w*)(?: \\w+){0,4} (?:pierna\\w*|pies?|tobillo\\w*|cuerpo|pantorrilla|manos)', '(?:pierna\\w*|pies?|tobillo\\w*)(?: \\w+){0,3} (?:hinchad\\w*|inflamad\\w*)', '\\bedema\\w*', 'retencion de liquidos', 'trombosis'],
      sin: ['inicio súbito*', 'dolor en una sola pierna*', 'disnea*', 'dolor torácico o hemoptisis*', 'fiebre*', 'ictericia o abdomen crecido*', 'ortopnea*', 'orina espumosa', 'aumento de peso', 'disminución de la orina'],
      ask: [['Distribución', ['una pierna', 'ambas piernas', 'cara y párpados', 'todo el cuerpo'], 1], DX_TEP, ['Antecedentes que orientan', ['falla cardíaca', 'enfermedad renal', 'cirrosis', 'várices', 'amlodipino', 'AINE', 'esteroides']]],
      ef: ['ext', 'resp', 'cardio', 'cuello', 'abd', 'piel', 'vasc'],
      no: [['Trombosis venosa profunda', 'una sola pierna, súbita y dolorosa'], ['Embolia pulmonar', 'edema más disnea o dolor torácico'], ['Fascitis necrosante', 'dolor desproporcionado, fiebre o crepitación'], ['Falla cardíaca', 'ortopnea, yugulares llenas y crepitantes'], ['Preeclampsia', 'embarazo de más de 20 semanas: toma la PA'], ['Síndrome nefrótico', 'párpados hinchados y proteinuria']],
      est: ['uroanálisis', 'creatinina', 'albúmina', 'función hepática', 'BNP', 'ECG', 'radiografía de tórax', 'Doppler venoso', 'dímero D', 'ecocardiograma'], dx: ['trombosis venosa profunda', 'falla cardíaca descompensada', 'celulitis', 'insuficiencia venosa', 'edema por medicamentos', 'síndrome nefrótico'], cu: 'Una sola pierna: Doppler. Generalizado: orina, creatinina, albúmina y función hepática',
      link: [['c', 'wellstvp', 'Wells TVP'], ['a', 'tep', 'TEP']], casa: ['dificultad para respirar', 'dolor de pecho', 'la pierna duele más, está caliente o roja', 'fiebre', 'orina muy poco'],
      src: 'cardiovascular-disorders/symptoms-of-cardiovascular-disorders/edema' },

    articular: { n: 'Dolor en una articulación', fr: 'dolor articular', ic: 'fa-bone', dolor: 1,
      kw: [...D('rodillas?|tobillos?|hombros?|codos?|munecas?|articulacion\\w*|coyunturas?|dedos?|huesos?'), 'artritis|artralgia|gota\\b'],
      loc: ['rodilla', 'tobillo', 'cadera', 'hombro', 'codo', 'muñeca', 'mano', 'primer dedo del pie', 'derecha', 'izquierda'], tipo: ['punzante', 'opresivo', 'pulsátil'], irr: [],
      emp: ['movimiento', 'apoyo', 'reposo'], mej: ['reposo', 'analgésicos', 'movimiento'],
      sin: ['fiebre*', 'articulación roja, caliente e hinchada*', 'incapacidad para mover la articulación*', 'herida o celulitis cercana*', 'secreción genital*', 'rigidez matutina', 'exantema', 'ojo rojo', 'diarrea reciente'],
      ask: [['Riesgo', ['anticoagulante o trastorno de coagulación', 'inmunosupresión o diabetes', 'uso de drogas inyectadas', 'prótesis articular', 'gota previa', 'diurético', 'trauma reciente', 'relaciones sin protección']]],
      ef: ['artic', 'piel', 'vasc', 'gen', 'ojos'],
      no: [['Artritis séptica', 'articulación caliente con derrame, con o sin fiebre: punciona antes del antibiótico'], ['Artritis gonocócica', 'joven sexualmente activo'], ['Hemartrosis', 'trauma, anticoagulante o hemofilia'], ['Fractura oculta', 'no puede apoyar'], ['Osteomielitis', 'fiebre y dolor óseo sin derrame']],
      est: ['artrocentesis con recuento, Gram, cultivo y cristales', 'radiografía', 'VSG y proteína C reactiva'], dx: ['artritis gotosa aguda', 'osteoartrosis', 'artritis séptica', 'bursitis', 'tendinopatía', 'artritis viral'], cu: 'Si hay derrame, la punción es obligatoria. El ácido úrico en sangre no diagnostica gota y la VSG no distingue una artritis séptica',
      link: [['c', 'ottawa-rodilla', 'Ottawa rodilla'], ['c', 'ottawa-tobillo', 'Ottawa tobillo']], casa: ['fiebre', 'articulación más roja, caliente o hinchada', 'no puede moverla ni apoyar', 'escalofríos o mal estado general'],
      src: 'musculoskeletal-and-connective-tissue-disorders/pain-in-and-around-joints/pain-in-and-around-a-single-joint' },

    garganta: { n: 'Dolor de garganta', fr: 'odinofagia', ic: 'fa-head-side-cough',
      kw: [...D('garganta|tragar|amigdalas?'), 'amigdalitis|faringitis|odinofagia', 'garganta'],
      sin: ['dificultad para respirar o estridor*', 'babeo o incapacidad para tragar saliva*', 'voz apagada, como con algo caliente en la boca*', 'dificultad para abrir la boca*', 'hinchazón del cuello*', 'fiebre', 'tos', 'rinorrea', 'ronquera', 'exantema', 'cansancio por semanas'],
      ask: [['Exposición', ['contacto con amigdalitis', 'sexo oral sin protección', 'vacunas incompletas']]],
      ef: ['orl', 'cuello', 'oido', 'resp', 'abd', 'piel'],
      no: [['Epiglotitis', 'dolor grave, babeo o estridor con garganta casi normal: no uses bajalenguas'], ['Absceso periamigdalino', 'trismo, voz apagada y úvula desviada'], ['Absceso profundo del cuello', 'rigidez, hinchazón y mal estado general'], ['Difteria', 'membrana gris que sangra al retirarla'], ['Mononucleosis', 'cansancio, adenopatías y esplenomegalia']],
      est: ['ninguno por ahora', 'prueba rápida de estreptococo', 'cultivo de garganta', 'prueba de mononucleosis', 'TAC de cuello con contraste'], dx: ['faringitis viral', 'faringoamigdalitis bacteriana', 'absceso periamigdalino', 'mononucleosis infecciosa'], cu: 'Centor de 0 o 1: se presume viral. Con 2 o más, haz la prueba. TAC solo si no queda clara la extensión de un absceso',
      link: [['c', 'centor', 'Centor'], ['t', 'infectologia', 'Infectología']], casa: ['dificultad para respirar', 'babeo o no logra tragar líquidos', 'no logra abrir la boca', 'hinchazón del cuello', 'fiebre que no cede'],
      src: 'ear,-nose,-and-throat-disorders/approach-to-the-patient-with-nasal-and-pharyngeal-symptoms/sore-throat' },

    tos: { n: 'Tos o gripa', fr: 'tos', ic: 'fa-virus',
      kw: ['\\btos\\b', 'tosi\\w*|tose\\b', 'flema\\w*', 'grip[ae]\\w*', 'resfriad\\w*', 'congestion nasal|mocos?|moquea', 'hemoptisis', 'bronquitis|neumonia'],
      sin: ['disnea*', 'hemoptisis*', 'pérdida de peso*', 'fiebre persistente*', 'sudoración nocturna*', 'dolor torácico al respirar*', 'expectoración', 'rinorrea', 'odinofagia', 'sibilancias', 'ardor retroesternal', 'tos en accesos o con vómito'],
      ask: [['Tos', ['seca', 'con flema clara', 'con flema amarilla o verde', 'nocturna', 'más de 15 días'], 1], ['Riesgo', ['contacto con tuberculosis', 'VIH o inmunosupresión', 'tabaquismo', 'humo de leña', 'asma o EPOC', 'IECA (enalapril, captopril)', 'privación de la libertad']]],
      ef: ['gen', 'resp', 'orl', 'cuello', 'cardio'],
      no: [['Neumonía', 'fiebre, taquipnea, crepitantes o saturación baja'], ['Tuberculosis', 'más de 15 días, pérdida de peso, sudor nocturno o hemoptisis'], ['Falla cardíaca', 'peor al acostarse, con edema y crepitantes'], ['Embolia pulmonar', 'dolor al respirar, disnea y taquicardia'], ['Cuerpo extraño', 'niño con tos súbita y sin gripa'], ['Cáncer de pulmón', 'fumador con cambio de la tos o hemoptisis']],
      est: ['ninguno por ahora', 'radiografía de tórax', 'baciloscopia o prueba molecular para tuberculosis', 'prueba de VIH', 'espirometría'], dx: ['rinofaringitis viral', 'bronquitis aguda', 'neumonía adquirida en la comunidad', 'crisis de asma', 'tos por IECA', 'sintomático respiratorio en estudio'], cu: 'Sin signos de alarma puedes tratar sin exámenes. Radiografía si hay disnea, hemoptisis, pérdida de peso o sospecha de neumonía',
      link: [['c', 'curb65', 'CURB-65'], ['t', 'infectologia', 'Infectología']], casa: ['dificultad para respirar', 'tos con sangre', 'fiebre que no cede', 'dolor de pecho al respirar', 'confusión o mucho sueño'],
      fue: [fmsd('tuberculosis', 'infectious-diseases/mycobacteria/tuberculosis-tb')],
      src: 'pulmonary-disorders/symptoms-of-pulmonary-disorders/cough-in-adults' },

    general: { n: 'Otro motivo', fr: '', ic: 'fa-stethoscope', dolor: 1, kw: [],
      loc: [], tipo: ['opresivo', 'punzante', 'urente', 'cólico', 'pulsátil'], irr: [], emp: ['esfuerzo', 'movimiento', 'comidas', 'reposo'], mej: ['reposo', 'analgésicos'],
      sin: ['fiebre*', 'pérdida de peso*', 'dolor torácico*', 'disnea*', 'síncope*', 'confusión*', 'sangrado*', 'dolor intenso*', 'vómito', 'diarrea', 'tos', 'cefalea', 'cansancio'], ask: [],
      txt: [['queja', 'Síntoma principal, en palabras médicas', '']],
      ef: ['gen', 'cardio', 'resp', 'abd', 'ext', 'mental', 'piel'], no: [['Signos vitales alterados', 'no dejes salir a nadie con signos vitales anormales sin explicación'], ['Embarazo', 'prueba en toda mujer en edad fértil con síntomas']],
      est: ['hemograma', 'uroanálisis', 'glucometría', 'creatinina', 'ECG'], dx: [], link: [['t', 'semiologia', 'Semiología'], ['c', 'news2', 'NEWS2']], casa: ['fiebre persistente', 'dificultad para respirar', 'dolor intenso', 'desmayo o confusión', 'sangrado', 'vómito que no para'] }
  };

  /* ---------- Notas que no nacen de un motivo: [clave, etiqueta, tipo, frase u opciones] ----------
     Tipos: t texto, a texto largo, u una opción, m varias. {v} es el valor. */
  const PLAN = ['analgesia', 'hidratación', 'antibiótico', 'observación en urgencias', 'hospitalización', 'remisión a mayor nivel', 'interconsulta', 'egreso con recomendaciones', 'control ambulatorio', 'signos de alarma explicados', 'incapacidad', 'notificación a SIVIGILA'];
  const VITALES = { id: 'sv', t: 'Signos vitales', sv: 1 };
  const NOTAS = {
    evolucion: { n: 'Evolución', ic: 'fa-bed-pulse', kw: ['^evolucion', 'nota de evolucion', 'evolucion (?:medica|diaria)'], secs: [
      { id: 'enc', t: 'Contexto', c: [['dia', 'Día de hospitalización', 't', 'Día {v} de hospitalización'], ['dxs', 'Diagnósticos activos', 'a', 'con diagnósticos de {v}']], une: ', ' },
      { id: 'sub', t: 'Subjetivo', c: [['est', 'Frente a ayer', 'u', 'Refiere {v}', ['mejoría', 'síntomas iguales', 'empeoramiento']], ['sint', 'Síntomas de hoy', 't', 'Hoy presenta {v}'], ['oral', 'Vía oral', 'u', 'Vía oral: {v}', ['tolera', 'tolera parcialmente', 'no tolera', 'nada vía oral por orden']], ['diu', 'Diuresis', 'u', 'Diuresis: {v}', ['conservada', 'disminuida', 'por sonda']], ['dep', 'Deposición', 'u', 'Deposición: {v}', ['presente', 'ausente', 'diarreica']], ['noc', 'Sueño y dolor', 't', 'Sueño y dolor: {v}']] },
      { ...VITALES, extra: [['bal', 'Balance de líquidos 24 h', 't', 'Balance de líquidos: {v}'], ['gu', 'Gasto urinario', 't', 'Gasto urinario: {v}']] },
      { id: 'ef', t: 'Examen físico', ef: ['gen', 'cardio', 'resp', 'abd', 'ext', 'mental'] },
      { id: 'par', t: 'Paraclínicos', c: [['lab', 'Resultados nuevos y tendencia', 'a', '{v}'], ['cult', 'Cultivos', 't', 'Cultivos: {v}']] },
      { id: 'ana', t: 'Análisis por problemas', c: [['p1', 'Problema 1: estado y razón', 'a', '1. {v}'], ['p2', 'Problema 2', 'a', '2. {v}'], ['p3', 'Problema 3', 'a', '3. {v}']], une: '\n' },
      { id: 'plan', t: 'Plan', c: [['pl', 'Hoy', 'm', 'Plan: {v}', ['continuar igual manejo', 'ajustar tratamiento', 'paso a vía oral', 'retirar sonda vesical', 'retirar catéter', 'control de laboratorios', 'interconsulta', 'movilización temprana', 'profilaxis de trombosis', 'remisión a mayor nivel', 'preparar egreso']], ['atb', 'Antibiótico y día', 't', 'Antibiótico: {v}'], ['pdet', 'Órdenes en detalle', 'a', '{v}'], ['falta', 'Qué le falta para irse', 't', 'Pendiente para egreso: {v}']] }],
      no: [['¿Todavía lo necesita?', 'revisa a diario sonda, catéter, antibiótico, oxígeno y protector gástrico'], ['Trombosis', 'define la profilaxis todos los días'], ['Medicamentos', 'ajusta a la función renal de hoy'], ['Egreso', 'escribe qué falta para irse'], ['Registro', 'fecha, hora, nombre completo y firma. Sin siglas, tachones ni espacios en blanco, y apenas termines de atender']],
      fue: [R1995, pub('Vincent 2005, revisión diaria del paciente crítico', '10.1097/01.ccm.0000165962.16682.46'), pub('Meddings 2014, retiro de la sonda', '10.1136/bmjqs-2012-001774')] },
    egreso: { n: 'Egreso', ic: 'fa-door-open', kw: ['^egreso', 'nota de egreso', '^alta (?:medica|hospitalaria)'], secs: [
      { id: 'enc', t: 'Contexto', c: [['dias', 'Días de estancia', 't', 'Egresa tras {v} días de hospitalización']] },
      { id: 'dx', t: 'Diagnósticos de egreso', c: [['dxp', 'Principal', 't', '1. {v}'], ['dxo', 'Otros', 'a', '2. {v}']], une: '\n' },
      { id: 'res', t: 'Resumen de la estancia', c: [['ing', 'Por qué ingresó', 'a', 'Ingresó por {v}'], ['man', 'Manejo y procedimientos', 'a', 'Se manejó con {v}'], ['evo', 'Evolución', 'u', 'Evolución {v}', ['satisfactoria', 'con complicaciones']], ['com', 'Complicaciones', 't', 'Complicaciones: {v}']] },
      { ...VITALES, t: 'Signos vitales al egreso' }, { id: 'ef', t: 'Examen al egreso', ef: ['gen', 'cardio', 'resp', 'abd', 'mental'] },
      { id: 'med', t: 'Medicamentos', c: [['nue', 'Nuevos: dosis, frecuencia, fecha en que terminan y para qué', 'a', 'Nuevos: {v}'], ['sig', 'Continúan (si cambió la dosis, di por qué)', 'a', 'Continúan: {v}'], ['sus', 'Se suspenden y por qué', 't', 'Se suspenden: {v}']], une: '\n' },
      { id: 'pen', t: 'Seguimiento', c: [['ctl', 'Control: dónde y cuándo', 't', 'Control: {v}'], ['pend', 'Resultados pendientes y quién los revisa', 'a', 'Pendiente: {v}'], ['hal', 'Hallazgos incidentales por estudiar', 'a', 'Hallazgos por estudiar: {v}'], ['alar', 'Signos de alarma explicados', 'a', 'Consultar por urgencias si presenta: {v}']], une: '\n' }],
      no: [['Conciliación', 'di qué es nuevo, qué sigue, qué se suspende y la razón de cada cambio'], ['Pendientes', 'todo cultivo o biopsia necesita un responsable con nombre'], ['Signos vitales', 'salir con uno o más alterados se asocia a más muerte y reingreso a 30 días. Si decides el egreso, escribe por qué'], ['Comprensión', 'pide que repita las indicaciones con sus palabras']],
      fue: [pub('Silver 2022, qué debe traer el resumen de egreso', '10.1097/PTS.0000000000000809'), pub('Chatterton 2024, resumen de egreso', '10.1007/s11606-023-08541-5'), pub('Nguyen 2017, signos vitales al egreso', '10.1007/s11606-016-3826-8'), pub('Oh 2021, repetir con sus palabras', '10.1097/PTS.0000000000000596'), R1995] },
    sutura: { n: 'Sutura', ic: 'fa-bandage', kw: ['\\bsutur\\w*', 'coger puntos|cogerle puntos'], secs: [
      { id: 'her', t: 'Herida', c: [['mec', 'Mecanismo', 't', 'Herida por {v}'], ['sit', 'Sitio', 't', 'localizada en {v}'], ['tam', 'Longitud (cm)', 't', 'de {v} cm'], ['hev', 'Horas de evolución', 't', 'con {v} horas de evolución']], une: ', ' },
      { id: 'ef', t: 'Exploración', ef: ['herida', 'vasc'] },
      { id: 'pro', t: 'Procedimiento', c: [['con', 'Consentimiento', 'u', 'Previo consentimiento {v}', ['informado escrito', 'informado verbal', 'del acudiente']], ['ane', 'Anestésico, concentración y volumen', 't', 'Anestesia local con {v}'], ['lav', 'Lavado', 't', 'Lavado con {v}'], ['ext', 'Cuerpo extraño', 'u', 'Exploración: {v}', ['sin cuerpo extraño', 'se retira cuerpo extraño']], ['sut', 'Material y calibre', 't', 'Cierre con {v}'], ['pun', 'Número y tipo de puntos', 't', '{v}'], ['hem', 'Resultado', 'm', 'Se obtiene {v}', ['hemostasia', 'bordes afrontados', 'buena tolerancia', 'función distal conservada']]] },
      { id: 'pos', t: 'Indicaciones', c: [['tet', 'Tétanos', 'u', 'Profilaxis antitetánica: {v}', ['al día', 'se aplica toxoide', 'se aplica toxoide e inmunoglobulina']], ['atb', 'Antibiótico', 't', 'Antibiótico: {v}'], ['ret', 'Días para retirar los puntos', 't', 'Retiro de puntos en {v} días'], ['cur', 'Cuidados', 'm', 'Se indica {v}', ['mantener seca la herida', 'curación diaria', 'elevar la extremidad', 'consultar si hay pus, fiebre, calor o dolor que aumenta']]] }],
      no: [['Antes de la anestesia', 'examina sensibilidad, movilidad y pulso distal, y escríbelo'], ['Cuerpo extraño', 'vidrio o metal: radiografía. Madera o plástico casi no se ven: ecografía o TAC'], ['Tiempo para cerrar', 'herida limpia hasta 6 a 8 horas; en cara y cuero cabelludo, hasta 12 a 24. Tardía o contaminada: déjala abierta y ciérrala a los 3 a 5 días si no se infectó'], ['No la cierres', 'heridas por punción, por proyectil de alta velocidad, mordeduras humanas y mordeduras en mano o pie'], ['Tendón, nervio o articulación', 'prueba el movimiento completo y define quién lo repara antes de cerrar'], ['Tétanos con esquema completo', 'herida limpia y pequeña: refuerzo si pasaron 10 años o más. Sucia o profunda: 5 años o más'], ['Tétanos con esquema incompleto o desconocido', 'vacuna siempre, e inmunoglobulina si la herida es sucia o profunda'], ['Retiro de puntos', 'cara 3 a 5 días; tronco y brazos 7 a 10; manos, codo, rodilla y pierna 10 a 12']], link: [['a', 'rabia_tetanos', 'Rabia y tétanos']],
      fue: [fmsd('heridas', 'injuries-poisoning/lacerations/lacerations'), fmsd('mordeduras', 'injuries-poisoning/bites-and-stings/human-and-mammal-bites'), ['CDC: tétanos en heridas', 'https://www.cdc.gov/tetanus/hcp/clinical-guidance/index.html']] },
    prenatal: { n: 'Control prenatal', ic: 'fa-person-pregnant', sexo: 'F', kw: ['control (?:prenatal|de(?:l)? embarazo)', 'prenatal'], secs: [
      { id: 'enc', t: 'Gestación', c: [['gpac', 'Gestaciones, partos, abortos y cesáreas', 't', 'Fórmula obstétrica: {v}'], ['eg', 'Edad gestacional', 't', 'Edad gestacional: {v}'], ['egm', 'Calculada por', 'u', 'Calculada por {v}', ['fecha de última menstruación', 'ecografía del primer trimestre', 'otra ecografía']], ['nc', 'Control número', 't', 'Control prenatal número {v}'], ['rie', 'Factores de riesgo', 'm', 'Factores de riesgo: {v}', ['ninguno', 'preeclampsia previa', 'hipertensión crónica', 'diabetes', 'enfermedad renal crónica', 'enfermedad autoinmune', 'primer embarazo', 'embarazo múltiple', 'familiar con preeclampsia', 'menor de 16 o mayor de 35 años', 'cesárea previa', 'parto pretérmino previo', 'trombosis previa', 'Rh negativo']], ['hh', 'Escala de Herrera y Hurtado, cada trimestre', 't', 'Escala de riesgo biopsicosocial de Herrera y Hurtado: {v}']] },
      { id: 'sub', t: 'Síntomas', tri: ['cefalea intensa*', 'visión borrosa o luces*', 'dolor en la boca del estómago*', 'sangrado vaginal*', 'salida de líquido*', 'contracciones*', 'disminución de movimientos fetales*', 'fiebre*', 'ardor al orinar*', 'edema de cara o manos*', 'zumbido de oídos*', 'flujo vaginal'], c: [['mov', 'Movimientos fetales', 'u', 'Movimientos fetales: {v}', ['presentes', 'disminuidos', 'aún no los percibe']]] },
      { ...VITALES, extra: [['au', 'Altura uterina', 't', 'Altura uterina: {v}'], ['fcf', 'Frecuencia cardíaca fetal', 't', 'FCF: {v}'], ['pres', 'Presentación', 'u', 'Presentación: {v}', ['cefálica', 'podálica', 'transversa']]] },
      { id: 'par', t: 'Paraclínicos', c: [['rh', 'Hemoclasificación', 't', 'Hemoclasificación: {v}'], ['vih', 'VIH', 'u', 'VIH: {v}', ['no reactivo', 'reactivo', 'pendiente']], ['sif', 'Sífilis', 'u', 'Sífilis: {v}', ['no reactiva', 'reactiva', 'pendiente']], ['hb', 'Hepatitis B', 'u', 'Hepatitis B: {v}', ['negativa', 'positiva', 'pendiente']], ['hem', 'Hemoglobina', 't', 'Hemoglobina: {v}'], ['uro', 'Urocultivo', 't', 'Urocultivo: {v}'], ['glu2', 'Glucemia o curva de tolerancia con 75 g', 't', 'Glucosa: {v}'], ['tox', 'Toxoplasma', 't', 'Toxoplasma: {v}'], ['egb', 'Estreptococo B (semana 35 a 37)', 'u', 'Estreptococo del grupo B: {v}', ['negativo', 'positivo', 'pendiente']], ['eco', 'Ecografía', 'a', 'Ecografía: {v}']] },
      { id: 'plan', t: 'Análisis y plan', c: [['ana', 'Análisis', 'a', '{v}'], ['pl', 'Conducta', 'm', 'Conducta: {v}', ['ácido fólico', 'calcio', 'hierro', 'ácido acetilsalicílico en dosis baja', 'vacunación', 'laboratorios del trimestre', 'ecografía', 'curso de preparación para la maternidad', 'remisión a alto riesgo', 'signos de alarma explicados']], ['ctl', 'Próximo control', 't', 'Próximo control: {v}']] }],
      no: [['Preeclampsia', 'PA en todos los controles. 140/90 o más en dos tomas separadas 4 horas, o 160/110 en una sola: hospital de inmediato'], ['Ácido acetilsalicílico', '75 a 100 mg desde la semana 12 hasta el parto con un riesgo alto (preeclampsia previa, hipertensión crónica, diabetes, enfermedad renal o autoinmune) o dos moderados'], ['Primer control', 'urocultivo, hemograma, hemoclasificación, glicemia, VIH, sífilis, hepatitis B y toxoplasma. Rubéola si no tiene vacuna. Gota gruesa y Chagas en zona endémica'], ['Cada trimestre', 'prueba rápida de VIH y de sífilis. Toxoplasma cada mes si es seronegativa'], ['Ecografías', 'semana 10 y 6 días a 13 y 6 días, y semana 18 a 23 y 6 días'], ['Semana 24 a 28', 'curva de tolerancia con 75 g. En la 28, hemograma y preguntas de depresión'], ['Micronutrientes', 'ácido fólico hasta la semana 12, calcio 1.200 mg al día desde la 14, y hierro salvo hemoglobina mayor de 14'], ['Sífilis', 'prueba rápida reactiva: penicilina benzatínica en ese mismo momento si no hay alergia, y notifica'], ['Rh negativo', 'anticuerpos e inmunoglobulina anti-D en la semana 28'], ['Violencia', 'pregúntala siempre, a solas']], link: [['t', 'obstetricia', 'Obstetricia'], ['a', 'preeclampsia', 'Preeclampsia']],
      fue: [['Resolución 3280 de 2018, numeral 4.3', 'https://salud.manizales.gov.co/wp-content/uploads/2024/06/Resolucion-3280-de-2018.pdf'], fmsd('control prenatal', 'gynecology-and-obstetrics/approach-to-the-pregnant-woman-and-prenatal-care/evaluation-of-the-obstetric-patient')] },
    rcv: { n: 'Control de riesgo cardiovascular', ic: 'fa-heart-circle-check', kw: ['control(?: \\w+){0,3} (?:presion|tension|hipertens\\w*|diabet\\w*|azucar|cardiovascular|cronicos?|colesterol)', 'riesgo cardiovascular', '\\brcv\\b', 'renovar (?:la )?(?:formula|medicamentos)', 'azucar (?:alta|elevada)'], secs: [
      { id: 'enc', t: 'Motivo', c: [['dxs', 'Diagnósticos en seguimiento', 'm', 'Control de {v}', ['hipertensión arterial', 'diabetes tipo 2', 'dislipidemia', 'enfermedad renal crónica', 'enfermedad coronaria', 'falla cardíaca', 'obesidad']]] },
      { id: 'sub', t: 'Estado actual', tri: ['dolor torácico*', 'disnea*', 'síncope*', 'debilidad o habla alterada*', 'edema*', 'hipoglucemias*', 'herida en los pies*', 'visión borrosa'], c: [['adh', 'Adherencia', 'u', 'Adherencia al tratamiento: {v}', ['adecuada', 'irregular', 'suspendió']], ['efa', 'Efectos adversos', 't', 'Efectos adversos: {v}'], ['casa', 'PA o glucometrías en casa', 't', 'Mediciones en casa: {v}'], ['hab', 'Hábitos', 'm', 'Hábitos: {v}', ['no fuma', 'fuma', 'hace ejercicio regular', 'es sedentario', 'dieta baja en sal', 'dieta alta en sal o azúcar', 'consume alcohol']], ['med', 'Medicamentos y dosis', 'a', 'Medicamentos: {v}']] },
      { ...VITALES, extra: [['cc', 'Perímetro abdominal', 't', 'Perímetro abdominal: {v}']] },
      { id: 'ef', t: 'Examen físico', ef: ['gen', 'cuello', 'cardio', 'resp', 'abd', 'ext', 'vasc', 'sens'] },
      { id: 'par', t: 'Paraclínicos', c: [['a1c', 'Hemoglobina glicosilada', 't', 'HbA1c: {v}'], ['ldl', 'LDL', 't', 'LDL: {v}'], ['cre', 'Creatinina y TFG', 't', 'Creatinina y TFG: {v}'], ['rac', 'Relación albúmina/creatinina', 't', 'RAC: {v}'], ['pot', 'Potasio', 't', 'Potasio: {v}'], ['otr', 'Otros', 'a', '{v}']] },
      { id: 'ana', t: 'Análisis', c: [['mpa', 'Presión arterial', 'u', 'Presión arterial {v}', ['en meta', 'fuera de meta']], ['mgl', 'Glucemia', 'u', 'Glucemia {v}', ['en meta', 'fuera de meta']], ['mld', 'Lípidos', 'u', 'Lípidos {v}', ['en meta', 'fuera de meta']], ['ries', 'Riesgo a 10 años y escala', 't', 'Riesgo cardiovascular: {v}'], ['ana', 'Comentario', 'a', '{v}']] },
      { id: 'plan', t: 'Plan', c: [['pl', 'Conducta', 'm', 'Conducta: {v}', ['continuar igual tratamiento', 'ajustar tratamiento', 'laboratorios de control', 'ECG', 'fondo de ojo', 'examen de pies', 'nutrición', 'vacunación', 'consejería para dejar de fumar', 'remisión a especialista', 'signos de alarma explicados']], ['pdet', 'Fórmula y cambios', 'a', '{v}'], ['ctl', 'Próximo control', 't', 'Próximo control: {v}']] }],
      no: [['Antes de subir la dosis', 'confirma que la toma y busca AINE, anticonceptivos con estrógenos, sal, alcohol y mal dormir'], ['Cómo medir la PA', 'sentado, tras 5 minutos de reposo, con el brazalete a la altura del corazón. Promedia 2 o 3 tomas; la primera vez, en ambos brazos'], ['Cada año', 'creatinina, potasio, RAC y examen de pies con monofilamento. Fondo de ojo cada 1 a 2 años en diabetes'], ['Hipoglucemia', 'pregúntala con insulina, sulfonilurea o glinida. Más riesgo en mayores de 65 años y con daño renal o hepático']], link: [['c', 'framingham', 'Framingham'], ['c', 'tfg', 'TFG'], ['c', 'findrisc', 'FINDRISC']],
      fue: [fmsd('hipertensión', 'cardiovascular-disorders/hypertension/hypertension'), fmsd('diabetes', 'endocrine-and-metabolic-disorders/diabetes-mellitus-and-disorders-of-carbohydrate-metabolism/diabetes-mellitus-dm'), fmsd('medicamentos para la diabetes', 'endocrine-and-metabolic-disorders/diabetes-mellitus-and-hypoglycemia/medications-for-diabetes-mellitus-treatment')] },
    incapacidad: { n: 'Incapacidad', ic: 'fa-file-signature', kw: ['incapacidad'], secs: [
      { id: 'inc', t: 'Incapacidad', c: [['ocu', 'Ocupación', 't', 'Ocupación: {v}'], ['gru', 'Grupo de servicios', 'u', 'Grupo de servicios: {v}', ['consulta externa', 'apoyo diagnóstico y complementación terapéutica', 'internación', 'quirúrgico', 'atención inmediata']], ['mod', 'Modalidad', 'u', 'Modalidad: {v}', ['intramural', 'extramural unidad móvil', 'extramural domiciliaria', 'extramural jornada de salud', 'telemedicina']], ['dxp', 'Diagnóstico principal y código CIE', 't', 'Diagnóstico principal: {v}'], ['dxr', 'Diagnóstico relacionado y código CIE', 't', 'Diagnóstico relacionado: {v}'], ['ori', 'Presunto origen', 'u', 'Presunto origen: {v}', ['común', 'laboral']], ['cau', 'Causa que motiva la atención', 'u', 'Causa: {v}', ['enfermedad general', 'accidente de tránsito', 'otro accidente', 'accidente de trabajo', 'enfermedad laboral']], ['lim', 'Qué no puede hacer y por qué', 'a', 'Limitación funcional: {v}'], ['dia', 'Días, en número y letras', 't', 'Se otorga incapacidad por {v} días'], ['fec', 'Desde y hasta', 't', 'Vigencia: {v}'], ['pro', 'Prórroga', 'u', 'Prórroga: {v}', ['no', 'sí']], ['ret', 'Retroactiva', 'u', 'Incapacidad retroactiva: {v}', ['no', 'sí, por urgencias o internación', 'sí, por alteración mental o de la conciencia', 'sí, por evento catastrófico o terrorista']], ['rec', 'Recomendaciones', 'a', 'Recomendaciones: {v}']], une: '.\n' }],
      no: [['Coherencia', 'los días deben explicarse por la limitación que describes'], ['Máximo', '30 días por certificado. Se prorroga por periodos de hasta 30 días'], ['Prórroga', 'misma enfermedad o una relacionada, aunque cambie el código, sin más de 30 días calendario de interrupción'], ['Fecha de inicio', 'en consulta ambulatoria no hay incapacidad retroactiva. Solo por urgencias o internación, alteración mental o catástrofe, y hasta 30 días atrás'], ['También debe llevar', 'prestador, NIT, código REPS, EPS, lugar y fecha, documento del afiliado, y tu nombre, documento y firma'], ['Accidente de trabajo', 'verifica el reporte a la ARL']],
      fue: [['Decreto 2126 de 2023, artículos 2.2.3.3.2 a 2.2.3.3.5', 'https://sidn.ramajudicial.gov.co/SIDN/NORMATIVA/TEXTOS_COMPLETOS/5_DECRETOS/DECRETOS%202023/Decreto%202126%20de%202023.pdf']] }
  };

  /* ---------- Enrutador ---------- */
  const todos = { ...MOTIVOS, ...NOTAS };
  const REG = Object.entries(todos).map(([id, m]) => [id, m.kw.map((k) => new RegExp(k.startsWith('(?=') || k.startsWith('^') || k.startsWith('\\b') ? k : '\\b(?:' + k + ')'))]);
  // «No tiene fiebre» no debe llevar a fiebre; «sin aire» y «no puede hablar» sí son síntomas.
  const sinNegados = (t) => t.replace(/\b(?:no (?:ha tenido|tiene|presenta|refiere|hay)|niega|sin) (?!aire|aliento|poder|fuerza)\w+(?: (?:ni|o) \w+)*/g, ' ');
  function ruta(texto, edad) {
    const t = sinNegados(norm(texto));
    const hits = REG.map(([id, rs], i) => ({ id, i, ok: rs.some((r) => r.test(t)) })).filter((x) => x.ok);
    // Orden de MOTIVOS: primero lo que no da espera. Un control pedido por su nombre manda sobre la enfermedad que menciona.
    const pide = (id) => /^(?:evolucion|egreso|prenatal|rcv)$/.test(id) && /\b(?:control|renovar|evolucion|egreso|alta (?:medica|hospitalaria)|rcv|riesgo cardiovascular)\b/.test(t);
    hits.sort((a, b) => pide(b.id) - pide(a.id) || a.i - b.i);
    let ids = hits.map((x) => x.id);
    if (edad != null && edad < 18 && ids.includes('fiebre') && !ids.includes('fiebre_ped')) ids[ids.indexOf('fiebre')] = 'fiebre_ped';
    if (ids.includes('fiebre_ped')) ids = ids.filter((x) => x !== 'fiebre');
    return ids;
  }

  const NUM = { un: '1', una: '1', dos: '2', tres: '3', cuatro: '4', cinco: '5', seis: '6', siete: '7', ocho: '8', diez: '10', quince: '15' };
  const UNI = { minuto: 'minuto', hora: 'hora', dia: 'día', semana: 'semana', mes: 'mes', ano: 'año' };
  const plural = (n, u) => `${n} ${Number(n) === 1 ? u : u === 'mes' ? 'meses' : u + 's'}`;
  function pistas(texto) {
    const t = norm(texto), r = {};
    const cant = `(\\d{1,3}|${Object.keys(NUM).join('|')})`;
    const e = t.match(/\b(?:paciente|mujer|hombre|senora?|nin[oa]|bebe|hij[oa]|lactante|femenin[oa]|masculino|gestante|joven|adult[oa])(?: \w+){0,3}? (\d{1,3}) (ano|mes|dia)(?:e?s)?\b/) || t.match(/^(\d{1,3}) (ano)s?\b/);
    if (e && !/hace|desde/.test(e[0])) { r.edad = e[1]; r.edadu = { ano: 'años', mes: 'meses', dia: 'días' }[e[2]]; }
    const g = /\b(?:embaraz\w*|gestante|gestacion)\b/.test(t) && t.match(/(?:de |tiene )?(\d{1,2}) semanas/);
    if (g) r.sem = g[1];
    const resto = [e && r.edad && e[0], g && g[0]].filter(Boolean).reduce((x, y) => x.replace(y, ' '), t);
    const d = resto.match(new RegExp(`\\b(?:hace|desde hace|de|por|lleva|llevo|durante) (?:como |unos |unas )?${cant} (minuto|hora|dia|semana|mes|ano)(?:e?s)?\\b`));
    if (d) r.tiempo = plural(NUM[d[1]] || d[1], UNI[d[2]]);
    else if (/\bdesde ayer\b/.test(t)) r.tiempo = '1 día';
    if (/\b(?:de repente|de un momento a otro|subit[oa]|de golpe)\b/.test(t)) r.inicio = 'súbito';
    if (/\b(?:femenin[oa]|mujer|senora|nina|embarazada|gestante)\b/.test(t)) r.sexo = 'F';
    else if (/\b(?:masculino|hombre|senor|nino)\b/.test(t)) r.sexo = 'M';
    if (/\b(?:embarazada|gestante)\b/.test(t)) r.emb = 'embarazada';
    return r;
  }

  /* ---------- Redacción ---------- */
  const lista = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + (/^h?i(?!e)/i.test(a[a.length - 1]) ? ' e ' : ' y ') + a[a.length - 1]);
  const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
  const punto = (s) => (s && !/[.!?:]$/.test(s) ? s + '.' : s);
  const limpio = (s) => String(s == null ? '' : s).trim();
  const sint = (s) => s.replace(/\*$/, '');
  const alarma = (s) => /\*$/.test(s);
  // Lo exclusivo del otro sexo no se pregunta ni se escribe. Lo que nombra a ambos se queda.
  const ELLA = /vagin|menstrua|menopaus|embaraz|posparto|senos|ectópic|ovario|anticoncep|gravíd|pélvica inflam|eclampsia|aborto|trompas|uterin/i, EL = /testic|testíc|prostat|próstat|hombre/i;
  const aplica = (V, x) => !((V.sexo === 'M' && ELLA.test(x) && !EL.test(x)) || (V.sexo === 'F' && EL.test(x) && !ELLA.test(x)));
  let W = {};
  const solo = (v, ops) => (v || []).filter((x) => ops.includes(x) && aplica(W, x));

  function paciente(V) {
    let s = 'Paciente' + (V.sexo === 'F' ? ' femenina' : V.sexo === 'M' ? ' masculino' : '');
    const e = limpio(V.edad);
    if (e) s += ` de ${e} ${Number(e) === 1 ? { años: 'año', meses: 'mes', días: 'día' }[V.edadu || 'años'] : V.edadu || 'años'}`;
    if (V.sexo !== 'M' && V.emb === 'embarazada') s += ', en embarazo' + (limpio(V.sem) ? ` de ${limpio(V.sem)} semanas` : '');
    return s;
  }
  const hayPaciente = (V) => !!(V.sexo || limpio(V.edad));

  function sintomas(V, todosLs) {
    const ls = todosLs.filter((x) => aplica(V, x)), S = V.sin || {}, si = ls.filter((x) => S[sint(x)] === 1).map(sint), no = ls.filter((x) => S[sint(x)] === -1).map(sint);
    return { si, no, alarma: ls.filter((x) => alarma(x) && S[sint(x)] === 1).map(sint), faltan: ls.filter((x) => alarma(x) && !S[sint(x)]).map(sint) };
  }

  function actual(V, m) {
    const f = [], x = sintomas(V, m.sin), queja = m.fr || limpio(V.t_queja);
    const car = [];
    if (m.dolor) {
      const tipo = solo(V.tipo, m.tipo), irr = solo(V.irr, [...m.irr, 'sin irradiación']);
      if (tipo.length) car.push('de carácter ' + lista(tipo));
      if (irr.includes('sin irradiación')) car.push('sin irradiación'); else if (irr.length) car.push('con irradiación a ' + lista(irr));
      if (limpio(V.eva)) car.push(`de intensidad ${limpio(V.eva)}/10`);
    }
    const t = limpio(V.tiempo), algo = car.length || t || V.inicio || x.si.length || x.no.length;
    if (algo || (queja && hayPaciente(V))) {
      let s = paciente(V);
      if (t || V.inicio) s += `, con cuadro clínico${t ? ` de ${t} de evolución` : ''}${V.inicio ? `, de inicio ${V.inicio}` : ''}${queja ? `, consistente en ${queja}` : ''}`;
      else if (queja) s += `, quien consulta por ${queja}`;
      f.push([s, ...car].join(', '));
    }
    const sitio = m.dolor ? solo(V.loc, m.loc) : [];
    if (sitio.length) f.push('Localización: ' + lista(sitio));
    if (V.curso) f.push(`Curso ${V.curso}`);
    const emp = solo(V.emp, m.emp || []), mej = solo(V.mej, m.mej || []);
    if (emp.length) f.push('Empeora con ' + lista(emp));
    if (mej.length) f.push('Mejora con ' + lista(mej));
    if (x.si.length) f.push('Presenta además ' + lista(x.si));
    if (x.no.length) f.push('Niega ' + lista(x.no));
    m.ask.forEach(([l, ops], i) => { const v = solo(V['q' + i], [...ops, 'ninguno']); if (v.length) f.push(`${l}: ${lista(v)}`); });
    (m.txt || []).forEach(([k, , p]) => { const v = limpio(V['t_' + k]); if (v && p) f.push(p.replace('{v}', () => v)); });
    if (limpio(V.previo)) f.push('Episodios previos: ' + limpio(V.previo));
    if (limpio(V.manejo)) f.push('Manejo previo: ' + limpio(V.manejo));
    return f.map((s) => punto(cap(s))).join(' ');
  }

  const ANT = [['pat', 'Patológicos', ['hipertensión', 'diabetes', 'dislipidemia', 'asma', 'EPOC', 'falla cardíaca', 'enfermedad coronaria', 'ACV', 'enfermedad renal', 'epilepsia', 'hipotiroidismo', 'cáncer', 'VIH']], ['far', 'Medicamentos'], ['ale', 'Alergias', ['penicilina', 'AINE', 'sulfas']], ['qx', 'Quirúrgicos'], ['tox', 'Tóxicos', ['tabaquismo', 'alcohol', 'sustancias psicoactivas', 'humo de leña']], ['fam', 'Familiares', ['hipertensión', 'diabetes', 'cáncer', 'enfermedad coronaria temprana']]];
  function antecedentes(V) {
    const f = ANT.map(([k, l]) => { const v = [...(V['a_' + k] || []), limpio(V['a_' + k + '_t'])].filter(Boolean); return v.length ? `${l}: ${lista(v)}.` : ''; });
    if (V.sexo !== 'M' && limpio(V.fum)) f.push(`Fecha de última menstruación: ${limpio(V.fum)}.`);
    if (V.sexo !== 'M' && V.emb && V.emb !== 'embarazada') f.push(`Embarazo: ${V.emb}.`);
    return f.filter(Boolean).join('\n');
  }

  const SV = [['pas', 'PA sistólica'], ['pad', 'PA diastólica'], ['fc', 'FC', 'lpm'], ['fr', 'FR', 'rpm'], ['sat', 'SatO₂', '%'], ['temp', 'Temperatura', '°C'], ['glu', 'Glucometría', 'mg/dL'], ['peso', 'Peso', 'kg'], ['talla', 'Talla', 'cm']];
  function vitales(V, extra) {
    const f = [], g = (k) => limpio(V[k]);
    if (g('pas') && g('pad')) f.push(`PA ${g('pas')}/${g('pad')} mmHg`);
    SV.slice(2).forEach(([k, l, u]) => { if (g(k)) f.push(`${l} ${g(k)}${u === '%' ? '' : ' '}${u}${k === 'sat' && V.o2 ? ` con ${V.o2}` : ''}`); });
    const e = campos(V, extra || []);
    return [f.join(', '), e].filter(Boolean).map(punto).join(' ');
  }
  // Umbrales de 3 puntos de NEWS2 en mayores de 16 años; en niños y embarazo cambian con la edad y la gestación.
  function avisosVitales(V) {
    const n = (k) => (limpio(V[k]) === '' ? null : Number(limpio(V[k]).replace(',', '.'))), a = [], anos = edadAnos(V);
    const fuera = (k, l, min, max) => { const v = n(k); if (v != null && !(v >= min && v <= max)) a.push(`Revisa el dato de ${l}: ${limpio(V[k])}`); };
    fuera('pas', 'PA sistólica', 40, 300); fuera('pad', 'PA diastólica', 20, 200); fuera('fc', 'FC', 20, 300); fuera('fr', 'FR', 4, 120); fuera('sat', 'SatO₂', 40, 100); fuera('temp', 'temperatura', 25, 44); fuera('eva', 'dolor', 0, 10);
    if (n('pas') != null && n('pad') != null && n('pas') <= n('pad')) a.push('La PA sistólica debe ser mayor que la diastólica');
    if ((n('pas') == null) !== (n('pad') == null)) a.push('Completa la PA: falta una de las dos cifras');
    if (a.length) return a;
    if (n('glu') != null && n('glu') < 70) a.push('Glucosa baja: corrige ya');
    if (anos == null || anos < 16) { if (n('sat') != null && n('sat') < 92) a.push('Saturación baja'); if (anos != null && anos * 365 < 28 && n('temp') >= 38) a.push('Fiebre en menor de 28 días: estudio completo y hospitalización'); return a; }
    if (n('pas') != null && n('pas') <= 90) a.push('Hipotensión: busca choque');
    if (V.emb === 'embarazada' && V.sexo !== 'M' && (n('pas') >= 160 || n('pad') >= 110)) a.push('PA grave en embarazo: abre el algoritmo de preeclampsia');
    else if (V.emb === 'embarazada' && V.sexo !== 'M' && (n('pas') >= 140 || n('pad') >= 90)) a.push('PA alta en embarazo: descarta preeclampsia');
    else if (n('pas') > 180 || n('pad') > 120) a.push('PA mayor de 180/120: busca daño agudo de órgano');
    if (n('fc') != null && (n('fc') <= 40 || n('fc') >= 131)) a.push('Frecuencia cardíaca extrema: haz ECG');
    if (n('fr') != null && (n('fr') <= 8 || n('fr') >= 25)) a.push('Frecuencia respiratoria extrema');
    if (n('sat') != null && n('sat') <= 91) a.push('Saturación de 91 % o menos');
    if (n('temp') != null && (n('temp') <= 35 || n('temp') > 40)) a.push('Temperatura extrema');
    return a;
  }
  function edadAnos(V) { const e = limpio(V.edad).replace(',', '.'); if (e === '' || isNaN(e)) return null; return Number(e) / ({ meses: 12, días: 365 }[V.edadu] || 1); }

  function examen(V, sis) {
    const f = [...new Set([...sis, ...(V.efx || [])])].filter((k) => !(V.sexo === 'M' && k === 'gine') && !(V.sexo === 'F' && k === 'genital')).map((k) => {
      const v = V['e_' + k] || [], o = EF[k][1].flat().filter((x) => v.includes(x)), otro = limpio(V['e_' + k + '_t']);
      return o.length || otro ? `${EF[k][0]}: ${[...o, otro].filter(Boolean).join(', ')}.` : '';
    });
    return f.filter(Boolean).join('\n');
  }

  function campos(V, cs, une) {
    const f = cs.map(([k, , tipo, p, ops]) => { const v = tipo === 'm' ? lista(solo(V['c_' + k], ops)) : tipo === 'u' ? (ops.includes(V['c_' + k]) ? V['c_' + k] : '') : limpio(V['c_' + k]); return v ? p.replace('{v}', () => v) : ''; }).filter(Boolean);
    return une ? f.join(une) : f.map((s) => punto(cap(s))).join(' ');
  }

  // Recordatorios de la tarjeta que no son un diagnóstico por descartar.
  const NODX = ['Menor de 28 días', 'Riesgo inminente', 'Embarazo', 'Violencia', 'Signos vitales alterados', 'Vía aérea o cuello', 'Causa orgánica', 'Causa neurológica'];
  const descarta = (m) => m.no.map((x) => x[0]).filter((x) => !NODX.includes(x));

  const DOCS = [['nota', 'Nota de atención'], ['remision', 'Remisión'], ['turno', 'Entrega de turno'], ['paciente', 'Para el paciente']];
  const EXTRA = {
    nota: [],
    remision: [['serv', 'Servicio que necesita', 't', '{v}'], ['por', 'Por qué se remite', 'm', '{v}', ['requiere especialista', 'requiere imagen no disponible', 'requiere cirugía', 'requiere UCI', 'requiere laboratorio no disponible', 'inestabilidad']], ['tto', 'Tratamiento dado, dosis y hora', 'a', '{v}'], ['resp', 'Respuesta al tratamiento', 'u', '{v}', ['mejoría', 'sin cambios', 'deterioro']], ['tras', 'Condiciones de traslado', 'm', '{v}', ['ambulancia básica', 'ambulancia medicalizada', 'oxígeno', 'monitor', 'acceso venoso', 'inmovilización', 'acompañante']], ['acep', 'Quién acepta y hora', 't', '{v}']],
    turno: [['cama', 'Cama o ubicación', 't', '{v}'], ['est', 'Estado', 'u', '{v}', ['estable', 'en vigilancia', 'inestable']], ['tto', 'Tratamiento dado, dosis y hora', 'a', '{v}'], ['pend', 'Pendientes, con hora', 'a', '{v}'], ['plb', 'Si pasa esto, haz esto', 'a', '{v}']],
    paciente: [['med', 'Medicamentos: nombre, cuánto, cada cuánto y cuántos días', 'a', '{v}'], ['cui', 'Cuidados', 'm', '{v}', ['reposo', 'tomar abundantes líquidos', 'dieta normal', 'dieta blanda', 'no automedicarse', 'no conducir', 'curación diaria']], ['ctl', 'Control: dónde y cuándo', 't', '{v}']]
  };

  // Resolución 1995 de 1999, artículo 5: la historia clínica se escribe sin siglas. El motivo queda como lo dijo el paciente.
  const SIGLAS = { PA: 'presión arterial', FC: 'frecuencia cardíaca', FR: 'frecuencia respiratoria', FCF: 'frecuencia cardíaca fetal', 'SatO₂': 'saturación de oxígeno', TAC: 'tomografía', ECG: 'electrocardiograma', ACV: 'ataque cerebrovascular', EPOC: 'enfermedad pulmonar obstructiva crónica', VIH: 'virus de inmunodeficiencia humana', ITS: 'infecciones de transmisión sexual', IECA: 'inhibidor de la enzima convertidora de angiotensina', AINE: 'antiinflamatorios no esteroideos', VSG: 'velocidad de sedimentación globular', BNP: 'péptido natriurético cerebral', TSH: 'hormona estimulante de la tiroides', LDL: 'colesterol de baja densidad', TFG: 'tasa de filtración glomerular', RAC: 'relación albúmina/creatinina', UCI: 'unidad de cuidado intensivo', eFAST: 'ecografía de trauma', HbA1c: 'hemoglobina glicosilada' };
  const RSIG = new RegExp(`(?<![\\wÀ-ÿ])(?:${Object.keys(SIGLAS).join('|')})(?![\\wÀ-ÿ])`, 'g');
  const sinSiglas = (x) => x.replace(RSIG, (m, i) => (/(?:^|[.\n]\s*)$/.test(x.slice(0, i)) ? cap(SIGLAS[m]) : SIGLAS[m]));
  const redacta = (id, V, doc) => escribe(id, V, doc).map(([k, t, x]) => [k, t, k === 'mc' ? x : sinSiglas(x)]);

  /* Devuelve las secciones con texto: [id, título, contenido]. Lo que no se tocó no aparece. */
  function escribe(id, V, doc) {
    W = V;
    const nota = NOTAS[id];
    if (nota) return nota.secs.map((s) => {
      if (s.sv) return [s.id, s.t, vitales(V, s.extra)];
      if (s.ef) return [s.id, s.t, examen(V, s.ef)];
      let x = campos(V, s.c || [], s.une);
      if (s.tri) { const y = sintomas(V, s.tri); x = [y.si.length ? punto('Presenta ' + lista(y.si)) : '', y.no.length ? punto('Niega ' + lista(y.no)) : '', x].filter(Boolean).join(' '); }
      if (s.une && x && !s.une.includes('\n')) x = punto(cap(x));
      if (s === nota.secs[0] && hayPaciente(V)) x = [punto(paciente(V)), x].filter(Boolean).join(' ');
      return [s.id, s.t, x];
    }).filter((s) => s[2]);

    const m = MOTIVOS[id], c = (k) => (Array.isArray(V['c_' + k]) ? lista(V['c_' + k]) : limpio(V['c_' + k]));
    const ea = actual(V, m), sv = vitales(V), ef = examen(V, m.ef), ant = antecedentes(V), al = sintomas(V, m.sin).alarma;
    const est = [...solo(V.est, m.est), limpio(V.est_t)].filter(Boolean), dx = [...solo(V.dx, m.dx), ...limpio(V.dx_t).split('\n').map(limpio)].filter(Boolean), des = solo(V.des, descarta(m)), res = limpio(V.res);
    const dxt = dx.map((x, i) => `${i + 1}. ${cap(x)}`).join('\n') + (des.length ? `${dx.length ? '\n' : ''}Por descartar: ${lista(des.map((x) => x[0].toLowerCase() === x[0] || /^[A-Z]{2}/.test(x) ? x : x[0].toLowerCase() + x.slice(1)))}.` : '');
    const plan = [solo(V.plan, PLAN).length ? punto('Conducta: ' + lista(solo(V.plan, PLAN))) : '', limpio(V.plan_t)].filter(Boolean).join('\n');
    const ayudas = [est.length ? punto(cap(/^ninguno/.test(est[0]) && est.length === 1 ? 'No se solicitan ayudas diagnósticas en este momento' : 'Se solicita ' + lista(est.filter((x) => !/^ninguno/.test(x))))) : '', res ? 'Resultados: ' + res : ''].filter(Boolean).join('\n');
    const L = (l, v) => (v ? `${l}: ${v}` : '');
    const S = {
      nota: [['mc', 'Motivo de consulta', limpio(V.motivo) ? `«${limpio(V.motivo)}»` : ''], ['ea', 'Enfermedad actual', ea], ['ant', 'Antecedentes', ant], ['sv', 'Signos vitales', sv], ['ef', 'Examen físico', ef], ['ay', 'Ayudas diagnósticas', ayudas], ['an', 'Análisis', [al.length ? punto('Presenta signos de alarma: ' + lista(al)) : '', limpio(V.ana)].filter(Boolean).join(' ')], ['dx', 'Impresión diagnóstica', dxt], ['pl', 'Plan', plan]],
      remision: [['por', 'Motivo de remisión', [c('por') && punto(cap(c('por'))), c('serv') && punto('Servicio solicitado: ' + c('serv'))].filter(Boolean).join(' ')], ['ea', 'Resumen clínico', ea], ['ant', 'Antecedentes', ant], ['ef', 'Estado al remitir', [sv, ef].filter(Boolean).join('\n')], ['ay', 'Resultados', res], ['dx', 'Diagnóstico', dxt], ['tt', 'Tratamiento administrado', [c('tto'), c('resp') && punto('Respuesta: ' + c('resp'))].filter(Boolean).join('\n')], ['tr', 'Traslado', [c('tras') && punto(cap(c('tras'))), c('acep') && punto('Acepta: ' + c('acep'))].filter(Boolean).join(' ')]],
      turno: [['s', 'S · Situación', [c('cama') && punto('Ubicación: ' + c('cama')), hayPaciente(V) ? punto(paciente(V) + (m.fr || limpio(V.t_queja) ? `, con ${m.fr || limpio(V.t_queja)}${limpio(V.tiempo) ? ` de ${limpio(V.tiempo)}` : ''}` : '')) : '', c('est') && punto('Estado: ' + c('est'))].filter(Boolean).join(' ')], ['b', 'B · Antecedentes', [ant, L('Tratamiento dado', c('tto'))].filter(Boolean).join('\n')], ['a', 'A · Evaluación', [sv, al.length ? punto('Signos de alarma: ' + lista(al)) : '', ef, L('Resultados', res), dxt].filter(Boolean).join('\n')], ['r', 'R · Recomendaciones', [L('Pendientes', c('pend') || (est.filter((x) => !/^ninguno/.test(x)).length ? 'resultado de ' + lista(est.filter((x) => !/^ninguno/.test(x))) : '')), L('Contingencia', c('plb')), plan].filter(Boolean).join('\n')]],
      paciente: [['m', 'Medicamentos', c('med')], ['c', 'Cuidados en casa', c('cui') && punto(cap(c('cui')))], ['al', 'Vuelve a urgencias de inmediato si notas', m.casa.map((x) => '• ' + cap(x)).join('\n')], ['ct', 'Control', c('ctl')]]
    };
    return S[doc || 'nota'].filter((s) => s[2]);
  }

  /* Lo que todavía no se ha preguntado. Es ayuda en pantalla y nunca entra a la nota. */
  function faltantes(id, V) {
    const f = [], m = MOTIVOS[id], g = (k) => limpio(V[k]);
    if (!g('edad')) f.push('edad');
    if (!V.sexo && todos[id].sexo !== 'F') f.push('sexo');
    if (m) {
      if (!g('tiempo')) f.push('tiempo de evolución');
      if (!(V.a_ale || []).length && !g('a_ale_t')) f.push('alergias');
      if (!g('pas') && edadAnos(V) !== null && edadAnos(V) >= 3) f.push('presión arterial');
      if (!g('fc') || !g('fr') || !g('temp') || !g('sat')) f.push('signos vitales completos');
      if (fertil(V) && !V.emb) f.push('posibilidad de embarazo');
    }
    const ls = m ? m.sin : (NOTAS[id].secs.find((s) => s.tri) || {}).tri || [], n = sintomas(V, ls).faltan.length;
    if (n) f.push(`${n} signo${n === 1 ? '' : 's'} de alarma sin preguntar`);
    return f;
  }
  const fertil = (V) => { const e = edadAnos(V); return V.sexo === 'F' && (e == null || (e >= 10 && e <= 55)); };

  window.PLT = { MOTIVOS, NOTAS, EF, ANT, SV, PLAN, DOCS, EXTRA, MSD, norm, ruta, pistas, redacta, sintomas, faltantes, avisosVitales, edadAnos, fertil, descarta, aplica, sint, alarma };
})();
