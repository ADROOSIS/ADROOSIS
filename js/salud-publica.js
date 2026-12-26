/*
 * Salud pública: Resolución 3280 de 2018 (texto compilado, con las modificaciones de las
 * resoluciones 276 de 2019 y 1575 de 2026). Lo prueba tools/check-salud-publica.js.
 */
const SP_NORMA = 'https://normograma.supersalud.gov.co/compilacion/docs/resolucion_minsaludps_3280_2018.htm';

const SP_ETAPAS = [
    ['primera_infancia', 0, 72], ['infancia', 72, 144], ['adolescencia', 144, 216],
    ['juventud', 216, 348], ['adultez', 348, 720], ['vejez', 720, 1452]
];

// Consulta de valoración integral: [desde, hasta) en meses, a quién le toca y cómo se llama el momento.
const SP_CONSULTAS = [
    [1, 2, 'Medicina o pediatría', '1 mes'], [2, 4, 'Enfermería', '2 a 3 meses'], [4, 6, 'Medicina o pediatría', '4 a 5 meses'],
    [6, 9, 'Enfermería', '6 a 8 meses'], [9, 12, 'Enfermería', '9 a 11 meses'], [12, 18, 'Medicina o pediatría', '12 a 17 meses'],
    [18, 24, 'Enfermería', '18 a 23 meses'], [24, 30, 'Medicina o pediatría', '24 a 29 meses'], [30, 36, 'Enfermería', '30 a 35 meses'],
    [36, 48, 'Medicina o pediatría', '3 años'], [48, 60, 'Enfermería', '4 años'], [60, 72, 'Medicina o pediatría', '5 años'],
    ...[6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17].map((a) => [a * 12, a * 12 + 12, a % 2 ? 'Enfermería' : a < 12 ? 'Medicina o pediatría' : 'Medicina', a + ' años']),
    ...[[18, 23], [24, 28], [29, 34], [35, 39], [40, 44], [45, 49], [50, 52], [53, 55], [56, 59], [60, 62], [63, 65], [66, 68], [69, 71], [72, 74], [75, 77], [78, 79]]
        .map(([a, b]) => [a * 12, b * 12 + 12, 'Medicina', a + ' a ' + b + ' años']),
    [960, 1452, 'Medicina', '80 años o más']
];

/* Atenciones por edad. d y h: desde y hasta (sin incluir) en meses. x: sexo. k: riesgo o demanda; sin k, a todos. c: calculadora. r: ficha de resultados. */
const SP_ATENCIONES = [
    // Valoración
    { g: 'v', d: 0, h: 72, n: 'EAD-3, curvas de crecimiento, cuestionario VALE y Apgar familiar', t: 'Obligatorios en cada consulta de primera infancia.' },
    { g: 'v', d: 18, h: 31, n: 'M-CHAT', t: 'Tamizaje de autismo entre los 18 y 30 meses.' },
    { g: 'v', d: 36, h: 1452, n: 'Agudeza visual con optotipos', t: 'En cada consulta, desde los 3 años.' },
    { g: 'v', d: 36, h: 216, n: 'Presión arterial', t: 'Desde los 3 años, interpretada con percentiles de edad, sexo y talla.' },
    { g: 'v', d: 72, h: 144, n: 'VALE, Tanner y crecimiento', t: 'En cada consulta. RQC si hay riesgo de problema mental; Goodenough-Harris si hay dificultad escolar.' },
    { g: 'v', d: 144, h: 216, n: 'Tanner, crecimiento y salud mental', t: 'RQC de 12 a 15 años y SRQ desde los 16, si hay riesgo.' },
    { g: 'v', d: 144, h: 1452, k: 'riesgo', n: 'AUDIT (alcohol) y ASSIST (otras sustancias)', t: 'Si hay consumo. El AUDIT-C es la versión corta de tres preguntas.', c: 'auditc' },
    { g: 'v', d: 216, h: 1452, k: 'riesgo', n: 'Preguntas de Whooley y GAD-2', t: 'Si hay factores de riesgo o síntomas. Con resultado positivo, sigue la valoración completa.', c: 'phq9' },
    { g: 'v', d: 216, h: 1452, k: 'riesgo', n: 'Escala de Zarit', t: 'Si la persona cuida a alguien dependiente.', c: 'zarit' },
    { g: 'v', d: 720, h: 1452, n: 'Índice de Barthel', t: 'Actividades básicas de la vida diaria.', c: 'barthel' },
    { g: 'v', d: 720, h: 1452, n: 'Lawton-Brody', t: 'Actividades instrumentales de la vida diaria.', c: 'lawton' },
    { g: 'v', d: 720, h: 1452, n: 'Fragilidad (Linda Fried) y prueba «levántate y anda»', t: 'Identifican fragilidad y riesgo de caídas.' },
    { g: 'v', d: 720, h: 1452, k: 'riesgo', n: 'Minimental', t: 'Si hay hallazgos o quejas cognitivas.', c: 'mmse' },
    { g: 'v', d: 720, h: 1452, n: 'Síndromes geriátricos y polifarmacia', t: 'Caídas, inmovilidad, incontinencia, deterioro cognitivo, depresión, fragilidad e iatrogenia. La norma llama polifarmacia a tomar 3 o más medicamentos.' },

    // Detección temprana
    { g: 'd', d: 0, h: 4, n: 'Verificar los tamizajes del recién nacido', t: 'TSH, cardiopatía congénita, visual y auditivo. Si falta el auditivo, hacerlo en los primeros 3 meses.', c: 'tamizaje-cardiaco' },
    { g: 'd', d: 6, h: 72, k: 'riesgo', n: 'Hemoglobina', t: 'Una vez, solo si la consulta identifica riesgo de anemia. No es de rutina para todos.' },
    { g: 'd', d: 120, h: 168, x: 'F', n: 'Hemoglobina y hematocrito', t: 'Una vez entre los 10 y 13 años.' },
    { g: 'd', d: 168, h: 216, x: 'F', n: 'Hemoglobina y hematocrito', t: 'Una vez entre los 14 y 17 años.' },
    { g: 'd', d: 144, h: 1452, k: 'riesgo', n: 'Prueba treponémica rápida y prueba rápida de VIH', t: 'Si hubo relaciones sexuales sin protección. La de VIH, con asesoría antes y después.' },
    { g: 'd', d: 216, h: 1452, k: 'riesgo', n: 'Prueba rápida de hepatitis B', t: 'Si hubo relaciones sexuales sin protección. En juventud y adultez, la norma la limita a quienes nacieron antes de 1996.' },
    { g: 'd', d: 216, h: 600, k: 'riesgo', n: 'Prueba rápida de hepatitis C', t: 'Una vez, si recibió transfusiones antes de 1996.' },
    { g: 'd', d: 600, h: 1452, n: 'Prueba rápida de hepatitis C', t: 'Una vez en la vida desde los 50 años, para toda la población.' },
    { g: 'd', d: 144, h: 600, x: 'F', k: 'riesgo', n: 'Prueba de embarazo', t: 'Si hay retraso menstrual o sospecha.' },
    { g: 'd', d: 216, h: 348, k: 'riesgo', n: 'Riesgo cardiovascular y metabólico', t: 'Primero clasifica con FINDRISC y tablas de la OMS. Solo si hay riesgo: glucemia, perfil lipídico, creatinina y uroanálisis.', c: 'findrisc' },
    { g: 'd', d: 348, h: 1452, n: 'Riesgo cardiovascular y metabólico', t: 'Cada 5 años: glucemia, perfil lipídico, creatinina y uroanálisis, con FINDRISC, tablas de la OMS o Framingham.', c: 'findrisc' },
    { g: 'd', d: 216, h: 300, x: 'F', k: 'riesgo', n: 'Citología antes de los 25 años', t: 'Solo con factores de riesgo: inicio de relaciones antes de los 15 años, 3 o más hijos o varias parejas. Esquema 1-3-3.', r: 'cuello' },
    { g: 'd', d: 300, h: 360, x: 'F', n: 'Citología de cuello uterino', t: 'De 25 a 29 años, esquema 1-3-3: una inicial, a los 3 años y cada 3 años mientras sea negativa.', r: 'cuello' },
    { g: 'd', d: 360, h: 792, x: 'F', n: 'ADN-VPH', t: 'De 30 a 65 años, esquema 1-5-5. Se toma citología a la vez y se lee solo si el VPH sale positivo. En zona rural dispersa: VIA-VILI de 30 a 50 años.', r: 'cuello' },
    { g: 'd', d: 480, h: 840, x: 'F', n: 'Examen clínico de la mama', t: 'Cada año desde los 40 años.', r: 'mama' },
    { g: 'd', d: 600, h: 840, x: 'F', n: 'Mamografía de dos proyecciones', t: 'Cada 2 años, de 50 a 69 años.', r: 'mama' },
    { g: 'd', d: 480, h: 600, x: 'M', k: 'riesgo', n: 'Riesgo de cáncer de próstata', t: 'Desde los 40 años si hay antecedente familiar u otro factor: clasifica el riesgo antes de tamizar.', r: 'prostata' },
    { g: 'd', d: 600, h: 912, x: 'M', k: 'demanda', n: 'PSA y tacto rectal', t: 'De 50 a 75 años, con decisión compartida y consentimiento. No repetir antes de 5 años.', r: 'prostata' },
    { g: 'd', d: 600, h: 912, n: 'Sangre oculta en heces inmunoquímica', t: 'Cada 2 años, de 50 a 75 años; o colonoscopia cada 10 años donde esté disponible.', r: 'colon' },

    // Protección específica
    { g: 'p', d: 0, h: 1452, n: 'Vacunación', t: 'Según el esquema PAI vigente y el antecedente. Se revisa en toda consulta.' },
    { g: 'p', d: 0, h: 6, k: 'riesgo', n: 'Hierro 1 mg/kg/día', t: 'Desde el nacimiento hasta la alimentación complementaria, si la madre tuvo bajo peso o delgadez. No se da al nacido a término alimentado con fórmula.' },
    { g: 'p', d: 6, h: 24, n: 'Micronutrientes en polvo', t: 'Un sobre al día por 60 días; descansar 4 meses y repetir. No durante el tratamiento antimalárico ni con otros suplementos.' },
    { g: 'p', d: 24, h: 60, n: 'Hierro y vitamina A', t: 'Hierro elemental 3 mg/kg/día y vitamina A 200.000 UI en dosis única; cada uno 2 veces al año.' },
    { g: 'p', d: 12, h: 24, n: 'Albendazol 200 mg', t: 'Dosis única, 2 veces al año.' },
    { g: 'p', d: 24, h: 60, n: 'Albendazol 400 mg', t: 'Dosis única, 2 veces al año.' },
    { g: 'p', d: 0, h: 6, n: 'Lactancia materna', t: 'Consulta de apoyo al mes de vida y luego según hallazgos. Exclusiva hasta los 6 meses.' },
    { g: 'p', d: 6, h: 216, n: 'Odontología', t: 'Una vez al año, desde los 6 meses.' },
    { g: 'p', d: 216, h: 1452, n: 'Odontología', t: 'Una vez cada 2 años.' },
    { g: 'p', d: 12, h: 216, n: 'Barniz de flúor y remoción de placa', t: 'Cada 6 meses; el barniz, cada 3 meses si el riesgo de caries es medio o alto.' },
    { g: 'p', d: 216, h: 348, n: 'Profilaxis y remoción de placa', t: 'Una vez al año.' },
    { g: 'p', d: 348, h: 1452, n: 'Profilaxis y remoción de placa', t: 'Una vez cada 2 años.' },
    { g: 'p', d: 36, h: 192, k: 'riesgo', n: 'Sellantes', t: 'De 3 a 15 años, según erupción dentaria y criterio de odontología.' },
    { g: 'p', d: 144, h: 1452, k: 'riesgo', n: 'Detartraje supragingival', t: 'Solo si hay cálculos o manchas.' },
    { g: 'p', d: 144, h: 600, x: 'F', k: 'demanda', n: 'Anticoncepción', t: 'Asesoría y entrega del método en la misma consulta, sin importar el día del ciclo si se descarta embarazo.', r: 'anticoncepcion' },
    { g: 'p', d: 144, h: 1452, x: 'M', k: 'demanda', n: 'Anticoncepción', t: 'Asesoría y entrega de condones; vasectomía en la persona adulta que la elija.', r: 'anticoncepcion' }
];

const SP_GRUPOS = { v: ['Valoración', 'fa-stethoscope'], d: ['Detección temprana', 'fa-magnifying-glass'], p: ['Protección específica', 'fa-shield-heart'] };

function spPlan(meses, sexo) {
    if (!(meses >= 0 && meses < 1452)) return null;
    const i = SP_CONSULTAS.findIndex(([d, h]) => meses >= d && meses < h);
    return {
        etapa: SP_ETAPAS.find(([, d, h]) => meses >= d && meses < h)[0],
        consulta: i < 0 ? null : SP_CONSULTAS[i],
        sigue: SP_CONSULTAS[i + 1] || null,
        items: SP_ATENCIONES.filter((a) => meses >= a.d && meses < a.h && (!a.x || a.x === sexo))
    };
}

/* Rutas: v es el cronograma [momento, qué toca]; b son los bloques [título, puntos]. */
const riasLifecycles = {
    primera_infancia: {
        title: 'Primera infancia (7 días a 5 años)', btn: '1. Primera infancia (0-5)',
        focus: 'Doce consultas en los primeros 6 años, alternando medicina o pediatría con enfermería.',
        v: SP_CONSULTAS.slice(0, 12).map((c) => [c[3], c[2]]),
        b: [
            ['En cada consulta', ['EAD-3, curvas de crecimiento, VALE y Apgar familiar.', 'M-CHAT entre los 18 y 30 meses.', 'Agudeza visual y presión arterial desde los 3 años.', 'Tamizaje auditivo en los primeros 3 meses si no se hizo al nacer.']],
            ['Suplementos y desparasitación', ['Micronutrientes en polvo de 6 a 23 meses: 1 sobre al día por 60 días, cada 6 meses.', 'De 24 a 59 meses: hierro elemental 3 mg/kg/día y vitamina A 200.000 UI en dosis única, cada uno 2 veces al año.', 'Albendazol en dosis única 2 veces al año: 200 mg de 12 a 23 meses y 400 mg desde los 24 meses hasta los 4 años.', 'Hierro 1 mg/kg/día desde el nacimiento solo si la madre tuvo bajo peso o delgadez.']],
            ['Salud bucal', ['Odontología cada año desde los 6 meses.', 'Barniz de flúor y remoción de placa cada 6 meses desde el año.', 'Sellantes desde los 3 años según criterio.']],
            ['Laboratorio', ['Hemoglobina una sola vez y solo si se identifica riesgo de anemia.']],
            ['Educación', ['Mínimo 2 ciclos de educación grupal para la familia.']]
        ],
        calculators: []
    },
    infancia: {
        title: 'Infancia (6 a 11 años)', btn: '2. Infancia (6-11)',
        focus: 'Una consulta cada año: medicina en los años pares y enfermería en los impares.',
        v: [['6, 8 y 10 años', 'Medicina o pediatría'], ['7, 9 y 11 años', 'Enfermería']],
        b: [
            ['En cada consulta', ['Crecimiento, Tanner, VALE y agudeza visual.', 'Presión arterial con percentiles.', 'RQC si hay riesgo de problema mental; Goodenough-Harris si hay dificultad escolar.']],
            ['Laboratorio', ['Niñas: hemoglobina y hematocrito una vez entre los 10 y 13 años.']],
            ['Protección', ['Vacunación según el esquema PAI vigente, incluida la de VPH.', 'Odontología cada año; barniz y remoción de placa cada 6 meses.', 'Sellantes: primeros molares permanentes de 6 a 8 años y premolares de 9 a 11.']]
        ],
        calculators: []
    },
    adolescencia: {
        title: 'Adolescencia (12 a 17 años)', btn: '3. Adolescencia (12-17)',
        focus: 'Una consulta cada año: medicina en los años pares y enfermería en los impares.',
        v: [['12, 14 y 16 años', 'Medicina'], ['13, 15 y 17 años', 'Enfermería']],
        b: [
            ['En cada consulta', ['Crecimiento, Tanner, agudeza visual y presión arterial.', 'Salud mental: RQC de 12 a 15 años y SRQ desde los 16, si hay riesgo.', 'AUDIT para alcohol y ASSIST para otras sustancias, si hay consumo.', 'Buscar lesiones o señales de violencia, maltrato y matoneo.']],
            ['Laboratorio', ['Mujeres: hemoglobina y hematocrito una vez entre los 10 y 13 años y otra entre los 14 y 17.', 'Prueba treponémica y de VIH si hubo relaciones sin protección.', 'Prueba de embarazo si hay retraso o sospecha.']],
            ['Salud sexual', ['Asesoría y entrega de anticonceptivos por demanda; puede asistir a solas si lo prefiere.', 'Menor de 14 años con relaciones penetrativas: se le da la asesoría y el método, se activa la ruta de violencia sexual y se informa a las autoridades. Nada de esto limita la atención.']],
            ['Protección', ['Vacunación según el esquema PAI vigente.', 'Odontología cada año; barniz y remoción de placa cada 6 meses.']]
        ],
        calculators: [{ label: 'AUDIT-C (alcohol)', id: 'auditc' }]
    },
    juventud: {
        title: 'Juventud (18 a 28 años)', btn: '4. Juventud (18-28)',
        focus: 'Dos consultas de medicina en toda la etapa. Los laboratorios dependen del riesgo, no de la edad.',
        v: [['18 a 23 años', 'Medicina, una vez'], ['24 a 28 años', 'Medicina, una vez']],
        b: [
            ['Riesgo cardiovascular', ['Primero clasificar con FINDRISC y tablas de la OMS.', 'Glucemia, perfil lipídico, creatinina y uroanálisis solo si hay riesgo.']],
            ['Infecciones', ['Treponémica y VIH si hubo relaciones sin protección.', 'Hepatitis B en el mismo caso, si nació antes de 1996.', 'Hepatitis C una vez, si recibió transfusiones antes de 1996.']],
            ['Cuello uterino', ['Citología desde los 25 años, esquema 1-3-3.', 'Antes de los 25 solo con factores de riesgo.']],
            ['Protección', ['Anticoncepción por demanda, incluidas vasectomía y esterilización femenina.', 'Odontología cada 2 años y profilaxis cada año.', 'Whooley y GAD-2, AUDIT, ASSIST y Zarit según riesgo.']]
        ],
        calculators: [{ label: 'FINDRISC', id: 'findrisc' }, { label: 'AUDIT-C (alcohol)', id: 'auditc' }]
    },
    adultez: {
        title: 'Adultez (29 a 59 años)', btn: '5. Adultez (29-59)',
        focus: 'Siete consultas de medicina en la etapa, riesgo cardiovascular cada 5 años y tamizaje de cáncer según edad y sexo.',
        v: [['29-34, 35-39, 40-44 y 45-49 años', 'Medicina, una vez en cada grupo'], ['50-52, 53-55 y 56-59 años', 'Medicina, una vez en cada grupo']],
        b: [
            ['Cada 5 años', ['Glucemia, perfil lipídico, creatinina y uroanálisis, con FINDRISC, tablas de la OMS o Framingham.']],
            ['Cáncer', ['Cuello uterino: citología hasta los 29 años y ADN-VPH de 30 a 65, esquema 1-5-5.', 'Mama: examen clínico cada año desde los 40 y mamografía cada 2 años de 50 a 69.', 'Próstata: PSA y tacto rectal de 50 a 75 años, con decisión compartida, no antes de cada 5 años.', 'Colon y recto: sangre oculta inmunoquímica cada 2 años de 50 a 75, o colonoscopia cada 10 años.']],
            ['Infecciones', ['Treponémica, VIH y hepatitis B según exposición.', 'Hepatitis C una vez en la vida desde los 50 años.']],
            ['Protección', ['Anticoncepción por demanda.', 'Odontología y profilaxis cada 2 años.', 'Whooley y GAD-2, AUDIT, ASSIST y Zarit según riesgo.']]
        ],
        calculators: [{ label: 'FINDRISC', id: 'findrisc' }, { label: 'Framingham', id: 'framingham' }, { label: 'Filtración glomerular', id: 'tfg' }, { label: 'Índice tabáquico', id: 'tabaquismo' }]
    },
    vejez: {
        title: 'Vejez (60 años o más)', btn: '6. Vejez (60+)',
        focus: 'Consulta de medicina cada 3 años centrada en función, fragilidad y síndromes geriátricos.',
        v: [['60 años en adelante', 'Medicina, una vez cada 3 años'], ['60 años en adelante', 'Odontología, una vez cada 2 años']],
        b: [
            ['Función y fragilidad', ['Barthel y Lawton-Brody.', 'Fragilidad de Linda Fried y prueba «levántate y anda».', 'Minimental si hay hallazgos cognitivos.', 'Pérdida de más de 3 kg en el último mes: valorar el estado nutricional.']],
            ['Síndromes geriátricos', ['Caídas, inmovilidad, incontinencia, deterioro cognitivo, depresión, fragilidad e iatrogenia.', 'Polifarmacia: la norma la define desde 3 medicamentos.']],
            ['Detección', ['Riesgo cardiovascular y metabólico cada 5 años.', 'ADN-VPH hasta los 65, mamografía hasta los 69, próstata y colon hasta los 75.', 'Hepatitis C una vez en la vida si nunca se hizo.']],
            ['Protección', ['Influenza cada año.', 'Whooley, GAD-2 y Zarit según riesgo.']]
        ],
        calculators: [{ label: 'Barthel', id: 'barthel' }, { label: 'Lawton-Brody', id: 'lawton' }, { label: 'Minimental', id: 'mmse' }, { label: 'Pfeffer', id: 'pfeffer' }, { label: 'Zarit', id: 'zarit' }, { label: 'Framingham', id: 'framingham' }, { label: 'Filtración glomerular', id: 'tfg' }]
    }
};

const SP_MATERNA = {
    preconcepcional: {
        title: 'Consulta preconcepcional', btn: '1. Antes del embarazo',
        focus: 'Mínimo una consulta inicial y un control, idealmente un año antes de buscar el embarazo.',
        v: [['Inicial', 'Medicina o enfermería, mínimo 30 minutos'], ['Control', 'Lectura de exámenes, mínimo 20 minutos']],
        b: [
            ['Exámenes', ['Hemograma, hemoclasificación y glucemia en ayunas.', 'Urocultivo.', 'VIH, treponémica rápida y antígeno de superficie de hepatitis B.', 'IgG de toxoplasma, rubéola y varicela.', 'Hemoparásitos en zona endémica.', 'Tamizaje de cuello uterino según la edad.']],
            ['Indicar', ['Ácido fólico 0,4 mg al día, mínimo 3 meses antes. 4 mg al día si tuvo un hijo con defecto del tubo neural.', 'Vacunas completas al menos 3 meses antes de embarazarse.', 'Un método anticonceptivo mientras se controla el riesgo.', 'Esperar al menos 18 meses entre embarazos, también después de una cesárea.']],
            ['Revisar la medicación', ['Cambiar IECA y ARA II antes del embarazo.', 'Warfarina: evitarla en el primer trimestre; planear el cambio con el especialista.', 'Epilepsia: un solo fármaco, a la menor dosis útil, y ácido fólico 4 mg al día.']]
        ], calculators: []
    },
    prenatal: {
        title: 'Control prenatal de bajo riesgo', btn: '2. Control prenatal',
        focus: 'Captar antes de la semana 10. Mínimo 10 controles si es nulípara y 7 si es multípara.',
        v: [
            ['Primera consulta', 'Hemograma, hemoclasificación, glucemia, urocultivo, VIH, treponémica, hepatitis B, toxoplasma, rubéola si no está vacunada (antes de la semana 16) y tamizaje de cuello uterino pendiente'],
            ['10+6 a 13+6 semanas', 'Ecografía con tamizaje de aneuploidías'],
            ['Desde la 12', 'Ácido acetilsalicílico 75 a 100 mg al día hasta el parto, si tiene un factor de alto riesgo de preeclampsia o dos moderados'],
            ['Desde la 14', 'Calcio 1.200 mg al día e influenza'],
            ['18 a 23+6 semanas', 'Ecografía de detalle anatómico'],
            ['24 a 28 semanas', 'Prueba de tolerancia oral con 75 g de glucosa'],
            ['Desde la 26', 'Tdap'],
            ['28 semanas', 'Hemograma y preguntas de riesgo de depresión posparto'],
            ['35 a 37 semanas', 'Cultivo rectal y vaginal para estreptococo del grupo B'],
            ['36, 38 y 40 semanas', 'Controles por medicina; confirmar presentación y plan de parto']
        ],
        b: [
            ['Frecuencia', ['Mensual hasta la semana 36 y luego cada 15 días hasta la 40.', 'Primera consulta de 30 minutos; 40 si es tardía, después de la semana 26. Controles de 20.']],
            ['Se repite', ['VIH y treponémica rápida en cada trimestre. VIH también en el parto.', 'IgM de toxoplasma cada mes si es seronegativa.', 'Escala de Herrera y Hurtado en cada trimestre.', 'Gota gruesa cada mes en zona endémica de malaria.']],
            ['Suplementos', ['Ácido fólico 0,4 mg al día hasta la semana 12; 4 mg si hay alto riesgo de defecto del tubo neural.', 'Hierro de rutina, salvo hemoglobina mayor de 14 g/dL.', 'Albendazol 400 mg, una vez, en segundo o tercer trimestre si vive en zona de alto riesgo de geohelmintos.']],
            ['Ganancia de peso según IMC inicial', ['Menor de 20: 12 a 18 kg.', '20 a 24,9: 10 a 13 kg.', '25 a 29,9: 7 a 10 kg.', '30 o más: 6 a 7 kg.']],
            ['Actuar de inmediato', ['Presión de 140/90 o más en dos tomas separadas 4 horas después de la semana 20, o de 160/110 o más en una sola: servicio hospitalario.', 'Treponémica rápida positiva: sin alergia a la penicilina, aplicar benzatínica 2.400.000 UI IM en ese momento. No se hace prueba de alergia de rutina.', 'Primera prueba de VIH reactiva: segunda prueba distinta de inmediato. Si también es reactiva, carga viral e inicio de antirretroviral profiláctico.', 'Cefalea, alteración visual, epigastralgia, sangrado, amniorrea o menos movimientos fetales: urgencias.']]
        ], calculators: []
    },
    parto: {
        title: 'Atención del parto', btn: '3. Parto',
        focus: 'Admitir con dinámica regular, borramiento mayor del 50 % y 4 cm de dilatación.',
        v: [['Hasta 6 cm', 'Fase latente'], ['Más de 6 hasta 10 cm', 'Fase activa: fetocardia un minuto completo cada 30 minutos'], ['Expulsivo', 'Fetocardia cada 5 minutos'], ['Primer minuto tras el nacimiento', 'Descartar otro feto y aplicar oxitocina'], ['Después', 'Verificar cada 15 minutos que el útero esté contraído']],
        b: [
            ['Al ingreso', ['Treponémica rápida; si es positiva, VDRL o RPR.', 'VIH si no se hizo en el tercer trimestre.', 'Hemoglobina y hematocrito.', 'Hemoclasificación y hepatitis B si no se hicieron en el control prenatal.', 'Gota gruesa en zona endémica.']],
            ['Alumbramiento activo', ['Oxitocina 10 UI IM.', 'Con vena permeable: 5 o 10 UI diluidas en 10 mL de cristaloide, en 3 minutos o más.', 'Sin oxitocina: misoprostol 600 mcg sublingual. No intrarrectal.', 'Pinzar el cordón entre 2 y 3 minutos, cuando deje de latir. Inmediato en abrupcio, placenta previa, ruptura uterina, desgarro del cordón o paro materno.']],
            ['No hacer de rutina', ['Amniotomía ni oxitocina para acortar un parto espontáneo.', 'Tactos antes de 4 horas; máximo 3 sugeridos.', 'Enema, rasurado, episiotomía ni maniobra de Kristeller.']],
            ['Derechos', ['Acompañante elegido por la mujer durante todo el proceso.', 'Analgesia: basta con que la solicite.', 'Posición libre.']]
        ], calculators: [], obs: ['hemorragia', 'Hemorragia posparto']
    },
    puerperio: {
        title: 'Puerperio', btn: '4. Puerperio',
        focus: 'La mayoría de hemorragias ocurre en las primeras 2 horas. Control ambulatorio entre el día 3 y el 5.',
        v: [['Primeras 2 horas', 'Signos vitales, globo de seguridad, sangrado y suturas'], ['2 a 48 horas', 'Involución, loquios, fiebre, deambulación y lactancia'], ['Alta', 'Mínimo 24 horas tras parto vaginal y 48 tras cesárea'], ['Día 3 a 5', 'Consulta de control de la madre']],
        b: [
            ['Antes del alta', ['Anticonceptivo elegido entregado, con cobertura mínima de 3 meses.', 'Inmunoglobulina anti-D en las primeras 72 horas si es Rh negativa sin anticuerpos y el recién nacido es Rh positivo.', 'Completar vacunas.', 'Reevaluar el riesgo de trombosis.', 'Tamizar depresión: dos preguntas; más de 12 puntos en Edimburgo requiere seguimiento por salud mental.']],
            ['En el control', ['Presión arterial, signos de anemia y heridas.', 'Ánimo, sueño, lactancia y red de apoyo.', 'Método anticonceptivo e intervalo mínimo de 18 meses.']],
            ['Volver a urgencias', ['Sangrado abundante, loquios fétidos o fiebre.', 'Cefalea, visión borrosa, epigastralgia o convulsión.', 'Dolor torácico, o dolor e hinchazón de las piernas.', 'Ánimo que impide la actividad normal o el vínculo con el bebé.']]
        ], calculators: [], obs: ['hemorragia', 'Hemorragia posparto']
    },
    recien_nacido: {
        title: 'Recién nacido', btn: '5. Recién nacido',
        focus: 'Piel a piel, profilaxis en los primeros 90 minutos, tamizajes antes del alta y control entre el día 3 y el 5.',
        v: [['Nacimiento', 'Secado, piel a piel, lactancia, y Apgar al minuto y a los 5 minutos'], ['Primeros 90 minutos', 'Profilaxis umbilical, ocular y vitamina K; medidas; muestra de cordón'], ['Primeras 4 horas', 'Examen físico completo; repetirlo antes de las 24 horas'], ['24 horas', 'Tamizaje cardíaco; repetirlo a las 48 si sigue hospitalizado'], ['Día 3 a 5', 'Control por pediatría, o medicina entrenada; mínimo 30 minutos']],
        b: [
            ['Profilaxis', ['Vitamina K 1 mg IM en dosis única; 0,5 mg si pesa menos de 1.500 g.', 'Ocular: povidona yodada al 2,5 % o 5 %, una gota en cada ojo. Alternativas: eritromicina al 0,5 % o tetraciclina al 1 %.', 'BCG y hepatitis B antes del alta.']],
            ['Tamizajes', ['TSH y hemoclasificación en sangre de cordón.', 'Cardíaco: es anormal una diferencia mayor de 3 % entre mano derecha y pies, o una saturación menor de 90 %.', 'Visual con reflejo rojo.', 'Auditivo antes del alta; si no se logra, en la ruta de primera infancia.']],
            ['Para el alta', ['24 horas de observación, con examen y signos vitales normales.', 'Al menos una micción y una deposición.', 'Succión y técnica de lactancia verificadas.', 'Resultados maternos de VIH, sífilis, toxoplasma, hepatitis B y estreptococo conocidos.', 'Cita de control asignada y certificado de nacido vivo entregado.']]
        ], calculators: [{ label: 'Apgar', id: 'apgar' }, { label: 'Silverman', id: 'silverman' }, { label: 'Tamizaje cardíaco', id: 'tamizaje-cardiaco' }]
    },
    ive: {
        title: 'Interrupción voluntaria del embarazo', btn: '6. IVE',
        focus: 'Texto nuevo de la Resolución 1575 de 2026: atención inmediata, máximo 5 días calendario entre la solicitud y el procedimiento.',
        v: [['Hasta la semana 24', 'Basta la decisión de la mujer o persona gestante; no se piden causales'], ['Después de la semana 24', 'Una de las tres causales de la Sentencia C-355 de 2006. Cuenta la edad gestacional del día en que lo solicita']],
        b: [
            ['No son requisito', ['Paraclínicos, como norma general.', 'Ecografía en el primer trimestre, salvo sospecha de ectópico, enfermedad trofoblástica u otra anomalía.', 'Asesoría: se ofrece, pero no es obligatoria.', 'Valoración por psiquiatría.']],
            ['Quién y dónde', ['Medicina o enfermería, desde la baja complejidad, si es con medicamentos antes de las 12 semanas.', 'Aspiración hasta las 15 semanas por personal entrenado. Después, dilatación y evacuación.', 'Desde las 20 semanas requiere inducción de asistolia fetal por medicina y capacidad de atención de parto.']],
            ['Medicamentos antes de las 12 semanas', ['Mifepristona 200 mg oral y, 1 a 2 días después (mínimo 24 horas), misoprostol 800 mcg vaginal, sublingual o bucal.', 'Si solo hay misoprostol: 800 mcg por esas mismas vías; es menos efectivo. Puede requerir repetir la dosis.']],
            ['Cuidado', ['Ibuprofeno 800 mg oral 30 minutos antes y luego 400 mg cada 6 horas.', 'Anti-D en Rh negativa solo si el embarazo es mayor de 12 semanas.', 'Ofrecer prueba de VIH y anticoncepción.', 'Empapar 2 toallas o más por hora durante 2 horas seguidas: urgencias.']],
            ['Menores de edad', ['La decisión de la niña o adolescente prevalece sobre la de sus padres.', 'En menores de 12 años firma un adulto, teniendo en cuenta el asentimiento de la niña.']]
        ], calculators: []
    }
};

/* Qué hacer con el resultado: filas [resultado, conducta, plazo]. */
const SP_RESULTADOS = {
    cuello: {
        title: 'Cuello uterino', btn: 'Cuello uterino',
        focus: 'Resultados en máximo 15 días. Se deja de tamizar a los 65 años si las pruebas de los últimos 5 años son negativas.',
        f: [
            ['Citología negativa (25 a 29 años)', 'Repetir a los 3 años y luego cada 3 años', '1-3-3'],
            ['ADN-VPH negativo (30 a 65 años)', 'Repetir a los 5 años y luego cada 5 años', '1-5-5'],
            ['ADN-VPH positivo', 'Leer la citología ya tomada y citar a consulta', 'Lectura en 1 semana, consulta en 2'],
            ['VPH positivo y citología negativa', 'Repetir ADN-VPH', '18 meses'],
            ['VPH positivo y citología positiva', 'Colposcopia, con biopsia si hay lesión', 'Máximo 30 días'],
            ['Citología positiva', 'Consulta y colposcopia', 'Consulta en 1 semana, colposcopia en 30 días'],
            ['Muestra insatisfactoria', 'Repetir la toma', '3 a 4 semanas'],
            ['Sospecha clínica de cáncer invasor', 'Colposcopia y biopsia directas, sin esperar el tamizaje', 'Máximo 1 semana']
        ],
        n: ['Zona rural dispersa, de 30 a 50 años: VIA-VILI con «ver y tratar», esquema 1-3-3. De 51 a 65, citología o ADN-VPH.', 'Biopsia positiva: notificar a SIVIGILA con el código 155.']
    },
    mama: {
        title: 'Mama', btn: 'Mama',
        focus: 'Resultados en máximo 15 días. Un signo de alarma se estudia sin esperar la edad de tamizaje.',
        f: [
            ['BI-RADS 1 o 2', 'Continuar mamografía de tamizaje', 'Cada 2 años'],
            ['BI-RADS 3', 'Seguimiento o diagnóstico en la ruta de cáncer', 'Según la ruta'],
            ['BI-RADS 4A a 5', 'Cita prioritaria, informar el resultado y biopsia', 'Prioritario'],
            ['Examen clínico anormal', 'Ecografía de mama, mamografía o ambas', 'Garantizar oportunidad']
        ],
        n: ['El autoexamen sirve para conocerse y consultar a tiempo. No reemplaza el examen clínico ni la mamografía.', 'Biopsia positiva: notificar a SIVIGILA con el código 155.']
    },
    prostata: {
        title: 'Próstata', btn: 'Próstata',
        focus: 'De 50 a 75 años, con PSA y tacto rectal, después de explicar beneficios y riesgos. No antes de cada 5 años.',
        f: [
            ['PSA y tacto normales', 'Repetir solo si la persona lo desea', 'No antes de 5 años'],
            ['PSA anormal y tacto normal', 'Repetir PSA', 'En los 6 meses siguientes'],
            ['PSA que sigue anormal', 'Urología', 'Máximo 4 semanas'],
            ['Tacto anormal', 'Urología, sin importar el PSA', 'Máximo 4 semanas']
        ],
        n: ['Si ya se hizo tacto rectal, esperar 10 días para tomar el PSA.', 'Desde los 40 años con antecedente familiar u otro factor: clasificar el riesgo.']
    },
    colon: {
        title: 'Colon y recto', btn: 'Colon y recto',
        focus: 'De 50 a 75 años. Resultados en máximo 15 días.',
        f: [
            ['Sangre oculta negativa', 'Repetir la prueba inmunoquímica', 'Cada 2 años'],
            ['Sangre oculta positiva', 'Colonoscopia', 'Prueba confirmatoria'],
            ['Colonoscopia normal', 'Repetir', 'Cada 10 años']
        ],
        n: ['Antecedente familiar, poliposis, Lynch, enfermedad inflamatoria intestinal o pólipos previos: no es tamizaje de rutina; va a la ruta de cáncer.']
    },
    anticoncepcion: {
        title: 'Anticoncepción', btn: 'Anticoncepción',
        focus: 'Se entrega en la misma consulta, en cualquier momento del ciclo. Un solo criterio basta para descartar embarazo, si no hay signos ni síntomas.',
        f: [
            ['Sin relaciones desde la última menstruación normal', 'Iniciar el método', 'Hoy'],
            ['Usa bien un método confiable', 'Iniciar el método', 'Hoy'],
            ['Primeros 7 días después de la menstruación o de un aborto', 'Iniciar el método', 'Hoy'],
            ['Primeras 4 semanas posparto, sin lactar', 'Iniciar el método', 'Hoy'],
            ['Lactancia casi exclusiva, en amenorrea y menos de 6 meses posparto', 'Iniciar el método', 'Hoy'],
            ['Ningún criterio', 'Prueba rápida de embarazo en la consulta', 'Hoy']
        ],
        n: ['Aplicar los criterios de elegibilidad de la OMS vigentes y registrarlos en la historia.', 'Ofrecer todos los métodos, con énfasis en implante y dispositivo intrauterino.', 'Entrega: orales e inyectable mensual para 3 ciclos; inyectable trimestral, 2 dosis; condones, 15 por mes para 3 meses.', 'Anticoncepción de emergencia: sin método, condón roto, olvido de tabletas, dispositivo expulsado o violencia sexual.', 'Usar condón además del método elegido: los demás no protegen de infecciones de transmisión sexual.']
    }
};

/* ---------- Vista ---------- */
const spEsc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const SP_CARD = 'bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4 text-xs';
const SP_CHIP = 'px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-teal-600 hover:text-white text-slate-800 dark:text-slate-200 font-bold text-xs transition-all shadow-sm';
const SP_CALC = { auditc: 'AUDIT-C', phq9: 'PHQ-9', barthel: 'Barthel', zarit: 'Zarit', lawton: 'Lawton-Brody', mmse: 'minimental', findrisc: 'FINDRISC', 'tamizaje-cardiaco': 'tamizaje cardíaco' };
const SP_K = { riesgo: 'Según riesgo', demanda: 'Por decisión' };
const spLista = (l) => `<ul class="list-disc pl-5 space-y-1 text-slate-600 dark:text-slate-300 leading-relaxed">${l.map((i) => `<li>${spEsc(i)}</li>`).join('')}</ul>`;
const spFuente = () => `<p class="text-xs text-slate-500 dark:text-slate-400">Fuente: <a href="${SP_NORMA}" target="_blank" rel="noopener" class="underline">Resolución 3280 de 2018, texto compilado</a>.</p>`;

function spLeer() {
    const n = parseFloat(String(document.getElementById('tam-edad')?.value || '').replace(',', '.'));
    return [document.getElementById('tam-unidad')?.value === 'm' ? n : n * 12, document.getElementById('tam-genero')?.value || 'F'];
}

function calculateTamizajes() {
    const out = document.getElementById('tamizajes-output-grid');
    if (!out) return;
    const [meses, sexo] = spLeer();
    const p = spPlan(meses, sexo);
    if (!p) { out.innerHTML = `<div class="${SP_CARD}">Escribe una edad entre 0 y 120 años.</div>`; return; }
    const c = p.consulta;
    out.innerHTML = `
        <div class="${SP_CARD}">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <h3 class="font-extrabold text-base text-slate-900 dark:text-white">${riasLifecycles[p.etapa].title}</h3>
                <div class="flex flex-wrap gap-2">
                    <button onclick="spAbrir('rias', '${p.etapa}')" class="${SP_CHIP}">Ver ruta completa</button>
                    <button onclick="spCopiar(this)" class="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs shadow">Copiar para la nota</button>
                </div>
            </div>
            <p class="text-sm text-slate-900 dark:text-white"><strong>${c ? `${c[2]}: consulta de ${c[3]}` : 'Recién nacido: control por pediatría entre el día 3 y el 5'}</strong></p>
            ${p.sigue ? `<p class="text-slate-600 dark:text-slate-300">Sigue: ${p.sigue[3]}, ${p.sigue[2].toLowerCase()}.</p>` : '<p class="text-slate-600 dark:text-slate-300">Se repite cada 3 años.</p>'}
        </div>
        ${Object.entries(SP_GRUPOS).map(([g, [t, ic]]) => {
            const l = p.items.filter((i) => i.g === g);
            return l.length ? `<div class="${SP_CARD}">
                <h4 class="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2"><i class="fa-solid ${ic} text-teal-500"></i> ${t}</h4>
                <ul class="divide-y divide-slate-100 dark:divide-slate-700">${l.map((i) => `<li class="py-3 space-y-1">
                    <p class="font-bold text-slate-900 dark:text-white">${spEsc(i.n)}${i.k ? ` <span class="font-bold text-amber-700 dark:text-amber-300">· ${SP_K[i.k]}</span>` : ''}</p>
                    <p class="text-slate-600 dark:text-slate-300 leading-relaxed">${spEsc(i.t)}</p>
                    ${i.c || i.r ? `<div class="flex flex-wrap gap-2 pt-1">${i.c ? `<button onclick="openCalc('${i.c}')" class="${SP_CHIP}">Abrir ${SP_CALC[i.c]}</button>` : ''}${i.r ? `<button onclick="spAbrir('resultados', '${i.r}')" class="${SP_CHIP}">${i.r === 'anticoncepcion' ? 'Cómo iniciar' : 'Qué hacer con el resultado'}</button>` : ''}</div>` : ''}
                </li>`).join('')}</ul></div>` : '';
        }).join('')}
        ${sexo === 'F' && meses >= 120 && meses < 660 ? `<button onclick="spAbrir('materna', 'prenatal')" class="${SP_CHIP}">Está embarazada: abrir ruta materna</button>` : ''}
        ${spFuente()}`;
}

function spResumen(meses, sexo) {
    const p = spPlan(meses, sexo);
    if (!p) return '';
    const c = p.consulta;
    return ['PROMOCIÓN Y MANTENIMIENTO DE LA SALUD (Res. 3280 de 2018)', `Curso de vida: ${riasLifecycles[p.etapa].title}`,
        c ? `Consulta que corresponde: ${c[3]}, ${c[2].toLowerCase()}` : 'Control del recién nacido entre el día 3 y el 5',
        ...Object.entries(SP_GRUPOS).flatMap(([g, [t]]) => {
            const l = p.items.filter((i) => i.g === g);
            return l.length ? ['', t.toUpperCase(), ...l.map((i) => `[ ] ${i.n}${i.k ? ` (${SP_K[i.k].toLowerCase()})` : ''}: ${i.t}`)] : [];
        })].join('\n');
}

async function spCopiar(btn) {
    const txt = spResumen(...spLeer());
    try {
        await navigator.clipboard.writeText(txt);
        btn.textContent = 'Copiado';
        setTimeout(() => { btn.textContent = 'Copiar para la nota'; }, 2000);
    } catch (e) { prompt('Copia este texto:', txt); }
}

const spActivar = (b, on) => {
    ['bg-teal-600', 'text-white', 'shadow'].forEach((c) => b.classList.toggle(c, on));
    ['bg-slate-100', 'dark:bg-slate-800', 'text-slate-600', 'dark:text-slate-300'].forEach((c) => b.classList.toggle(c, !on));
    b.setAttribute('aria-pressed', on);
};

/* Botones de una ruta y su ficha. */
function spFicha(id, datos, clave, fn, cuerpo) {
    const caja = document.getElementById(id);
    if (!caja || !datos[clave]) return;
    const r = datos[clave];
    caja.innerHTML = `
        <div class="flex flex-wrap gap-2 text-xs font-bold">${Object.entries(datos).map(([k, d]) => `<button onclick="${fn}('${k}')" data-k="${k}" class="px-3.5 py-2 rounded-xl">${d.btn}</button>`).join('')}</div>
        <div class="${SP_CARD}">
            <h3 class="font-extrabold text-base text-slate-900 dark:text-white">${r.title}</h3>
            <p class="p-3 bg-teal-50 dark:bg-teal-950/40 rounded-xl text-teal-900 dark:text-teal-200 font-semibold leading-relaxed">${spEsc(r.focus)}</p>
            ${cuerpo(r)}
        </div>
        ${spFuente()}`;
    caja.querySelectorAll('[data-k]').forEach((b) => spActivar(b, b.dataset.k === clave));
}

const spRuta = (r) => `
    <dl class="divide-y divide-slate-100 dark:divide-slate-700">${r.v.map(([a, b]) => `<div class="py-2 grid grid-cols-1 sm:grid-cols-3 gap-1"><dt class="font-bold text-slate-900 dark:text-white">${a}</dt><dd class="sm:col-span-2 text-slate-600 dark:text-slate-300 leading-relaxed">${spEsc(b)}</dd></div>`).join('')}</dl>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">${r.b.map(([t, l]) => `<div class="space-y-1"><h4 class="font-bold text-sm text-slate-900 dark:text-white">${t}</h4>${spLista(l)}</div>`).join('')}</div>
    ${r.calculators.length || r.obs ? `<div class="flex flex-wrap gap-2">${r.calculators.map((c) => `<button onclick="openCalc('${c.id}')" class="${SP_CHIP}">${c.label}</button>`).join('')}${r.obs ? `<button onclick="switchTab('obstetricia'); switchObsSubTab('${r.obs[0]}')" class="${SP_CHIP}">${r.obs[1]}</button>` : ''}</div>` : ''}`;

function filterRiasLifecycle(k) { spFicha('rias-detail-card', riasLifecycles, k, 'filterRiasLifecycle', spRuta); }
function spMaterna(k) { spFicha('sp-view-materna', SP_MATERNA, k, 'spMaterna', spRuta); }
function spResultado(k) {
    spFicha('sp-view-resultados', SP_RESULTADOS, k, 'spResultado', (r) => `
        <div class="space-y-3">${r.f.map(([a, b, c]) => `<div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-3 gap-1">
            <p class="font-bold text-slate-900 dark:text-white">${spEsc(a)}</p><p class="text-slate-600 dark:text-slate-300">${spEsc(b)}</p><p class="font-bold text-teal-700 dark:text-teal-300">${spEsc(c)}</p></div>`).join('')}</div>
        ${spLista(r.n)}`);
}

const SP_VISTAS = {
    tamizaje: calculateTamizajes,
    rias: () => filterRiasLifecycle('primera_infancia'),
    materna: () => spMaterna('prenatal'),
    resultados: () => spResultado('cuello'),
    sivigila: () => renderSivigilaDirectory()
};

function switchSpSubTab(sub) {
    Object.keys(SP_VISTAS).forEach((s) => {
        document.getElementById(`sp-view-${s}`)?.classList.toggle('hidden', s !== sub);
        const b = document.getElementById(`btn-spsub-${s}`);
        if (b) spActivar(b, s === sub);
    });
    SP_VISTAS[sub]();
}

function spAbrir(sub, clave) {
    switchSpSubTab(sub);
    ({ rias: filterRiasLifecycle, materna: spMaterna, resultados: spResultado })[sub](clave);
    document.getElementById(`sp-view-${sub}`)?.scrollIntoView({ block: 'start' });
}

/* Texto plano de una ruta, para el buscador. */
const spTexto = (r) => [...(r.v || r.f).map((x) => x.join(' ')), ...(r.b || []).flatMap(([t, l]) => [t, ...l]), ...(r.n || [])].join(' ');

if (typeof module !== 'undefined') module.exports = { spPlan, spResumen, spTexto, SP_CONSULTAS, SP_ATENCIONES, riasLifecycles, SP_MATERNA, SP_RESULTADOS };
