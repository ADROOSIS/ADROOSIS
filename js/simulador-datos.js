/*
 * Simuladores 3D de procedimientos: casos, pasos y pacientes simulados, sin nada de pantalla.
 * La ventana está en js/simulador-3d.js y se carga al abrir uno. Lo prueba tools/check-simulador.js.
 * Los signos vitales salen de un modelo didáctico: no predicen lo que hará un paciente real.
 */
const SIM_TORAX = {
    id: 'torax',
    paro: 'La tensión siguió subiendo y el corazón dejó de llenarse. Descomprime antes de cualquier otra cosa.',
    titulo: 'Neumotórax a tensión y tubo de tórax',
    caso: 'Hombre de 28 años, accidente de moto hace 20 minutos. Respira muy rápido y está pálido y sudoroso. A la derecha no hay ruidos respiratorios y la percusión suena hueca. Ya tiene oxígeno, monitor y acceso venoso.',
    aviso: 'Material de estudio. No reemplaza la práctica supervisada ni el protocolo de tu hospital.',
    fuentes: [
        ['Manual MSD: descompresión con aguja', 'https://www.msdmanuals.com/professional/pulmonary-disorders/how-to-do-pulmonary-procedures/how-to-do-needle-thoracostomy'],
        ['Manual MSD: tubo de tórax', 'https://www.msdmanuals.com/professional/pulmonary-disorders/how-to-do-pulmonary-procedures/how-to-do-tube-and-catheter-thoracostomy'],
        ['Guía clínica militar británica: toracostomía', 'https://cgo.mod.uk/clinical-guidelines-for-operations/resuscitation-procedures/thoracostomy/'],
        ['TCCC 2018: neumotórax a tensión', 'https://doi.org/10.55460/XB1Z-3BJU'],
        ['EAST 2022: antibiótico al poner el tubo', 'https://doi.org/10.1136/tsaco-2022-000886']
    ],
    /* no: qué responde el tutor si eliges ese instrumento cuando no toca. libre: se puede usar siempre */
    herramientas: [
        { id: 'fonendo', t: 'Fonendo', i: 'fa-stethoscope', libre: 1 },
        { id: 'aguja', t: 'Aguja', i: 'fa-syringe', no: 'La aguja solo gana tiempo mientras preparas el tubo.' },
        { id: 'antiseptico', t: 'Antiséptico', i: 'fa-spray-can-sparkles', no: 'La piel se limpia antes de la anestesia y la incisión.' },
        { id: 'lidocaina', t: 'Lidocaína', i: 'fa-vial', no: 'La anestesia va con la piel limpia y antes de cortar.' },
        { id: 'bisturi', t: 'Bisturí', i: 'fa-pen-nib', no: 'El bisturí solo corta la piel. Más adentro se diseca con pinza.' },
        { id: 'pinza', t: 'Pinza', i: 'fa-scissors', no: 'La pinza abre el camino después de la incisión.' },
        { id: 'dedo', t: 'Dedo', i: 'fa-hand-point-up', no: 'El dedo entra cuando la pinza ya abrió la pleura.' },
        { id: 'tubo', t: 'Tubo', i: 'fa-grip-lines', no: 'Antes del tubo, el camino debe estar abierto y revisado con el dedo.' },
        { id: 'sello', t: 'Sello de agua', i: 'fa-bottle-water', no: 'El sello se conecta cuando el tubo ya está adentro.' },
        { id: 'sutura', t: 'Sutura', i: 'fa-bezier-curve', no: 'Se sutura al final, con el tubo ya conectado.' }
    ],
    /*
     * tool: instrumento; sin tool, es una decisión. ops: [id, texto, acierta, explicación].
     * vista: cámara. dentro: 1 muestra el tórax por dentro. puntos: 0 si las opciones no se marcan en la escena.
     */
    pasos: [
        {
            id: 'decidir', t: 'Reconocer', vista: 'general', pide: '¿Qué haces primero?',
            guia: 'Choque, hipoxia y un lado sin ruidos: piensa en neumotórax a tensión.',
            ops: [
                ['ya', 'Descomprimir ya', 1, 'El diagnóstico es clínico. La hipotensión indica que está avanzado y que urge.'],
                ['rx', 'Pedir radiografía', 0, 'Esperar la radiografía le puede costar la vida. Aquí se trata primero.'],
                ['liq', 'Pasar líquidos y observar', 0, 'Los líquidos no sacan el aire atrapado que comprime las venas grandes.']
            ]
        },
        {
            id: 'aguja', t: 'Descomprimir', vista: 'pecho', tool: 'aguja', pide: '¿Dónde entras con la aguja?',
            guia: 'Toma la aguja: calibre 14, de 8 cm.',
            ops: [
                ['aal5', '5.º espacio, línea axilar anterior', 1, 'Sale aire a presión. Este sitio falla menos cuando la pared es gruesa. Entra por el borde superior de la costilla.'],
                ['mcl2', '2.º espacio, línea medioclavicular', 1, 'Sale aire a presión. Es el sitio clásico y es válido, pero falla más si la pared es gruesa.'],
                ['ics8', '8.º espacio, línea axilar', 0, 'Muy abajo: puedes lesionar el diafragma o el hígado.'],
                ['para2', '2.º espacio, junto al esternón', 0, 'Muy cerca del centro: hay riesgo de lesionar vasos grandes.']
            ]
        },
        {
            id: 'posicion', t: 'Acomodar', vista: 'general', pide: '¿Cómo lo acomodas para el tubo?',
            guia: 'La aguja se puede doblar o tapar. Prepara el tubo de una vez.',
            ops: [
                ['arriba', 'Cabecera a 30-60° y brazo detrás de la cabeza', 1, 'El diafragma baja, lo que protege el hígado, y la axila queda despejada.'],
                ['plano', 'Acostado plano, con el brazo al lado', 0, 'El brazo tapa el sitio y el diafragma sube: aumenta el riesgo de entrar al abdomen.'],
                ['sano', 'Acostado sobre el lado derecho', 0, 'Quedaría apoyado sobre el lado que vas a operar.']
            ]
        },
        {
            id: 'asepsia', t: 'Limpiar', vista: 'costado', tool: 'antiseptico', guia: 'Limpia con clorhexidina o yodo y cubre con campos estériles.',
            ops: [['zona', 'Limpiar la zona', 1, 'Usa bata, guantes estériles y tapabocas. La zona verde es el triángulo de seguridad: pectoral mayor adelante, dorsal ancho atrás y 6.ª costilla abajo.']]
        },
        {
            id: 'anestesia', t: 'Anestesiar', vista: 'costado', tool: 'lidocaina', pide: '¿Dónde vas a poner el tubo?',
            guia: 'Marca el sitio y anestesia con lidocaína al 1 %.',
            ops: [
                ['tubo5', '5.º espacio, delante de la línea axilar media', 1, 'Aspira antes de inyectar. Anestesia piel, periostio y pleura, que son lo que más duele. Si aspiras aire, ya llegaste a la pleura.'],
                ['mcl2', '2.º espacio, línea medioclavicular', 0, 'Ese sitio sirve para la aguja. El tubo va dentro del triángulo de seguridad.'],
                ['ics8', '8.º espacio, línea axilar', 0, 'Está por debajo del triángulo: puedes entrar al abdomen.'],
                ['post', '5.º espacio, detrás del dorsal ancho', 0, 'Está fuera del triángulo: atraviesas más músculo y el paciente quedaría acostado sobre el tubo.']
            ]
        },
        {
            id: 'incision', t: 'Incidir', vista: 'cerca', tool: 'bisturi', guia: 'Corta la piel, de 3 a 4 cm.', pide: '¿En qué dirección cortas?',
            ops: [
                ['paralela', 'Paralela a la costilla', 1, 'Debe caber tu dedo. Un error común es hacerla muy pequeña.'],
                ['cruzada', 'Atravesada a las costillas', 0, 'Va paralela a la costilla, siguiendo el espacio donde entrará el tubo.']
            ]
        },
        {
            id: 'disecar', t: 'Disecar', vista: 'corte', tool: 'pinza', pide: '¿Por dónde pasas la pinza?',
            guia: 'Mira la pared cortada: piel, grasa, músculo y pleura. Abre camino con la pinza, sin cortar.',
            ops: [
                ['sobre6', 'Sobre el borde superior de la 6.ª costilla', 1, 'Sientes que cede al entrar a la pleura. Abre la pinza para ampliar el camino.'],
                ['bajo5', 'Bajo el borde inferior de la 5.ª costilla', 0, 'Ahí van la vena, la arteria y el nervio intercostales: puede sangrar mucho.'],
                ['hueso6', 'Por el centro de la 6.ª costilla', 0, 'Ahí hay hueso. Sube hasta pasar por encima de la costilla.']
            ]
        },
        {
            id: 'dedo', t: 'Explorar', vista: 'corte', tool: 'dedo', guia: 'Comprueba con el dedo que estás en la pleura.',
            ops: [['barrer', 'Explorar con el dedo', 1, 'Sale el aire que quedaba. Confirma que no haya adherencias y siente el pulmón. Cuidado: una costilla rota puede cortarte.']]
        },
        {
            id: 'tubo', t: 'Poner el tubo', vista: 'dentro', tool: 'tubo', dentro: 1, pide: 'Tubo de 24 a 32 Fr. ¿Hacia dónde lo diriges?',
            guia: 'Lleva la punta del tubo con la pinza, al lado de tu dedo.',
            ops: [
                ['apice', 'Hacia arriba', 1, 'El aire sube: apunta al vértice. Todos los orificios deben quedar dentro. En un adulto suele quedar entre 15 y 20 cm en la piel.'],
                ['base', 'Hacia abajo y atrás', 0, 'Esa dirección es para sangre o líquido. Aquí buscas aire.']
            ]
        },
        {
            id: 'sello', t: 'Conectar', vista: 'sello', tool: 'sello', dentro: 1, pide: '¿Dónde pones el sello de agua?',
            guia: 'Conecta el tubo de inmediato: respira solo y puede volver a entrar aire.',
            ops: [
                ['abajo', 'En el piso, por debajo del tórax', 1, 'Así el líquido no se devuelve. El nivel oscila con la respiración y burbujea mientras sale aire.'],
                ['cama', 'Sobre la cama, a la altura del tórax', 0, 'El líquido y el aire se pueden devolver a la pleura.']
            ]
        },
        {
            id: 'fijar', t: 'Fijar', vista: 'cerca', tool: 'sutura', guia: 'Sutura el tubo a la piel y cubre con un apósito que selle.',
            ops: [['nudo', 'Fijar el tubo', 1, 'Asegura también las conexiones y anota a cuántos centímetros quedó en la piel.']]
        },
        {
            id: 'verificar', t: 'Comprobar', vista: 'sello', dentro: 1, pide: '¿Cómo compruebas que quedó bien?', guia: 'Usa el fonendo si quieres comparar los dos lados.',
            ops: [
                ['todo', 'Oscila, el paciente mejora y pido radiografía', 1, 'La radiografía muestra la posición del tubo y si el pulmón se expandió.'],
                ['burbuja', 'Con que burbujee es suficiente', 0, 'El burbujeo muestra que sale aire, pero no la posición del tubo ni la expansión del pulmón.'],
                ['pinzar', 'Pinzo el tubo para ver si tolera', 0, 'Si sigue saliendo aire y lo pinzas, puede volver a hacer tensión.']
            ]
        }
    ],
    despues: [
        'Si salen más de 1,5 L de sangre al inicio, o más de 200 mL por hora durante más de 2 horas, llama a cirugía de urgencia.',
        'Si burbujea más de 12 horas o el pulmón no expande, sospecha una lesión de la vía aérea.',
        'En trauma, considera antibiótico al poner el tubo: disminuye el empiema.',
        'Si el tubo quedó corto, no lo empujes: cámbialo. Empujarlo mete contaminación.'
    ],

    /* Paciente: tension va de 0 a 1 y en 1 entra en paro; colapso es cuánto pulmón falta por expandir. */
    inicio: () => ({ tension: .72, colapso: .8 }),
    vitales(e) {
        const t = e.tension, c = e.colapso;
        return {
            fc: Math.round(84 + 46 * t + 14 * c), pas: Math.round(122 - 58 * t), pad: Math.round(76 - 34 * t),
            spo2: Math.round(Math.min(98, 99 - 13 * t - 5 * c)), fr: Math.round(16 + 16 * t + 7 * c)
        };
    },
    /* En examen la tensión sube sola; en guiado, solo empeora con los errores. */
    tiempo(e, dt, va) {
        if (simHecho(e, 'dedo')) va('tension', 0, 8);
        else if (simHecho(e, 'aguja')) e.modo === 'guiado' ? va('tension', .2, 10) : va('tension', .55, 500);
        else if (e.modo === 'examen') e.tension += dt / 400;
        if (simHecho(e, 'sello')) va('colapso', .04, 14);
        if (e.tension >= 1) e.fin = 'paro';
    },
    alFallar(e) {
        if (!simHecho(e, 'dedo')) e.tension = Math.min(e.modo === 'guiado' ? .95 : 1, e.tension + .08);
        if (e.tension >= 1) e.fin = 'paro';
    },
    alAcertar(e, id) { if (id === 'aguja') e.tension = Math.min(e.tension, .3); },
    alUsar: (e) => simHecho(e, 'sello') && e.colapso < .3 ? 'Entra aire por los dos lados.' : 'Izquierda: entra bien el aire. Derecha: no se oye entrar aire.'
};

const SIM_INTUBACION = {
    id: 'intubacion',
    titulo: 'Intubación orotraqueal de urgencia',
    caso: 'Mujer de 54 años y 70 kg con neumonía grave. Está agotada, confusa y respira a 34 por minuto. Satura 85 % aunque tiene oxígeno. No hay trauma de cuello y abre bien la boca. Ya tiene monitor y acceso venoso.',
    aviso: SIM_TORAX.aviso,
    paro: 'Se quedó sin oxígeno mientras no respiraba. Si la saturación baja de 90 %, deja de intentar y ventila con la bolsa.',
    fuentes: [
        ['Manual MSD 2026: intubación traqueal', 'https://www.msdmanuals.com/professional/critical-care-medicine/respiratory-arrest/tracheal-intubation'],
        ['Manual MSD: técnica paso a paso', 'https://www.msdmanuals.com/professional/critical-care-medicine/how-to-do-other-airway-procedures/how-to-do-orotracheal-intubation-using-video-laryngoscopy'],
        ['Manual MSD 2026: medicamentos', 'https://www.msdmanuals.com/professional/critical-care-medicine/respiratory-arrest/medications-to-aid-intubation'],
        ['DAS 2025: intubación difícil en adultos', 'https://doi.org/10.1016/j.bja.2025.10.006'],
        ['SCCM 2023: secuencia rápida', 'https://doi.org/10.1097/CCM.0000000000006000'],
        ['Consenso PUMA 2022: tubo en el esófago', 'https://doi.org/10.1111/anae.15817'],
        ['Guihard 2019: dosis de rocuronio', 'https://doi.org/10.1001/jama.2019.18254']
    ],
    herramientas: [
        { id: 'fonendo', t: 'Fonendo', i: 'fa-stethoscope', libre: 1 },
        { id: 'bolsa', t: 'Bolsa', i: 'fa-lungs', libre: 1 },
        { id: 'toallas', t: 'Toallas', i: 'fa-layer-group', no: 'Las toallas van al comienzo, para acomodar la cabeza.' },
        { id: 'oxigeno', t: 'Oxígeno', i: 'fa-mask-face', no: 'El oxígeno al 100 % va antes de los medicamentos.' },
        { id: 'farmacos', t: 'Fármacos', i: 'fa-syringe', no: 'Los medicamentos van con la paciente acomodada y bien oxigenada.' },
        { id: 'laringo', t: 'Laringoscopio', i: 'fa-hammer', no: 'El laringoscopio va cuando ya está dormida y relajada, y antes del tubo.' },
        { id: 'tubo', t: 'Tubo', i: 'fa-grip-lines', no: 'El tubo solo pasa cuando estás viendo las cuerdas vocales.' },
        { id: 'jeringa', t: 'Inflar', i: 'fa-circle-dot', no: 'El manguito se infla cuando el tubo ya está en su sitio.' },
        { id: 'capno', t: 'Capnógrafo', i: 'fa-wave-square', no: 'El capnógrafo confirma el tubo después de inflar el manguito.' },
        { id: 'cinta', t: 'Cinta', i: 'fa-tape', no: 'El tubo se fija cuando ya confirmaste que está en la tráquea.' }
    ],
    pasos: [
        {
            id: 'preparar', t: 'Preparar', vista: 'general', pide: '¿Qué tienes listo antes de empezar?',
            guia: 'Tiene falla respiratoria y se está agotando. Organiza al equipo y di en voz alta el plan.',
            ops: [
                ['todo', 'Succión, bolsa, tubos y un plan si falla', 1, 'El plan de rescate va en orden: máscara laríngea, bolsa con máscara facial y, si nada oxigena, vía aérea por el cuello.'],
                ['minimo', 'Laringoscopio y un tubo', 0, 'Falla hasta en 3 de cada 10 pacientes críticos. Sin succión ni plan de rescate, no empieces.'],
                ['relaja', 'Pasar el relajante de una vez', 0, 'Dejaría de respirar sin que tengas nada listo.']
            ]
        },
        {
            id: 'posicion', t: 'Acomodar', vista: 'lado', tool: 'toallas', puntos: 0, pide: '¿Cómo acomodas la cabeza?',
            guia: 'Pon toallas dobladas bajo la cabeza para alinear la vía aérea.',
            ops: [
                ['olfateo', 'Oreja a la altura del esternón, cara hacia el techo', 1, 'Es la posición de olfateo. La línea verde une la oreja con el esternón. No la uses si puede haber lesión del cuello.'],
                ['plana', 'Cabeza plana sobre la camilla', 0, 'Así la vía aérea queda más cerrada y es más difícil ver las cuerdas.'],
                ['atras', 'Solo inclinar la cabeza hacia atrás', 0, 'Falta elevarla: la oreja queda por debajo del esternón.']
            ]
        },
        {
            id: 'oxigenar', t: 'Preoxigenar', vista: 'lado', tool: 'oxigeno', puntos: 0, pide: '¿Cuánto tiempo le das oxígeno al 100 %?',
            guia: 'Llena los pulmones de oxígeno: es la reserva que tendrá cuando deje de respirar.',
            ops: [
                ['tres', 'De 3 a 5 minutos, con la máscara bien ajustada', 1, 'Gana tiempo antes de que baje la saturación. Si tienes ventilación no invasiva, protege mejor que la máscara sola.'],
                ['una', 'Unas pocas respiraciones y sigo', 0, 'Está muy hipóxica: sin reserva, la saturación cae en segundos.']
            ]
        },
        {
            id: 'farmacos', t: 'Dormir y relajar', vista: 'vena', tool: 'farmacos', puntos: 0, pide: '¿Qué le pasas por la vena?',
            guia: 'Va una secuencia rápida. Ten a mano líquidos y un vasopresor: la presión puede caer.',
            ops: [
                ['ambos', 'Ketamina 1-2 mg/kg y rocuronio 1,2 mg/kg', 1, 'Otra opción para dormir es etomidato 0,3 mg/kg. En lugar de rocuronio sirve succinilcolina 1,5 mg/kg, salvo que haya riesgo de potasio alto. Ya no respira: el tiempo corre.'],
                ['relajante', 'Solo rocuronio', 0, 'Quedaría paralizada y despierta. Primero va el medicamento que la duerme.'],
                ['sedante', 'Solo ketamina', 0, 'El relajante mejora la probabilidad de lograrlo al primer intento.']
            ]
        },
        {
            id: 'hoja', t: 'Entrar a la boca', vista: 'boca', tool: 'laringo', pide: '¿Por dónde entras con la hoja curva?',
            guia: 'Estás detrás de su cabeza. Toma el laringoscopio con la mano izquierda. Cada intento dura máximo 30 segundos.',
            ops: [
                ['derecha', 'Por el lado derecho de la boca', 1, 'Entras por la derecha y llevas la lengua hacia la izquierda, sin tocar los dientes.'],
                ['izquierda', 'Por el lado izquierdo de la boca', 0, 'La lengua quedaría a la derecha, tapando la vista y el camino del tubo.']
            ]
        },
        {
            id: 'valecula', t: 'Buscar la epiglotis', vista: 'corte', tool: 'laringo', pide: '¿Dónde apoyas la punta de la hoja?',
            guia: 'Mira la cabeza cortada por la mitad. Avanza por la lengua hasta encontrar la epiglotis.',
            ops: [
                ['valecula', 'En la valécula, entre la lengua y la epiglotis', 1, 'Desde ahí la hoja curva levanta la epiglotis sin tocarla.'],
                ['lengua', 'En la mitad de la lengua', 0, 'Quedaste corto: la lengua y la epiglotis siguen tapando la laringe.'],
                ['esofago', 'Lo más profundo que llegue', 0, 'Te pasaste: verás un hueco oscuro, que es el esófago, y lo puedes confundir con la glotis.']
            ]
        },
        {
            id: 'levantar', t: 'Levantar', vista: 'corte', pide: '¿Cómo mueves el laringoscopio?',
            guia: 'La epiglotis todavía tapa la entrada de la laringe.',
            ops: [
                ['mango', 'Hacia arriba y adelante, en la dirección del mango', 1, 'La lengua y la epiglotis suben y se abre la vista. Si no ves bien, mueve la laringe con la mano derecha desde el cuello.'],
                ['palanca', 'En palanca, apoyado en los dientes', 0, 'Puedes romper los dientes y no mejora la vista. La muñeca se queda firme.']
            ]
        },
        {
            id: 'tubo', t: 'Pasar el tubo', vista: 'glotis', tool: 'tubo', pide: '¿Por dónde pasa el tubo?',
            guia: 'Así se ve la laringe desde la boca. No dejes de mirarla mientras pasa el tubo.',
            ops: [
                ['cuerdas', 'Entre las dos bandas blancas', 1, 'Son las cuerdas vocales y detrás está la tráquea. Viste pasar el tubo entre ellas.'],
                ['atras', 'Por el orificio de abajo', 0, 'Es el esófago. Si el tubo queda ahí, la paciente no recibe oxígeno.'],
                ['arriba', 'Por encima de la epiglotis', 0, 'Es la valécula, un fondo ciego donde va la punta de la hoja.']
            ]
        },
        {
            id: 'profundidad', t: 'Medir', vista: 'corte', pide: '¿Hasta dónde lo avanzas?',
            guia: 'El manguito es el globo que sella la tráquea. Sostén el tubo con firmeza.',
            ops: [
                ['justo', 'Manguito 1-2 cm después de las cuerdas', 1, 'En adultos suele quedar entre 21 y 23 cm. Ahora retira la guía y luego el laringoscopio.'],
                ['hondo', 'Hasta que tope', 0, 'Se iría al bronquio derecho y el pulmón izquierdo quedaría sin ventilar.']
            ]
        },
        {
            id: 'inflar', t: 'Sellar y ventilar', vista: 'corte', tool: 'jeringa', guia: 'Infla el manguito solo hasta que selle.',
            ops: [['manguito', 'Inflar el manguito y ventilar', 1, 'La presión debe quedar por debajo de 30 cmH₂O. Ventila de 8 a 10 veces por minuto, con 6 a 8 mL/kg, lo justo para elevar el pecho.']]
        },
        {
            id: 'confirmar', t: 'Confirmar', vista: 'via', tool: 'capno', puntos: 0, pide: '¿Qué confirma que está en la tráquea?',
            guia: 'Mira el monitor: conecta el capnógrafo entre el tubo y la bolsa.',
            ops: [
                ['onda', 'Una onda de CO₂ que se mantiene por 7 respiraciones', 1, 'El CO₂ sostenido sale de los pulmones. Sin onda, retira el tubo y ventila con la bolsa, salvo que hacerlo sea peligroso.'],
                ['ruidos', 'Oír ruidos en los dos pulmones', 0, 'Ayuda, pero no confirma: también se han oído ruidos con el tubo en el esófago.'],
                ['vaho', 'Que el tubo se empañe', 0, 'También se puede empañar con el tubo en el esófago.']
            ]
        },
        {
            id: 'fijar', t: 'Fijar', vista: 'via', tool: 'cinta', guia: 'Fija el tubo sin soltarlo y anota a cuántos centímetros quedó.',
            ops: [['cinta', 'Fijar el tubo', 1, 'Revísalo cada vez que muevas a la paciente: se puede salir o avanzar. Deja el capnógrafo puesto.']]
        }
    ],
    despues: [
        'Inicia sedación y analgesia: el rocuronio dura más de 30 minutos y puede quedar despierta sin poder moverse.',
        'Pide radiografía para revisar la profundidad del tubo.',
        'Si no se oye el pulmón izquierdo, piensa primero en el tubo en el bronquio derecho y también en un neumotórax.',
        'Tres intentos o más aumentan mucho la hipoxia, la aspiración y el paro. Si falla, oxigena y pasa al siguiente plan.',
        'Evita la succinilcolina en quemaduras o aplastamientos de más de 1 o 2 días, falla renal aguda, lesión medular y enfermedad neuromuscular.'
    ],

    /* Paciente: reserva es el oxígeno que le queda, de 0 a 1. Sin respirar se gasta y en 0 entra en paro. */
    inicio: () => ({ reserva: .28 }),
    apnea: (e) => simHecho(e, 'farmacos') && !simHecho(e, 'inflar'),
    vitales(e) {
        const r = e.reserva, apnea = SIM_INTUBACION.apnea(e), tubo = simHecho(e, 'inflar'), dormida = simHecho(e, 'farmacos');
        return {
            fc: Math.round(r < .1 ? 48 : 124 - 32 * r), pas: Math.round(112 - (dormida ? 16 : 0) - 30 * Math.max(0, .2 - r)), pad: dormida ? 58 : 66,
            spo2: Math.round(60 + 37 * Math.pow(Math.min(1, r / .55), .58)), fr: apnea ? 0 : tubo ? 10 : 34,
            co2: simHecho(e, 'confirmar') ? 42 : null
        };
    },
    tiempo(e, dt, va) {
        if (simHecho(e, 'inflar')) va('reserva', .9, 9);
        else if (SIM_INTUBACION.apnea(e)) e.reserva = Math.max(e.modo === 'guiado' ? .3 : 0, e.reserva - dt / (e.modo === 'guiado' ? 240 : 130));
        else if (simHecho(e, 'oxigenar')) va('reserva', .85, 6);
        else if (e.modo === 'examen') e.reserva -= dt / 900;
        if (e.reserva <= 0) e.fin = 'paro';
    },
    alFallar(e) {
        if (!simHecho(e, 'inflar')) e.reserva = Math.max(e.modo === 'guiado' ? .12 : 0, e.reserva - .07);
        if (e.reserva <= 0) e.fin = 'paro';
    },
    alUsar(e, id) {
        const apnea = SIM_INTUBACION.apnea(e), tubo = simHecho(e, 'inflar');
        if (id === 'fonendo') return tubo ? 'Entra aire por los dos lados y no suena el estómago. Ayuda, pero lo que confirma es el CO₂.' : apnea ? 'No se oye entrar aire: ya no respira por su cuenta.' : 'Hay crépitos en la base derecha y entra poco aire.';
        if (tubo) return 'Ya la ventilas por el tubo.';
        if (!apnea) return 'Todavía respira por su cuenta. Ajusta bien la máscara de oxígeno.';
        e.reserva = Math.min(.8, e.reserva + .35);
        return 'Ventilas con la bolsa y la saturación sube. Es lo correcto si baja de 90 %.';
    }
};

const SIM_CASOS = { torax: SIM_TORAX, intubacion: SIM_INTUBACION };

/* ---------- Motor común ---------- */

const casoDe = (e) => SIM_CASOS[e.caso];
const simNuevo = (modo, caso = SIM_TORAX) => ({ caso: caso.id, modo, paso: 0, tool: null, seg: 0, errores: [], fin: null, ...caso.inicio() });
const simVitales = (e) => casoDe(e).vitales(e);
const simHecho = (e, id) => e.paso > casoDe(e).pasos.findIndex((p) => p.id === id);

function simTiempo(e, dt) {
    if (e.fin === 'paro') return;
    if (!e.fin) e.seg += dt; // al terminar, el paciente sigue mejorando sin contar tiempo
    casoDe(e).tiempo(e, dt, (k, meta, seg) => { e[k] += Math.sign(meta - e[k]) * Math.min(Math.abs(meta - e[k]), dt / seg); });
}

const simFalla = (e, m) => {
    e.errores.push({ paso: casoDe(e).pasos[e.paso].t, m });
    casoDe(e).alFallar(e);
    return { ok: false, m };
};

function simTool(e, id) {
    const S = casoDe(e), p = S.pasos[e.paso], h = S.herramientas.find((x) => x.id === id);
    if (e.fin || !p) return null;
    if (h.libre) return { ok: true, libre: true, m: S.alUsar(e, id) };
    if (p.tool === id) { e.tool = id; return { ok: true }; }
    if (!p.tool) return { ok: true, libre: true, m: 'Primero responde la pregunta.' };
    return simFalla(e, h.no);
}

function simElige(e, op) {
    const S = casoDe(e), p = S.pasos[e.paso];
    if (e.fin || !p || (p.tool && e.tool !== p.tool)) return null;
    const o = p.ops.find((x) => x[0] === op);
    if (!o[2]) return simFalla(e, o[3]);
    if (S.alAcertar) S.alAcertar(e, p.id);
    e.paso++;
    e.tool = null;
    if (e.paso === S.pasos.length) e.fin = 'bien';
    return { ok: true, m: o[3], paso: p.id, op };
}

/* Nota sobre 100: cada error resta 8. */
const simNota = (e) => e.fin === 'bien' ? Math.max(0, 100 - 8 * e.errores.length) : 0;

if (typeof window !== 'undefined') {
    window.simuladorAbrir = (boton, caso = 'torax') => {
        if (boton) boton.disabled = true;
        return import(new URL('./js/simulador-3d.js', document.baseURI).href).then((m) => m.abrir(caso))
            .catch((err) => { console.error(err); alert('No se pudo abrir el simulador. Conéctate a internet una vez y vuelve a intentarlo.'); })
            .finally(() => { if (boton) boton.disabled = false; });
    };
    Object.assign(window, { SIM_CASOS, simNuevo, simVitales, simTiempo, simTool, simElige, simNota, simHecho });
}
if (typeof module !== 'undefined') module.exports = { SIM_CASOS, SIM_TORAX, SIM_INTUBACION, simNuevo, simVitales, simTiempo, simTool, simElige, simNota, simHecho };
