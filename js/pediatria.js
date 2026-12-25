/* =========================================================
   ADROOSIS | Pediatría: crecimiento OMS, ficha por edad y peso, escalas y guías de cabecera
   Las tablas de crecimiento están en js/oms-datos.js. Autoprueba: node tools/check-pediatria.js
   ========================================================= */
const PED_OMS = typeof OMS !== 'undefined' ? OMS : require('./oms-datos.js').OMS;

const pedN = (x, d = 1) => String(+x.toFixed(d)).replace('.', ',');
const PED_MSD = 'https://www.msdmanuals.com/professional/';

/* ---------- Crecimiento ---------- */
// [primer valor de la tabla, paso, corrige más allá de ±3 DE (indicadores con peso)]
const PED_TABLAS = { pe: [0, 1, 1], le: [0, 1], te: [24, 1], te5: [61, 1], pl: [45, 0.5, 1], pt: [65, 0.5, 1], pc: [0, 1], imc: [61, 1, 1] };

function pedZ(tabla, sexo, x, valor) {
    const [ini, paso, conPeso] = PED_TABLAS[tabla];
    const filas = PED_OMS[tabla][sexo];
    const pos = (x - ini) / paso;
    if (pos < 0 || pos > filas.length - 1) return null;
    const a = filas[Math.floor(pos)], b = filas[Math.ceil(pos)];
    const fila = a.map((v, i) => v + (b[i] - v) * (pos % 1));
    const [L, M, S] = fila.length === 3 ? fila : [1, ...fila];
    const enZ = z => M * Math.pow(1 + L * S * z, 1 / L);
    const z = (Math.pow(valor / M, L) - 1) / (L * S);
    // La OMS mide lo que pasa de ±3 DE con la distancia entre 2 y 3 DE
    if (conPeso && z > 3) return 3 + (valor - enZ(3)) / (enZ(3) - enZ(2));
    if (conPeso && z < -3) return -3 + (valor - enZ(-3)) / (enZ(-2) - enZ(-3));
    return z;
}

// Cortes de la Resolución 2465 de 2016: [z mínimo, ¿incluye el corte?, texto, nivel]
const PED_CORTES = {
    pt: [[3, 0, 'Obesidad', 2], [2, 0, 'Sobrepeso', 1], [1, 0, 'Riesgo de sobrepeso', 1], [-1, 1, 'Peso adecuado para la talla', 0], [-2, 1, 'Riesgo de desnutrición aguda', 1], [-3, 1, 'Desnutrición aguda moderada', 2], [-Infinity, 1, 'Desnutrición aguda severa', 2]],
    te: [[-1, 1, 'Talla adecuada para la edad', 0], [-2, 1, 'Riesgo de talla baja', 1], [-Infinity, 1, 'Talla baja para la edad o retraso en talla', 2]],
    te5: [[-1, 1, 'Talla adecuada para la edad', 0], [-2, 1, 'Riesgo de retraso en talla', 1], [-Infinity, 1, 'Talla baja para la edad o retraso en talla', 2]],
    imc: [[2, 0, 'Obesidad', 2], [1, 0, 'Sobrepeso', 1], [-1, 1, 'IMC adecuado para la edad', 0], [-2, 1, 'Riesgo de delgadez', 1], [-Infinity, 1, 'Delgadez', 2]],
    pc: [[2, 0, 'Factor de riesgo para el neurodesarrollo', 2], [-2, 1, 'Normal', 0], [-Infinity, 1, 'Factor de riesgo para el neurodesarrollo', 2]],
    pe: [[1, 0, 'No clasifica exceso de peso: mira el peso para la talla', 0], [-1, 1, 'Peso adecuado para la edad', 0], [-2, 1, 'Riesgo de desnutrición global', 1], [-Infinity, 1, 'Desnutrición global', 2]]
};
const pedClasifica = (ind, z) => PED_CORTES[ind].find(([c, incluye]) => (incluye ? z >= c : z > c));

function pedCrecer({ sexo, meses, peso, talla, pc, mb, eg }) {
    const out = { ind: [], avisos: [] };
    let m = meses;
    if (eg && eg < 37 && meses < 24) {
        m = meses - (40 - eg) / 4.345;
        if (m < 0) return { error: 'Aún no cumple 40 semanas de edad corregida: las tablas de la OMS no aplican. Usa una curva para prematuros.' };
        out.avisos.push('Edad corregida: ' + pedN(m) + ' meses (nació a las ' + eg + ' semanas).');
    }
    if (meses >= 216) return { error: 'Esta clasificación llega hasta los 17 años.' };
    const pon = (nombre, ind, z) => {
        if (z === null) return;
        const [, , txt, nivel] = pedClasifica(ind, z);
        out.ind.push({ nombre, z, txt, nivel });
        if (Math.abs(z) > 5) out.avisos.push(nombre + ': valor extremo. Repite la medida y revisa la edad.');
    };
    if (m < 61) {
        const t = m < 24 ? 'pl' : 'pt';
        if (peso && talla) {
            const z = pedZ(t, sexo, talla, peso);
            if (z === null) out.avisos.push('La talla está fuera de la tabla de peso para la talla (' + (t === 'pl' ? '45 a 110' : '65 a 120') + ' cm).');
            pon('Peso para la talla', 'pt', z);
        }
        const hasta60 = Math.min(m, 60);
        if (talla) pon('Talla para la edad', 'te', pedZ(m < 24 ? 'le' : 'te', sexo, hasta60, talla));
        if (pc) pon('Perímetro cefálico', 'pc', pedZ('pc', sexo, hasta60, pc));
        if (peso) pon('Peso para la edad', 'pe', pedZ('pe', sexo, hasta60, peso));
        if (mb && m >= 6 && m < 60) {
            out.avisos.push(mb < 11.5 ? 'Perímetro braquial menor de 11,5 cm: alto riesgo de muerte por desnutrición. Activa la ruta de desnutrición aguda.' : 'Perímetro braquial de 11,5 cm o más: no cumple el corte de riesgo de muerte.');
        }
    } else {
        const imc = peso && talla && peso / (talla / 100) ** 2;
        if (imc) pon('IMC para la edad (' + pedN(imc) + ' kg/m²)', 'imc', pedZ('imc', sexo, m, imc));
        if (talla) pon('Talla para la edad', 'te5', pedZ('te5', sexo, m, talla));
    }
    return out;
}

/* ---------- Ficha por edad y peso ---------- */
// [hasta (meses), FC, FR, PAS]: los mismos rangos de la tabla de signos vitales
const PED_SV = [[1, '100-180', '30-60', '60-90'], [12, '90-160', '25-50', '70-100'], [36, '80-140', '20-30', '80-110'], [72, '70-120', '20-25', '90-115'], [144, '60-110', '16-22', '95-120'], [Infinity, '60-100', '12-20', '100-130']];
const PED_PESO_TIPICO = { 1: 10, 2: 12, 3: 14, 4: 16, 5: 18, 6: 20, 7: 22, 8: 25, 9: 28, 10: 30, 11: 35, 12: 40 };
const PED_TUBO = [[1, 3], [12, 3.5], [24, 4], [48, 4.5], [72, 5], [96, 5.5], [144, 6], [192, 6.5], [Infinity, 7]];
const pedHasta = (tabla, m) => tabla.find(([h]) => m < h);
const pedPASMin = m => m < 1 ? 60 : m < 12 ? 70 : Math.min(90, 70 + 2 * Math.floor(m / 12));
const pedMantenimiento = kg => kg <= 10 ? kg * 100 : kg <= 20 ? 1000 + (kg - 10) * 50 : 1500 + (kg - 20) * 20;

function pedFicha(meses, peso) {
    const estimado = !peso;
    if (estimado) peso = PED_PESO_TIPICO[Math.floor(meses / 12)];
    if (!peso) return { error: meses < 12 ? 'Antes del año hace falta el peso real.' : 'Después de los 12 años hace falta el peso real.' };
    const [, fc, fr, pas] = pedHasta(PED_SV, meses);
    const adr = Math.min(peso * 0.01, 1), dia = pedMantenimiento(peso);
    return {
        peso, estimado,
        signos: [['Frecuencia cardíaca', fc + ' lpm'], ['Frecuencia respiratoria', fr + ' rpm'], ['Presión sistólica', pas + ' mmHg'], ['Hipotensión: sistólica', '< ' + pedPASMin(meses) + ' mmHg']],
        liquidos: [['Bolo isotónico (10 a 20 mL/kg)', Math.round(peso * 10) + ' a ' + Math.round(peso * 20) + ' mL'],
            meses < 1 ? ['Mantenimiento', 'según los días de vida'] : ['Mantenimiento', Math.round(dia) + ' mL/día (' + Math.round(dia / 24) + ' mL/h)']],
        paro: [['Adrenalina IV/IO 0,01 mg/kg', pedN(adr, 3) + ' mg = ' + pedN(adr * 10, 2) + ' mL de 0,1 mg/mL'],
            ['Amiodarona IV/IO 5 mg/kg', pedN(Math.min(peso * 5, 300)) + ' mg'], ['Lidocaína IV/IO 1 mg/kg', pedN(peso) + ' mg'],
            ['Desfibrilación', pedN(peso * 2) + ' J, luego ' + pedN(peso * 4) + ' J'],
            ['Tubo orotraqueal', 'cerca de ' + pedN(pedHasta(PED_TUBO, meses)[1])]]
    };
}

/* ---------- Escalas ---------- */
// campos: { t, o: [[puntos, texto]] } lista · { t, n: [mín, máx], ph, req } número · { t, c: puntos } casilla
const pedSuma = v => v.reduce((a, b) => a + b, 0);
const PED_ESCALAS = [
    {
        id: 'phoenix', title: 'Phoenix (sepsis pediátrica)', desc: 'Criterios internacionales 2024 de sepsis y choque séptico en menores de 18 años. Reemplazan al pSOFA.',
        intro: 'Úsala si sospechas infección. Lo que no hayas medido suma 0. No aplica a prematuros con menos de 37 semanas de edad posconcepcional.',
        campos: [
            { t: 'Respiratorio', o: [[0, 'Sin soporte, o PaO₂/FiO₂ ≥ 400 y SpO₂/FiO₂ ≥ 292 (0)'], [1, 'Con soporte: PaO₂/FiO₂ < 400 o SpO₂/FiO₂ < 292 (1)'], [2, 'Ventilación invasiva: PaO₂/FiO₂ 100-200 o SpO₂/FiO₂ 148-220 (2)'], [3, 'Ventilación invasiva: PaO₂/FiO₂ < 100 o SpO₂/FiO₂ < 148 (3)']] },
            { t: 'Vasoactivos', o: [[0, 'Ninguno (0)'], [1, 'Uno (1)'], [2, 'Dos o más (2)']] },
            { t: 'Lactato (mmol/L)', o: [[0, '< 5 o sin medir (0)'], [1, '5 a 10,9 (1)'], [2, '≥ 11 (2)']] },
            { t: 'Edad', o: [[0, 'Menor de 1 mes'], [1, '1 a 11 meses'], [2, '1 año'], [3, '2 a 4 años'], [4, '5 a 11 años'], [5, '12 a 17 años']] },
            { t: 'Presión arterial media (mmHg)', n: [1, 200], ph: 'Ej: 55' },
            { t: 'Plaquetas < 100.000/µL', c: 1 }, { t: 'INR > 1,3', c: 1 }, { t: 'Dímero D > 2 mg/L FEU', c: 1 }, { t: 'Fibrinógeno < 100 mg/dL', c: 1 },
            { t: 'Neurológico', o: [[0, 'Glasgow > 10 y pupilas reactivas (0)'], [1, 'Glasgow ≤ 10 (1)'], [2, 'Pupilas fijas en ambos ojos (2)']] }
        ],
        calc([resp, vaso, lac, edad, pam, pl, inr, dd, fib, neu]) {
            const [normal, baja] = [[30, 17], [38, 25], [43, 31], [44, 32], [48, 36], [51, 38]][edad];
            const cv = vaso + lac + (pam === null || pam > normal ? 0 : pam >= baja ? 1 : 2);
            const coag = Math.min(2, pl + inr + dd + fib), total = resp + cv + coag + neu;
            const det = `Respiratorio ${resp} · Cardiovascular ${cv} · Coagulación ${coag} · Neurológico ${neu}.` + (pam === null ? ' Falta la presión media.' : '');
            if (total >= 2) return [total, 'Con infección sospechada: ' + (cv ? 'choque séptico' : 'sepsis'), det, 2];
            return [total, 'No cumple criterios de sepsis', det + ' No la descarta: la escala detecta daño de órganos ya establecido. Si te preocupa, trata y reevalúa.', 1];
        },
        src: [['Consenso internacional, JAMA 2024', 'https://doi.org/10.1001/jama.2024.0179'], ['Tabla de puntos, BMC Pediatrics 2025', 'https://doi.org/10.1186/s12887-025-06374-1']]
    },
    {
        id: 'pews', title: 'Alerta temprana pediátrica (PEWS de Brighton)', desc: 'Detecta en la ronda al niño hospitalizado que se está deteriorando.',
        intro: 'En cada dominio elige el hallazgo más grave. Compara la FC y la FR con lo normal para la edad.',
        campos: [
            { t: 'Comportamiento', o: [[0, 'Activo y apropiado (0)'], [1, 'Somnoliento, o agitado pero se consuela (1)'], [2, 'Irritable y no se consuela (2)'], [3, 'Letárgico, confuso o responde poco al dolor (3)']] },
            { t: 'Cardiovascular', o: [[0, 'Rosado o llenado capilar 1-2 s (0)'], [1, 'Pálido o llenado capilar 3 s (1)'], [2, 'Gris o cianótico, llenado capilar 4 s o FC > 20 sobre lo normal (2)'], [3, 'Gris y moteado, llenado ≥ 5 s, FC > 30 sobre lo normal o bradicardia (3)']] },
            { t: 'Respiratorio', o: [[0, 'FR normal, sin tirajes ni oxígeno (0)'], [1, 'FR > 10 sobre lo normal, tiraje leve, FiO₂ > 30% o > 3 L/min (1)'], [2, 'FR > 20 sobre lo normal, tirajes, FiO₂ > 40% o > 6 L/min (2)'], [3, 'FR 5 por debajo de lo normal con tirajes, quejido, FiO₂ > 50% o > 8 L/min (3)']] },
            { t: 'Nebulización continua o cada 20 minutos, o vómito persistente después de cirugía', c: 2 }
        ],
        calc(v) {
            const s = pedSuma(v), tres = v.slice(0, 3).includes(3);
            return [s, tres ? 'Un dominio está en su máximo: valóralo ya' : s === 0 ? 'Sin signos de alerta' : 'Reevalúa y compara con el puntaje anterior', 'A mayor puntaje, mayor riesgo. El corte para llamar al equipo lo define cada hospital.', tres ? 2 : s ? 1 : 0];
        },
        src: [['Tabla de Brighton, Braz J Anesthesiol 2024', 'https://doi.org/10.1016/j.bjane.2024.844540']]
    },
    {
        id: 'westley', title: 'Westley (gravedad del crup)', desc: 'Puntaje de 0 a 17 para crup o laringotraqueítis.',
        campos: [
            { t: 'Estridor inspiratorio', o: [[0, 'No (0)'], [1, 'Al agitarse (1)'], [2, 'En reposo (2)']] },
            { t: 'Retracciones', o: [[0, 'No (0)'], [1, 'Leves (1)'], [2, 'Moderadas (2)'], [3, 'Graves (3)']] },
            { t: 'Entrada de aire', o: [[0, 'Normal (0)'], [1, 'Disminuida (1)'], [2, 'Muy disminuida (2)']] },
            { t: 'Cianosis', o: [[0, 'No (0)'], [4, 'Al llorar (4)'], [5, 'En reposo (5)']] },
            { t: 'Conciencia', o: [[0, 'Alerta (0)'], [5, 'Desorientado (5)']] }
        ],
        calc(v) {
            const s = pedSuma(v);
            if (s >= 12) return [s, 'Falla respiratoria inminente', 'Vía aérea con el más experto disponible, oxígeno, adrenalina nebulizada y dexametasona.', 2];
            if (s >= 5) return [s, 'Suele necesitar observación u hospitalización', 'Dexametasona 0,6 mg/kg (máximo 10 mg), adrenalina nebulizada y oxígeno si satura menos de 92%. Observa al menos 2 horas después de la adrenalina.', 2];
            if (s >= 3) return [s, 'Crup moderado', 'Dexametasona 0,6 mg/kg (máximo 10 mg) y reevalúa. Adrenalina nebulizada si hay estridor en reposo o tirajes.', 1];
            return [s, 'Crup leve', 'Dexametasona 0,6 mg/kg en dosis única (máximo 16 mg) y signos de alarma para la casa.', 0];
        },
        src: [['Tabla de puntos, Front Pediatr 2025', 'https://doi.org/10.3389/fped.2025.1544480'], ['Crup, Manual MSD', PED_MSD + 'pediatrics/respiratory-disorders-in-young-children/croup']]
    },
    {
        id: 'glasgow-lactante', title: 'Glasgow para lactantes', desc: 'Escala de coma adaptada al niño que todavía no habla.',
        campos: [
            { t: 'Apertura ocular', o: [[4, 'Espontánea (4)'], [3, 'A la voz (3)'], [2, 'Al dolor (2)'], [1, 'No abre (1)']] },
            { t: 'Respuesta verbal', o: [[5, 'Balbucea (5)'], [4, 'Llanto irritable (4)'], [3, 'Llora con el dolor (3)'], [2, 'Se queja con el dolor (2)'], [1, 'Ninguna (1)']] },
            { t: 'Respuesta motora', o: [[6, 'Movimientos espontáneos con propósito (6)'], [5, 'Retira al tocarlo (5)'], [4, 'Retira al dolor (4)'], [3, 'Decorticación (3)'], [2, 'Descerebración (2)'], [1, 'Ninguna (1)']] }
        ],
        calc([o, v, m]) {
            const s = o + v + m, det = `O${o} V${v} M${m}. Registra cada componente por separado.`;
            if (s <= 8) return [s, 'Grave: valora ya la vía aérea y la intubación', det, 2];
            if (s <= 12) return [s, 'Lesión importante: monitoriza y busca la causa', det, 2];
            return [s, s === 15 ? 'Normal' : 'Alteración leve: vigila la evolución', det, s === 15 ? 0 : 1];
        },
        src: [['Trauma craneoencefálico, Manual MSD', PED_MSD + 'injuries-poisoning/traumatic-brain-injury-tbi/traumatic-brain-injury-tbi']]
    },
    ...[['menor', 'menores de 2 años', ['Estado mental alterado', 'Hematoma del cuero cabelludo que no es frontal', 'Pérdida de conciencia de 5 segundos o más', 'Mecanismo de trauma grave', 'Fractura de cráneo palpable', 'No actúa normal según sus padres']],
        ['mayor', '2 a 17 años', ['Estado mental alterado', 'Pérdida de conciencia', 'Vómito', 'Mecanismo de trauma grave', 'Signos de fractura de la base del cráneo', 'Cefalea intensa']]].map(([id, edad, items]) => ({
        id: 'pecarn-' + id, title: `PECARN: trauma craneal en ${edad}`, desc: 'Identifica al niño con riesgo muy bajo, que no necesita TAC de rutina.',
        intro: 'Solo con Glasgow de 14 o 15 y trauma de menos de 24 horas.', campos: items.map(t => ({ t, c: 1 })),
        calc(v) {
            const s = pedSuma(v);
            return s ? [s, 'No es de riesgo muy bajo', 'Decide entre observarlo y pedir TAC según el examen y la evolución. Si no tienes TAC, comenta el caso o remite.', 2]
                : [0, 'Riesgo muy bajo: no necesita TAC de rutina', 'Da signos de alarma y confirma que alguien pueda vigilarlo.', 0];
        },
        src: [['PECARN, Lancet 2009', 'https://doi.org/10.1016/S0140-6736(09)61558-0']]
    })),
    {
        id: 'schwartz', title: 'Schwartz (filtración glomerular en niños)', desc: 'TFG estimada con talla y creatinina, fórmula de cabecera de 2009.',
        intro: 'Validada de 1 a 16 años con enfermedad renal crónica. No sirve si la creatinina está cambiando, como en la lesión renal aguda.',
        campos: [{ t: 'Talla (cm)', n: [45, 200], ph: 'Ej: 110', req: 1 }, { t: 'Creatinina (mg/dL)', n: [0.1, 20], ph: 'Ej: 0.5', req: 1 }],
        calc([talla, cr]) {
            const f = 0.413 * talla / cr;
            return [Math.round(f), 'mL/min/1,73 m²', 'Si está baja, ajusta los medicamentos que se eliminan por el riñón.', f < 60 ? 2 : f < 90 ? 1 : 0];
        },
        src: [['Schwartz y cols., J Am Soc Nephrol 2009', 'https://doi.org/10.1681/ASN.2008030287']]
    },
    {
        id: 'tamizaje-cardiaco', title: 'Tamizaje cardíaco del recién nacido', desc: 'Oximetría en la mano derecha y un pie para cardiopatía congénita crítica.',
        intro: 'Desde las 24 horas de vida.',
        campos: [{ t: 'SpO₂ mano derecha (%)', n: [30, 100], ph: 'Ej: 98', req: 1 }, { t: 'SpO₂ de un pie (%)', n: [30, 100], ph: 'Ej: 97', req: 1 }, { t: 'Ya se repitió una hora después', c: 1 }],
        calc([mano, pie, rep]) {
            const dif = Math.abs(mano - pie), det = `Diferencia: ${pedN(dif)}%.`;
            if (mano < 90 || pie < 90) return ['Positivo', 'Una saturación es menor de 90%', det + ' Valóralo ya: busca causa cardíaca, pulmonar o infecciosa, y pide ecocardiograma.', 2];
            if (mano >= 95 && pie >= 95 && dif <= 3) return ['Negativo', 'Pasa el tamizaje', det + ' No descarta todas las cardiopatías: examina soplos y pulsos femorales.', 0];
            return rep ? ['Positivo', 'Sigue alterado al repetir', det + ' Valóralo y pide ecocardiograma.', 2] : ['Repetir', 'Mide otra vez en una hora', det, 1];
        },
        src: [['Tamizaje de cardiopatías, CDC', 'https://www.cdc.gov/heart-defects/hcp/screening/index.html'], ['Martin y cols., Pediatrics 2020', 'https://doi.org/10.1542/peds.2019-1650']]
    }
];

/* ---------- Guías de cabecera ---------- */
// ya: lo primero · l: pasos · hosp: cuándo hospitalizar · link: ['a' algoritmo | 'c' calculadora, id, texto]
const PED_GUIAS = [
    { g: 'urgencias', t: 'Crup', ic: 'fa-volume-high', ya: 'Dexametasona 0,6 mg/kg en dosis única, sin hacerlo llorar',
        l: ['Tos perruna, ronquera y estridor, casi siempre entre 6 meses y 3 años.', 'Estridor en reposo o tirajes: adrenalina nebulizada y observa al menos 2 horas, porque puede volver.', 'Oxígeno humidificado si satura menos de 92%.', 'Babeo, aspecto tóxico o posición en trípode: piensa en epiglotitis y no explores la garganta.'],
        hosp: 'dificultad respiratoria que persiste o aumenta, taquicardia, fatiga, cianosis o deshidratación.', link: [['c', 'westley', 'Westley']], src: [['Manual MSD', PED_MSD + 'pediatrics/respiratory-disorders-in-young-children/croup']] },
    { g: 'urgencias', t: 'Bronquiolitis', ic: 'fa-lungs-virus', ya: 'Soporte: aspira la nariz, hidrata y da oxígeno para mantener más de 90%',
        l: ['Primer episodio de sibilancias en menor de 2 años, después de una rinorrea.', 'No uses de rutina salbutamol, corticoides, ribavirina ni antibiótico (salvo infección bacteriana agregada).', 'Si se agota: cánula de alto flujo o CPAP.', 'Mejora en 3 a 5 días. La tos puede durar 2 a 4 semanas.'],
        hosp: 'saturación menor de 90%, apnea, mal aspecto, dificultad que aumenta, no come o está deshidratado. Umbral más bajo en menores de 2 meses, cardiopatía, inmunodeficiencia o enfermedad pulmonar crónica.', link: [['c', 'pews', 'Alerta temprana']], src: [['AAP 2014', 'https://doi.org/10.1542/peds.2014-2742'], ['Manual MSD', PED_MSD + 'pediatrics/respiratory-disorders-in-young-children/bronchiolitis']] },
    { g: 'urgencias', t: 'Neumonía', ic: 'fa-lungs', ya: 'Cuenta la respiración un minuto completo, con el niño tranquilo',
        l: ['De 2 a 11 meses: respiración rápida es 50 o más por minuto. De 12 a 59 meses: 40 o más.', 'Tos con respiración rápida o tiraje: neumonía. Amoxicilina oral y control.', 'Con un signo de peligro, estridor en reposo o saturación menor de 90%: neumonía grave.', 'Signos de peligro: no puede beber o mamar, vomita todo, convulsión, letargo o inconsciencia.', 'Menor de 2 meses: esta clasificación no aplica. Trátalo como posible infección grave.'],
        hosp: 'neumonía grave o menor de 2 meses.', link: [['c', 'dosis-ped', 'Dosis en mL']], src: [['Clasificación OMS, J Glob Health 2025', 'https://doi.org/10.7189/jogh.15.04217'], ['OMS', 'https://www.who.int/news-room/fact-sheets/detail/pneumonia']] },
    { g: 'urgencias', t: 'Trauma craneal', ic: 'fa-head-side-virus', ya: 'Glasgow, pupilas y PECARN antes de pedir TAC',
        l: ['Usa el Glasgow de lactantes si todavía no habla.', 'Glasgow de 13 o menos: PECARN no aplica. Pide TAC o remite.', 'Lesiones que no cuadran con el relato: piensa en maltrato.'],
        link: [['c', 'pecarn-menor', 'Menor de 2 años'], ['c', 'pecarn-mayor', '2 a 17 años'], ['c', 'glasgow-lactante', 'Glasgow lactante'], ['a', 'atls', 'Trauma grave']], src: [['PECARN, Lancet 2009', 'https://doi.org/10.1016/S0140-6736(09)61558-0']] },

    { g: 'hospital', t: 'Sepsis: reconocer y clasificar', ic: 'fa-bacteria', ya: 'Trata por sospecha: no esperes a completar el puntaje',
        l: ['Sepsis: infección sospechada y 2 o más puntos en Phoenix.', 'Choque séptico: sepsis con al menos 1 punto cardiovascular.', 'La presión baja es tardía. Antes aparecen taquicardia, llenado capilar lento, extremidades frías y somnolencia.'],
        link: [['c', 'phoenix', 'Phoenix'], ['a', 'sepsis', 'Manejo de sepsis']], src: [['JAMA 2024', 'https://doi.org/10.1001/jama.2024.0179']] },
    { g: 'hospital', t: 'Líquidos de mantenimiento', ic: 'fa-droplet', ya: 'Solución isotónica con dextrosa y potasio',
        l: ['Aplica de 28 días a 18 años: evita la hiponatremia de las soluciones hipotónicas.', 'Agrega potasio solo si orina y no lo tiene alto.', 'No aplica a neurocirugía, cardiopatía, enfermedad hepática, cáncer, falla renal, diabetes insípida, diarrea profusa ni quemaduras graves.'],
        link: [['c', 'liquidos-ped', 'Líquidos basales'], ['a', 'deshidratacion', 'Planes A, B y C']], src: [['AAP 2018', 'https://doi.org/10.1542/peds.2018-3083']] },

    { g: 'neonato', t: 'Reanimación al nacer', ic: 'fa-heart-circle-bolt', ya: 'Ventilar es lo que más salva: empieza antes de 60 segundos',
        l: ['Seca, calienta (36,5 a 37,5 °C) y evalúa respiración y frecuencia cardíaca.', 'Apnea o FC menor de 100: ventila 40 a 60 por minuto, presión 20 a 25 y PEEP 5 cmH₂O.', 'Aire ambiente (21%) desde las 35 semanas; 21 a 30% si es menor.', 'Si la FC no sube en 15 segundos, corrige la técnica: máscara, posición, secreciones y presión.', 'FC menor de 60 después de ventilar bien: compresiones 3 a 1, oxígeno al 100% e intuba.', 'Si a los 60 segundos sigue menor de 60: adrenalina IV o IO 0,01 a 0,03 mg/kg (0,1 a 0,3 mL/kg de 0,1 mg/mL) cada 3 a 5 minutos.', 'SpO₂ esperada: 60 a 65% al minuto, 70 a 75% a los 3, 80 a 85% a los 5 y 85 a 95% a los 10.'],
        tabla: [['Peso (kg)', 'Tubo al labio (cm)'], ['0,5-0,6', '5,5'], ['0,7-0,8', '6,0'], ['0,9-1,0', '6,5'], ['1,1-1,4', '7,0'], ['1,5-1,8', '7,5'], ['1,9-2,4', '8,0'], ['2,5-3,1', '8,5'], ['3,2-4,2', '9,0']],
        link: [['c', 'apgar', 'Apgar']], src: [['Manual MSD', PED_MSD + 'pediatrics/perinatal-problems/neonatal-resuscitation'], ['Guías de Corea 2025 (adrenalina)', 'https://doi.org/10.15441/ceem.26.083']] },
    { g: 'neonato', t: 'Primeros cuidados', ic: 'fa-baby',
        l: ['Pinza el cordón a los 30 a 60 segundos si está bien.', 'Contacto piel a piel y lactancia en la primera hora.', 'Apgar al minuto y a los 5, peso, talla, perímetro cefálico y signos vitales.', 'Vitamina K 1 mg IM, profilaxis ocular, BCG y hepatitis B.'],
        link: [['c', 'apgar', 'Apgar']] },
    { g: 'neonato', t: 'Dificultad respiratoria', ic: 'fa-lungs',
        l: ['Mira retracciones, aleteo, quejido y cianosis.', 'Causas: taquipnea transitoria, falta de surfactante, neumonía, sepsis o cardiopatía.', 'Oxígeno, CPAP y surfactante si es necesario.'],
        link: [['c', 'silverman', 'Silverman-Andersen']] },
    { g: 'neonato', t: 'Ictericia', ic: 'fa-sun', ya: 'Mide la bilirrubina: el color de la piel engaña',
        l: ['Patológica si aparece en las primeras 24 horas o después de la primera semana, dura más de 2 semanas o sube más de 5 mg/dL al día.', 'Piensa en hemólisis si sube más de 0,3 mg/dL por hora en las primeras 24 horas, o más de 0,2 después.', 'Bilirrubina directa mayor de 1 mg/dL con total menor de 5: es colestasis. No se trata con fototerapia y necesita estudio.', 'Riesgo de neurotoxicidad: menos de 38 semanas, albúmina menor de 3, hemólisis o G6PD, sepsis o inestabilidad.', 'Decide la fototerapia con las curvas de la AAP 2022, según semanas de gestación, horas de vida y riesgo.'],
        src: [['AAP 2022: curvas', 'https://doi.org/10.1542/peds.2022-058859'], ['Manual MSD', PED_MSD + 'pediatrics/metabolic-electrolyte-and-toxic-disorders-in-neonates/neonatal-hyperbilirubinemia']] },
    { g: 'neonato', t: 'Sepsis neonatal', ic: 'fa-bacteria', ya: 'Hemocultivo de 1 mL o más y antibiótico sin demora',
        l: ['Los signos son vagos: come mal, letargo, apnea, temperatura inestable, dificultad respiratoria. La fiebre es poco frecuente.', 'Temprana (hasta 3 días): ampicilina + gentamicina. Suma cefotaxima si sospechas meningitis por gramnegativos.', 'Tardía desde la casa: ampicilina + gentamicina o cefotaxima. En el hospital: vancomicina + aminoglucósido.', 'Hemograma, proteína C reactiva y punción lumbar cuando la tolere. Urocultivo solo en la tardía.', 'Cultivos negativos a las 48 horas y buen estado: suspende.'],
        hosp: 'siempre.', link: [['a', 'fiebre_lactante', 'Fiebre en menor de 90 días']], src: [['Manual MSD', PED_MSD + 'pediatrics/infections-in-neonates/neonatal-sepsis']] },
    { g: 'neonato', t: 'Tamizajes antes del alta', ic: 'fa-vial',
        l: ['Cardíaco: oximetría en mano derecha y pie desde las 24 horas. Se repite a las 48 si sigue hospitalizado.', 'Metabólico: muestra de talón entre las 24 y 72 horas. Repite si se tomó antes de las 24.', 'Auditivo: emisiones otoacústicas o potenciales evocados.', 'Visual: reflejo rojo. Si falta o es blanco, remite a oftalmología.', 'Presión arterial en las cuatro extremidades.'],
        link: [['c', 'tamizaje-cardiaco', 'Tamizaje cardíaco']], src: [['Resolución 3280 de 2018', 'https://salud.manizales.gov.co/wp-content/uploads/2024/06/Resolucion-3280-de-2018.pdf']] },
    { g: 'neonato', t: 'Signos de alarma', ic: 'fa-triangle-exclamation',
        l: ['Letargo o rechazo del alimento.', 'Apnea, respiración rápida o hipotensión.', 'Temperatura inestable, convulsiones o sangrado.', 'Ictericia en las primeras 24 horas.', 'Vómito verde (bilioso): remite de inmediato.'] },

    { g: 'sano', t: 'Lactancia y alimentación', ic: 'fa-apple-whole',
        l: ['Leche materna exclusiva hasta los 6 meses y luego hasta los 2 años o más, a demanda (8 a 12 veces al día).', 'Buen agarre: areola en la boca, se le oye tragar y gana peso.', 'Grietas: corrige el agarre. Ingurgitación: extracción y frío. Mastitis: antibiótico y sigue lactando.', 'Desde los 6 meses: alimentos ricos en hierro, de puré a trozos.', 'Antes del año, sin miel ni leche de vaca. Evita sal, azúcar y ultraprocesados.', 'Alarma: pérdida de peso, edema, anorexia, apatía, infecciones repetidas, diarrea persistente o retraso del desarrollo.'] },
    { g: 'sano', t: 'Desnutrición aguda', ic: 'fa-weight-scale', ya: 'Peso para la talla, perímetro braquial y edema en los dos pies',
        l: ['Severa: peso para la talla menor de -3 DE, perímetro braquial menor de 11,5 cm (6 a 59 meses) o edema en ambos pies.', 'Moderada: peso para la talla entre -3 y -2 DE.', 'Sin complicaciones y con buen apetito: fórmula terapéutica lista para consumir y control ambulatorio.', 'Con complicaciones o sin apetito: hospital, F-75, y vigila hipoglucemia e hipotermia.', 'Micronutrientes: vitamina A 100.000 UI (6 a 11 meses) o 200.000 UI (12 a 59 meses).', 'Diarrea: zinc 10 mg al día en menores de 6 meses y 20 mg desde los 6 meses, por 10 a 14 días.'],
        link: [['a', 'deshidratacion', 'Diarrea y deshidratación']] }
];
const PED_ACCESOS = {
    urgencias: [['a', 'paro', 'Paro'], ['a', 'estatus', 'Convulsión'], ['a', 'asma', 'Crisis asmática'], ['a', 'anafilaxia', 'Anafilaxia'], ['a', 'deshidratacion', 'Deshidratación'], ['a', 'fiebre_lactante', 'Fiebre en menor de 90 días'], ['a', 'hipo_cad', 'Hipoglucemia y cetoacidosis'], ['a', 'ofidismo', 'Mordedura de serpiente']],
    hospital: [['c', 'pews', 'Alerta temprana'], ['c', 'phoenix', 'Phoenix'], ['c', 'flacc', 'Dolor FLACC'], ['c', 'dosis-ped', 'Dosis en mL'], ['c', 'liquidos-ped', 'Líquidos basales'], ['c', 'schwartz', 'Función renal'], ['c', 'glasgow-lactante', 'Glasgow lactante']]
};

/* ---------- Pantalla ---------- */
const PED_NIVEL = ['text-emerald-700 dark:text-emerald-400', 'text-amber-700 dark:text-amber-400', 'text-rose-700 dark:text-rose-400'];
const pedEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const PED_CAMPO = 'w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-bold';
const pedFuentes = src => src ? `<p class="text-[10px] text-slate-500 dark:text-slate-400">Fuente: ${src.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener" class="underline">${pedEsc(t)}</a>`).join(' · ')}</p>` : '';

const PED_CALCS = PED_ESCALAS.map(e => ({
    id: e.id, cat: /glasgow|pecarn/.test(e.id) ? 'neuro' : e.id === 'schwartz' ? 'metabolico' : 'urgencias', title: e.title, desc: e.desc,
    body: `<div class="space-y-2 text-xs">${e.intro ? `<p class="text-[11px] text-slate-500 dark:text-slate-400">${pedEsc(e.intro)}</p>` : ''}${e.campos.map((c, i) => {
        const id = `pe-${e.id}-${i}`;
        if (c.c) return `<label class="flex items-center gap-2 cursor-pointer"><input type="checkbox" id="${id}" class="cn-chk"> ${pedEsc(c.t)}</label>`;
        return `<div><label for="${id}" class="block font-medium text-slate-500 mb-0.5">${pedEsc(c.t)}</label>` + (c.o
            ? `<select id="${id}" class="${PED_CAMPO}">${c.o.map(([v, t]) => `<option value="${v}">${pedEsc(t)}</option>`).join('')}</select>`
            : `<input id="${id}" type="number" inputmode="decimal" min="${c.n[0]}" max="${c.n[1]}" step="any" placeholder="${c.ph}" class="${PED_CAMPO}">`) + '</div>';
    }).join('')}<button onclick="pedEscala('${e.id}')" class="w-full py-2 bg-teal-600 text-white font-bold rounded-xl mt-2">Calcular</button><div id="pe-${e.id}-res" class="hidden p-3 rounded-xl bg-slate-100 dark:bg-slate-900" aria-live="polite"></div>${pedFuentes(e.src)}</div>`
}));

const pedError = (res, txt) => { res.classList.remove('hidden'); res.innerHTML = `<p class="font-bold ${PED_NIVEL[1]}">${pedEsc(txt)}</p>`; };
const pedNum = id => { const x = document.getElementById(id).value.trim(); return x === '' ? null : Number(x); };
const pedRango = (t, v, [a, b]) => v !== null && !(v >= a && v <= b) ? `${t}: debe estar entre ${pedN(a)} y ${pedN(b)}.` : '';

function pedEscala(id) {
    const e = PED_ESCALAS.find(x => x.id === id), res = document.getElementById(`pe-${id}-res`);
    let falta = '';
    const v = e.campos.map((c, i) => {
        const cid = `pe-${id}-${i}`;
        if (c.c) return document.getElementById(cid).checked ? c.c : 0;
        const n = pedNum(cid);
        if (c.n) falta = falta || (n === null && c.req ? `Escribe: ${c.t}.` : pedRango(c.t, n, c.n));
        return n;
    });
    if (falta) return pedError(res, falta);
    const [total, txt, det, nivel] = e.calc(v);
    res.classList.remove('hidden');
    res.innerHTML = `<p class="font-bold text-sm ${PED_NIVEL[nivel]}">${total}${id === 'schwartz' ? ' ' : typeof total === 'number' ? (total === 1 ? ' punto. ' : ' puntos. ') : '. '}${pedEsc(txt)}</p><p class="mt-1">${pedEsc(det)}</p>`;
}

function calcCrecimiento() {
    const res = document.getElementById('ped-crec-res');
    const [edad, peso, talla, pc, mb, eg] = ['edad', 'peso', 'talla', 'pc', 'mb', 'eg'].map(k => pedNum('ped-' + k));
    const mal = edad === null || !(edad >= 0) ? 'Escribe la edad. Para un recién nacido pon 0.'
        : !peso && !talla && !pc && !mb ? 'Escribe al menos una medida.'
        : pedRango('Peso', peso, [0.5, 200]) || pedRango('Talla', talla, [30, 210]) || pedRango('Perímetro cefálico', pc, [20, 65]) || pedRango('Perímetro braquial', mb, [5, 40]) || pedRango('Edad gestacional', eg, [22, 44]);
    if (mal) return pedError(res, mal);
    const r = pedCrecer({ sexo: document.getElementById('ped-sexo').value, meses: edad * (document.getElementById('ped-edad-u').value === 'a' ? 12 : 1), peso, talla, pc, mb, eg });
    if (r.error) return pedError(res, r.error);
    res.classList.remove('hidden');
    res.innerHTML = r.ind.map(i => `<div><p class="font-bold ${PED_NIVEL[i.nivel]}">${pedEsc(i.txt)}</p><p>${pedEsc(i.nombre)}: ${pedN(i.z, 2)} DE</p><div class="ped-escala" aria-hidden="true"><i style="left:${Math.min(100, Math.max(0, (i.z + 4) / 8 * 100))}%"></i></div></div>`).join('')
        + r.avisos.map(a => `<p class="${/menor de 11,5|extremo/.test(a) ? PED_NIVEL[2] + ' font-bold' : ''}">${pedEsc(a)}</p>`).join('') || '<p>Con estos datos no hay un indicador para esta edad.</p>';
}

function pedVerFicha() {
    const res = document.getElementById('ped-ficha-res');
    const edad = pedNum('ped-f-edad'), peso = pedNum('ped-f-peso');
    const meses = edad * { d: 1 / 30.4, m: 1, a: 12 }[document.getElementById('ped-f-u').value];
    if (edad === null || !(meses >= 0 && meses < 216)) return pedError(res, 'Escribe una edad menor de 18 años.');
    const r = pedRango('Peso', peso, [0.5, 150]) ? { error: pedRango('Peso', peso, [0.5, 150]) } : pedFicha(meses, peso);
    if (r.error) return pedError(res, r.error);
    const bloque = (t, filas) => `<div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"><p class="font-bold text-teal-600 dark:text-teal-400 mb-1">${t}</p>${filas.map(([a, b]) => `<p class="flex justify-between gap-2"><span>${pedEsc(a)}</span><strong class="text-right">${pedEsc(b)}</strong></p>`).join('')}</div>`;
    res.classList.remove('hidden');
    res.innerHTML = (r.estimado ? `<p class="font-bold ${PED_NIVEL[1]}">Peso estimado por la edad: ${r.peso} kg. Pésalo apenas puedas.</p>` : '')
        + bloque('Signos vitales', r.signos) + bloque('Líquidos', r.liquidos) + bloque('Paro', r.paro)
        + `<p class="text-[11px]">${meses < 1 ? 'En la sala de partos sigue la reanimación al nacer: cambian la adrenalina y las compresiones. ' : ''}Bolo: reevalúa después de cada uno, y con cuidado en cardiopatía, desnutrición severa o cetoacidosis. Adrenalina cada 3 a 5 minutos: 1 ampolla de 1 mg/mL más 9 mL de solución salina da 0,1 mg/mL. Desfibrilación: tope de 10 J/kg, sin pasar la dosis de adulto. Tubo: ten a mano medio número más y medio menos.</p>`;
}

const pedIr = (tipo, id) => { if (tipo === 'c') return openCalc(id); switchTab('algoritmos'); algOpen(id); };
const pedLinks = ls => ls ? `<div class="flex flex-wrap gap-2">${ls.map(([a, id, t]) => `<button onclick="pedIr('${a}','${id}')" class="px-3 py-2 rounded-xl bg-pink-600 text-white font-bold text-xs">${pedEsc(t)}</button>`).join('')}</div>` : '';

function pedPintar() {
    ['urgencias', 'hospital', 'neonato', 'sano'].forEach(g => {
        document.getElementById('ped-guias-' + g).innerHTML = PED_GUIAS.filter(x => x.g === g).map(x => `
<details class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-4 text-xs text-slate-700 dark:text-slate-300">
<summary class="cursor-pointer font-extrabold text-sm text-slate-900 dark:text-white"><i class="fa-solid ${x.ic} text-pink-500"></i> ${pedEsc(x.t)}</summary>
<div class="space-y-3 mt-3">${x.ya ? `<p class="font-bold text-sm text-teal-600 dark:text-teal-400">${pedEsc(x.ya)}</p>` : ''}
<ul class="list-disc pl-5 space-y-1">${x.l.map(t => `<li>${pedEsc(t)}</li>`).join('')}</ul>
${x.tabla ? `<table class="text-left"><tbody>${x.tabla.map((f, i) => `<tr>${f.map(c => i ? `<td class="pr-4">${c}</td>` : `<th class="pr-4">${c}</th>`).join('')}</tr>`).join('')}</tbody></table>` : ''}
${x.hosp ? `<p><strong class="${PED_NIVEL[2]}">Hospitaliza:</strong> ${pedEsc(x.hosp)}</p>` : ''}${pedLinks(x.link)}${pedFuentes(x.src)}</div></details>`).join('');
    });
    Object.entries(PED_ACCESOS).forEach(([g, ls]) => { document.getElementById('ped-accesos-' + g).innerHTML = pedLinks(ls); });
}

if (typeof module !== 'undefined') module.exports = { pedZ, pedCrecer, pedFicha, PED_ESCALAS, PED_GUIAS, PED_ACCESOS, PED_CALCS };
