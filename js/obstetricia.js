/*
 * Obstetricia y ginecología: calculadoras y fichas, cada una con su fuente.
 * Usa spEsc, spLista y SP_CHIP de salud-publica.js. Lo prueba tools/check-obstetricia.js.
 */
const OBS_FUENTES = {
    res: ['Resolución 3280 de 2018', 'https://normograma.supersalud.gov.co/compilacion/docs/resolucion_minsaludps_3280_2018.htm'],
    hpp: ['OMS, FIGO e ICM 2025: hemorragia posparto', 'https://www.who.int/publications/i/item/9789240115637'],
    figo: ['FIGO 2022: hemorragia posparto', 'https://doi.org/10.1002/ijgo.14116'],
    parto: ['OMS 2020: guía de cuidados durante el parto', 'https://www.who.int/publications/i/item/9789240017566'],
    pe: ['ACOG 222: preeclampsia', 'https://www.acog.org/clinical/clinical-guidance/practice-bulletin/articles/2020/06/gestational-hypertension-and-preeclampsia'],
    ng133: ['NICE NG133: hipertensión en el embarazo', 'https://www.nice.org.uk/guidance/ng133'],
    ng25: ['NICE NG25: parto pretérmino', 'https://www.nice.org.uk/guidance/ng25'],
    ng126: ['NICE NG126: ectópico y aborto', 'https://www.nice.org.uk/guidance/ng126'],
    ng23: ['NICE NG23: menopausia', 'https://www.nice.org.uk/guidance/ng23'],
    ng123: ['NICE NG123: incontinencia y prolapso', 'https://www.nice.org.uk/guidance/ng123'],
    cort: ['OMS 2022: corticoides antenatales', 'https://www.who.int/publications/i/item/9789240057296'],
    rpm: ['Antibióticos en RPM pretérmino', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4987281'],
    corio: ['Conde-Agudelo 2020: corioamnionitis', 'https://doi.org/10.1016/j.ajog.2020.09.044'],
    cdc: ['CDC 2021: infecciones de transmisión sexual', 'https://doi.org/10.15585/mmwr.rr7004a1'],
    vih: ['MinSalud 2024: vía clínica de VIH', 'https://www.minsalud.gov.co/sites/rid/Lists/BibliotecaDigital/RIDE/VS/PP/ET/via-clinica-vih-2024.pdf'],
    parvih: ['Guías perinatales de VIH: parto', 'https://clinicalinfo.hiv.gov/en/node/9266'],
    ada: ['ADA 2025: diabetes en el embarazo', 'https://doi.org/10.2337/dc25-S015'],
    itu: ['ACOG 2023: infección urinaria', 'https://doi.org/10.1097/AOG.0000000000005269'],
    msd: ['Manual MSD: infección urinaria en el embarazo', 'https://www.msdmanuals.com/professional/gynecology-and-obstetrics/pregnancy-complicated-by-disease/urinary-tract-infection-in-pregnancy'],
    rcog: ['RCOG 37a: tromboprofilaxis', 'https://www.rcog.org.uk/guidance/browse-all-guidance/green-top-guidelines/reducing-the-risk-of-thrombosis-and-embolism-during-pregnancy-and-the-puerperium-green-top-guideline-no-37a/'],
    hg: ['RCOG 69: hiperémesis', 'https://pubmed.ncbi.nlm.nih.gov/38311315/'],
    anc: ['OMS 2016: control prenatal', 'https://www.who.int/publications/i/item/9789241549912'],
    ng137: ['NICE NG137: embarazo múltiple', 'https://www.nice.org.uk/guidance/ng137'],
    ng73: ['NICE NG73: endometriosis', 'https://www.nice.org.uk/guidance/ng73'],
    ng88: ['NICE NG88: sangrado menstrual abundante', 'https://www.nice.org.uk/guidance/ng88'],
    aub: ['Biopsia de endometrio: revisión de AAFP 2020', 'https://www.aafp.org/pubs/afp/issues/2020/0501/p551.html'],
    aph: ['RCOG 63: hemorragia anteparto', 'https://www.rcog.org.uk/guidance/browse-all-guidance/green-top-guidelines/antepartum-haemorrhage-green-top-guideline-no-63/'],
    dist: ['AAFP 2020: distocia de hombros', 'https://www.aafp.org/pubs/afp/issues/2020/0715/p84.html'],
    distfr: ['Guía francesa CNGOF 2015', 'https://doi.org/10.1016/j.jgyn.2015.09.053'],
    distnhs: ['NHS Glasgow 2022', 'https://rightdecisions.scot.nhs.uk/media/1776/id-328-shoulder-dystocia-obstetrics.pdf'],
    sop: ['Guía internacional de SOP 2023', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10505534']
};

/* t: título. l: puntos. s: fuentes; sin s, es repaso general. u: urgencia. b: botones [texto, acción]. */
const OBS_FICHAS = {
    preeclampsia: [
        { t: 'Reconocer la preeclampsia', u: 1, s: ['pe', 'res'], l: [
            'Presión de 140/90 o más en dos tomas separadas 4 horas, después de la semana 20.',
            'Con proteinuria: 300 mg en 24 horas, relación proteína/creatinina de 0,3 o más, o tirilla de 2+ si no hay otra prueba.',
            'Sin proteinuria también es preeclampsia, si hay daño de órgano o síntomas de gravedad.',
            'Hipertensión gestacional: presión alta después de la semana 20, sin proteinuria ni daño de órgano.',
            'Puede aparecer en el posparto, hasta 6 semanas después.'] },
        { t: 'Criterios de gravedad: basta uno', u: 1, s: ['pe'], l: [
            'Presión de 160/110 o más.', 'Plaquetas menores de 100.000.', 'Creatinina mayor de 1,1 mg/dL o el doble de la basal.',
            'Transaminasas al doble de lo normal, o dolor intenso en epigastrio o hipocondrio derecho.',
            'Edema pulmonar.', 'Cefalea nueva que no cede o alteración visual.',
            'HELLP: hemólisis, enzimas hepáticas altas y plaquetas bajas. Eclampsia: convulsión.'] },
        { t: 'Bajar la presión: 160/110 o más', u: 1, s: ['pe', 'res'], l: [
            'Trata en 30 a 60 minutos. Meta: 140 a 150 sobre 90 a 100 mmHg.', 'Elige un solo esquema.',
            'Labetalol IV: 20 mg, luego 40 y 80 mg cada 10 minutos (la 3280 usa cada 20). Máximo 300 mg. No en asma, bradicardia, bloqueo AV ni falla cardíaca.',
            'Hidralazina IV: 5 a 10 mg; si no responde a los 20 minutos, 10 mg. Con 20 mg sin respuesta, cambia de fármaco.',
            'Nifedipino de liberación inmediata, oral: 10 mg, luego 20 y 20 mg cada 20 minutos. Útil sin acceso venoso.',
            'No uses IECA ni ARA II.'], b: [['Abrir algoritmo', "switchTab('algoritmos'); algOpen('preeclampsia')"]] },
        { t: 'Sulfato de magnesio', u: 1, s: ['pe', 'ng133', 'res'], l: [
            'Indicación: eclampsia o preeclampsia con criterios de gravedad.',
            'Carga: 4 a 6 g IV en 15 a 20 minutos. Mantenimiento: 1 a 2 g por hora, hasta 24 horas después del parto o de la última convulsión.',
            'Preparación de la 3280 con ampollas al 20 % (2 g en 10 mL). Carga: 2 ampollas en 150 mL de solución salina. Mantenimiento: 4 ampollas en 500 mL a 67 mL por hora, que equivale a 1 g por hora.',
            'Sin vena: 10 g IM, 5 g en cada glúteo, y luego 5 g cada 4 horas.',
            'Si convulsiona de nuevo: 2 a 4 g IV en 5 a 15 minutos.'] },
        { t: 'Vigilar y tratar la toxicidad', u: 1, s: ['ng25', 'res'], l: [
            'Continúa solo si hay reflejo rotuliano, 16 respiraciones o más por minuto y diuresis de 30 mL por hora o más.',
            'Primero se pierde el reflejo; después se deprime la respiración.',
            'Toxicidad: suspende, da oxígeno y pasa gluconato de calcio 1 g IV (10 mL al 10 %) en 10 minutos.',
            'Oliguria o falla renal: reduce o suspende el goteo y vigila más seguido.'] },
        { t: 'Cuándo terminar el embarazo', s: ['pe', 'ng133'], l: [
            'Sin criterios de gravedad: desde la semana 37.', 'Con criterios de gravedad: desde la semana 34.',
            'Antes de la 34, con madre y feto estables: manejo en un centro con UCI, corticoide y vigilancia.',
            'A cualquier edad, después de estabilizar: eclampsia, HELLP, edema pulmonar, abrupcio, presión que no se controla o compromiso fetal.',
            'No retrases el parto por completar el corticoide si la madre se deteriora.'] },
        { t: 'Prevención', s: ['res', 'ng133'], l: [
            'Ácido acetilsalicílico 75 a 100 mg al día (NICE acepta hasta 150), desde la semana 12 hasta el parto.',
            'Con un factor alto: preeclampsia o hipertensión en otro embarazo, hipertensión crónica, diabetes, enfermedad renal o autoinmune.',
            'O con dos moderados: primer embarazo, 40 años o más, más de 10 años desde el último embarazo, IMC de 35 o más, familiar con preeclampsia, embarazo múltiple.',
            'Calcio 1.200 mg al día desde la semana 14.'] },
        { t: 'Hipertensión crónica y posparto', s: ['ng133', 'pe'], l: [
            'Presente antes del embarazo o antes de la semana 20.', 'Trata desde 140/90. Meta de NICE: 135/85.',
            'Labetalol, nifedipino de liberación prolongada o metildopa. Cambia IECA y ARA II apenas se confirme el embarazo.',
            'Preeclampsia sobreagregada: proteinuria nueva, presión que se dispara o daño de órgano.',
            'Después del parto: controla la presión y cambia la metildopa en los primeros 2 días.'] }
    ],
    hemorragia: [
        { t: 'Prevenir la hemorragia posparto', s: ['res', 'hpp'], l: [
            'Oxitocina 10 UI IM en el primer minuto, después de descartar otro feto.',
            'Con vena: 5 o 10 UI diluidas en 10 mL, en 3 minutos o más.',
            'Sin oxitocina: carbetocina 100 mcg IM o IV, o misoprostol 600 mcg sublingual.',
            'Tracción controlada del cordón, solo si estás entrenado.',
            'Verifica cada 15 minutos que el útero esté contraído.'] },
        { t: 'Cuándo actuar', u: 1, s: ['hpp', 'res'], l: [
            'Parto vaginal: 500 mL o más.', 'O 300 mL o más con cualquier signo vital anormal, como taquicardia o hipotensión.',
            'Mide la sangre: bolsa calibrada o peso de compresas. A ojo se subestima.',
            'La hemoglobina inicial puede ser normal: no la esperes para actuar.'] },
        { t: 'Primera respuesta: todo a la vez', u: 1, s: ['hpp', 'res', 'figo'], l: [
            'Pide ayuda, activa código rojo y anota la hora.', 'Masaje uterino y vejiga vacía con sonda.',
            'Oxitocina 5 UI IV lenta e infusión de 30 UI en 500 mL para 4 horas.',
            'Ácido tranexámico 1 g IV en 10 minutos, dentro de las primeras 3 horas. Repite 1 g si sigue a los 30 minutos o reaparece en 24 horas.',
            'Dos venas gruesas. Bolos de 500 mL de cristaloide tibio, revalorando cada 5 minutos.',
            'Examina: placenta completa, cuello, vagina y periné.'],
            b: [['Abrir algoritmo', "switchTab('algoritmos'); algOpen('hpp')"]] },
        { t: 'Busca la causa: las 4 T', u: 1, s: ['res'], l: [
            'Tono: útero blando. Es la más frecuente.', 'Trauma: desgarro, hematoma, inversión o ruptura uterina.',
            'Tejido: placenta o restos retenidos.', 'Trombina: coagulopatía.',
            'Si haces masaje bimanual, extracción manual o reparación: ampicilina o cefalosporina de primera generación 2 g IV, dosis única.'] },
        { t: 'Si sigue sangrando', u: 1, s: ['res', 'figo', 'hpp'], l: [
            'Metilergonovina 0,2 mg IM; puedes repetirla a los 20 minutos. No en hipertensión.',
            'Carboprost 250 mcg IM, si lo hay. Evítalo en asma.',
            'Misoprostol 800 mcg sublingual, si no tienes oxitocina ni metilergonovina.',
            'Balón uterino o sonda condón. La 3280 no recomienda empaquetar el útero.',
            'Compresión bimanual o de la aorta y traje antichoque mientras llega la cirugía.',
            'Choque moderado: 2 unidades de glóbulos rojos sin cruzar. Grave: transfusión masiva.'] },
        { t: 'Remitir desde un sitio remoto', s: ['res'], l: [
            'Inicia la reanimación y el manejo de la causa antes de salir.', 'Acompañan medicina y enfermería. Signos vitales cada 15 a 30 minutos.',
            'Masaje cada 15 minutos; bimanual continuo si vuelve a sangrar.',
            'Metas: sistólica de 90 o más, consciente y con pulso radial firme. Evita la hipotermia.',
            'Informa: hora del parto, sangrado medido, dosis y hora de cada medicamento, grupo y Rh.'] },
        { t: 'Sangrado temprano: aborto', s: ['ng126', 'res'], l: [
            'Prueba de embarazo, ecografía y especuloscopia. Inestable: reanima y remite.',
            'Amenaza: cuello cerrado y embarazo intrauterino. Si ya tuvo un aborto: progesterona micronizada 400 mg vaginal cada 12 horas.',
            'Incompleto: misoprostol 600 mcg en dosis única, o aspiración.',
            'Retenido: mifepristona 200 mg y, a las 48 horas, misoprostol 800 mcg; o aspiración.',
            'Séptico: fiebre, flujo fétido o útero doloroso. Antibiótico en la primera hora, evacuación y remisión.',
            'Empapar 2 toallas por hora durante 2 horas seguidas: urgencias.'] },
        { t: 'Embarazo ectópico', u: 1, s: ['ng126'], l: [
            'Dolor o sangrado con prueba positiva y útero vacío: es ectópico hasta demostrar lo contrario.',
            'Inestable o con signos peritoneales: cirugía ya. No esperes la beta-hCG.',
            'Cirugía de entrada: dolor importante, masa de 35 mm o más, latido visible o beta-hCG de 5.000 o más.',
            'Metotrexato, por ginecología: sin dolor, sin ruptura, masa menor de 35 mm, sin latido, beta-hCG menor de 1.500 y con seguimiento seguro. Entre 1.500 y 5.000 se puede elegir.',
            'Controla beta-hCG los días 4 y 7, y luego cada semana hasta que sea negativa.'] },
        { t: 'Sangrado después de la semana 20', u: 1, s: ['aph'], l: [
            'No hagas tacto vaginal hasta saber dónde está la placenta.',
            'Placenta previa: sangrado rojo y sin dolor.', 'Abrupcio: dolor, útero duro y sangrado oscuro. La sangre puede quedar oculta.',
            'Ruptura uterina: dolor súbito, choque y cicatriz previa.',
            'Dos venas, hemoclasificación, coagulación, monitoreo fetal y remisión. Compromiso de la madre o del feto: parto urgente.'] },
        { t: 'Rh negativa', s: ['res', 'ng126'], l: [
            'Posparto: anti-D en las primeras 72 horas, si no tiene anticuerpos y el recién nacido es Rh positivo.',
            'Aborto o ectópico: anti-D 300 mcg desde la semana 12. Antes de la 12 ya no se recomienda.'] }
    ],
    parto: [
        { t: 'Fases del trabajo de parto', s: ['parto', 'res'], l: [
            'Latente: hasta 5 cm. No tiene una duración estándar.',
            'Activa: de 5 a 10 cm. Suele durar hasta 12 horas en el primer parto y hasta 10 en los siguientes. La 3280 y ACOG la cuentan desde 6 cm.',
            'Expulsivo: hasta 3 horas en el primer parto y hasta 2 en los siguientes.', 'Alumbramiento: hasta que sale la placenta.'] },
        { t: '¿El parto avanza?', s: ['parto'], l: [
            'Alerta si la dilatación no cambia en este tiempo:', '5 cm: 6 horas. 6 cm: 5 horas. 7 cm: 3 horas. 8 cm: 2,5 horas. 9 cm: 2 horas.',
            'Alerta no es cesárea: revisa contracciones, posición fetal, pelvis y vejiga, y corrige o remite.',
            'Actúa antes si hay alteración fetal, descenso detenido o signos de infección.'] },
        { t: 'Atender el parto, paso a paso', s: ['res', 'parto'], l: [
            '1. Controla la salida de la cabeza y protege el periné. Sin Kristeller.', '2. Busca circular de cordón.', '3. Tracción suave para los hombros.',
            '4. Seca y pon al recién nacido piel a piel. Aspira solo si hay obstrucción o no respira bien.',
            '5. Descarta otro feto y aplica oxitocina 10 UI IM.',
            '6. Pinza el cordón después de 1 minuto; la 3280 pide de 2 a 3. Antes si necesita reanimación, hay abrupcio, ruptura uterina o desgarro del cordón.',
            '7. Tracción controlada. Revisa placenta, membranas y vasos: 2 arterias y 1 vena.', '8. Revisa cuello, vagina y periné.'] },
        { t: 'Episiotomía', s: ['res', 'parto'], l: [
            'No es de rutina, tampoco en el primer parto.', 'Considérala si hay que acelerar el nacimiento por compromiso fetal, o en un parto instrumentado.',
            'Mediolateral, con analgesia y explicándole antes a la mujer.', 'Repara por planos y revisa el recto al terminar.'] },
        { t: 'Distocia de hombros', u: 1, s: ['dist', 'distfr', 'distnhs'], l: [
            'Sospéchala si la cabeza sale y se retrae contra el periné. Pide ayuda, llama a quien reanime al bebé y anota la hora.',
            'Que deje de pujar mientras te organizas. No tires fuerte, no gires la cabeza y nunca presiones el fondo del útero.',
            'Dale unos 30 segundos a cada maniobra. El daño por falta de oxígeno es raro si el cuerpo sale en menos de 5 minutos.',
            '1. McRoberts: muslos flexionados contra el abdomen.',
            '2. Sin soltar McRoberts, presión justo encima del pubis, desde el lado de la espalda del bebé.',
            '3. Mete la mano por el lado del sacro. Si el hombro posterior no ha bajado a la pelvis, saca el brazo posterior: dobla el codo y deslízalo por delante del pecho.',
            'Si el hombro posterior ya bajó, rota los hombros (Woods). Rubin II: empuja la escápula del hombro anterior hacia la cara del bebé. Si una no funciona, prueba la otra.',
            '4. Cuatro apoyos (Gaskin), si puede moverse. Es difícil con anestesia epidural o raquídea.',
            'La episiotomía no libera el hombro: solo da espacio para la mano.',
            'Si nada funciona, repite las maniobras. Fracturar la clavícula o regresar la cabeza para cesárea (Zavanelli) son el último recurso.',
            'Después: busca hemorragia y desgarro del esfínter anal. En el bebé, revisa si mueve los brazos y si hay fractura de clavícula o húmero.'] },
        { t: 'Ruptura prematura de membranas', s: ['ng25', 'rpm', 'cort'], l: [
            'Confírmala con especuloscopia. Evita tactos si no hay trabajo de parto.', 'Desde la semana 37: ofrece inducir.',
            'Antes de la 34, sin infección ni compromiso: espera en un hospital, con corticoide y antibiótico.',
            'Ampicilina 2 g más eritromicina 250 mg IV cada 6 horas por 48 horas; luego amoxicilina 250 mg más eritromicina 333 mg oral cada 8 horas por 5 días.',
            'Alternativa de NICE: eritromicina oral 250 mg cada 6 horas, máximo 10 días.',
            'No uses amoxicilina/clavulanato.', 'Infección, abrupcio o compromiso fetal: parto.'] },
        { t: 'Parto pretérmino', s: ['ng25', 'cort', 'res'], l: [
            'Corticoide de la semana 24 a la 34: betametasona 12 mg IM cada 24 horas por 2 dosis, o dexametasona 6 mg IM cada 12 horas por 4 dosis.',
            'Magnesio para proteger el cerebro fetal, si el parto es inminente antes de la semana 32: 4 g IV en 15 minutos y luego 1 g por hora, máximo 24 horas.',
            'Tocólisis con nifedipino solo para ganar tiempo: corticoide y remisión. Membranas íntegras, máximo 48 horas y vigilando la presión.',
            'No frenes el parto si hay infección, sangrado o compromiso materno o fetal.',
            'Remite antes del nacimiento, si alcanza el tiempo.'] },
        { t: 'Corioamnionitis', u: 1, s: ['corio'], l: [
            'Fiebre en el parto más taquicardia materna o fetal, útero doloroso, líquido fétido o leucocitosis.',
            'Ampicilina 2 g IV cada 6 horas más gentamicina 5 mg/kg cada 24 horas.', 'Alternativa: ampicilina/sulbactam 3 g IV cada 6 horas.',
            'Cesárea: suma clindamicina 900 mg IV al pinzar el cordón, o metronidazol 500 mg.',
            'Lleva al parto, pero no es indicación de cesárea por sí sola.', 'Avisa a quien recibe al recién nacido.'] },
        { t: 'Sepsis materna', u: 1, s: ['res'], l: [
            'Sospéchala con 2 de 3: sistólica de 100 o menos, 22 respiraciones o más, o conciencia alterada.',
            'Primera hora: cultivos, lactato y antibiótico. La 3280 propone ampicilina/sulbactam 3 g IV; con choque, piperacilina/tazobactam 4,5 g cada 6 horas.',
            'Hartmann en bolos de 300 mL cada 15 minutos, hasta 30 mL/kg. Si la presión media sigue menor de 65: noradrenalina.',
            'Busca el foco: útero, orina, mama, herida o pulmón. Contrólalo y remite.'] },
        { t: 'Puerperio inmediato', s: ['res'], l: [
            'Primeras 2 horas: vigila útero, sangrado y signos vitales. Útero contraído cada 15 minutos.',
            'Alarma: sangrado abundante, presión de 140/90 o más, cefalea, alteración visual, dolor intenso o disnea.',
            'Temperatura mayor de 38 °C después de las primeras 24 horas: busca infección. El misoprostol también da fiebre.',
            'Alta: mínimo 24 horas tras parto vaginal y 48 tras cesárea.'], b: [['Ruta materna: puerperio', "switchTab('sivigila'); spAbrir('materna', 'puerperio')"]] },
        { t: 'Recién nacido sano', s: ['res'], l: [
            'Piel a piel y lactancia en la primera hora. Apgar al minuto y a los 5.', 'Vitamina K 1 mg IM; 0,5 mg si pesa menos de 1.500 g.',
            'Ojos: povidona yodada al 2,5 % o 5 %, una gota en cada uno. Alternativa: eritromicina al 0,5 %.',
            'Cordón: limpia el muñón con clorhexidina o yodopovidona al nacer; luego, limpio y seco.', 'BCG y hepatitis B antes del alta.'],
            b: [['Ruta: recién nacido', "switchTab('sivigila'); spAbrir('materna', 'recien_nacido')"], ['Pediatría', "switchTab('pediatria')"]] },
        { t: 'Lactancia', s: ['res', 'vih'], l: [
            'Exclusiva y a demanda hasta los 6 meses.', 'Buen agarre: boca bien abierta, labio inferior hacia afuera y sin dolor.',
            'Grietas: corrige el agarre.', 'Mastitis: sigue lactando. Si no mejora o aparece una masa, busca absceso.',
            'VIH: en Colombia se reemplaza por fórmula.'] }
    ],
    prenatal: [
        { t: 'Controles y exámenes', s: ['res'], l: [
            'Captar antes de la semana 10. Mínimo 10 controles en el primer embarazo y 7 en los siguientes.', 'Mensual hasta la semana 36; luego cada 15 días.',
            'Primera consulta: hemograma, hemoclasificación, glucemia, urocultivo, VIH, treponémica, hepatitis B y toxoplasma. Rubéola si no está vacunada.',
            'Cada trimestre: VIH y treponémica. Toxoplasma cada mes si es seronegativa.',
            'Ecografías: 10+6 a 13+6 y 18 a 23+6 semanas.', '24 a 28: tolerancia con 75 g de glucosa. 28: hemograma. 35 a 37: cultivo para estreptococo B.'],
            b: [['Ruta materna completa', "switchTab('sivigila'); spAbrir('materna', 'prenatal')"], ['Plantilla de control', "pltAbrir('prenatal')"]] },
        { t: 'Suplementos y vacunas', s: ['res'], l: [
            'Ácido fólico 0,4 mg al día hasta la semana 12; 4 mg si hay riesgo alto de defecto del tubo neural.', 'Hierro de rutina, salvo hemoglobina mayor de 14 g/dL.',
            'Calcio 1.200 mg al día desde la semana 14.', 'Influenza desde la semana 14 y Tdap desde la 26, en cada embarazo.', 'Confirma otras vacunas en el esquema PAI vigente.'] },
        { t: 'Signos de alarma', u: 1, s: ['res'], l: [
            'En cualquier momento: sangrado, fiebre, dolor abdominal intenso o vómito que no cede.',
            'Desde la semana 20: cefalea intensa, luces o visión borrosa, epigastralgia, hinchazón súbita de cara y manos.',
            'Salida de líquido, contracciones antes de la 37 o menos movimientos fetales.', '160/110 en una sola toma: hospital de inmediato.'] },
        { t: 'Quién necesita alto riesgo', l: [
            'Hipertensión, diabetes, enfermedad renal, cardíaca, tiroidea, autoinmune, epilepsia o VIH.', 'Preeclampsia, parto pretérmino, muerte fetal, trombosis o hemorragia en otro embarazo.',
            'Embarazo múltiple, placenta previa, Rh negativa con anticuerpos o feto que no crece bien.',
            'Adolescente o mayor de 35 años. Menor de 14: es violencia sexual y se activa la ruta.'] },
        { t: 'Sífilis', u: 1, s: ['res', 'cdc'], l: [
            'Treponémica rápida en cada trimestre y en el parto. Si es positiva, VDRL o RPR en diluciones.',
            'Aplica penicilina benzatínica 2.400.000 UI IM en ese momento, si no hay alergia. No la aplaces por esperar el VDRL.',
            'Más de un año o tiempo desconocido: 3 dosis, una por semana.', 'Alergia: desensibilizar. En el embarazo no hay otra opción válida.',
            'Trata a la pareja y notifica.'] },
        { t: 'VIH', s: ['vih', 'parvih'], l: [
            'Antirretrovirales desde el diagnóstico, sin esperar el genotipo.', 'Mide la carga viral 2 a 4 semanas antes del parto: define la vía y el riesgo del recién nacido.',
            'Más de 1.000 copias o desconocida: cesárea programada en la semana 38 y zidovudina IV en el parto.',
            'Recién nacido de bajo riesgo (madre tratada e indetectable): zidovudina por 4 semanas.',
            'De alto riesgo: zidovudina y lamivudina 6 semanas, más nevirapina 4 semanas o raltegravir 6.', 'Fórmula láctea desde el nacimiento.'] },
        { t: 'Diabetes gestacional', s: ['res', 'ada'], l: [
            'Prueba con 75 g entre las semanas 24 y 28.', 'Basta un valor: ayunas de 92 o más, 1 hora de 180 o más, o 2 horas de 153 o más.',
            'Metas: ayunas menor de 95, 1 hora menor de 140 y 2 horas menor de 120 mg/dL.',
            'Alimentación y ejercicio; insulina si no llega a la meta.', 'Prueba de 75 g entre 4 y 12 semanas después del parto.'] },
        { t: 'Infección urinaria', s: ['itu', 'msd'], l: [
            'Trata también la bacteriuria sin síntomas.', 'Según urocultivo, 5 a 7 días: cefalexina, amoxicilina si es sensible, o nitrofurantoína.',
            'Nitrofurantoína: no cerca del parto; en el primer trimestre, solo si no hay otra opción.',
            'Pielonefritis: hospitaliza, ceftriaxona IV y completa 14 días.', 'Repite el urocultivo al terminar.'] },
        { t: 'Anemia', s: ['anc'], l: [
            'Hemoglobina menor de 11 g/dL en el primer y tercer trimestre, o de 10,5 en el segundo.', 'En ciudades altas el límite sube: corrige por altitud.',
            'Hierro elemental 120 mg al día hasta normalizar la hemoglobina; luego vuelve a la dosis preventiva.',
            'Si no responde: revisa la toma, ferritina, B12 y electroforesis de hemoglobina.', 'Transfunde según síntomas, sangrado o hemoglobina menor de 7.'] },
        { t: 'Riesgo de trombosis', s: ['rcog'], l: [
            'Suma riesgos en la primera consulta, al hospitalizar y en el posparto.', '4 puntos: profilaxis desde el primer trimestre. 3 puntos: desde la semana 28. 2 o más en el posparto: mínimo 10 días.',
            'Trombosis previa sin cirugía mayor da 4. Lupus activo, cáncer, falla cardíaca o nefrótico, 3.',
            'Enoxaparina diaria: 40 mg si pesa menos de 100 kg; 60 mg de 100 a 129; 80 mg de 130 a 169.',
            'Hospitalizada o inmóvil por hiperémesis: profilaxis si no sangra.', 'Suspende 12 horas antes de la anestesia neuroaxial si es dosis profiláctica y 24 si es terapéutica.'] },
        { t: 'Náuseas e hiperémesis', s: ['hg'], l: [
            'Mide la gravedad con PUQE. Las cetonas en orina no miden deshidratación.', 'Primera línea: doxilamina/piridoxina o un antihistamínico.',
            'Segunda línea: metoclopramida lenta en 3 minutos o más, u ondansetrón.', 'Hidrata con solución salina y potasio, según electrolitos.',
            'Tiamina 100 mg oral cada 8 horas, o IV, antes de cualquier dextrosa.', 'Descarta mola, embarazo múltiple, infección urinaria e hipertiroidismo.'] },
        { t: 'Anticoncepción después del parto', s: ['res'], l: [
            'Elígela en el control prenatal y entrégala antes del alta.', 'DIU: después de la placenta o en las primeras 48 horas; si no, desde la semana 4.',
            'Implante o solo progestágeno: desde el posparto inmediato, también si lacta.', 'Combinados: no en las primeras 6 semanas si lacta, y mejor esperar hasta los 6 meses.',
            'Lactancia como método: solo si es exclusiva, sin menstruación y antes de los 6 meses.', 'Espera al menos 18 meses para otro embarazo.'] },
        { t: 'Embarazo múltiple', s: ['ng137'], l: [
            'Define en el primer trimestre cuántas placentas y bolsas hay.', 'Más riesgo de preeclampsia, anemia, parto pretérmino y hemorragia: control por alto riesgo.',
            'Parto vaginal posible si están en bolsas separadas y el primero viene de cabeza.', 'Una sola bolsa: cesárea entre las semanas 32 y 33+6.'] }
    ],
    ginecologia: [
        { t: 'Flujo vaginal', s: ['cdc'], l: [
            'Vaginosis: flujo gris con olor a pescado. Metronidazol 500 mg cada 12 horas por 7 días.', 'Candidiasis: picazón y grumos. Fluconazol 150 mg, dosis única. En embarazo, clotrimazol vaginal por 7 días.',
            'Tricomoniasis: flujo verdoso y espumoso. Metronidazol 500 mg cada 12 horas por 7 días. A la pareja, 2 g en dosis única.',
            'La vaginosis y la candidiasis no exigen tratar a la pareja.'] },
        { t: 'Cervicitis: gonorrea y clamidia', s: ['cdc'], l: [
            'Gonorrea: ceftriaxona 500 mg IM; 1 g si pesa 150 kg o más.', 'Clamidia, o si no la descartaste: doxiciclina 100 mg cada 12 horas por 7 días.',
            'En embarazo, clamidia: azitromicina 1 g, dosis única.', 'Trata a la pareja y ofrece VIH, sífilis y hepatitis B.'] },
        { t: 'Enfermedad inflamatoria pélvica', u: 1, s: ['cdc'], l: [
            'Trata ante dolor pélvico con uno solo: dolor al mover el cuello, dolor uterino o dolor anexial.', 'Haz siempre prueba de embarazo.',
            'Ambulatoria: ceftriaxona 500 mg IM, más doxiciclina 100 mg y metronidazol 500 mg cada 12 horas por 14 días.',
            'Hospitaliza: embarazo, absceso, vómito, fiebre alta, sin respuesta en 72 horas o duda quirúrgica.', 'Hospitalizada: ceftriaxona 1 g IV al día con doxiciclina y metronidazol.'] },
        { t: 'Violencia sexual', u: 1, s: ['cdc'], l: [
            'Es una urgencia, sin importar el tiempo transcurrido. Atiende sin exigir denuncia.', 'VIH: profilaxis antes de 72 horas, por 28 días.',
            'Ceftriaxona 500 mg IM, más doxiciclina 100 mg y metronidazol 500 mg cada 12 horas por 7 días. Si está embarazada, azitromicina 1 g en lugar de doxiciclina.',
            'Anticoncepción de emergencia lo antes posible.', 'Hepatitis B: vacuna; suma inmunoglobulina según el estado del agresor y las vacunas previas.',
            'Informa el derecho a la IVE, guarda la evidencia, ofrece salud mental, protege y notifica.'] },
        { t: 'Planificación familiar', s: ['res'], l: [
            'Los más eficaces: implante, DIU de cobre u hormonal y esterilización.', 'No des combinados si hay: migraña con aura, trombosis, hipertensión, cáncer de mama, 35 años o más y fumadora, o lactancia de menos de 6 semanas.',
            'Emergencia: levonorgestrel 1,5 mg hasta 72 horas, o ulipristal 30 mg hasta 120.', 'Condón siempre, además del método.'] },
        { t: 'Interrupción voluntaria del embarazo', s: ['res'], l: [
            'Hasta la semana 24 basta la decisión de la mujer. Después, tres causales.', 'Máximo 5 días calendario entre la solicitud y el procedimiento (Resolución 1575 de 2026).'],
            b: [['Abrir ruta completa', "switchTab('sivigila'); spAbrir('materna', 'ive')"]] },
        { t: 'Sangrado uterino anormal', s: ['ng88', 'aub'], l: [
            'Primero: prueba de embarazo y estabilidad.', 'Estructural, PALM: pólipo, adenomiosis, leiomioma, malignidad.', 'No estructural, COEIN: coagulopatía, ovulación, endometrio, iatrogenia, no clasificada.',
            'Hemograma, ferritina y ecografía transvaginal. TSH o coagulación según la historia.', 'Biopsia de endometrio: 45 años o más, o exposición prolongada a estrógenos (obesidad, anovulación), o si falla el tratamiento.',
            'Sangrado después de la menopausia: descarta cáncer de endometrio.'] },
        { t: 'Cáncer de cuello uterino', s: ['res'], l: [
            '25 a 29 años: citología, esquema 1-3-3. 30 a 65: ADN-VPH, esquema 1-5-5.', 'VPH positivo: lee la citología. Si es positiva, colposcopia en 30 días; si es negativa, repite el VPH a los 18 meses.',
            'Citología positiva: colposcopia en 30 días.', 'Sospecha clínica de cáncer: colposcopia y biopsia, máximo en 1 semana.',
            'NIC 2 o 3: ablación, LEEP o conización. La conización aumenta el riesgo de parto pretérmino.'], b: [['Qué hacer con el resultado', "switchTab('sivigila'); spAbrir('resultados', 'cuello')"]] },
        { t: 'Cáncer de mama', s: ['res'], l: [
            'Examen clínico cada año desde los 40.', 'Mamografía cada 2 años, de 50 a 69 años.', 'Masa, retracción, secreción con sangre o piel de naranja: estudia a cualquier edad.'],
            b: [['Qué hacer con el resultado', "switchTab('sivigila'); spAbrir('resultados', 'mama')"]] },
        { t: 'Examen ginecológico', l: [
            'Pide consentimiento y ofrece acompañante.', 'Mira la vulva y el periné. Con espéculo: cuello, secreción y lesiones.', 'Tacto bimanual: útero, anexos, fondos de saco y dolor al mover el cuello.',
            'Sangrado después de la semana 20: no hagas tacto.'] },
        { t: 'Menopausia', s: ['ng23'], l: [
            '12 meses sin menstruación. Desde los 45 años el diagnóstico es clínico: no pidas FSH.', 'Sofocos: terapia hormonal si no hay contraindicación. Con útero, siempre suma progestágeno.',
            'Riesgo de trombosis: prefiere estrógeno en parche o gel.', 'ISRS y clonidina no son primera línea para los sofocos. La terapia cognitivo-conductual ayuda.',
            'Sequedad vaginal: estrógeno vaginal.'] },
        { t: 'Ovario poliquístico', s: ['sop'], l: [
            'Dos de tres: ciclos irregulares, hiperandrogenismo, y ovario poliquístico en ecografía o antimülleriana alta en adultas.', 'En adolescentes, exige los dos primeros; no pidas ecografía ni antimülleriana.',
            'Descarta tiroides, prolactina e hiperplasia suprarrenal.', 'Hábitos saludables para todas. Anticonceptivo combinado para ciclos e hirsutismo; metformina para lo metabólico.',
            'Busca embarazo: letrozol es la primera línea.'] },
        { t: 'Endometriosis', s: ['ng73'], l: [
            'Dismenorrea intensa, dolor pélvico crónico, dolor con las relaciones o infertilidad.', 'Examen y ecografía normales no la descartan.', 'Empieza AINE y tratamiento hormonal sin esperar laparoscopia.',
            'Remite si no mejora, busca embarazo o sospechas compromiso de intestino o vejiga.'] },
        { t: 'Miomas', s: ['ng88'], l: [
            'Sangrado abundante, presión pélvica o infertilidad. Muchos no dan síntomas y solo se observan.', 'Ecografía, hemograma y ferritina.', 'DIU hormonal, ácido tranexámico o anticonceptivos para el sangrado. Cirugía si falla o según el deseo de embarazo.'] },
        { t: 'Incontinencia urinaria', s: ['ng123'], l: [
            'Pide uroanálisis y un diario de 3 días.', 'Esfuerzo o mixta: ejercicios de piso pélvico supervisados, mínimo 3 meses.', 'Urgencia: entrenamiento de vejiga, mínimo 6 semanas; luego un anticolinérgico.',
            'Evita la oxibutinina de liberación inmediata en mujeres mayores frágiles. Alternativa: mirabegrón.', 'Hematuria, masa o retención: remite.'] },
        { t: 'Prolapso genital', s: ['ng123'], l: [
            'Sensación de bulto o peso. Clasifica con POP-Q.', 'Sin síntomas, casi nunca requiere tratamiento.', 'Piso pélvico, estrógeno vaginal si hay atrofia, o pesario. Cirugía si no basta.'] }
    ]
};

/* ---------- Calculadoras: funciones puras ---------- */
const obsDia = (s) => (/^\d{4}-\d{2}-\d{2}$/.test(s || '') ? Date.parse(s + 'T00:00:00Z') / 864e5 : NaN); // en UTC: sin corrimiento de un día por la zona horaria
const obsHoy = (d = new Date()) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5;
const obsFecha = (d) => new Date(d * 864e5).toLocaleDateString('es-CO', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });
const obsSem = (d) => `${Math.floor(d / 7)}+${d % 7}`;

/* Diferencia máxima en días entre FUM y ecografía antes de cambiar la fecha (ACOG 700). d: edad por FUM el día de la ecografía. */
const obsTolera = (d) => (d <= 62 ? 5 : d <= 111 ? 7 : d <= 153 ? 10 : d <= 195 ? 14 : 21);

function obsEdad({ fum, eco, ecoSem = 0, ecoDias = 0, hoy = obsHoy() }) {
    const f = obsDia(fum), e = obsDia(eco), g = ecoSem * 7 + ecoDias;
    const hayFum = !isNaN(f), hayEco = !isNaN(e) && ecoSem > 0;
    if (!isNaN(e) !== ecoSem > 0) return { error: 'De la ecografía se necesitan la fecha en que se hizo y las semanas.' };
    if (!hayFum && !hayEco) return { error: 'Ingresa la FUM, o la fecha y el resultado de una ecografía.' };
    if (hayFum && f > hoy) return { error: 'La FUM está en el futuro. Revisa la fecha.' };
    if (hayEco && e > hoy) return { error: 'La fecha de la ecografía está en el futuro.' };
    if (hayEco && (!Number.isInteger(g) || ecoSem < 4 || ecoSem > 42 || ecoDias < 0 || ecoDias > 6)) return { error: 'La ecografía debe estar entre 4 y 42 semanas enteras, con 0 a 6 días.' };
    if (hayFum && hayEco && e < f) return { error: 'La ecografía es anterior a la FUM. Revisa las fechas.' };
    const r = { base: hayFum ? 'FUM' : 'ecografía' };
    let ini = hayFum ? f : e - g;
    if (hayFum && hayEco) {
        r.dif = Math.abs(e - g - f);
        r.tolera = obsTolera(e - f);
        r.cambia = r.dif > r.tolera;
        if (r.cambia) { ini = e - g; r.base = 'ecografía'; }
    }
    r.dias = hoy - ini;
    r.fpp = ini + 280;
    r.tardia = !hayEco || g >= 154;
    return r.dias > 308 ? { error: 'Da más de 44 semanas. Revisa las fechas.' } : r;
}

/* Cortes de El Ayadi 2016 en hemorragia obstétrica: 0,9 remitir, 1,4 intervenir, 1,7 riesgo extremo. */
function obsChoque(fc, pas) {
    if (!(fc > 0) || !(pas > 0)) return null;
    const ic = fc / pas;
    const [n, t] = ic >= 1.7 ? ['crit', 'Riesgo muy alto de muerte o daño de órgano. Reanimación y control del sangrado ya.']
        : ic >= 1.4 ? ['crit', 'Necesita intervención urgente en un centro de alta complejidad.']
            : ic >= 0.9 ? ['mal', 'Alerta: busca sangrado, inicia manejo y remite si no tienes cirugía ni sangre.']
                : ['ok', 'Menor de 0,9: dentro de lo esperado en una gestante o puérpera. Repite si sigue sangrando.'];
    return { ic, n, t };
}

function obsSangre({ humedas = 0, secas = 0, medida = 0, signos = false }) {
    if (secas < 0 || humedas < secas || medida < 0 || !(humedas + medida > 0)) return null;
    const ml = humedas - secas + medida;
    return { ml, hpp: ml >= 500 || (ml >= 300 && signos) };
}

const obsGoteo = (g, ml, dosis) => (g > 0 && ml > 0 && dosis > 0 ? dosis * ml / g : null);

function obsAltura(sem, cm) {
    if (!(sem > 0) || !(cm > 0)) return null;
    if (sem < 24 || sem > 38) return { t: 'Comparar centímetros con semanas sirve entre las semanas 24 y 38.' };
    const d = cm - sem;
    return Math.abs(d) <= 3 ? { ok: true, t: 'Acorde con la edad gestacional.' }
        : { ok: false, t: d < 0 ? 'Baja: revisa fechas y pide ecografía. Piensa en restricción del crecimiento u oligohidramnios.' : 'Alta: revisa fechas y pide ecografía. Piensa en embarazo múltiple, polihidramnios, feto grande o miomas.' };
}

/* ---------- Pantalla ---------- */
const obsNum = (id) => parseFloat(String(document.getElementById(id)?.value || '').replace(',', '.'));
const OBS_TONO = { ok: 'text-emerald-700 dark:text-emerald-400', mal: 'text-amber-700 dark:text-amber-400', crit: 'text-rose-700 dark:text-rose-400' };
function obsRes(id, titulo, detalle = '', tono = '') {
    const r = document.getElementById(id);
    if (!r) return;
    r.innerHTML = `<div class="p-3 mt-2 rounded-xl bg-slate-100 dark:bg-slate-800"><p class="font-bold text-sm ${OBS_TONO[tono] || 'text-slate-900 dark:text-white'}">${titulo}</p>${detalle ? `<p class="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">${detalle}</p>` : ''}</div>`;
}
const obsFalta = (id, t = 'Completa todos los campos.') => obsRes(id, t, '', 'mal');
const obsComa = (n, d) => n.toFixed(d).replace('.', ',');

function calcEdadGestacional() {
    const v = (id) => document.getElementById(id)?.value;
    const r = obsEdad({ fum: v('obs-fum'), eco: v('obs-eco-fecha'), ecoSem: obsNum('obs-eco') || 0, ecoDias: obsNum('obs-eco-dias') || 0 });
    if (r.error) return obsFalta('obs-eg-res', r.error);
    const d = [`Fecha probable de parto: <strong>${obsFecha(r.fpp)}</strong>. Calculada por ${r.base}.`];
    if (r.dif !== undefined) d.push(`Diferencia entre FUM y ecografía: ${r.dif} ${r.dif === 1 ? 'día' : 'días'} (límite: ${r.tolera}). ${r.cambia ? 'Lo supera: usa la ecografía.' : 'No lo supera: conserva la FUM.'}`);
    if (r.cambia && r.tardia) d.push('Ecografía tardía: antes de cambiar la fecha, descarta que el feto no esté creciendo bien.');
    else if (r.tardia) d.push('Sin una ecografía antes de la semana 22, la fecha es menos confiable.');
    obsRes('obs-eg-res', `Edad gestacional hoy: ${obsSem(r.dias)} semanas`, d.join('<br>'));
}

function calcBishop() {
    const total = ['dil', 'bor', 'cons', 'pos', 'alt'].reduce((s, k) => s + (obsNum('bishop-' + k) || 0), 0);
    obsRes('bishop-res', `Bishop: ${total}/13`, total >= 8 ? 'Cuello favorable: la inducción suele funcionar.' : 'Cuello no favorable: considera maduración cervical antes de inducir.', total >= 8 ? 'ok' : 'mal');
}

function calcIndiceChoque() {
    const r = obsChoque(obsNum('ic-fc'), obsNum('ic-pas'));
    if (!r) return obsFalta('ic-res');
    obsRes('ic-res', `Índice de choque: ${obsComa(r.ic, 2)}`, r.t, r.n);
}

function calcMEOWS() {
    const vals = ['fc', 'fr', 'pas', 'pad', 't', 'spo2', 'avpu', 'dolor'].map((k) => document.getElementById('meows-' + k)?.value || 'g');
    const rojos = vals.filter((v) => v === 'r').length, amar = vals.filter((v) => v === 'y').length;
    const n = `${rojos} en rojo y ${amar} en amarillo`;
    if (rojos || amar >= 2) obsRes('meows-res', 'Alerta activada', `${n}. Valoración médica urgente y plan de escalamiento.`, 'crit');
    else obsRes('meows-res', 'Sin alerta', amar ? `${n}. Repite pronto las mediciones.` : 'Sigue la vigilancia habitual.', amar ? 'mal' : 'ok');
}

function calcAlturaUterina() {
    const r = obsAltura(obsNum('au-sem'), obsNum('au-cm'));
    if (!r) return obsFalta('au-res');
    obsRes('au-res', r.t, '', r.ok ? 'ok' : 'mal');
}

function calcMgSO4() {
    const dosis = obsNum('mg-dosis'), r = obsGoteo(obsNum('mg-g'), obsNum('mg-ml'), dosis);
    if (r === null) return obsFalta('mg-res');
    obsRes('mg-res', `Pasa a ${obsComa(r, 1)} mL por hora`, `Son ${Math.round(r / 3)} gotas por minuto con equipo de 20 gotas/mL, o ${Math.round(r / 6)} con el de 10.${dosis > 2 ? ' <strong>Más de 2 g por hora supera la dosis usual.</strong>' : ''}`, dosis > 2 ? 'crit' : '');
}

function calcPerdidaSangre() {
    const r = obsSangre({ humedas: obsNum('sang-hum') || 0, secas: obsNum('sang-sec') || 0, medida: obsNum('sang-ml') || 0, signos: !!document.getElementById('sang-signos')?.checked });
    if (!r) return obsFalta('sang-res', 'Ingresa el peso de las compresas o la sangre medida. El peso húmedo debe ser mayor que el seco.');
    obsRes('sang-res', `Pérdida: ${Math.round(r.ml)} mL`, r.hpp ? 'Cumple criterio de hemorragia posparto: inicia toda la primera respuesta ya.' : 'No cumple el criterio todavía. Sigue midiendo y vigila los signos vitales.', r.hpp ? 'crit' : 'ok');
}

function obsPintar(sub) {
    const caja = document.getElementById('obs-fichas-' + sub);
    if (!caja || caja.childElementCount) return;
    caja.innerHTML = OBS_FICHAS[sub].map((f, i) => `
        <article id="obs-${sub}-${i}" class="scroll-mt-24 bg-white dark:bg-slate-800 rounded-2xl p-4 border ${f.u ? 'border-rose-300 dark:border-rose-800' : 'border-slate-200 dark:border-slate-700'} shadow-sm space-y-2 text-xs">
            <h3 class="font-extrabold text-sm text-slate-900 dark:text-white">${f.u ? '<i class="fa-solid fa-triangle-exclamation text-rose-600 dark:text-rose-400" aria-hidden="true"></i><span class="sr-only">Urgente:</span> ' : ''}${spEsc(f.t)}</h3>
            ${spLista(f.l)}
            ${f.b ? `<div class="flex flex-wrap gap-2">${f.b.map(([t, a]) => `<button onclick="${a}" class="${SP_CHIP}">${t}</button>`).join('')}</div>` : ''}
            ${f.s ? `<p class="text-slate-500 dark:text-slate-400">Fuente: ${f.s.map((k) => `<a href="${OBS_FUENTES[k][1]}" target="_blank" rel="noopener" class="underline">${OBS_FUENTES[k][0]}</a>`).join('; ')}.</p>` : '<p class="text-slate-500 dark:text-slate-400">Repaso general, sin guía citada.</p>'}
        </article>`).join('');
}

function switchObsSubTab(sub) {
    ['calc', ...Object.keys(OBS_FICHAS)].forEach((v) => {
        document.getElementById(`obs-view-${v}`)?.classList.toggle('hidden', v !== sub);
        const b = document.getElementById(`btn-obssub-${v}`);
        if (!b) return;
        ['bg-rose-600', 'text-white', 'shadow'].forEach((c) => b.classList.toggle(c, v === sub));
        ['bg-slate-100', 'dark:bg-slate-800', 'text-slate-600', 'dark:text-slate-300'].forEach((c) => b.classList.toggle(c, v !== sub));
        b.setAttribute('aria-pressed', v === sub);
    });
    if (OBS_FICHAS[sub]) obsPintar(sub);
}

function obsAbrir(sub, i) {
    switchTab('obstetricia');
    switchObsSubTab(sub);
    document.getElementById(`obs-${sub}-${i}`)?.scrollIntoView({ block: 'start' });
}

if (typeof module !== 'undefined') module.exports = { OBS_FICHAS, OBS_FUENTES, obsDia, obsEdad, obsTolera, obsChoque, obsSangre, obsGoteo, obsAltura };
