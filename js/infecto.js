/* =========================================================
   ADROOSIS | Infectología: síndromes, antibiograma, laboratorio y primeras 72 horas
   La lógica del antibiograma vive en js/antibiograma.js. Dosis de adulto con función renal normal, salvo que se diga otra cosa.
   ========================================================= */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const plano = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const lista = (a) => `<ul class="list-disc pl-5 space-y-1">${a.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const CAJA = 'bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm';

  /* ---------- Síndromes ---------- */
  const GRUPOS = [['ya', 'No dan espera', 'fa-bolt'], ['dia', 'Del día a día', 'fa-user-doctor'], ['rural', 'Rural y tropical', 'fa-tree']];
  const SINDROMES = window.sindromesData = [
    { g: 'ya', title: 'Sepsis y Choque Séptico', ya: 'Ceftriaxona 2 g IV + amikacina 15 mg/kg IV, y ajusta al foco', germs: 'E. coli, Klebsiella, S. aureus, neumococo',
      gravity: 'Hipotensión, lactato alto, confusión, llenado capilar lento o poca orina. Tamiza con NEWS2: el qSOFA solo no basta.',
      empiric: 'Foco desconocido o urinario: ceftriaxona 2 g IV c/24h + amikacina 15 mg/kg c/24h. Pulmonar: ceftriaxona 2 g + claritromicina 500 mg c/12h. Abdominal: ceftriaxona 2 g + metronidazol 500 mg c/8h, o piperacilina/tazobactam 4,5 g c/6h. Piel necrosante: ver Fascitis.',
      alt: 'Suma vancomicina si hay riesgo de SARM. Usa espectro más amplio si tuvo un germen resistente, hospitalización o antibióticos recientes.', duration: '7 días en la mayoría; 5 si es pulmonar',
      ped: 'Ampicilina 50 mg/kg c/8h + gentamicina 7,5 mg/kg/día, o ceftriaxona 80 mg/kg/día.',
      haz: ['Choque o sepsis probable: antibiótico en la primera hora. Duda sin choque: estudia rápido y decide antes de 3 horas.', 'Hemocultivos antes, si no te demoran.', 'Cristaloide: al menos 30 mL/kg en las primeras 3 horas.', 'PAM de 65 (60 a 65 desde los 65 años). Noradrenalina por vena periférica si no hay catéter central.', 'Controla el foco, idealmente antes de 6 horas.'],
      remite: 'Necesita vasopresor, ventilación o cirugía que no tienes.', src: 'SSC 2026 · OMS AWaRe' },
    { g: 'ya', title: 'Meningitis Bacteriana Aguda', ya: 'Ceftriaxona 2 g IV ya, sin esperar TAC ni punción', germs: 'Neumococo, meningococo, Listeria (desde 50 años, embarazo, inmunosupresión)',
      gravity: 'Fiebre, cefalea, rigidez de nuca, confusión. Petequias o púrpura: piensa en meningococo.',
      empiric: 'Ceftriaxona 2 g IV c/12h (o cefotaxima 2 g c/6h). Desde los 50 años, embarazo o inmunosupresión: suma ampicilina 2 g IV c/4h por Listeria. Dexametasona 0,15 mg/kg IV c/6h con la primera dosis.',
      alt: 'Si sospechas neumococo resistente, suma vancomicina 15 a 20 mg/kg c/8 a 12h. Alergia grave a betalactámicos: llama a infectología.', duration: 'Meningococo 5 a 7 días · Neumococo 10 a 14 · Sin germen 10 · Listeria 21',
      ped: 'Ceftriaxona 100 mg/kg/día. Recién nacido: ampicilina + gentamicina o cefotaxima.', haz: ['Hemocultivos y primera dosis. La punción va después si se demora.', 'Sigue la dexametasona solo si confirmas neumococo.', 'Notifica el caso y busca contactos cercanos.'],
      remite: 'Siempre, con el antibiótico ya puesto.', src: 'OMS AWaRe' },
    { g: 'ya', title: 'Fascitis Necrosante', ya: 'Cirugía urgente + piperacilina/tazobactam 4,5 g + clindamicina 900 mg IV', germs: 'S. pyogenes, S. aureus, mezcla con anaerobios',
      gravity: 'Dolor que no cuadra con lo que ves, ampollas, crepitación, piel morada, choque.',
      empiric: 'Piperacilina/tazobactam 4,5 g IV c/6h + clindamicina 900 mg IV c/8h. Suma vancomicina 15 a 20 mg/kg c/12h si hay riesgo de SARM.', alt: 'Confirmado S. pyogenes: penicilina + clindamicina.', duration: '2 a 3 semanas',
      haz: ['Llama a cirugía antes que a imágenes: una imagen no debe retrasar el quirófano.', 'Marca el borde con un esfero y revísalo cada hora.'], remite: 'Siempre y de inmediato si no hay cirugía.', src: 'OMS AWaRe · CDC' },
    { g: 'ya', title: 'Neutropenia Febril', ya: 'Piperacilina/tazobactam 4,5 g IV c/6h', germs: 'Pseudomonas, enterobacterias, S. aureus, estreptococos', gravity: 'Neutrófilos menores de 500 y fiebre. Puede no haber ningún otro signo.',
      empiric: 'Alto riesgo: piperacilina/tazobactam 4,5 g IV c/6h. Suma amikacina 15 mg/kg si está en choque o hay riesgo de resistencia, y vancomicina si sospechas SARM o catéter.', alt: 'Meropenem 1 g IV c/8h. Bajo riesgo y vía oral posible: amoxicilina/clavulanato 500/125 mg c/8h ± ciprofloxacino 500 mg c/12h.', duration: 'Hasta resolver la infección y 48 horas sin fiebre',
      ped: 'Piperacilina/tazobactam 100 mg/kg c/8h.', haz: ['Hemocultivos de vena y de catéter, si tiene.', 'No hagas tacto rectal ni pongas nada por esa vía.'], remite: 'Siempre: necesita oncohematología.', src: 'OMS AWaRe' },

    { g: 'dia', title: 'Neumonía Adquirida en la Comunidad (NAC)', ya: 'En casa: amoxicilina 1 g VO c/8h. En el hospital: ceftriaxona 2 g IV c/24h', germs: 'Neumococo, Mycoplasma, H. influenzae, Legionella', gravity: 'CURB-65 de 2 o más: hospitaliza. Saturación baja, confusión o choque: UCI.', calc: ['curb65', 'CURB-65'],
      empiric: 'Ambulatorio sano: amoxicilina 1 g VO c/8h o doxiciclina 100 mg c/12h. Con comorbilidad: amoxicilina/clavulanato 875/125 mg c/12h + azitromicina o doxiciclina. Hospitalizado: ceftriaxona 1 a 2 g IV c/24h + claritromicina 500 mg c/12h.', alt: 'Levofloxacino 750 mg c/24h (IV o VO).', duration: '5 días si está estable',
      haz: ['Piensa en tuberculosis si lleva más de 2 semanas con tos.', 'Reevalúa a las 48 a 72 horas: si no mejora, busca derrame.'], remite: 'Falla respiratoria, choque o derrame que requiere drenaje.', src: 'OMS AWaRe · ATS/IDSA 2019' },
    { g: 'dia', title: 'Infección Urinaria Baja (cistitis)', ya: 'Nitrofurantoína 100 mg VO c/12h por 5 días', germs: 'E. coli, Klebsiella, Proteus, S. saprophyticus', gravity: 'Fiebre, dolor lumbar o vómito: ya no es cistitis.',
      empiric: 'Nitrofurantoína 100 mg c/12h (liberación modificada) o 50 mg c/6h por 5 días.', alt: 'TMP/SMX 160/800 mg c/12h por 3 días, si la resistencia local es baja. Amoxicilina/clavulanato 500/125 mg c/8h por 3 a 5 días.', duration: '3 a 5 días · Embarazo 5 · Hombres 7',
      haz: ['Mujer joven con cuadro típico: no necesita urocultivo.', 'Embarazo, hombre o recaída: sí pídelo.', 'Bacteriuria sin síntomas no se trata, salvo embarazo o cirugía urológica.'], remite: 'Recurrencias o sospecha de obstrucción.', src: 'OMS AWaRe' },
    { g: 'dia', title: 'Infección Urinaria (ITU) / Pielonefritis', ya: 'Ceftriaxona 1 g IV c/24h', germs: 'E. coli, Klebsiella, Proteus, Enterococcus', gravity: 'Sepsis, embarazo, obstrucción, riñón único, vómito que impide la vía oral.',
      empiric: 'Leve: ciprofloxacino 500 mg VO c/12h, si no lo usó en el último año. Moderada o grave: ceftriaxona 1 g IV c/24h, sola o con amikacina 15 mg/kg/día.', alt: 'Amikacina 15 mg/kg/día o gentamicina 5 mg/kg/día IV.', duration: '7 días desde el primer antibiótico que sí servía. Hombre con posible prostatitis: 10 a 14',
      haz: ['Urocultivo siempre, antes del antibiótico.', 'Ecografía si está séptico o no mejora en 72 horas.', 'Evita el fármaco al que ya fue resistente.'], remite: 'Obstrucción con infección: necesita drenaje urgente.', src: 'OMS AWaRe · IDSA 2025' },
    { g: 'dia', title: 'Piel y Tejidos Blandos (celulitis, erisipela, impétigo)', ya: 'Cefalexina 500 mg VO c/8h por 5 días', germs: 'S. pyogenes, S. aureus', gravity: 'Avance rápido, dolor desproporcionado, crepitación o choque: es fascitis hasta demostrar lo contrario.',
      empiric: 'Leve: cefalexina 500 mg c/8h, dicloxacilina 500 mg c/6h o amoxicilina/clavulanato 500/125 mg c/8h. Hospitalizado: cefazolina 2 g IV c/8h u oxacilina 2 g IV c/6h.', alt: 'Riesgo de SARM: clindamicina 600 mg VO c/8h o TMP/SMX. Grave: vancomicina IV.', duration: '5 días',
      ped: 'Cefalexina 25 mg/kg por dosis c/12h. Impétigo pequeño: mupirocina 2 % por 5 días.', haz: ['Absceso: drénalo. Es lo que cura.', 'No tomes hisopado de piel intacta.'], remite: 'Sospecha de fascitis o infección en la órbita o la mano.', src: 'OMS AWaRe' },
    { g: 'dia', title: 'Heridas, Mordeduras y Tétanos', ya: 'Lava 15 minutos con agua y jabón', germs: 'Pasteurella, Capnocytophaga, S. aureus, anaerobios', gravity: 'Mano, cara, cerca de una articulación, inmunosupresión.', alg: ['rabia_tetanos', 'Algoritmo de rabia y tétanos'],
      empiric: 'Infectada: amoxicilina/clavulanato 500/125 mg VO c/8h por 5 días. Sin infección: no des antibiótico de rutina; 3 días solo si es de alto riesgo.', alt: 'Alergia grave a penicilina: consulta la alternativa con infectología.', duration: '5 días si está infectada · 3 si es profilaxis',
      haz: ['Rabia: decide vacuna y suero en cada mordedura.', 'Tétanos, herida sucia: refuerzo si pasaron 5 años; inmunoglobulina 250 UI IM si el esquema es incompleto o desconocido.', 'Tétanos, herida limpia: refuerzo si pasaron 10 años.'], remite: 'Compromiso de tendón, articulación o hueso.', src: 'OMS AWaRe · CDC' },
    { g: 'dia', title: 'Infección Intraabdominal Complicada (apendicitis, colecistitis, peritonitis)', ya: 'Ceftriaxona 2 g IV + metronidazol 500 mg IV', germs: 'E. coli, Klebsiella, Bacteroides, enterococos', gravity: 'Abdomen en tabla, sepsis, foco que no se puede controlar.',
      empiric: 'Leve: amoxicilina/clavulanato 1,2 g IV c/8h, o ceftriaxona 2 g c/24h + metronidazol 500 mg c/8h. Grave: piperacilina/tazobactam 4,5 g IV c/6h.', alt: 'Ciprofloxacino 500 mg c/12h + metronidazol. Meropenem 1 g c/8h solo con alto riesgo de BLEE.', duration: '5 días tras controlar el foco. Si no era complicada, suspende al operar',
      haz: ['Cirugía o drenaje: sin eso el antibiótico falla.', 'Absceso hepático: drenaje; piensa en ameba.'], remite: 'Si no hay cirugía. Pon la primera dosis antes de salir.', src: 'OMS AWaRe' },
    { g: 'dia', title: 'Diarrea Aguda Infecciosa', ya: 'Hidrata. Casi nunca necesita antibiótico', germs: 'Virus, E. coli, Shigella, Salmonella, Campylobacter, V. cholerae', gravity: 'Deshidratación grave, mucha sangre, inmunosupresión.',
      empiric: 'Solo con sangre abundante o inmunosupresión grave: ciprofloxacino 500 mg VO c/12h por 3 días, o azitromicina 500 mg el día 1 y 250 mg los días 2 a 4.', alt: 'Ceftriaxona 1 g/día por 3 días. Sin mejoría en 24 a 48 horas: piensa en ameba (metronidazol). Cólera grave: doxiciclina 300 mg o azitromicina 1 g, dosis única.', duration: '3 a 4 días, si está indicado',
      haz: ['Suero oral, plan A, B o C. Zinc en niños.', 'No uses quinolona si sospechas E. coli con toxina Shiga.', 'Loperamida: nunca con fiebre o sangre.'], remite: 'Choque que no responde o falla renal.', src: 'OMS AWaRe' },
    { g: 'dia', title: 'Faringoamigdalitis Estreptocócica', ya: 'Confirma primero: la mayoría es viral', germs: 'S. pyogenes (grupo A)', gravity: 'Trismus, babeo, estridor o voz de papa caliente.', calc: ['centor', 'Centor'],
      empiric: 'Amoxicilina 500 mg VO c/12h por 10 días (niños 50 mg/kg/día, máximo 1 g), o penicilina G benzatínica IM, dosis única: 1,2 millones UI desde 27 kg; 600.000 si pesa menos.', alt: 'Alergia leve: cefalexina 500 mg c/12h por 10 días. Alergia grave: azitromicina 500 mg y luego 250 mg/día por 4 días, o clindamicina 300 mg c/8h por 10 días.', duration: '10 días (azitromicina 5)', haz: ['Usa Centor y prueba rápida.', 'Con tos y mocos, no des antibiótico.'], remite: 'Absceso periamigdalino o vía aérea en riesgo.', src: 'CDC 2025' },
    { g: 'dia', title: 'Uretritis y Cervicitis (gonorrea y clamidia)', ya: 'Ceftriaxona 500 mg IM dosis única + doxiciclina 100 mg VO c/12h por 7 días', germs: 'N. gonorrhoeae, C. trachomatis', gravity: 'Dolor pélvico, fiebre o testículo inflamado: ya subió.',
      empiric: 'Ceftriaxona 500 mg IM (1 g desde 150 kg) + doxiciclina 100 mg c/12h por 7 días si no descartaste clamidia.', alt: 'Embarazo: azitromicina 1 g en lugar de doxiciclina. Alergia grave a cefalosporinas: gentamicina 240 mg IM + azitromicina 2 g VO.', duration: 'Dosis única + 7 días', haz: ['Ofrece VIH, sífilis y hepatitis B.', 'Trata a la pareja.', 'Repite la prueba a los 3 meses.'], remite: 'Falla después de un tratamiento bien hecho.', src: 'CDC 2021' },
    { g: 'dia', title: 'Enfermedad Inflamatoria Pélvica', ya: 'Ceftriaxona 500 mg IM + doxiciclina + metronidazol por 14 días', germs: 'N. gonorrhoeae, C. trachomatis, anaerobios', gravity: 'Embarazo, absceso, vómito, fiebre alta o abdomen quirúrgico: hospitaliza.',
      empiric: 'Ceftriaxona 500 mg IM dosis única (1 g desde 150 kg) + doxiciclina 100 mg c/12h + metronidazol 500 mg c/12h, por 14 días.', alt: 'Hospitalizada: ceftriaxona 1 g IV/día + doxiciclina + metronidazol.', duration: '14 días', haz: ['Prueba de embarazo siempre.', 'Reevalúa en 72 horas.', 'Trata a la pareja.'], remite: 'Absceso tuboovárico o sin respuesta en 72 horas.', src: 'CDC 2021' },
    { g: 'dia', title: 'Sífilis', ya: 'Penicilina G benzatínica 2,4 millones UI IM', germs: 'Treponema pallidum', gravity: 'Síntomas neurológicos, visuales o auditivos: piensa en neurosífilis.',
      empiric: 'Temprana (menos de 1 año): una dosis. Tardía o de duración desconocida: una dosis semanal por 3 semanas. En embarazo, solo penicilina.', alt: 'Alergia, sin embarazo: doxiciclina 100 mg c/12h por 14 días en la temprana. Embarazo con alergia: desensibiliza. Neurosífilis: penicilina G 2 a 4 millones UI IV c/4h por 14 días.', duration: '1 o 3 dosis', haz: ['Trata a las parejas de los últimos 90 días.', 'Controla títulos a los 3, 6 y 12 meses: deben caer 4 veces.', 'Pide VIH.'], remite: 'Neurosífilis o sífilis congénita.', src: 'OMS AWaRe · CDC 2021' },
    { g: 'dia', title: 'Colitis por Clostridioides difficile', ya: 'Suspende el antibiótico que la causó + vancomicina 125 mg VO c/6h', germs: 'C. difficile', gravity: 'Hipotensión, íleo o megacolon: fulminante.',
      empiric: 'Vancomicina 125 mg VO c/6h por 10 días. Fidaxomicina si la hay.', alt: 'Si no hay vancomicina oral y no es grave: metronidazol 500 mg VO c/8h. Fulminante: vancomicina 500 mg c/6h por sonda o boca.', duration: '10 días', haz: ['La vancomicina IV no sirve aquí.', 'Lávate con agua y jabón: el alcohol no mata esporas.', 'No repitas la prueba como control.'], remite: 'Fulminante: necesita cirugía y UCI.', src: 'IDSA/SHEA 2021 · OMS AWaRe' },
    { g: 'dia', title: 'Neumonía Hospitalaria', ya: 'Piperacilina/tazobactam 4,5 g IV c/6h si hay riesgo de Pseudomonas', germs: 'Pseudomonas, enterobacterias, S. aureus', gravity: 'Ventilación, choque, antibiótico IV reciente.',
      empiric: 'Bajo riesgo de resistencia: ceftriaxona 2 g c/24h o amoxicilina/clavulanato 1,2 g IV c/8h. Riesgo de Pseudomonas: piperacilina/tazobactam 4,5 g c/6h.', alt: 'Suma vancomicina si hay riesgo de SARM.', duration: '7 días', haz: ['Muestra respiratoria antes del antibiótico.', 'Baja el espectro con el cultivo.'], remite: 'Necesita ventilación o germen resistente.', src: 'OMS AWaRe' },
    { g: 'dia', title: 'Artritis Séptica y Osteomielitis', ya: 'Punciona la articulación y drena. Luego oxacilina 2 g IV c/6h', germs: 'S. aureus, estreptococos, gonococo, Salmonella', gravity: 'Articulación caliente que no puede mover: urgencia, se destruye en días.',
      empiric: 'Oxacilina 2 g IV c/6h o cefazolina 2 g IV c/8h.', alt: 'Bacilos gramnegativos o gonococo: ceftriaxona 2 g/día. Alergia o SARM sensible: clindamicina 600 mg c/8h.', duration: '4 a 6 semanas · Gonocócica: 2', haz: ['Líquido articular y hemocultivos antes del antibiótico.', 'Primera semana por vía IV.'], remite: 'Siempre: necesita lavado por ortopedia.', src: 'OMS AWaRe' },

    { g: 'rural', title: 'Malaria no complicada', ya: 'Gota gruesa hoy mismo y trata según la especie', germs: 'Plasmodium vivax, P. falciparum', gravity: 'Confusión, convulsiones, ictericia, falla renal, hipoglucemia, sangrado o choque: es complicada, remite ya.',
      empiric: 'P. falciparum: artemeter/lumefantrina por 3 días + primaquina dosis única. P. vivax: cloroquina por 3 días + primaquina 14 días. El CDC alargó artemeter/lumefantrina a 5 días en agosto de 2026: confirma con el INS cuál aplica.', alt: 'Grave: artesunato 2,4 mg/kg IV a las 0, 12 y 24 horas, y luego el esquema oral completo. Dosis orales por peso según la guía del Ministerio de Salud y el INS.', duration: '3 días, más primaquina según la especie', haz: ['Antes de la primaquina: prueba de G6PD. En embarazo está prohibida.', 'Notifica el caso.'], remite: 'Signos de gravedad, embarazo o vómito persistente.', src: 'CDC 2026 · esquema nacional' },
    { g: 'rural', title: 'Leptospirosis', ya: 'Doxiciclina 100 mg VO c/12h por 7 días, sin esperar el laboratorio', germs: 'Leptospira', gravity: 'Ictericia, falla renal, sangrado o tos con sangre.',
      empiric: 'Leve: doxiciclina 100 mg VO c/12h por 7 días. Grave: penicilina G 1,5 millones UI IV c/6h o ceftriaxona 1 g IV/día.', alt: 'Leve, sin doxiciclina: azitromicina 500 mg/día por 3 días o amoxicilina 500 mg c/6h por 7 días.', duration: '7 días (azitromicina 3)', haz: ['Pregunta por agua estancada, inundación, ratas o ganado.', 'Se parece al dengue: mira la creatinina y la bilirrubina.'], remite: 'Falla renal, ictericia o hemorragia pulmonar.', src: 'CDC 2026' },
    { g: 'rural', title: 'Rickettsiosis (fiebre manchada)', ya: 'Doxiciclina 100 mg c/12h YA, a cualquier edad y en embarazo', germs: 'Rickettsia rickettsii y otras', gravity: 'Es mortal si se retrasa. El brote puede faltar o salir tarde.',
      empiric: 'Doxiciclina 100 mg c/12h, VO o IV. Menos de 45 kg: 2,2 mg/kg c/12h.', alt: 'No hay una alternativa igual de buena. Evita las sulfas: la empeoran.', duration: 'Hasta 3 días sin fiebre, mínimo 5 a 7', haz: ['Pregunta por garrapatas y caballos, chigüiros o perros.', 'Fiebre + cefalea + brote en palmas y plantas: trata sin esperar serología.'], remite: 'Compromiso neurológico, respiratorio o choque.', src: 'CDC 2026' }
  ];

  function cajon(t, cuerpo, tono) {
    return `<div class="rounded-xl p-3 ${tono}"><p class="text-[10px] font-extrabold uppercase tracking-wide opacity-70">${t}</p><div class="mt-0.5">${cuerpo}</div></div>`;
  }
  const GRIS = 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200', ROJO = 'bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200', VERDE = 'bg-teal-50 dark:bg-teal-950/40 text-teal-900 dark:text-teal-100', AMBAR = 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-100';
  const BOTON = 'px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-rose-600 hover:text-white transition-colors';

  function tarjeta(s, abierta) {
    return `<details class="${CAJA} inf-ficha" ${abierta ? 'open' : ''}>
      <summary class="cursor-pointer p-4 flex items-start gap-3">
        <div class="min-w-0 flex-1"><h4 class="font-extrabold text-sm text-slate-900 dark:text-white">${esc(s.title)}</h4>
        <p class="text-xs text-teal-700 dark:text-teal-300 font-semibold mt-1">${esc(s.ya)}</p></div>
        <i class="fa-solid fa-chevron-down text-slate-400 mt-1 shrink-0" aria-hidden="true"></i>
      </summary>
      <div class="px-4 pb-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs leading-relaxed">
        ${cajon('Alarma', esc(s.gravity), ROJO)}${cajon('Gérmenes', esc(s.germs), GRIS)}
        <div class="sm:col-span-2">${cajon('Primera línea', esc(s.empiric), VERDE)}</div>
        ${cajon('Alternativa', esc(s.alt), AMBAR)}${cajon('Duración', esc(s.duration), GRIS)}
        ${s.ped ? `<div class="sm:col-span-2">${cajon('Niños', esc(s.ped), GRIS)}</div>` : ''}
        <div class="sm:col-span-2">${cajon('No olvides', lista(s.haz), GRIS)}</div>
        <div class="sm:col-span-2">${cajon('Remite', esc(s.remite), ROJO)}</div>
        <div class="sm:col-span-2 flex flex-wrap items-center gap-2 pt-1">
          ${s.calc ? `<button type="button" class="${BOTON}" onclick="infIrCalc('${s.calc[0]}')"><i class="fa-solid fa-calculator mr-1"></i>${s.calc[1]}</button>` : ''}
          ${s.alg ? `<button type="button" class="${BOTON}" onclick="switchTab('algoritmos');algOpen('${s.alg[0]}')"><i class="fa-solid fa-diagram-project mr-1"></i>${s.alg[1]}</button>` : ''}
          <button type="button" class="${BOTON}" onclick="switchInfectoSubTab('antibiograma')"><i class="fa-solid fa-vial-virus mr-1"></i>Ya tengo el antibiograma</button>
          <span class="text-[10px] text-slate-400 ml-auto">Fuente: ${esc(s.src)}</span>
        </div>
      </div></details>`;
  }

  function renderInfectoSindromes() {
    const c = $('inf-sindromes-container');
    if (!c) return;
    const q = plano(($('inf-sindrome-search') || {}).value || '').trim(), pal = q.split(/\s+/);
    const ok = SINDROMES.filter((s) => { const t = plano([s.title, s.germs, s.ya, s.empiric, s.alt].join(' ')); return pal.every((p) => t.includes(p)); });
    // Si el texto coincide con un título (viene del buscador), va esa ficha y no las que la mencionan
    const exacta = ok.filter((s) => plano(s.title) === q), ver = exacta.length ? exacta : ok;
    c.innerHTML = GRUPOS.map(([g, n, ic]) => {
      const l = ver.filter((s) => s.g === g), dengue = g === 'rural' && (!q || 'dengue zika chikungunya arbovirosis'.includes(q));
      return l.length || dengue ? `<div class="space-y-2"><h3 class="text-xs font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400"><i class="fa-solid ${ic} mr-1.5 text-rose-500"></i>${n}</h3>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-2 items-start">${l.map((s) => tarjeta(s, ver.length === 1)).join('')}${dengue ? `<button type="button" onclick="switchTab('dengue')" class="${CAJA} p-4 text-left hover:border-rose-400"><span class="font-extrabold text-sm text-slate-900 dark:text-white">Dengue</span><span class="block text-xs text-teal-700 dark:text-teal-300 font-semibold mt-1">Fases, alarma y líquidos, en su propio módulo <i class="fa-solid fa-arrow-right ml-1"></i></span></button>` : ''}</div></div>` : '';
    }).join('') || '<p class="text-sm text-slate-500 p-4">Nada coincide. Prueba con el germen, el órgano o el antibiótico.</p>';
  }

  /* ---------- Laboratorio y gérmenes ---------- */
  const GRAM = [
    { id: 'racimos', b: 'Cocos + en racimos', q: 'Estafilococo', real: 'S. aureus es real siempre, aunque salga en una sola toma. El coagulasa negativo en una sola toma se considera contaminante.', haz: 'Trátalo como S. aureus hasta tener el nombre: cefazolina 2 g IV c/8h si el riesgo de SARM es bajo; vancomicina si es alto o está grave. Repite hemocultivos y busca catéter, piel, hueso y soplo.', g: 'saureus' },
    { id: 'cadenas', b: 'Cocos + en cadenas o pares', q: 'Estreptococo, neumococo o enterococo', real: 'Neumococo, S. pyogenes y enterococo son reales. Los estreptococos viridans en una sola toma pueden ser contaminantes.', haz: 'Ceftriaxona 2 g IV cubre estreptococo y neumococo, pero nunca enterococo. Si el foco es urinario, biliar o una válvula, suma ampicilina 2 g IV c/6h.', g: 'efaecalis' },
    { id: 'bneg', b: 'Bacilos −', q: 'Enterobacterias o Pseudomonas', real: 'Tómalo como real con una sola toma.', haz: 'Busca orina, vía biliar y abdomen. Estable: ceftriaxona 2 g IV. Grave, neutropénico u hospitalizado: piperacilina/tazobactam 4,5 g c/6h, o meropenem si ya tuvo BLEE.', g: 'ecoli' },
    { id: 'bpos', b: 'Bacilos +', q: 'Corynebacterium o Bacillus; a veces Listeria', real: 'Muchas veces es contaminante, sobre todo en una sola toma. Repite hemocultivos.', haz: 'Embarazo, 50 años o más, inmunosupresión o síntomas neurológicos: piensa en Listeria y da ampicilina 2 g IV c/4h. Las cefalosporinas no la cubren.' },
    { id: 'dneg', b: 'Diplococos −', q: 'Meningococo o gonococo', real: 'Real siempre.', haz: 'Ceftriaxona 2 g IV c/12h ya. Aísla por gotas y busca contactos cercanos si es meningococo.' },
    { id: 'lev', b: 'Levaduras', q: 'Candida', real: 'En sangre no la descartes como contaminante. En orina o esputo suele ser colonización.', haz: 'En sangre: una equinocandina, por ejemplo caspofungina 70 mg IV y luego 50 mg/día. Si no está crítico y es poco probable la resistencia, fluconazol es aceptable. Remite: necesita infectología.' }
  ];
  let gram = null;
  function infGram(id) {
    gram = gram === id ? null : id;
    const c = $('inf-gram'), x = GRAM.find((y) => y.id === gram);
    if (!c) return;
    c.innerHTML = `<div class="grid grid-cols-2 sm:grid-cols-3 gap-2">${GRAM.map((y) => `<button type="button" onclick="infGram('${y.id}')" aria-pressed="${y.id === gram}" class="p-3 rounded-xl border text-left text-xs font-bold ${y.id === gram ? 'bg-rose-600 border-rose-600 text-white' : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100'}">${y.b}</button>`).join('')}</div>` +
      (x ? `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3 text-xs leading-relaxed">${cajon('Lo más probable', `<strong>${x.q}</strong>`, GRIS)}${cajon('¿Real o contaminante?', x.real, AMBAR)}<div class="sm:col-span-2">${cajon('Qué haces mientras llega el nombre', x.haz, VERDE)}</div>${x.g ? `<div class="sm:col-span-2"><button type="button" class="${BOTON}" onclick="infAbrirAbg('${x.g}')"><i class="fa-solid fa-vial-virus mr-1"></i>Cuando llegue el antibiograma</button></div>` : ''}</div>` : '');
  }

  const GERMENES = window.germenesData = [
    { name: 'Escherichia coli', cat: 'gram_neg', type: 'Bacilo −', infections: 'Orina, abdomen, sangre', primary: 'Cistitis: nitrofurantoína. Seria: ceftriaxona. Con BLEE: ertapenem o meropenem.', ojo: 'Ceftriaxona R quiere decir probable BLEE.', abg: 'ecoli' },
    { name: 'Klebsiella pneumoniae', cat: 'gram_neg', type: 'Bacilo −', infections: 'Orina, pulmón, absceso hepático, hospital', primary: 'Ceftriaxona si es sensible. Con BLEE: carbapenémico. Con KPC: ceftazidima/avibactam.', ojo: 'Siempre resistente a ampicilina.', abg: 'klebsiella' },
    { name: 'Enterobacter cloacae complex', cat: 'gram_neg', type: 'Bacilo −', infections: 'Hospital, catéter, orina', primary: 'Cefepime si es sensible; si no, carbapenémico.', ojo: 'No confíes en ceftriaxona aunque salga S (AmpC).', abg: 'enterobacter' },
    { name: 'Proteus mirabilis', cat: 'gram_neg', type: 'Bacilo −', infections: 'Orina con cálculos o sonda', primary: 'Ceftriaxona, amoxicilina/clavulanato o TMP/SMX si son sensibles.', ojo: 'Siempre resistente a nitrofurantoína y colistina.', abg: 'proteus' },
    { name: 'Pseudomonas aeruginosa', cat: 'gram_neg', type: 'Bacilo − no fermentador', infections: 'Neumonía hospitalaria, quemados, sonda', primary: 'Cefepime, ceftazidima o piperacilina/tazobactam a dosis alta.', ojo: 'Ceftriaxona, ertapenem y TMP/SMX no la cubren.', abg: 'paeruginosa' },
    { name: 'Acinetobacter baumannii', cat: 'gram_neg', type: 'Cocobacilo −', infections: 'UCI, ventilador, heridas', primary: 'Meropenem si es sensible. Resistente: basado en sulbactam, con infectología.', ojo: 'Confirma que no sea solo colonización.', abg: 'acinetobacter' },
    { name: 'Staphylococcus aureus', cat: 'gram_pos', type: 'Coco + en racimos', infections: 'Piel, hueso, sangre, válvulas', primary: 'SASM: cefazolina u oxacilina. SARM: vancomicina.', ojo: 'En sangre nunca es contaminante.', abg: 'saureus' },
    { name: 'Estafilococo coagulasa negativo', cat: 'gram_pos', type: 'Coco + en racimos', infections: 'Catéter, prótesis', primary: 'Vancomicina, si de verdad es infección.', ojo: 'En una sola toma se considera contaminante.', abg: 'sepidermidis' },
    { name: 'Streptococcus pneumoniae', cat: 'gram_pos', type: 'Diplococo +', infections: 'Pulmón, meninges, oído', primary: 'Amoxicilina, penicilina o ceftriaxona.', ojo: 'En meningitis los cortes son más estrictos.', abg: 'spneumoniae' },
    { name: 'Streptococcus pyogenes (grupo A)', cat: 'gram_pos', type: 'Coco + en cadenas', infections: 'Garganta, erisipela, fascitis', primary: 'Penicilina o amoxicilina. Fascitis: suma clindamicina y cirugía.', ojo: 'Dolor desproporcionado: piensa en fascitis.' },
    { name: 'Enterococcus faecalis / faecium', cat: 'gram_pos', type: 'Coco + en cadenas', infections: 'Orina, abdomen, válvulas', primary: 'Ampicilina si es sensible; si no, vancomicina. Resistente a vancomicina: linezolid.', ojo: 'Ninguna cefalosporina lo cubre.', abg: 'efaecalis' },
    { name: 'Listeria monocytogenes', cat: 'gram_pos', type: 'Bacilo +', infections: 'Meninges, sangre, embarazo', primary: 'Ampicilina 2 g IV c/4h.', ojo: 'Las cefalosporinas no la cubren.' },
    { name: 'Bacteroides fragilis', cat: 'anaerobios', type: 'Bacilo − anaerobio', infections: 'Abdomen, pelvis, abscesos', primary: 'Metronidazol, piperacilina/tazobactam o amoxicilina/clavulanato.', ojo: 'Drena el absceso.' },
    { name: 'Clostridioides difficile', cat: 'anaerobios', type: 'Bacilo + con esporas', infections: 'Diarrea por antibióticos', primary: 'Vancomicina 125 mg VO c/6h por 10 días, o fidaxomicina.', ojo: 'La vancomicina IV no sirve.' },
    { name: 'Mycoplasma pneumoniae', cat: 'atipicos', type: 'Sin pared', infections: 'Neumonía leve, tos larga', primary: 'Azitromicina o doxiciclina.', ojo: 'Los betalactámicos no le hacen nada.' },
    { name: 'Legionella pneumophila', cat: 'atipicos', type: 'Bacilo − intracelular', infections: 'Neumonía grave con diarrea e hiponatremia', primary: 'Levofloxacino o azitromicina.', ojo: 'Los betalactámicos no le hacen nada.' },
    { name: 'Chlamydia trachomatis', cat: 'atipicos', type: 'Intracelular', infections: 'Uretritis, cervicitis, pelvis', primary: 'Doxiciclina 100 mg c/12h por 7 días. Embarazo: azitromicina 1 g.', ojo: 'Trata a la pareja.' }
  ];
  let categoria = 'all';
  function filterGermsCategory(cat) {
    categoria = cat;
    document.querySelectorAll('.germ-cat-btn').forEach((b) => activa(b, b.dataset.cat === cat));
    renderInfectoGermenes();
  }
  function activa(b, si) {
    ['bg-rose-600', 'text-white', 'shadow'].forEach((c) => b.classList.toggle(c, si));
    ['bg-slate-100', 'dark:bg-slate-800', 'text-slate-600', 'dark:text-slate-300'].forEach((c) => b.classList.toggle(c, !si));
    b.setAttribute('aria-pressed', si);
  }
  function renderInfectoGermenes() {
    const c = $('inf-germenes-container');
    if (!c) return;
    const q = plano(($('inf-germen-search') || {}).value || '').trim();
    c.innerHTML = GERMENES.filter((g) => (categoria === 'all' || g.cat === categoria) && plano(g.name + ' ' + g.infections).includes(q)).map((g) => `<div class="${CAJA} p-4 space-y-2 text-xs">
      <div class="flex items-start justify-between gap-2"><h4 class="font-bold text-slate-900 dark:text-white text-sm italic">${g.name}</h4><span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 shrink-0">${g.type}</span></div>
      <p class="text-slate-500 dark:text-slate-400">${g.infections}</p>
      <p class="text-teal-800 dark:text-teal-200 font-semibold">${g.primary}</p>
      <p class="text-amber-700 dark:text-amber-300"><i class="fa-solid fa-triangle-exclamation mr-1"></i>${g.ojo}</p>
      ${g.abg ? `<button type="button" class="text-rose-600 dark:text-rose-400 font-bold hover:underline py-1" onclick="infAbrirAbg('${g.abg}')">Leer su antibiograma</button>` : ''}</div>`).join('') || '<p class="text-sm text-slate-500 p-4">Ningún germen coincide.</p>';
  }

  /* ---------- Primeras 72 horas ---------- */
  const ORAL = [['mejora', 'Mejora y está estable: presión, pulso, sin vasopresor'], ['traga', 'Tolera y absorbe por boca'], ['foco', 'El foco está controlado'], ['activo', 'Hay un antibiótico oral al que el germen es sensible y que llega al sitio']];
  const oral = {};
  function infOral(k) { oral[k] = !oral[k]; renderTiempo(); }
  function renderTiempo() {
    const c = $('inf-tiempo');
    if (!c) return;
    const n = ORAL.filter((o) => oral[o[0]]).length;
    const paso = (h, t, a) => `<div class="${CAJA} p-4"><p class="text-[11px] font-extrabold uppercase tracking-wide text-rose-600 dark:text-rose-400">${h}</p><h3 class="font-extrabold text-sm text-slate-900 dark:text-white mt-0.5 mb-2">${t}</h3><div class="text-xs leading-relaxed text-slate-700 dark:text-slate-200">${a}</div></div>`;
    c.innerHTML = `<div class="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
      ${paso('Primera hora', 'Actúa', lista(['Tamiza con NEWS2 y mide lactato.', 'Hemocultivos y cultivo del foco antes del antibiótico, si no lo demoran.', 'Choque o sepsis probable: antibiótico ya, idealmente antes de 1 hora.', 'Cristaloide balanceado: 30 mL/kg en 3 horas. Si sigue baja la presión, noradrenalina periférica.', 'Pregunta: alergia real, embarazo, creatinina, antibióticos y cultivos de los últimos meses.', 'Decide el drenaje o la cirugía: idealmente antes de 6 horas.']))}
      ${paso('48 a 72 horas', 'Vuelve a decidir', lista(['Lee el cultivo y cambia al antibiótico más angosto que sirva.', '¿Cultivos negativos y otra causa clara? Suspende.', 'No mejora: busca un foco sin drenar, un germen resistente, una dosis baja u otro diagnóstico.', 'Escribe la fecha en que termina el tratamiento.']))}
      ${paso('Paso a vía oral', '¿Ya puede?', `<div class="space-y-2">${ORAL.map(([k, t]) => `<label class="flex items-start gap-2 p-2 rounded-lg bg-slate-50 dark:bg-slate-900 cursor-pointer"><input type="checkbox" class="mt-0.5 accent-rose-600" ${oral[k] ? 'checked' : ''} onchange="infOral('${k}')"><span>${t}</span></label>`).join('')}</div>
        <p class="mt-3 font-bold ${n === 4 ? 'text-teal-700 dark:text-teal-300' : 'text-slate-500 dark:text-slate-400'}">${n === 4 ? 'Sí: pásalo a vía oral y retira el catéter.' : `Todavía no: faltan ${4 - n} de 4.`}</p><p class="mt-1 text-slate-500 dark:text-slate-400">No aplica a meningitis, endocarditis ni S. aureus en sangre sin infectología.</p>`)}
      ${paso('Duración', 'Menos días casi siempre basta', `<table class="w-full"><tbody>${[['Cistitis', '3 a 5 días'], ['Neumonía de la comunidad', '5 días'], ['Celulitis', '5 días'], ['Abdomen con foco controlado', '5 días'], ['Pielonefritis o sepsis urinaria', '7 días'], ['Neumonía hospitalaria', '7 días'], ['Meningococo', '5 a 7 días'], ['Neumococo en meninges', '10 a 14 días'], ['S. aureus en sangre', '14 días como mínimo; casi siempre 4 a 6 semanas'], ['Hueso y articulación', '4 a 6 semanas']].map((f) => `<tr class="border-b border-slate-100 dark:border-slate-700"><td class="py-1.5 pr-2">${f[0]}</td><td class="py-1.5 font-bold text-right">${f[1]}</td></tr>`).join('')}</tbody></table>`)}
      ${paso('Llama o remite', 'No lo manejes solo', lista(['Choque que pide vasopresor o ventilación.', 'Meningitis, fascitis necrosante, artritis séptica o neutropenia febril.', 'S. aureus o Candida en sangre.', 'Germen resistente a carbapenémicos.', 'Foco que necesita cirugía que no tienes.', 'Sin mejoría a las 72 horas con el antibiótico correcto.', 'Antes de salir: primera dosis puesta y cultivos tomados.']))}
      ${paso('Alergia a penicilina', 'Pregunta qué pasó', lista(['Solo náusea o diarrea: no es alergia.', 'Brote leve hace años: la cefazolina suele ser segura.', 'Anafilaxia, angioedema o piel que se desprende: evita todos los betalactámicos y consulta.']))}
    </div>`;
  }

  /* ---------- Antibiograma ---------- */
  const E = { germen: 'ecoli', sitio: 'pielo', res: {}, blee: null, dtest: null, pac: {} };
  let avisos = [], nota = '';
  const signo = (o) => ({ '<=': '≤', '>=': '≥' }[o] || o || ''), num = (n) => String(n).replace('.', ',');
  const PAC = [['grave', 'Está grave'], ['vo', 'Necesito vía oral'], ['alergia', 'Alergia grave a penicilina'], ['embarazo', 'Embarazo'], ['renal', 'Función renal baja']];
  const EJEMPLO = 'UROCULTIVO\nGermen: Escherichia coli\nBLEE: Positivo\nAmpicilina ≥32 R\nCeftriaxona ≥64 R\nCefepime 4 I\nPiperacilina/Tazobactam 8 S\nErtapenem ≤0,5 S\nMeropenem ≤0,25 S\nAmikacina ≤2 S\nGentamicina ≥16 R\nCiprofloxacina ≥4 R\nTrimetoprim/Sulfametoxazol ≤20 S\nNitrofurantoína ≤16 S';

  function limpiar() { Object.assign(E, { res: {}, blee: null, dtest: null }); avisos = []; }
  function abgLeer() {
    const txt = $('abg-texto').value.trim();
    if (!txt) { avisos = ['Pega primero el texto del informe.']; return pintaAbg(); }
    const r = ABG.leer(txt), n = Object.keys(r.res).length, sirve = r.germen || !r.germenTexto;
    limpiar();
    if (r.sitio) E.sitio = r.sitio;
    avisos = r.avisos;
    if (!r.germen) avisos.unshift(r.germenTexto ? `Encontré «${r.germenTexto}», que esta herramienta no interpreta. Consulta con infectología.` : 'No encontré el nombre del germen. Elígelo tú en el paso 2.');
    // Sin guía para ese germen no se rellena nada: evitaría leerlo con las reglas de otro
    if (sirve) { if (r.germen) E.germen = r.germen; Object.assign(E, { res: r.res, blee: r.blee, dtest: r.dtest }); }
    if (sirve && !n) avisos.push('No reconocí resultados. Márcalos a mano en el paso 3.');
    else if (sirve) avisos.push(`Leí ${n} ${n === 1 ? 'resultado' : 'resultados'}. Compáralos con el informe antes de decidir.` + (r.sinValor.length ? ` Sin valor claro: ${r.sinValor.join(', ')}.` : ''));
    pintaAbg();
    gsScroll('abg-paso2');
  }
  function abgEjemplo() { $('abg-texto').value = EJEMPLO; abgLeer(); }
  function abgBorrar() { limpiar(); E.pac = {}; $('abg-texto').value = ''; pintaAbg(); }
  function infAbrirAbg(g) { switchTab('infectologia'); limpiar(); E.germen = g; switchInfectoSubTab('antibiograma'); gsScroll('abg-paso2'); }
  function abgGermen(v) { if (v !== E.germen) limpiar(); E.germen = v; pintaAbg(); }
  function abgSitio(v) { E.sitio = v; pintaAbg(); }
  function abgPac(k) { E.pac[k] = !E.pac[k]; pintaAbg(); }
  function abgPrueba(k, v) { E[k] = E[k] === v ? null : v; pintaAbg(); }
  function abgCat(id, cat) {
    const x = E.res[id] || (E.res[id] = {});
    if (x.cat === cat) delete x.cat; else x.cat = cat;
    if (!x.cat && x.mic == null) delete E.res[id];
    pintaFila(id); pintaResultado();
  }
  function abgCMI(id, v) {
    const m = v.replace(/≤|=</g, '<=').replace(/≥|=>/g, '>=').replace(',', '.').match(/^\s*(<=|>=|<|>)?\s*(\d+(?:\.\d+)?)/), x = E.res[id] || (E.res[id] = {});
    if (m) { x.mic = +m[2]; x.op = m[1] === '<' ? '<=' : m[1] || ''; } else { delete x.mic; delete x.op; }
    if (!x.cat && x.mic == null) delete E.res[id];
    pintaResultado();
  }

  const COLOR = { S: 'bg-emerald-600 border-emerald-600 text-white', I: 'bg-amber-500 border-amber-500 text-white', R: 'bg-rose-600 border-rose-600 text-white' };
  const botonesSIR = (id) => ['S', 'I', 'R'].map((c) => { const si = ((E.res[id] || {}).cat || '').replace('SDD', 'I') === c; return `<button type="button" aria-pressed="${si}" aria-label="${esc(ABG.FARMACOS[id][0])}: ${c}" onclick="abgCat('${id}','${c}')" class="w-9 h-9 rounded-lg border text-xs font-extrabold ${si ? COLOR[c] : 'border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-300 bg-white dark:bg-slate-800'}">${c}</button>`; }).join('');
  function pintaFila(id) { const f = $('abg-sir-' + id); if (f) f.innerHTML = botonesSIR(id); }

  const SELECT = 'w-full p-2.5 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white';
  const chip = (si, on, t) => `<button type="button" aria-pressed="${si}" onclick="${on}" class="px-3 py-2 rounded-full border text-xs font-bold ${si ? 'bg-rose-600 border-rose-600 text-white' : 'border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800'}">${t}</button>`;
  const siNo = (k, t) => `<div class="flex flex-wrap items-center gap-2"><span class="text-xs font-bold text-slate-600 dark:text-slate-300">${t}</span>${chip(E[k] === true, `abgPrueba('${k}',true)`, 'Positiva')}${chip(E[k] === false, `abgPrueba('${k}',false)`, 'Negativa')}</div>`;

  function pintaAbg() {
    const c = $('abg-datos');
    if (!c) return;
    const G = ABG.GERMENES[E.germen], ids = [...new Set([...G.panel.split(' '), ...Object.keys(E.res)])];
    c.innerHTML = `<div id="abg-paso2" class="${CAJA} p-4 space-y-3">
        <h3 class="font-extrabold text-sm text-slate-900 dark:text-white"><span class="text-rose-600 dark:text-rose-400">2.</span> Germen, sitio y paciente</h3>
        <div role="status">${avisos.length ? `<div class="rounded-xl p-3 text-xs ${AMBAR}">${lista(avisos)}</div>` : ''}</div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label class="text-xs font-bold text-slate-500 dark:text-slate-400">Germen<select id="abg-germ-select" onchange="abgGermen(this.value)" class="${SELECT} mt-1">${Object.entries(ABG.GERMENES).map(([k, g]) => `<option value="${k}" ${k === E.germen ? 'selected' : ''}>${g.n}</option>`).join('')}</select></label>
          <label class="text-xs font-bold text-slate-500 dark:text-slate-400">¿Dónde está la infección?<select id="abg-site-select" onchange="abgSitio(this.value)" class="${SELECT} mt-1">${Object.entries(ABG.SITIOS).map(([k, n]) => `<option value="${k}" ${k === E.sitio ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        </div>
        <div class="flex flex-wrap gap-2">${PAC.map(([k, t]) => chip(!!E.pac[k], `abgPac('${k}')`, t)).join('')}</div>
        ${G.fam === 'ent' ? siNo('blee', 'Prueba de BLEE') : G.fam === 'sta' ? siNo('dtest', 'Prueba D (clindamicina inducible)') : ''}
        <button type="button" id="abg-ir" onclick="gsScroll('abg-result-box')" class="lg:hidden w-full p-3 rounded-xl bg-teal-700 text-white text-sm font-bold text-left"></button>
      </div>
      <div class="${CAJA} p-4 space-y-3">
        <h3 class="font-extrabold text-sm text-slate-900 dark:text-white"><span class="text-rose-600 dark:text-rose-400">3.</span> Revisa o marca los resultados</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400">La CMI es opcional. Si no hay letra, la interpreto con EUCAST.</p>
        <div>${ids.map((id) => { const x = E.res[id] || {}; return `<div class="flex items-center gap-2 py-1.5 border-b border-slate-100 dark:border-slate-700/60">
          <span class="flex-1 min-w-0 text-xs font-semibold text-slate-800 dark:text-slate-100">${ABG.FARMACOS[id][0]}</span>
          <input type="text" autocomplete="off" aria-label="CMI de ${esc(ABG.FARMACOS[id][0])}" placeholder="CMI" value="${x.mic == null ? '' : signo(x.op) + num(x.mic)}" oninput="abgCMI('${id}',this.value)" class="w-16 h-9 px-2 text-xs text-center rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
          <span id="abg-sir-${id}" class="flex gap-1">${botonesSIR(id)}</span></div>`; }).join('')}</div>
      </div>`;
    pintaResultado();
  }

  const opcionHtml = (o) => `<li class="py-2 border-b border-slate-100 dark:border-slate-700 last:border-0"><strong>${o.n}</strong> ${/\((IV|VO)/.test(o.dosis) ? '' : o.via} · ${esc(o.dosis)}${o.notas.length ? `<span class="block text-slate-500 dark:text-slate-400">${o.notas.map(esc).join(' · ')}</span>` : ''}</li>`;
  const bloque = (ic, t, cuerpo, tono) => `<div class="rounded-2xl p-4 text-xs leading-relaxed ${tono}"><h4 class="font-extrabold text-sm mb-1.5"><i class="fa-solid ${ic} mr-1.5"></i>${t}</h4>${cuerpo}</div>`;

  function pintaResultado() {
    const c = $('abg-result-box');
    if (!c) return;
    const r = ABG.analiza(E);
    nota = '';
    const ir = $('abg-ir');
    if (ir) { ir.classList.toggle('hidden', !r); if (r) ir.textContent = `${r.titulo}. ${r.primera ? 'Ver qué darle' : 'Ver qué hacer'} ↓`; }
    if (!r) { c.innerHTML = `<div class="${CAJA} p-6 text-center text-sm text-slate-500 dark:text-slate-400"><i class="fa-solid fa-vial-virus text-2xl text-rose-500 mb-2 block"></i>Pega el informe o marca al menos un resultado. La respuesta aparece aquí.</div>`; return; }
    const p = r.primera, tono = { ok: 'bg-emerald-700 text-white', ojo: 'bg-amber-600 text-white', mal: 'bg-rose-700 text-white' }[r.tono], vad = p && p.vad && typeof vademecumData !== 'undefined' && vademecumData.find((v) => v.name === p.vad);
    const pares = (a) => `<ul class="space-y-1">${a.map((x) => `<li><strong>${x[0]}:</strong> ${esc(x[1])}</li>`).join('')}</ul>`;
    c.innerHTML = `<div class="space-y-3">
      <div class="rounded-2xl p-4 ${tono}"><p class="text-[11px] font-bold opacity-80 italic">${r.germen}</p><h3 class="text-lg font-black leading-tight">${esc(r.titulo)}</h3><p class="text-xs mt-1 leading-relaxed">${esc(r.explica)}</p></div>
      ${p ? `<div class="rounded-2xl p-4 border-2 border-teal-500 bg-teal-50 dark:bg-teal-950/40"><p class="text-[11px] font-extrabold uppercase tracking-wide text-teal-700 dark:text-teal-300">Empieza con</p>
        <p class="text-xl font-black text-slate-900 dark:text-white leading-tight">${p.id === 'oxa' ? 'Betalactámico antiestafilocócico' : p.n}</p><p class="text-sm font-bold text-teal-800 dark:text-teal-200 mt-0.5">${/\((IV|VO)/.test(p.dosis) ? '' : p.via + ' · '}${esc(p.dosis)}</p>
        ${p.notas.length ? `<div class="text-xs mt-2 text-slate-700 dark:text-slate-200">${lista(p.notas)}</div>` : ''}
        ${vad ? `<details class="mt-2 text-xs text-slate-700 dark:text-slate-200"><summary class="cursor-pointer font-bold text-teal-700 dark:text-teal-300">Ajuste renal y embarazo</summary><p class="mt-1"><strong>Riñón:</strong> ${esc(vad.renal || 'Sin dato en el vademécum')}</p><p class="mt-1"><strong>Embarazo:</strong> ${esc(vad.embarazo || 'Sin dato en el vademécum')}</p></details>` : ''}</div>` : ''}
      ${r.remite.length ? bloque('fa-truck-medical', 'Llama o remite', lista(r.remite), ROJO) : ''}
      ${r.revisa.length ? bloque('fa-magnifying-glass', 'Confirma con el laboratorio', lista(r.revisa), AMBAR) : ''}
      ${r.otras.length ? bloque('fa-check', 'También sirven', `<ul>${r.otras.slice(0, 5).map(opcionHtml).join('')}</ul>`, GRIS) : ''}
      ${r.oral.length ? bloque('fa-pills', 'Para pasar a vía oral cuando mejore', `<ul>${r.oral.map(opcionHtml).join('')}</ul>`, GRIS) : ''}
      ${r.evita.length ? bloque('fa-ban', 'No lo uses aunque no salga R', pares(r.evita), ROJO) : ''}
      ${r.paciente.length ? bloque('fa-user-shield', 'Descartado por tu paciente', pares(r.paciente), AMBAR) : ''}
      ${bloque('fa-list-check', 'Haz además', lista([...r.haz, `Duración: ${r.dura}`]), GRIS)}
      ${r.faltan.length ? `<p class="text-xs text-slate-500 dark:text-slate-400 px-1">Podrían servir, pero no están en el informe: ${r.faltan.slice(0, 5).join(', ')}.</p>` : ''}
      <details class="${CAJA} p-4 text-xs"><summary class="cursor-pointer font-bold text-slate-700 dark:text-slate-200">Tabla y cortes EUCAST</summary>
        <div class="overflow-x-auto"><table class="w-full mt-2"><thead><tr class="text-left text-slate-500"><th class="py-1 pr-2">Fármaco</th><th class="pr-2">Laboratorio</th><th class="pr-2">CMI</th><th class="pr-2">S ≤ / R &gt;</th><th>EUCAST</th></tr></thead><tbody>${r.filas.map((f) => `<tr class="border-t border-slate-100 dark:border-slate-700"><td class="py-1.5 pr-2 font-semibold">${f.n}${f.esperada ? ' <span class="text-rose-600 dark:text-rose-400">(resistencia propia)</span>' : ''}</td><td class="pr-2">${f.lab || '–'}</td><td class="pr-2">${f.mic == null ? '–' : signo(f.op) + num(f.mic)}</td><td class="pr-2">${f.corte ? (f.corte.s < .002 ? 'dosis alta' : num(f.corte.s)) + ' / ' + num(f.corte.r) : 'sin corte'}</td><td class="${f.eucast && f.lab && f.eucast !== f.lab.replace('SDD', 'I') ? 'font-extrabold text-amber-600 dark:text-amber-400' : ''}">${f.eucast || '–'}</td></tr>`).join('')}</tbody></table></div>
        <p class="mt-2 text-slate-500 dark:text-slate-400">Manda la letra del laboratorio, que puede usar CLSI. En amarillo, donde EUCAST da otra lectura.</p></details>
      <button type="button" onclick="abgCopiar(this)" class="w-full py-3 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-sm font-bold"><i class="fa-regular fa-copy mr-1.5"></i>Copiar nota para la historia</button>
      <p class="text-[11px] text-slate-500 dark:text-slate-400 px-1">Dosis de adulto con función renal normal. Apoya tu criterio, no lo reemplaza. Verifica siempre contra el informe original.</p></div>`;
    nota = [`Antibiograma: ${r.germen}. Sitio: ${ABG.SITIOS[E.sitio]}.`, `Resultados: ${r.filas.map((f) => `${f.n} ${[f.mic == null ? '' : signo(f.op) + num(f.mic), f.lab || (f.cat ? f.cat + ' (EUCAST)' : '')].filter(Boolean).join(' ')}`).join('; ')}.`, `Lectura: ${r.titulo}.`,
      p ? `Opción sugerida: ${p.id === 'oxa' ? '' : p.n + ' '}${/\((IV|VO)/.test(p.dosis) ? '' : p.via + ' '}${p.dosis}.` : 'Sin opción de primera línea en el informe.', `Duración: ${r.dura}`, r.remite.length ? `Remisión: ${r.remite.join(' ')}` : ''].filter(Boolean).join('\n');
  }
  function abgCopiar(b) {
    const listo = (t) => { const antes = b.innerHTML; b.textContent = t; setTimeout(() => { b.innerHTML = antes; }, 2000); };
    const manual = () => {
      const t = document.createElement('textarea'); t.value = nota; document.body.appendChild(t); t.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* se avisa abajo */ }
      t.remove(); listo(ok ? 'Nota copiada' : 'No se pudo copiar');
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(nota).then(() => listo('Nota copiada')).catch(manual); else manual();
  }

  /* ---------- Navegación ---------- */
  function switchInfectoSubTab(sub) {
    ['sindrome', 'antibiograma', 'germen', 'tiempo'].forEach((v) => {
      const el = $(`inf-view-${v}`), b = $(`btn-infsub-${v}`);
      if (el) el.classList.toggle('hidden', v !== sub);
      if (b) activa(b, v === sub);
    });
    if (sub === 'sindrome') renderInfectoSindromes();
    if (sub === 'antibiograma') pintaAbg();
    if (sub === 'germen') { gram = null; infGram(null); renderInfectoGermenes(); }
    if (sub === 'tiempo') renderTiempo();
  }
  function infIrCalc(id) { switchTab('calculadoras'); document.querySelector('.calc-cat-btn')?.click(); openCalc(id); gsScroll('calculators-grid'); }

  window.INF_GRAM = GRAM;
  Object.assign(window, { switchInfectoSubTab, renderInfectoSindromes, renderInfectoGermenes, filterGermsCategory, infGram, infOral, infIrCalc, infAbrirAbg, abgLeer, abgEjemplo, abgBorrar, abgGermen, abgSitio, abgPac, abgPrueba, abgCat, abgCMI, abgCopiar });
})();
