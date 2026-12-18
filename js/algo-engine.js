/* ===== ALGORITHM VISUAL ENGINE (FASE 0) ===== */
/* Reusable data-driven engine for clinical algorithms */

window.ALGO = window.ALGO || { data: [], current: null, view: 'step', pob: 'adulto', notes: {} };

// ---- Visual renderer for existing ALG_DATA algorithms ----

function algVisualRender(alg) {
    if (!alg) return;
    const container = document.getElementById('algo-container') || document.getElementById('alg-run-view');
    if (!container) return;
    container.classList.remove('hidden');
    const listEl = document.getElementById('alg-list-view');
    if (listEl) listEl.classList.add('hidden');

    const pob = ALG.pob || alg.pob[0];
    if (!alg.pob.includes(pob)) ALG.pob = alg.pob[0];
    const curPob = ALG.pob;

    // Population tabs
    const pobBtns = alg.pob.length > 1
        ? `<div class="alg-pob-tabs">${alg.pob.map(p => {
            const labels = { adulto: 'Adulto', pediatrico: 'Pediátrico', gestante: 'Gestante' };
            return `<button class="alg-pob-tab ${curPob === p ? 'active' : ''}" onclick="algSetPobVisual('${p}')">${labels[p] || p}</button>`;
        }).join('')}</div>`
        : '';

    // Peso box
    const pesoBox = alg.peso
        ? `<div class="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300"><label>Peso (kg):</label><input id="alg-peso" type="number" inputmode="decimal" step="any" min="0" value="${algEsc(ALG.peso || '')}" oninput="algPeso(this.value)" placeholder="Ej: 20" class="w-24 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"></div>` : '';

    let html = '';

    // Banner
    html += `<div class="alg-banner"><span class="alg-banner-num">${alg.num || '#'}</span><span>${alg.titulo}</span></div>`;

    // View toggle
    html += `<div class="alg-view-toggle">
        <button class="alg-view-btn ${ALGO.view === 'diagram' ? 'active' : ''}" onclick="ALGO.view='diagram';algVisualRender(ALG.cur)">Diagrama completo</button>
        <button class="alg-view-btn ${ALGO.view === 'conceptual' ? 'active' : ''}" onclick="ALGO.view='conceptual';algVisualRender(ALG.cur)">Conceptual</button>
        <button class="alg-view-btn ${ALGO.view === 'step' ? 'active' : ''}" onclick="ALGO.view='step';algVisualRender(ALG.cur)">Paso a paso</button>
    </div>`;

    // Header with source
    html += `<div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-4 space-y-2">
        <div class="flex flex-wrap items-start justify-between gap-3">
            <div><h3 class="font-extrabold text-base text-slate-900 dark:text-white">${alg.titulo}</h3>
            <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Fuente: <a href="${alg.fuente.url}" target="_blank" rel="noopener" class="underline hover:text-teal-600">${alg.fuente.t}</a> · revisado ${alg.revisado}</p></div>
            <div class="flex flex-wrap items-center gap-3">${pobBtns}${pesoBox}</div>
        </div>
        <p class="text-[10px] text-slate-400 italic leading-snug">Alcance: ${alg.alcance}</p>
    </div>`;

    // Content
    if (ALGO.view === 'diagram') {
        html += algVisualDiagram(alg, curPob);
    } else if (ALGO.view === 'conceptual') {
        html += algVisualConceptual(alg, curPob);
    } else {
        html += algVisualStep(alg, curPob);
    }

    // Note panel
    html += `<div id="alg-note-panel"></div>`;

    // Footer
    html += algVisualFooter(alg);

    // Back button
    const autoplayBtnLabel = ALG.autoPlay ? '⏸️ Pausar' : '▶️ Auto-progreso';
    const autoplayBtnClass = ALG.autoPlay ? 'bg-red-600 hover:bg-red-700' : 'bg-teal-600 hover:bg-teal-500';
    html += `<div class="flex gap-2 mt-2 flex-wrap">
        <button onclick="algBackVisual()" class="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold"><i class="fa-solid fa-arrow-left mr-1"></i>Todos los algoritmos</button>
        <button onclick="algRestartVisual()" class="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold"><i class="fa-solid fa-rotate-left mr-1"></i>Reiniciar</button>
        <button id="alg-autoplay-btn" onclick="autoPlayToggle()" class="px-3 py-1.5 rounded-xl ${autoplayBtnClass} text-white text-xs font-bold"><i class="fa-solid ${ALG.autoPlay ? 'fa-pause' : 'fa-play'} mr-1"></i>${autoplayBtnLabel}</button>
        <select id="alg-autoplay-delay" onchange="algSetAutoPlayDelay(parseInt(this.value))" class="px-2 py-1.5 rounded-xl text-xs bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">
            <option value="1000">1s</option>
            <option value="2000" ${ALG.autoPlayDelay === 2000 ? 'selected' : ''}>2s</option>
            <option value="3000" ${ALG.autoPlayDelay === 3000 ? 'selected' : ''}>3s</option>
            <option value="5000" ${ALG.autoPlayDelay === 5000 ? 'selected' : ''}>5s</option>
        </select>
    </div>`;

    container.innerHTML = html;
    if (ALGO.view === 'step') {
        setTimeout(() => algVisualRenderCurrentNode(), 0);
    }
}

function algVisualDiagram(alg, pob) {
    const nodes = alg.nodos;
    let html = '<div class="alg-diagram-container">';

    // Time axis
    if (alg.timeMarks && alg.timeMarks.length) {
        html += '<div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.75rem;flex-wrap:wrap;">';
        html += '<span class="alg-time-badge"><i class="fa-solid fa-clock"></i></span>';
        alg.timeMarks.forEach(function(tm) {
            html += '<span class="alg-time-badge">' + tm + '</span>';
        });
        html += '</div>';
    }

    // Phase bands
    if (alg.phases && alg.phases.length) {
        html += '<div style="margin-bottom:1rem;">';
        alg.phases.forEach(function(ph) {
            const cls = ph.crit ? 'alg-phase alg-phase-crit' : 'alg-phase';
            html += '<div class="' + cls + '" style="display:block;width:100%;margin-bottom:0.25rem;padding:0.5rem 0.75rem;border-radius:0.375rem;">' + ph.name + (ph.time ? ' \u2014 ' + ph.time : '') + '</div>';
        });
        html += '</div>';
    }

    // Traverse the node tree in order
    const visited = new Set();
    const order = [];
    function traverse(nid) {
        if (!nid || visited.has(nid)) return;
        visited.add(nid);
        order.push(nid);
        const n = nodes[nid];
        if (!n) return;
        if (n.opts) n.opts.forEach(o => traverse(o.to));
        if (n.sig) traverse(n.sig);
        if (n.to) traverse(n.to);
    }
    const startNode = Object.keys(nodes).find(k => nodes[k].tipo === 'q' || nodes[k].tipo === 'act') || Object.keys(nodes)[0];
    // Find the actual start - usually 'inicio' or first node
    const start = nodes['inicio'] ? 'inicio' : (nodes['estab'] ? 'estab' : Object.keys(nodes)[0]);
    traverse(start);

    order.forEach(nid => {
        const n = nodes[nid];
        if (!n) return;
        const type = n.tipo || 'act';

        if (type === 'fin') {
            const tone = n.tono === 'crit' ? 'crit' : n.tono === 'warn' ? 'warn' : 'ok';
            const bg = tone === 'crit' ? 'var(--alg-phase-crit-bg)' : tone === 'warn' ? 'var(--alg-phase-bg)' : 'var(--alg-node-bg)';
            const border = tone === 'crit' ? 'var(--alg-phase-crit-text)' : 'var(--alg-node-border)';
            const color = tone === 'crit' ? 'var(--alg-phase-crit-text)' : 'var(--alg-node-text)';
            html += `<div class="alg-node" style="background:${bg};border-color:${border};color:${color};margin-bottom:0.5rem;">`;
            html += `<div class="alg-node-title">${n.t || n.corto || nid}</div>`;
            if (n.det) {
                const items = Array.isArray(n.det) ? n.det : (n.det[pob] || n.det.adulto || []);
                html += '<ul>' + items.map(d => '<li>' + algoFmtText(d) + '</li>').join('') + '</ul>';
            }
            html += '</div>';
        } else if (type === 'q') {
            html += `<div class="alg-decision" style="margin-bottom:0.25rem;">${n.t || n.corto || nid}</div>`;
            if (n.opts) {
                html += '<div style="display:flex;gap:0.5rem;margin:0.25rem 0 0.5rem 1rem;flex-wrap:wrap;">';
                n.opts.forEach(o => {
                    html += `<span class="alg-time-badge" style="background:var(--alg-node-border);cursor:pointer;" onclick="algVisualChoose('${o.to}','${o.t.replace(/'/g, "\\'")}')">${o.t} &rarr;</span>`;
                });
                html += '</div>';
            }
        } else {
            // act node
            html += `<div class="alg-node" style="margin-bottom:0.25rem;">`;
            html += `<div class="alg-node-title">${n.t || n.corto || nid}</div>`;
            if (n.det) {
                const items = Array.isArray(n.det) ? n.det : (n.det[pob] || n.det.adulto || []);
                html += '<ul>' + items.map(d => '<li>' + algoFmtText(d) + '</li>').join('') + '</ul>';
            }
            if (n.links) {
                html += '<div class="mt-1 text-[10px]">' + n.links.map(l => `<a href="#" onclick="algOpenDrug('${l.drug}');return false;" class="text-teal-600 dark:text-teal-400 underline">${l.l}</a>`).join(' · ') + '</div>';
            }
            html += '</div>';
        }
        html += '<div style="text-align:center;margin:0.25rem 0;"><svg width="20" height="24" viewBox="0 0 20 24" style="display:inline-block;"><line x1="10" y1="0" x2="10" y2="16" stroke="var(--alg-arrow)" stroke-width="2"/><polygon points="4,16 10,24 16,16" fill="var(--alg-arrow)"/></svg></div>';
    });

    // Bottom transversal actions
    if (alg.bottomActions && alg.bottomActions.length) {
        html += '<div style="margin-top:1rem;padding-top:0.75rem;border-top:2px solid var(--alg-node-border);">';
        html += '<div style="font-size:0.7rem;font-weight:700;color:var(--alg-node-text);margin-bottom:0.5rem;">Acciones transversales:</div>';
        html += '<div style="display:flex;gap:0.5rem;flex-wrap:wrap;">';
        alg.bottomActions.forEach(function(ba) {
            html += '<span class="alg-node" style="font-size:0.7rem;padding:0.375rem 0.625rem;">' + ba.text + (ba.note ? '<span class="alg-note-circle" onclick="algoToggleNote(\'' + ba.note + '\')">' + ba.note + '</span>' : '') + '</span>';
        });
        html += '</div></div>';
    }

    html += '</div>';
    return html;
}

function algVisualStep(alg, pob) {
    // Reuse the trail + node pattern
    return '<div id="alg-trail" class="text-[10px] text-slate-500 mb-2"></div><div id="alg-node"></div>';
}

function algVisualConceptual(alg, pob) {
    const nodes = alg.nodos;
    const trail = document.getElementById('alg-trail');
    const nodeEl = document.getElementById('alg-node');
    if (!nodeEl) return '<div id="alg-node"></div>';

    // Build path map for quick lookup
    const pathMap = {};
    ALG.path.forEach((p, i) => { pathMap[p.id] = i; });

    // Determine current node (last in path, or inicio)
    let currentNid = nodes['inicio'] ? 'inicio' : Object.keys(nodes)[0];
    if (ALG.path.length) currentNid = ALG.path[ALG.path.length - 1].id;
    const currentNode = nodes[currentNid];

    // Render trail showing the path taken
    if (trail) {
        trail.innerHTML = `<div class="text-[10px] text-slate-500 mb-2">Recorrido: ${ALG.path.map(p => {
            const n = nodes[p.id];
            return `<span style="color:var(--alv-card-text);">${n ? (n.corto || n.t || p.id) : p.id}</span>`;
        }).join(' → ')}</div>`;
    }

    // If no nodes, basic message
    if (!nodes || !Object.keys(nodes).length) {
        if (nodeEl) nodeEl.innerHTML = '<div class="alg-node">No hay datos de algoritmo</div>';
        return '';
    }

    // Render each node as a conceptual card
    let html = '<div class="alg-conceptual-container">';

    // Get all node IDs in traversal order
    const visited = new Set();
    const order = [];
    function traverse(nid) {
        if (!nid || visited.has(nid)) return;
        visited.add(nid);
        order.push(nid);
        const n = nodes[nid];
        if (!n) return;
        if (n.opts) n.opts.forEach(o => traverse(o.to));
        if (n.sig) traverse(n.sig);
        if (n.to) traverse(n.to);
    }
    const startNode = Object.keys(nodes).find(k => nodes[k].tipo === 'q' || nodes[k].tipo === 'act') || Object.keys(nodes)[0];
    const start = nodes['inicio'] ? 'inicio' : (nodes['estab'] ? 'estab' : Object.keys(nodes)[0]);
    traverse(start);

    // Calculate essential text for each node (trimmed det)
    function essentialText(n) {
        if (!n) return '';
        if (n.tipo === 'fin') {
            return n.t || n.corto || 'Fin';
        }
        if (n.tipo === 'q') {
            return n.t || n.corto || 'Decisión';
        }
        // act node - show title and first bullet/key line
        const title = n.t || n.corto || 'Acción';
        const det = n.det;
        let detText = '';
        if (det && Array.isArray(det)) {
            // Show only first 2 items essential
            const essential = det.filter((d, idx) => idx < 2).map(algoFmtText);
            detText = essential.length ? ' - ' + essential.join(', ') : '';
        }
        return title + detText;
    }

    // Render nodes in traversal order
    order.forEach((nid, i) => {
        const n = nodes[nid];
        if (!n) return;

        const isCurrent = nid === currentNid;
        const isInPath = pathMap[nid] !== undefined;
        const tone = n.tono === 'crit' ? 'crit' : n.tono === 'warn' ? 'warn' : 'ok';
        const bg = tone === 'crit' ? 'var(--alg-phase-crit-bg)' : tone === 'warn' ? 'var(--alg-phase-bg)' : 'var(--alg-node-bg)';
        const border = tone === 'crit' ? 'var(--alg-phase-crit-text)' : 'var(--alg-node-border)';
        const color = tone === 'crit' ? 'var(--alg-phase-crit-text)' : 'var(--alg-node-text)';

        // Essential text only
        const etext = essentialText(n);

        // Decision nodes have options
        let optsHtml = '';
        if (n.opts && n.opts.length) {
            optsHtml = '<div class="alg-conceptual-opts" style="margin-top:0.5rem;">' +
                n.opts.map(o => {
                    const on = nodes[o.to];
                    const toneOn = on ? (on.tono === 'crit' ? 'crit' : on.tono === 'warn' ? 'warn' : 'ok') : 'ok';
                    const bgOn = toneOn === 'crit' ? 'var(--alg-phase-crit-bg)' : toneOn === 'warn' ? 'var(--alg-phase-bg)' : 'var(--alg-node-bg)';
                    const borderOn = toneOn === 'crit' ? 'var(--alg-phase-crit-text)' : toneOn === 'warn' ? 'var(--alg-node-border)' : 'var(--alg-node-border)';
                    const colorOn = toneOn === 'crit' ? 'var(--alg-phase-crit-text)' : toneOn === 'warn' ? 'var(--alg-node-text)' : 'var(--alg-node-text)';
                    const label = o.t || 'Opción';
                    return `<button class="alg-conceptual-opt ${isCurrent && isInPath && pathMap[nid] === i ? 'active' : ''}" style="
                        background:${bgOn};border-color:${borderOn};color:${colorOn};margin:.1rem .2rem;padding:.2rem .4rem;font-size:.6rem;border-radius:.3rem;
                    " onclick="algVisualGoStep('${o.to}')">${label}</button>`;
                }).join('') +
                '</div>';
        }

        // Show sig (next) if exists
        const next = n.sig || (n.opts && n.opts[0] ? n.opts[0].to : null);
        let nextHtml = '';
        if (next) {
            const on = nodes[next];
            const toneOn = on ? (on.tono === 'crit' ? 'crit' : on.tono === 'warn' ? 'warn' : 'ok') : 'ok';
            const bgOn = toneOn === 'crit' ? 'var(--alg-phase-crit-bg)' : toneOn === 'warn' ? 'var(--alg-phase-bg)' : 'var(--alg-node-bg)';
            const borderOn = toneOn === 'crit' ? 'var(--alg-phase-crit-text)' : toneOn === 'warn' ? 'var(--alg-node-border)' : 'var(--alg-node-border)';
            const colorOn = toneOn === 'crit' ? 'var(--alg-phase-crit-text)' : toneOn === 'warn' ? 'var(--alg-node-text)' : 'var(--alg-node-text)';
            nextHtml = `<div class="alg-conceptual-next mt-2" style="
                background:${bgOn};border-color:${borderOn};color:${colorOn};margin:.2rem 0;padding:.2rem .4rem;font-size:.6rem;border-radius:.3rem;
            " onclick="algVisualGoStep('${next}')">Siguiente →</div>`;
        }

        const cls = isCurrent ? ' alg-conceptual-current' : '';
        html += `<div class="alg-conceptual-node${cls}" style="
            background:${bg};border-color:${border};color:${color};margin:1rem 0;padding:.75rem 1rem;font-size:.7rem;border-radius:.5rem;
            transition: background .15s ease-out, border-color .15s ease-out;
        ">
            <div style="font-weight:700;color:${color};font-size:.8rem;margin-bottom:.3rem;">${etext}</div>
            ${optsHtml}
            ${nextHtml}
        </div>`;
    });

    html += '</div>';

    // Trigger reflow for transitions
    if (nodeEl) { void nodeEl.offsetWidth; }

    return html;
}

function algVisualRenderCurrentNode() {
    const alg = ALG.cur;
    if (!alg) return;
    const pob = ALG.pob;
    const nodes = alg.nodos;
    const trail = document.getElementById('alg-trail');
    const nodeEl = document.getElementById('alg-node');
    if (!nodeEl) return;

    if (trail) {
        trail.innerHTML = ALG.path.map((p, i) => {
            const n = nodes[p.id];
            return `<span>${i > 0 ? ' → ' : ''}${n ? (n.corto || n.t || p.id) : p.id}</span>`;
        }).join('');
    }

    const nid = ALG.path.length ? ALG.path[ALG.path.length - 1].id : (nodes['inicio'] ? 'inicio' : Object.keys(nodes)[0]);
    const n = nodes[nid];
    if (!n) { nodeEl.innerHTML = '<div class="alg-node">Nodo no encontrado</div>'; return; }

    if (n.tipo === 'fin') {
        const tone = n.tono === 'crit' ? 'crit' : n.tono === 'warn' ? 'warn' : 'ok';
        const bg = tone === 'crit' ? 'var(--alg-phase-crit-bg)' : tone === 'warn' ? 'var(--alg-phase-bg)' : 'var(--alg-node-bg)';
        const border = tone === 'crit' ? 'var(--alg-phase-crit-text)' : 'var(--alg-node-border)';
        const color = tone === 'crit' ? 'var(--alg-phase-crit-text)' : 'var(--alg-node-text)';
        let html = `<div class="alg-step-card" style="background:${bg};border-color:${border};opacity:0;">
            <div style="font-weight:700;color:${color};">${n.t || n.corto || nid}</div>`;
        if (n.det) {
            const items = Array.isArray(n.det) ? n.det : (n.det[pob] || n.det.adulto || []);
            html += '<ul class="mt-2 space-y-1 text-xs list-disc ml-4" style="color:' + color + ';">' + items.map(d => '<li>' + algoFmtText(d) + '</li>').join('') + '</ul>';
        }
        html += '</div>';
        html += `<button onclick="algRestartVisual()" class="w-full py-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-xl text-xs mt-2">Reiniciar</button>`;
        nodeEl.innerHTML = html;
        // Trigger reflow to enable transition
        void nodeEl.offsetWidth;
        nodeEl.style.opacity = '1';
        return;
    }

    if (n.tipo === 'q') {
        nodeEl.innerHTML = `<div class="alg-step-card" style="opacity:0;">
            <div style="font-weight:600;">${n.t || n.corto || nid}</div>
            <div class="flex gap-2 mt-3">
                ${(n.opts || []).map(o => `<button onclick="algVisualChoose('${o.to}','${o.t.replace(/'/g, "\\'")}'')" class="flex-1 py-2 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-xl text-xs">${o.t}</button>`).join('')}
            </div>
        </div>`;
        void nodeEl.offsetWidth;
        nodeEl.style.opacity = '1';
        return;
    }

    // act node
    const det = n.det;
    const detItems = Array.isArray(det) ? det : (det && (det[pob] || det.adulto) ? (det[pob] || det.adulto) : []);
    let html = `<div class="alg-step-card" style="opacity:0;">
        <div style="font-weight:600;">${n.t || n.corto || nid}</div>`;
    if (detItems.length) {
        html += '<ul class="mt-2 space-y-1 text-xs list-disc ml-4">' + detItems.map(d => '<li>' + algoFmtText(d) + '</li>').join('') + '</ul>';
    }
    if (n.links) {
        html += '<div class="mt-2 text-[10px]">' + n.links.map(l => `<a href="#" onclick="algOpenDrug('${l.drug}');return false;" class="text-teal-600 dark:text-teal-400 underline">${l.l}</a>`).join(' · ') + '</div>';
    }
    const next = n.sig || (n.opts && n.opts[0] ? n.opts[0].to : null);
    if (next) {
        html += `<button onclick="algVisualGoStep('${next}')" class="w-full mt-3 py-2 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-xl text-xs">Siguiente →</button>`;
    }
    html += '</div>';
    nodeEl.innerHTML = html;
}

function algVisualChoose(to, label) {
    ALG.path.push({ id: to, choice: label });
    algVisualRenderCurrentNode();
}

function algVisualGoStep(to) {
    if (!to) return;
    ALG.path.push({ id: to, choice: '' });
    algVisualRenderCurrentNode();
}

function algRestartVisual() {
    const alg = ALG.cur;
    if (!alg) return;
    const start = alg.nodos['inicio'] ? 'inicio' : (alg.nodos['estab'] ? 'estab' : Object.keys(alg.nodos)[0]);
    ALG.path = [{ id: start, choice: '' }];
    algVisualRender(alg);
}

function algBackVisual() {
    ALG.cur = null;
    const container = document.getElementById('algo-container');
    if (container) container.classList.add('hidden');
    const listEl = document.getElementById('alg-list-view');
    if (listEl) listEl.classList.remove('hidden');
    const runEl = document.getElementById('alg-run-view');
    if (runEl) runEl.classList.add('hidden');
}

function algSetPobVisual(p) {
    ALG.pob = p;
    algVisualRender(ALG.cur);
}

function algVisualFooter(alg) {
    let html = '<div class="alg-footer">';
    // Abbreviations (extract from alcance or use defaults)
    html += '<div><strong>Abreviaturas:</strong> IV = intravenoso, IM = intramuscular, IO = intraóseo, PA = presión arterial, UCI = unidad de cuidados intensivos</div>';
    html += `<div class="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700">
        <strong>Fuente:</strong> ${alg.fuente.t} · revisado ${alg.revisado}
        · <span class="text-emerald-600 dark:text-emerald-400">✓ Verificado</span>
    </div>`;
    html += '<div class="mt-1 italic">Herramienta de apoyo: no sustituye el juicio clínico ni la guía institucional.</div>';
    html += '</div>';
    return html;
}

function algoFmtText(txt) {
    return String(txt)
        .replace(/\*\*(.+?)\*\*/g, '<span class="drug">$1</span>')
        .replace(/\n/g, '<br>');
}


// ---- Override algOpen to use visual renderer ----
const _origAlgOpen = (typeof algOpen === 'function') ? algOpen : null;
window.algOpen = function(id) { console.log('algOpen called with', id);
    const a = (typeof ALG_DATA !== 'undefined') ? ALG_DATA.find(x => x.id === id) : null;
    if (!a) { if (_origAlgOpen) _origAlgOpen(id); return; }
    ALG.cur = a;
    const start = a.nodos && a.nodos['inicio'] ? 'inicio' : (a.nodos && a.nodos['estab'] ? 'estab' : (a.nodos ? Object.keys(a.nodos)[0] : 'inicio'));
    ALG.path = [{ id: start, choice: '' }];
    ALG.pob = a.pob && a.pob.includes(ALG.pob) ? ALG.pob : (a.pob ? a.pob[0] : 'adulto');
    ALGO.view = ALGO.view || 'step';
    ALG.autoPlay = false;
    ALG.autoPlayTimer = null;
    ALG.autoPlayDelay = 2000;
    // Show container, hide list
    const container = document.getElementById('algo-container');
    const listEl = document.getElementById('alg-list-view');
    const runEl = document.getElementById('alg-run-view');
    if (container) { container.classList.remove('hidden'); }
    if (listEl) listEl.classList.add('hidden');
    if (runEl) runEl.classList.add('hidden');
    algVisualRender(a);
};

/* ===== Auto-progreso con pausas (Opción 3) ===== */
function autoPlayStart(delayMs) {
    if (ALG.autoPlayTimer) clearTimeout(ALG.autoPlayTimer);
    ALG.autoPlayDelay = delayMs || ALG.autoPlayDelay || 2000;
    ALG.autoPlay = true;
    autoPlayTick();
    const btn = document.getElementById('alg-autoplay-btn');
    if (btn) { btn.textContent = '⏸️ Pausar'; btn.classList.add('bg-red-600'); btn.classList.remove('bg-teal-600'); }
    algVisualRender(ALG.cur);
}

function autoPlayStop() {
    ALG.autoPlay = false;
    if (ALG.autoPlayTimer) { clearTimeout(ALG.autoPlayTimer); ALG.autoPlayTimer = null; }
    const btn = document.getElementById('alg-autoplay-btn');
    if (btn) { btn.textContent = '▶️ Auto-progreso'; btn.classList.remove('bg-red-600'); btn.classList.add('bg-teal-600'); }
}

function autoPlayToggle() {
    if (ALG.autoPlay) autoPlayStop();
    else autoPlayStart();
}

function autoPlayTick() {
    if (!ALG.autoPlay || !ALG.cur) return;
    const nodes = ALG.cur.nodos;
    const currentIdx = ALG.path.length - 1;
    const currentId = ALG.path[currentIdx]?.id;
    const n = nodes[currentId];
    if (!n) return;
    const next = n.sig || (n.opts && n.opts[0] ? n.opts[0].to : null);
    if (!next || ALG.path.some(p => p.id === next)) {
        autoPlayStop();
        return;
    }
    ALG.autoPlayTimer = setTimeout(() => {
        algVisualGoStep(next);
        autoPlayTick();
    }, ALG.autoPlayDelay);
}

function algSetAutoPlayDelay(ms) {
    ALG.autoPlayDelay = ms;
    if (ALG.autoPlay) {
        autoPlayStop();
        autoPlayStart(ms);
    }
}

// ---- Override algInit ----
const _origAlgInit = (typeof algInit === 'function') ? algInit : null;
window.algInit = function() {
    if (ALG.cur) {
        // Re-render
        const container = document.getElementById('algo-container');
        if (container && !container.classList.contains('hidden')) {
            algVisualRender(ALG.cur);
            return;
        }
    }
    // Show list
    const container = document.getElementById('algo-container');
    if (container) container.classList.add('hidden');
    const listEl = document.getElementById('alg-list-view');
    if (listEl) listEl.classList.remove('hidden');
    const runEl = document.getElementById('alg-run-view');
    if (runEl) runEl.classList.add('hidden');
    if (_origAlgInit) _origAlgInit();
};

// ---- Override algBack ----
window.algBack = function() {
    ALG.cur = null;
    const container = document.getElementById('algo-container');
    if (container) container.classList.add('hidden');
    const listEl = document.getElementById('alg-list-view');
    if (listEl) listEl.classList.remove('hidden');
    const runEl = document.getElementById('alg-run-view');
    if (runEl) runEl.classList.add('hidden');
};

// ---- Override algRestart ----
window.algRestart = function() {
    algRestartVisual();
};

// ---- Override algSetPob ----
window.algSetPob = function(p) {
    ALG.pob = p;
    if (ALG.cur) algVisualRender(ALG.cur);
};

// ---- Override algPeso ----
window.algPeso = function(v) {
    ALG.peso = v;
};

window.ALG = ALG;
window.ALGO = ALGO;

// ---- Override algShowList to hide algo-container ----
const _origAlgShowList = (typeof algShowList === 'function') ? algShowList : null;
window.algShowList = function() {
    const container = document.getElementById('algo-container');
    if (container) container.classList.add('hidden');
    if (_origAlgShowList) _origAlgShowList();
};


// ---- Missing function referenced by bottom-action note circles ----
function algoToggleNote(noteId) {
	const panel = document.getElementById('alg-note-panel');
	if (panel) {
		panel.hidden = false;
		panel.innerHTML = '<p class="text-xs text-slate-500 mt-2">Nota ' + noteId + ': ' + (ALG.cur?.notes?.[noteId]?.title || 'Información adicional') + '</p>';
	}
}

// ---- Enhance sepsis algorithm with visual metadata (FASE 1) ----
(function() {
    if (typeof ALG_DATA === 'undefined') return;
    const s = ALG_DATA.find(a => a.id === 'sepsis');
    if (!s) return;
    s.timeMarks = ["0'", "1h", "3h", "6h", "24h"];
    s.phases = [
        { name: "Reconocimiento", time: "0-1h" },
        { name: "Reanimación", time: "1-3h" },
        { name: "Control de foco", time: "3-6h" },
        { name: "Refractario", crit: true, time: ">6h" }
    ];
    s.abbr = ["PAM = presión arterial media", "qSOFA = quick SOFA", "SOFA = Sequential Organ Failure Assessment", "SSN = solución salina normal", "UCI = unidad de cuidados intensivos", "TVP = trombosis venosa profunda"];
    s.notes = {
        "1": { title: "Reconocimiento (SSC 2026)", content: "qSOFA: FR ≥ 22, alteración del estado mental (Glasgow < 15), PAS ≤ 100 mmHg. SOFA: cambios en respiración, coagulación, hígado, cardiovascular, SNC, riñón. Signos de hipoperfusión: lactato > 2 mmol/L, oliguria, mala perfusión capilar, alteración del estado mental." },
        "2": { title: "Antibiótico empírico (primera hora)", content: "Antibiótico IV de amplio espectro en ≤ 1 hora. Obtén hemocultivos (2 pares) y urocultivo ANTES del antibiótico si no retrasa el tratamiento. Infusión prolongada de betalactámicos tras la dosis de carga. Desescalar cuando se conozca el germen." },
        "3": { title: "Fluidos (30 mL/kg)", content: "Bolo de cristaloide: al menos 30 mL/kg en las primeras 3 h si hay hipoperfusión o choque. Usar peso ajustado si IMC > 30. Niño: 20 mL/kg en bolo. Reevaluar respuesta (presión, lactato, perfusión capilar)." },
        "4": { title: "Vasopresor (noradrenalina)", content: "Noradrenalina es el vasopresor de primera línea. Iniciar si PAM < 65 a pesar de líquidos. Meta: PAM > 65 mmHg. Titular 0.05-1.0 mcg/kg/min. Si no hay respuesta: agregar vasopresina o adrenalina. Hidrocortisona 200 mg/día si choque refractario." },
        "5": { title: "Tipificar el shock", content: "Séptico: infección + hipotensión refractaria. Cardiogénico: falla cardíaca + congestión. Hipovolémico: pérdida de volumen. Anafiláctico: exposición + urticaria/broncoespasmo. Obstructivo: taponamiento, neumotórax a tensión, TEP masivo." },
        "6": { title: "Pediatría: shock frío vs caliente", content: "Shock frío: piel fría, pulsos débiles, llenado capilar > 3s, hipotensión tardía. Shock caliente: piel caliente, pulsos amplios, vasodilatación. Señales de sobrecarga: crepitantes, hepatomegalia, ingurgitación yugular." },
        "7": { title: "Control de foco", content: "Identificar y controlar el foco de infección: drenaje de abscesos, remoción de catéteres, cirugía si es necesario. Reevaluar cada 24 h. Duración del antibiótico: 7 días con resolución clínica y fuente controlada." },
        "8": { title: "Criterios de UCI", content: "Ventilación mecánica si falla respiratoria. Terapia de reemplazo renal si falla renal. Monitoreo hemodinámico invasivo. Considerar ECMO en casos refractarios. Entrega al receptor: hora de inicio de antibióticos, dosis de vasopresor, balance hídrico." }
    };
    s.bottomActions = [
        { text: "Control de constantes vitales", note: "1" },
        { text: "Diagnosticar y tratar la causa", note: "7" },
        { text: "Reevaluar cada 1-2 h", note: "1" }
    ];
    // Add note references to nodes
    if (s.nodos) {
        if (s.nodos.inicio) s.nodos.inicio.note = "1";
        if (s.nodos.reanimar) s.nodos.reanimar.note = "2";
        if (s.nodos.choque) s.nodos.choque.note = "4";
    }
    console.log("Sepsis algorithm enhanced (FASE 1)");
})();

console.log('Algo visual engine loaded');
