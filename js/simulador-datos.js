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
     * vista: cámara. foto: fotos del caso que tapan la escena. dentro: 1 muestra el tórax por dentro. puntos: 0 si las opciones no se marcan en la escena.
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

const SIM_PARO = {
    id: 'paro',
    titulo: 'Paro cardíaco en urgencias',
    caso: 'Hombre de 58 años que llega con dolor en el pecho desde hace una hora. El electrocardiograma muestra elevación del ST en la cara anterior. Mientras lo pasan a la camilla, deja de hablar y se desploma. Tiene un acceso venoso.',
    aviso: SIM_TORAX.aviso,
    exito: 'Recuperó el pulso',
    fracaso: 'No recuperó el pulso',
    despuesT: 'Después de recuperar el pulso',
    paro: 'El corazón pasó demasiado tiempo sin sangre. Comprime cuanto antes, descarga pronto y no hagas pausas largas.',
    fuentes: [
        ['AHA 2025: algoritmos de paro y cuidado posterior', 'https://irishheart.ie/wp-content/uploads/2026/02/JN-2788_ACLS-Posters-International-English.pdf'],
        ['AHA 2025: soporte vital avanzado', 'https://doi.org/10.1161/CIR.0000000000001376'],
        ['RCUK 2025: soporte vital avanzado', 'https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/adult-advanced-life-support-guidelines'],
        ['RCUK 2025: soporte vital básico', 'https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/adult-basic-life-support-guidelines'],
        ['Manual MSD: reanimación en adultos', 'https://www.msdmanuals.com/professional/critical-care-medicine/cardiac-arrest-and-cpr/cardiopulmonary-resuscitation-cpr-in-adults']
    ],
    herramientas: [
        { id: 'pulso', t: 'Pulso', i: 'fa-heart-pulse', libre: 1 },
        { id: 'manos', t: 'Manos', i: 'fa-hands', no: 'Ya hay alguien comprimiendo. Piensa en el paso que sigue.' },
        { id: 'parches', t: 'Parches', i: 'fa-note-sticky', no: 'Los parches se pegan apenas llega el desfibrilador, sin dejar de comprimir.' },
        { id: 'choque', t: 'Descarga', i: 'fa-bolt', no: 'Todavía no se descarga: primero mira si el ritmo lo permite.' },
        { id: 'bolsa', t: 'Bolsa', i: 'fa-lungs', no: 'Ventilar importa, pero nunca debe retrasar las compresiones ni la descarga.' },
        { id: 'adrenalina', t: 'Adrenalina', i: 'fa-syringe', no: 'En este ritmo la adrenalina va después de las primeras descargas.' },
        { id: 'amiodarona', t: 'Amiodarona', i: 'fa-vial', no: 'La amiodarona va si la fibrilación sigue después de la tercera descarga.' },
        { id: 'ecg', t: 'Electro', i: 'fa-file-waveform', no: 'El electrocardiograma va cuando recupere el pulso. Ahora lo urgente es reanimar.' }
    ],
    /* pausa: 1 si en ese paso nadie comprime. compas: cuántos toques y a qué ritmo, si se marca tocando. */
    pasos: [
        {
            id: 'reconocer', t: 'Reconocer', vista: 'general', pausa: 1, pide: '¿Qué haces?',
            guia: 'No responde a la voz ni al dolor. Da bocanadas aisladas y ruidosas.',
            ops: [
                ['codigo', 'Pedir ayuda y el desfibrilador, y empezar RCP', 1, 'No responde y solo boquea: es un paro. Las bocanadas no son respiración normal.'],
                ['oxigeno', 'Ponerle oxígeno y observar, porque respira', 0, 'Boquear no es respirar. Es un signo de paro cardíaco.'],
                ['electro', 'Repetir el electrocardiograma', 0, 'Pierdes tiempo sin que le llegue sangre al cerebro.']
            ]
        },
        {
            id: 'sitio', t: 'Ubicar las manos', vista: 'pecho', tool: 'manos', pausa: 1, pide: '¿Dónde apoyas las manos?',
            guia: 'Descubre el pecho. Apoya el talón de una mano, la otra encima, y deja los brazos rectos.',
            ops: [
                ['centro', 'Centro del pecho, mitad inferior del esternón', 1, 'Aquí el corazón queda entre el esternón y la columna.'],
                ['corazon', 'Sobre la tetilla izquierda', 0, 'Ahí hundes las costillas, no el corazón.'],
                ['abdomen', 'Debajo del esternón', 0, 'Comprimes el abdomen: puedes romper el hígado y no mueves la sangre.']
            ]
        },
        {
            id: 'compas', t: 'Comprimir', vista: 'pecho', compas: { n: 30, min: 100, max: 120, boton: 'Comprimir', que: 'compresiones' },
            guia: 'Marca 30 compresiones a buen ritmo, de 100 a 120 por minuto. En la vida real, hunde de 5 a 6 cm y deja que el pecho suba por completo.',
            ops: [['listo', 'Hacer 30 compresiones', 1, 'Buen ritmo. Cambien de persona cada 2 minutos: el cansancio las vuelve menos profundas.']]
        },
        {
            id: 'parches', t: 'Pegar los parches', vista: 'parches', tool: 'parches', puntos: 0, pide: '¿Dónde van los parches?',
            guia: 'Llegó el desfibrilador. Un compañero sigue comprimiendo mientras los pegas.',
            ops: [
                ['cruzados', 'Bajo la clavícula derecha y bajo la axila izquierda', 1, 'Así la corriente atraviesa el corazón. El de la izquierda debe quedar bien al costado.'],
                ['juntos', 'Los dos en el centro del pecho', 0, 'La corriente pasaría por la piel y estorban las compresiones.'],
                ['arriba', 'Uno bajo cada clavícula', 0, 'La corriente pasa por encima del corazón.']
            ]
        },
        {
            id: 'leer', t: 'Leer el ritmo', vista: 'equipo', pausa: 1, pide: '¿Qué ritmo es?',
            guia: 'Pausan un momento para mirar el monitor. No debe durar más de 10 segundos.',
            ops: [
                ['fv', 'Fibrilación ventricular', 1, 'Ondas caóticas, sin complejos QRS. Es un ritmo que se descarga.'],
                ['asistolia', 'Asistolia', 0, 'En la asistolia la línea es casi plana. Aquí hay ondas desordenadas.'],
                ['aesp', 'Actividad eléctrica sin pulso', 0, 'Esa tiene complejos organizados. Aquí no hay ninguno.']
            ]
        },
        {
            id: 'choque1', t: 'Primera descarga', vista: 'equipo', tool: 'choque', puntos: 0, pausa: 1, pide: '¿Cómo la das?',
            guia: 'Cada minuto sin descargar baja cerca de 10 % la probabilidad de lograrlo.',
            ops: [
                ['segura', '200 J, sin sincronizar y con todos lejos', 1, 'En bifásico, la energía inicial es de 120 a 200 J según el fabricante. Si no la sabes, usa la máxima. En monofásico, 360 J.'],
                ['sincronica', '100 J, sincronizada', 0, 'Sin complejos QRS el equipo no encuentra con qué sincronizar y puede no descargar.'],
                ['tocando', '200 J, mientras alguien sigue comprimiendo', 0, 'La descarga puede lesionar a tu compañero. Verifica que nadie lo toque.']
            ]
        },
        {
            id: 'seguir', t: 'Después de la descarga', vista: 'pecho', pausa: 1, pide: '¿Qué haces apenas descargas?',
            guia: 'La descarga ya pasó. Nadie está comprimiendo.',
            ops: [
                ['rcp', 'Volver a comprimir de inmediato, 2 minutos', 1, 'El ritmo se revisa a los 2 minutos. Aunque la fibrilación haya parado, el corazón todavía bombea poco.'],
                ['palpar', 'Buscar el pulso', 0, 'Pierdes segundos valiosos. Primero comprime 2 minutos.'],
                ['otra', 'Dar otra descarga seguida', 0, 'Se da una sola descarga y luego 2 minutos de compresiones.']
            ]
        },
        {
            id: 'ventilar', t: 'Ventilar', vista: 'cabeza', tool: 'bolsa', puntos: 0, pide: '¿Cómo coordinas la bolsa con las compresiones?',
            guia: 'Tiene máscara facial y todavía no está intubado. Conecta oxígeno y el capnógrafo.',
            ops: [
                ['treinta', '30 compresiones y 2 ventilaciones', 1, 'Cada una dura 1 segundo, lo justo para elevar el pecho. Si lo intubas: compresiones continuas y una ventilación cada 6 segundos.'],
                ['rapido', 'Una ventilación cada 2 segundos', 0, 'Ventilar de más reduce la sangre que mueven las compresiones.'],
                ['parar', 'Parar las compresiones hasta intubarlo', 0, 'Comprimir y descargar van primero. Puedes ventilar bien con la bolsa.']
            ]
        },
        {
            id: 'choque2', t: 'Segunda descarga', vista: 'equipo', tool: 'choque', pausa: 1, guia: 'Pasaron 2 minutos y sigue en fibrilación ventricular.',
            ops: [['segunda', 'Descargar y volver a comprimir', 1, 'Usa la misma energía o una mayor. Todos lejos, descarga y compresiones de inmediato.']]
        },
        {
            id: 'adrenalina', t: 'Adrenalina', vista: 'vena', tool: 'adrenalina', puntos: 0, pide: '¿Cuánta y cada cuánto?',
            guia: 'Ya van dos descargas. El compañero sigue comprimiendo.',
            ops: [
                ['uno', '1 mg por la vena, cada 3 a 5 minutos', 1, 'Pasa después un bolo de solución salina. La AHA la pone tras la segunda descarga; la guía europea, tras la tercera. Si el ritmo no se descarga, va lo antes posible.'],
                ['medio', '0,5 mg en el músculo', 0, 'Esa es la dosis de la anafilaxia. En paro va 1 mg por la vena o el hueso.'],
                ['minuto', '1 mg cada minuto', 0, 'Es demasiado seguido. Se repite cada 3 a 5 minutos.']
            ]
        },
        {
            id: 'choque3', t: 'Tercera descarga', vista: 'equipo', tool: 'choque', pausa: 1, guia: 'Otros 2 minutos y la fibrilación ventricular no cede.',
            ops: [['tercera', 'Descargar y volver a comprimir', 1, 'Sigue igual después de tres descargas: es una fibrilación refractaria. Revisa que los parches estén bien puestos.']]
        },
        {
            id: 'amiodarona', t: 'Amiodarona', vista: 'vena', tool: 'amiodarona', puntos: 0, pide: '¿Cuánta pasas?',
            guia: 'Tres descargas sin respuesta. Falta un antiarrítmico.',
            ops: [
                ['trescientos', '300 mg en bolo', 1, 'Si la fibrilación continúa, la segunda dosis es de 150 mg. Si no hay amiodarona, sirve lidocaína, 1 a 1,5 mg/kg.'],
                ['lento', '150 mg en 10 minutos', 0, 'Así se usa en una taquicardia con pulso. En paro van 300 mg en bolo.']
            ]
        },
        {
            id: 'aesp', t: 'Cambió el ritmo', vista: 'equipo', pausa: 1, pide: 'Hay complejos, pero no encuentras pulso. ¿Qué haces?',
            guia: 'A los 2 minutos el monitor muestra complejos organizados. El CO₂ sigue bajo.',
            ops: [
                ['comprimir', 'Seguir comprimiendo, sin descargar', 1, 'Es actividad eléctrica sin pulso. No se descarga: compresiones, adrenalina y buscar la causa.'],
                ['descargar', 'Descargar otra vez', 0, 'Este ritmo no se descarga. La electricidad no arregla un corazón que no se contrae.'],
                ['volvio', 'Parar: el corazón ya volvió', 0, 'El monitor muestra electricidad, no pulso. Sin pulso sigue en paro.']
            ]
        },
        {
            id: 'causa', t: 'Buscar la causa', vista: 'pecho', pide: '¿Cuál es la causa más probable en él?',
            guia: 'Repasa las H y las T: hipovolemia, hipoxia, acidosis, potasio, hipotermia, neumotórax a tensión, taponamiento, tóxicos y trombosis.',
            ops: [
                ['coronaria', 'Trombosis coronaria', 1, 'Llegó con dolor en el pecho y elevación del ST. Avisa desde ya para que le destapen la arteria.'],
                ['neumo', 'Neumotórax a tensión', 0, 'La bolsa entra fácil y el aire se oye igual en los dos lados.'],
                ['volumen', 'Hipovolemia', 0, 'No hay sangrado ni pérdidas de líquido. La historia apunta al corazón.']
            ]
        },
        {
            id: 'volver', t: 'Algo cambió', vista: 'cabeza', pide: '¿Qué haces?',
            guia: 'En plena reanimación, el CO₂ sube de golpe de 14 a 41 y el paciente mueve una mano.',
            ops: [
                ['revisar', 'Pausar, mirar el ritmo y buscar el pulso', 1, 'Hay pulso: recuperó la circulación. Un CO₂ que sube de golpe, junto con movimiento, lo hace sospechar.'],
                ['adre', 'Pasar otra adrenalina ya', 0, 'Primero revisa si ya tiene pulso: ahora puede hacerle daño.'],
                ['choque', 'Descargar otra vez', 0, 'No se descarga sin mirar el ritmo.']
            ]
        },
        {
            id: 'cuidar', t: 'Cuidar después del paro', vista: 'general', tool: 'ecg', puntos: 0, pide: 'Tiene pulso. ¿Cómo sigues?',
            guia: 'Todavía puede volver a parar. Toma un electrocardiograma de 12 derivaciones.',
            ops: [
                ['metas', 'Presión media de 65 o más y saturación de 90 a 98 %', 1, 'Sigue con elevación del ST: necesita cateterismo de urgencia. Si no puedes hacerlo, remítelo ya.'],
                ['todo', 'Oxígeno al 100 % de forma indefinida', 0, 'Va al 100 % solo hasta que puedas medir bien la saturación. Luego bájalo para dejarla entre 90 y 98 %.'],
                ['esperar', 'Esperar a que despierte para decidir', 0, 'La causa sigue ahí. Si no destapan la arteria, puede volver a parar.']
            ]
        }
    ],
    despues: [
        'Mantén el CO₂ entre 35 y 45 mmHg y evita ventilar de más.',
        'Si no obedece órdenes, controla la temperatura entre 32 y 37,5 °C cuanto antes.',
        'Mide la glucosa: evita que baje de 70 o suba de 180 mg/dL.',
        'Si se vuelve difícil de ventilar, piensa en un neumotórax por las compresiones.',
        'Si al comienzo el ritmo es asistolia o actividad eléctrica sin pulso, no descargues: comprime y pasa adrenalina lo antes posible.'
    ],

    /* Paciente: flujo es la sangre que recibe el corazón, de 0 a 1. En 0 ya no se recupera. */
    inicio: () => ({ flujo: 1, fallosCompas: 0 }),
    vitales(e) {
        const p = SIM_PARO.pasos[e.paso], volvio = simHecho(e, 'causa'), firme = simHecho(e, 'volver');
        const ritmo = volvio ? 'st' : simHecho(e, 'amiodarona') ? 'aesp' : 'fv';
        const rcp = e.modo !== 'portada' && !e.fin && !firme && simHecho(e, 'compas') && (!p.pausa || e.leyendo && !SIM_PARO.pasos[e.paso - 1].pausa) && !e.quieto ? 110 : 0;
        return {
            ritmo, rcp, fc: ritmo === 'st' ? 104 : ritmo === 'aesp' ? 46 : null,
            pas: volvio ? 98 : null, pad: volvio ? 60 : null, spo2: volvio ? 95 : null,
            fr: simHecho(e, 'ventilar') ? 10 : 0, co2: simHecho(e, 'ventilar') ? volvio ? 41 : 14 : null
        };
    },
    /* Sin compresiones se pierde rápido; con ellas, cerca de 10 % por minuto. */
    tiempo(e, dt) {
        if (simHecho(e, 'causa')) return;
        e.flujo = Math.max(e.modo === 'guiado' ? .3 : 0, e.flujo - dt / (simHecho(e, 'compas') ? 600 : 150));
        if (e.flujo <= 0) e.fin = 'paro';
    },
    alFallar(e) {
        if (simHecho(e, 'causa')) return;
        e.flujo = Math.max(e.modo === 'guiado' ? .1 : 0, e.flujo - .06);
        if (e.flujo <= 0) e.fin = 'paro';
    },
    alUsar: (e) => simHecho(e, 'causa') ? 'Se palpa el pulso en el cuello.' : 'No tiene pulso. Si buscarlo toma más de 10 segundos, sigue comprimiendo.'
};

const SIM_PARTO = {
    id: 'parto',
    titulo: 'Parto y hemorragia posparto',
    caso: 'Mujer de 29 años, 39 semanas, tercer hijo, en un hospital rural. Lleva muchas horas en trabajo de parto y se calcula un bebé grande. Está en dilatación completa, con la cabeza asomando y ganas de pujar. El corazón del bebé está bien. Tiene un acceso venoso.',
    aviso: SIM_TORAX.aviso,
    exito: 'La madre y el bebé están estables',
    fracaso: 'La madre entró en paro por la hemorragia',
    despuesT: 'En las horas que siguen',
    paro: 'Perdió demasiada sangre. Mide el sangrado desde el nacimiento y empieza todo el paquete apenas cumpla el criterio.',
    fuentes: [
        ['OMS, FIGO e ICM 2025: hemorragia posparto', 'https://www.who.int/publications/i/item/9789240115637'],
        ['Resolución 3280 de 2018', 'https://normograma.supersalud.gov.co/compilacion/docs/resolucion_minsaludps_3280_2018.htm'],
        ['E-MOTIVE 2023: detección y tratamiento temprano', 'https://doi.org/10.1056/NEJMoa2303966'],
        ['MSF: parto normal', 'https://medicalguidelines.msf.org/en/viewport/ONC/english/5-1-normal-delivery-51416916.html'],
        ['MSF: alumbramiento', 'https://medicalguidelines.msf.org/en/viewport/ONC/english/8-1-normal-third-stage-of-labour-51417770.html'],
        ['MSF: hemorragia posparto temprana', 'https://medicalguidelines.msf.org/en/viewport/ONC/english/8-2-early-postpartum-haemorrhage-51417782.html'],
        ['Manual MSD: atención del parto', 'https://www.msdmanuals.com/professional/gynecology-and-obstetrics/normal-labor-and-delivery/management-of-normal-delivery']
    ],
    herramientas: [
        { id: 'palpar', t: 'Palpar', i: 'fa-hand', libre: 1 },
        { id: 'manos', t: 'Manos', i: 'fa-hands', no: 'Ahora no se necesita otra maniobra. Piensa en el paso que sigue.' },
        { id: 'toalla', t: 'Toalla', i: 'fa-baby', no: 'La toalla es para secar y abrigar al bebé apenas nace.' },
        { id: 'pinza', t: 'Pinzas', i: 'fa-scissors', no: 'El cordón se pinza cuando pasa al menos 1 minuto del nacimiento, si el bebé está bien.' },
        { id: 'oxitocina', t: 'Oxitocina', i: 'fa-syringe', no: 'La oxitocina va cuando nace el bebé y descartas otro. Antes puede causar contracciones peligrosas.' },
        { id: 'bolsa', t: 'Medir', i: 'fa-droplet', no: 'La sangre se mide después del nacimiento.' },
        { id: 'tranexamico', t: 'Tranexámico', i: 'fa-vial', no: 'El ácido tranexámico es para tratar la hemorragia, no para prevenirla aquí.' },
        { id: 'liquidos', t: 'Líquidos', i: 'fa-bottle-water', no: 'Todavía no ha perdido sangre que debas reponer.' },
        { id: 'sonda', t: 'Sonda', i: 'fa-toilet', no: 'La sonda no es de rutina. Sirve si no puede orinar o si el útero no se contrae.' },
        { id: 'luz', t: 'Revisar', i: 'fa-lightbulb', no: 'Primero termina lo que más urge. La revisión con luz va después.' }
    ],
    /* paquete: estos pasos van a la vez en la vida real; adelantarse con uno no cuenta como error. */
    pasos: [
        {
            id: 'pujar', t: 'Expulsivo', vista: 'canal', pide: '¿Qué indicas?',
            guia: 'La cabeza asoma y ya no retrocede entre contracciones. Ella siente ganas de pujar.',
            ops: [
                ['guiar', 'Pujar con cada contracción, en la posición que prefiera', 1, 'Entre contracciones descansa y tú escuchas el corazón del bebé.'],
                ['fondo', 'Que alguien le presione el abdomen', 0, 'La maniobra de Kristeller está contraindicada: puede lesionar a la madre y al bebé.'],
                ['corte', 'Hacer una episiotomía de rutina', 0, 'No se hace de rutina. Se reserva para acelerar el nacimiento si el bebé está comprometido.']
            ]
        },
        {
            id: 'cabeza', t: 'Sale la cabeza', vista: 'canal', tool: 'manos', puntos: 0, pide: '¿Cómo cuidas el periné?',
            guia: 'La nuca del bebé se apoya bajo el pubis y la cabeza se extiende para salir.',
            ops: [
                ['frenar', 'Una mano frena la cabeza y la otra sostiene el periné', 1, 'Pídele que deje de pujar y respire. Una salida lenta reduce los desgarros.'],
                ['halar', 'Halar la cabeza para que salga rápido', 0, 'Salir de golpe desgarra el periné. La cabeza se guía, no se hala.'],
                ['soltar', 'No tocar nada y que puje con toda la fuerza', 0, 'La salida brusca aumenta el riesgo de desgarro. Acompáñala con las manos.']
            ]
        },
        {
            id: 'circular', t: 'Circular de cordón', vista: 'canal', pide: '¿Qué haces?',
            guia: 'Ya salió la cabeza. Palpas el cuello y encuentras una vuelta de cordón floja.',
            ops: [
                ['pasar', 'Pasarla con suavidad por encima de la cabeza', 1, 'Si está floja, se desliza. También puede dejarse y nacer a través de ella.'],
                ['cortar', 'Pinzar y cortar el cordón de una vez', 0, 'Le quitas el oxígeno antes de nacer. Solo si está muy apretada y no se puede soltar.'],
                ['tirar', 'Halar al bebé lo más rápido posible', 0, 'Una vuelta floja no es una urgencia. Halar fuerte lesiona los nervios del brazo.']
            ]
        },
        {
            id: 'hombros', t: 'Salen los hombros', vista: 'canal', tool: 'manos', puntos: 0, pide: '¿Cómo ayudas a los hombros?',
            guia: 'La cabeza giró sola hacia un lado: los hombros ya están alineados.',
            ops: [
                ['suave', 'Tracción suave hacia abajo y luego hacia arriba', 1, 'Primero sale el hombro de adelante bajo el pubis; después, el de atrás. Si no baja, es distocia de hombros: pide ayuda.'],
                ['arriba', 'Tracción fuerte hacia arriba', 0, 'El hombro de adelante queda atrapado detrás del pubis. Primero va hacia abajo y sin fuerza.'],
                ['torcer', 'Girar la cabeza hasta que salgan', 0, 'Torcer el cuello lesiona los nervios del brazo.']
            ]
        },
        {
            id: 'piel', t: 'Nació', vista: 'pecho', tool: 'toalla', puntos: 0, pide: 'Llora y se mueve bien. ¿Qué haces con él?',
            guia: 'Anota la hora. Mira si respira y si tiene buen tono.',
            ops: [
                ['madre', 'Secarlo y ponerlo piel a piel, cubierto', 1, 'Así conserva el calor. Si no respira o está flácido, empieza la reanimación neonatal.'],
                ['aspirar', 'Aspirarle la boca y la nariz de rutina', 0, 'Solo se aspira si hay algo que obstruye o si no respira bien.'],
                ['banar', 'Llevarlo a bañar', 0, 'Se enfría. Lo primero es secarlo y dejarlo con la madre.']
            ]
        },
        {
            id: 'prevenir', t: 'Prevenir el sangrado', vista: 'brazo', tool: 'oxitocina', puntos: 0, pide: '¿Cómo la aplicas?',
            guia: 'Va en el primer minuto después de nacer, antes de que salga la placenta.',
            ops: [
                ['im', 'Descartar otro bebé y poner 10 UI en el músculo', 1, 'Es lo que más previene la hemorragia. Por la vena también sirve, pero diluida y en 3 minutos o más.'],
                ['despues', 'Esperar a que salga la placenta', 0, 'Pierdes protección. Va apenas nace, después de palpar que no hay otro bebé.'],
                ['bolo', '10 UI en la vena, lo más rápido posible', 0, 'Por la vena va diluida y lenta, en 3 minutos o más.']
            ]
        },
        {
            id: 'pinzar', t: 'Pinzar el cordón', vista: 'canal', tool: 'pinza', puntos: 0, pide: 'El bebé está bien. ¿Cuándo pinzas?',
            guia: 'El cordón todavía le pasa sangre al bebé.',
            ops: [
                ['minuto', 'Después de 1 minuto; idealmente, de 2 a 3', 1, 'La OMS pide al menos 1 minuto y la Resolución 3280, de 2 a 3. Se adelanta si el bebé necesita reanimación.'],
                ['ya', 'En los primeros segundos', 0, 'Le quitas sangre y reservas de hierro. Espera al menos 1 minuto si está bien.'],
                ['luego', 'Solo cuando salga la placenta', 0, 'No hace falta esperar tanto. Se pinza a los pocos minutos para seguir con la placenta.']
            ]
        },
        {
            id: 'placenta', t: 'Sale la placenta', vista: 'canal', tool: 'manos', puntos: 0, pide: '¿Cómo la ayudas a salir?',
            guia: 'Suele tardar de 5 a 15 minutos. El cordón se alarga y el útero sube y se endurece.',
            ops: [
                ['controlada', 'Con la contracción, halar suave y sostener el útero sobre el pubis', 1, 'Es la tracción controlada. La mano de arriba evita que el útero se voltee.'],
                ['fuerte', 'Halar con fuerza, sin sostener el útero', 0, 'Puedes romper el cordón o voltear el útero, que es una emergencia.'],
                ['mano', 'Sacarla ya con la mano', 0, 'Si no sangra, puedes esperar al menos 30 minutos. La extracción manual es para la placenta retenida.']
            ]
        },
        {
            id: 'revisar', t: 'Revisar la placenta', vista: 'placenta', pide: '¿Cómo la ves?',
            guia: 'Mira la cara que estaba pegada al útero, las membranas y el corte del cordón.',
            ops: [
                ['completa', 'Completa, con 2 arterias y 1 vena', 1, 'Los lóbulos encajan sin huecos. Así es menos probable que quedara algo adentro.'],
                ['falta', 'Le falta un lóbulo', 0, 'Mira de nuevo: los lóbulos están parejos y encajan sin huecos.'],
                ['vasos', 'El cordón tiene un vaso de menos', 0, 'Cuenta otra vez: hay dos vasos pequeños, las arterias, y uno grande, la vena.']
            ]
        },
        {
            id: 'medir', t: 'Medir la sangre', vista: 'bolsa', tool: 'bolsa', puntos: 0, pide: 'Va por encima de 300 mL y el pulso está rápido. ¿Es hemorragia posparto?',
            guia: 'Sigue saliendo sangre. A ojo se calcula menos de lo que es: usa la bolsa con medidas.',
            ops: [
                ['si', 'Sí: actuar ya', 1, 'Son 500 mL, o 300 mL con cualquier signo vital anormal. Pide ayuda, anota la hora y empieza todo el paquete a la vez.'],
                ['no', 'No: esperar a que llegue a 500 mL', 0, 'Con un signo vital anormal, el límite baja a 300 mL. Esperar cuesta sangre.'],
                ['hb', 'Depende: pedir hemoglobina primero', 0, 'Al comienzo la hemoglobina puede salir normal. No la esperes para actuar.']
            ]
        },
        {
            id: 'masaje', t: 'Masaje uterino', vista: 'canal', tool: 'manos', puntos: 0, paquete: 1, pide: 'El útero está blando y por encima del ombligo. ¿Qué haces?',
            guia: 'Un útero que no se contrae es la causa de cerca de 7 de cada 10 hemorragias.',
            ops: [
                ['masaje', 'Masaje firme sobre el fondo hasta que se endurezca', 1, 'Al contraerse, el músculo cierra los vasos que alimentaban la placenta. También saca los coágulos.'],
                ['empacar', 'Llenar el útero con gasas', 0, 'La Resolución 3280 no lo recomienda. Si nada funciona, se usa un balón.'],
                ['suturar', 'Buscar un desgarro para suturar', 0, 'Un útero blando explica el sangrado. Los desgarros se revisan, pero primero va el tono.']
            ]
        },
        {
            id: 'contraer', t: 'Oxitocina de tratamiento', vista: 'vena', tool: 'oxitocina', puntos: 0, paquete: 1, pide: 'Ya recibió 10 UI al nacer el bebé. ¿Y ahora?',
            guia: 'El útero responde al masaje, pero se vuelve a aflojar.',
            ops: [
                ['goteo', '5 a 10 UI por la vena, lento, y dejar un goteo', 1, 'Es la primera opción aunque ya la haya recibido para prevenir. El goteo mantiene el útero contraído.'],
                ['nada', 'No repetirla: ya recibió su dosis', 0, 'Esa dosis fue para prevenir. Ahora hay que tratar.'],
                ['miso', 'Cambiar de una vez a misoprostol', 0, 'El misoprostol va si no hay oxitocina o si no responde.']
            ]
        },
        {
            id: 'antifibrinolitico', t: 'Ácido tranexámico', vista: 'vena', tool: 'tranexamico', puntos: 0, paquete: 1, pide: '¿Cuánto y cuándo?',
            guia: 'Ayuda a que los coágulos no se deshagan.',
            ops: [
                ['gramo', '1 g por la vena en 10 minutos, ahora mismo', 1, 'Solo sirve en las primeras 3 horas después del parto, y mientras más pronto, mejor.'],
                ['esperar', 'Guardarlo por si todo lo demás falla', 0, 'Hace parte de la primera respuesta. Tarde pierde efecto.'],
                ['doble', '2 g de una vez', 0, 'Es 1 g. La segunda dosis de 1 g va solo si sigue sangrando a los 30 minutos o vuelve a sangrar en 24 horas.']
            ]
        },
        {
            id: 'reponer', t: 'Reponer líquidos', vista: 'vena', tool: 'liquidos', puntos: 0, paquete: 1, pide: '¿Cómo los pasas?',
            guia: 'Pon una segunda vena gruesa y pide sangre.',
            ops: [
                ['bolos', 'Bolos de 500 mL tibios, y revalorar tras cada uno', 1, 'Si sigue inestable, necesita sangre y no más suero. Mantenla abrigada.'],
                ['tres', '3 litros seguidos, tan rápido como se pueda', 0, 'Tanto suero diluye la coagulación y la enfría. Pasa bolos y revalora.'],
                ['nada2', 'Esperar a que baje la presión', 0, 'La presión baja tarde. El pulso rápido ya avisa.']
            ]
        },
        {
            id: 'vejiga', t: 'Vaciar la vejiga', vista: 'canal', tool: 'sonda', paquete: 1, guia: 'La vejiga llena empuja el útero y no lo deja contraerse.',
            ops: [['sonda', 'Pasar una sonda y dejarla', 1, 'También te sirve para medir la orina: busca 30 mL por hora o más.']]
        },
        {
            id: 'desgarros', t: 'Buscar otra causa', vista: 'canal', tool: 'luz', puntos: 0, pide: 'El útero ya está firme y sangra menos. ¿Qué revisas?',
            guia: 'Falta completar las 4 T: tono, trauma, tejido y trombina.',
            ops: [
                ['canal', 'Cuello, vagina y periné, con buena luz', 1, 'Útero firme que sigue sangrando rojo y continuo: piensa en un desgarro y sutúralo.'],
                ['nada3', 'Nada: si el útero está firme, ya terminó', 0, 'Puede haber más de una causa. Revisa siempre el canal.']
            ]
        },
        {
            id: 'vigilar', t: 'Vigilar', vista: 'general', pide: '¿Cada cuánto la revisas?',
            guia: 'La hemorragia puede volver, sobre todo en las primeras 2 horas.',
            ops: [
                ['quince', 'Cada 15 minutos: tono, sangrado y signos vitales', 1, 'Escribe la hora y la dosis de todo lo que aplicaste. Si vuelve a sangrar, avanza sin esperar.'],
                ['hora', 'Cada 4 horas, con la ronda', 0, 'Podría perder litros sin que nadie lo note.']
            ]
        }
    ],
    despues: [
        'Si sigue sangrando a los 30 minutos, repite 1 g de ácido tranexámico.',
        'Si el útero no responde: metilergonovina 0,2 mg en el músculo, nunca si tiene hipertensión.',
        'Sin oxitocina, o si no responde: misoprostol 800 mcg debajo de la lengua.',
        'Si nada funciona: balón uterino, compresión con las dos manos y remisión a cirugía sin suspender la compresión.',
        'Al remitir, informa la hora del parto, la sangre medida y cada dosis con su hora.'
    ],

    /* Paciente: sangre perdida en mL; tono del útero y líquidos, de 0 a 1. */
    inicio: () => ({ sangre: 0, tono: .1, liq: 0 }),
    vitales(e) {
        const p = Math.max(0, e.sangre - 150), r = e.liq * e.tono;
        return {
            fc: Math.round(88 + 58 * (1 - Math.exp(-p / 230)) - 34 * r * (1 - Math.exp(-p / 230))), pas: Math.round(118 - Math.min(58, p * .04) + 10 * r), pad: Math.round(74 - Math.min(38, p * .026) + 6 * r),
            spo2: 97, fr: Math.round(18 + Math.min(12, p * .012)),
            extra: !simHecho(e, 'hombros') ? ['Bebé', '142', false] : simHecho(e, 'placenta') ? ['Sangre', `${Math.round(e.sangre)} mL`, e.sangre >= 300] : null
        };
    },
    tiempo(e, dt, va) {
        if (!simHecho(e, 'placenta')) return;
        const mal = simHecho(e, 'vejiga') ? 1 : simHecho(e, 'contraer') ? .75 : simHecho(e, 'masaje') ? .5 : .1;
        va('tono', mal, 6);
        if (simHecho(e, 'reponer')) va('liq', 1, 15);
        if (e.fin) return;
        if (!simHecho(e, 'revisar')) return;
        e.sangre += dt * (e.sangre < 340 ? 60 : 4.5 * (1 - e.tono));
        SIM_PARTO.tope(e);
    },
    tope(e) {
        if (e.modo === 'guiado') e.sangre = Math.min(e.sangre, 850);
        else if (e.sangre >= 2000) e.fin = 'paro';
    },
    alFallar(e) {
        if (!simHecho(e, 'revisar') || simHecho(e, 'vejiga')) return;
        e.sangre += 120;
        SIM_PARTO.tope(e);
    },
    alAcertar(e, id) { if (id === 'placenta') e.sangre = 150; },
    alUsar: (e) => !simHecho(e, 'hombros') ? 'El útero se endurece con cada contracción y se relaja entre ellas.' : !simHecho(e, 'placenta') ? 'El útero está a la altura del ombligo. No hay otro bebé.' : e.tono > .9 ? 'El útero está firme, por debajo del ombligo.' : e.tono > .4 ? 'El útero se endurece, pero todavía se afloja.' : 'El útero está blando y grande, por encima del ombligo.'
};

const SIM_NEONATAL = {
    id: 'neonatal',
    titulo: 'Reanimación del recién nacido',
    caso: 'Acaba de nacer un bebé de 39 semanas y unos 3 kg, en un hospital rural. El líquido tenía meconio. Está pálido, flácido y no respira. La cuna de calor está encendida y tienes una enfermera contigo.',
    aviso: SIM_TORAX.aviso,
    exito: 'El bebé está estable',
    fracaso: 'El bebé no se recuperó',
    despuesT: 'En las horas que siguen',
    paro: 'Pasó demasiado tiempo sin aire en los pulmones. Empieza a ventilar antes del primer minuto y no sigas hasta ver que el pecho se mueve.',
    fuentes: [
        ['AHA y AAP 2025: reanimación neonatal', 'https://doi.org/10.1161/CIR.0000000000001367'],
        ['RCUK 2025: reanimación del recién nacido', 'https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/newborn-resuscitation-and-support-transition-infants-birth'],
        ['Manual MSD: reanimación neonatal', 'https://www.msdmanuals.com/professional/pediatrics/perinatal-problems/neonatal-resuscitation']
    ],
    herramientas: [
        { id: 'fonendo', t: 'Fonendo', i: 'fa-stethoscope', libre: 1 },
        { id: 'toalla', t: 'Toalla', i: 'fa-hands-holding-child', no: 'Ya está seco. Seguir frotando no lo hace respirar y retrasa la ventilación.' },
        { id: 'manos', t: 'Manos', i: 'fa-hands', no: 'Ahora no se necesita otra maniobra con las manos. Piensa en el paso que sigue.' },
        { id: 'bolsa', t: 'Bolsa', i: 'fa-lungs', no: 'Ventilar es lo más importante, pero ahora hace falta otra cosa.' },
        { id: 'sensor', t: 'Sensor', i: 'fa-heart-pulse', no: 'El sensor ayuda, pero no debe retrasar los primeros cuidados ni la ventilación.' },
        { id: 'perilla', t: 'Perilla', i: 'fa-droplet', no: 'No se aspira de rutina, aunque haya meconio. Solo si parece que algo obstruye.' },
        { id: 'tubo', t: 'Vía aérea', i: 'fa-grip-lines', no: 'El tubo o la máscara laríngea van si la mascarilla no funciona o si vas a comprimir.' },
        { id: 'cateter', t: 'Catéter', i: 'fa-bezier-curve', no: 'El acceso venoso va si necesitas adrenalina o volumen.' },
        { id: 'adrenalina', t: 'Adrenalina', i: 'fa-syringe', no: 'La adrenalina va si sigue por debajo de 60 después de ventilar bien y comprimir 60 segundos.' }
    ],
    /* vida: segundos desde el nacimiento al llegar a ese paso, en la vida real. */
    pasos: [
        {
            id: 'nacer', t: 'Evaluar', vista: 'general', vida: 5, pide: '¿Qué haces?',
            guia: 'Tres preguntas al nacer: ¿es a término?, ¿tiene buen tono?, ¿respira o llora? Aquí fallan dos.',
            ops: [
                ['cuna', 'Pinzar el cordón y reanimarlo en la cuna de calor', 1, 'Esperar 60 segundos para pinzar es para el bebé que está bien. Pide ayuda y anota la hora.'],
                ['esperar', 'Esperar 1 minuto para pinzar el cordón', 0, 'Eso va si respira y tiene buen tono. Este bebé necesita reanimación ya.'],
                ['pecho', 'Ponerlo piel a piel y observar', 0, 'Está flácido y no respira. Primero hay que ayudarlo a respirar.']
            ]
        },
        {
            id: 'secar', t: 'Secar y estimular', vista: 'general', tool: 'toalla', puntos: 0, vida: 15, pide: '¿Cómo lo estimulas?',
            guia: 'Está mojado y pierde calor muy rápido.',
            ops: [
                ['frotar', 'Secarlo, retirar la toalla mojada y frotarle la espalda', 1, 'También sirven las plantas de los pies. Ponle gorro. Si no respira en unos segundos, no insistas.'],
                ['palmadas', 'Colgarlo de los pies y darle palmadas', 0, 'Puede lesionarlo y no ayuda. Basta con secar y frotar con suavidad.'],
                ['traquea', 'Aspirarle la tráquea porque hay meconio', 0, 'Ya no se hace de rutina, aunque el líquido tenga meconio: retrasa la ventilación.']
            ]
        },
        {
            id: 'posicion', t: 'Abrir la vía aérea', vista: 'perfil', tool: 'manos', puntos: 0, dentro: 1, vida: 25, pide: '¿Cómo le pones la cabeza?',
            guia: 'La parte de atrás de la cabeza es grande y le dobla el cuello.',
            ops: [
                ['neutra', 'Neutra, como si olfateara', 1, 'La nariz apunta al techo. Un rollo pequeño bajo los hombros ayuda.'],
                ['atras', 'Bien estirada hacia atrás', 0, 'En el recién nacido, estirar de más también cierra la vía aérea.'],
                ['pecho2', 'Con el mentón contra el pecho', 0, 'Así se dobla la vía aérea y el aire no pasa.']
            ]
        },
        {
            id: 'mascarilla', t: 'Empezar a ventilar', vista: 'cabeza', tool: 'bolsa', puntos: 0, vida: 40, pide: '¿Cómo empiezas?',
            guia: 'Sigue sin respirar. Escucha el corazón: va a unos 70 por minuto. Con menos de 100, o sin respirar, se ventila antes del primer minuto.',
            ops: [
                ['ambiente', 'Aire ambiente, presión de 20 a 30 cmH₂O', 1, 'Con 35 semanas o más se empieza con aire al 21 %. La mascarilla cubre boca y nariz, sin tapar los ojos.'],
                ['cien', 'Oxígeno al 100 % desde el inicio', 0, 'El exceso de oxígeno puede hacerle daño. Empieza con aire y ajusta con el sensor.'],
                ['flujo', 'Oxígeno cerca de la cara, sin presión', 0, 'No respira: el oxígeno no llega solo a los pulmones. Necesita presión.']
            ]
        },
        {
            id: 'ritmo', t: 'Marcar el ritmo', vista: 'cabeza', vida: 45, compas: { n: 12, min: 30, max: 60, boton: 'Ventilar', que: 'ventilaciones' },
            guia: 'Da 12 ventilaciones, de 30 a 60 por minuto. Cuenta: «ventila, dos, tres».',
            ops: [['listo', 'Dar 12 ventilaciones', 1, 'Buen ritmo. «Ventila» al apretar; «dos, tres» para que el aire salga.']]
        },
        {
            id: 'sensor', t: 'Poner el sensor', vista: 'general', tool: 'sensor', vida: 60, pide: '¿Dónde va el sensor de saturación?',
            guia: 'La enfermera conecta el monitor cardíaco mientras tú sigues ventilando.',
            ops: [
                ['derecha', 'En la mano derecha', 1, 'Mide la sangre que va al cerebro y al corazón, antes del ductus.'],
                ['pie', 'En un pie', 0, 'Esa sangre pudo mezclarse en el ductus: marca más bajo de lo que recibe el cerebro.'],
                ['izquierda', 'En la mano izquierda', 0, 'Puede recibir sangre que ya se mezcló en el ductus. Usa la derecha.']
            ]
        },
        {
            id: 'corregir', t: 'El pecho no se mueve', vista: 'perfil', tool: 'manos', puntos: 0, dentro: 1, vida: 65, pide: 'La frecuencia no sube. ¿Qué haces primero?',
            guia: 'Aprietas la bolsa, pero el pecho no se eleva: el aire se escapa por el borde de la mascarilla.',
            ops: [
                ['ajustar', 'Ajustar la mascarilla y reacomodar la cabeza', 1, 'Es lo primero, y casi siempre basta. La mejor señal de que ventilas bien es que suba la frecuencia.'],
                ['comprimir', 'Empezar compresiones', 0, 'Sin aire en los pulmones no sirven. Primero logra que el pecho se mueva.'],
                ['seguir', 'Seguir igual un minuto más', 0, 'Si el pecho no se mueve, no lo estás ventilando. Corrige ya.']
            ]
        },
        {
            id: 'aspirar', t: 'Sigue sin moverse', vista: 'perfil', tool: 'perilla', puntos: 0, dentro: 1, vida: 75, pide: '¿Cómo aspiras?',
            guia: 'La mascarilla ya sella bien. Se ven secreciones espesas en la boca.',
            ops: [
                ['boca', 'Primero la boca y después la nariz', 1, 'Luego ábrele un poco la boca y vuelve a ventilar. Aquí sí se justifica: algo obstruye el paso.'],
                ['nariz', 'Primero la nariz y después la boca', 0, 'Al tocarle la nariz puede dar una bocanada y aspirar lo que tiene en la boca.'],
                ['fondo', 'Con una sonda, hasta el fondo y varias veces', 0, 'Puede frenar el corazón y la respiración. Hazlo suave, corto y a la vista.']
            ]
        },
        {
            id: 'presion', t: 'Todavía no se mueve', vista: 'perfil', tool: 'bolsa', puntos: 0, dentro: 1, vida: 90, pide: '¿Qué cambias?',
            guia: 'La vía aérea está libre, pero los pulmones siguen llenos de líquido.',
            ops: [
                ['subir', 'Subir la presión poco a poco hasta que el pecho se mueva', 1, 'De 2 a 5 cmH₂O cada vez. Rara vez se necesitan más de 40. Cuando se mueva, baja a lo mínimo que funcione.'],
                ['toda', 'Apretar toda la bolsa con fuerza', 0, 'Un volumen excesivo lesiona el pulmón y puede causar neumotórax.'],
                ['quitar', 'Dejar de ventilar y volver a estimular', 0, 'No respira: cada pausa le quita oxígeno.']
            ]
        },
        {
            id: 'via', t: 'Asegurar la vía aérea', vista: 'cabeza', tool: 'tubo', puntos: 0, vida: 125, pide: 'Pesa unos 3 kg. ¿Qué haces?',
            guia: 'El pecho ya se mueve. Tras 30 segundos de buena ventilación, la frecuencia es menor de 60.',
            ops: [
                ['ocho', 'Tubo a 8,5 cm del labio, o máscara laríngea', 1, 'La máscara laríngea sirve desde las 34 semanas si no logras intubar. Confirma con CO₂, aunque puede fallar si el corazón late muy lento.'],
                ['doce', 'Tubo a 12 cm del labio', 0, 'Queda en un solo bronquio. Con 3 kg va a unos 8,5 cm.'],
                ['insistir', 'Intentar el tubo todo el tiempo que haga falta', 0, 'Mientras lo intentas, no respira. Si no entra pronto, usa la máscara laríngea.']
            ]
        },
        {
            id: 'pulgares', t: 'Compresiones', vista: 'pecho', tool: 'manos', puntos: 0, vida: 140, pide: '¿Cómo comprimes?',
            guia: 'La enfermera ventila con oxígeno al 100 % y tú comprimes.',
            ops: [
                ['pulgares', 'Dos pulgares en el tercio inferior del esternón', 1, 'Las manos rodean el tórax. Hunde un tercio de su grosor y deja que suba por completo.'],
                ['dedos', 'Dos dedos de una mano', 0, 'Generan menos presión y cansan más. Usa los dos pulgares.'],
                ['talon', 'El talón de una mano', 0, 'Es demasiada fuerza para un recién nacido.']
            ]
        },
        {
            id: 'tresuno', t: 'Tres a una', vista: 'pecho', vida: 145, compas: { n: 24, min: 105, max: 135, boton: 'Marcar', que: 'tiempos', cuenta: ['uno', 'y dos', 'y tres', 'ventila'] },
            guia: 'Marca 24 tiempos, a unos 120 por minuto: 3 compresiones y 1 ventilación, sin que coincidan.',
            ops: [['listo', 'Hacer 6 ciclos de 3 a 1', 1, 'Así salen unas 90 compresiones y 30 ventilaciones por minuto. Vuelve a mirar la frecuencia a los 60 segundos.']]
        },
        {
            id: 'acceso', t: 'Acceso venoso', vista: 'ombligo', tool: 'cateter', vida: 205, pide: '¿Por dónde pasas el catéter?',
            guia: 'Ya van 60 segundos de compresiones y sigue por debajo de 60. Mira el corte del cordón.',
            ops: [
                ['vena', 'Por la vena: el vaso grande y de pared delgada', 1, 'Es la vía preferida. Si no se puede, va por el hueso. Mientras tanto se puede dar una dosis por el tubo, que es más alta.'],
                ['arteria', 'Por una arteria: los dos vasos pequeños', 0, 'Los vasos pequeños y gruesos son arterias. La adrenalina va por la vena.']
            ]
        },
        {
            id: 'adrenalina', t: 'Adrenalina', vista: 'ombligo', tool: 'adrenalina', puntos: 0, vida: 225, pide: 'Pesa 3 kg. ¿Cuánta pasas?',
            guia: 'La dosis es de 0,01 a 0,03 mg/kg por la vena. Prepárala diluida: 1 mL de la ampolla de 1 mg/mL más 9 mL de solución salina.',
            ops: [
                ['diluida', '0,6 mL de la diluida (0,1 mg/mL)', 1, 'Son 0,06 mg: 0,2 mL/kg. Pasa después solución salina. Se repite cada 3 a 5 minutos si sigue menor de 60.'],
                ['pura', '0,6 mL de la ampolla sin diluir (1 mg/mL)', 0, 'Es diez veces la dosis. Diluye siempre a 0,1 mg/mL.'],
                ['musculo', '0,6 mL de la diluida en el músculo', 0, 'Casi no circula sangre por el músculo. Va por la vena o el hueso.']
            ]
        },
        {
            id: 'suspender', t: 'La frecuencia subió', vista: 'pecho', vida: 270, pide: 'Va por encima de 60. ¿Qué haces?',
            guia: 'La adrenalina hizo efecto y el corazón late más rápido, pero todavía no respira.',
            ops: [
                ['parar', 'Parar las compresiones y seguir ventilando', 1, 'Con más de 60 ya no se comprime. Ventila hasta que pase de 100 y respire solo.'],
                ['cien2', 'Seguir comprimiendo hasta que llegue a 100', 0, 'El límite para comprimir es 60. Ahora lo que necesita es aire.'],
                ['otra', 'Pasar otra adrenalina', 0, 'Solo se repite si sigue por debajo de 60.']
            ]
        },
        {
            id: 'oxigeno', t: 'Ajustar el oxígeno', vista: 'general', vida: 300, pide: 'Tiene 5 minutos de vida y satura 97 %. ¿Qué haces?',
            guia: 'La frecuencia ya pasa de 100. A los 5 minutos se espera una saturación de 80 a 85 %.',
            ops: [
                ['bajar', 'Bajar el oxígeno poco a poco', 1, 'Lo esperado: 70 a 75 % a los 3 minutos, 80 a 85 % a los 5 y 85 a 95 % a los 10. Nunca por encima de 95 % con oxígeno.'],
                ['dejar', 'Dejarlo al 100 %, por seguridad', 0, 'El exceso de oxígeno también lesiona. Ajusta a lo esperado para cada minuto.']
            ]
        },
        {
            id: 'cuidar', t: 'Cuidar después', vista: 'general', vida: 600, pide: 'Ya respira solo. ¿Cómo sigues?',
            guia: 'Sigue en riesgo: puede enfriarse, bajar la glucosa o volver a dejar de respirar.',
            ops: [
                ['vigilar', 'Temperatura de 36,5 a 37,5 °C, glucosa y traslado', 1, 'Mide la glucosa pronto y repítela. Llama a la unidad neonatal y cuéntales a los padres lo que pasó.'],
                ['bano', 'Bañarlo y llevarlo a la habitación', 0, 'El baño lo enfría. Necesita vigilancia continua.'],
                ['bicarbonato', 'Pasarle bicarbonato por si está acidótico', 0, 'No se recomienda durante la reanimación. Se recupera con buena ventilación y circulación.']
            ]
        }
    ],
    despues: [
        'La mayoría no llega tan lejos: casi todos mejoran solo con ventilar bien.',
        'Anota el Apgar al minuto y a los 5. No esperes el Apgar para actuar.',
        'Si está pálido o pudo perder sangre y no responde: solución salina o sangre, 10 mL/kg.',
        'Si no responde o empeora de repente, piensa en un neumotórax y revisa el tubo.',
        'Si queda somnoliento, flácido o convulsiona, consulta pronto por hipotermia terapéutica. Solo se hace con protocolo y en una unidad neonatal.',
        'Si a los 20 minutos no hay latido pese a hacer todo bien, conversa con el equipo y la familia sobre si continuar.'
    ],

    /* Paciente: reserva es lo que aguanta el corazón sin oxígeno, de 1 a 0. */
    inicio: () => ({ reserva: 1, vida: 5, fc: 74, ox: 38, fallosCompas: 0 }),
    vitales(e) {
        const mon = simHecho(e, 'sensor'), solo = simHecho(e, 'oxigeno'), min = `${Math.floor(e.vida / 60)}:${String(Math.floor(e.vida % 60)).padStart(2, '0')}`;
        const comprime = !e.fin && simHecho(e, 'tresuno') && !simHecho(e, 'suspender');
        return {
            sinMonitor: !mon, fc: mon ? Math.round(e.fc) : null, pas: null, pad: null, spo2: mon ? Math.round(e.ox) : null, spo2Min: SIM_NEONATAL.meta(e.vida),
            fr: solo ? 48 : 0, rcp: comprime ? 90 : 0, pa: ['Vida', e.fin === 'paro' ? '–' : min, false], extra: solo ? null : ['FR', '0', true]
        };
    },
    /* Saturación mínima esperada según los segundos de vida */
    meta: (v) => v < 120 ? 60 : v < 180 ? 65 : v < 240 ? 70 : v < 300 ? 75 : v < 600 ? 80 : 85,
    tiempo(e, dt, va) {
        const listo = (id) => simHecho(e, id), p = SIM_NEONATAL.pasos[e.paso];
        va('vida', p ? p.vida : 600, .05);
        va('fc', listo('oxigeno') ? 146 : listo('suspender') ? 132 : listo('adrenalina') ? 86 : listo('presion') ? 48 : listo('sensor') ? 62 : 70, .07);
        va('ox', listo('oxigeno') ? 91 : listo('suspender') ? 97 : listo('adrenalina') ? 80 : listo('presion') ? 58 : 38, .09);
        if (e.fin || listo('adrenalina')) return;
        e.reserva = Math.max(e.modo === 'guiado' ? .3 : 0, e.reserva - dt / (listo('presion') ? 600 : 200));
        if (e.reserva <= 0) e.fin = 'paro';
    },
    alFallar(e) {
        if (simHecho(e, 'adrenalina')) return;
        e.reserva = Math.max(e.modo === 'guiado' ? .1 : 0, e.reserva - .06);
        if (e.reserva <= 0) e.fin = 'paro';
    },
    alUsar: (e) => `Cuentas ${Math.round(e.fc / 10)} latidos en 6 segundos: unos ${Math.round(e.fc / 10) * 10} por minuto. ` + (simHecho(e, 'presion') ? 'El aire entra en los dos pulmones.' : simHecho(e, 'mascarilla') ? 'No se oye entrar aire.' : 'No respira.')
};

const SIM_TRAUMA = {
    id: 'trauma',
    titulo: 'Trauma grave: revisión xABCDE',
    caso: 'Motociclista de 26 años y 70 kg, chocó hace 25 minutos. Llega a un hospital rural pálido, sudoroso y somnoliento. Un muslo sangra a chorros y respira con ruido. El casco está intacto y la cabeza no tiene heridas.',
    aviso: SIM_TORAX.aviso,
    exito: 'El paciente llegó vivo a cirugía',
    fracaso: 'El paciente entró en paro por la hemorragia',
    despuesT: 'Durante el traslado',
    paro: 'Perdió demasiada sangre. Controla primero el sangrado que se ve y después sigue el orden: vía aérea, respiración, circulación, estado neurológico y exposición.',
    fuentes: [
        ['ATLS 11 (2025): xABCDE', 'https://www.facs.org/for-medical-professionals/news-publications/news-and-articles/acs-brief/september-16-2025-issue/trauma-care-gets-major-upgrade-with-launch-of-atls-11/'],
        ['Guía europea 2023: hemorragia en trauma', 'https://doi.org/10.1186/s13054-023-04327-7'],
        ['Manual MSD: paciente con trauma', 'https://www.msdmanuals.com/professional/injuries-poisoning/approach-to-the-trauma-patient/approach-to-the-trauma-patient'],
        ['Manual MSD: neumotórax abierto', 'https://www.msdmanuals.com/professional/injuries-poisoning/thoracic-trauma/open-pneumothorax'],
        ['TCCC 13-02: sello de tórax', 'https://doi.org/10.55460/739G-PP0W'],
        ['Guía clínica militar británica: torniquete', 'https://cgo.mod.uk/clinical-guidelines-for-operations/resuscitation-procedures/tourniquet-use/'],
        ['Posición de la faja pélvica (2011)', 'https://doi.org/10.1302/0301-620X.93B11.27023']
    ],
    herramientas: [
        { id: 'fonendo', t: 'Fonendo', i: 'fa-stethoscope', libre: 1 },
        { id: 'gasas', t: 'Gasas', i: 'fa-bandage', no: 'Una gasa no resuelve lo que amenaza su vida en este momento.' },
        { id: 'torniquete', t: 'Torniquete', i: 'fa-ring', no: 'El torniquete es para una extremidad que sigue sangrando pese a la presión.' },
        { id: 'manos', t: 'Manos', i: 'fa-hands', no: 'Ahora hace falta otra cosa, no una maniobra con las manos.' },
        { id: 'aire', t: 'Aire', i: 'fa-wind', no: 'La succión y el oxígeno van cuando revisas la vía aérea.' },
        { id: 'venas', t: 'Vena', i: 'fa-droplet', no: 'Los accesos y la sangre van en la C. Hay algo más urgente o que ya sigue.' },
        { id: 'faja', t: 'Faja pélvica', i: 'fa-hands-holding-circle', no: 'La faja va en la C, cuando sospechas una fractura de pelvis.' },
        { id: 'ecografo', t: 'Ecógrafo', i: 'fa-wave-square', no: 'La ecografía busca sangre que no se ve. No debe retrasar lo que ya amenaza su vida.' },
        { id: 'linterna', t: 'Linterna', i: 'fa-eye', no: 'Las pupilas y el Glasgow van en la D, después de la circulación.' },
        { id: 'tijeras', t: 'Tijeras', i: 'fa-scissors', no: 'La exposición completa es la E, al final de la revisión.' }
    ],
    pasos: [
        {
            id: 'presion', t: 'x: sangrado masivo', vista: 'general', pide: '¿Qué haces primero?',
            guia: 'Desde 2025, el orden empieza con una x: el sangrado externo que lo puede matar en minutos.',
            ops: [
                ['comprimir', 'Comprimir con fuerza la herida del muslo', 1, 'Presión directa y fuerte sobre el sitio que sangra. Mientras tanto, alguien trae el torniquete.'],
                ['via', 'Abrir la vía aérea', 0, 'Es lo que sigue. Con un sangrado así, primero va la x: puede morir en minutos.'],
                ['venas1', 'Canalizar dos venas y pasar líquidos', 0, 'Lo que entra por la vena sale por la herida. Primero detén el sangrado.']
            ]
        },
        {
            id: 'torniquete', t: 'x: sigue sangrando', vista: 'muslo', tool: 'torniquete', pide: '¿Dónde pones el torniquete?',
            guia: 'Haces presión y la sangre sigue saliendo entre los dedos.',
            ops: [
                ['arriba', 'Unos 5 a 7 cm por encima de la herida', 1, 'Sobre la piel y nunca sobre una articulación. Aprieta hasta que deje de sangrar y anota la hora a la vista.'],
                ['encima', 'Encima de la herida', 0, 'No comprime la arteria antes de la lesión. Va más arriba, hacia el corazón.'],
                ['rodilla', 'Sobre la rodilla', 0, 'Queda por debajo de la herida y sobre una articulación: no detiene nada.']
            ]
        },
        {
            id: 'mandibula', t: 'A: vía aérea', vista: 'cara', tool: 'manos', puntos: 0, pide: 'Ronca y no te responde claro. ¿Cómo abres la vía aérea?',
            guia: 'La lengua cae hacia atrás. Mientras no se descarte, supón que hay lesión en el cuello.',
            ops: [
                ['traccion', 'Adelantar la mandíbula sin mover el cuello', 1, 'Otra persona sostiene la cabeza alineada. Después va el collar, hasta descartar lesión cervical.'],
                ['extender', 'Extender la cabeza hacia atrás', 0, 'Mueve la columna cervical, que puede estar lesionada.'],
                ['sentar', 'Sentarlo para que respire mejor', 0, 'Está en choque y con posible lesión de columna. Debe seguir acostado y alineado.']
            ]
        },
        {
            id: 'succion', t: 'A: sangre en la boca', vista: 'cara', tool: 'aire', puntos: 0, pide: '¿Qué haces?',
            guia: 'Al abrirle la boca ves sangre. Tose cuando la tocas y ya respira sin ronquido.',
            ops: [
                ['aspirar', 'Aspirar lo que ves y poner oxígeno con reservorio', 1, 'Evita la hipoxia desde el comienzo. Si el Glasgow baja a 8 o menos, o no puede respirar bien, hay que intubar.'],
                ['girar', 'Girarle solo la cabeza hacia un lado', 0, 'Le tuerces el cuello. Si hay que girarlo, se gira todo el cuerpo en bloque.'],
                ['intubar', 'Inducir e intubar de inmediato', 0, 'Está en choque y la inducción puede causarle un paro. Con la vía aérea abierta, primero mejora la presión.']
            ]
        },
        {
            id: 'aposito', t: 'B: herida que silba', vista: 'torax', tool: 'gasas', puntos: 0, dentro: 1, pide: '¿Cómo la cubres?',
            guia: 'Hay una herida en el tórax izquierdo que silba cuando respira: el aire entra por ahí y el pulmón se colapsa.',
            ops: [
                ['tres', 'Apósito que no deje pasar aire, fijo por tres lados', 1, 'Al inspirar se pega y tapa; al espirar deja salir el aire. Un sello con válvula hace lo mismo. Vigílalo.'],
                ['cuatro', 'Apósito sellado por los cuatro lados', 0, 'El aire que escapa del pulmón queda atrapado y puede causar un neumotórax a tensión.'],
                ['meter', 'Meter gasas dentro de la herida', 0, 'No sella y puede quedar material dentro del tórax. Se cubre por fuera.']
            ]
        },
        {
            id: 'tension', t: 'B: empeora de repente', vista: 'torax', tool: 'manos', puntos: 0, dentro: 1, pide: 'Bajan la presión y la saturación. ¿Qué haces?',
            guia: 'Un coágulo pegó el borde libre del apósito. Respira más rápido y se le marcan las venas del cuello.',
            ops: [
                ['levantar', 'Levantar un borde del apósito para que salga el aire', 1, 'Era un neumotórax a tensión. Si no mejora, retira el apósito o descomprime con aguja o con el dedo. Luego va el tubo de tórax.'],
                ['reforzar', 'Reforzar el apósito con más cinta', 0, 'Así atrapas más aire. El apósito es la causa.'],
                ['radio', 'Pedir una radiografía para confirmar', 0, 'Es un diagnóstico clínico. Esperar la imagen puede costarle la vida.']
            ]
        },
        {
            id: 'accesos', t: 'C: accesos venosos', vista: 'brazos', tool: 'venas', puntos: 0, pide: '¿Qué acceso prefieres?',
            guia: 'Respira mejor. Sigue frío y sudoroso, con pulso débil: está en choque.',
            ops: [
                ['dos', 'Dos catéteres gruesos (14 o 16), uno en cada brazo', 1, 'Cortos y gruesos: pasan más rápido. Toma muestras para lactato, hemoglobina, coagulación y pruebas cruzadas.'],
                ['delgado', 'Un catéter 22 en la mano', 0, 'Es muy delgado para reponer sangre con rapidez.'],
                ['pierna', 'Una vena de la pierna herida', 0, 'Esa pierna tiene un torniquete. Usa los brazos.']
            ]
        },
        {
            id: 'sangre', t: 'C: reponer', vista: 'brazos', tool: 'venas', puntos: 0, pide: '¿Qué le pasas y hasta dónde?',
            guia: 'Todavía puede tener un sangrado interno. Subir demasiado la presión lo aumenta.',
            ops: [
                ['meta', 'Pedir sangre ya y buscar una sistólica de 80 a 90', 1, 'Mientras llega, solución salina en poca cantidad. Si hubiera trauma de cráneo grave, la meta es otra: presión media de 80 o más.'],
                ['litros', 'Solución salina hasta llegar a 120', 0, 'Diluye la sangre, la enfría y aumenta el sangrado que no has controlado.'],
                ['dextrosa', 'Dextrosa al 5 %', 0, 'No repone volumen y es peligrosa si hay lesión cerebral.']
            ]
        },
        {
            id: 'tranexamico', t: 'C: ácido tranexámico', vista: 'brazos', tool: 'venas', puntos: 0, pide: '¿Cuándo y cuánto?',
            guia: 'Sangra mucho y el accidente fue hace menos de una hora.',
            ops: [
                ['ahora', '1 g por la vena en 10 minutos, ya', 1, 'Lo antes posible y siempre dentro de las primeras 3 horas. Sigue 1 g en infusión durante 8 horas.'],
                ['examenes', 'Esperar los exámenes de coagulación', 0, 'No se esperan resultados: cada minuto cuenta.'],
                ['manana', '1 g si sigue sangrando después de 4 horas', 0, 'Pasadas 3 horas ya no se recomienda.']
            ]
        },
        {
            id: 'faja', t: 'C: pelvis', vista: 'pelvis', tool: 'faja', dentro: 1, pide: '¿A qué altura va la faja?',
            guia: 'Le duele la pelvis y se siente inestable. Ahí puede perder mucha sangre sin que se vea.',
            ops: [
                ['trocanteres', 'En los trocánteres mayores', 1, 'Junta los huesos y reduce el sangrado. Sin faja, sirve una sábana bien apretada a esa misma altura.'],
                ['crestas', 'En las crestas ilíacas', 0, 'Es el error más común: ahí no cierra bien la pelvis. Va más abajo.'],
                ['cintura', 'En la cintura', 0, 'No toca la pelvis y estorba para revisar el abdomen.']
            ]
        },
        {
            id: 'eco', t: 'C: ecografía FAST', vista: 'eco', tool: 'ecografo', puntos: 0, pide: '¿Qué ves entre el bazo y el riñón izquierdo?',
            guia: 'La presión solo se sostiene con la sangre que le pasas. Buscas sangre en el abdomen, el pericardio y el tórax.',
            ops: [
                ['liquido', 'Una franja negra: líquido libre', 1, 'En este contexto es sangre: necesita cirugía. No lo lleves a tomografía si está inestable.'],
                ['normal', 'Los órganos se tocan: es normal', 0, 'Mira de nuevo: una franja negra separa los dos órganos.'],
                ['vejiga', 'La vejiga llena', 0, 'La vejiga se ve en la pelvis. Aquí estás en el flanco izquierdo.']
            ]
        },
        {
            id: 'glasgow', t: 'D: estado neurológico', vista: 'cara', tool: 'linterna', puntos: 0, pide: 'Abre los ojos cuando le hablas, está confundido y obedece órdenes. ¿Cuál es su Glasgow?',
            guia: 'Las pupilas son iguales y se cierran con la luz. Mueve las cuatro extremidades.',
            ops: [
                ['trece', '13', 1, 'Ojos 3, verbal 4 y motor 6. Repítelo: el choque y la hipoxia también lo bajan. Mide la glucosa.'],
                ['quince', '15', 0, 'Para 15 tendría que abrir los ojos solo y estar orientado.'],
                ['nueve', '9', 0, 'Obedece órdenes: eso ya vale 6. Suma ojos 3 y verbal 4.']
            ]
        },
        {
            id: 'exponer', t: 'E: exposición', vista: 'general', tool: 'tijeras', puntos: 0, pide: '¿Cómo lo revisas?',
            guia: 'Falta ver la espalda. Ya está perdiendo calor.',
            ops: [
                ['bloque', 'Quitar la ropa, girarlo en bloque y abrigarlo', 1, 'Revisa espalda, axilas y pliegues. Luego mantas y líquidos tibios: el frío empeora el sangrado.'],
                ['sinropa', 'Dejarlo descubierto para vigilarlo', 0, 'La hipotermia altera la coagulación. Revisa rápido y abrígalo.'],
                ['vestido', 'Revisar solo donde le duele', 0, 'Así se pasan por alto heridas en la espalda, las axilas o el periné.']
            ]
        },
        {
            id: 'remitir', t: 'Remitir', vista: 'general', pide: 'En tu hospital no hay cirujano. ¿Qué haces?',
            guia: 'Tiene sangre en el abdomen y la pelvis inestable. Necesita cirugía.',
            ops: [
                ['ya2', 'Llamar y trasladarlo ya al centro de trauma', 1, 'Informa en el mismo orden, xABCDE: hora del torniquete, vía aérea, tórax, sangre y tranexámico, Glasgow y temperatura.'],
                ['estudios', 'Completar primero radiografías y exámenes', 0, 'Lo que no cambia tu conducta solo retrasa la cirugía.'],
                ['aflojar', 'Aflojar el torniquete antes de salir', 0, 'Volvería a sangrar. Lo retira el equipo que puede operarlo.']
            ]
        }
    ],
    despues: [
        'Si empeora, vuelve a empezar por la x.',
        'No aflojes el torniquete. La hora en que lo pusiste debe viajar con el paciente.',
        'Si recibe mucha sangre, vigila el calcio ionizado y corrígelo.',
        'Cuando esté más estable, pon el tubo de tórax.',
        'Si el Glasgow baja a 8 o menos, asegura la vía aérea y mantén la presión media en 80 o más.',
        'La revisión de cabeza a pies se hace después, cuando ya nada amenace su vida.'
    ],

    /* Paciente: sangre perdida en mL. El sangrado baja con la presión, el torniquete y la faja. */
    inicio: () => ({ sangre: 900, pas: 80, ox: 86, fr: 32, colapso: .55, apretado: 0 }),
    vitales(e) {
        const pas = Math.round(e.pas), fc = Math.round(Math.min(150, 72 + (122 - e.pas) * 1.45));
        return { fc, pas, pad: Math.round(pas * .58), spo2: Math.round(e.ox), fr: Math.round(e.fr), extra: ['Sangre', `${Math.round(e.sangre / 10) * 10} mL`, true] };
    },
    tiempo(e, dt, va) {
        const listo = (id) => simHecho(e, id), tension = listo('aposito') && !listo('tension');
        va('apretado', tension ? 1 : 0, 3);
        va('pas', Math.max(48, listo('sangre') ? 88 : 116 - e.sangre * .037) - 16 * e.apretado, .15);
        va('ox', tension ? 85 : listo('tension') ? 96 : listo('succion') ? 91 : listo('mandibula') ? 88 : 86, .4);
        va('fr', tension ? 38 : listo('tension') ? 24 : 32, .4);
        va('colapso', tension ? .8 : listo('tension') ? .22 : listo('aposito') ? .4 : .55, 5);
        if (e.fin) return;
        const ritmo = listo('faja') ? .3 : listo('torniquete') ? 1.2 : listo('presion') ? 4 : 8;
        e.sangre = Math.min(e.modo === 'guiado' ? 1500 : 9999, e.sangre + ritmo * dt * (e.leyendo ? 0 : 1));
        if (e.sangre >= 2300) e.fin = 'paro';
    },
    alFallar(e) {
        e.sangre = Math.min(e.modo === 'guiado' ? 1500 : 9999, e.sangre + 90);
        if (e.sangre >= 2300) e.fin = 'paro';
    },
    alUsar: (e) => simHecho(e, 'tension') ? 'Entra aire en los dos lados, algo menos en el izquierdo. Los ruidos del corazón se oyen bien.' : 'Entra mucho menos aire en el lado izquierdo del tórax.'
};

const SIM_SUTURA = {
    id: 'sutura',
    titulo: 'Sutura de una herida',
    caso: 'Persona de 22 años y 60 kg, sin alergias ni enfermedades. Hace 3 horas se cortó el antebrazo derecho al caer sobre una ventana rota, en un patio con tierra. La herida mide 5 cm, está abierta y todavía sangra un poco.',
    aviso: SIM_TORAX.aviso,
    exito: 'La herida quedó bien cerrada',
    despuesT: 'Al salir de urgencias',
    fuentes: [
        ['AAFP 2017: reparación de heridas', 'https://www.aafp.org/pubs/afp/issues/2017/0515/p628.html'],
        ['Manual MSD: laceraciones', 'https://www.msdmanuals.com/professional/injuries-poisoning/lacerations-and-abrasions/lacerations'],
        ['Manual MSD: limpiar, irrigar y cubrir', 'https://www.msdmanuals.com/professional/injuries-poisoning/how-to-care-for-wounds-and-lacerations/how-to-cleanse-irrigate-debride-and-dress-wounds'],
        ['Manual MSD: puntos simples', 'https://www.msdmanuals.com/professional/injuries-poisoning/how-to-care-for-wounds-and-lacerations/how-to-repair-a-laceration-with-simple-interrupted-sutures'],
        ['Ficha técnica de la lidocaína', 'https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=6899113c-dee4-4227-9f68-475fcce6b91e'],
        ['Examen de los nervios de la mano (2021)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8077990/'],
        ['CDC 2026: tétanos en heridas', 'https://www.cdc.gov/tetanus/hcp/clinical-guidance/index.html']
    ],
    herramientas: [
        { id: 'gasas', t: 'Gasas', i: 'fa-bandage', no: 'Cubrir ahora deja sin resolver lo que sigue.' },
        { id: 'tacto', t: 'Hisopo', i: 'fa-hand-pointer', no: 'La sensibilidad se prueba antes de anestesiar. Ahora sigue otra cosa.' },
        { id: 'rayos', t: 'Rayos X', i: 'fa-x-ray', no: 'La radiografía se pide después del examen y antes de cerrar, para buscar vidrios.' },
        { id: 'anestesia', t: 'Anestesia', i: 'fa-syringe', no: 'La anestesia va después de probar los nervios y antes de lavar a fondo.' },
        { id: 'lavado', t: 'Lavado', i: 'fa-shower', no: 'El lavado a presión va cuando ya no sangra ni le duele, y antes de cerrar.' },
        { id: 'pinza', t: 'Pinza', i: 'fa-magnifying-glass', no: 'La exploración del fondo se hace con la herida anestesiada y lavada.' },
        { id: 'porta', t: 'Portaagujas', i: 'fa-circle-nodes', no: 'Aún no se puede suturar, o ya terminaste los puntos.' },
        { id: 'vacuna', t: 'Vacuna', i: 'fa-shield-virus', no: 'El tétanos se decide al final, con la herida ya resuelta.' }
    ],
    pasos: [
        {
            id: 'comprimir', t: 'Detener el sangrado', vista: 'general', tool: 'gasas', puntos: 0, pide: '¿Cómo detienes el sangrado?',
            guia: 'Sale sangre oscura y continua, sin chorro. La mano está rosada.',
            ops: [
                ['presion', 'Presión directa con gasa y el brazo en alto', 1, 'Es lo primero. Sin sangre se ve el fondo de la herida y se puede examinar bien.'],
                ['pinzar', 'Pinzar los vasos del fondo', 0, 'Puedes dañar un nervio que va al lado del vaso. Primero, presión directa.'],
                ['cerrar', 'Suturar ya para que deje de sangrar', 0, 'Cerrarías sin revisar nervios, tendones ni vidrios, y sin lavar.']
            ]
        },
        {
            id: 'antes', t: 'Antes de anestesiar', vista: 'mano', pide: '¿Qué revisas antes de poner anestesia?',
            guia: 'Dejó de sangrar. La herida queda cerca de nervios, tendones y arterias que van a la mano.',
            ops: [
                ['distal', 'Sensibilidad, movimiento y circulación de la mano', 1, 'Con anestesia ya no puedes saber si hay un nervio lesionado. Compara con la otra mano y anótalo.'],
                ['nada', 'Nada: primero se quita el dolor', 0, 'Después de anestesiar, una mano dormida puede ser un nervio cortado y no lo sabrías.'],
                ['solopulso', 'Solo el pulso', 0, 'El pulso no descarta una lesión de nervio o de tendón.']
            ]
        },
        {
            id: 'nervio', t: 'Nervio mediano', vista: 'mano', tool: 'tacto', pide: '¿Dónde pruebas el nervio mediano?',
            guia: 'La herida está en el centro del antebrazo, por donde pasa el mediano.',
            ops: [
                ['indice', 'En la yema del índice', 1, 'Siente igual que en la otra mano. El cubital se prueba en el meñique y el radial en el dorso, entre el pulgar y el índice.'],
                ['menique', 'En la yema del meñique', 0, 'Ese es el nervio cubital.'],
                ['dorso', 'En el dorso, entre el pulgar y el índice', 0, 'Ese es el nervio radial.']
            ]
        },
        {
            id: 'tendon', t: 'Tendones', vista: 'mano', pide: '¿Cómo buscas una lesión de tendón?',
            guia: 'Un tendón cortado a medias puede verse normal con la mano quieta.',
            ops: [
                ['resistencia', 'Doblar cada dedo y la muñeca contra resistencia', 1, 'Tiene fuerza completa y no le duele. Más adelante mirarás el fondo mientras mueve los dedos.'],
                ['reposo', 'Mirar la mano en reposo', 0, 'Solo cambia cuando el tendón está cortado del todo. Una lesión parcial se te escapa.'],
                ['preguntar', 'Preguntarle si puede mover la mano', 0, 'No basta: hay que probar cada dedo, porque otro tendón puede compensar.']
            ]
        },
        {
            id: 'placa', t: 'Radiografía', vista: 'radio', tool: 'rayos', puntos: 0, pide: '¿Qué ves?',
            guia: 'Se cortó con vidrio. El vidrio casi siempre se ve en una radiografía simple, aunque mida cerca de 1 mm.',
            ops: [
                ['vidrio', 'Un fragmento de vidrio en la herida', 1, 'Hay que sacarlo antes de cerrar. La madera y el plástico casi nunca se ven: para eso sirve la ecografía.'],
                ['fractura', 'Una fractura del radio', 0, 'Los bordes del radio y del cúbito están completos. Mira los tejidos blandos.'],
                ['normal', 'Nada: es normal', 0, 'Mira de nuevo: hay una mancha blanca y angulosa que no es hueso.']
            ]
        },
        {
            id: 'dosis', t: 'Dosis de anestesia', vista: 'herida', tool: 'anestesia', puntos: 0, pide: 'Tienes lidocaína al 2 % sin epinefrina. Pesa 60 kg. ¿Cuál es el máximo?',
            guia: 'Sin epinefrina, el tope es 4,5 mg/kg y nunca más de 300 mg. Al 2 % hay 20 mg en cada mL.',
            ops: [
                ['trece', '13 mL', 1, '60 × 4,5 = 270 mg, y 270 ÷ 20 = 13,5 mL. Es el tope, no la meta: usa lo mínimo que la duerma.'],
                ['veintisiete', '27 mL', 0, 'Ese sería el tope si fuera al 1 %. Al 2 % serían 540 mg: el doble, con riesgo de convulsiones y arritmias.'],
                ['veintiuno', '21 mL', 0, 'Son 420 mg, es decir, 7 mg/kg. Ese tope es solo con epinefrina.']
            ]
        },
        {
            id: 'infiltrar', t: 'Infiltrar', vista: 'herida', tool: 'anestesia', puntos: 0, pide: '¿Cómo la inyectas para que duela menos?',
            guia: 'Vas a dormir todo el contorno de la herida.',
            ops: [
                ['borde', 'Por dentro del borde de la herida, lento y con aguja fina', 1, 'Aspira antes de cada inyección. También ayuda que esté tibia. Avanza siempre desde una zona ya dormida.'],
                ['piel', 'A través de la piel sana, rápido', 0, 'Duele más: atraviesa piel sin dormir y distiende el tejido de golpe.'],
                ['chorro', 'Echarla sobre la herida', 0, 'La lidocaína inyectable no duerme bien así. Para uso tópico hay preparaciones especiales.']
            ]
        },
        {
            id: 'lavar', t: 'Lavar', vista: 'herida', tool: 'lavado', puntos: 0, pide: '¿Con qué lavas la herida?',
            guia: 'Ya no le duele. Se ve tierra en el fondo.',
            ops: [
                ['presion2', '250 a 500 mL a presión, con solución salina o agua potable', 1, 'Son 50 a 100 mL por cada centímetro. Con jeringa de 35 mL y catéter 18 o 19. El agua potable no aumenta las infecciones.'],
                ['yodo', 'Yodopovidona dentro de la herida', 0, 'Daña el tejido y retrasa la cicatrización. El antiséptico va solo en la piel de alrededor.'],
                ['gasita', 'Una gasa húmeda y 20 mL de solución salina', 0, 'Es muy poco para 5 cm con tierra. Lo que limpia es el volumen a presión.']
            ]
        },
        {
            id: 'explorar', t: 'Explorar el fondo', vista: 'fondo', tool: 'pinza', puntos: 0, pide: '¿Qué haces ahora?',
            guia: 'Con el fondo limpio se ve el vidrio. Debajo brilla un tendón.',
            ops: [
                ['sacar', 'Sacar el vidrio con pinza y mirar el tendón mientras mueve los dedos', 1, 'Salió completo y el tendón está entero en todo su recorrido. Si no estuviera seguro, repite la radiografía.'],
                ['dedo', 'Buscar más vidrios con el dedo', 0, 'Te puedes cortar. Usa la punta de una pinza y buena luz.'],
                ['dejar', 'Dejarlo si no molesta', 0, 'Un cuerpo extraño favorece la infección, el dolor y la mala cicatrización.']
            ]
        },
        {
            id: 'hilo', t: 'Escoger el hilo', vista: 'herida', pide: '¿Con qué hilo coses la piel del antebrazo?',
            guia: 'Son menos de 18 horas y la herida está limpia: se puede cerrar hoy.',
            ops: [
                ['cuatro', 'Nailon 4-0', 1, 'No se absorbe y sostiene bien en el antebrazo. También sirve 5-0.'],
                ['seis', 'Nailon 6-0', 0, 'Es muy fino para el antebrazo. Se usa en la cara.'],
                ['tres', 'Seda 3-0', 0, 'La seda irrita más el tejido, y 3-0 se deja para piel gruesa, como la espalda o la planta.']
            ]
        },
        {
            id: 'primero', t: 'Primer punto', vista: 'herida', tool: 'porta', pide: '¿Dónde pones el primer punto?',
            guia: 'La aguja se toma con la punta del portaagujas, cerca de donde termina su tercio posterior.',
            ops: [
                ['mitad', 'En la mitad de la herida', 1, 'Así los bordes quedan alineados. Los demás van en la mitad de cada espacio que quede abierto.'],
                ['punta', 'En un extremo', 0, 'Si empiezas por una punta, los bordes se corren y sobra piel en la otra.'],
                ['lejos', 'A 3 cm del borde', 0, 'Queda demasiado lejos: arruga la piel y no junta los bordes.']
            ]
        },
        {
            id: 'aguja', t: 'Paso de la aguja', vista: 'corte', tool: 'porta', puntos: 0, pide: '¿Cómo entra la aguja?',
            guia: 'Este es un corte de la piel. Los bordes deben quedar un poco levantados hacia afuera.',
            ops: [
                ['noventa', 'A 90 grados, honda y a igual distancia en los dos lados', 1, 'Gira la muñeca y sigue la curva de la aguja. Debe ir más honda que su distancia al borde: así los bordes se levantan.'],
                ['acostada', 'Acostada, apenas bajo la piel', 0, 'Los bordes se hunden hacia adentro y queda un espacio vacío debajo.'],
                ['desigual', 'Honda en un lado y superficial en el otro', 0, 'Un borde queda más alto que el otro y la cicatriz se nota.']
            ]
        },
        {
            id: 'nudo', t: 'El nudo', vista: 'fondo', tool: 'porta', puntos: 0, pide: '¿Cuánto lo aprietas?',
            guia: 'La primera vuelta es doble para que no se afloje. Después van otras tres sencillas, alternando el sentido.',
            ops: [
                ['juntar', 'Solo hasta que los bordes se toquen', 1, 'La piel se hincha después. Deja el nudo a un lado de la herida y los cabos de cerca de 1 cm.'],
                ['blanca', 'Hasta que la piel se ponga blanca', 0, 'Blanca es sin sangre: el borde se puede necrosar y quedan marcas.'],
                ['flojo', 'Flojo, con una sola vuelta', 0, 'Se suelta y la herida se abre. Son unas cuatro vueltas en total.']
            ]
        },
        {
            id: 'resto', t: 'Los demás puntos', vista: 'herida', tool: 'porta', puntos: 0, pide: '¿Qué separación dejas entre los puntos?',
            guia: 'Falta cerrar los dos lados del primer punto.',
            ops: [
                ['igual', 'La misma que hay del punto al borde', 1, 'Si entras a 7 mm del borde, cada 7 mm va un punto. Termina cuando ya no queden espacios abiertos.'],
                ['separados', '2 cm entre cada uno', 0, 'Quedan espacios abiertos y demasiada tensión en cada punto.'],
                ['juntos', '2 mm entre cada uno', 0, 'Tantos puntos dejan más material extraño y quitan irrigación al borde.']
            ]
        },
        {
            id: 'tetanos', t: 'Tétanos', vista: 'hombro', tool: 'vacuna', puntos: 0, pide: 'Tiene el esquema completo y la última dosis fue hace 7 años. ¿Qué necesita?',
            guia: 'La herida tuvo tierra: cuenta como sucia. En las sucias el límite es de 5 años; en las limpias y pequeñas, de 10.',
            ops: [
                ['refuerzo', 'Solo un refuerzo de la vacuna', 1, 'Pasaron más de 5 años y la herida es sucia. Si no supiera sus dosis o le faltaran, también iría inmunoglobulina, 250 UI.'],
                ['nada2', 'Nada: aún no pasan 10 años', 0, 'Diez años es para heridas limpias y pequeñas. Esta tuvo tierra.'],
                ['suero', 'Vacuna e inmunoglobulina', 0, 'Con el esquema completo no necesita inmunoglobulina, salvo VIH o inmunodeficiencia grave.']
            ]
        },
        {
            id: 'cubrir', t: 'Cubrir y dar salida', vista: 'herida', tool: 'gasas', puntos: 0, pide: '¿Cómo la mandas a casa?',
            guia: 'La herida cierra bien y la mano sigue rosada, con fuerza y sensibilidad.',
            ops: [
                ['control', 'Apósito que no se pegue, control en 2 días y retirar puntos entre 7 y 10', 1, 'La herida cura mejor húmeda. Algunas guías dejan los puntos del brazo hasta 14 días: decide según cómo la veas.'],
                ['antibiotico', 'Apósito y antibiótico oral para todos', 0, 'En una herida simple, sin mordedura, el antibiótico preventivo no reduce las infecciones.'],
                ['tresdias', 'Apósito y retirar los puntos a los 3 días', 0, 'Es muy pronto y se puede abrir. De 3 a 5 días es para la cara.']
            ]
        }
    ],
    despues: [
        'Volver si hay más dolor, enrojecimiento, pus, fiebre o rayas rojas que suben por el brazo.',
        'Volver si se le duerme la mano o pierde fuerza.',
        'Mantener el apósito seco y en su sitio hasta el control de los 2 días.',
        'Remite si hay lesión de tendón, nervio, arteria o hueso, o si la herida entra en una articulación.',
        'Una herida infectada no se cierra: se lava, se deja abierta y se revisa entre el día 3 y el 5.'
    ],

    /* Paciente estable: lo que cambia es el dolor, de 0 a 10. Aquí no hay paro; los errores solo bajan la nota. */
    inicio: () => ({ dolor: 6 }),
    vitales(e) {
        const d = Math.round(e.dolor);
        return { fc: Math.round(74 + 4 * e.dolor), pas: Math.round(116 + 2 * e.dolor), pad: Math.round(72 + e.dolor), spo2: 98, fr: Math.round(15 + e.dolor / 2), extra: ['Dolor', `${d}/10`, d > 6] };
    },
    tiempo(e, dt, va) {
        va('dolor', simHecho(e, 'infiltrar') ? 0 : simHecho(e, 'comprimir') ? 4 : 6, .6);
    },
    alFallar(e) { e.dolor = Math.min(10, e.dolor + (simHecho(e, 'infiltrar') ? 1 : 2)); }
};

const SIM_INFARTO = {
    id: 'infarto',
    titulo: 'Infarto sin hemodinamia',
    caso: 'Hombre de 61 años y 72 kg, con hipertensión controlada. Hace 2 horas empezó un dolor opresivo en el centro del pecho, con sudor y náuseas. Estás en un hospital rural. El centro con cateterismo queda a 3 horas por carretera. Ya tiene monitor y un acceso venoso, y el desfibrilador está al lado.',
    aviso: SIM_TORAX.aviso,
    exito: 'La arteria se abrió y va en camino al cateterismo',
    fracaso: 'El paciente entró en paro',
    despuesT: 'En el traslado y las horas que siguen',
    paro: 'El músculo pasó demasiado tiempo sin sangre. Toma el electrocardiograma de una vez, decide la trombólisis pronto y descarga enseguida si fibrila.',
    fuentes: [
        ['ESC 2023: síndromes coronarios agudos', 'https://doi.org/10.1093/eurheartj/ehad191'],
        ['Manual MSD: infarto agudo de miocardio', 'https://www.msdmanuals.com/professional/cardiovascular-disorders/coronary-artery-disease/acute-myocardial-infarction-mi'],
        ['Manual MSD: reperfusión y contraindicaciones', 'https://www.msdmanuals.com/professional/cardiovascular-disorders/coronary-artery-disease/revascularization-for-acute-coronary-syndromes'],
        ['Manual MSD: complicaciones del infarto', 'https://www.msdmanuals.com/professional/cardiovascular-disorders/coronary-artery-disease/complications-of-acute-coronary-syndromes'],
        ['Ficha técnica de la tenecteplasa', 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=739a3c53-caf6-40d6-a6af-84ce733a948b'],
        ['Ficha técnica de la enoxaparina', 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=de6fb917-a94a-41ea-9d7d-937d4080ffcd'],
        ['Posición de los electrodos (2008)', 'https://doi.org/10.1111/j.1742-1241.2007.01390..x'],
        ['V1 y V2 mal puestos (2012)', 'https://doi.org/10.1016/j.jemermed.2012.01.022']
    ],
    herramientas: [
        { id: 'examinar', t: 'Examinar', i: 'fa-stethoscope', libre: 1 },
        { id: 'electro', t: 'Electro', i: 'fa-file-waveform', no: 'Ahora no hace falta otro trazado. Piensa en el paso que sigue.' },
        { id: 'aspirina', t: 'Aspirina', i: 'fa-tablets', no: 'La aspirina va apenas reconoces el infarto, y solo una vez en dosis de carga.' },
        { id: 'suero', t: 'Suero', i: 'fa-droplet', no: 'El suero es para la presión baja por el ventrículo derecho. Ahora sigue otra cosa.' },
        { id: 'tnk', t: 'Trombolítico', i: 'fa-syringe', no: 'El trombolítico se pasa una sola vez, después de descartar contraindicaciones.' },
        { id: 'anti', t: 'Refuerzo', i: 'fa-prescription-bottle-medical', no: 'El clopidogrel y la enoxaparina acompañan al trombolítico. Ahora sigue otra cosa.' },
        { id: 'choque', t: 'Descarga', i: 'fa-bolt', no: 'Este ritmo no necesita una descarga.' }
    ],
    pasos: [
        {
            id: 'primero', t: 'Los primeros 10 minutos', vista: 'general', pide: '¿Qué haces primero?',
            guia: 'Está pálido y suda. Habla con frases completas.',
            ops: [
                ['ecg', 'Electrocardiograma de 12 derivaciones ya', 1, 'Debe estar tomado e interpretado en los primeros 10 minutos. De él depende todo lo demás.'],
                ['troponina', 'Pedir troponina y esperar el resultado', 0, 'Puede salir normal al comienzo. Si el ST está elevado, el tratamiento no espera a la troponina.'],
                ['nitro', 'Nitroglicerina para quitarle el dolor', 0, 'Todavía no sabes si le hace daño. Primero mira el electrocardiograma.']
            ]
        },
        {
            id: 'electrodos', t: 'Poner los electrodos', vista: 'pecho', tool: 'electro', dentro: 1, pide: '¿Dónde va V1?',
            guia: 'Cuenta los espacios desde el ángulo del esternón, que queda a la altura de la 2.ª costilla. Las costillas se ven a través de la piel.',
            ops: [
                ['cuarto', '4.º espacio, borde derecho del esternón', 1, 'V2 va enfrente, al lado izquierdo. V4 va en el 5.º espacio, línea medioclavicular; V3 entre V2 y V4; V5 y V6 a la altura de V4.'],
                ['segundo', '2.º espacio, borde derecho del esternón', 0, 'Es el error más común. Muy arriba, V1 y V2 pueden mostrar ondas QS o T invertidas que no son reales.'],
                ['medio', '4.º espacio, línea medioclavicular derecha', 0, 'V1 va pegado al esternón. Moverlo cambia el trazado y te puede engañar.']
            ]
        },
        {
            id: 'leer', t: 'Leer el trazado', vista: 'papel', pide: '¿Qué muestra?',
            guia: 'Busca dónde sube el ST y dónde baja. Cada cuadro pequeño es 1 mm. Hay elevación si sube 1 mm o más en dos derivaciones vecinas; en V2 y V3 se exige más.',
            ops: [
                ['inferior', 'Infarto de la cara inferior', 1, 'El ST sube en II, III y aVF, y baja en I y aVL como espejo. Además, sube más en III que en II.'],
                ['anterior', 'Infarto de la cara anterior', 0, 'La cara anterior se ve en V1 a V4. Aquí el ST sube en II, III y aVF.'],
                ['normal', 'Sin elevación del ST', 0, 'Mira III y aVF: el ST sale varios milímetros por encima de la línea de base.']
            ]
        },
        {
            id: 'derecho', t: 'Falta una derivación', vista: 'derecha', tool: 'electro', dentro: 1, pide: 'Es un infarto inferior. ¿Dónde pones un electrodo más?',
            guia: 'En todo infarto inferior hay que saber si también sufre el ventrículo derecho.',
            ops: [
                ['v4r', '5.º espacio, línea medioclavicular derecha', 1, 'Es V4R: el mismo lugar de V4, pero al lado derecho. Es la que mejor muestra el ventrículo derecho.'],
                ['arriba', '2.º espacio derecho, línea medioclavicular', 0, 'Ahí no queda sobre el ventrículo derecho. Usa el mismo nivel de V4.'],
                ['axila', '5.º espacio derecho, línea axilar media', 0, 'Quedaría como V6R. La más sensible es V4R, en la línea medioclavicular.']
            ]
        },
        {
            id: 'evitar', t: 'Leer V4R', vista: 'papelv4r', pide: 'V4R está abajo a la izquierda. ¿Qué haces con lo que muestra?',
            guia: 'La presión está baja, tiene dolor y satura 95 % sin oxígeno. Mira el ST en V4R.',
            ops: [
                ['nada', 'No darle nitroglicerina', 1, 'El ST sube en V4R: sufre el ventrículo derecho, que depende de la sangre que le llega. Los nitratos y los diuréticos le quitan esa sangre. Tampoco necesita oxígeno: se pone si satura menos de 90 %.'],
                ['nitro', 'Nitroglicerina 0,4 mg sublingual', 0, 'La presión se le cae. Con infarto del ventrículo derecho o presión baja, los nitratos están contraindicados.'],
                ['furo', 'Furosemida intravenosa', 0, 'Le quita volumen a un ventrículo derecho que lo necesita. La presión baja más.'],
                ['oxigeno', 'Oxígeno a flujo alto', 0, 'Satura 95 %. El oxígeno no le ayuda si satura 90 % o más.']
            ]
        },
        {
            id: 'arteria', t: 'La arteria tapada', vista: 'corazon', pide: '¿Cuál arteria está tapada?',
            guia: 'Este es su corazón, visto de frente y desde abajo. Une lo que viste: cara inferior y ventrículo derecho.',
            ops: [
                ['derecha', 'Coronaria derecha, cerca de su origen', 1, 'Riega el ventrículo derecho y casi siempre la cara inferior. El trombo cierra el paso y el músculo se oscurece.'],
                ['descendente', 'Descendente anterior', 0, 'Riega la cara anterior. El trazado mostraría elevación en V1 a V4.'],
                ['circunfleja', 'Circunfleja', 0, 'Riega la cara lateral y a veces la inferior, pero no el ventrículo derecho.']
            ]
        },
        {
            id: 'aspirina', t: 'El primer medicamento', vista: 'cabeza', tool: 'aspirina', puntos: 0, pide: '¿Cómo le das la aspirina?',
            guia: 'No es alérgico y no sangra.',
            ops: [
                ['masticada', '300 mg, masticada', 1, 'La carga es de 150 a 300 mg. Masticarla hace que actúe más rápido. Después sigue con 75 a 100 mg al día.'],
                ['cubierta', '100 mg con cubierta entérica', 0, 'Es poca dosis y la cubierta retrasa el efecto.'],
                ['despues', 'Esperar a que salga la troponina', 0, 'La aspirina va apenas reconoces el infarto.']
            ]
        },
        {
            id: 'suero', t: 'Subir la presión', vista: 'vena', tool: 'suero', puntos: 0, pide: '¿Cómo tratas la presión baja?',
            guia: 'Los pulmones suenan limpios. El ventrículo derecho bombea poco.',
            ops: [
                ['salina', 'Solución salina en bolos, revisando los pulmones', 1, 'Con más volumen, el ventrículo derecho llena mejor al izquierdo. Suelen bastar 1 a 2 L en total. Pasarse también hace daño.'],
                ['dobuta', 'Dobutamina de entrada', 0, 'Puede ayudar si el volumen no alcanza. Primero prueba con solución salina.'],
                ['restringe', 'No pasarle líquidos porque es un infarto', 0, 'Eso vale si hay congestión pulmonar. Aquí los pulmones están limpios y el problema es el ventrículo derecho.']
            ]
        },
        {
            id: 'decidir', t: 'Abrir la arteria', vista: 'general', pide: '¿Cómo la abres?',
            guia: 'Lleva algo más de 2 horas de dolor. El cateterismo está a 3 horas.',
            ops: [
                ['lisis', 'Trombólisis aquí y pedir ya el traslado', 1, 'El cateterismo tardaría más de 120 minutos y lleva menos de 12 horas de dolor: la trombólisis va aquí. El bolo debe entrar en los 10 minutos que siguen al diagnóstico.'],
                ['viaje', 'Remitirlo ahora para cateterismo, sin trombólisis', 0, 'Serían 3 horas más con la arteria tapada. Eso se elige si llega en menos de 120 minutos o si no puede recibir trombólisis.'],
                ['tropo', 'Esperar la troponina para confirmar', 0, 'El trazado y el dolor ya hacen el diagnóstico. Cada minuto se pierde músculo.']
            ]
        },
        {
            id: 'contra', t: 'Antes de pasarla', vista: 'cabeza', pide: '¿Cuál de estos datos la prohibiría?',
            guia: 'Pregunta por sangrados, golpes, cirugías, tumores y ataques cerebrales. Mira también si el dolor va a la espalda o si la presión cambia entre los brazos.',
            ops: [
                ['cerebro', 'Una hemorragia cerebral hace 5 años', 1, 'La prohíbe sin importar cuándo fue. También: ACV isquémico en los últimos 3 meses, golpe en la cabeza en 3 meses, cirugía de cerebro o columna en 2 meses, tumor o malformación cerebral, sangrado activo, sospecha de disección aórtica y presión sobre 180/110 que no baja. Este paciente lo niega todo.'],
                ['hta', 'La hipertensión que ya tiene controlada', 0, 'Controlada no la prohíbe. Preocupa si pasa de 180/110.'],
                ['edad', 'Tener 61 años', 0, 'La edad no la prohíbe. Después de los 75 se baja la dosis.']
            ]
        },
        {
            id: 'tnk', t: 'Pasar la tenecteplasa', vista: 'arteria', tool: 'tnk', puntos: 0, pide: 'Pesa 72 kg. ¿Cuánto le pasas?',
            guia: 'Va por peso: menos de 60 kg, 30 mg; de 60 a 69, 35 mg; de 70 a 79, 40 mg; de 80 a 89, 45 mg; 90 o más, 50 mg.',
            ops: [
                ['cuarenta', '40 mg en un solo bolo', 1, 'Son 8 mL en 5 segundos. Lava antes y después la línea con solución salina: no se mezcla con dextrosa. El trombo empieza a deshacerse.'],
                ['cincuenta', '50 mg en un solo bolo', 0, 'Esa dosis es para 90 kg o más. Pasarse aumenta el riesgo de sangrado cerebral.'],
                ['veinte', '20 mg, la mitad', 0, 'La media dosis se considera en mayores de 75 años. Él tiene 61.']
            ]
        },
        {
            id: 'anti', t: 'Que no se vuelva a tapar', vista: 'vena', tool: 'anti', puntos: 0, pide: '¿Con qué la acompañas?',
            guia: 'Tiene 61 años y los riñones funcionan bien.',
            ops: [
                ['completo', 'Clopidogrel 300 mg y enoxaparina 30 mg IV, más 72 mg subcutáneos', 1, 'Es la dosis de menores de 75 años. La enoxaparina sigue con 1 mg/kg cada 12 horas. Si el riñón filtra menos de 30 mL/min, va una vez al día.'],
                ['mayor', 'Clopidogrel 75 mg y enoxaparina 54 mg subcutáneos, sin bolo', 0, 'Es el esquema para 75 años o más. A él le quedaría corto.'],
                ['solo', 'Nada más: ya tiene aspirina', 0, 'Sin clopidogrel ni anticoagulante, la arteria se puede volver a tapar.']
            ]
        },
        {
            id: 'choque', t: 'Deja de responder', vista: 'pecho', tool: 'choque', puntos: 0, pide: 'No tiene pulso. ¿Qué haces?',
            guia: 'A los 20 minutos deja de hablar y no responde. Mira el monitor.',
            ops: [
                ['ya', 'Descarga inmediata, sin sincronizar', 1, 'Es una fibrilación ventricular, frecuente en las primeras 6 horas del infarto. La descarga inmediata le devuelve el pulso. Si no vuelve, comprime y sigue el algoritmo de paro.'],
                ['sincro', 'Descarga sincronizada', 0, 'En la fibrilación no hay un complejo con qué sincronizar: el equipo no descarga.'],
                ['amio', 'Amiodarona antes de descargar', 0, 'La amiodarona va si sigue fibrilando después de varias descargas. Primero, descarga.']
            ]
        },
        {
            id: 'riva', t: 'Un ritmo extraño', vista: 'general', pide: '¿Cómo lo tratas?',
            guia: 'A los 50 minutos aparece un ritmo ancho y regular, a 80 por minuto. Está despierto, tiene buena presión y dice que le duele menos.',
            ops: [
                ['observa', 'Observarlo con el monitor puesto', 1, 'Es un ritmo idioventricular acelerado. Suele aparecer cuando la arteria se abre, y pasa solo. Si está estable, no se trata.'],
                ['descarga', 'Otra descarga', 0, 'Tiene pulso y está bien. Mira al paciente, no solo el monitor.'],
                ['antiarritmico', 'Amiodarona para quitárselo', 0, 'No hace falta: no lo afecta. Los antiarrítmicos no se usan en arritmias que el paciente tolera.']
            ]
        },
        {
            id: 'control', t: '¿Se abrió la arteria?', vista: 'papel', tool: 'electro', puntos: 0, pide: '¿Qué concluyes?',
            guia: 'Han pasado 60 minutos desde el bolo. Repite el trazado y compáralo con el primero.',
            ops: [
                ['abrio', 'Se abrió: el ST bajó más de la mitad y cedió el dolor', 1, 'Eso buscas entre los 60 y 90 minutos: que el ST baje 50 % o más, sin dolor y con buena presión.'],
                ['rescate', 'Falló: necesita cateterismo de rescate', 0, 'Sería así si el ST bajara menos de la mitad, si siguiera el dolor o si estuviera inestable. Compara III y aVF.'],
                ['repetir', 'Falta otra dosis de tenecteplasa', 0, 'No se repite. Si falla, lo que sigue es el cateterismo de rescate.']
            ]
        },
        {
            id: 'traslado', t: 'Lo que sigue', vista: 'general', pide: 'Ya no tiene dolor. ¿A dónde va?',
            guia: 'La ambulancia que pediste ya llegó, con monitor, desfibrilador y personal entrenado.',
            ops: [
                ['sale', 'Sale ya, para cateterismo entre 2 y 24 horas después', 1, 'La trombólisis no reemplaza el cateterismo. Se traslada enseguida, aunque ya esté bien.'],
                ['queda', 'Se queda aquí, porque la arteria se abrió', 0, 'La placa sigue ahí y se puede volver a tapar. Necesita el cateterismo en las primeras 24 horas.'],
                ['duele', 'Se remite solo si le vuelve el dolor', 0, 'Quedaría a 3 horas de la solución si se tapa de nuevo. Se traslada desde ahora.']
            ]
        }
    ],
    despues: [
        'Viaja con monitor, desfibrilador y los parches listos.',
        'Lleva los dos trazados y las horas del inicio del dolor, de la aspirina y del bolo.',
        'Dolor de cabeza fuerte, vómito o confusión: piensa en sangrado cerebral y suspende la enoxaparina.',
        'Si el dolor o el ST vuelven a subir, avisa: puede necesitar cateterismo de rescate.',
        'Sigue sin nitratos ni diuréticos mientras el ventrículo derecho sufra.'
    ],

    /* Paciente: músculo es la parte del territorio que sigue viva, de 0 a 1; trombo, cuánto tapa la arteria. */
    inicio: () => ({ musculo: 1, trombo: 1, st: 1, dolor: 8, pas: 94, fc: 56 }),
    vitales(e) {
        const fv = SIM_INFARTO.fibrila(e), ancho = simHecho(e, 'choque') && !simHecho(e, 'riva') && !e.leyendo && !fv;
        const pas = Math.round(e.pas);
        return {
            ritmo: fv ? 'fv' : ancho ? 'aesp' : e.st > .5 ? 'st' : 'normal', fc: fv ? null : ancho ? 80 : Math.round(e.fc),
            pas: fv ? null : pas, pad: fv ? null : Math.round(pas * .64), spo2: fv ? null : 95, fr: fv ? 0 : 19,
            extra: ['Dolor', fv ? '–' : `${Math.round(e.dolor)}/10`, e.dolor >= 4]
        };
    },
    tiempo(e, dt, va) {
        const listo = (id) => simHecho(e, id), abre = listo('choque');
        va('pas', abre ? 116 : listo('suero') ? 108 : 94, .4);
        va('fc', abre ? 74 : listo('suero') ? 66 : 56, .5);
        va('trombo', listo('riva') ? .12 : listo('choque') ? .3 : listo('tnk') ? .6 : 1, 5);
        va('st', listo('riva') ? .2 : listo('tnk') ? .8 : 1, 5);
        va('dolor', listo('control') ? 0 : listo('riva') ? 1 : abre ? 4 : listo('tnk') ? 6 : 8, 1);
        if (abre || e.fin) return;
        SIM_INFARTO.pierde(e, dt / (SIM_INFARTO.fibrila(e) ? 90 : 900) * (e.leyendo ? 0 : 1));
    },
    /* No empieza mientras lee o mientras pasan los medicamentos, y dura hasta que sale la descarga. quieto lo pone la escena. */
    fibrila: (e) => simHecho(e, 'choque') ? !simHecho(e, 'riva') && !!e.quieto : simHecho(e, 'anti') && !e.leyendo && !e.quieto,
    pierde(e, cuanto) {
        e.musculo = Math.max(e.modo === 'guiado' ? .4 : 0, e.musculo - cuanto);
        if (e.musculo <= 0) e.fin = 'paro';
    },
    alFallar(e) {
        if (SIM_INFARTO.pasos[e.paso].id === 'evitar') e.pas = Math.max(62, e.pas - 24);
        SIM_INFARTO.pierde(e, .07);
    },
    alUsar(e) {
        if (simVitales(e).ritmo === 'fv') return 'No responde y no tiene pulso.';
        if (simHecho(e, 'suero')) return 'Pulmones limpios. La piel está más tibia y el pulso se siente mejor.';
        return 'Está pálido y sudoroso. Los pulmones suenan limpios y el pulso es igual en los dos brazos.';
    }
};

/* ---------- Mordedura de serpiente ---------- */

const SIM_SERPIENTE = {
    id: 'serpiente',
    titulo: 'Mordedura de serpiente',
    caso: 'Hombre de 34 años y 70 kg. Hace 2 horas, sembrando, lo mordió una serpiente encima del tobillo derecho. Tiene dolor fuerte, la pierna hinchada y las encías le sangran un poco. Su hermano trae la serpiente en un frasco de vidrio. Estás en un hospital rural y ya tiene monitor.',
    aviso: SIM_TORAX.aviso,
    exito: 'El sangrado cedió y va en camino a nivel III',
    fracaso: 'El paciente entró en paro',
    despuesT: 'En las horas y días que siguen',
    paro: 'El veneno siguió actuando sin antídoto, o la reacción al suero no se trató. Pasa el suero antiofídico pronto y ten la adrenalina lista.',
    fuentes: [
        ['Accidente ofídico: guía de urgencias toxicológicas, Academia Nacional de Medicina de Colombia', 'https://encolombia.com/medicina/guiasmed/emergencias-toxicologicas/accidente-ofidico/'],
        ['INS e INVIMA: uso seguro de los sueros antiofídicos', 'https://www.invima.gov.co/biblioteca/download/91079'],
        ['INS: informe de accidente ofídico 2024', 'https://www.ins.gov.co/buscador-eventos/Informesdeevento/ACCIDENTE%20OFIDICO%20INFORME%20DE%20EVENTO%202024.pdf'],
        ['Manual MSD: mordeduras de serpiente', 'https://www.msdmanuals.com/professional/injuries-poisoning/bites-and-stings/snakebites'],
        ['MedlinePlus: mordeduras de serpiente', 'https://medlineplus.gov/ency/article/000031.htm'],
        ['WAO: tratamiento de la anafilaxia', 'https://waojournal.biomedcentral.com/articles/10.1097/WOX.0b013e318211496c/tables/5']
    ],
    /* Fotos para comparar, en assets/serpientes/. Observaciones de iNaturalist con especie confirmada por la comunidad. */
    fotos: {
        mapana: { n: 'Mapaná o equis', sp: 'Bothrops asper', veneno: 1, tipo: 'Botrópico', d: 'Cabeza en punta de lanza y equis o triángulos a los lados. Su grupo causa 9 de cada 10 accidentes en Colombia.', autor: 'Paul Hoekman', lugar: 'Buenaventura', obs: 328364024 },
        'mapana-cabeza': { n: 'Mapaná, de cerca', sp: 'Bothrops asper', veneno: 1, tipo: 'Botrópico', d: 'Mira la foseta entre el ojo y la nariz, la pupila vertical y las escamas con quilla. Son las señales de una víbora.', autor: 'Hugo Bernal Hernández', lugar: 'Puerto Wilches', obs: 199692305 },
        'falsa-coral': { n: 'Falsa coral', sp: 'Erythrolamprus bizona', veneno: 0, d: 'Los anillos negros van en pares entre los rojos. En la coral verdadera van de uno en uno o de tres en tres.', autor: 'Cullen Hanks', lugar: 'Santa Marta', obs: 30123648 },
        coral: { n: 'Coral', sp: 'Micrurus dumerilii', veneno: 1, tipo: 'Elapídico', d: 'Anillos completos: rojo, blanco, negro y blanco. Cuello poco marcado y ojos pequeños. Paraliza, y necesita suero anticoral.', autor: 'Josh Baryia', lugar: 'San Rafael, Antioquia', obs: 344322609 },
        boa: { n: 'Boa', sp: 'Boa imperator', veneno: 0, d: 'Parece víbora por su cabeza triangular, pero no tiene foseta entre el ojo y la nariz ni colmillos móviles.', autor: 'Luis G. Restrepo', lugar: 'Nuquí, Chocó', obs: 236942680 },
        verrugosa: { n: 'Verrugosa o rieca', sp: 'Lachesis muta', veneno: 1, tipo: 'Laquésico', d: 'Víbora grande, de escamas abultadas y rombos oscuros. Todo accidente por verrugosa se trata como grave.', autor: 'Sylvain Eichhorn', lugar: 'Colombia', obs: 146499378 },
        'rabo-aji': { n: 'Rabo de ají', sp: 'Micrurus mipartitus', veneno: 1, tipo: 'Elapídico', d: 'También es coral, aunque sea blanca y negra. El rojo está solo en la cabeza y la cola.', autor: 'Elkin Meriño Florez', lugar: 'Ciénaga, Magdalena', obs: 234466319 },
        'falsa-coral-2': { n: 'Falsa coral', sp: 'Lampropeltis micropholis', veneno: 0, d: 'Pares de anillos negros con uno blanco en medio. Si dudas, trátala como coral verdadera hasta confirmar.', autor: 'desertnaturalist', lugar: 'Cali', obs: 97505703 },
        cascabel: { n: 'Cascabel', sp: 'Crotalus durissus', veneno: 1, tipo: 'Crotálico', d: 'Tiene un cascabel en la punta de la cola. Afecta nervios, músculos y riñón más que la piel.', autor: 'Salomão J. Ferreira Bispo', lugar: 'Brasil', obs: 204783291 },
        pestana: { n: 'Víbora de pestaña o granadilla', sp: 'Bothriechis schlegelii', veneno: 1, tipo: 'Botrópico', d: 'Vive en árboles y tiene escamas levantadas sobre los ojos. Se trata igual que una mapaná.', autor: 'Daniel Mesa', lugar: 'Jardín, Antioquia', obs: 53295614 }
    },
    herramientas: [
        { id: 'examinar', t: 'Examinar', i: 'fa-stethoscope', libre: 1 },
        { id: 'marcador', t: 'Marcador', i: 'fa-pen', no: 'El marcador sirve para señalar hasta dónde llega la hinchazón.' },
        { id: 'cinta', t: 'Cinta métrica', i: 'fa-ruler', no: 'La cinta compara las dos piernas, después de marcar el borde.' },
        { id: 'cateter', t: 'Vía venosa', i: 'fa-droplet', no: 'La vía se pone una sola vez y sirve para tomar la sangre.' },
        { id: 'tubo', t: 'Tubo de vidrio', i: 'fa-vial', no: 'El tubo se usa cuando ya tienes la sangre.' },
        { id: 'suero', t: 'Antiofídico', i: 'fa-prescription-bottle-medical', no: 'El suero antiofídico se decide con la gravedad y la coagulación.' },
        { id: 'bolsa', t: 'Solución salina', i: 'fa-flask', no: 'La solución salina es para diluir el antiofídico ya calculado.' },
        { id: 'adrenalina', t: 'Adrenalina', i: 'fa-syringe', no: 'La adrenalina se tiene lista y se pone si aparece una reacción grave.' }
    ],
    pasos: [
        {
            id: 'frasco', t: 'La serpiente', vista: 'frasco', pide: 'El hermano dice que ya está muerta. ¿Qué haces con ella?',
            guia: 'Es común que la traigan. Reconocerla ayuda a elegir el suero, pero sin arriesgar a nadie más.',
            ops: [
                ['foto', 'Dejarla en el frasco cerrado y tomarle una foto', 1, 'La foto alcanza para reconocerla. Una serpiente muerta puede morder por reflejo durante varias horas.'],
                ['sacar', 'Sacarla con la mano para mirarle los colmillos', 0, 'Aun muerta puede morder por reflejo durante varias horas. No la toques, y menos la cabeza.'],
                ['botar', 'Botarla sin mirarla', 0, 'Reconocerla ayuda: el suero para víboras no sirve para la coral. Mírala sin abrir el frasco.']
            ]
        },
        {
            id: 'identificar', t: 'Identificarla', vista: 'frasco', foto: ['mapana', 'mapana-cabeza'], pide: 'Esta es la serpiente. ¿Cuál es?',
            guia: 'Mira la forma de la cabeza, la pupila, el dibujo de los lados y si hay una foseta entre el ojo y la nariz.',
            ops: [
                ['mapana', 'Mapaná: venenosa', 1, 'Tiene foseta entre el ojo y la nariz, pupila vertical, cabeza en lanza y equis a los lados. Es una víbora del grupo Bothrops. Si no la hubieran traído, tratarías igual, según los signos.'],
                ['boa', 'Boa: no venenosa', 0, 'La boa también tiene cabeza triangular, pero no tiene foseta entre el ojo y la nariz.'],
                ['cascabel', 'Cascabel: venenosa', 0, 'Es víbora, pero no tiene cascabel en la cola. El dibujo de los lados es el de una mapaná.'],
                ['coral', 'Coral: venenosa', 0, 'La coral tiene anillos de colores alrededor del cuerpo, cabeza pequeña y pupila redonda.']
            ]
        },
        {
            id: 'auxilios', t: 'Primeros cuidados', vista: 'pierna', pide: 'La familia quiere ayudar. ¿Qué haces con la pierna?',
            guia: 'En 2024, 35 de cada 100 personas mordidas llegaron con succión y 28 con torniquete. Nada de eso ayuda.',
            ops: [
                ['inmovil', 'Quitar lo que apriete e inmovilizarla a la altura del corazón', 1, 'Quita zapatos, medias y todo lo que apriete, porque se va a hinchar más. La férula va floja.'],
                ['torniquete', 'Amarrar un torniquete arriba de la rodilla', 0, 'Corta la circulación y puede causar necrosis. No se recomienda en mordedura de víbora.'],
                ['cortar', 'Cortar la herida y succionar el veneno', 0, 'No saca el veneno, y le abres una herida a alguien que no está coagulando.'],
                ['hielo', 'Poner hielo sobre la mordida', 0, 'El hielo no detiene el veneno y puede dañar más la piel.']
            ]
        },
        {
            id: 'marcar', t: 'Marcar', vista: 'pierna', tool: 'marcador', pide: '¿Dónde haces la marca?',
            guia: 'Así vas a saber si el veneno sigue avanzando.',
            ops: [
                ['borde', 'En el borde de arriba de la hinchazón', 1, 'Anota la hora junto a la línea y repite cada 15 a 30 minutos. Si la hinchazón la pasa, sigue avanzando.'],
                ['mordida', 'Alrededor de los colmillos', 0, 'Ahí ya sabes que está hinchado. Lo útil es ver hasta dónde sube.'],
                ['muslo', 'En la mitad del muslo', 0, 'Hasta allá no ha llegado. Marca donde termina ahora.']
            ]
        },
        {
            id: 'medir', t: 'Medir', vista: 'piernas', tool: 'cinta', guia: 'Mide las dos piernas a la misma altura y compáralas.',
            ops: [['ambas', 'Medir las dos pantorrillas', 1, 'La derecha mide 6 cm más que la izquierda. Más de 4 cm de diferencia habla de un accidente moderado.']]
        },
        {
            id: 'via', t: 'Vía venosa', vista: 'vena', tool: 'cateter', puntos: 0, pide: '¿Dónde pones la vía?',
            guia: 'Necesitas una vena para el suero y para tomar 5 mL de sangre.',
            ops: [
                ['brazo', 'En el antebrazo', 1, 'Siempre en una extremidad sana. De una vez salen las muestras: tiempos de coagulación, fibrinógeno, hemograma, creatinina, CK y orina.'],
                ['pie', 'En el pie derecho', 0, 'Es la pierna mordida: está hinchada y sangra con facilidad. Usa una extremidad sana.']
            ]
        },
        {
            id: 'tubo', t: 'Prueba de coagulación', vista: 'tubo', tool: 'tubo', puntos: 0, pide: '¿Cómo haces la prueba al lado de la cama?',
            guia: 'Se llama prueba del todo o nada. Sirve donde el laboratorio está lejos o se demora.',
            ops: [
                ['quieto', '5 mL en un tubo de vidrio limpio y seco, quieto 20 minutos', 1, 'Déjalo en la gradilla a temperatura ambiente, sin moverlo. Al cumplirse los 20 minutos, lo inclinas.'],
                ['agitar', '5 mL en un tubo de vidrio, agitándolo cada minuto', 0, 'Si lo agitas, el resultado no es confiable. Debe quedar quieto los 20 minutos.'],
                ['morado', 'En un tubo de tapa morada, quieto 20 minutos', 0, 'Ese tubo trae anticoagulante: la sangre nunca coagularía, aunque estuviera bien.']
            ]
        },
        {
            id: 'leer', t: 'Leer la prueba', vista: 'tubo', pide: 'Pasaron 20 minutos. El tubo de la izquierda es el del paciente; el otro es de una persona sana. ¿Qué ves?',
            guia: 'Al inclinarlo, un coágulo se queda en su sitio y la sangre líquida corre.',
            ops: [
                ['no', 'No coaguló: el veneno está actuando', 1, 'Eso confirma que hubo veneno y que necesita suero. Corrobora con los tiempos de coagulación, pero no esperes el resultado para tratar.'],
                ['si', 'Coaguló: no necesita suero', 0, 'Compáralos: la del paciente corre como agua y la otra se queda quieta.'],
                ['dudosa', 'No dice nada: hay que esperar el laboratorio', 0, 'La prueba es válida para decidir cuando el laboratorio no está a la mano. Esperar deja al veneno actuando.']
            ]
        },
        {
            id: 'gravedad', t: 'Gravedad', vista: 'piernas', pide: 'Pie y pierna hinchados, 6 cm de diferencia, encías que sangran, sangre que no coagula y presión normal. ¿Qué gravedad es?',
            guia: 'La gravedad se define por la hinchazón, el sangrado y la presión. De ella depende la dosis.',
            ops: [
                ['moderado', 'Moderado', 1, 'Son 2 o 3 segmentos, más de 4 cm de diferencia y sangrado lejos de la mordida. Pide la remisión desde ahora y vuelve a clasificar en las primeras 12 horas.'],
                ['leve', 'Leve', 0, 'En el leve no hay sangrado lejos de la mordida y la diferencia es de 4 cm o menos.'],
                ['grave', 'Grave', 0, 'Sería grave con hinchazón que llega al tronco, necrosis, choque, falla renal o sangrado cerebral.']
            ]
        },
        {
            id: 'dosis', t: 'Dosis', vista: 'mesa', tool: 'suero', puntos: 0, pide: 'Tienes el suero polivalente del INS. ¿Cuántos frascos?',
            guia: 'El INS indica 2, 4 o 6 frascos según sea leve, moderado o grave.',
            ops: [
                ['cuatro', '4 frascos', 1, 'Es la dosis del INS para un accidente moderado. Mira siempre el fabricante: con Probiol, Bioclon o Clodomiro Picado, la guía indica 8.'],
                ['dos', '2 frascos', 0, 'Es la dosis del leve. Se quedaría corta.'],
                ['seis', '6 frascos', 0, 'Es la dosis del grave. Este caso es moderado.'],
                ['peso', '1 frasco por cada 20 kg de peso', 0, 'La dosis depende de la gravedad, no del peso. Un niño recibe los mismos frascos.']
            ]
        },
        {
            id: 'pasar', t: 'Pasar el suero', vista: 'general', tool: 'bolsa', puntos: 0, pide: '¿Cómo lo pasas?',
            guia: 'Ten lista la adrenalina antes de abrir la llave: el suero viene de caballo y puede dar una reacción.',
            ops: [
                ['lento', 'En 250 mL de solución salina: lento al inicio y todo en 1 hora', 1, 'Empieza con goteo lento y mira la piel, la respiración y la presión. En niños se diluye en 100 mL.'],
                ['directo', 'Directo en la vena, en 2 minutos', 0, 'Pasarlo muy rápido es la causa más común de reacción. Va diluido y en 1 hora.'],
                ['musculo', 'Inyectado alrededor de la mordida', 0, 'La vía es intravenosa. Además, no coagula: cada pinchazo puede sangrar.']
            ]
        },
        {
            id: 'reaccion', t: 'Reacción', vista: 'pecho', tool: 'adrenalina', puntos: 0, pide: 'A los 10 minutos tiene ronchas, le silba el pecho y se le cae la presión. ¿Qué haces?',
            guia: 'A los 10 minutos le salen ronchas, le silba el pecho y se le cae la presión: es anafilaxia. No esperes.',
            ops: [
                ['muslo', 'Parar el suero y poner 0,5 mg IM en el muslo sano', 1, 'La dosis es de 0,01 mg/kg, máximo 0,5 mg en adultos. Suma líquidos y oxígeno, y repite a los 5 minutos si no mejora.'],
                ['sigue', 'Poner 0,5 mg IM sin parar el suero', 0, 'Mientras el suero siga entrando, la reacción sigue. Primero se detiene.'],
                ['vena', 'Parar el suero y poner 1 mg directo en la vena', 0, 'Esa es la dosis del paro cardíaco. Con pulso puede causar una arritmia: va en el músculo.']
            ]
        },
        {
            id: 'seguir', t: '¿Y el suero?', vista: 'general', pide: 'Ya respira bien y la presión subió. ¿Qué haces con el suero que falta?',
            guia: 'La reacción pasó, pero el veneno sigue en el cuerpo.',
            ops: [
                ['despacio', 'Seguir más despacio, hasta completar los 4 frascos', 1, 'Es lo que indica la guía: tratar la reacción y completar toda la dosis a menor velocidad, sin quitarle los ojos de encima.'],
                ['nunca', 'No darle más: es alérgico', 0, 'Sin el resto de la dosis seguiría sangrando. Se reanuda más despacio.'],
                ['igual', 'Seguir a la misma velocidad', 0, 'La reacción puede volver. Va más despacio.']
            ]
        },
        {
            id: 'tension', t: 'La pierna', vista: 'pierna', pide: 'La pierna sigue hinchada y duele. El pie está tibio y con pulso. ¿Qué haces?',
            guia: 'La hinchazón por mapaná asusta. Decide con el pulso, la sensibilidad y la presión medida.',
            ops: [
                ['vigilar', 'Elevarla y vigilar pulso, sensibilidad y movimiento', 1, 'Si sospechas síndrome compartimental, mide la presión: importa desde 30 mmHg durante más de 1 hora.'],
                ['fasciotomia', 'Hacer una fasciotomía ya', 0, 'La hinchazón sola no la justifica, y la sangre no coagula. Se reserva para presión alta medida, que no cede con el suero.'],
                ['antibiotico', 'Empezar antibiótico para prevenir infección', 0, 'Rara vez se infecta. El antibiótico se da solo si hay signos de infección.']
            ]
        },
        {
            id: 'control', t: 'Control', vista: 'tubo', tool: 'suero', puntos: 0, pide: 'A las 12 horas repites la prueba y las encías aún sangran. La hinchazón no subió más. ¿Qué sigue?',
            guia: 'Pasaron 12 horas y repetiste la prueba. Compara otra vez los dos tubos al inclinarlos.',
            ops: [
                ['mas', 'Dar 2 frascos más', 1, 'Es la dosis adicional con el suero del INS. Se decide por la coagulación, el sangrado o el daño renal, no por la hinchazón.'],
                ['nada', 'Nada: la hinchazón ya no sube', 0, 'La sangre sigue sin coagular y las encías sangran. Eso es lo que decide la dosis adicional.'],
                ['plasma', 'Pasar plasma en vez de suero', 0, 'El veneno también consumiría los factores del plasma. Primero, suficiente suero.']
            ]
        },
        {
            id: 'remitir', t: 'Lo que sigue', vista: 'general', pide: 'Dejó de sangrar y el tubo ya coagula. ¿A dónde va?',
            guia: 'La ambulancia que pediste ya llegó.',
            ops: [
                ['nivel', 'Remitirlo a nivel III o IV y notificar el caso', 1, 'Todo accidente moderado o grave se remite. Notifica al SIVIGILA con el código 100 y anota la marca del suero y el número de frascos.'],
                ['casa', 'A la casa, con control mañana', 0, 'El sangrado puede volver y el riñón puede fallar después. Necesita vigilancia y laboratorio.'],
                ['queda', 'Dejarlo aquí, porque ya mejoró', 0, 'Un accidente moderado se remite aunque mejore: puede necesitar cuidado intensivo.']
            ]
        }
    ],
    despues: [
        'Repite los tiempos de coagulación, la creatinina y el parcial de orina.',
        'Pon la vacuna antitetánica según sus dosis previas.',
        'Limpia y cubre la herida todos los días. Las ampollas se revisan entre el día 3 y el 10.',
        'Explica que pueden aparecer fiebre, ronchas o dolor en las articulaciones hasta 4 semanas después: es la enfermedad del suero.',
        'Si fue una coral, el suero es otro, el anticoral, y va en las primeras 2 horas, antes de que aparezca la parálisis.'
    ],

    /* Paciente: dano, de 0 a 1, es lo que avanza el veneno. */
    inicio: () => ({ dano: 0, sangra: 1, ronchas: 0, pas: 118, fc: 104, spo2: 97, fr: 21 }),
    /* No empieza mientras lee o mientras se pasa el suero. quieto lo pone la escena. */
    reacciona: (e) => simHecho(e, 'pasar') && !simHecho(e, 'reaccion') && !e.leyendo && !e.quieto,
    vitales: (e) => ({ ritmo: 'normal', fc: Math.round(e.fc), pas: Math.round(e.pas), pad: Math.round(e.pas * .63), spo2: Math.round(e.spo2), fr: Math.round(e.fr) }),
    tiempo(e, dt, va) {
        const listo = (id) => simHecho(e, id), mal = SIM_SERPIENTE.reacciona(e), sigue = listo('seguir'), k = mal ? .1 : .2;
        va('pas', mal ? 74 : (sigue ? 122 : 118) - 30 * e.dano, k);
        va('fc', mal ? 134 : (sigue ? 84 : 104) + 26 * e.dano, k);
        va('spo2', mal ? 87 : 97, k);
        va('fr', mal ? 32 : sigue ? 17 : 21, k);
        va('ronchas', mal ? 1 : listo('reaccion') ? 0 : e.ronchas, 3);
        va('sangra', listo('control') ? 0 : 1, 3);
        if (sigue || e.fin) return;
        SIM_SERPIENTE.avanza(e, dt / (mal ? 100 : 900) * (e.leyendo ? 0 : 1));
    },
    avanza(e, cuanto) {
        e.dano = Math.min(e.modo === 'guiado' ? .6 : 1, e.dano + cuanto);
        if (e.dano >= 1) e.fin = 'paro';
    },
    alFallar: (e) => SIM_SERPIENTE.avanza(e, .06),
    alUsar(e) {
        if (SIM_SERPIENTE.reacciona(e)) return 'Tiene ronchas en el pecho y el cuello, y silba al respirar.';
        if (simHecho(e, 'control')) return 'Las encías ya no sangran. El pie está tibio, con buen pulso.';
        return 'Dos puntos de colmillo encima del tobillo, morado alrededor y encías que sangran. El pie está tibio, con pulso.';
    }
};

const SIM_ECLAMPSIA = {
    id: 'eclampsia',
    titulo: 'Eclampsia',
    caso: 'Mujer de 19 años y 70 kg, primer embarazo, 32 semanas. No tiene asma ni otras enfermedades. Desde ayer le duele la cabeza y ve luces. En urgencias empieza a convulsionar. La presión está en 176/113. Estás en un hospital rural, sin obstetra, y ya tiene monitor.',
    aviso: SIM_TORAX.aviso,
    exito: 'No volvió a convulsionar y va en camino con su bebé',
    fracaso: 'La paciente entró en paro',
    despuesT: 'En el camino y en las horas que siguen',
    paro: 'La convulsión siguió sin oxígeno ni magnesio, o el magnesio se acumuló hasta parar la respiración. Actúa pronto y revisa reflejos, respiración y orina.',
    fuentes: [
        ['Resolución 3280 de 2018: emergencias obstétricas', 'https://normograma.supersalud.gov.co/compilacion/docs/resolucion_minsaludps_3280_2018.htm'],
        ['NICE NG133: hipertensión en el embarazo', 'https://www.nice.org.uk/guidance/ng133'],
        ['Diagnóstico y tratamiento de la eclampsia, revisión de 2024', 'https://doi.org/10.3390/jcdd11090257'],
        ['Royal Hospital for Women: sulfato de magnesio en eclampsia', 'https://www.seslhd.health.nsw.gov.au/sites/default/files/documents/Magnesium_Sulphate_Eclampsia.pdf'],
        ['Manual MSD: preeclampsia y eclampsia', 'https://www.msdmanuals.com/professional/gynecology-and-obstetrics/antenatal-complications/preeclampsia-and-eclampsia']
    ],
    herramientas: [
        { id: 'examinar', t: 'Examinar', i: 'fa-stethoscope', libre: 1 },
        { id: 'oxigeno', t: 'Oxígeno', i: 'fa-mask-ventilator', no: 'El oxígeno va al comienzo, durante la convulsión.' },
        { id: 'cateter', t: 'Vía venosa', i: 'fa-droplet', no: 'Las vías se ponen apenas deja de moverse, para pasar el magnesio.' },
        { id: 'magnesio', t: 'Magnesio', i: 'fa-prescription-bottle-medical', no: 'El magnesio necesita la vía lista: primero la carga y después el goteo.' },
        { id: 'doppler', t: 'Doppler fetal', i: 'fa-baby', no: 'El corazón del bebé se escucha cuando la madre ya respira bien.' },
        { id: 'sonda', t: 'Sonda vesical', i: 'fa-bottle-water', no: 'La sonda va antes del goteo de magnesio, para medir la orina.' },
        { id: 'labetalol', t: 'Labetalol', i: 'fa-syringe', no: 'El labetalol es para la presión de 160/110 o más.' },
        { id: 'betametasona', t: 'Betametasona', i: 'fa-lungs', no: 'La betametasona madura los pulmones del bebé. Espera a que la madre esté estable.' },
        { id: 'martillo', t: 'Martillo', i: 'fa-hammer', no: 'El martillo sirve para vigilar el efecto del magnesio.' },
        { id: 'calcio', t: 'Gluconato de calcio', i: 'fa-vial', no: 'El gluconato de calcio es el antídoto del magnesio. Tenlo a mano.' }
    ],
    pasos: [
        {
            id: 'lado', t: 'La convulsión', vista: 'general', pide: 'Está convulsionando boca arriba. ¿Qué haces primero?',
            guia: 'Casi siempre dura uno o dos minutos. Mientras tanto, cuida que no se golpee ni se ahogue.',
            ops: [
                ['izquierdo', 'Voltearla hacia la izquierda, subir las barandas y pedir ayuda', 1, 'De lado no se va la saliva ni el vómito a los pulmones, y el útero deja de aplastar la vena cava.'],
                ['boca', 'Meterle un bajalenguas entre los dientes', 0, 'No metas nada en la boca: puedes romperle un diente, y ella puede ahogarse.'],
                ['sujetar', 'Sujetarle con fuerza los brazos y las piernas', 0, 'Sujetarla no detiene la convulsión y la puede lesionar. Protégela con las barandas acolchadas.']
            ]
        },
        {
            id: 'aire', t: 'Oxígeno', vista: 'pecho', tool: 'oxigeno', puntos: 0, pide: 'La saturación está en 82 %. ¿Cómo la oxigenas?',
            guia: 'Durante la convulsión casi no respira. Lo que le falta a ella le falta al bebé.',
            ops: [
                ['mascara', 'Aspirar la saliva y poner mascarilla a 8 o 10 litros, de lado', 1, 'La meta es más de 95 %. Cuando deja de convulsionar, vuelve a respirar sola.'],
                ['supino', 'Ponerla boca arriba para que la mascarilla quede mejor', 0, 'Boca arriba puede aspirar, y el útero aplasta la vena cava. Sigue de lado.'],
                ['esperar', 'Esperar a que termine la convulsión', 0, 'La saturación ya está muy baja, y el bebé también la sufre.']
            ]
        },
        {
            id: 'causa', t: '¿Qué es?', vista: 'general', pide: 'Dejó de moverse y está dormida. Nunca había convulsionado y no se golpeó. La glucometría es normal. ¿Cómo la tratas?',
            guia: 'Más de 20 semanas, presión alta y una convulsión nueva.',
            ops: [
                ['eclampsia', 'Como eclampsia, desde ya', 1, 'Trátala así mientras no se demuestre otra causa. También puede pasar en las semanas después del parto.'],
                ['epilepsia', 'Como epilepsia: fenitoína y control', 0, 'Una convulsión nueva con presión alta y 32 semanas es eclampsia. El magnesio protege mejor que la fenitoína.'],
                ['tomografia', 'Esperar una tomografía para decidir', 0, 'No esperes la imagen. Se pide después, si hay debilidad de un lado, no despierta o algo no cuadra.']
            ]
        },
        {
            id: 'via', t: 'Vías venosas', vista: 'vena', tool: 'cateter', guia: 'Por aquí van a entrar el magnesio y el labetalol.',
            ops: [['dos', 'Poner dos vías, calibre 16 o 18', 1, 'De una vez salen las muestras: hemograma con plaquetas, LDH, transaminasas y creatinina.']]
        },
        {
            id: 'carga', t: 'Magnesio: la carga', vista: 'bomba', tool: 'magnesio', puntos: 0, pide: 'Tienes ampollas de sulfato de magnesio al 20 %, de 2 g en 10 mL. ¿Qué pasas?',
            guia: 'El magnesio es lo que evita otra convulsión. Se empieza con una dosis de carga de 4 g.',
            ops: [
                ['cuatro', '4 g: 2 ampollas en 150 mL de solución salina, en 10 a 15 minutos', 1, 'Es la preparación de la Resolución 3280. Si no hubiera vena, serían 10 g intramusculares, 5 g en cada glúteo.'],
                ['rapido', '4 g directo en la vena, sin diluir, en 1 minuto', 0, 'Tan rápido puede parar la respiración y el corazón. Va diluido y en 10 a 15 minutos.'],
                ['diazepam', 'Primero diazepam, y magnesio solo si repite', 0, 'El diazepam no reemplaza al magnesio, que previene mejor otra convulsión y la muerte de la madre.'],
                ['examenes', 'Nada hasta tener el resultado de la creatinina', 0, 'La carga es la misma aunque el riñón esté fallando. Lo que cambia es el goteo que sigue.']
            ]
        },
        {
            id: 'bebe', t: 'El bebé', vista: 'barriga', tool: 'doppler', puntos: 0, pide: 'La convulsión terminó hace 3 minutos. El corazón del bebé va a 90 por minuto. ¿Qué haces?',
            guia: 'En un estudio de 34 convulsiones, el corazón del bebé bajó en 8 de cada 10. Mira el número en el monitor.',
            ops: [
                ['madre', 'Dejarla de lado, con oxígeno, y seguir escuchándolo', 1, 'Casi siempre se recupera solo en 2 a 15 minutos. Si sigue lento o el útero queda duro, piensa en desprendimiento de placenta.'],
                ['cesarea', 'Cesárea de inmediato', 0, 'Con la madre inestable, el riesgo es mayor. Primero estabilízala: así también mejora el bebé.'],
                ['nada', 'No volver a revisarlo: es normal', 0, 'Es frecuente, pero debe recuperarse. Si no sube, puede ser un desprendimiento de placenta.']
            ]
        },
        {
            id: 'sonda', t: 'Sonda vesical', vista: 'orina', tool: 'sonda', guia: 'El magnesio sale por la orina. Si orina poco, se acumula.',
            ops: [['foley', 'Poner sonda y medir la orina cada hora', 1, 'Salieron 40 mL en la primera hora. Debe orinar 30 mL por hora o más.']]
        },
        {
            id: 'goteo', t: 'Magnesio: el goteo', vista: 'bomba', tool: 'magnesio', puntos: 0, pide: 'Ya pasó la carga y no ha vuelto a convulsionar. ¿Qué sigue?',
            guia: 'La carga dura poco en el cuerpo. Falta el mantenimiento.',
            ops: [
                ['uno', '4 ampollas en 500 mL de solución salina, a 67 mL por hora', 1, 'Equivale a 1 g por hora. Sigue hasta 24 horas después del parto o de la última convulsión, lo que pase de último.'],
                ['parar', 'Suspender el magnesio: ya no convulsiona', 0, 'Sin el goteo puede repetir la convulsión. Se mantiene al menos 24 horas.'],
                ['libre', 'La misma mezcla, a goteo libre', 0, 'En poco tiempo recibiría 8 g. Usa bomba o cuenta las gotas.']
            ]
        },
        {
            id: 'presion', t: 'La presión', vista: 'brazo', tool: 'labetalol', puntos: 0, pide: 'La presión sigue en 176/113. ¿Qué haces?',
            guia: 'Desde 160/110 puede sangrar el cerebro. El magnesio no es para bajar la presión.',
            ops: [
                ['veinte', 'Labetalol 20 mg en la vena, en 2 minutos', 1, 'Se trata en los primeros 30 a 60 minutos. No lo uses si tiene asma, falla cardíaca o el pulso muy lento. Las otras opciones son hidralazina o nifedipino oral.'],
                ['ochenta', 'Labetalol 80 mg de entrada', 0, 'Se empieza con 20 mg y se sube. Una caída brusca le quita sangre a la placenta.'],
                ['enalapril', 'Enalapril por boca', 0, 'Los IECA dañan al bebé. Además, está dormida: no le des nada por boca.']
            ]
        },
        {
            id: 'segunda', t: 'Otra dosis', vista: 'brazo', tool: 'labetalol', puntos: 0, pide: 'Pasaron 20 minutos y está en 164/105. ¿Qué sigue?',
            guia: 'La meta es 140 a 150 sobre 90 a 100. Todavía no llega.',
            ops: [
                ['cuarenta', 'Labetalol 40 mg', 1, 'Después serían 80 mg, hasta 300 mg en total. La 3280 los repite cada 20 minutos. Ahora está en 146/93: ahí se queda.'],
                ['bajar', 'Labetalol hasta dejarla en 110/70', 0, 'Es demasiado. La placenta necesita presión: la meta es 140 a 150 sobre 90 a 100.'],
                ['esperar', 'Nada: ya va bajando', 0, 'Todavía está en 160 o más, y ese es el límite que hay que tratar.']
            ]
        },
        {
            id: 'laboratorio', t: 'Laboratorio', vista: 'general', pide: 'Plaquetas 88.000, LDH 720 y transaminasas en 150. ¿Qué significa?',
            guia: 'Mira las tres cosas juntas: plaquetas bajas, hígado inflamado y glóbulos rojos que se rompen.',
            ops: [
                ['hellp', 'Síndrome HELLP: avisar y remitir ya', 1, 'Puede sangrar y fallarle el hígado. Es otra razón para que nazca pronto, donde haya sangre y cuidado intensivo.'],
                ['hepatitis', 'Hepatitis: pedir los virus y observar', 0, 'Con presión alta y plaquetas bajas, es HELLP hasta demostrar lo contrario.'],
                ['normal', 'Es normal en el embarazo', 0, 'Ninguno es normal. Menos de 100.000 plaquetas ya es un criterio de gravedad.']
            ]
        },
        {
            id: 'pulmones', t: 'Los pulmones del bebé', vista: 'muslo', tool: 'betametasona', puntos: 0, pide: 'Tiene 32 semanas y va a nacer antes de tiempo. ¿Qué haces?',
            guia: 'Antes de la semana 34, el corticoide ayuda a que el bebé respire al nacer.',
            ops: [
                ['doce', 'Betametasona 12 mg intramuscular hoy y otra en 24 horas', 1, 'La primera dosis se pone aquí. Anótala con la hora en la remisión.'],
                ['demorar', 'Dejarla aquí 48 horas para completar las dosis', 0, 'El traslado no espera. La segunda dosis se la ponen allá.'],
                ['hellp', 'Darle más dosis, para subir las plaquetas', 0, 'El corticoide es para los pulmones del bebé. No se usa para tratar el HELLP.']
            ]
        },
        {
            id: 'reflejo', t: 'El reflejo', vista: 'rodilla', tool: 'martillo', pide: 'La ambulancia se demoró. Lleva 8 horas con magnesio y está más dormida. ¿Dónde golpeas para buscar el reflejo?',
            guia: 'Lo primero que se pierde cuando hay demasiado magnesio es el reflejo de la rodilla.',
            ops: [
                ['tendon', 'En el tendón, debajo de la rótula', 1, 'No responde. Este reflejo se pierde antes de que falle la respiración; por eso se revisa seguido.'],
                ['rotula', 'Sobre la rótula', 0, 'Ahí es hueso. El reflejo sale al estirar el tendón, justo debajo.'],
                ['cuadriceps', 'En la mitad del muslo', 0, 'Ahí golpeas el músculo. Busca el tendón, debajo de la rótula.']
            ]
        },
        {
            id: 'toxica', t: 'Algo va mal', vista: 'bomba', pide: 'No tiene reflejo, respira 8 veces por minuto y en la última hora orinó 20 mL. ¿Qué haces?',
            guia: 'Sin reflejo, respirando poco y orinando poco: es intoxicación por magnesio.',
            ops: [
                ['suspender', 'Parar el magnesio y ayudarla a respirar', 1, 'Primero cierra el goteo. Sube el oxígeno, ten lista la bolsa con mascarilla y no esperes el nivel en sangre.'],
                ['mitad', 'Bajar el goteo a la mitad', 0, 'Con la respiración comprometida no alcanza con bajarlo. Se suspende.'],
                ['despertar', 'Nada: es normal que duerma después de convulsionar', 0, 'Han pasado 8 horas y perdió el reflejo. Eso es exceso de magnesio.']
            ]
        },
        {
            id: 'antidoto', t: 'El antídoto', vista: 'vena', tool: 'calcio', puntos: 0, pide: '¿Cómo pasas el gluconato de calcio?',
            guia: 'El calcio contrarresta el magnesio. Ten siempre una ampolla junto a la cama.',
            ops: [
                ['gramo', '1 g en la vena, en 10 minutos: 10 mL al 10 %', 1, 'Mírale el ritmo en el monitor mientras pasa. La rodilla vuelve a responder y ya respira mejor.'],
                ['bolo', '1 g en la vena, de un golpe', 0, 'Muy rápido puede bloquear el corazón. Va lento, en 10 minutos.'],
                ['musculo', '1 g intramuscular', 0, 'Va en la vena. En el músculo actúa tarde y daña el tejido.']
            ]
        },
        {
            id: 'liquidos', t: 'Orina poco', vista: 'orina', pide: 'Sigue orinando 20 mL por hora. ¿Le pasas líquidos?',
            guia: 'En la eclampsia los vasos dejan escapar líquido, y el pulmón se llena con facilidad.',
            ops: [
                ['poco', 'Solo mantenimiento: máximo 70 mL por hora en total', 1, 'Es 1 mL por kilo por hora, sumando todos los goteos. Si le cuesta respirar o le baja la saturación, piensa en edema pulmonar.'],
                ['bolo', '1 litro de solución salina a chorro', 0, 'Puede causarle un edema pulmonar, una de las principales causas de muerte en la eclampsia.'],
                ['furosemida', 'Furosemida, para que orine', 0, 'Tiene poco líquido dentro de los vasos. La furosemida se deja para el edema pulmonar.']
            ]
        },
        {
            id: 'remitir', t: 'El traslado', vista: 'general', pide: 'Respira 16 veces por minuto y la presión está en 146/93. Llegó la ambulancia. ¿Qué sigue?',
            guia: 'Lo que cura la eclampsia es que nazca el bebé, pero con la madre estable y en el sitio adecuado.',
            ops: [
                ['nivel', 'Remitirla, con personal de salud, para que el bebé nazca allá', 1, 'Va a un hospital con obstetra, cuidado intensivo y unidad neonatal. En el camino, presión, respiración, reflejos y corazón del bebé cada 15 minutos.'],
                ['termino', 'Hospitalizarla aquí hasta la semana 37', 0, 'Después de una eclampsia no se espera. El bebé debe nacer apenas la madre esté estable.'],
                ['cesarea', 'Hacerle la cesárea aquí, antes de salir', 0, 'Está estable y tiene HELLP: puede sangrar mucho. Necesita obstetra, sangre y cuidado intensivo.']
            ]
        }
    ],
    despues: [
        'Lleva en la ambulancia magnesio, gluconato de calcio, labetalol, oxígeno, succión y bolsa con mascarilla.',
        'Si convulsiona de nuevo, sin signos de intoxicación: otros 2 a 4 g de magnesio en la vena, en 5 a 15 minutos.',
        'Después de una intoxicación, acuerda con el especialista si reinicia el magnesio y a qué dosis.',
        'Anota en la remisión la hora de cada dosis: magnesio, labetalol, betametasona y calcio.',
        'El riesgo sigue después del parto. Vigila la presión y explica los signos de alarma: dolor de cabeza fuerte, ver luces y dolor en la boca del estómago.'
    ],

    /* Paciente: dano, de 0 a 1, es lo que sufre sin tratamiento; mg, de 0 a 1, el exceso de magnesio. */
    inicio: () => ({ dano: 0, conv: 1, mg: 0, fcf: 90, pas: 176, fc: 124, spo2: 82, fr: 6 }),
    toxica: (e) => simHecho(e, 'pulmones') && !simHecho(e, 'antidoto'),
    vitales: (e) => ({
        ritmo: 'normal', fc: Math.round(e.fc), pas: Math.round(e.pas), pad: Math.round(e.pas * .64), spo2: Math.round(e.spo2), fr: Math.round(e.fr),
        extra: e.tool === 'doppler' || (simHecho(e, 'bebe') && !simHecho(e, 'sonda')) ? ['FCF', String(Math.round(e.fcf)), e.fcf < 110] : !e.conv && e.fr < 12 ? ['FR', String(Math.round(e.fr)), true] : null
    }),
    tiempo(e, dt, va) {
        const listo = (id) => simHecho(e, id), S = SIM_ECLAMPSIA, mal = S.toxica(e);
        va('conv', listo('aire') ? 0 : 1, 2);
        va('mg', mal ? 1 : 0, 3);
        va('pas', listo('segunda') ? 146 : listo('presion') ? 164 : 176, .2);
        va('spo2', !listo('aire') ? 82 : mal ? (listo('toxica') ? 95 : 90) : 97, .2);
        va('fr', !listo('aire') ? 6 : mal ? 8 : listo('antidoto') ? 16 : 20, .3);
        va('fc', !listo('aire') ? 124 : mal ? 72 : listo('presion') ? 84 : 104, .15);
        va('fcf', listo('bebe') ? 138 : 90, .15);
        if (listo('antidoto') || e.fin) return;
        const s = !listo('carga') ? 260 : mal ? (listo('toxica') ? 400 : 150) : listo('segunda') ? 0 : 900;
        if (s && !e.leyendo) S.avanza(e, dt / s);
    },
    avanza(e, cuanto) {
        e.dano = Math.min(e.modo === 'guiado' ? .6 : 1, e.dano + cuanto);
        if (e.dano >= 1) e.fin = 'paro';
    },
    alFallar: (e) => SIM_ECLAMPSIA.avanza(e, .06),
    alUsar(e) {
        if (!simHecho(e, 'aire')) return 'Se sacude toda, tiene la mandíbula apretada y los labios morados.';
        if (SIM_ECLAMPSIA.toxica(e)) return 'Está muy dormida, con la piel caliente y enrojecida. Respira lento y superficial.';
        if (simHecho(e, 'antidoto')) return 'Abre los ojos cuando la llamas. Respira bien, y el útero está blando.';
        return 'Está dormida, con las manos y la cara hinchadas. Respira sola y el útero está blando.';
    }
};
const SIM_QUEMADURA = {
    id: 'quemadura',
    titulo: 'Quemadura grave',
    caso: 'Hombre de 40 años y 70 kg, sano. Hace una hora explotó la pipeta de gas en su cocina y quedó varios minutos encerrado en el humo. Llega despierto, con mucho dolor y la voz ronca. No se golpeó ni cayó. Estás en un hospital rural, y ya tiene monitor.',
    aviso: SIM_TORAX.aviso,
    exito: 'Va en camino a la unidad de quemados, con la mano a salvo',
    despuesT: 'En el camino y en las horas que siguen',
    paro: 'La garganta se cerró por la hinchazón, o le faltaron líquidos. Asegura pronto la vía aérea y empieza los líquidos desde el comienzo.',
    fuentes: [
        ['Asociación Americana de Quemaduras 2024: líquidos', 'https://doi.org/10.1093/jbcr/irad125'],
        ['Asociación Americana de Quemaduras: criterios de remisión', 'https://ameriburn.org/resources/burnreferral/'],
        ['Manual MSD 2026: quemaduras', 'https://www.msdmanuals.com/professional/injuries-poisoning/burns/burns'],
        ['Manual MSD 2026: inhalación de humo', 'https://www.msdmanuals.com/professional/injuries-poisoning/burns/smoke-inhalation'],
        ['Manual MSD: monóxido de carbono', 'https://www.msdmanuals.com/professional/injuries-poisoning/poisoning/carbon-monoxide-poisoning'],
        ['Guía de escarotomía de Columbia Británica, 2025', 'https://www.phsa.ca/Documents/Critical%20Care%20BC/Escharotomy%20for%20Patients%20with%20Burns%20-%20Provincial%20Clinical%20Practice%20Guideline%20-%20April%202025.pdf'],
        ['Manual MSD: técnica de escarotomía', 'https://www.msdmanuals.com/professional/injuries-poisoning/how-to-do-skin-soft-tissue-and-minor-surgical-procedures/how-to-do-burn-escharotomy'],
        ['Servicio de quemados de Victoria: manejo inicial', 'https://www.vicburns.org.au/severe-burns/primary-survey/'],
        ['Vía aérea en el incendio de una casa, 2023', 'https://doi.org/10.21980/J8TW7N']
    ],
    herramientas: [
        { id: 'examinar', t: 'Examinar', i: 'fa-stethoscope', libre: 1 },
        { id: 'oxigeno', t: 'Oxígeno', i: 'fa-mask-ventilator', no: 'El oxígeno va al comienzo, apenas deja de quemarse.' },
        { id: 'tubo', t: 'Intubar', i: 'fa-lungs', no: 'Intubar va después del oxígeno y de revisar la garganta.' },
        { id: 'cateter', t: 'Vía venosa', i: 'fa-droplet', no: 'Las vías van después de asegurar la vía aérea.' },
        { id: 'presion', t: 'Presionar la piel', i: 'fa-hand-pointer', no: 'La profundidad se revisa cuando ya respira bien y tiene vías.' },
        { id: 'ringer', t: 'Lactato de Ringer', i: 'fa-bottle-water', no: 'Para saber a qué goteo pasarlo, primero calcula cuánta piel se quemó.' },
        { id: 'morfina', t: 'Morfina', i: 'fa-syringe', no: 'La morfina va en la vena, con la vía aérea asegurada.' },
        { id: 'sonda', t: 'Sonda vesical', i: 'fa-flask', no: 'La sonda sirve para medir la orina cuando ya están pasando los líquidos.' },
        { id: 'bisturi', t: 'Bisturí', i: 'fa-pen-nib', no: 'El bisturí es solo si la piel dura le corta la circulación, después de elevar el brazo.' },
        { id: 'plastico', t: 'Película plástica', i: 'fa-scroll', no: 'La quemadura se cubre para el traslado, después de resolver lo urgente.' }
    ],
    pasos: [
        {
            id: 'ropa', t: 'Detener la quemadura', vista: 'general', pide: 'La camisa sigue caliente. ¿Qué haces primero?',
            guia: 'Mientras haya algo caliente encima, la piel se sigue quemando.',
            ops: [
                ['quitar', 'Quitarle la camisa, el reloj y el anillo', 1, 'En pocas horas el brazo se hincha, y el anillo puede dejar el dedo sin sangre. Cúbrelo con sábanas secas.'],
                ['hielo', 'Ponerle hielo sobre el pecho y el brazo', 0, 'El hielo no se usa en las quemaduras. Además, una persona con tanta piel quemada se enfría muy rápido.'],
                ['anillo', 'Quitarle la camisa y dejarle el anillo', 0, 'El brazo se va a hinchar. Después, el anillo no sale y corta la circulación.']
            ]
        },
        {
            id: 'aire', t: 'Oxígeno', vista: 'pecho', tool: 'oxigeno', puntos: 0, pide: 'La saturación marca 98 %. ¿Le pones oxígeno?',
            guia: 'Estuvo encerrado en el humo. Piensa en el monóxido de carbono.',
            ops: [
                ['cien', 'Sí: al 100 %, con mascarilla de no reinhalación a 15 litros', 1, 'El sensor confunde el monóxido con el oxígeno, y por eso marca 98 %. Con aire tarda unas 4 horas y media en bajar a la mitad; con oxígeno al 100 %, hora y media.'],
                ['no', 'No: está saturando bien', 0, 'Ese número engaña. El sensor cuenta el monóxido como si fuera oxígeno.'],
                ['canula', 'Cánula nasal a 2 litros', 0, 'Es muy poco. Para sacar el monóxido necesita oxígeno al 100 %.']
            ]
        },
        {
            id: 'garganta', t: 'La garganta', vista: 'cara', pide: 'Está cada vez más ronco y ahora hace un silbido al tomar aire. Tiene hollín en la boca. ¿Qué haces?',
            guia: 'El calor hincha la garganta en las primeras horas, y los líquidos la hinchan más.',
            ops: [
                ['intubar', 'Intubarlo ya, antes de que se cierre', 1, 'El silbido al tomar aire se llama estridor: la garganta ya se está cerrando. Tener solo los pelos de la nariz quemados no obliga a intubar.'],
                ['esperar', 'Esperar a que le baje la saturación', 0, 'Para entonces la garganta puede estar cerrada, y el tubo ya no pasa. Además, la saturación no es confiable.'],
                ['remitir', 'Mandarlo de una vez en la ambulancia', 0, 'Se puede cerrar en el camino, donde es más difícil intubarlo. La vía aérea se asegura antes de salir.']
            ]
        },
        {
            id: 'tubo', t: 'Intubar', vista: 'cara', tool: 'tubo', puntos: 0, pide: '¿Cómo lo intubas?',
            guia: 'Va a ser difícil: hay hollín y todo está hinchado. Di el plan en voz alta antes de empezar.',
            ops: [
                ['plan', 'Ketamina y mirar primero, con tubos más pequeños y bisturí a mano', 1, 'Con ketamina sigue respirando mientras miras. Si no pasa el tubo, sigue la vía aérea por el cuello. Ya hay onda de CO₂: está en la tráquea.'],
                ['relajante', 'Relajante muscular de una vez, sin mirar antes', 0, 'Deja de respirar. Si no logras pasar el tubo ni ventilarlo con la bolsa, se muere.'],
                ['grande', 'Un solo tubo, el más grande que haya', 0, 'Es mejor que sea amplio, pero puede no pasar por la hinchazón. Ten a mano varios más pequeños.']
            ]
        },
        {
            id: 'via', t: 'Vías venosas', vista: 'vena', tool: 'cateter', guia: 'Va a necesitar mucho líquido. El brazo izquierdo está sano.',
            ops: [['dos', 'Poner dos vías gruesas, en piel sana', 1, 'De una vez salen las muestras: hemograma, creatinina, gases con lactato y, si se puede, carboxihemoglobina.']]
        },
        {
            id: 'profunda', t: '¿Qué tan profunda?', vista: 'cuerpo', tool: 'presion', pide: '¿En cuál zona se quemó todo el espesor de la piel?',
            guia: 'Presiona y mira si la piel se pone blanca y recupera el color. Toca también si está húmeda o dura.',
            ops: [
                ['brazo', 'El brazo: pálido, seco y duro como cuero', 1, 'No cambia al presionar y casi no le duele, porque se destruyeron los nervios. Le da toda la vuelta al brazo: vigila la mano.'],
                ['pecho', 'El pecho: rosado, húmedo y con ampollas', 0, 'Se pone blanco al presionar y duele mucho: es de espesor parcial.'],
                ['cara', 'La cara: roja y seca, sin ampollas', 0, 'Es superficial, como una quemadura de sol. No se cuenta en el porcentaje.']
            ]
        },
        {
            id: 'cuanto', t: '¿Cuánta piel?', vista: 'cuerpo', pide: 'Se quemó todo el frente del tronco y todo el brazo derecho. La cara solo está roja. ¿Qué porcentaje es?',
            guia: 'Regla de los nueve en adultos: cabeza 9, cada brazo 9, frente del tronco 18, espalda 18 y cada pierna 18.',
            ops: [
                ['veintisiete', '27 %', 1, 'Son 18 del frente del tronco y 9 del brazo. Para manchas sueltas, la mano abierta del paciente, con los dedos, es cerca de 1 %.'],
                ['treinta', '31 %, contando la cara', 0, 'Lo que solo está rojo, sin ampollas, no se cuenta. Si lo sumas, le pasas líquidos de más.'],
                ['dieciocho', '18 %, solo el tronco', 0, 'Falta el brazo derecho completo, que es otro 9 %.']
            ]
        },
        {
            id: 'liquidos', t: 'Los líquidos', vista: 'bomba', tool: 'ringer', puntos: 0, pide: 'Pesa 70 kg, tiene 27 % quemado y se quemó hace una hora. Con 2 mL por kilo y por porcentaje son 3.780 mL en 24 horas. ¿Cómo empiezas?',
            guia: 'La mitad va en las primeras 8 horas. El reloj empieza cuando se quemó, no cuando llegó.',
            ops: [
                ['siete', 'La mitad en las 7 horas que quedan: 270 mL por hora', 1, 'Son 1.890 mL en 7 horas. Mientras calculas, en un adulto puedes empezar a 500 mL por hora. La fórmula es solo el inicio: después manda la orina.'],
                ['ocho', 'La mitad en 8 horas desde que llegó', 0, 'Ya pasó una hora desde la quemadura. Para la primera mitad quedan 7.'],
                ['todo', 'Los 3.780 mL en las primeras 8 horas', 0, 'Es el doble. El exceso hincha la garganta, los pulmones y el brazo quemado.'],
                ['dextrosa', 'Dextrosa al 5 % a goteo libre', 0, 'Se usa lactato de Ringer, a un goteo medido.']
            ]
        },
        {
            id: 'dolor', t: 'El dolor', vista: 'vena', tool: 'morfina', puntos: 0, pide: 'Está intubado, pero suda y tiene el pulso en 128. ¿Qué haces con el dolor?',
            guia: 'La quemadura del pecho duele mucho, aunque no lo pueda decir.',
            ops: [
                ['vena', 'Morfina 2 a 5 mg en la vena, y repetir cada 5 minutos según responda', 1, 'Mírale el pulso y la presión con cada dosis. Puede necesitar bastante, y también sedación mientras tenga el tubo.'],
                ['musculo', 'Morfina 10 mg intramuscular', 0, 'En un quemado grave, lo que va al músculo se absorbe de forma impredecible. Siempre en la vena.'],
                ['nada', 'Nada: con el tubo ya está dormido', 0, 'Dormido no es lo mismo que sin dolor. El pulso rápido y el sudor lo muestran.']
            ]
        },
        {
            id: 'frio', t: 'El frío', vista: 'general', pide: 'La temperatura está en 34,6 °C. ¿Qué haces?',
            guia: 'Sin piel sana, el cuerpo pierde calor muy rápido.',
            ops: [
                ['calentar', 'Secarlo, cubrirlo con mantas y pasarle los líquidos tibios', 1, 'Calienta también el cuarto y la ambulancia. Por debajo de 35 °C se deja de enfriar la quemadura.'],
                ['agua', 'Echarle agua fría en el pecho por 20 minutos', 0, 'Enfriar 20 minutos sirve en las primeras 3 horas, pero no si ya está por debajo de 35 °C.'],
                ['destapado', 'Dejarlo destapado, para vigilar la piel', 0, 'Se enfría más. Destapa solo la parte que estés revisando.']
            ]
        },
        {
            id: 'orina', t: 'La orina', vista: 'orina', tool: 'sonda', puntos: 0, pide: 'Pusiste la sonda. En la última hora orinó 20 mL. ¿Qué haces con el goteo?',
            guia: 'La orina dice si los líquidos alcanzan. La meta en adultos es 0,5 mL por kilo por hora: aquí, 35.',
            ops: [
                ['tercio', 'Subirlo una tercera parte: de 270 a 360 mL por hora', 1, 'Se sube un tercio si orina menos de 30 mL, y se baja un tercio si pasa de 50. Se revisa cada hora.'],
                ['bolo', 'Pasar 2 litros a chorro', 0, 'El exceso se sale de los vasos y lo hincha más. Sube el goteo poco a poco, según la orina.'],
                ['furosemida', 'Ponerle furosemida', 0, 'Orina poco porque le falta líquido en los vasos. La furosemida le quitaría más.']
            ]
        },
        {
            id: 'mano', t: 'La mano', vista: 'brazo', pide: 'Han pasado 4 horas y la ambulancia no llega. La mano derecha está pálida y fría, y satura 86 %. La izquierda satura 98 %. ¿Qué haces?',
            guia: 'La piel quemada quedó dura y no cede. Por dentro el brazo se hincha y se aprieta.',
            ops: [
                ['elevar', 'Elevar el brazo y llamar a la unidad de quemados', 1, 'Lo elevas y la mano sigue igual: satura menos de 95 %. El cirujano indica por teléfono hacer la escarotomía, que es abrir la piel dura para que vuelva a pasar la sangre.'],
                ['pulso', 'Esperar: todavía se le siente el pulso', 0, 'El pulso se pierde tarde. Si esperas a eso, puede perder la mano.'],
                ['venda', 'Ponerle una venda apretada para bajar la hinchazón', 0, 'Lo aprieta todavía más. Nada debe darle la vuelta al brazo.']
            ]
        },
        {
            id: 'corte', t: 'Dónde cortar', vista: 'codo', tool: 'bisturi', pide: 'Está sedado, con el brazo limpio y la palma hacia arriba. ¿Por dónde va el corte?',
            guia: 'El corte va a lo largo del brazo, lejos de nervios y pliegues.',
            ops: [
                ['borde', 'Por el borde del lado del pulgar, a lo largo de toda la piel dura', 1, 'Empieza y termina 1 cm dentro de la piel sana, si la hay, y cruza las articulaciones. Primero un lado; si la mano no mejora, se abre el otro.'],
                ['pliegue', 'Por el frente, cruzando el pliegue del codo', 0, 'Ahí están los vasos, y la cicatriz no deja estirar el codo. El corte va por el borde.'],
                ['cubital', 'Por detrás del codo, del lado del meñique', 0, 'Ahí pasa el nervio cubital, justo debajo de la piel. Si cortas ese lado, pasa por delante del codo.']
            ]
        },
        {
            id: 'fondo', t: 'Qué tan hondo', vista: 'corte', pide: '¿Hasta dónde profundizas?',
            guia: 'Solo hay que abrir la piel que aprieta.',
            ops: [
                ['grasa', 'Hasta ver la grasa y que los bordes se separen', 1, 'La mano se pone rosada y satura 97 %. Controla el sangrado con presión o electrobisturí. Mantén el brazo elevado y revisa la mano cada hora.'],
                ['raya', 'Apenas marcar la piel', 0, 'Si los bordes no se separan, la piel sigue apretando. Debe abrirse todo el espesor.'],
                ['musculo', 'Hasta el músculo', 0, 'Eso es una fasciotomía, y es para otro problema. Aquí no se pasa de la grasa.']
            ]
        },
        {
            id: 'cubrir', t: 'Cubrir', vista: 'cuerpo', tool: 'plastico', puntos: 0, pide: 'Sale en una hora. ¿Con qué cubres las quemaduras?',
            guia: 'El cirujano necesita ver la piel apenas llegue.',
            ops: [
                ['largo', 'Película plástica en tiras a lo largo, sin dar la vuelta al brazo', 1, 'Va sobre la piel limpia y seca. Sirve para traslados de menos de 6 horas. En el corte van gasas flojas.'],
                ['vuelta', 'Película plástica bien enrollada en el brazo', 0, 'El brazo se sigue hinchando, y enrollada aprieta como un torniquete.'],
                ['crema', 'Una capa gruesa de crema con plata', 0, 'La crema tapa la quemadura y no deja evaluarla al llegar. Para trasladar, solo cobertura limpia y seca.']
            ]
        },
        {
            id: 'vacuna', t: 'Prevenir infecciones', vista: 'general', pide: 'Tiene el esquema de tétanos completo y el último refuerzo fue hace 8 años. ¿Qué le pones?',
            guia: 'Una quemadura es una herida con riesgo de tétanos.',
            ops: [
                ['refuerzo', 'Refuerzo de tétanos, sin antibiótico', 1, 'Va refuerzo si pasaron más de 5 años. Si nunca completó el esquema, también inmunoglobulina. El antibiótico se deja para cuando haya infección.'],
                ['antibiotico', 'Antibiótico en la vena, para prevenir', 0, 'No se recomienda de rutina. Se usa si aparece una infección.'],
                ['nada', 'Nada: hace menos de 10 años', 0, 'En una quemadura así, el límite es 5 años.']
            ]
        },
        {
            id: 'remitir', t: 'El traslado', vista: 'general', pide: 'Llegó la ambulancia. ¿Qué haces?',
            guia: 'Mira lo que tiene: humo, un brazo con quemadura profunda y más de 10 % del cuerpo.',
            ops: [
                ['unidad', 'Remitirlo a una unidad de quemados, con personal que maneje el tubo', 1, 'Cualquiera de esas tres razones basta para remitir. Anota la hora de la quemadura, los líquidos que lleva y la orina de cada hora.'],
                ['quedarse', 'Dejarlo aquí con curaciones diarias', 0, 'Necesita cuidado intensivo y cirugía. La piel del brazo no va a cicatrizar sola.'],
                ['manana', 'Esperar a mañana, para ver cómo amanece', 0, 'El traslado no se demora: necesita cuidado intensivo y cirugía.']
            ]
        }
    ],
    despues: [
        'Oxígeno al 100 % y onda de CO₂ todo el camino. Lleva bolsa con mascarilla, tubos y succión.',
        'Si la presión sigue baja, hay acidosis marcada o no reacciona, piensa en cianuro por el humo: el antídoto es la hidroxocobalamina.',
        'Con más de 20 % quemado se pone sonda nasogástrica, y nada por boca.',
        'Revisa cada hora la orina, la temperatura y la mano. El corte puede sangrar cuando vuelve la circulación.',
        'En niños cambia todo: la cabeza pesa más en el porcentaje y la meta de orina es 1 mL por kilo por hora. Usa la calculadora y consulta pronto.'
    ],

    /* Paciente: dano, de 0 a 1, es lo que sufre sin tratamiento; mano, de 0 a 1, la circulación de la mano derecha. */
    inicio: () => ({ dano: 0, fc: 126, pas: 138, spo2: 98, fr: 28, temp: 35.2, mano: 1 }),
    vitales: (e) => {
        const h = (id) => simHecho(e, id), mano = h('orina') && !h('cubrir');
        return {
            ritmo: 'normal', fc: Math.round(e.fc), pas: Math.round(e.pas), pad: Math.round(e.pas * .6), spo2: Math.round(e.spo2), fr: Math.round(e.fr), co2: h('tubo') ? 38 : null,
            extra: mano ? ['Mano', `${Math.round(86 + 11 * e.mano)}%`, e.mano < .8] : h('dolor') && !h('orina') ? ['T °C', e.temp.toFixed(1).replace('.', ','), e.temp < 35] : null
        };
    },
    tiempo(e, dt, va) {
        const h = (id) => simHecho(e, id);
        va('spo2', h('tubo') || e.dano < .45 ? 98 : 84, .4); // el monóxido la muestra normal hasta que la garganta se cierra
        va('fr', h('tubo') ? 14 : h('garganta') ? 32 : 28, .3);
        va('fc', !h('tubo') ? 126 : !h('dolor') ? 128 : h('orina') ? 98 : 112, .15);
        va('pas', !h('tubo') ? 138 : h('orina') ? 122 : h('liquidos') ? 112 : 104, .25);
        va('temp', h('frio') ? 36.4 : h('via') ? 34.6 : 35.2, 6);
        va('mano', h('orina') && !h('fondo') ? 0 : 1, 3);
        if (h('orina') || e.fin) return;
        const s = !h('garganta') ? 260 : !h('tubo') ? 160 : h('liquidos') ? 900 : 500;
        if (!e.leyendo) SIM_QUEMADURA.avanza(e, dt / s);
    },
    avanza(e, cuanto) {
        e.dano = Math.min(e.modo === 'guiado' ? .4 : 1, e.dano + cuanto);
        if (e.dano >= 1) e.fin = 'paro';
    },
    alAcertar: (e, id) => { if (id === 'tubo') e.dano = Math.min(e.dano, .3); },
    alFallar: (e) => SIM_QUEMADURA.avanza(e, .06),
    alUsar(e) {
        const h = (id) => simHecho(e, id);
        if (!h('tubo')) return 'Voz ronca, tos con hollín y pelos de la nariz quemados. Los dos pulmones suenan igual.';
        if (h('orina') && !h('fondo')) return 'La mano derecha está pálida y fría, y tarda en recuperar el color. El brazo se siente duro como una tabla.';
        if (h('fondo')) return 'La mano derecha está rosada y tibia. El corte sangra poco. El pecho se mueve bien.';
        return 'El tubo está en su sitio y el pecho se mueve bien. El frente del tronco tiene ampollas, y el brazo derecho está duro por todos lados.';
    }
};
const SIM_ANAFILAXIA = {
    id: 'anafilaxia',
    titulo: 'Anafilaxia',
    caso: 'Hombre de 34 años y 70 kg, sano y sin medicamentos. Recogía café cuando lo picó una abeja en el brazo derecho. A los pocos minutos se llenó de ronchas, sintió la garganta apretada y le empezó a pitar el pecho. Lo trajeron en moto al hospital rural. Ya tiene monitor.',
    aviso: SIM_TORAX.aviso,
    exito: 'Respira bien, tiene buena presión y va en camino a cuidado intensivo',
    despuesT: 'En el traslado y antes de darle salida',
    paro: 'La presión se cayó y los bronquios se cerraron. La adrenalina en el músculo va de primera, sin esperar la vía ni otros medicamentos.',
    fuentes: [
        ['Consejo de Reanimación del Reino Unido 2021: tratamiento de la anafilaxia', 'https://www.resus.org.uk/sites/default/files/2021-05/Emergency%20Treatment%20of%20Anaphylaxis%20May%202021_0.pdf'],
        ['NICE 2026: muestras de triptasa', 'https://www.nice.org.uk/guidance/ng258/chapter/Timing-of-blood-samples'],
        ['NICE 2026: tiempo de observación', 'https://www.nice.org.uk/guidance/ng258/chapter/Period-of-observation'],
        ['NICE 2026: salida del hospital', 'https://www.nice.org.uk/guidance/ng258/chapter/Discharge-from-AE-or-inpatient-care']
    ],
    herramientas: [
        { id: 'examinar', t: 'Examinar', i: 'fa-stethoscope', libre: 1 },
        { id: 'adrenalina', t: 'Adrenalina', i: 'fa-syringe', no: 'La adrenalina en el músculo va apenas la reconoces, y se repite a los 5 minutos si no mejora.' },
        { id: 'aguijon', t: 'Quitar el aguijón', i: 'fa-bug', no: 'El aguijón se quita pronto, pero sin demorar la adrenalina.' },
        { id: 'oxigeno', t: 'Oxígeno', i: 'fa-mask-ventilator', no: 'El oxígeno va apenas puedas, después de la adrenalina y de acostarlo.' },
        { id: 'cateter', t: 'Vía venosa', i: 'fa-droplet', no: 'La adrenalina en el músculo no necesita vía. No la demores por buscar una vena.' },
        { id: 'suero', t: 'Suero rápido', i: 'fa-bottle-water', no: 'El suero necesita una vía. Va si la presión está baja, después de la adrenalina.' },
        { id: 'nebulizador', t: 'Nebulizar', i: 'fa-wind', no: 'El salbutamol ayuda con el pito, pero no reemplaza la adrenalina.' },
        { id: 'bomba', t: 'Bomba de infusión', i: 'fa-gauge-high', no: 'La adrenalina por bomba es solo si no mejora con dos dosis en el músculo.' },
        { id: 'muestra', t: 'Tomar muestra', i: 'fa-vial', no: 'La muestra no puede demorar el tratamiento. Primero estabilízalo.' }
    ],
    pasos: [
        {
            id: 'reconocer', t: 'Reconocer', vista: 'general', pide: 'Tiene ronchas, voz apretada, pito en el pecho y 82/49 de presión. ¿Qué es?',
            guia: 'Empezó de repente y afecta la respiración y la circulación.',
            ops: [
                ['anafilaxia', 'Anafilaxia', 1, 'Aparece de repente y compromete la garganta, la respiración o la circulación. Casi siempre hay ronchas, pero pueden faltar. No esperes exámenes.'],
                ['alergia', 'Una alergia solo de la piel', 0, 'Si fuera solo piel, respiraría bien y tendría buena presión.'],
                ['asma', 'Una crisis de asma', 0, 'El asma no da ronchas ni baja la presión así. Si lo tratas solo como asma, le falta la adrenalina.']
            ]
        },
        {
            id: 'adrenalina', t: 'El primer medicamento', vista: 'general', tool: 'adrenalina', puntos: 0, pide: 'La ampolla de adrenalina tiene 1 mg en 1 mL. ¿Qué le pones?',
            guia: 'Es lo que salva la vida, y se pone en el músculo.',
            ops: [
                ['media', '0,5 mg en el músculo: media ampolla, sin diluir', 1, 'Es la dosis desde los 12 años. Si es un niño pequeño para su edad o que no ha entrado en la pubertad, 0,3 mg.'],
                ['vena', '1 mg directo en la vena', 0, 'Esa es la dosis del paro. Con el corazón latiendo puede causar una arritmia, un infarto o un derrame.'],
                ['corticoide', 'Hidrocortisona y clorfeniramina, y esperar', 0, 'No quitan el cierre de los bronquios ni suben la presión. Lo primero es la adrenalina.']
            ]
        },
        {
            id: 'sitio', t: '¿Dónde?', vista: 'cuerpo', tool: 'adrenalina', pide: '¿En qué parte la pones?',
            guia: 'Busca un músculo grande y fácil de alcanzar.',
            ops: [
                ['muslo', 'En el muslo: cara de adelante y afuera, en el tercio medio', 1, 'Es el mejor sitio para la adrenalina en el músculo.'],
                ['hombro', 'En el hombro', 0, 'El sitio recomendado es el muslo, en la cara de adelante y afuera.'],
                ['barriga', 'En la barriga, debajo de la piel', 0, 'Debajo de la piel funciona menos. Debe quedar en el músculo.']
            ]
        },
        {
            id: 'hondo', t: '¿Qué tan hondo?', vista: 'aguja', pide: '¿Hasta dónde llega la aguja?',
            guia: 'Mira las capas: piel, grasa y músculo.',
            ops: [
                ['musculo', 'Hasta el músculo, con una aguja de 25 mm', 1, 'Sirve para todas las edades. En algunos adultos hace falta una de 38 mm. Anota la hora: en 5 minutos lo vuelves a revisar.'],
                ['grasa', 'Hasta la grasa, con aguja corta de insulina', 0, 'En la grasa funciona menos. Usa una aguja que alcance el músculo.'],
                ['piel', 'Apenas debajo de la piel, haciendo una ampollita', 0, 'Así se ponen las pruebas de alergia. Aquí debe llegar al músculo.']
            ]
        },
        {
            id: 'acostar', t: 'La posición', vista: 'lado', pide: 'Está mareado y quiere pararse para respirar mejor. ¿Cómo lo pones?',
            guia: 'Tiene la presión baja: la sangre debe volver al corazón.',
            ops: [
                ['piernas', 'Acostado, con las piernas elevadas', 1, 'Ayuda a que la sangre vuelva al corazón. Si lo que más le molesta es respirar, déjalo medio sentado. Una embarazada va sobre el lado izquierdo.'],
                ['caminar', 'Que camine hasta la sala de procedimientos', 0, 'No puede caminar. Pararse de golpe puede matarlo en minutos.'],
                ['sentado', 'Sentado en el borde, con los pies colgando', 0, 'Con 82/49, sentarse de golpe puede dejar el corazón sin sangre.']
            ]
        },
        {
            id: 'aguijon', t: 'El aguijón', vista: 'picadura', tool: 'aguijon', puntos: 0, pide: 'Todavía tiene el aguijón en el brazo. ¿Qué haces?',
            guia: 'Quitar lo que causó la reacción ayuda, si no demora lo demás.',
            ops: [
                ['ya', 'Quitarlo de una vez, con lo que tengas a mano', 1, 'Importa más quitarlo pronto que la forma de hacerlo. Si la causa fuera un medicamento en la vena, se cierra ya.'],
                ['pinza', 'Buscar una pinza estéril, aunque se demore', 0, 'La demora es peor que quitarlo con una técnica imperfecta.'],
                ['dejar', 'Dejarlo hasta que esté estable', 0, 'Quitarlo toma un segundo, y la adrenalina ya está puesta.']
            ]
        },
        {
            id: 'aire', t: 'Oxígeno', vista: 'cara', tool: 'oxigeno', puntos: 0, pide: 'Satura 90 %. ¿Cómo le das oxígeno?',
            guia: 'Al comienzo se da la mayor concentración posible.',
            ops: [
                ['reservorio', 'Mascarilla con bolsa de reserva, a flujo alto', 1, 'Después se ajusta para que sature entre 94 y 98 %. Si la garganta se sigue cerrando, llama a quien más sepa intubar.'],
                ['canula', 'Cánula nasal a 2 litros', 0, 'Es muy poco para empezar. Usa la mascarilla con bolsa de reserva.'],
                ['nada', 'Nada: la adrenalina lo sube', 0, 'La adrenalina ayuda, pero mientras tanto necesita oxígeno.']
            ]
        },
        {
            id: 'via', t: 'Vía venosa', vista: 'vena', tool: 'cateter', guia: 'La presión sigue baja y va a necesitar líquidos.',
            ops: [['poner', 'Poner una vía gruesa en el brazo izquierdo', 1, 'Si no la consigues rápido, usa la vía por el hueso. Mientras la buscas, no olvides la hora de la segunda dosis.']]
        },
        {
            id: 'suero', t: 'Los líquidos', vista: 'vena', tool: 'suero', puntos: 0, pide: 'Está en 90/54. ¿Qué le pasas?',
            guia: 'En minutos, buena parte del líquido de la sangre se sale de los vasos.',
            ops: [
                ['bolo', '500 mL de solución salina o Ringer, a chorro', 1, 'En adultos son 500 a 1.000 mL, y se repite según responda. En niños, 10 mL por kilo.'],
                ['dextrosa', 'Dextrosa al 5 % a goteo lento', 0, 'La dextrosa no sirve para subir la presión. Va suero sin azúcar, y rápido.'],
                ['coloide', 'Un coloide', 0, 'No se recomiendan: ellos mismos pueden causar anafilaxia.']
            ]
        },
        {
            id: 'segunda', t: 'A los 5 minutos', vista: 'general', tool: 'adrenalina', puntos: 0, pide: 'Pasaron 5 minutos. Sigue con pito y con la presión baja. ¿Qué haces?',
            guia: 'La adrenalina en el músculo hace su mayor efecto entre los 5 y los 10 minutos.',
            ops: [
                ['repetir', 'Repetir 0,5 mg en el músculo', 1, 'Se repite a los 5 minutos si no mejora la respiración o la presión. Puedes usar el otro muslo.'],
                ['esperar', 'Esperar media hora a que haga efecto', 0, 'A los 5 minutos ya debería mejorar. Quedarse corto con la adrenalina cuesta vidas.'],
                ['chorro', 'Ponerla ahora en la vena, a chorro', 0, 'A chorro en la vena es para el paro o para especialistas con experiencia. En el músculo es más segura.']
            ]
        },
        {
            id: 'pito', t: 'El pito', vista: 'bronquio', tool: 'nebulizador', puntos: 0, pide: 'Todavía le pita el pecho. ¿Qué nebulizas?',
            guia: 'Así se ve un bronquio por dentro: el músculo está apretado y la pared, hinchada.',
            ops: [
                ['salbutamol', 'Salbutamol 5 mg', 1, 'Relaja el músculo del bronquio. Es un apoyo: no sube la presión ni reemplaza la adrenalina.'],
                ['suero', 'Solo solución salina', 0, 'No abre los bronquios.'],
                ['magnesio', 'Mejor sulfato de magnesio en la vena', 0, 'No es la primera opción aquí: abre los vasos y puede bajar más la presión.']
            ]
        },
        {
            id: 'antialergicos', t: 'Los antialérgicos', vista: 'pecho', pide: 'Te ofrecen clorfeniramina e hidrocortisona en la vena. ¿Qué haces?',
            guia: 'Pregúntate si ayudan a respirar o a subir la presión.',
            ops: [
                ['luego', 'Dejarlas por ahora y seguir con adrenalina y líquidos', 1, 'El antialérgico solo quita las ronchas y la rasquiña: cuando esté estable, uno por boca que no dé sueño. El corticoide no se usa de rutina.'],
                ['ambas', 'Ponerlas ya, para evitar que la reacción vuelva', 0, 'No hay prueba de que lo eviten. El antialérgico en la vena puede bajar la presión.'],
                ['cambio', 'Ponerlas y suspender la adrenalina', 0, 'La adrenalina es el tratamiento. Las otras dos no la reemplazan.']
            ]
        },
        {
            id: 'goteo', t: 'Si no mejora', vista: 'bomba', tool: 'bomba', puntos: 0, pide: 'Con dos dosis y 1.000 mL de suero sigue con pito y 94/56. Por teléfono, el intensivista indica adrenalina por bomba. ¿Cómo la preparas?',
            guia: 'La bomba va con monitor todo el tiempo y con ayuda de un experto. Se empieza con 0,5 mL por kilo por hora.',
            ops: [
                ['bomba', '1 mg en 100 mL de solución salina, a 35 mL por hora', 1, 'Son 70 kg × 0,5. Si está grave, muy hipotenso o sin oxígeno, se empieza con el doble. Presión cada 5 minutos, en el otro brazo.'],
                ['pura', '1 mg sin diluir, en la vena, en un minuto', 0, 'Es una dosis de paro. Con el corazón latiendo puede matarlo.'],
                ['libre', '1 mg en 100 mL, a chorro y sin bomba', 0, 'Le pasaría todo en minutos. Si no tienes bomba ni monitor, sigue con 0,5 mg en el músculo cada 5 minutos.']
            ]
        },
        {
            id: 'exceso', t: 'Algo cambió', vista: 'bomba', pide: 'Ya no le pita el pecho, pero tiembla, está pálido, con pulso de 148 y 184/104 de presión. ¿Qué haces?',
            guia: 'La reacción mejoró. Piensa en qué más le puede dar esos signos.',
            ops: [
                ['bajar', 'Bajar el goteo de adrenalina', 1, 'Pulso rápido, temblor y palidez con presión alta: es exceso de adrenalina. Si es grave, se detiene. Busca la dosis más baja que lo mantenga bien.'],
                ['subir', 'Subir el goteo: sigue grave', 0, 'La presión alta y el pecho sin pito dicen lo contrario. Más adrenalina puede causar una arritmia o un infarto.'],
                ['otra', 'Ponerle otra dosis en el músculo', 0, 'Ya tiene de más. La palidez viene de la adrenalina, no de la alergia.']
            ]
        },
        {
            id: 'triptasa', t: 'La muestra de sangre', vista: 'vena', tool: 'muestra', puntos: 0, pide: 'Ya está estable. ¿Cuándo tomas la triptasa, para confirmar después qué fue?',
            guia: 'La triptasa sube con la reacción y luego baja.',
            ops: [
                ['dos', 'Una ya y otra entre 1 y 2 horas desde que empezó', 1, 'La segunda, máximo a las 4 horas. Anota la hora de cada una. Un resultado normal no descarta la anafilaxia.'],
                ['manana', 'Una sola, mañana en ayunas', 0, 'Para mañana ya habrá bajado. La segunda se toma máximo a las 4 horas.'],
                ['antes', 'Se debía tomar antes de tratarlo', 0, 'Nada debe demorar la adrenalina. La muestra se toma después de empezar el tratamiento.']
            ]
        },
        {
            id: 'parar', t: 'Se siente bien', vista: 'general', pide: 'Dice que ya está bien y quiere ir caminando al baño. ¿Qué haces?',
            guia: 'Todavía tiene la adrenalina pasando por la vena.',
            ops: [
                ['pato', 'Que siga acostado, y llevarle el pato a la cama', 1, 'Aunque se sienta bien, no se para ni cambia de posición de golpe. Antes de darle salida, lo ayudas a pararse y miras si se marea.'],
                ['solo', 'Dejarlo ir, si alguien lo acompaña', 0, 'Pararse de golpe puede tumbarle la presión y detener el corazón, aunque vaya acompañado.'],
                ['quitar', 'Quitarle la bomba un momento para que vaya', 0, 'La reacción puede volver. La adrenalina se baja poco a poco, no de golpe.']
            ]
        },
        {
            id: 'remitir', t: '¿A dónde va?', vista: 'general', pide: 'Respira bien y tiene buena presión. ¿Qué sigue?',
            guia: 'Necesitó dos dosis y adrenalina por bomba.',
            ops: [
                ['uci', 'Remitirlo a cuidado intensivo, con la bomba y el monitor', 1, 'Después de una reacción grave se observa mínimo 12 horas desde que no tiene síntomas, porque puede volver sin otra picadura.'],
                ['casa', 'Darle salida en 2 horas', 0, 'Eso es para quien mejoró pronto con una sola dosis, sabe usar su autoinyector y tiene quien lo acompañe.'],
                ['seis', 'Observarlo 6 horas aquí y darle salida', 0, 'Seis horas es para quien necesitó dos dosis. Este caso fue más grave.']
            ]
        }
    ],
    despues: [
        'Lleva adrenalina lista para el camino. Si se acaba la infusión o no se puede usar, 0,5 mg en el músculo cada 5 minutos mientras siga grave.',
        'Si toma un betabloqueador y no responde a la adrenalina ni a los líquidos, piensa en glucagón.',
        'Adrenalina en el músculo en niños: 0,3 mg de 6 a 12 años; 0,15 mg de 6 meses a 6 años; 0,1 a 0,15 mg en menores de 6 meses.',
        'Antes de la salida: explícale los signos de alarma, cómo evitar las picaduras y que la reacción puede volver.',
        'Fórmulale dos autoinyectores de adrenalina, si los hay, enséñale a usarlos y remítelo a alergología.'
    ],

    /* Paciente: dano, de 0 a 1, es lo que sufre sin tratamiento; cierre, de 0 a 1, qué tan apretado está el bronquio; ronchas, de 0 a 1, la piel. */
    inicio: () => ({ dano: 0, fc: 128, pas: 82, spo2: 90, fr: 32, cierre: .85, ronchas: 1 }),
    vitales: (e) => ({ ritmo: 'normal', fc: Math.round(e.fc), pas: Math.round(e.pas), pad: Math.round(e.pas * (e.pas > 150 ? .565 : .6)), spo2: Math.round(e.spo2), fr: Math.round(e.fr), extra: null }),
    tiempo(e, dt, va) {
        const h = (id) => simHecho(e, id), exceso = h('goteo') && !h('exceso'), bien = h('goteo');
        va('pas', exceso ? 184 : bien ? 122 : h('suero') ? 94 : h('acostar') ? 90 : h('hondo') ? 86 : 82 - 14 * e.dano, exceso ? .07 : .3);
        va('fc', exceso ? 148 : bien ? 96 : h('segunda') ? 116 : h('hondo') ? 122 : 128 + 10 * e.dano, exceso ? .14 : .4);
        va('spo2', bien ? 97 : h('pito') ? 95 : h('aire') ? 94 : 90 - 12 * e.dano, 1.2);
        va('fr', bien ? 18 : h('pito') ? 24 : h('hondo') ? 28 : 32, 1);
        va('cierre', bien ? .05 : h('pito') ? .2 : h('segunda') ? .7 : h('hondo') ? .75 : .85, 9);
        va('ronchas', h('triptasa') ? .15 : bien ? .4 : h('segunda') ? .75 : 1, 14);
        if (bien || e.fin) return;
        const s = !h('hondo') ? 170 : !h('segunda') ? 330 : 500;
        if (!e.leyendo) SIM_ANAFILAXIA.avanza(e, dt / s);
    },
    avanza(e, cuanto) {
        e.dano = Math.min(e.modo === 'guiado' ? .4 : 1, e.dano + cuanto);
        if (e.dano >= 1) e.fin = 'paro';
    },
    alAcertar: (e, id) => { if (id === 'hondo') e.dano = Math.min(e.dano, .35); },
    alFallar: (e) => SIM_ANAFILAXIA.avanza(e, .06),
    alUsar(e) {
        const h = (id) => simHecho(e, id);
        if (!h('hondo')) return 'Pito en los dos pulmones, labios hinchados y voz apretada. Ronchas en todo el cuerpo. El pulso es rápido y débil.';
        if (!h('goteo')) return 'Le sigue pitando el pecho al botar el aire. El pulso es rápido y la piel está caliente.';
        if (!h('exceso')) return 'Los pulmones suenan limpios. Está pálido, con temblor en las manos y el pulso muy rápido y fuerte.';
        return 'Respira tranquilo y habla sin dificultad. Las ronchas se están borrando.';
    }
};
const SIM_ASMA = {
    id: 'asma',
    titulo: 'Crisis asmática grave',
    caso: 'Hombre de 24 años y 60 kg, con asma desde niño. Solo usa salbutamol cuando se ahoga y ayer gastó medio inhalador. Lleva dos días con gripa y desde anoche no puede respirar. Llega al hospital rural sentado, porque acostado se ahoga más. Ya tiene monitor.',
    aviso: SIM_TORAX.aviso,
    exito: 'Va en camino a cuidado intensivo, bien ventilado y sin aire atrapado',
    despuesT: 'En el traslado, y si tu paciente mejora sin tubo',
    paro: 'Se agotó y el corazón se detuvo. En el asma grave, el salbutamol con ipratropio va en los primeros minutos, y el tubo, antes de que deje de respirar.',
    fuentes: [
        ['GINA 2026: crisis de asma', 'https://ginasthma.org/2026-gina-strategy-report/'],
        ['Guía británica SIGN 158: asma aguda', 'https://www.sign.ac.uk/media/1773/sign158-updated.pdf'],
        ['Gayen 2024: asma grave en cuidado intensivo', 'https://doi.org/10.3390/jcm13030859'],
        ['La Via 2022: ketamina en asma', 'https://doi.org/10.1007/s00228-022-03374-3'],
        ['Guihard 2019: dosis de rocuronio', 'https://doi.org/10.1001/jama.2019.18254']
    ],
    herramientas: [
        { id: 'examinar', t: 'Examinar', i: 'fa-stethoscope', libre: 1 },
        { id: 'oxigeno', t: 'Oxígeno', i: 'fa-mask-ventilator', no: 'El oxígeno va de primero, ajustado a la saturación. Aquí falta otra cosa.' },
        { id: 'nebulizador', t: 'Nebulizar', i: 'fa-wind', no: 'La nebulización va apenas tenga oxígeno, y se repite cada 20 a 30 minutos en la primera hora.' },
        { id: 'corticoide', t: 'Corticoide', i: 'fa-pills', no: 'El corticoide va en la primera hora, pero no abre el bronquio de inmediato.' },
        { id: 'cateter', t: 'Vía venosa', i: 'fa-droplet', no: 'La vía sirve para el magnesio. No demores el oxígeno ni la nebulización por buscarla.' },
        { id: 'magnesio', t: 'Sulfato de magnesio', i: 'fa-gauge-high', no: 'El magnesio no es lo primero: va si no responde a la nebulización y ya tiene vía.' },
        { id: 'gases', t: 'Gases arteriales', i: 'fa-vial', no: 'Los gases no son de rutina. Sirven si no mejora o si empeora, y no demoran el tratamiento.' },
        { id: 'farmacos', t: 'Dormir e intubar', i: 'fa-syringe', no: 'Intubar a un asmático es difícil y riesgoso. Se hace cuando se está agotando, no antes.' },
        { id: 'ventilador', t: 'Ventilador', i: 'fa-lungs', no: 'El ventilador se ajusta cuando ya tenga el tubo.' }
    ],
    pasos: [
        {
            id: 'gravedad', t: '¿Qué tan grave es?', vista: 'general', pide: 'Habla palabra por palabra, hunde el cuello al respirar, tiene pulso de 128 y satura 88 %. ¿Cómo la clasificas?',
            guia: 'Mira cómo habla, el cuello, el pulso, la respiración y la saturación.',
            ops: [
                ['grave', 'Crisis grave', 1, 'No logra hablar en frases, no puede acostarse, respira a más de 30 y satura menos de 92 %. Si además hay sueño, confusión o el pecho no suena, está en peligro de muerte.'],
                ['moderada', 'Crisis moderada', 0, 'En la moderada habla en frases cortas y satura 92 % o más. Él solo dice palabras y satura 88 %.'],
                ['ansiedad', 'Ansiedad', 0, 'Está angustiado porque no puede respirar. Satura 88 %: no es ansiedad.']
            ]
        },
        {
            id: 'oxigeno', t: 'Oxígeno', vista: 'cara', tool: 'oxigeno', puntos: 0, pide: 'Satura 88 %. ¿Cómo le das oxígeno?',
            guia: 'Ni le puede faltar ni conviene pasarse.',
            ops: [
                ['ajustado', 'Con cánula o mascarilla, ajustado para que sature 92 a 95 %', 1, 'Así les va mejor que con oxígeno al 100 %. En niños de 5 años o menos la meta es 92 % o más. En una ciudad alta la saturación normal es más baja. Si no tienes saturómetro, dáselo igual.'],
                ['todo', 'Al 100 % todo el tiempo, sature lo que sature', 0, 'En crisis graves, el oxígeno al 100 % dio peores resultados que el ajustado a la saturación.'],
                ['nada', 'Nada: con el salbutamol sube solo', 0, 'Satura 88 %. El salbutamol ayuda, pero necesita oxígeno desde ya.']
            ]
        },
        {
            id: 'nebulizar', t: 'Abrir los bronquios', vista: 'cara', tool: 'nebulizador', puntos: 0, pide: '¿Qué nebulizas?',
            guia: 'En una crisis grave se combinan dos medicamentos, con el nebulizador conectado al oxígeno.',
            ops: [
                ['ambos', 'Salbutamol 5 mg e ipratropio 0,25 mg', 1, 'Juntos abren más el bronquio y evitan hospitalizaciones. Se repiten hasta 3 veces, cada 20 a 30 minutos. La guía británica usa 0,5 mg de ipratropio. Sin nebulizador: 6 a 10 inhalaciones de salbutamol y 4 de ipratropio, con inhalocámara.'],
                ['solo', 'Solo ipratropio', 0, 'El ipratropio es un apoyo y tarda más. El principal es el salbutamol.'],
                ['adrenalina', 'Mejor adrenalina en el músculo', 0, 'La adrenalina es para la crisis con anafilaxia: ronchas, hinchazón o presión baja. Aquí no va de rutina.']
            ]
        },
        {
            id: 'corticoide', t: 'La hinchazón', vista: 'bronquio', tool: 'corticoide', puntos: 0, pide: 'El salbutamol relaja el músculo, pero la pared sigue hinchada y con moco. ¿Qué le das?',
            guia: 'Así se ve el bronquio por dentro. La hinchazón tarda horas en bajar, por eso se trata temprano.',
            ops: [
                ['prednisolona', 'Prednisolona 50 mg por boca, ya', 1, 'Va en la primera hora, porque tarda mínimo 4 horas en hacer efecto. Por boca sirve igual que en la vena. Si no puede tragar o vomita: hidrocortisona 100 mg en la vena cada 6 horas.'],
                ['antibiotico', 'Un antibiótico', 0, 'La mayoría de estas crisis son por virus. El antibiótico va solo si hay señales claras de infección en el pulmón.'],
                ['esperar', 'Nada todavía: ver si basta con nebulizar', 0, 'Si esperas, el efecto llega más tarde. En una crisis grave el corticoide va en la primera hora.']
            ]
        },
        {
            id: 'via', t: 'Una hora después', vista: 'vena', tool: 'cateter', guia: 'Van tres nebulizaciones. Mejoró muy poco: sigue hablando en palabras y hundiendo el cuello.',
            ops: [['poner', 'Poner una vía en el brazo izquierdo', 1, 'La respuesta en la primera hora predice mejor que la llegada si se debe hospitalizar. Él no mejoró: necesita algo más.']]
        },
        {
            id: 'magnesio', t: 'Si no responde', vista: 'bomba', tool: 'magnesio', puntos: 0, pide: 'Tienes ampollas de sulfato de magnesio al 20 %, de 2 g en 10 mL. ¿Qué pasas?',
            guia: 'Es una sola dosis, y no puede pasar de golpe.',
            ops: [
                ['lento', '2 g completados a 100 mL de solución salina, en 20 minutos', 1, 'En la bomba son 300 mL por hora. Relaja el músculo del bronquio y evita algunas hospitalizaciones. Vigila la presión mientras pasa.'],
                ['golpe', '2 g directo en la vena, en un minuto', 0, 'Muy rápido puede bajar la presión. Va en 20 minutos.'],
                ['aminofilina', 'Mejor aminofilina en la vena', 0, 'No abre más el bronquio y puede causar vómito y arritmias graves. No se recomienda.']
            ]
        },
        {
            id: 'silencio', t: 'Ya no pita', vista: 'alveolos', pide: 'Ahora está callado y con sueño. Respira 14 veces por minuto y ya no le oyes pitos. ¿Qué pasó?',
            guia: 'Mira los alvéolos: están llenos de aire que no logra salir.',
            ops: [
                ['agota', 'Se está agotando: casi no le pasa aire', 1, 'Para que suene un pito tiene que pasar aire. El pecho silencioso, el sueño y la respiración lenta son señales de peligro de muerte. Pide ayuda ya.'],
                ['mejoro', 'Mejoró: ya no pita y respira tranquilo', 0, 'Si mejorara, hablaría mejor y saturaría más. Tiene sueño y satura menos.'],
                ['sedante', 'Está cansado: ponerle un sedante para que duerma', 0, 'Un sedante le quita la poca fuerza que le queda para respirar. En una crisis de asma se evitan.']
            ]
        },
        {
            id: 'gases', t: 'Los gases', vista: 'muneca', tool: 'gases', puntos: 0, pide: 'El CO₂ en la arteria salió en 44, dentro de lo normal. ¿Cómo lo interpretas?',
            guia: 'Alguien que respira rápido bota mucho CO₂ y lo tiene bajo.',
            ops: [
                ['alarma', 'Es una alarma: debería estar bajo', 1, 'En una crisis el CO₂ suele estar por debajo de 40. Si es normal o alto, ya no logra botarlo. Más de 45 ya es falla respiratoria.'],
                ['normal', 'Es normal: puede ir a observación', 0, 'En él, un CO₂ «normal» quiere decir que se está cansando.'],
                ['bajo', 'Está bajo: que respire en una bolsa', 0, 'No está bajo. Respirar en una bolsa le quitaría oxígeno.']
            ]
        },
        {
            id: 'neumotorax', t: 'Antes del tubo', vista: 'pecho', pide: 'Empeoró de repente. ¿Qué debes descartar mientras alistas todo?',
            guia: 'El aire atrapado puede romper el pulmón.',
            ops: [
                ['buscar', 'Un neumotórax: comparar los dos lados y hacer ecografía o radiografía portátil', 1, 'Los dos lados se mueven y suenan igual de poco, y la ecografía no muestra neumotórax. La radiografía no es de rutina en el asma, pero aquí sí: no mejora y va a necesitar ventilador.'],
                ['tubo', 'Nada: poner un tubo de tórax en cada lado por si acaso', 0, 'Sin señales de neumotórax, el tubo le puede dañar el pulmón, que está muy inflado.'],
                ['tomografia', 'Un tromboembolismo: llevarlo a tomografía', 0, 'No está para salir de la sala. Primero asegura la respiración.']
            ]
        },
        {
            id: 'decidir', t: 'La decisión', vista: 'cara', pide: 'Se duerme, satura 89 % y hace poco esfuerzo. ¿Qué haces?',
            guia: 'Piensa si puede proteger su garganta y cuánto más va a aguantar.',
            ops: [
                ['intubar', 'Intubarlo ya, con la persona de más experiencia', 1, 'Es difícil y la presión puede caer: ten líquidos corriendo. No suspendas la nebulización mientras alistas todo.'],
                ['mascara', 'Ventilación con mascarilla, y sedarlo para que la aguante', 0, 'La evidencia en asma es débil, y con sueño no sirve: puede vomitar y ahogarse. Nunca se seda a alguien para eso.'],
                ['otra', 'Otra hora de nebulizaciones', 0, 'No tiene otra hora. Si esperas, lo intubas en paro.']
            ]
        },
        {
            id: 'farmacos', t: 'Dormirlo', vista: 'vena', tool: 'farmacos', puntos: 0, pide: 'Pesa 60 kg y tiene 112/68 de presión. ¿Qué le pones?',
            guia: 'Van dos medicamentos: uno para dormirlo y otro para relajarlo.',
            ops: [
                ['dos', 'Ketamina 60 mg y rocuronio 72 mg', 1, 'Son 1 mg por kilo y 1,2 mg por kilo. La ketamina casi no baja la presión. Puede relajar el bronquio, pero no se ha demostrado que mejore la crisis.'],
                ['solo', 'Solo rocuronio 72 mg', 0, 'Quedaría paralizado y despierto. Primero va el que lo duerme.'],
                ['midazolam', 'Solo midazolam, poco a poco', 0, 'Le quita la respiración sin dejarlo listo para el tubo, y le baja la presión.']
            ]
        },
        {
            id: 'frecuencia', t: 'El ventilador', vista: 'ventilador', tool: 'ventilador', puntos: 0, pide: 'Está programado a 28 por minuto. Mira la curva: no alcanza a bajar antes de la siguiente respiración. ¿Cómo lo programas?',
            guia: 'Con el bronquio cerrado, el aire entra pero sale muy despacio. Necesita tiempo.',
            ops: [
                ['lento', '12 por minuto, volumen bajo y mucho tiempo para botar el aire', 1, 'La espiración debe durar 4 a 5 veces lo que dura la inspiración. Así la curva llega abajo. Mantén la presión meseta en menos de 30.'],
                ['rapido', 'Más rápido, a 35 por minuto, para bajar el CO₂', 0, 'Queda menos tiempo para que salga. El pulmón se infla más, la presión cae y se puede romper.'],
                ['peep', 'Dejarlo en 28 y subir el PEEP a 15', 0, 'Con el pulmón ya inflado, más PEEP lo infla más y puede bajar la presión.']
            ]
        },
        {
            id: 'co2', t: 'El CO₂ sube', vista: 'ventilador', pide: 'Ahora satura 95 %, con CO₂ de 65 y pH de 7,24. ¿Qué haces?',
            guia: 'Decide qué es más peligroso: el CO₂ alto o el aire atrapado.',
            ops: [
                ['tolerar', 'Tolerarlo y seguir a 12 por minuto', 1, 'Un CO₂ alto se tolera bien mientras el bronquio abre. Con pH por encima de 7,20 y el corazón estable, no hace falta corregirlo.'],
                ['subir', 'Subir a 28 por minuto hasta que sea normal', 0, 'Corregirías un número y volverías a atrapar aire, que es lo que mata.'],
                ['bicarbonato', 'Pasar bicarbonato de una vez', 0, 'El bicarbonato se convierte en más CO₂. Se piensa en él con pH por debajo de 7,20.']
            ]
        },
        {
            id: 'desconectar', t: 'Se cae la presión', vista: 'alveolos', pide: 'Al pasarlo a la camilla de traslado lo ventilaron rápido con la bolsa. La presión cayó a 64/38. ¿Qué haces primero?',
            guia: 'Los alvéolos, llenos de aire, aprietan el corazón y no dejan que se llene.',
            ops: [
                ['soltar', 'Desconectar el tubo 30 a 60 segundos y dejar salir el aire', 1, 'Al salir el aire, el corazón se vuelve a llenar. Si no sube, pasa líquidos y busca un neumotórax. Después, vuelve a ventilar despacio.'],
                ['rapido', 'Ventilar más rápido con la bolsa', 0, 'Eso fue lo que lo dejó así: cada respiración atrapa más aire.'],
                ['noradrenalina', 'Noradrenalina, y seguir igual con la bolsa', 0, 'No quita la causa. Mientras el pecho siga lleno de aire, el corazón no se llena.']
            ]
        },
        {
            id: 'remitir', t: '¿A dónde va?', vista: 'general', pide: 'Presión de 110/66, satura 95 %. ¿Qué sigue?',
            guia: 'El bronquio todavía está cerrado: puede volver a pasar en el camino.',
            ops: [
                ['uci', 'Cuidado intensivo, con alguien que sepa manejar el tubo', 1, 'Sigue con salbutamol por el tubo, corticoide, sedación y ventilación lenta. Dile a quien lo lleve que, si cae la presión, primero lo desconecte.'],
                ['despertar', 'Despertarlo y quitarle el tubo aquí', 0, 'El bronquio tarda horas en abrir. Si lo quitas ahora, se vuelve a agotar.'],
                ['piso', 'Hospitalizarlo en el piso de tu hospital', 0, 'Necesita ventilador, gases y vigilancia continua.']
            ]
        }
    ],
    despues: [
        'En el camino: sedación continua, ventilación lenta y equipo a la mano para un neumotórax.',
        'Mide el potasio: el salbutamol y el corticoide lo bajan.',
        'Si mejora sin tubo, puede salir si pasa 1 a 2 horas bien sin salbutamol, satura 92 % o más sin oxígeno, sopla más del 70 % de su mejor flujo y tiene apoyo en casa.',
        'Al salir: prednisolona 40 a 50 mg al día por 5 a 7 días y un inhalador con corticoide, ojalá con formoterol. Nunca solo salbutamol.',
        'Revisa cómo usa el inhalador, entrégale un plan escrito y cítalo entre 2 y 7 días.'
    ],

    /* Paciente: dano, de 0 a 1, es lo que sufre sin tratamiento; cierre, de 0 a 1, qué tan apretado está el bronquio; atrapa, de 0 a 1, el aire que no sale; esfuerzo, de 0 a 1, cuánto hunde el cuello. */
    inicio: () => ({ dano: 0, fc: 128, pas: 134, spo2: 88, fr: 34, cierre: .85, atrapa: .55, esfuerzo: 1 }),
    vitales: (e) => ({ ritmo: 'normal', fc: Math.round(e.fc), pas: Math.round(e.pas), pad: Math.round(e.pas * .6), spo2: Math.round(e.spo2), fr: Math.round(e.fr), extra: null }),
    tiempo(e, dt, va) {
        const h = (id) => simHecho(e, id), solto = h('desconectar'), choque = h('co2') && !solto, lento = h('frecuencia'), tubo = h('farmacos'), agota = h('magnesio') && !tubo;
        va('fc', choque ? 144 : solto ? 108 : lento ? 114 : tubo ? 124 : agota ? 138 : h('nebulizar') ? 124 : 128 + 14 * e.dano, choque ? .15 : .4);
        va('pas', choque ? 64 : solto ? 110 : lento ? 108 : tubo ? 98 : agota ? 112 : 134, choque || solto ? .08 : .3);
        va('spo2', choque ? 90 : tubo ? 95 : agota ? 89 - 10 * e.dano : h('oxigeno') ? 93 : 88 - 10 * e.dano, 1.1);
        va('fr', choque ? 30 : lento ? 12 : tubo ? 28 : agota ? 14 : h('nebulizar') ? 31 : 34, .5);
        va('cierre', solto ? .55 : tubo ? .72 : agota ? .97 : h('nebulizar') ? .74 : .85, 9);
        va('atrapa', choque ? 1 : solto ? .25 : lento ? .4 : tubo ? .8 : agota ? 1 : .55, solto ? 5 : 7);
        va('esfuerzo', tubo ? 0 : agota ? .3 : h('nebulizar') ? .8 : 1, 4);
        if (solto || (tubo && !choque) || e.fin) return;
        const s = choque ? 150 : agota ? 330 : !h('nebulizar') ? 170 : 420;
        if (!e.leyendo) SIM_ASMA.avanza(e, dt / s);
    },
    avanza(e, cuanto) {
        e.dano = Math.min(e.modo === 'guiado' ? .4 : 1, e.dano + cuanto);
        if (e.dano >= 1) e.fin = 'paro';
    },
    alAcertar: (e, id) => { if (id === 'nebulizar' || id === 'farmacos') e.dano = Math.min(e.dano, .25); },
    alFallar: (e) => SIM_ASMA.avanza(e, .06),
    alUsar(e) {
        const h = (id) => simHecho(e, id);
        if (!h('nebulizar')) return 'Pitos en los dos pulmones, sobre todo al botar el aire. Hunde el cuello y los espacios entre las costillas. No tiene ronchas ni hinchazón.';
        if (!h('magnesio')) return 'Siguen los pitos en los dos pulmones. Entra un poco más de aire, pero todavía hunde el cuello.';
        if (!h('farmacos')) return 'Casi no entra aire en ninguno de los dos lados y no hay pitos. Responde poco. La tráquea está en el centro.';
        if (h('co2') && !h('desconectar')) return 'El pecho está muy inflado y casi no se mueve. El pulso es muy débil.';
        return 'El tubo está en su sitio y entra aire en los dos lados. Todavía hay pitos.';
    }
};
const SIM_CASOS = { torax: SIM_TORAX, intubacion: SIM_INTUBACION, paro: SIM_PARO, parto: SIM_PARTO, neonatal: SIM_NEONATAL, trauma: SIM_TRAUMA, sutura: SIM_SUTURA, infarto: SIM_INFARTO, serpiente: SIM_SERPIENTE, eclampsia: SIM_ECLAMPSIA, quemadura: SIM_QUEMADURA, anafilaxia: SIM_ANAFILAXIA, asma: SIM_ASMA };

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
    if (p.paquete && S.pasos.some((x, i) => x.paquete && x.tool === id && i > e.paso)) return { ok: true, libre: true, m: 'Sí, también es parte del paquete y va a la vez. Aquí empieza por otra medida.' };
    if (p.paquete && S.pasos.some((x, i) => x.paquete && x.tool === id && i < e.paso)) return { ok: true, libre: true, m: 'Eso ya está en marcha. Falta otra medida del paquete.' };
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

/* Ritmo: fpm es el ritmo que llevó. A la segunda vez fuera de rango sigue, con el error anotado. */
function simCompas(e, fpm) {
    const p = casoDe(e).pasos[e.paso];
    if (e.fin || !p || !p.compas) return null;
    const { min, max } = p.compas;
    if (fpm < min || fpm > max) {
        const r = simFalla(e, `Ibas a ${fpm} por minuto, muy ${fpm < min ? 'lento' : 'rápido'}. Debe ser entre ${min} y ${max}.`);
        if (++e.fallosCompas < 2 || e.fin) return r;
    }
    e.fallosCompas = 0;
    return simElige(e, p.ops[0][0]);
}

/* Nota sobre 100: cada error resta 8. */
const simNota = (e) => e.fin === 'bien' ? Math.max(0, 100 - 8 * e.errores.length) : 0;

/* Fotos de serpientes: las usan el caso y el algoritmo de ofidismo. */
const simFoto = (id, alt) => `<img src="assets/serpientes/${id}.jpg" alt="${alt}" loading="lazy">`;
const simCredito = (f) => `<small>Foto: <a href="https://www.inaturalist.org/observations/${f.obs}" target="_blank" rel="noopener">${f.autor}</a>, ${f.lugar}, <a href="https://creativecommons.org/licenses/by/4.0/deed.es" target="_blank" rel="noopener">CC BY</a>, recortada</small>`;
const SIM_TIPOS = ['Botrópico', 'Laquésico', 'Crotálico', 'Elapídico', undefined];
/* Para practicar esconde la respuesta; como guía la muestra, ordenada por tipo de accidente. */
function simGaleria(fotos, guia) {
    const g = document.createElement('dialog');
    g.className = 'sim-galeria';
    g.setAttribute('aria-labelledby', 'sim-galeria-t');
    const lista = Object.entries(fotos), clase = (f) => f.veneno ? 'si' : 'no';
    if (guia) lista.sort((a, b) => SIM_TIPOS.indexOf(a[1].tipo) - SIM_TIPOS.indexOf(b[1].tipo));
    const texto = (f) => `<p><b>${f.veneno ? 'Venenosa' : 'No venenosa'}: ${f.n}</b> <i>${f.sp}</i></p>${guia && f.tipo ? `<p>Accidente <b>${f.tipo.toLowerCase()}</b></p>` : ''}<p>${f.d}</p>${simCredito(f)}`;
    const aviso = '<p class="sim-aviso">Una foto no descarta el veneno. Si hay hinchazón, sangrado, párpados caídos o la sangre no coagula, trata según los signos.</p>';
    g.innerHTML = `<header><div><h3 id="sim-galeria-t">${guia ? 'Fotos para comparar' : '¿Venenosa o no?'}</h3><p>${guia ? 'Compáralas con la foto o el frasco que traen. No toques la serpiente: aun muerta puede morder por reflejo.' : 'Mira la foto, decide y toca para comprobar.'}</p></div><button type="button" aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button></header>
        ${guia ? aviso : ''}<div>${lista.map(([id, f], i) => guia
        ? `<article class="${clase(f)}">${simFoto(id, f.n)}${texto(f)}</article>`
        : `<details class="${clase(f)}"><summary>${simFoto(id, `Serpiente ${i + 1}`)}<span>Serpiente ${i + 1}: ver respuesta</span></summary>${texto(f)}</details>`).join('')}</div>
        ${guia ? '<p class="sim-aviso">Son las más representativas, no todas las de Colombia. Si no la reconoces, no la descartes: consulta a toxicología.</p>' : aviso}`;
    document.body.appendChild(g);
    g.addEventListener('close', () => g.remove());
    g.querySelector('header button').onclick = () => g.close();
    g.showModal();
}

if (typeof window !== 'undefined') {
    window.simuladorAbrir = (boton, caso = 'torax') => {
        if (boton) boton.disabled = true;
        return import(new URL('./js/simulador-3d.js', document.baseURI).href).then((m) => m.abrir(caso))
            .catch((err) => { console.error(err); alert('No se pudo abrir el simulador. Conéctate a internet una vez y vuelve a intentarlo.'); })
            .finally(() => { if (boton) boton.disabled = false; });
    };
    Object.assign(window, { SIM_CASOS, simNuevo, simVitales, simTiempo, simTool, simElige, simCompas, simNota, simHecho, simFoto, simCredito, simGaleria });
}
if (typeof module !== 'undefined') module.exports = { SIM_CASOS, SIM_TORAX, SIM_INTUBACION, SIM_PARO, SIM_PARTO, SIM_NEONATAL, SIM_TRAUMA, SIM_SUTURA, SIM_INFARTO, SIM_SERPIENTE, SIM_ECLAMPSIA, SIM_QUEMADURA, SIM_ANAFILAXIA, SIM_ASMA, simNuevo, simVitales, simTiempo, simTool, simElige, simCompas, simNota, simHecho };
