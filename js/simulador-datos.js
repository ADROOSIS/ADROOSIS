/*
 * Simulador de tubo de tórax: caso, pasos y paciente simulado, sin nada de pantalla.
 * La escena 3D está en js/simulador-3d.js y se carga al abrirlo. Lo prueba tools/check-simulador.js.
 * Los signos vitales salen de un modelo didáctico: no predicen lo que hará un paciente real.
 */
const SIM_TORAX = {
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
    /* no: qué responde el tutor si eliges ese instrumento cuando no toca */
    herramientas: [
        { id: 'fonendo', t: 'Fonendo', i: 'fa-stethoscope' },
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
     * vista: cámara. dentro: 1 muestra el tórax por dentro.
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
    ]
};

/* ---------- Paciente simulado ----------
 * tension: 0 a 1 (en 1 entra en paro). colapso: cuánto pulmón falta por expandir. */
const simNuevo = (modo) => ({ modo, paso: 0, tool: null, tension: .72, colapso: .8, seg: 0, errores: [], fin: null });

function simVitales(e) {
    const t = e.tension, c = e.colapso;
    return {
        fc: Math.round(84 + 46 * t + 14 * c), pas: Math.round(122 - 58 * t), pad: Math.round(76 - 34 * t),
        spo2: Math.round(Math.min(98, 99 - 13 * t - 5 * c)), fr: Math.round(16 + 16 * t + 7 * c)
    };
}

const simHecho = (e, id) => e.paso > SIM_TORAX.pasos.findIndex((p) => p.id === id);

/* Avanza el tiempo. En examen la tensión sube sola; en guiado, solo empeora con los errores. */
function simTiempo(e, dt) {
    if (e.fin === 'paro') return;
    if (!e.fin) e.seg += dt; // al terminar, el pulmón sigue expandiéndose sin contar tiempo
    const va = (k, meta, seg) => { e[k] += Math.sign(meta - e[k]) * Math.min(Math.abs(meta - e[k]), dt / seg); };
    if (simHecho(e, 'dedo')) va('tension', 0, 8);
    else if (simHecho(e, 'aguja')) e.modo === 'guiado' ? va('tension', .2, 10) : va('tension', .55, 500);
    else if (e.modo === 'examen') e.tension += dt / 400;
    if (simHecho(e, 'sello')) va('colapso', .04, 14);
    if (e.tension >= 1) e.fin = 'paro';
}

const simFalla = (e, m) => {
    e.errores.push({ paso: SIM_TORAX.pasos[e.paso].t, m });
    if (!simHecho(e, 'dedo')) e.tension = Math.min(e.modo === 'guiado' ? .95 : 1, e.tension + .08);
    if (e.tension >= 1) e.fin = 'paro';
    return { ok: false, m };
};

function simTool(e, id) {
    const p = SIM_TORAX.pasos[e.paso];
    if (e.fin || !p) return null;
    if (id === 'fonendo') {
        const libre = simHecho(e, 'sello') && e.colapso < .3;
        return { ok: true, libre: true, m: libre ? 'Entra aire por los dos lados.' : 'Izquierda: entra bien el aire. Derecha: no se oye entrar aire.' };
    }
    if (p.tool === id) { e.tool = id; return { ok: true }; }
    if (!p.tool) return { ok: true, libre: true, m: 'Primero responde la pregunta.' };
    return simFalla(e, SIM_TORAX.herramientas.find((x) => x.id === id).no);
}

function simElige(e, op) {
    const p = SIM_TORAX.pasos[e.paso];
    if (e.fin || !p || (p.tool && e.tool !== p.tool)) return null;
    const o = p.ops.find((x) => x[0] === op);
    if (!o[2]) return simFalla(e, o[3]);
    if (p.id === 'aguja') e.tension = Math.min(e.tension, .3);
    e.paso++;
    e.tool = null;
    if (e.paso === SIM_TORAX.pasos.length) e.fin = 'bien';
    return { ok: true, m: o[3], paso: p.id, op };
}

/* Nota sobre 100: cada error resta 8. */
const simNota = (e) => e.fin === 'bien' ? Math.max(0, 100 - 8 * e.errores.length) : 0;

if (typeof window !== 'undefined') {
    window.simuladorAbrir = (boton) => {
        if (boton) boton.disabled = true;
        return import(new URL('./js/simulador-3d.js', document.baseURI).href).then((m) => m.abrir())
            .catch((err) => { console.error(err); alert('No se pudo abrir el simulador. Conéctate a internet una vez y vuelve a intentarlo.'); })
            .finally(() => { if (boton) boton.disabled = false; });
    };
    Object.assign(window, { SIM_TORAX, simNuevo, simVitales, simTiempo, simTool, simElige, simNota, simHecho });
}
if (typeof module !== 'undefined') module.exports = { SIM_TORAX, simNuevo, simVitales, simTiempo, simTool, simElige, simNota, simHecho };
